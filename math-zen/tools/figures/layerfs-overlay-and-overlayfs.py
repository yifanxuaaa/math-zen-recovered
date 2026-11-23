# Figure, and the shared Notebook model, for "Why LayerFS Has Its Own Overlay: LayerFS and overlayfs".
#
#   python3 tools/figures/layerfs-overlay-and-overlayfs.py \
#       ../find-peace-in-math/notes/layerfs-overlay-and-overlayfs/assets [--model]
#
# throughput.svg  LayerFS 1.0.0's release fio ratios against libfuse passthrough, as the
#                 LayerFS 2.0 README quotes them: where a kernel filesystem wins.
# The page's other pictures have their own scripts: layerfs-overlay-intro.py (intro, cycle),
# layerfs-overlay-overlayfs.py (overlayfs), layerfs-overlay-stack.py (stack) and
# layerfs-overlay-layerfs.py (layerfs, percall), which imports this file's Notebook model.
# With --model it also prints the one-mount story's numbers (the cell row of the 40-byte
# edit, the Notebook rows per change) and the model's CPU time and peak RSS.
#
# The story (DESIGN.md, "The shared scenario", and the review's decided facts), with
# sizes taken from LayerFS's own tests and benchmarks:
#   the repository     70,000 files: LayerFS's largest test fixture
#                      (engine/crates/layerfs-store-service/tests/support/installed_store.rs).
#                      The files outside src/ and build/ are only counted; nothing reads them.
#   src/big.txt        24 MiB = 25,165,824 bytes: the larger file of LayerFS's
#                      core/crates/layerfs-content/tests/edit_localized.rs (8 and 24 MiB);
#                      40 bytes change at byte 9,000,000, the place used by the storage
#                      page "Files as Ropes and Trees in LayerFS". It is lib/big.txt after
#                      the rename.
#   src/               1,000 files: big.txt and 999 files of 4 KiB (the 1,000-file tier of
#                      the Project Init benchmark family, docs/general/benchmark_agent_report.md,
#                      and smallfile's 4 KiB files). Renamed to lib/.
#   build/             100 files of 4 KiB: the 100-file tier. Deleted.
#   notes.md           a new file of 4 KiB at the repository root.
#   README.md          4 KiB; the second agent changes it and commits first.
#
# The model is two small bookkeeping machines that play the story; it times nothing in
# LayerFS or the kernel.
#   Overlay   follows Documentation/filesystems/overlayfs.rst: copy_up copies the whole
#             file and creates its parent directories in the upper layer ("Non-directories");
#             rename(2) of a lower directory is EXDEV by default, so mv(1) copies the tree
#             and removes the old one; with redirect_dir=on the directory alone is copied up
#             ("renaming directories"); an unlink of a lower name leaves a whiteout, and
#             removing a merged directory leaves one whiteout for it ("whiteouts and opaque
#             directories"). A snapshot is a container engine archiving the upper directory
#             (docker commit; OCI image layers are tar archives).
#   Notebook  copies LayerFS 2.0 at 8676948f10 (engine/crates/):
#             layerfs-overlay/sql/schema.sql            one fs_inode row per changed inode per
#                                                       generation, one fs_entry row per changed
#                                                       name per generation (inode NULL = a
#                                                       whiteout), fs_data cells
#             layerfs-overlay/src/payload/cells.rs      Window::trim: a cell row keeps bytes up
#                                                       to its last written one, with a validity
#                                                       mask of ceil(len/8) bytes unless dense
#             layerfs-workspace/src/operations/namespace/rename.rs
#                                                       a rename unbinds the source, binds the
#                                                       destination and touches the parents'
#                                                       rows; "no row for anything beneath a
#                                                       moved directory"
#             .../namespace/remove.rs                   unlink: a whiteout where the lower view
#                                                       binds the name, and the inode keeps a
#                                                       row with nlink 0
#             layerfs-overlay/src/lifetime/generation.rs
#                                                       capture: active g becomes captured, g+1
#                                                       active; copies no rows
import math, os, resource, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED

CELL = 4096                 # layerfs-overlay contract/types.rs CELL_BYTES
MIB = 2 ** 20
BIG = 24 * MIB              # src/big.txt
EDIT_AT, EDIT_LEN = 9_000_000, 40
SMALL = 4096
REPO_FILES = 70_000         # installed_store.rs
SRC_FILES, BUILD_FILES = 1000, 100   # src/ holds big.txt and 999 small files

# ---------- the model ----------


class Overlay:
    """overlayfs as its kernel documentation describes it: what lands in the upper dir"""
    def __init__(self, lower, redirect_dir=False):
        self.lower = dict(lower)          # path -> ('f', size) | ('d', 0)
        self.upper = {}                   # path -> ('f', size) | ('d', 0) | ('w', 0) | ('r', from)
        self.redirect = redirect_dir
        self.copied = 0                   # bytes copied from lower to upper
        self.created = 0                  # objects created in the upper dir

    def _parents(self, path):
        parts = path.split('/')[:-1]
        for i in range(1, len(parts) + 1):
            p = '/'.join(parts[:i])
            if p not in self.upper:
                self.upper[p] = ('d', 0); self.created += 1

    def write(self, path, off, n):
        if path not in self.upper:        # copy_up: parents, then the whole file
            self._parents(path)
            kind, size = self.lower[path]
            self.upper[path] = ('f', size); self.copied += size; self.created += 1

    def create(self, path, size):
        self._parents(path)
        self.upper[path] = ('f', size); self.created += 1

    def rename_dir(self, src, dst):
        if self.redirect:                 # the directory alone is copied up, with a redirect;
            if src not in self.upper:     # what is already copied up under it moves with it
                self.created += 1
            for p in [p for p in self.upper if p.startswith(src + '/')]:
                self.upper[dst + p[len(src):]] = self.upper.pop(p)
            self.upper.pop(src, None)
            self.upper[dst] = ('r', src)
            self.upper[src] = ('w', 0); self.created += 1
            return 'redirect'
        # EXDEV: mv(1) copies the tree from the merged view (a copied-up file from the
        # upper layer, the rest from the lower), then removes the old one
        self.upper[dst] = ('d', 0); self.created += 1
        for p, (kind, size) in sorted(self.lower.items()):
            if p.startswith(src + '/'):
                q = dst + p[len(src):]
                size = self.upper[p][1] if p in self.upper else size
                self.upper[q] = (kind, size); self.copied += size; self.created += 1
        self.rmtree(src)
        return 'EXDEV'

    def rmtree(self, path):
        names = [p for p in self.lower if p.startswith(path + '/')]
        if path not in self.upper:                              # copied up to hold whiteouts
            self.upper[path] = ('d', 0); self.created += 1
        for p in names:
            self.upper[p] = ('w', 0); self.created += 1         # one whiteout per name
        for p in names:                                         # rmdir drops them all ...
            del self.upper[p]
        self.upper[path] = ('w', 0); self.created += 1          # ... and leaves one whiteout

    def snapshot_bytes(self):
        """bytes of file data in a layer made from this mount: every regular file in the
        upper dir and, for a directory renamed with redirect_dir, every file under it,
        since a layer is a tar archive of paths and the renamed paths are all new.
        (Docker's overlay2 driver tars the upper dir itself, and falls back to comparing
        the mount with its parent layer when the kernel has redirect_dir on; either way
        the files end up in the archive whole.)"""
        total = 0
        for path, (kind, v) in self.upper.items():
            if kind == 'f':
                total += v
            elif kind == 'r':
                for q, (k, size) in self.lower.items():
                    if k == 'f' and q.startswith(v + '/') and path + q[len(v):] not in self.upper:
                        total += size
        return total


def trim(offset, n):
    """layerfs-overlay payload/cells.rs Window::trim for one write inside one cell"""
    cell = offset - offset % CELL
    first = offset - cell
    last = first + n                      # stored prefix ends at the last written byte
    dense = first == 0
    mask = 0 if dense else math.ceil(last / 8)
    return cell, last, mask


class Notebook:
    """a Workspace's overlay file, one generation at a time"""
    def __init__(self, base):
        self.base = base                  # serial -> (parent, name, kind, size)
        self.children = {}
        for s, (parent, name, kind, size) in base.items():
            self.children.setdefault(parent, []).append(s)
        self.active, self.captured = 1, None
        self.entry, self.inode, self.data = {}, {}, {}   # keyed with the generation
        self.next_serial = max(base) + 1

    def rows(self, gen):
        return sum(1 for k in (*self.entry, *self.inode, *self.data) if k[-1] == gen)

    def bytes(self, gen):
        return sum(d + m for k, (d, m) in self.data.items() if k[-1] == gen)

    def _touch(self, serial):
        self.inode[(serial, self.active)] = True

    def write(self, serial, offset, n):
        cell, length, mask = trim(offset, n)
        self._touch(serial)
        self.data[(serial, cell, self.active)] = (length, mask)
        return length, mask

    def create(self, parent, name, size):
        s = self.next_serial; self.next_serial += 1
        self.entry[(parent, name, self.active)] = s
        self._touch(s); self._touch(parent)
        for off in range(0, size, CELL):
            cell, length, mask = trim(off, min(CELL, size - off))
            self.data[(s, cell, self.active)] = (length, mask)
        return s

    def rename(self, parent, name, new_name, serial):
        self.entry[(parent, name, self.active)] = None          # whiteout: the Base binds it
        self.entry[(parent, new_name, self.active)] = serial
        self._touch(parent)                                     # same parent: one inode row

    def unlink(self, parent, name, serial):
        self.entry[(parent, name, self.active)] = None
        self._touch(serial)                                     # nlink 0, kept as a row
        self._touch(parent)                                     # entries - 1

    def capture(self):
        self.captured, self.active = self.active, self.active + 1
        return 0                                                # rows copied


def base_tree():
    """the committed repository, by serial: 1 is the root"""
    base = {1: (0, '/', 'd', 0), 2: (1, 'src', 'd', 0), 3: (2, 'big.txt', 'f', BIG)}
    s = 4
    for i in range(SRC_FILES - 1):
        base[s] = (2, f'm{i:04}.py', 'f', SMALL); s += 1
    build = s; base[build] = (1, 'build', 'd', 0); s += 1
    for i in range(BUILD_FILES):
        base[s] = (build, f'o{i:03}.o', 'f', SMALL); s += 1
    base[s] = (1, 'README.md', 'f', SMALL); s += 1
    rest = s; base[rest] = (1, 'rest', 'd', 0); s += 1      # the other files, only counted
    for i in range(REPO_FILES - SRC_FILES - BUILD_FILES - 1):
        base[s] = (rest, f'r{i:05}', 'f', SMALL); s += 1
    return base


def lower_paths(base):
    def path(s):
        parent, name, kind, size = base[s]
        return name if parent == 1 else path(parent) + '/' + name
    return {path(s): (kind, size) for s, (_, _, kind, size) in base.items() if s != 1}


def play():
    """the story on both systems in one mount; returns the per-step numbers"""
    base = base_tree()
    play.base = base
    lower = lower_paths(base)
    serial = {lower_name: s for s, lower_name in zip([s for s in base if s != 1], lower)}
    out = {}
    for redirect in (False, True):
        o = Overlay(lower, redirect)
        steps = []
        o.write('src/big.txt', EDIT_AT, EDIT_LEN); steps.append((o.copied, o.created))
        how = o.rename_dir('src', 'lib'); steps.append((o.copied, o.created))
        o.rmtree('build'); steps.append((o.copied, o.created))
        o.create('notes.md', SMALL); steps.append((o.copied, o.created))
        snap = o.snapshot_bytes()
        out['redirect' if redirect else 'default'] = dict(steps=steps, how=how, snapshot=snap,
                                                          upper=dict(o.upper))
    nb = Notebook(base)
    steps = []
    length, mask = nb.write(serial['src/big.txt'], EDIT_AT, EDIT_LEN)
    steps.append((nb.rows(1), nb.bytes(1)))
    nb.rename(1, 'src', 'lib', serial['src']); steps.append((nb.rows(1), nb.bytes(1)))
    build = serial['build']
    for p, s in serial.items():
        if p.startswith('build/'):
            nb.unlink(build, p.split('/')[-1], s)
    nb.unlink(1, 'build', build)
    steps.append((nb.rows(1), nb.bytes(1)))
    nb.create(1, 'notes.md', SMALL); steps.append((nb.rows(1), nb.bytes(1)))
    sealed = nb.rows(1)
    copied = nb.capture()
    out['layerfs'] = dict(steps=steps, cell=(length, mask), sealed=sealed, copied=copied,
                          live_after=nb.rows(2))
    return out


def model():
    t0 = time.process_time()
    r = play()
    cell_at = EDIT_AT - EDIT_AT % CELL
    print('## The story')
    files = sum(1 for v in play.base.values() if v[2] == 'f')
    print(f'repository: {files:,} files')
    print(f'src/big.txt {BIG:,} B; 40 bytes at {EDIT_AT:,}: cell offset {cell_at:,}, '
          f'{EDIT_AT - cell_at:,} B into its cell')
    print(f"src/ {SRC_FILES:,} files: big.txt + {SRC_FILES - 1} x {SMALL:,} B = {BIG + (SRC_FILES - 1) * SMALL:,} B; "
          f"build/ {BUILD_FILES} files; notes.md {SMALL:,} B")
    print()
    print('## overlayfs (cumulative bytes copied, objects created in the upper dir)')
    for key in ('default', 'redirect'):
        x = r[key]
        names = ['edit', 'mv src lib', 'rm -rf build', 'create notes.md']
        prev = (0, 0)
        for name, (c, n) in zip(names, x['steps']):
            print(f'  {key:8} {name:16} copied +{c - prev[0]:>12,} B  created +{n - prev[1]:>5,}   (total {c:,} B, {n:,})')
            prev = (c, n)
        print(f"  {key:8} rename answered by: {x['how']}")
        print(f"  {key:8} snapshot archives {x['snapshot']:,} B; copied in all with it {x['steps'][-1][0] + x['snapshot']:,} B")
        print(f"  {key:8} upper dir at the end: {sum(1 for v in x['upper'].values() if v[0] == 'f'):,} files, "
              f"{sum(1 for v in x['upper'].values() if v[0] == 'w')} whiteouts, "
              f"{sum(1 for v in x['upper'].values() if v[0] in 'dr')} directories")
    print()
    x = r['layerfs']
    print('## LayerFS Notebook (cumulative rows in the live generation, payload bytes stored)')
    names = ['edit', 'mv src lib', 'rm -rf build', 'create notes.md']
    prev = (0, 0)
    for name, (rows, b) in zip(names, x['steps']):
        print(f'  {name:16} rows +{rows - prev[0]:>4}  bytes +{b - prev[1]:>6,}   (total {rows} rows, {b:,} B)')
        prev = (rows, b)
    print(f"  the edit's cell row: {x['cell'][0]:,} data bytes + {x['cell'][1]} mask bytes = {sum(x['cell']):,} B")
    print(f"  capture seals {x['sealed']} rows, copies {x['copied']}; live page after: {x['live_after']} rows")
    print()
    print('## Bars')
    d = r['default']
    print(f"  edit:      overlayfs copies {d['steps'][0][0]:,} B; LayerFS stores {sum(x['cell']):,} B, copies 0 "
          f"(ratio {d['steps'][0][0] / sum(x['cell']):,.0f}x)")
    print(f"  snapshot:  overlayfs archives {d['snapshot']:,} B (redirect_dir=on: {r['redirect']['snapshot']:,} B); LayerFS copies 0")
    print(f"  mv:        overlayfs default copies {d['steps'][1][0] - d['steps'][0][0]:,} B "
          f"({SRC_FILES - 1} x {SMALL:,} B from the lower layer + big.txt's {BIG:,} B copy again); "
          f"redirect_dir=on {r['redirect']['steps'][1][0] - r['redirect']['steps'][0][0]:,} B; LayerFS 0 B, 3 rows")
    worst = max(sum(trim(c * 1 + off, 1)[1:]) for c in (0,) for off in range(CELL))
    for F in (MIB, BIG, 256 * MIB, 1024 * MIB):
        print(f'  a write inside one cell of a {F // MIB:,} MiB file: overlayfs copies {F:,} B; LayerFS stores at most {worst:,} B')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2 ** 20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.3f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]})')


# ---------- the pictures ----------
# The Overlay chapters' colours (DESIGN.md, "Colours"), as the hex of their tokens:
RED = '#c34f4b'          # --color-plot-red: overlayfs, the contrast
GREEN = '#318454'        # --color-plot-green: shared, nothing copied
W = 340


def throughput_svg(fname):
    """fio, LayerFS 1.0.0 against libfuse passthrough (README, Results; e5c7aaae05)"""
    rows = [('sequential write', 0.31, 0.31), ('random write', 0.40, 0.40), ('sequential read', 0.81, 0.81),
            ('random mixes', 1.49, 2.23)]
    RH = 30
    H = 58 + RH * len(rows) + 30
    fig = Figure(W, H, 'fio data bandwidth of LayerFS 1.0.0 as a multiple of libfuse passthrough: 0.31 on sequential writes, 0.40 on random writes, 0.81 on sequential reads, 1.49 to 2.23 on random read and write mixes. Measured once on LayerFS 1.0.0, not on 2.0; overlayfs was not in the run')
    o = fig.o
    x0, x1 = 110, 268
    top = 2.4
    X = lambda v: x0 + (x1 - x0) * v / top
    fig.text(6, 14, 'fio bandwidth, × libfuse passthrough', fill=INK, halo=False, size=12, weight=600)
    fig.text(6, 30, '[measured, release] LayerFS 1.0.0, one sample', fill=MUTED, halo=False, size=11)
    y0 = 44
    yb = y0 + RH * len(rows)
    o.append(f'<line x1="{X(1):.1f}" y1="{y0 - 2}" x2="{X(1):.1f}" y2="{yb + 2}" stroke="{INK}" stroke-width="1.3" stroke-dasharray="4 3"/>')
    for j, (name, lo, hi) in enumerate(rows):
        y = y0 + RH * j
        fig.text(x0 - 6, y + 15, name, anchor='end', fill=INK, halo=False, size=11)
        col = RED if hi < 1 else GREEN
        o.append(f'<rect x="{x0}" y="{y + 4}" width="{X(lo) - x0:.1f}" height="15" rx="2" fill="{col}"/>')
        if hi > lo:
            o.append(f'<rect x="{X(lo):.1f}" y="{y + 4}" width="{X(hi) - X(lo):.1f}" height="15" rx="2" fill="{col}" opacity="0.45"/>')
        lab = f'{lo:.2f}×' if hi == lo else f'{lo:.2f}–{hi:.2f}×'
        fig.text(X(hi) + 5, y + 15.5, lab, fill=INK, halo=True, size=11, weight=600)
    fig.text(X(1), yb + 15, '1× = passthrough', anchor='middle', fill=INK, halo=False, size=11)
    for v in (0, 2):
        fig.text(X(v), yb + 15, f'{v}×', anchor='middle', fill=MUTED, halo=False, size=10.5)
    fig.text(6, yb + 32, 'red: slower than passthrough; green: faster', fill=MUTED, halo=False, size=11)
    fig.save(fname)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    throughput_svg(os.path.join(out, 'throughput.svg'))
    if '--model' in sys.argv: model()
