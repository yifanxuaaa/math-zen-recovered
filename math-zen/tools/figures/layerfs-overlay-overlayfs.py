# Figure and numbers for "How overlayfs works" in "Why LayerFS Has Its Own Overlay".
#
#   python3 tools/figures/layerfs-overlay-overlayfs.py \
#       ../find-peace-in-math/notes/layerfs-overlay-and-overlayfs/assets [--model]
#
# overlayfs.svg   the plain version of overlayfs.js: one mount after its five steps (default
#                 options): merged, upper, lower and work directories, and the bytes copied
#                 to scale.
# With --model it prints every number overlayfs.js and the page quote, and the model's CPU
# time and peak RSS.
#
# One mount over the series' repository: src/ (1,000 files: big.txt, 24 MiB = 25,165,824 B,
# and 999 files of 4 KiB), build/ (100 files of 4 KiB) and README.md (4 KiB). Five steps:
#   1 look up README.md          the upper first, then the lower: found in the lower
#   2 edit 40 B of src/big.txt   copy-up: the parent directory, then the whole file, built in
#                                the work directory and moved into the upper; then the write
#   3 rm -r build                one whiteout per removed name, folded into one whiteout for
#                                build when the directory itself is removed
#   4 mkdir build                a new directory over a whiteout is made opaque
#   5 mv src lib                 default: rename(2) answers EXDEV and mv(1) copies the tree,
#                                then removes src/ name by name; redirect_dir=on: the
#                                directory alone is copied up, with a redirect xattr
# Sources: the kernel's Documentation/filesystems/overlayfs.rst ("Upper and Lower", "Directories",
# "whiteouts and opaque directories", "Non-directories" (copy up), "renaming directories",
# "Changes to underlying filesystems"): lookup and readdir search the upper layer, then the
# lower; a whiteout is a character device with device number 0/0 (or a zero-size file with
# the trusted.overlay.whiteout xattr); an opaque directory carries trusted.overlay.opaque=y;
# copy up happens on the first open for write or metadata change and copies the whole file;
# rename of a lower directory returns EXDEV unless redirect_dir is on, which copies up the
# directory alone and sets trusted.overlay.redirect to its old path; the lower must not
# change while mounted. The copy is made in the work directory, then linked (an O_TMPFILE, for a regular file when the
# upper supports it) or renamed (otherwise) into the upper (fs/overlayfs/copy_up.c); mkdir over a whiteout sets the opaque xattr (fs/overlayfs/dir.c,
# ovl_create_over_whiteout).
import os, resource, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

MIB = 2 ** 20
BIG = 24 * MIB
SMALL = 4096
EDIT_AT, EDIT_LEN = 9_000_000, 40
SRC_FILES, BUILD_FILES = 1000, 100


class Mount:
    """one overlayfs mount: what lands in the upper directory, step by step"""
    def __init__(self, redirect_dir=False):
        self.lower = {'README.md': ('f', SMALL), 'src': ('d', 0), 'build': ('d', 0), 'src/big.txt': ('f', BIG)}
        for i in range(SRC_FILES - 1):
            self.lower[f'src/f{i}'] = ('f', SMALL)
        for i in range(BUILD_FILES):
            self.lower[f'build/o{i}'] = ('f', SMALL)
        self.upper = {}            # path -> ('f', size) | ('d', 0) | ('w', 0) | ('o', 0) opaque | ('r', from)
        self.redirect = redirect_dir
        self.copied = self.files = 0
        self.peak_whiteouts = 0

    def whiteouts(self):
        return sum(1 for e in self.upper.values() if e[0] == 'w')

    def lookup(self, path):
        for steps, layer in enumerate((self.upper, self.lower), 1):
            if path in layer:
                return layer[path], steps

    def edit(self, path):
        if path in self.upper:
            return 0
        parent = path.rsplit('/', 1)[0]
        self.upper.setdefault(parent, ('d', 0))       # the parent directory first, empty
        e = self.lower[path]
        self.upper[path] = e                          # built in work/, moved into upper/
        self.copied += e[1]; self.files += 1
        return e[1]

    def rmtree(self, path):
        names = [p for p in self.lower if p.startswith(path + '/')]
        self.upper.setdefault(path, ('d', 0))
        for p in names:
            self.upper[p] = ('w', 0)
        self.peak_whiteouts = max(self.peak_whiteouts, self.whiteouts())
        for p in names:
            del self.upper[p]
        self.upper[path] = ('w', 0)
        return len(names)

    def mkdir(self, path):
        if self.upper.get(path, ('',))[0] == 'w':
            self.upper[path] = ('o', 0)               # over a whiteout: opaque
        else:
            self.upper[path] = ('d', 0)

    def mv_dir(self, src, dst):
        if self.redirect:
            self.upper.setdefault(src, ('d', 0))
            for p in [p for p in self.upper if p.startswith(src + '/')]:
                self.upper[dst + p[len(src):]] = self.upper.pop(p)
            self.upper.pop(src)
            self.upper[dst] = ('r', '/' + src)
            self.upper[src] = ('w', 0)
            return 'redirect', 0, 0
        before, files = self.copied, self.files
        self.upper[dst] = ('d', 0)
        for p, e in sorted(self.lower.items()):
            if p.startswith(src + '/'):
                e = self.upper.get(p, e)
                self.upper[dst + p[len(src):]] = e
                self.copied += e[1]; self.files += 1
        n = self.rmtree(src)
        return 'EXDEV', self.copied - before, self.files - files


def play(redirect):
    m = Mount(redirect)
    rows = []
    e, steps = m.lookup('README.md')
    rows.append(('look up README.md', f'found in the lower after {steps} layers', m))
    rows[-1] = rows[-1] + ((m.copied, m.files, m.whiteouts()),)
    m.edit('src/big.txt')
    rows.append(('edit 40 B of src/big.txt', f'copy-up {BIG:,} B', m, (m.copied, m.files, m.whiteouts())))
    n = m.rmtree('build')
    rows.append(('rm -r build', f'{n} whiteouts, folded into 1', m, (m.copied, m.files, m.whiteouts())))
    m.mkdir('build')
    rows.append(('mkdir build', f"build is {'opaque' if m.upper['build'][0] == 'o' else 'plain'}", m, (m.copied, m.files, m.whiteouts())))
    how, b, f = m.mv_dir('src', 'lib')
    rows.append(('mv src lib', f'{how}: {b:,} B in {f:,} files', m, (m.copied, m.files, m.whiteouts())))
    return rows, m


def model():
    t0 = time.process_time()
    for redirect in (False, True):
        rows, m = play(redirect)
        print(f"## {'redirect_dir=on' if redirect else 'default options'}  (cumulative: bytes copied, files copied, whiteouts in upper)")
        for name, what, _, (c, f, w) in rows:
            print(f'  {name:26} {what:42} {c:>12,} B {f:>6,} files {w:>4} whiteouts')
        print(f'  peak whiteouts at once: {m.peak_whiteouts:,}; upper at the end: '
              + ', '.join(f'{p}={e[0]}' for p, e in sorted(m.upper.items()) if '/' not in p))
    scale = BIG + (SRC_FILES - 1) * SMALL
    print()
    print(f'bars: full width 316 px = {scale:,} B; big.txt {316 * BIG / scale:.1f} px; the 40 bytes at byte '
          f'{EDIT_AT:,} sit at {316 * EDIT_AT / scale:.1f} px and are {316 * EDIT_LEN / scale:.5f} px wide to scale '
          f'(drawn 2 px)')
    print(f'the edit copies {BIG:,} B to change {EDIT_LEN} B: {BIG // EDIT_LEN:,} bytes copied per byte changed')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2 ** 20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.3f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]}, {os.uname().machine})')


# ---------- the picture (geometry shared with overlayfs.js) ----------
# The Overlay chapters' colours (DESIGN.md, "Colours"), as the hex of their tokens.
RED = '#c34f4b'; RED_SOFT = '#f6e4e3'; RED_BAR = '#dd9e9b'   # --color-plot-red at 16% / 55%
SURFACE = '#fefdf9'
W, H = 340, 352
COLX = [10, 90, 170, 250]
CW, CH, CHIP = 78, 34, 18
BANDS = {'merged': 4, 'upper': 70, 'lower': 136, 'work': 202}
LOOK = {
    'lower': (SURFACE, RULE, MUTED, None, 1.2),
    'copy': (RED_SOFT, RED, INK, None, 1.6),
    'plain': (PAPER, INK, INK, None, 1.2),
    'white': (PAPER, MUTED, MUTED, '3 2', 1.2),
    'ghost': ('none', RULE, MUTED, '3 2', 1.2),
}


def overlayfs_svg(fname):
    """the state overlayfs.js shows after its last step, default options"""
    scale = BIG + (SRC_FILES - 1) * SMALL
    rows, m = play(False)
    c, f, w = rows[-1][3]
    fig = Figure(W, H + 40, 'One overlayfs mount after five steps: README.md read from the lower directory, big.txt '
                 'copied up whole, build removed and made again as an opaque directory, src moved to lib by '
                 'copying all its files')
    o = fig.o
    T = lambda x, y, t, **kw: fig.text(x, y, t, halo=False, **kw)

    def chip(x, y, l1, l2, look):
        fill, stroke, ink, dash, sw = LOOK[look]
        d = f' stroke-dasharray="{dash}"' if dash else ''
        o.append(f'<rect x="{x}" y="{y}" width="{CW}" height="{CH}" rx="4" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')
        if l1:
            T(x + CW / 2, y + 14, l1, anchor='middle', fill=ink, weight=600, size=11)
        if l2:
            T(x + CW / 2, y + 28, l2, anchor='middle', fill=RED if look == 'copy' else MUTED, size=11)

    def label(top, name, sub):
        T(10, top + 12, f'<tspan font-weight="700" fill="{INK}">{name}</tspan>  {sub}', size=11)

    label(BANDS['merged'], 'merged', 'what the agent sees')
    label(BANDS['upper'], 'upper', 'writable, this mount’s own')
    label(BANDS['lower'], 'lower', 'read-only: the repository')
    label(BANDS['work'], 'work', 'scratch, on the upper’s filesystem')
    merged = [('README.md', 'from lower', 'plain'), ('src', 'hidden', 'ghost'), ('build/', 'empty', 'plain'), ('lib/', 'from upper', 'plain')]
    upper = [('', '', 'ghost'), ('× src', '0/0 char dev', 'white'), ('build/', 'opaque=y', 'plain'), ('lib/', '1,000 copies', 'copy')]
    lower = [('README.md', '4 KiB', 'lower'), ('src/', '1,000 files', 'lower'), ('build/', '100 files', 'lower'), ('', '', 'ghost')]
    for band, items in (('merged', merged), ('upper', upper), ('lower', lower)):
        for j, it in enumerate(items):
            chip(COLX[j], BANDS[band] + CHIP, *it)
    wy = BANDS['work'] + CHIP
    o.append(f'<rect x="10" y="{wy}" width="316" height="24" rx="4" fill="none" stroke="{RULE}" stroke-dasharray="3 2"/>')
    T(16, wy + 16, 'empty: each copy-up is built here first', size=11)
    top = 256
    T(10, top + 12, f'bytes copied, to scale (full width = {scale:,} B)', size=11)

    def bar(y, frac):
        o.append(f'<rect x="10" y="{y}" width="316" height="12" rx="2" fill="none" stroke="{RULE}"/>')
        o.append(f'<rect x="10" y="{y}" width="{316 * frac:.1f}" height="12" rx="2" fill="{RED_BAR}"/>')
    T(10, top + 28, f'edit big.txt: {BIG:,} B copied to change 40 B', fill=INK, size=11)
    bar(top + 33, BIG / scale)
    mx = 10 + 316 * EDIT_AT / scale
    o.append(f'<rect x="{mx - 1:.1f}" y="{top + 29}" width="2" height="20" fill="{INK}"/>')
    T(mx + 5, top + 58, '↑ the 40 bytes (drawn 2 px wide)', fill=INK, weight=700, size=11)
    T(10, top + 75, f'mv src lib: {scale:,} B in 1,000 files', fill=INK, size=11)
    bar(top + 80, 1)
    # the counters (HTML in overlayfs.js)
    for j, (k, v) in enumerate((('bytes copied', f'{c:,}'), ('files copied', f'{f:,}'), ('whiteouts', f'{w}'))):
        x = 10 + j * 108
        o.append(f'<rect x="{x}" y="{H + 4}" width="104" height="32" rx="5" fill="#f6f4ec"/>')
        T(x + 7, H + 16.5, k, size=11)
        T(x + 7, H + 31, v, fill=INK, weight=700, size=13)
    fig.save(fname)


if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(out, exist_ok=True)
    overlayfs_svg(os.path.join(out, 'overlayfs.svg'))
    if '--model' in sys.argv:
        model()
