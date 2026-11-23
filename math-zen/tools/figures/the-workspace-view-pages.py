# Stills and numbers for two movable pictures of "The Workspace View: Base and Overlay in
# LayerFS" (chapter 2 of the LayerFS Overlay):
#
#   python3 tools/figures/the-workspace-view-pages.py \
#       ../find-peace-in-math/notes/the-workspace-view-in-layerfs/assets [--model]
#
# pages.svg   the plain version of pages.js, "Pages: live, sealed and the floor": the
#             generation ruler with its three markers when commit 129 seals (floor 128,
#             sealed 129, live 130), the Notebook's rows under it, and the strip comparing
#             overlayfs's pile after as many commits.
# base.svg    the plain version of base.js, "The Base: trees addressed by serial": the
#             three walks that resolve README.md in /, 3 + 1 + 3 = 7 page visits.
# With --model it prints every number the two pictures show, and the CPU time and peak RSS.
#
# The generations (LayerFS 2.0, commit 8676948f10, engine/crates/layerfs-overlay):
#   src/lifetime/workspace.rs     a Workspace starts with live (active) 1, floor
#                                 (installed) 0, nothing sealed (captured None)
#   src/lifetime/generation.rs    capture: refused while a page is sealed
#                                 (CaptureInFlight) or one is being folded back
#                                 (Consolidating); sealed = live, live = live + 1; no row
#                                 is copied. install_merged: floor = the sealed number,
#                                 sealed = None, RETIRE queued for maintenance
#   src/lifetime/composition.rs   a definite failure folds the sealed page back into live
#   src/database/statements.rs    every lookup reads generation <= live AND > floor
# So the view holds rows of at most two generations: live and at most one sealed.
#
# overlayfs (math-zen/tools/figures/layerfs-overlay-stack.py --model, chapter 1): a stack
# that keeps each commit as one more lower layer (a plate) stands on H + 1 plates after H
# commits; Docker refuses a mount over more than 128 lowers ("max depth exceeded"), the
# kernel over 500. The strip leaves out chapter 1's extraction of agent B's merged tree.
#
# The Base (math-zen/tools/figures/the-workspace-view-in-layerfs.py, from
# core/crates/layerfs-content/src/filesystem/limits.rs): 70,001 serials make 3 levels of
# the inode table; / (20 names) is one page; src/ (1,000 names) is 2 levels; 12-byte names.
# The serials 1, 2, 7, 9 and 70,002 are illustrative, as on the page.
import importlib.util, os, resource, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

HERE = os.path.dirname(os.path.abspath(__file__))
ORANGE = '#cf7b26'; BLUE = '#3275b4'; GREEN = '#318454'; RED = '#c34f4b'
TONE = '#554b74'; TONE_SOFT = '#eae7f8'; SURFACE = '#fefdf9'; PALE = '#f6f4ec'


def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def mix(hex_colour, p):
    """hex_colour at p % over white, as the pictures' color-mix() does (in sRGB here)"""
    c = [int(hex_colour[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(255 + (v - 255) * p / 100):02x}' for v in c)


def esc(t):
    return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def rect(o, x, y, w, h, fill='none', stroke='none', sw=1, dash=None, rx=3):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def line(o, x1, y1, x2, y2, col, sw=1, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{sw}"{d}/>')


def path(o, d, col, sw=1.4, dash=None, fill='none'):
    dd = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<path d="{d}" fill="{fill}" stroke="{col}" stroke-width="{sw}"{dd}/>')


def stats(fig, o, y0, items):
    """the counters, which the movable pictures show as HTML tiles"""
    for j, (k, v) in enumerate(items):
        x = 10 + (j % 2) * 162
        y = y0 + (j // 2) * 36
        rect(o, x, y, 158, 32, PALE, rx=5)
        fig.text(x + 7, y + 12.5, esc(k), halo=False, size=11)
        fig.text(x + 7, y + 27, esc(v), fill=INK, weight=700, size=13, halo=False)


# ---------- pages.svg (geometry as pages.js) ----------
W = 340
H_PAGES = 384
LABEL_X, BASE_X, COL0, COL_W, COLS, CHIP_W = 10, 114, 134, 40, 5, 38
RIGHT = COL0 + COLS * COL_W
RULER_Y, GRID_TOP, GRID_BOT = 60, 78, 248
DOCKER, SCALE = 128, 140
LINES = [('build', 'build', 106), ('lib', 'lib', 126), ('nname', 'notes.md', 146), ('src', 'src', 166),
         ('root', '/  (1)', 200), ('big', 'big.txt  (9)', 220), ('nfile', 'notes.md', 240)]
BASE1 = {'lib', 'nname', 'root', 'big', 'nfile'}


def pages_state():
    """the state pages.js ends on: 128 commits installed, commit 129 sealing"""
    commits = 128
    return dict(floor=commits, sealed=commits + 1, live=commits + 2, w=commits - 1,
                commits=commits, plates=commits + 1)


def pages_svg(fname, s):
    X = lambda g: COL0 + (g - s['w']) * COL_W + COL_W / 2
    fig = Figure(W, H_PAGES + 76, f'Pages: live, sealed and the floor. Commit {s["sealed"]} seals: floor {s["floor"]}, '
                 f'sealed {s["sealed"]}, live {s["live"]}, so the view holds two pages over the Base; '
                 f'overlayfs after {s["commits"]} commits stands on {s["plates"]} plates, past Docker’s {DOCKER}')
    o = fig.o
    T = lambda x, y, t, **kw: fig.text(x, y, esc(t), halo=False, size=kw.pop('size', 11), **kw)
    T(LABEL_X, 18, f'Commit {s["sealed"]}: seal', fill=INK, weight=700, size=13)
    T(W - 6, 18, f'floor {s["floor"]} · sealed {s["sealed"]} · live {s["live"]}', anchor='end')
    band_l, band_r = X(s['floor']) + COL_W / 2, X(s['live']) + COL_W / 2
    rect(o, BASE_X - 20, GRID_TOP, band_l - (BASE_X - 20), GRID_BOT - GRID_TOP + 6, mix(MUTED, 7), rx=2)
    rect(o, band_l, GRID_TOP, band_r - band_l, GRID_BOT - GRID_TOP + 6, TONE_SOFT, TONE, 1.2)
    T((band_l + band_r) / 2, GRID_TOP + 12, 'in view', anchor='middle', fill=TONE, weight=700)
    T(band_l - 6, GRID_TOP + 12, 'under the floor', anchor='end')
    line(o, BASE_X - 20, RULER_Y, RIGHT, RULER_Y, MUTED, 1.2)
    T(BASE_X, 73, 'Base', anchor='middle', weight=700)
    for g in range(s['w'], s['w'] + COLS):
        line(o, X(g), RULER_Y - 4, X(g), RULER_Y + 4, MUTED, 1.2)
        T(X(g), 73, f'{g:,}', anchor='middle', fill=INK)
    for g, label, col in ((s['floor'], 'floor', MUTED), (s['sealed'], 'sealed', BLUE), (s['live'], 'live', ORANGE)):
        x = X(g)
        path(o, f'M {x - 7} {RULER_Y - 15} L {x + 7} {RULER_Y - 15} L {x} {RULER_Y - 3} Z', 'none', 0, fill=col)
        T(x, RULER_Y - 20, label, anchor='middle', fill=col, weight=700)
    T(LABEL_X, 93, 'names in /', fill=MUTED)
    T(LABEL_X, 187, 'files, by serial', fill=MUTED)
    for key, label, y in LINES:
        T(LABEL_X, y + 4, label, fill=INK)
        line(o, BASE_X - 20, y, RIGHT, y, RULE, 1, '2 3')
        has = key in BASE1
        if has:
            rect(o, BASE_X - CHIP_W / 2, y - 9, CHIP_W, 17, SURFACE, RULE, 1.1)
        T(BASE_X, y + 4, '✓' if has else '–', anchor='middle')
    T(BASE_X, GRID_BOT + 19, f'commit {s["floor"]:,}', anchor='middle')
    # notes.md's rows: retiring under the floor, sealed, live
    y = 240
    for g, fill, stroke, dash, ink in ((s['floor'], PAPER, MUTED, '3 2', MUTED),
                                       (s['sealed'], mix(BLUE, 22), BLUE, None, INK),
                                       (s['live'], mix(ORANGE, 22), ORANGE, None, INK)):
        rect(o, X(g) - CHIP_W / 2, y - 9, CHIP_W, 17, fill, stroke, 1.3 if not dash else 1, dash)
        T(X(g), y + 4, 'size', anchor='middle', fill=ink, weight=500 if ink == INK else None)
    T(LABEL_X, GRID_BOT + 35, 'a lookup reads at most the two cells in view, then the Base', fill=INK, weight=600)
    # the strip
    sy = 314
    line(o, LABEL_X, sy - 12, W - 6, sy - 12, RULE)
    T(LABEL_X, sy + 2, f'Under one lookup, after {s["commits"]} commits installed', fill=INK, weight=700)
    BX, BW = 80, 130
    T(LABEL_X, sy + 22, 'LayerFS', fill=INK, weight=600)
    rect(o, BX, sy + 12, 22, 13, mix(ORANGE, 30), ORANGE, 1.2, rx=2)
    rect(o, BX + 26, sy + 12, 22, 13, mix(BLUE, 30), BLUE, 1.2, rx=2)
    rect(o, BX + 52, sy + 12, 30, 13, SURFACE, MUTED, 1.2, rx=2)
    T(W - 6, sy + 22, '2 pages + Base', anchor='end', fill=INK, weight=700)
    PX = lambda v: BX + BW * min(v, SCALE) / SCALE
    T(LABEL_X, sy + 44, 'overlayfs', fill=RED, weight=600)
    rect(o, BX, sy + 34, BW, 13, SURFACE, RULE, 1, rx=2)
    rect(o, BX, sy + 34, PX(s['plates']) - BX, 13, RED if s['plates'] > DOCKER else mix(RED, 45), rx=2)
    T(W - 6, sy + 44, f'{s["plates"]} plates + upper ✗', anchor='end', fill=RED, weight=700)
    line(o, PX(DOCKER), sy + 30, PX(DOCKER), sy + 51, INK, 1.4)
    T(PX(DOCKER), sy + 62, f'Docker’s limit, {DOCKER}', anchor='middle', fill=INK)
    stats(fig, o, H_PAGES + 4, [('pages in view (at most 2)', '2'), ('rows copied by seals', '0'),
                                ('commits installed', f'{s["commits"]}'), ('overlayfs plates', f'{s["plates"]}')])
    fig.save(fname)


# ---------- base.svg (geometry as base.js) ----------
H_BASE = 302
PG = {'root': (78, 62, 50, 18, 'root'), 'b0': (14, 100, 50, 18, 'branch'), 'b1': (72, 100, 50, 18, ''),
      'b2': (130, 100, 50, 18, ''), 'l0': (10, 138, 38, 18, 'leaf'), 'l1': (52, 138, 38, 18, ''),
      'l2': (94, 138, 38, 18, '')}
EDGES = [('root', 'b0'), ('root', 'b1'), ('root', 'b2'), ('b0', 'l0'), ('b0', 'l1'), ('b0', 'l2')]
ROWS = [(1, 196, '1 · directory → its tree'), (2, 212, '2 · directory → its tree'),
        (7, 228, '7 · file → its file tree'), (9, 244, '9 · file → its file tree')]


def base_svg(fname, pages_in_root):
    fig = Figure(W, H_BASE + 76, f'The Base: resolving README.md in / is three walks, one page per level: the inode table '
                 f'to serial 1, the one page of /’s directory tree to README.md, serial 7, and the inode table again: '
                 f'{pages_in_root} page visits')
    o = fig.o
    T = lambda x, y, t, **kw: fig.text(x, y, esc(t), halo=False, size=kw.pop('size', 11), **kw)
    read = {'root', 'b0', 'l0'}
    T(10, 18, 'Seven page visits', fill=INK, weight=700, size=13)
    T(W - 6, 18, 'README.md in /', anchor='end')
    T(10, 38, 'inode table', fill=INK, weight=700)
    T(10, 51, '70,001 serials · 3 levels')
    T(206, 38, '/’s directory tree', fill=INK, weight=700)
    T(206, 51, '20 names · 1 page')
    mid = lambda k: (PG[k][0] + PG[k][2] / 2, PG[k][1], PG[k][1] + PG[k][3])
    for a, b in EDGES:
        on = a in read and b in read
        line(o, mid(a)[0], mid(a)[2], mid(b)[0], mid(b)[1], INK if on else RULE, 2 if on else 1.2)
    T(186, 112, '…')
    T(138, 150, '…')
    for k, (x, y, w, h, label) in PG.items():
        on = k in read
        rect(o, x, y, w, h, TONE_SOFT if on else SURFACE, INK if on else RULE, 2.2 if on else 1.1, rx=2)
        if label:
            T(x + w / 2, y + h / 2 + 4, label, anchor='middle', fill=INK if on else MUTED)
    rect(o, 10, 166, 186, 88, PAPER, RULE, 1.1, rx=4)
    line(o, 10, 156, 10, 166, RULE, 1, '2 2')
    line(o, 48, 156, 196, 166, RULE, 1, '2 2')
    T(18, 180, 'the first leaf: serials 1, 2, …')
    for serial, y, label in ROWS:
        on = serial in (1, 7)
        if on:
            rect(o, 14, y - 11, 178, 15, TONE_SOFT, INK, 1.6)
        T(18, y, label, fill=INK if on else MUTED, weight=700 if on else None)
    rect(o, 206, 62, 124, 70, TONE_SOFT, INK, 2.2, rx=2)
    rect(o, 210, 69, 116, 15, TONE_SOFT, INK, 1.6)
    T(216, 80, 'README.md', fill=INK, weight=700)
    T(322, 80, '→ 7', anchor='end', fill=INK, weight=700)
    T(216, 98, 'src')
    T(322, 98, '→ 2', anchor='end')
    T(216, 120, '+ 18 more names')
    # the walks, numbered
    path(o, 'M 196 196 C 204 196, 200 110, 206 104', INK, 1.4, '3 2')
    path(o, 'M 200 101 L 206 104 L 201 109', INK, 1.4)
    path(o, 'M 210 76 C 180 60, 150 62, 130 68', INK, 1.4, '3 2')
    path(o, 'M 136 64 L 130 68 L 136 72', INK, 1.4)
    for n, (cx, cy) in ((1, (140, 92)), (2, (196, 64)), (3, (180, 228))):
        o.append(f'<circle cx="{cx}" cy="{cy - 4}" r="8" fill="{TONE}"/>')
        T(cx, cy, str(n), anchor='middle', fill=PAPER, weight=700)
    # serial 2's tree, as a reminder of what a name points at
    rect(o, 206, 166, 124, 96, PAPER, RULE, 1.1, rx=4)
    T(212, 182, 'serial 2’s tree (src/)', fill=INK, weight=700)
    T(212, 196, '1,000 names · 2 levels')
    rect(o, 248, 206, 40, 14, SURFACE, RULE, 1.1, rx=2)
    for x in (214, 255, 296):
        line(o, 268, 220, x + 15, 230, RULE, 1.2)
        rect(o, x, 230, 30, 14, SURFACE, RULE, 1.1, rx=2)
    T(212, 257, 'mv src lib moves none')
    T(10, 272, 'walk 3 reads walk 1’s pages again, from the cache', fill=GREEN, weight=600)
    T(10, 294, f'3 + 1 + 3 = {pages_in_root} page visits', fill=INK, weight=700, size=13)
    stats(fig, o, H_BASE + 4, [('page visits', f'{pages_in_root}'), ('of them already in the cache', '3'),
                               ('files scanned', '0'), ('children moved by mv src lib', '0')])
    fig.save(fname)


# ---------- numbers ----------

def model():
    t0 = time.process_time()
    view = load('the-workspace-view-in-layerfs')
    stack = load('layerfs-overlay-stack')
    print('## Pages: live, sealed and the floor (generation.rs, composition.rs, workspace.rs)')
    floor, sealed, live = 0, None, 1
    log = [f'start: floor {floor}, sealed -, live {live}']

    def capture():
        nonlocal sealed, live
        if sealed is not None:
            return 'refused (CaptureInFlight)'
        sealed, live = live, live + 1
        return f'sealed {sealed}, live {live}, 0 rows copied'

    def install():
        nonlocal floor, sealed
        floor, sealed = sealed, None
        return f'floor {floor}, nothing sealed'

    log.append('commit 1 seals: ' + capture())
    log.append('a second seal: ' + capture())
    log.append('commit 1 installs: ' + install())
    log.append('commit 2 seals: ' + capture())
    log.append('commit 2 installs: ' + install())
    widest = 2
    for _ in range(126):
        capture()
        widest = max(widest, live - floor)
        install()
    log.append(f'after 128 commits: floor {floor}, live {live}')
    log.append('commit 129 seals: ' + capture())
    widest = max(widest, live - floor)
    for line_ in log:
        print('  ' + line_)
    print(f'  generations in view at most: {widest} (live and one sealed), whatever the number of commits')
    s = pages_state()
    assert (s['floor'], s['sealed'], s['live']) == (floor, sealed, live)
    print('## overlayfs after as many commits (layerfs-overlay-stack.py rules)')
    print(f'  one plate per commit on the repository: H commits -> H + 1 plates; Docker limit {stack.DOCKER_MAX} lowers, kernel {stack.KERNEL_MAX}')
    for h in (0, 1, 2, 10, 127, 128):
        n = h + 1
        print(f'  H = {h:3}: {n:3} plates, the next mount looks a name up in up to {n + 1} layers'
              + ('  -> Docker refuses ("max depth exceeded")' if n > stack.DOCKER_MAX else ''))
    print('## The Base (the-workspace-view-in-layerfs.py, limits.rs)')
    m = view.REPO_INODES
    print(f'  inode table: {m:,} serials, levels {view.inode_levels(m)}')
    for n in (20, 1000):
        print(f'  directory of {n:,} names (12-byte names): levels {view.directory_levels(n, 12)[:2]}')
    for mm, n in ((m, 20), (m, 1000), (10_000_000, 100_000)):
        print(f'  cold lookup, M = {mm:,}, n = {n:,}: {view.base_lookup_pages(mm, n, 12)} page visits')
    print('  README.md in /: 3 + 1 + 3 = 7 visits; serials 1 and 7 share the first leaf (50 to 100 rows), '
          'so 4 distinct pages and walk 3 is 3 cache hits')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / (1 if sys.platform == 'darwin' else 1 / 1024) / 2 ** 20
    print(f'\nmodel CPU time {cpu:.3f} s, peak RSS {rss:.1f} MiB (Python {sys.version.split()[0]}, {os.uname().machine})')


if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(out, exist_ok=True)
    if '--model' in sys.argv:
        model()
    pages_svg(os.path.join(out, 'pages.svg'), pages_state())
    base_svg(os.path.join(out, 'base.svg'), load('the-workspace-view-in-layerfs').base_lookup_pages(70_001, 20, 12))
