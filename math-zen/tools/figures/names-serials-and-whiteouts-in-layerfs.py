# Figures and numbers for "Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS"
# (chapter 3 of the LayerFS Overlay):
#
#   python3 tools/figures/names-serials-and-whiteouts-in-layerfs.py \
#       ../find-peace-in-math/notes/names-serials-and-whiteouts-in-layerfs/assets [--model]
#
# rename.svg    the plain version of rename.js (its step 8): call 2's mv src lib on both
#               systems; overlayfs's 1,000 copies against LayerFS's three rows.
# stickers.svg  the plain version of stickers.js (its last step): call 3's rm -r build and
#               a lookup of build at call 130, through overlayfs's stack and LayerFS's view.
# merge.svg     the plain version of merge.js (its last step): ls / as an ordered merge of
#               the Base's names and the Notebook's rows, windows of 4 keys.
# cost.svg      bars: files a directory rename copies, names an rmdir reads, names a listing
#               holds, layers a lookup of a removed name asks at call 4 and call 130.
# Always pass the assets folder (or another folder) as the first argument.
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
import bisect, importlib.util, math, os, random, resource, sys, time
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
        self.next_serial = 70_002           # illustrative, as on chapter 2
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
# Serials are illustrative and match chapter 2: root 1, src 2, README.md 7, build 8,
# big.txt 9; a few files under src from 12.
SRC = {'big.txt': 9, 'main.rs': 12, 'net': 14}
NET = {'http.rs': 15, 'tcp.rs': 16}
ROOT = {'.gitignore': 3, 'Cargo.toml': 4, 'README.md': 7, 'build': 8, 'docs': 5, 'src': 2, 'tests': 6}


def scenario(build_files=100):   # build/ holds 100 files in the shared story
    build = {f'out{i}.o': 200 + i for i in range(build_files)}
    dirs = {1: ROOT, 2: SRC, 14: NET, 8: build, 5: {}, 6: {}}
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

    print('## The story, one call per command, each over an empty Notebook (rows written)')
    def op(v, label, fn, *args):
        s0, w0, b0 = v.seeks, v.writes, v.base_reads
        out = fn(*args)
        rows = sum(len(g) for g in v.entry.values()) + sum(len(g) for g in v.inode.values())
        print(f'{label:<34} seeks {v.seeks - s0:>2}, base facts {v.base_reads - b0:>2}, rows written {v.writes - w0:>3}, rows in the Notebook {rows:>3}')
        return out
    # call 2: mv src lib over the Base of commit 1
    v, build = scenario()
    op(v, 'call 2: mv src lib', v.rename, 1, 'src', 1, 'lib')
    for (p, n), g in sorted(v.entry.items()):
        for gen, (ino, inh) in g.items(): print(f'   ({p}, {n!r}) -> {ino}, inherited {int(inh)}')
    # call 3: rm -r build over the Base of commit 2 (lib bound to 2, no src)
    v, build = scenario()
    v.base_dirs[1] = {k: x for k, x in ROOT.items() if k != 'src'} | {'lib': 2}
    w0 = v.writes
    for k, name in enumerate(build):
        if k == 0: op(v, f'call 3: rm build/{name}', v.remove, 8, name, False)
        else: v.remove(8, name, False)
    op(v, 'call 3: rmdir build', v.remove, 1, 'build', True)
    rows = sum(len(g) for g in v.entry.values()) + sum(len(g) for g in v.inode.values())
    white = sum(1 for g in v.entry.values() for x in g.values() if x[0] is None)
    print(f'call 3: rm -r build ({len(build)} files): {v.writes - w0} row writes, {rows} rows '
          f'({white} whiteouts, {len(v.inode)} inode rows) = 2m + 3')
    # call 4: create notes.md over the Base of commit 3 (no build)
    v, _ = scenario()
    v.base_dirs[1] = {k: x for k, x in ROOT.items() if k not in ('src', 'build')} | {'lib': 2}
    new = op(v, 'call 4: create notes.md', v.create, 1, 'notes.md', FILE)
    print(f'   notes.md is serial {new:,}; its 4 KiB of data is one more row, a cell (chapter 4): 4 rows')
    # the other operations, on one view, for the row counts the page quotes
    v, _ = scenario()
    new = op(v, 'create notes.md', v.create, 1, 'notes.md', FILE)
    op(v, 'ln notes.md docs/notes.md', v.link, new, 5, 'notes.md')
    op(v, 'mv src docs/lib (path docs)', v.rename, 1, 'src', 5, 'lib', ['docs'])
    try:
        op(v, 'mv docs/lib docs/lib/net/x', v.rename, 5, 'lib', 14, 'x', ['docs', 'lib', 'net'])
    except AssertionError as e:
        print(f'{"mv docs/lib docs/lib/net/x":<34} refused: {e}; walked root -> docs -> lib (2)')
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

    print('## readdir: ls / in one call that made all four changes (merge.js), window of 4 keys')
    base = sorted(((k + '/' if k in ('build', 'docs', 'src', 'tests') else k), x) for k, x in ROOT.items())
    base.sort(key=lambda x: name_bytes(x[0]))
    live = sorted([('build/', None), ('lib/', 2), ('notes.md', 70_002), ('src/', None)], key=lambda x: name_bytes(x[0]))
    after, w, listed, keys = None, 0, [], 0
    while True:
        entries, after2, visited, trace, pages = list_window(base, [], live, after, 4)
        w += 1; listed += entries; keys += visited
        print(f'window {w} after {after!r}: base page {[n for n, _ in pages[0]]} (more: {pages[1]}), live {pages[3]}')
        for key, layers, serial in trace: print(f'   {key!r}: {layers} -> {"listed " + str(serial) if serial else "hidden (whiteout)"}')
        after = after2
        if after is None: break
    print(f'{w} windows, {keys} keys visited, {len(listed)} names listed: {[n for n, _ in listed]}')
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
    per_call()
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2**20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.2f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]})')


# ---------- overlayfs call after call: chapter 1's stack model, replayed ----------

def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def stack_plates():
    """the plates of layerfs-overlay-stack.py's play(): [B's merged tree, call 3's upper,
    call 4's, ..., call 130's]. play() keeps one list and mutates it in place; the last
    Mount it builds holds that list."""
    S = load('layerfs-overlay-stack')
    seen = {}

    class Recorded(S.Mount):
        def __init__(self, plates):
            super().__init__(plates)
            seen['plates'] = plates
    S.Mount = Recorded
    ev = S.play()
    return S, seen['plates'], ev


def per_call():
    S, plates, ev = stack_plates()
    print('## Names call after call: overlayfs (chapter 1 stack model) against LayerFS')
    by = {e['call']: e for e in ev}
    print(f"call 2's mv copies {by[2]['copied_now']:,} B; agent B's merged tree is then extracted as one plate "
          f"({by['B']['extract']:,} B), which flattens call 2's copies and whiteout; call 3's whiteout stays")
    print(f'plates after call {S.LAST_OK}: {len(plates)} (B\'s tree + calls 3..{S.LAST_OK})')
    print('| call N | lower layers | lookup of build: layers to the whiteout | lookup of README.md | layers holding / (ls /) '
          '| layers holding lib/ | whiteouts in the stack | LayerFS layers asked |')
    for n in (4, 5, 10, 50, 100, 129, 130):
        lowers = plates[:n - 2]                       # call n mounts over B's tree + calls 3..n-1
        m = S.Mount(lowers)
        _, build_steps = m.find('build')
        _, readme_steps = m.find('README.md')
        layers = m.layers()
        holding_root = len(layers)                    # every layer has its own root directory
        holding_lib = sum(1 for l in layers if l.get('lib', ('?',))[0] == 'd')
        white = sum(1 for l in lowers for e in l.values() if e[0] == 'w')
        print(f'| {n} | {len(lowers)} | {build_steps} | {readme_steps} | {holding_root} | {holding_lib} | {white} | 2 |')
    print('build at call N: N - 2 layers (upper, then calls N-1 .. 3); LayerFS: the call\'s empty Notebook, then '
          'the Base, which has no build after commit 3')


# ---------- the pictures (geometry as rename.js, stickers.js, merge.js) ----------
HERE = os.path.dirname(os.path.abspath(__file__))
ORANGE = '#cf7b26'; BLUE = '#3275b4'; GREEN = '#318454'; RED = '#c34f4b'   # --color-plot-*
TONE_SOFT = '#eae7f8'; TONE = '#554b74'                                     # --color-language-*
SURFACE = '#fefdf9'
W = 340


def mix(hex_colour, p):
    """hex_colour at p % over white, as the pictures' color-mix() does (in sRGB here)"""
    c = [int(hex_colour[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(255 + (v - 255) * p / 100):02x}' for v in c)


def esc(t):
    return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def rect(o, x, y, w, h, fill='none', stroke='none', sw=1, dash=None, rx=3, opacity=1):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    op = f' opacity="{opacity}"' if opacity < 1 else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}{op}/>')


def line(o, x1, y1, x2, y2, col, sw=1, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{sw}"{d}/>')


def cross(o, cx, cy, r=3.5, sw=1.4):
    o.append(f'<path d="M {cx - r} {cy - r} L {cx + r} {cy + r} M {cx + r} {cy - r} L {cx - r} {cy + r}" stroke="{MUTED}" stroke-width="{sw}" fill="none"/>')


def dots(o, x0, y0, cols, pitch, size, n, fill):
    d = ''.join(f'M{x0 + (i % cols) * pitch:.2f} {y0 + (i // cols) * pitch:.2f}h{size}v{size}h-{size}z' for i in range(n))
    o.append(f'<path d="{d}" fill="{fill}"/>')


def sticker(fig, x, y, w, h, label):
    rect(fig.o, x, y, w, h, PAPER, MUTED, 1.4, '4 3')
    cross(fig.o, x + w - 9, y + h / 2)
    if label: fig.text(x + 6, y + h / 2 + 4, esc(label), halo=False, size=11)


def arrow_right(o, x0, y, x1, col, sw=1.4, dash=None):
    line(o, x0, y, x1 - 4, y, col, sw, dash)
    o.append(f'<path d="M{x1 - 6} {y - 3.5} L{x1} {y} L{x1 - 6} {y + 3.5} Z" fill="{col}"/>')


def arrow_down(o, x, y0, y1, col, sw=2.2):
    line(o, x, y0, x, y1 - 4, col, sw)
    o.append(f'<path d="M{x - 4.5} {y1 - 7} L{x} {y1} L{x + 4.5} {y1 - 7} Z" fill="{col}"/>')


def pills(fig, lit, call, x0=56, step=70, w=64):
    fig.text(6, 17, esc(call), fill=INK, halo=False, size=11.5, weight=700)
    for k, p in enumerate(('mount', 'run', 'commit', 'unmount')):
        x = x0 + k * step
        on = p == lit
        rect(fig.o, x, 5, w, 17, TONE_SOFT if on else PAPER, TONE if on else RULE, 1.6 if on else 1, rx=8.5)
        fig.text(x + w / 2, 17.5, p, anchor='middle', fill=TONE if on else MUTED, halo=False, size=11, weight=700 if on else None)


def rename_svg(fname):
    """rename.js at its step 8: both systems have finished the rename"""
    fig = Figure(W, 384, 'mv src lib in call 2. overlayfs copied all 1,000 files of src into its upper layer, 29,257,728 bytes, and a whiteout hides src; LayerFS wrote three rows, a whiteout over src, lib bound to the same serial 2 and the root, and the 1,000 files under serial 2 did not move')
    o = fig.o
    T = lambda x, y, t, **kw: fig.text(x, y, esc(t), halo=False, size=kw.pop('size', 11), **kw)
    pills(fig, 'run', 'Call 2')
    # overlayfs
    OVY, OVH, OVW, LX, UX = 46, 112, 146, 6, 188
    T(6, 38, 'overlayfs', fill=RED, weight=700, size=12)
    T(W - 6, 38, 'default options', anchor='end')
    rect(o, LX, OVY, OVW, OVH, SURFACE, MUTED, 1.2, rx=5)
    rect(o, UX, OVY, OVW, OVH, PAPER, RED, 1.2, rx=5)
    T(LX + 7, OVY + 15, 'lower · src/', fill=INK, weight=600, size=11.5)
    T(LX + OVW - 7, OVY + 15, 'read-only', anchor='end')
    T(UX + 7, OVY + 15, 'upper · lib/', fill=INK, weight=600, size=11.5)
    T(UX + OVW - 7, OVY + 15, 'copies', anchor='end')
    dots(o, UX + 8, OVY + 24, 40, 3.25, 2.4, 1000, RED)
    sticker(fig, LX + 18, OVY + 38, OVW - 36, 30, 'src: hidden')
    rect(o, 6, 166, W - 12, 9, RED, rx=2)
    T(6, 189, '29,257,728 bytes copied · 1,000 of 1,000 files', fill=RED, weight=600)
    line(o, 6, 196, W - 6, 196, RULE)
    # LayerFS
    LY, BW, NX, NW, LH = 214, 218, 230, 104, 132
    TX, TW, TH = 12, 84, 16
    slot = lambda k: LY + 36 + 19 * k
    BX, BXW = 110, 108
    T(6, LY - 8, 'LayerFS', fill=TONE, weight=700, size=12)
    T(W - 6, LY - 8, 'the Notebook starts empty', anchor='end')
    rect(o, 6, LY, BW, LH, SURFACE, RULE, 1.4, rx=6)
    T(13, LY + 15, 'Base: the commit call 2 mounted', weight=700, size=11.5)
    T(TX, LY + 30, '/ · serial 1', fill=INK, weight=600)
    rect(o, 80, LY + 20, 34, 14, mix(ORANGE, 24), ORANGE, 1.2)
    T(97, LY + 30.5, 'time', anchor='middle', fill=INK)
    by, bh = slot(0), slot(4) + TH - slot(0)
    rect(o, BX, by, BXW, bh, mix(GREEN, 8), GREEN, 1.6, rx=4)
    T(BX + 6, by + 13, 'serial 2', fill=GREEN, weight=700)
    dots(o, BX + 6, by + 19, 40, 2.4, 1.8, 1000, GREEN)
    T(BX + BXW / 2, by + bh - 5, '1,000 stay put', anchor='middle', fill=GREEN, weight=700)
    for k, (name, serial) in enumerate((('README.md', '7'), ('build/', '8'), ('docs/', '5'))):
        rect(o, TX, slot(k), TW, TH, PAPER, MUTED, 1)
        T(TX + 5, slot(k) + 12, name, fill=INK)
        T(TX + TW - 5, slot(k) + 12, serial, anchor='end')
    rect(o, TX, slot(4), TW, TH, PAPER, MUTED, 1)
    arrow_right(o, TX + TW, slot(4) + TH / 2, BX, MUTED, 1.3, '2 3')
    # the Notebook
    rect(o, NX, LY, NW, LH, mix(ORANGE, 6), ORANGE, 1.4, rx=6)
    T(NX + 7, LY + 15, 'Notebook', fill=ORANGE, weight=700, size=11.5)
    for k, (key, value, white) in enumerate((('1, src', '×', True), ('1, lib', '→ 2', False), ('inode 1', 'time', False))):
        y = LY + 26 + 29 * k
        if white: rect(o, NX + 7, y, NW - 14, 24, PAPER, MUTED, 1.4, '4 3')
        else: rect(o, NX + 7, y, NW - 14, 24, mix(ORANGE, 22), ORANGE, 1.4)
        T(NX + 13, y + 16, key, fill=INK)
        T(NX + NW - 13, y + 16, value, anchor='end', fill=MUTED if white else INK, weight=700)
    T(NX + 7, LY + LH - 9, '3 rows', fill=ORANGE, weight=600)
    sticker(fig, TX - 3, slot(4) - 1.5, TW + 6, TH + 3, 'src')
    rect(o, TX, slot(3), TW, TH, mix(ORANGE, 22), ORANGE, 1.4)
    T(TX + 5, slot(3) + 12, 'lib/', fill=INK)
    T(TX + TW - 5, slot(3) + 12, '2', anchor='end', fill=INK)
    arrow_right(o, TX + TW, slot(3) + TH / 2, BX, ORANGE, 1.6)
    rect(o, 6, 356, W - 12, 9, PAPER, RULE, 1, rx=2)
    line(o, 6.5, 354, 6.5, 367, GREEN, 2.4)
    T(6, 379, '0 bytes copied · 3 rows written', fill=GREEN, weight=600)
    fig.save(fname)


def stickers_svg(fname):
    """stickers.js at its last step: call 130"""
    fig = Figure(W, 372, 'rm -r build in call 3, seen at call 130: LayerFS wrote 203 rows in call 3 and its commit left no build in the Base, so a lookup asks 2 layers; overlayfs kept call 3’s whiteout as a layer, and a lookup of build walks 128 layers to reach it')
    o = fig.o
    T = lambda x, y, t, **kw: fig.text(x, y, esc(t), halo=False, size=kw.pop('size', 11), **kw)
    pills(fig, 'run', 'Call 130', 70, 67, 61)
    # zone A, faded: call 3, done
    o.append('<g opacity="0.4">')
    T(6, 40, 'rm -r build, in call 3', fill=INK, weight=700, size=12)
    rect(o, 6, 48, 156, 124, SURFACE, RULE, 1.4, rx=6)
    rect(o, 12, 54, 120, 17, PAPER, MUTED, 1)
    T(18, 66, 'build/ in / · 100 files', fill=INK)
    T(84, 126, 'gone from the next Base', anchor='middle', fill=INK, weight=600)
    rect(o, 172, 48, 162, 124, mix(ORANGE, 6), ORANGE, 1.4, rx=6)
    T(180, 64, 'LayerFS: call 3’s Notebook', fill=ORANGE, weight=700, size=11.5)
    T(253, 110, 'deleted with the call', anchor='middle')
    T(253, 128, 'call 4 starts empty', anchor='middle')
    o.append('</g>')
    line(o, 6, 182, W - 6, 182, RULE)
    T(6, 198, 'ls build, at call 130', fill=INK, weight=700, size=12)
    # overlayfs's stack
    SX, SW, SL = 8, 80, 94
    T(6, 214, 'overlayfs · 128 layers', fill=RED, weight=700)
    bY = 356 - 13
    rect(o, SX, bY, SW, 13, SURFACE, MUTED, 1.1, rx=2)
    T(SL, bY + 10, 'B’s merged tree')
    c3 = bY - 2 - 13
    rect(o, SX, c3, SW, 13, mix(RED, 14), RED, 1.2, rx=2)
    sticker(fig, SX + 13, c3 - 1.5, 54, 16, 'build')
    T(SL, c3 + 10, 'call 3’s layer', fill=RED)
    h = 126 * 0.7
    top = c3 - 1 - h
    rect(o, SX, top, SW, h, RED, rx=0, opacity=0.85)
    T(SL, top + h / 2 + 4, 'calls 4 … 129', fill=RED)
    uY = top - 11
    rect(o, SX, uY, SW, 9, PAPER, RED, 1, '3 2', rx=2)
    T(SL, uY + 8, 'call 130’s upper', fill=RED)
    arrow_down(o, 48, uY - 8, c3, INK)
    # LayerFS
    lx, lw = 190, 144
    T(lx, 214, 'LayerFS · 2 layers', fill=TONE, weight=700)
    rect(o, lx, 222, lw, 30, mix(ORANGE, 6), ORANGE, 1.4, rx=5)
    T(lx + 8, 241, 'Notebook: empty')
    rect(o, lx, 262, lw, 94, SURFACE, INK, 2.4, rx=5)
    T(lx + 8, 277, 'Base: the names of /', weight=700)
    for k, n in enumerate(('README.md', 'docs/', 'lib/', 'notes.md')):
        x, y = lx + 5 + (k % 2) * 76, 286 + (k // 2) * 21
        rect(o, x, y, 58 if k % 2 else 72, 16, PAPER, MUTED, 1)
        T(x + 4, y + 12, n, fill=INK)
    T(lx + lw - 8, 348, 'no build here', anchor='end', fill=INK, weight=600)
    arrow_down(o, lx + lw - 14, 204, 264, INK)
    fig.save(fname)


def merge_svg(fname):
    """merge.js at its last step: ls / finished, 3 windows of 4 keys"""
    fig = Figure(W, 344, 'ls / as two sorted lists zipped into one: the Base’s names of / and the Notebook’s rows, in windows of 4 keys (1,024 in LayerFS); stickers hide build/ and src/, and 7 names are printed after 9 keys and 3 windows. overlayfs at call 130 reads / in 129 layers; LayerFS in 2')
    o = fig.o
    T = lambda x, y, t, **kw: fig.text(x, y, esc(t), halo=False, size=kw.pop('size', 11), **kw)
    CB, CO, CN, CW = 6, 120, 234, 100
    slot = lambda k: 70 + 22 * k
    T(6, 16, 'ls / inside one call', fill=INK, weight=700, size=12)
    T(W - 6, 16, 'window: 4 keys here, 1,024 in LayerFS', anchor='end')
    T(CB, 40, 'Base', weight=700, size=11.5); T(CB, 53, 'names of /')
    T(CO, 40, 'ls prints', fill=INK, weight=700, size=11.5)
    T(CN, 40, 'Notebook', fill=ORANGE, weight=700, size=11.5); T(CN, 53, 'rows of /')

    def tag(x, y, name, serial, look, opacity=1):
        if opacity < 1: o.append(f'<g opacity="{opacity}">')
        if look == 'white':
            rect(o, x, y, CW, 18, PAPER, MUTED, 1.4, '4 3'); cross(o, x + CW - 10, y + 9)
            T(x + 6, y + 13, name)
        else:
            rect(o, x, y, CW, 18, mix(ORANGE, 22) if look == 'note' else SURFACE, ORANGE if look == 'note' else MUTED, 1.4 if look == 'note' else 1)
            T(x + 5, y + 13, name, fill=INK); T(x + CW - 5, y + 13, serial, anchor='end')
        if opacity < 1: o.append('</g>')
    base = [('.gitignore', '3'), ('Cargo.toml', '4'), ('README.md', '7'), ('build/', '8'), ('docs/', '5'), ('src/', '2'), ('tests/', '6')]
    note = [('build/', None), ('lib/', '2'), ('notes.md', '70,002'), ('src/', None)]
    for k, (n, s) in enumerate(base): tag(CB, slot(k), n, s, 'base', 0.28)
    for k, (n, s) in enumerate(note): tag(CN, slot(k), n, s, 'white' if s is None else 'note', 0.28)
    out = [('.gitignore', '3', 'base'), ('Cargo.toml', '4', 'base'), ('README.md', '7', 'base'), ('docs/', '5', 'base'),
           ('lib/', '2', 'note'), ('notes.md', '70,002', 'note'), ('tests/', '6', 'base')]
    for k, (n, s, look) in enumerate(out): tag(CO, slot(k), n, s, look)
    T(CO, slot(7) + 10, '3 windows, 9 keys', fill=TONE, weight=700)
    T(CO, slot(7) + 24, 'nothing kept between', fill=TONE)
    S = 270
    line(o, 6, S - 14, W - 6, S - 14, RULE)
    T(6, S + 2, 'Copies of / that ls / reads, at call 130', fill=INK, weight=600, size=11.5)
    T(6, S + 22, 'overlayfs', fill=RED, weight=600)
    u = 200 / 129
    d = ''.join(f'M{92 + k * u:.2f} {S + 12}h{max(0.6, u - 0.45):.2f}v11h-{max(0.6, u - 0.45):.2f}z' for k in range(129))
    o.append(f'<path d="{d}" fill="{RED}"/>')
    T(297, S + 22, '129', fill=RED, weight=600)
    T(6, S + 40, 'LayerFS', fill=TONE, weight=600)
    rect(o, 92, S + 30, 3.4, 11, ORANGE, rx=0); rect(o, 97, S + 30, 3.4, 11, MUTED, rx=0)
    T(106, S + 40, '2: the Notebook and the Base', fill=TONE, weight=600)
    T(6, S + 60, 'held in memory: overlayfs, every name; LayerFS, ≤ 1,024 a list')
    fig.save(fname)


def cost_svg(fname):
    """bars on log scales: LayerFS against overlayfs"""
    panels = [
        ('Rename a directory of m files: files copied', 'overlayfs with redirect_dir copies none either', ('m = 500', 'm = 25,000'), [0, 0], [500, 25_000]),
        ('Prove m removed names gone, at rmdir: names read', 'LayerFS reads one count instead', ('m = 500', 'm = 25,000'), [0, 0], [1_000, 50_000]),
        ('List a directory of n names: most held at once', 'LayerFS: one window, at most 1,024 per list', ('n = 500', 'n = 25,000'), [500, 1_024], [500, 25_000]),
        ('Look up build, removed in call 3: layers asked', 'the same lookup at a later call', ('call 4', 'call 130'), [2, 2], [2, 128]),
    ]
    PH = 34 + 2 * 30
    fig = Figure(W, 44 + len(panels) * (PH + 10), 'Bars on a log scale: renaming a directory copies no file in LayerFS and every file in overlayfs by default; proving a directory empty reads one count in LayerFS and the merged list in overlayfs; a listing holds at most a window of names in LayerFS and the whole directory in overlayfs; a lookup of a name removed in call 3 asks 2 layers in LayerFS at any call and 128 in overlayfs at call 130')
    o = fig.o
    x0, x1, top = 76, 290, 10 ** 5
    X = lambda v: x0 + (x1 - x0) * math.log10(max(v, 1)) / math.log10(top)
    fig.text(6, 14, 'log scale', fill=INK, halo=False, size=12, weight=600)
    o.append(f'<rect x="6" y="22" width="14" height="9" rx="2" fill="{GREEN}"/>')
    fig.text(24, 31, 'LayerFS', fill=MUTED, halo=False, size=11.5)
    o.append(f'<rect x="84" y="22" width="14" height="9" rx="2" fill="{RED}"/>')
    fig.text(102, 31, 'overlayfs, default options', fill=MUTED, halo=False, size=11.5)
    y = 44
    for title, note, sizes, ours, theirs in panels:
        fig.text(6, y + 12, title, fill=INK, halo=False, size=11.5, weight=600)
        fig.text(6, y + 27, note, fill=MUTED, halo=False, size=11)
        for k, size in enumerate(sizes):
            yy = y + 34 + 30 * k
            fig.text(6, yy + 15, size, fill=MUTED, halo=False, size=11)
            for j, (v, col) in enumerate(((ours[k], GREEN), (theirs[k], RED))):
                by = yy + 2 + 13 * j
                if v == 0:
                    o.append(f'<line x1="{x0}" y1="{by:.1f}" x2="{x0}" y2="{by + 11:.1f}" stroke="{col}" stroke-width="2"/>')
                    fig.text(x0 + 5, by + 10, '0', fill=col, halo=False, size=11)
                else:
                    o.append(f'<rect x="{x0}" y="{by:.1f}" width="{max(2, X(v) - x0):.1f}" height="11" rx="1.5" fill="{col}"/>')
                    fig.text(max(x0 + 2, X(v)) + 4, by + 10, f'{v:,}', fill=col, halo=False, size=11)
        y += PH + 10
    fig.save(fname)


if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(out, exist_ok=True)
    rename_svg(os.path.join(out, 'rename.svg'))
    stickers_svg(os.path.join(out, 'stickers.svg'))
    merge_svg(os.path.join(out, 'merge.svg'))
    cost_svg(os.path.join(out, 'cost.svg'))
    if '--model' in sys.argv: model()
