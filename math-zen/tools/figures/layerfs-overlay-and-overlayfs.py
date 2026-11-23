# Figures and numbers for "Why LayerFS Has Its Own Overlay: LayerFS and overlayfs".
#
#   python3 tools/figures/layerfs-overlay-and-overlayfs.py \
#       ../find-peace-in-math/notes/layerfs-overlay-and-overlayfs/assets [--model]
#
# overlayfs.svg   how overlayfs builds its merged view: an upper directory over a lower one,
#                 a copied-up file, a whiteout and an opaque directory.
# scenario.svg    the plain version of scenario.js: the last step of the shared story on
#                 both systems, overlayfs above, LayerFS below.
# costs.svg       bars, log scale: bytes copied by the 40-byte edit, by a snapshot after the
#                 story's four changes, and by `mv src lib`.
# throughput.svg  LayerFS 1.0.0's release fio ratios against libfuse passthrough, as the
#                 LayerFS 2.0 README quotes them: where a kernel filesystem wins.
# With --model it also prints every number the page and scenario.js quote, and the
# model's CPU time and peak RSS.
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
from plot import Figure, INK, MUTED, RULE, PAPER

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
    """the story on both systems; returns the per-step numbers scenario.js shows"""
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
RED = '#c34f4b'; RED_SOFT = '#f6e4e3'          # --color-plot-red: overlayfs, the contrast
ORANGE = '#cf7b26'; ORANGE_SOFT = '#f8ead9'    # --color-plot-orange: the live page
BLUE = '#3275b4'; BLUE_SOFT = '#e0eaf4'        # --color-plot-blue: the sealed page
GREEN = '#318454'; GREEN_SOFT = '#e0efe5'      # --color-plot-green: shared, nothing copied
SURFACE = '#fefdf9'                            # --color-surface: the Base
TONE_SOFT = '#eae7f8'; TONE_INK = '#554b74'    # --color-language-soft / -ink
W = 340


def box(o, x, y, w, h, fill=PAPER, stroke=INK, sw=1.1, dash=None, rx=3):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def hatch_defs(o):
    o.append(f'<defs><pattern id="ov-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
             f'<rect width="5" height="5" fill="{GREEN_SOFT}"/><line x1="0" y1="0" x2="0" y2="5" stroke="{GREEN}" stroke-width="1.2" opacity="0.55"/></pattern></defs>')


def overlayfs_svg(fname):
    """upper over lower: a merged view, a copied-up file, a whiteout, an opaque directory"""
    fig = Figure(W, 286, 'overlayfs: the merged view shows the upper directory over the lower one. A changed file was copied up whole, a deleted name is a whiteout in the upper directory, and an opaque directory hides the lower one of the same name')
    o = fig.o
    cols = [('a.txt', 'lower'), ('big.csv', 'copied'), ('old.log', 'whiteout'), ('cache/', 'opaque'), ('new.md', 'upper')]
    cw, x0 = 62, 8
    X = lambda j: x0 + j * (cw + 4)
    rows = [(26, 'merged', 'what processes see'), (96, 'upper', 'writable, this mount’s own'), (166, 'lower', 'read-only, may be shared')]
    labels = []
    for y, name, sub in rows:
        labels.append((y, name, sub))
    for j, (name, what) in enumerate(cols):
        x = X(j)
        # lower
        if what != 'upper':
            box(o, x, 166, cw, 40, SURFACE, MUTED, 1)
            fig.text(x + cw / 2, 182, name, anchor='middle', fill=INK, halo=False, size=11)
            fig.text(x + cw / 2, 197, '24 MiB' if what == 'copied' else 'files' if what == 'opaque' else '', anchor='middle', halo=False, size=10.5)
        # upper
        if what == 'copied':
            box(o, x, 96, cw, 40, RED_SOFT, RED, 1.6)
            fig.text(x + cw / 2, 112, name, anchor='middle', fill=INK, halo=False, size=11)
            fig.text(x + cw / 2, 127, 'copied', anchor='middle', fill=RED, halo=False, size=10.5)
        elif what == 'whiteout':
            box(o, x, 96, cw, 40, PAPER, MUTED, 1.2, dash='4 3')
            fig.text(x + cw / 2, 113, '×', anchor='middle', fill=MUTED, halo=False, size=15)
            fig.text(x + cw / 2, 128, 'whiteout', anchor='middle', halo=False, size=10.5)
        elif what == 'opaque':
            box(o, x, 96, cw, 40, PAPER, INK, 1.2)
            fig.text(x + cw / 2, 112, name, anchor='middle', fill=INK, halo=False, size=11)
            fig.text(x + cw / 2, 127, 'opaque', anchor='middle', halo=False, size=10.5)
        elif what == 'upper':
            box(o, x, 96, cw, 40, PAPER, INK, 1.2)
            fig.text(x + cw / 2, 112, name, anchor='middle', fill=INK, halo=False, size=11)
            fig.text(x + cw / 2, 127, 'new', anchor='middle', halo=False, size=10.5)
        # merged
        if what != 'whiteout':
            src = 'lower' if what == 'lower' else 'upper'
            box(o, x, 26, cw, 40, PAPER, INK, 1.2)
            fig.text(x + cw / 2, 42, name, anchor='middle', fill=INK, halo=False, size=11)
            fig.text(x + cw / 2, 57, f'from {src}', anchor='middle', halo=False, size=10.5)
            top = 166 if what == 'lower' else 96
            o.insert(2, f'<line x1="{x + cw / 2:.1f}" y1="{top}" x2="{x + cw / 2:.1f}" y2="67" stroke="{MUTED}" stroke-width="1" stroke-dasharray="2 3"/>')
        else:
            fig.text(x + cw / 2, 50, 'hidden', anchor='middle', halo=False, size=10.5)
    for y, name, sub in labels:   # over the connectors, with a halo
        fig.text(6, y - 6, f'<tspan font-weight="600" fill="{INK}">{name}</tspan>  {sub}', halo=True, size=11.5)
    # copy-up arrow
    xc = X(1) + cw / 2
    o.append(f'<path d="M {xc + 14:.1f} 165 L {xc + 14:.1f} 139" stroke="{RED}" stroke-width="1.8" fill="none"/>')
    o.append(f'<path d="M {xc + 10:.1f} 144 L {xc + 14:.1f} 138 L {xc + 18:.1f} 144" stroke="{RED}" stroke-width="1.8" fill="none"/>')
    fig.text(6, 228, f'<tspan fill="{RED}" font-weight="600">copy-up:</tspan> the first write copies the whole file up.', halo=False, size=11.5)
    fig.text(6, 245, f'<tspan fill="{INK}" font-weight="600">whiteout:</tspan> a removed lower name, hidden.', halo=False, size=11.5)
    fig.text(6, 262, f'<tspan fill="{INK}" font-weight="600">opaque:</tspan> the upper directory hides the lower one.', halo=False, size=11.5)
    fig.text(6, 279, f'<tspan fill="{INK}" font-weight="600">workdir</tspan> (not drawn): scratch space for copy-ups.', halo=False, size=11.5)
    fig.save(fname)


# The scenario's two panels: geometry shared with scenario.js.
PH = 324                     # one panel's height
BANDS = [(30, 106), (144, 60), (212, 64)]   # (top, height) of the three bands


def chips(o, fig, x0, y0, width, items):
    """flow layout of labelled chips, as scenario.js lays them out"""
    x, y = x0, y0
    for text, style in items:
        w = 6.4 * len(text) + 12
        if x + w > x0 + width and x > x0:
            x, y = x0, y + 22
        fill, stroke, dash, ink = style
        box(o, x, y, w, 18, fill, stroke, 1.4, dash=dash, rx=4)
        fig.text(x + w / 2, y + 13, text, anchor='middle', fill=ink, halo=False, size=11)
        x += w + 4


STYLE = {
    'lower': (SURFACE, RULE, None, MUTED),
    'copy': (RED_SOFT, RED, None, INK),
    'new': (PAPER, INK, None, INK),
    'white': (PAPER, MUTED, '3 2', MUTED),
    'live': (ORANGE_SOFT, ORANGE, None, INK),
    'sealed': (BLUE_SOFT, BLUE, None, INK),
    'base': (SURFACE, RULE, None, MUTED),
    'shared': (GREEN_SOFT, GREEN, None, INK),
    'ghost': (PAPER, RULE, '3 2', MUTED),
}


def panel(o, fig, y, title, colour, bands, say, stats):
    box(o, 2, y + 2, W - 4, PH - 6, PAPER, RULE, 1, rx=6)
    fig.text(10, y + 20, title, fill=colour, halo=False, size=13, weight=700)
    for (top, h), (name, items) in zip(BANDS, bands):
        fig.text(10, y + top + 12, name, fill=MUTED, halo=False, size=11)
        o.append(f'<line x1="10" y1="{y + top + 16}" x2="{W - 10}" y2="{y + top + 16}" stroke="{RULE}" stroke-width="1"/>')
        chips(o, fig, 10, y + top + 20, W - 20, [(t, STYLE[s]) for t, s in items])
    for j, line in enumerate(say):
        fig.text(10, y + 290 + 15 * j, line, fill=INK, halo=False, size=11.5)
    fig.text(W - 10, y + 20, stats, anchor='end', fill=MUTED, halo=False, size=11)


def scenario_svg(fname, r):
    """the last step of scenario.js: both systems after the Commit"""
    d = r['default']; x = r['layerfs']
    copied = d['steps'][-1][0] + d['snapshot']
    fig = Figure(W, 2 * PH + 4, f'The shared story at its end on both systems. overlayfs: the upper directory holds lib, a copy of all 1,000 files of src with the edited big.txt, whiteouts for src and build, and the new notes.md; a snapshot archived {d["snapshot"]:,} bytes, and the second agent’s changes cannot reach this mount. LayerFS: the Notebook’s sealed page has been installed; the new Base holds the four changes and the second agent’s, merged; nothing was copied')
    o = fig.o
    lower = [('src/ 1,000 files', 'lower'), ('build/ 100 files', 'lower'), ('README.md', 'lower')]
    panel(o, fig, 0, 'overlayfs', RED, [
        ('upper dir: this mount’s own', [('lib/ 1,000 copies, big.txt too', 'copy'),
                                         ('× src', 'white'), ('× build', 'white'), ('notes.md', 'new')]),
        ('snapshot', [('container paused', 'copy'), (f'{d["snapshot"]:,} B archived', 'copy')]),
        ('lower dir: frozen while mounted', lower + [('B’s commit', 'ghost')]),
    ], ['The lower may not change while mounted:', 'to see B’s work, unmount and remount.'],
        f'{copied:,} B copied')
    panel(o, fig, PH + 4, 'LayerFS', TONE_INK, [
        ('Notebook: live page', [('empty: writes go on here', 'ghost')]),
        ('Notebook: sealed page', [('installed, retiring', 'ghost')]),
        ('Base: committed, read-only, shared', [('lib/ (was src/)', 'base'), ('lib/big.txt +40 B', 'base'), ('notes.md', 'base'),
                                               ('README.md by B', 'shared'), ('lib/util.rs by B', 'shared')]),
    ], ['Installed: the merge is the new Base. The kernel', 'forgets 2 files: README.md and lib/util.rs.'],
        '0 B copied')
    fig.save(fname)


def costs_svg(fname, r):
    """bytes copied, log scale; a zero is a hatched bar as long as what overlayfs copied there"""
    d = r['default']
    x = r['layerfs']
    edit, snap, mv = d['steps'][0][0], d['snapshot'], d['steps'][1][0] - d['steps'][0][0]
    groups = [
        ('Change 40 B of big.txt, 24 MiB', edit, [('overlayfs', edit, RED, ''), ('LayerFS', sum(x['cell']), ORANGE, ' stored, one cell row')]),
        ('Snapshot after the four changes', snap, [('overlayfs', snap, RED, ''), ('LayerFS', 0, GREEN, f'copied; {x["sealed"]} rows sealed')]),
        (f'mv src lib: 1,000 files, {mv:,} B', mv, [('overlayfs', mv, RED, ''), ('redirect_dir', 0, GREEN, 'copied; 1 dir copied up'),
                                                      ('LayerFS', 0, GREEN, 'copied; 3 rows')]),
    ]
    rows = sum(len(g[2]) for g in groups)
    RH, GH, top_y = 20, 26, 44
    y_axis = top_y + rows * RH + len(groups) * GH + 4
    H = y_axis + 20
    fig = Figure(W, H, 'Bytes copied, log scale: a 40-byte edit makes overlayfs copy the 24 MiB big.txt and LayerFS store 1,269 bytes; a snapshot archives 29 MB where a capture copies nothing; mv src lib copies 29 MB, big.txt included, under overlayfs’s default and nothing with redirect_dir or in LayerFS')
    o = fig.o
    hatch_defs(o)
    x0, x1 = 92, 330
    top = 1e8
    X = lambda v: x0 + (x1 - x0) * math.log10(max(v, 1)) / math.log10(top)
    fig.text(6, 14, 'bytes copied, log scale', fill=INK, halo=False, size=12, weight=600)
    box(o, 6, 22, 12, 9, RED, RED, 1, rx=2); fig.text(22, 31, 'overlayfs', halo=False, size=11)
    box(o, 80, 22, 12, 9, ORANGE, ORANGE, 1, rx=2); fig.text(96, 31, 'LayerFS stores', halo=False, size=11)
    box(o, 186, 22, 12, 9, 'url(#ov-hatch)', GREEN, 0.8, rx=2); fig.text(202, 31, 'nothing copied: saved', halo=False, size=11)
    for v, t in ((1, '1 B'), (1e3, '1 kB'), (1e6, '1 MB'), (1e8, '100 MB')):
        o.append(f'<line x1="{X(v):.1f}" y1="{top_y}" x2="{X(v):.1f}" y2="{y_axis}" stroke="{RULE}" stroke-width="1"/>')
        fig.text(X(v), y_axis + 13, t, anchor='middle' if v < 1e8 else 'end', fill=MUTED, halo=False, size=10.5)
    y = top_y
    for name, theirs, bars in groups:
        y += GH
        fig.text(6, y - 8, name, fill=INK, halo=True, size=11.5, weight=600)
        for label, v, col, what in bars:
            fig.text(x0 - 6, y + 12, label, anchor='end', fill=INK, halo=False, size=11)
            if v:
                o.append(f'<rect x="{x0}" y="{y + 2}" width="{X(v) - x0:.1f}" height="13" rx="2" fill="{col}"/>')
                if X(v) > 230:
                    fig.text(X(v) - 4, y + 12.5, f'{v:,} B', anchor='end', fill=PAPER, halo=False, size=10.5, weight=600)
                else:
                    fig.text(X(v) + 4, y + 12.5, f'{v:,} B{what}', fill=INK, halo=True, size=10.5)
            else:
                o.append(f'<rect x="{x0}" y="{y + 2}" width="{X(theirs) - x0:.1f}" height="13" rx="2" fill="url(#ov-hatch)" stroke="{GREEN}" stroke-width="0.8" stroke-dasharray="3 2"/>')
                fig.text(x0 + 4, y + 12.5, f'0 B {what}', fill=INK, halo=True, size=10.5, weight=600)
            y += RH
    fig.save(fname)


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
    r = play()
    overlayfs_svg(os.path.join(out, 'overlayfs.svg'))
    scenario_svg(os.path.join(out, 'scenario.svg'), r)
    costs_svg(os.path.join(out, 'costs.svg'), r)
    throughput_svg(os.path.join(out, 'throughput.svg'))
    if '--model' in sys.argv: model()
