# Figures and numbers for "Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS".
#
#   python3 tools/figures/names-serials-and-whiteouts-in-layerfs.py \
#       ../find-peace-in-math/notes/names-serials-and-whiteouts-in-layerfs/assets [--model]
#
# rename.svg  the plain version of rename.js (its LayerFS run, last step): after `mv src lib`
#             the live page holds three rows, and nothing under lib/ was touched.
# merge.svg   the plain version of merge.js (the small directory, last window): the listing
#             of the repository root merged from the Base page, the sealed rows and the live
#             rows, three keys per window.
# cost.svg    bars: what a directory rename writes, what proving a directory empty reads,
#             and how many names a listing holds at once, LayerFS against overlayfs.
# With --model it also prints every number the note quotes.
#
# The model copies, at the level of rows, the namespace of LayerFS 2.0
# (layerfs_v2_0_0 at 8676948f10):
#   layerfs-overlay/sql/schema.sql                 fs_entry (parent, name, generation) -> inode
#                                                  or NULL, inherited; fs_inode entries, subdirs
#   layerfs-overlay/src/namespace/inode.rs         name_layers (one seek, LIMIT 2),
#                                                  name_inheritance, bind_name, put_inode_domain
#   layerfs-overlay/src/namespace/compound.rs      apply_checked: a removed name with nothing
#                                                  below is DIRECTORY_ENTRY_DROP, else a row
#   layerfs-workspace/src/mutation/eval.rs         bound, inherited, touched (entries/subdirs)
#   layerfs-workspace/src/operations/namespace/    create, link, remove (unlink, rmdir), rename
#                                                  with `outside`, the cycle check
#   layerfs-workspace/src/operations/namespace/list.rs   list_from_window, the ordered merge
#   layerfs-content/src/filesystem/directory/read.rs     list_after_bytes, the Base page
# overlayfs is modelled from Documentation/filesystems/overlayfs.rst and fs/overlayfs/readdir.c
# as counts of objects, not timed. The model times nothing in LayerFS or in Linux.
import bisect, math, os, random, resource, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

# ---------- constants, checked at 8676948f10 ----------
PAGE_ROWS = 1024                 # layerfs-overlay/src/contract/types.rs
NAME_LENGTH_BYTES = 2            # layerfs-content/src/filesystem/sorted/format.rs
DIRECTORY_LEAF_SERIAL_BYTES = 8  # same
MAXIMUM_NAME_BYTES = 255         # layerfs-content/src/filesystem/limits.rs
PAGE_BYTES = PAGE_ROWS * (NAME_LENGTH_BYTES + DIRECTORY_LEAF_SERIAL_BYTES + MAXIMUM_NAME_BYTES)  # list.rs
READ_WINDOW = 128 * 1024         # types.rs; the FUSE reply budget in layerfs-fuse/src/request/directory.rs
COMPOUND_INODES = 4              # types.rs
COMPOUND_DIRECTORY_ENTRIES = 2   # types.rs
SERIAL_REFILL = 1024             # layerfs-workspace/src/workspace/serials.rs
MAXIMUM_PATH_COMPONENTS = 256    # layerfs-content/src/filesystem/limits.rs
MAXIMUM_INODE_SERIAL = 2**63 - 1 # layerfs-content/src/filesystem/identity.rs
FILE, DIR, LINK = 'file', 'dir', 'symlink'

# ---------- the namespace model ----------


class View:
    """A Base (committed directories) under a Notebook of fs_entry and fs_inode rows."""

    def __init__(self, base_dirs, base_inodes, root=1):
        self.base_dirs = base_dirs          # serial -> {name: serial}
        self.base_inodes = base_inodes      # serial -> dict(kind, nlink, entries, subdirs)
        self.root = root
        self.installed, self.active = 0, 2  # generation 1 is sealed when a capture holds it
        self.entry = {}                     # (parent, name) -> {generation: (inode or None, inherited)}
        self.inode = {}                     # serial -> {generation: row}
        self.seeks = 0                      # index seeks of the Notebook
        self.base_reads = 0                 # facts asked of the Base
        self.writes = 0                     # rows inserted, updated or deleted
        self.next_serial = 100
        self.reads = set()                  # distinct point reads of the running job

    def read(self, key):
        if key not in self.reads:
            self.reads.add(key)
            if key[0] == 'base': self.base_reads += 1
            else: self.seeks += 1

    # reads
    def name_layers(self, parent, name, count=True):
        """NAME_LAYERS: the active row and the newest lower row, one seek (LIMIT 2)."""
        if count: self.read(('name', parent, name))
        rows = sorted(((g, v) for g, v in self.entry.get((parent, name), {}).items()
                       if self.installed < g <= self.active), reverse=True)
        active = rows[0][1] if rows and rows[0][0] == self.active else None
        lower = (rows[1][1] if active else rows[0][1]) if len(rows) > (1 if active else 0) else None
        return active, lower

    def row(self, serial):
        """INODE_LOOKUP: the newest local row, else the Base inode."""
        self.read(('inode', serial))
        rows = [g for g in self.inode.get(serial, {}) if self.installed < g <= self.active]
        if rows: return dict(self.inode[serial][max(rows)])
        self.read(('base', 'inode', serial))
        b = self.base_inodes.get(serial)
        return dict(b, serial=serial, born=0) if b else None

    def base_name(self, parent, parent_row, name):
        if parent_row and parent_row['born'] > self.installed: return None  # created above the floor
        self.read(('base', parent, name))
        return self.base_dirs.get(parent, {}).get(name)

    def bound(self, parent, parent_row, name, layers):
        active, lower = layers
        if active is not None: return active[0]
        if lower is not None: return lower[0]
        return self.base_name(parent, parent_row, name)

    def inherited(self, parent, parent_row, name, layers):
        active, lower = layers
        if active is not None: return active[1]
        if lower is not None: return lower[0] is not None
        return self.base_name(parent, parent_row, name) is not None

    # writes (one compound job each: at most 4 inodes and 2 names)
    def put_inode(self, row):
        self.writes += 1
        self.inode.setdefault(row['serial'], {})[self.active] = dict(row)

    def put_name(self, parent, name, target, base_binds):
        active, lower = self.name_layers(parent, name, count=False)  # the job read it already
        lower_binds = active[1] if active else (lower[0] is not None if lower else base_binds)
        self.writes += 1
        if target is None and not lower_binds:
            self.entry.get((parent, name), {}).pop(self.active, None)  # DIRECTORY_ENTRY_DROP
        else:
            self.entry.setdefault((parent, name), {})[self.active] = (target, lower_binds)

    def job(self, inodes, names):
        self.reads = set()
        assert len(inodes) <= COMPOUND_INODES and len(names) <= COMPOUND_DIRECTORY_ENTRIES
        for r in inodes: self.put_inode(r)
        for n in names: self.put_name(*n)

    @staticmethod
    def touched(parent, added, removed):
        e = parent['entries'] + (added is not None) - (removed is not None)
        s = parent['subdirs'] + (added == DIR) - (removed == DIR)
        assert 0 <= s <= e, 'a count left its range'
        return dict(parent, entries=e, subdirs=s)

    # operations
    def create(self, parent, name, kind):
        d = self.row(parent)
        layers = self.name_layers(parent, name)
        assert self.bound(parent, d, name, layers) is None, 'EEXIST'
        serial = self.next_serial; self.next_serial += 1   # from a reserved range of 1,024
        new = dict(serial=serial, kind=kind, nlink=1, entries=0, subdirs=0, born=self.active)
        self.job([new, self.touched(d, kind, None)], [(parent, name, serial, False)])
        return serial

    def link(self, serial, parent, name):
        f = self.row(serial); d = self.row(parent)
        assert f['kind'] != DIR, 'EPERM'
        assert self.bound(parent, d, name, self.name_layers(parent, name)) is None, 'EEXIST'
        self.job([dict(f, nlink=f['nlink'] + 1), self.touched(d, f['kind'], None)],
                 [(parent, name, serial, False)])

    def remove(self, parent, name, directory):
        d = self.row(parent)
        layers = self.name_layers(parent, name)
        serial = self.bound(parent, d, name, layers)
        assert serial is not None, 'ENOENT'
        t = self.row(serial)
        inherited = self.inherited(parent, d, name, layers)
        if directory:
            assert t['kind'] == DIR, 'ENOTDIR'
            assert t['entries'] == 0, 'ENOTEMPTY'          # the count: O(1), no listing
        else:
            assert t['kind'] != DIR, 'EISDIR'
        gone = dict(t, nlink=0 if t['kind'] == DIR else t['nlink'] - 1)
        self.job([gone, self.touched(d, None, t['kind'])], [(parent, name, None, inherited)])

    def path_to(self, path):
        """`outside`: walk the declared destination path from the root."""
        cur, walked = self.root, [self.root]
        for step in path:
            d = self.row(cur)
            cur = self.bound(cur, d, step, self.name_layers(cur, step))
            walked.append(cur)
        return walked

    def rename(self, parent, name, new_parent, new_name, path=None):
        same = parent == new_parent
        frm = self.row(parent); to = frm if same else self.row(new_parent)
        fl = self.name_layers(parent, name)
        moved = self.bound(parent, frm, name, fl)
        assert moved is not None, 'ENOENT'
        m = self.row(moved)
        old = self.bound(new_parent, to, new_name, self.name_layers(new_parent, new_name))
        inherited = self.inherited(parent, frm, name, fl)
        if m['kind'] == DIR and not same:
            assert len(path) <= MAXIMUM_PATH_COMPONENTS
            walked = self.path_to(path)
            assert walked[-1] == new_parent, 'EINVAL (ancestry mismatch)'
            assert moved not in walked, 'EINVAL (a directory into itself)'
        lost = self.row(old)['kind'] if old is not None else None
        if same:
            inodes = [self.touched(frm, None, lost) if lost else self.touched(frm, m['kind'], m['kind'])]
        else:
            inodes = [self.touched(frm, None, m['kind']), self.touched(to, m['kind'], lost)]
        if old is not None:
            o = self.row(old); inodes.append(dict(o, nlink=0 if o['kind'] == DIR else o['nlink'] - 1))
        # the moved inode keeps its serial: no row for it, none for anything beneath it
        self.job(inodes, [(parent, name, None, inherited), (new_parent, new_name, moved, False)])

    def capture(self):
        """the live generation becomes the sealed one; a new live generation starts empty"""
        self.active += 1

    def local_rows(self, parent, gen, after):
        """SOURCE_NAMES: one generation's rows of one parent after `after`, at most PAGE_ROWS."""
        rows = sorted((n, v[gen][0]) for (p, n), v in self.entry.items() if p == parent and gen in v)
        return [r for r in rows if after is None or r[0] > after][:PAGE_ROWS]


def name_bytes(n): return n.encode() if isinstance(n, str) else n


def after_index(rows, keys, after):
    """the first row whose name is above `after`: one seek of the index (a bisection here)"""
    if after is None: return 0
    if keys is None: keys = [name_bytes(r[0]) for r in rows]
    return bisect.bisect_right(keys, name_bytes(after))


def base_page(names, after, max_entries=PAGE_ROWS, max_bytes=PAGE_BYTES, keys=None):
    """list_after_bytes: the Base's names after `after`, bounded by rows and bytes."""
    out, used = [], 0
    for n, s in names[after_index(names, keys, after):]:
        width = NAME_LENGTH_BYTES + DIRECTORY_LEAF_SERIAL_BYTES + len(name_bytes(n))
        if used + width > max_bytes or len(out) == max_entries:
            return out, True
        used += width; out.append((n, s))
    return out, False


def list_window(base_names, sealed, live, after, window=PAGE_ROWS, keys=(None, None, None)):
    """list_from_window: the three-way ordered merge of one window. Returns the listed
    entries, the continuation (last visited name or None), keys visited and a trace."""
    base, more_base = base_page(base_names, after, window, keys=keys[0])
    i = after_index(sealed, keys[1], after); sealed = sealed[i:i + window]
    i = after_index(live, keys[2], after); live = live[i:i + window]
    b = c = a = 0
    entries, visited, last, trace = [], 0, None, []
    while visited < window:
        if b == len(base) and more_base: break
        keys = [x[0] for x in (base[b] if b < len(base) else None,
                               sealed[c] if c < len(sealed) else None,
                               live[a] if a < len(live) else None) if x]
        if not keys: break
        key = min(keys, key=name_bytes)
        serial, layers = None, {}
        if b < len(base) and base[b][0] == key: serial = layers['base'] = base[b][1]; b += 1
        if c < len(sealed) and sealed[c][0] == key: serial = layers['sealed'] = sealed[c][1]; c += 1
        if a < len(live) and live[a][0] == key: serial = layers['live'] = live[a][1]; a += 1
        visited += 1
        if serial is not None: entries.append((key, serial))
        trace.append((key, layers, serial))
        last = key
    more = (b < len(base) or a < len(live) or c < len(sealed) or more_base
            or len(live) == window or len(sealed) == window)
    return entries, (last if more else None), visited, trace, (base, more_base, sealed, live)


def list_all(base_names, sealed, live, window=PAGE_ROWS):
    after, out, windows, held = None, [], 0, 0
    keys = tuple([name_bytes(r[0]) for r in rows] for rows in (base_names, sealed, live))
    while True:
        entries, after, visited, _, pages = list_window(base_names, sealed, live, after, window, keys)
        windows += 1; out += entries
        held = max(held, sum(len(p) for p in (pages[0], pages[2], pages[3])))
        if after is None: return out, windows, held


# ---------- overlayfs, as counts (from overlayfs.rst and fs/overlayfs/readdir.c) ----------

def overlayfs_rename_dir(files, subdirs, redirect):
    """rename(2) of a lower directory holding `files` files under `subdirs` directories."""
    if redirect:   # copy up the directory (not its contents), set the redirect xattr, move it
        return dict(files_copied=0, dirs_copied_up=1, xattrs=1, whiteouts_left=1)
    # EXDEV; mv falls back to copying the tree and removing the old one
    return dict(files_copied=files, dirs_made=1 + subdirs, dirs_copied_up=1 + subdirs,
                whiteouts_made=files + subdirs + 1, whiteouts_left=1)


def overlayfs_rmdir_reads(m):
    """ovl_check_empty_dir reads the whole merged list: m whiteouts in the upper copy,
    m names in the lower; ovl_cleanup_whiteouts deletes the m upper whiteouts."""
    return dict(names_read=2 * m, whiteouts_deleted=m)


# ---------- the shared scenario ----------
# Serials are illustrative: root 1, src 7, build 8, files under src from 12.
SRC = {'main.rs': 12, 'parse.rs': 13, 'net': 14}
NET = {'http.rs': 15, 'tcp.rs': 16}
ROOT = {'.gitignore': 2, 'Cargo.toml': 3, 'README.md': 4, 'build': 8, 'docs': 5, 'src': 7, 'tests': 6}


def scenario(build_files=100):   # build/ holds 100 files in the shared story
    build = {f'out{i}.o': 200 + i for i in range(build_files)}
    dirs = {1: ROOT, 7: SRC, 14: NET, 8: build, 5: {}, 6: {}}
    kinds = {s: DIR if s in dirs else FILE for d in dirs.values() for s in d.values()}
    kinds[1] = DIR
    inodes = {s: dict(kind=k, nlink=1, entries=len(dirs.get(s, {})),
                      subdirs=sum(1 for c in dirs.get(s, {}).values() if c in dirs))
              for s, k in kinds.items()}
    return View(dirs, inodes), build


def model():
    t0 = time.process_time()
    print('## Constants (8676948f10)')
    print(f'PAGE_ROWS {PAGE_ROWS:,}; base page budget PAGE_BYTES = {PAGE_ROWS:,} x ({NAME_LENGTH_BYTES} + '
          f'{DIRECTORY_LEAF_SERIAL_BYTES} + {MAXIMUM_NAME_BYTES}) = {PAGE_BYTES:,} bytes')
    print(f'a page of 1,024 names of 255 bytes uses {PAGE_ROWS * 265:,} bytes: the row bound and the byte bound meet')
    print(f'FUSE reply budget READ_WINDOW {READ_WINDOW:,} bytes; a dirent is (24 + name) rounded up to 8: '
          f'{(24 + 8 + 7) // 8 * 8} bytes for an 8-byte name, so at most {READ_WINDOW // 32:,} such names per reply')
    print(f'compound job: {COMPOUND_INODES} inodes, {COMPOUND_DIRECTORY_ENTRIES} names; serial refill {SERIAL_REFILL:,}; '
          f'path walk at most {MAXIMUM_PATH_COMPONENTS} components; largest serial {MAXIMUM_INODE_SERIAL:,}')
    print()

    print('## The scenario, row by row')
    v, build = scenario()
    def op(label, fn, *args):
        s0, w0, b0 = v.seeks, v.writes, v.base_reads
        out = fn(*args)
        print(f'{label:<34} seeks {v.seeks - s0:>2}, base facts {v.base_reads - b0:>2}, rows written {v.writes - w0:>2}')
        return out
    op('mv src lib', v.rename, 1, 'src', 1, 'lib')
    rows_before = sum(len(g) for g in v.entry.values()) + sum(len(g) for g in v.inode.values())
    w_rm = v.writes
    for k, name in enumerate(build):
        if k == 0: op(f'rm build/{name}', v.remove, 8, name, False)
        else: v.remove(8, name, False)
    op('rmdir build', v.remove, 1, 'build', True)
    rows_after = sum(len(g) for g in v.entry.values()) + sum(len(g) for g in v.inode.values())
    print(f'rm -rf build ({len(build)} files): {v.writes - w_rm} rows written, {rows_after - rows_before} new rows '
          f'after the rename (the root row is shared), {2 * len(build) + 3} rows for build alone')
    new = op('create notes.md', v.create, 1, 'notes.md', FILE)
    op('ln notes.md docs/notes.md', v.link, new, 5, 'notes.md')
    op('mv lib docs/lib (path docs)', v.rename, 1, 'lib', 5, 'lib', ['docs'])
    try:
        op('mv docs/lib docs/lib/net/x', v.rename, 5, 'lib', 14, 'x', ['docs', 'lib', 'net'])
    except AssertionError as e:
        print(f'{"mv docs/lib docs/lib/net/x":<34} refused: {e}; walked root -> docs -> lib (7)')
    print('fs_entry rows (parent, name) -> (inode or None = whiteout, inherited):')
    shown = 0
    for (p, n), g in sorted(v.entry.items()):
        if p == 8:
            shown += 1
            if shown == 3: print(f'   ... one whiteout per file of build/, {len(build)} in all')
            if shown > 2: continue
        for gen, (ino, inh) in g.items(): print(f'   ({p}, {n!r}, gen {gen}) -> {ino}, inherited {int(inh)}')
    print('fs_inode rows:')
    for s, g in sorted(v.inode.items()):
        if 202 <= s < 200 + len(build):
            if s == 202: print(f'   ... one removed-file row per file of build/, {len(build)} in all')
            continue
        for gen, r in g.items(): print(f'   {s} gen {gen}: {r["kind"]}, nlink {r["nlink"]}, entries {r["entries"]}, subdirs {r["subdirs"]}')
    print()

    print('## Rename and rm -rf against the size of the directory (rows written)')
    print('(rows left after rm -rf exclude the two of the rename)')
    print('| m files | mv src lib: LayerFS rows | overlayfs EXDEV: files copied | overlayfs redirect_dir: files copied | rm -rf build: LayerFS rows | overlayfs: names read by the last rmdir |')
    for m in (500, 25_000):
        v, build = scenario(m)
        w0 = v.writes; v.rename(1, 'src', 1, 'lib'); rename_rows = v.writes - w0
        w0 = v.writes
        for name in build: v.remove(8, name, False)
        v.remove(1, 'build', True)
        rm_rows = v.writes - w0
        live_rows = sum(1 for g in v.entry.values() if v.active in g) + sum(1 for g in v.inode.values() if v.active in g)
        x = overlayfs_rename_dir(m, 0, False)
        print(f'| {m:,} | {rename_rows} | {x["files_copied"]:,} | 0 | {rm_rows:,} rows written, {live_rows - 2:,} rows left | {overlayfs_rmdir_reads(m)["names_read"]:,} |')
    print('the last rmdir of build/ alone: LayerFS reads its entries count (one row), overlayfs reads the merged list')
    print()

    print('## readdir: the small directory of the pictures, window of 3 keys')
    v, _ = scenario()
    v.rename(1, 'src', 1, 'lib')
    for name in list(_): v.remove(8, name, False)
    v.remove(1, 'build', True)
    v.capture()
    v.create(1, 'notes.md', FILE); v.create(1, 'build', DIR)
    base = sorted(ROOT.items(), key=lambda x: name_bytes(x[0]))
    after, w = None, 0
    while True:
        sealed = v.local_rows(1, v.active - 1, None); live = v.local_rows(1, v.active, None)
        entries, after2, visited, trace, pages = list_window(base, sealed, live, after, 3)
        w += 1
        print(f'window {w} after {after!r}: base page {[n for n, _ in pages[0]]} (more: {pages[1]}), sealed {pages[2]}, live {pages[3]}')
        for key, layers, serial in trace: print(f'   {key!r}: {layers} -> {"listed " + str(serial) if serial else "hidden (whiteout)"}')
        print(f'   visited {visited}, continuation {after2!r}')
        after = after2
        if after is None: break
    print()

    print('## readdir: LayerFS test kernel_directory.rs (2 x PAGE_ROWS + 2 whiteouts over base names)')
    n = 2 * PAGE_ROWS + 2
    fixture = ['.git', 'alias', 'cache', 'file', 'node_modules', 'output', 'symlink']
    base = sorted([(f'!{i:04}', 2) for i in range(n)] + [(f, 2) for f in fixture], key=lambda x: name_bytes(x[0]))
    live = sorted([(f'!{i:04}', None) for i in range(n)] + [('zz-local', 99)], key=lambda x: name_bytes(x[0]))
    after, w = None, 0
    while True:
        entries, after, visited, _, _ = list_window(base, [], live, after)
        w += 1
        print(f'window {w}: visited {visited:,}, listed {len(entries)}, continuation {after!r}')
        if after is None: break
    print()

    print('## readdir of a directory of n names: windows and names held at once')
    print('| n names | whiteouts | windows | most names held in one window | overlayfs merged cache |')
    rng = random.Random(1)
    for n, white in ((1_000, 0), (100_000, 0), (100_000, 10_000), (1_000_000, 0)):
        names = sorted({f'f{rng.getrandbits(40):010x}' for _ in range(n)})
        while len(names) < n: names.append(f'g{len(names)}')
        names.sort(); base = [(x, 2) for x in names]
        live = [(x, None) for x in names[:white]]
        out, windows, held = list_all(base, [], live)
        assert len(out) == n - white
        print(f'| {n:,} | {white:,} | {windows:,} | {held:,} | {n:,} |')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2**20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.2f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]})')


# ---------- the pictures ----------
ORANGE = '#cf7b26'; BLUE = '#3275b4'; GREEN = '#318454'; RED = '#c34f4b'   # --color-plot-*
LSOFT = '#eae7f8'; LINK = '#554b74'                                         # --color-language-*
SURFACE = '#fefdf9'
W = 340


def box(o, x, y, w, h, fill=PAPER, stroke=INK, sw=1.1, dash=None, rx=3, opacity=1):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    op = f' opacity="{opacity}"' if opacity < 1 else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}{op}/>')


def cross(o, x, y, s=4):
    o.append(f'<path d="M {x - s} {y - s} L {x + s} {y + s} M {x + s} {y - s} L {x - s} {y + s}" stroke="{MUTED}" stroke-width="1.3"/>')


def rename_svg(fname):
    """rename.js, LayerFS run, last step: three rows in the live page, the tree shared."""
    fig = Figure(W, 330, 'After mv src lib in LayerFS: the live page holds a whiteout for src, a row binding lib to serial 7, and the root row; every file under lib keeps its serial and no byte is copied')
    o = fig.o
    fig.text(6, 16, 'mv src lib: what LayerFS wrote', fill=INK, halo=False, size=13, weight=600)
    # the view as a tree
    fig.text(6, 40, 'the view', fill=MUTED, halo=False, size=11.5)
    def node(x, y, label, serial, look):
        w = 8 + 6.6 * len(label) + 22
        stroke = {'plain': MUTED, 'live': ORANGE, 'shared': GREEN, 'white': MUTED}[look]
        fill = {'plain': PAPER, 'live': '#f6e4d1', 'shared': PAPER, 'white': PAPER}[look]
        box(o, x, y, w, 20, fill, stroke, 1.6 if look != 'plain' else 1, '4 3' if look == 'white' else None)
        fig.text(x + 5, y + 14, label, fill=INK, halo=False, size=12)
        fig.text(x + w - 4, y + 14, str(serial), anchor='end', fill=MUTED, halo=False, size=10.5)
        return x + w
    node(6, 48, '/', 1, 'live')
    o.append(f'<path d="M 16 68 V 132 M 16 84 H 30 M 16 132 H 30" fill="none" stroke="{MUTED}"/>')
    end = node(30, 74, 'lib/', 7, 'live')
    node(end + 8, 74, 'src', '', 'white'); cross(o, end + 8 + 30, 84, 3)
    o.append(f'<path d="M 42 94 V 118 M 42 108 H 54" fill="none" stroke="{GREEN}"/>')
    x = 54
    for label, s in (('main.rs', 12), ('parse.rs', 13), ('net/', 14)):
        x = node(x, 98, label, s, 'shared') + 4
    node(30, 122, 'build/', 8, 'plain')
    fig.text(6, 160, 'green: shared, untouched, the serials of src/', fill=MUTED, halo=False, size=11.5)
    # the live page
    fig.text(6, 186, 'live page of the Notebook: 3 rows', fill=INK, halo=False, size=12, weight=600)
    rows = [('fs_entry', '(1, "src")', 'whiteout, inherited 1'),
            ('fs_entry', '(1, "lib")', '→ 7, inherited 0'),
            ('fs_inode', '1 (the root)', 'entries 7, subdirs 4')]
    for j, (table, key, value) in enumerate(rows):
        y = 194 + 26 * j
        box(o, 6, y, W - 12, 22, '#f6e4d1', ORANGE, 1.4, '4 3' if j == 0 else None)
        fig.text(12, y + 15, table, fill=MUTED, halo=False, size=11.5)
        fig.text(74, y + 15, key, fill=INK, halo=False, size=12)
        fig.text(W - 12, y + 15, value, anchor='end', fill=INK, halo=False, size=12)
    fig.text(6, 290, 'rows under lib/: 0 · bytes copied: 0 · serials kept: all', fill=GREEN, halo=False, size=12, weight=600)
    fig.text(6, 310, 'overlayfs: EXDEV, then mv copies every file of src/;', fill=RED, halo=False, size=11.5)
    fig.text(6, 325, 'with redirect_dir=on it copies up src/ itself and sets an xattr', fill=RED, halo=False, size=11.5)
    fig.save(fname)


def merge_svg(fname):
    """merge.js, small directory, last window."""
    fig = Figure(W, 300, 'The last window of listing the repository root: the Base page, the sealed rows and the live rows merged in name order, three keys per window; src is hidden by its whiteout, build is the new directory from the live page')
    o = fig.o
    fig.text(6, 16, 'window 3 of 3 (3 keys per window; LayerFS: 1,024)', fill=INK, halo=False, size=12.5, weight=600)
    cols = [('Base page', [('src', '7'), ('tests', '6')], PAPER, RULE),
            ('sealed', [('src', None)], PAPER, BLUE),
            ('live', [('notes.md', '100')], PAPER, ORANGE)]
    cw = (W - 12 - 2 * 6) / 3
    for j, (title, items, fill, stroke) in enumerate(cols):
        x = 6 + j * (cw + 6)
        fig.text(x + cw / 2, 40, title, anchor='middle', fill=INK, halo=False, size=12, weight=600)
        for k, (name, serial) in enumerate(items):
            y = 48 + 26 * k
            box(o, x, y, cw, 22, SURFACE if j == 0 else fill, MUTED if serial is None else stroke, 1.4, '4 3' if serial is None else None)
            fig.text(x + 6, y + 15, name, fill=INK, halo=False, size=12)
            if serial is None: cross(o, x + cw - 10, y + 11, 3.5)
            else: fig.text(x + cw - 6, y + 15, serial, anchor='end', fill=MUTED, halo=False, size=11)
    fig.text(6, 128, 'keys visited in name order', fill=MUTED, halo=False, size=11.5)
    steps = [('notes.md', 'live → 100', 'listed'), ('src', 'Base 7, sealed ×', 'hidden'), ('tests', 'Base → 6', 'listed')]
    for k, (key, why, verdict) in enumerate(steps):
        y = 136 + 24 * k
        fig.text(10, y + 14, f'{k + 1}.', fill=MUTED, halo=False, size=12)
        fig.text(28, y + 14, key, fill=INK, halo=False, size=12, weight=600)
        fig.text(110, y + 14, why, fill=MUTED, halo=False, size=12)
        fig.text(W - 8, y + 14, verdict, anchor='end', fill=GREEN if verdict == 'listed' else MUTED, halo=False, size=12)
    fig.text(6, 228, 'the whole listing, 8 names over 3 windows:', fill=INK, halo=False, size=12, weight=600)
    names = ['.gitignore', 'Cargo.toml', 'README.md', 'build', 'docs', 'lib', 'notes.md', 'tests']
    line, y = '', 246
    for nme in names:
        if len(line + ' ' + nme) > 44:
            fig.text(6, y, line, fill=INK, halo=False, size=12); y += 16; line = nme
        else: line = (line + '  ' + nme).strip()
    fig.text(6, y, line, fill=INK, halo=False, size=12)
    fig.text(6, y + 22, 'no continuation: the directory is listed', fill=MUTED, halo=False, size=11.5)
    fig.save(fname)


def cost_svg(fname):
    """bars on log scales: LayerFS against overlayfs, at m or n = 500 and 25,000"""
    panels = [
        ('Rename a directory of m files: files copied', 'overlayfs with redirect_dir copies none either', [0, 0], [500, 25_000]),
        ('Prove m removed names gone, at rmdir: names read', 'LayerFS reads one count instead', [0, 0], [1_000, 50_000]),
        ('List a directory of n names: most held at once', 'LayerFS: one window, at most 1,024 per list', [500, 1_024], [500, 25_000]),
    ]
    PH = 34 + 2 * 30
    fig = Figure(W, 44 + len(panels) * (PH + 10), 'Bars on a log scale: renaming a directory copies no file in LayerFS and every file in overlayfs by default; proving a directory empty reads one count in LayerFS and the merged list in overlayfs; a listing holds at most a window of names in LayerFS and the whole directory in overlayfs')
    o = fig.o
    x0, x1, top = 58, 290, 10 ** 5
    X = lambda v: x0 + (x1 - x0) * math.log10(max(v, 1)) / math.log10(top)
    fig.text(6, 14, 'log scale, m or n = 500 and 25,000', fill=INK, halo=False, size=12, weight=600)
    o.append(f'<rect x="6" y="22" width="14" height="9" rx="2" fill="{GREEN}"/>')
    fig.text(24, 31, 'LayerFS', fill=MUTED, halo=False, size=11.5)
    o.append(f'<rect x="84" y="22" width="14" height="9" rx="2" fill="{RED}"/>')
    fig.text(102, 31, 'overlayfs, default options', fill=MUTED, halo=False, size=11.5)
    y = 44
    for title, note, ours, theirs in panels:
        fig.text(6, y + 12, title, fill=INK, halo=False, size=11.5, weight=600)
        fig.text(6, y + 27, note, fill=MUTED, halo=False, size=11)
        for k, size in enumerate(('500', '25,000')):
            yy = y + 34 + 30 * k
            fig.text(6, yy + 15, size, fill=MUTED, halo=False, size=11.5)
            for j, (v, col) in enumerate(((ours[k], GREEN), (theirs[k], RED))):
                by = yy + 2 + 13 * j
                if v == 0:
                    o.append(f'<line x1="{x0}" y1="{by:.1f}" x2="{x0}" y2="{by + 11:.1f}" stroke="{col}" stroke-width="2"/>')
                    fig.text(x0 + 5, by + 10, '0', fill=col, halo=False, size=11)
                else:
                    o.append(f'<rect x="{x0}" y="{by:.1f}" width="{X(v) - x0:.1f}" height="11" rx="1.5" fill="{col}"/>')
                    fig.text(X(v) + 4, by + 10, f'{v:,}', fill=col, halo=False, size=11)
        y += PH + 10
    fig.save(fname)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    rename_svg(os.path.join(out, 'rename.svg'))
    merge_svg(os.path.join(out, 'merge.svg'))
    cost_svg(os.path.join(out, 'cost.svg'))
    if '--model' in sys.argv: model()
