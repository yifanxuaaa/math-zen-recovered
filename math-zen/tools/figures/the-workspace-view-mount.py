# Figure and numbers for "One call mounts" in "The Workspace View: Base and Overlay in LayerFS".
#
#   python3 tools/figures/the-workspace-view-mount.py \
#       ../find-peace-in-math/notes/the-workspace-view-in-layerfs/assets [--model]
#
# mount.svg   the plain version of mount.js: its last step. The Notebook copied from the
#             template lies over the Base (70,000 files, drawn as its inode table), bound to
#             the Base's root; the first lookup, cat README.md, has read one path of pages,
#             which sit in the shared cache; under it, what each mount needs ready (overlayfs
#             at call 130 of chapter 1's story against LayerFS), and the four counters.
# With --model it prints every number the picture and its paragraph quote.
#
# Sources, LayerFS 2.0 at layerfs_v2_0_0 8676948f10:
#   mount copies the template      layerfs-overlay src/database/startup.rs copy_template;
#                                  store-service src/overlay/workspaces.rs, owner.rs;
#                                  docs/general/workspace-filesystem-view.md
#   mount reads one root record    layerfs-workspace src/base/view.rs BaseView::open (one root
#                                  acquisition and a scope check; nothing listed or copied);
#                                  layerfs-content src/filesystem/root.rs (the record: profile,
#                                  scope, root serial, inode table id)
#   demand reads, shared cache     layerfs-workspace src/base/client.rs, cache.rs; one
#                                  CanonicalCache per Store, 64 MiB in layerfs-daemon
#                                  src/install_types.rs
#   inode table shape              layerfs-content src/filesystem/limits.rs: leaves of 50 to
#                                  100 rows, branches of 64 to 127 children
#   overlayfs at call 130          math-zen/tools/figures/layerfs-overlay-stack.py --model:
#                                  the mount stands on 128 lower directories, README.md is
#                                  found after 129 layers
# The serials (/ is 1, README.md is 7) are illustrative; with leaves of at least 50 rows, both
# rows sit in the first leaf, so README.md's row is read from the cache.
import importlib.util, math, os, resource, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

ORANGE = '#cf7b26'; BLUE = '#3275b4'; GREEN = '#318454'; RED = '#c34f4b'
TONE = '#554b74'; TONE_SOFT = '#eae7f8'; SURFACE = '#fefdf9'


def mix(c, p):
    """c at p % over white, as the pictures' color-mix(..., var(--color-figure)) draws it"""
    a = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(255 + (v - 255) * p / 100):02x}' for v in a)


# ---------- the numbers ----------
REPO_FILES = 70_000                 # LayerFS's largest test fixture (installed_store.rs)
REPO_INODES = REPO_FILES + 1        # and the root directory
INODE_LEAF = (50, 100)
INODE_BRANCH = (64, 127)
CACHE_MIB = 64
OV_LOWERS, OV_LAYERS = 128, 129     # layerfs-overlay-stack.py --model, call 130


def pages_per_level(count, leaf, branch):
    out = [math.ceil(count / leaf)]
    while out[-1] > 1: out.append(math.ceil(out[-1] / branch))
    return out[::-1]               # root first


def template_bytes():
    """the empty overlay file a mount copies, from the chapter's own model"""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'the-workspace-view-in-layerfs.py')
    spec = importlib.util.spec_from_file_location('workspace_view', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.template_bytes()


def model():
    t0 = time.process_time()
    full = pages_per_level(REPO_INODES, INODE_LEAF[1], INODE_BRANCH[1])
    least = pages_per_level(REPO_INODES, INODE_LEAF[0], INODE_BRANCH[0])
    print(f'## The Base: {REPO_FILES:,} files, {REPO_INODES:,} serials')
    print(f'  inode table, full pages:    {len(full)} levels, pages per level (root first) {full}')
    print(f'  inode table, minimum fill:  {len(least)} levels, pages per level (root first) {least}')
    print(f'  so 1 root page, {full[1]} to {least[1]} branch pages, {full[2]:,} to {least[2]:,} leaf pages')
    pages, size = template_bytes()
    print(f'## Mount')
    print(f'  copy the template: {pages} pages, {size:,} bytes (the empty schema at 4,096-byte pages, modelled)')
    print(f'  bind: 1 root record read; files scanned 0; tree bytes copied 0')
    print(f'## First lookup, cat README.md, on the empty Notebook')
    print(f'  Notebook seeks: 3 (directory row, name row, child row), no row')
    print(f'  Base page visits: {len(full)} (inode table to /) + 1 (/\'s names, 20 names, one page) + {len(full)} (inode table to serial 7) = {2 * len(full) + 1}')
    print(f'  fetched from the Store: 1 root record at mount + {len(full) + 1} pages; served from the cache: {len(full)} (serial 7 is in the leaf of serial 1)')
    print(f'  objects in the shared cache ({CACHE_MIB} MiB by default): {1 + len(full) + 1}')
    print(f'## overlayfs at call 130 (layerfs-overlay-stack.py --model)')
    print(f'  mount over {OV_LOWERS} lower directories, each on local disk; README.md found after {OV_LAYERS} layers')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2**20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.2f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]})')


# ---------- the picture: geometry shared with mount.js ----------
W, H = 340, 398
TEMPLATE = (10, 56, 128, 36)
CMD = (150, 58, 180, 28)
SHEET = (10, 102, 320, 40)
BAND = (150, 156)
RR = (176, 172, 48, 18)
IR = (186, 202, 28, 13)
NAMES = (18, 198, 72, 16)
BR_Y, BR_W, BR_H, BR_N, BR_GAP = 228, 20, 12, 9, 5
def br_x(i): return 40 + i * 34
LF_Y, LF_W, LF_H, LF_N = 250, 3.6, 10, 53
def lf_x(k): return 18 + k * 5.8
FRINGE_Y, FRINGE_H = 264, 6
CACHE_Y, CACHE_H, CACHE_S = 313, 31, 15
def slot_x(i): return 222 + i * 21
STRIP_Y, STRIP_BX, STRIP_BW = 352, 124, 156
BIND_X, LOOK_X = 190, 210
PHASES = ['1 mount', '2 run', '3 commit', '4 unmount']
HALO = f' paint-order="stroke" stroke="{PAPER}" stroke-width="4" stroke-linejoin="round"'


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def rect(o, x, y, w, h, fill, stroke, sw=1, rx=3, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def text(o, x, y, t, fill=MUTED, size=11, anchor='start', weight=None, halo=False, family=None):
    w = f' font-weight="{weight}"' if weight else ''
    f = f' font-family="{family}"' if family else ''
    o.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}"{w}{f}{HALO if halo else ""}>{esc(t)}</text>')


def line(o, x1, y1, x2, y2, stroke=RULE, sw=1.1, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def arrow(o, x1, y1, x2, y2, colour, width=2):
    n = math.hypot(x2 - x1, y2 - y1)
    ux, uy = (x2 - x1) / n, (y2 - y1) / n
    line(o, x1, y1, x2 - ux * 4, y2 - uy * 4, colour, width)
    px, py = -uy * 4, ux * 4
    o.append(f'<path d="M{x2 - ux * 7 + px:.1f} {y2 - uy * 7 + py:.1f} L{x2:.1f} {y2:.1f} L{x2 - ux * 7 - px:.1f} {y2 - uy * 7 - py:.1f} Z" fill="{colour}"/>')


def mount_svg(fname):
    stats = [('Files scanned', '0'), ('Tree bytes copied', '0'), ('Store fetches', '5'), ('Page visits', '7')]
    Hh = H + 44
    fig = Figure(W, Hh, 'One Bash call mounts: an empty Notebook copied from a template, bound to the root of a 70,000-file Base; the first lookup read one path of pages into the shared cache; files scanned 0, tree bytes copied 0')
    o = fig.o
    read = f'fill="{mix(GREEN, 16)}" stroke="{INK}" stroke-width="2.2"'
    cached = f'fill="{mix(GREEN, 16)}" stroke="{GREEN}" stroke-width="2.2"'
    plain = f'fill="{PAPER}" stroke="{MUTED}" stroke-width="1.1"'
    def box(r, look, rx=2):
        x, y, w, h = r
        o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" {look}/>')

    text(o, 10, 17, 'Compare: what each mount needs ready', TONE, 13, weight=700)
    for j, name in enumerate(PHASES):
        x = 10 + j * 82
        on = j == 1
        rect(o, x, 25, 74, 20, TONE_SOFT if on else 'none', TONE if on else RULE, 1.6 if on else 1, rx=10)
        text(o, x + 37, 39, name, TONE if on else MUTED, anchor='middle', weight=600 if on else None)
        if j < 3: text(o, x + 78, 39, '›', anchor='middle')
    x, y, w, h = TEMPLATE
    rect(o, x, y, w, h, PAPER, MUTED, 1.2, rx=5, dash='4 2')
    text(o, x + 8, y + 15, 'template', INK, weight=600)
    text(o, x + 8, y + 29, 'empty Notebook file')

    # the Base
    by, bh = BAND
    rect(o, 10, by, 320, bh, SURFACE, RULE, 1.2, rx=6)
    line(o, RR[0] + RR[2] / 2, RR[1] + RR[3], IR[0] + IR[2] / 2, IR[1])
    for i in range(BR_N):
        if i != BR_GAP: line(o, IR[0] + IR[2] / 2, IR[1] + IR[3], br_x(i) + BR_W / 2, BR_Y)
    per = LF_N / BR_N
    for i in range(BR_N):
        if i == BR_GAP: continue
        for k in (round(i * per), round((i + 1) * per) - 1):
            line(o, br_x(i) + BR_W / 2, BR_Y + BR_H, lf_x(k) + LF_W / 2, LF_Y)
    line(o, NAMES[0] + 10, NAMES[1] + NAMES[3], lf_x(0) + LF_W / 2, LF_Y)
    fringe = mix('#5d6b60', 45)
    for k in range(78):
        fx = 19 + k * 3.95
        line(o, fx, FRINGE_Y, fx, FRINGE_Y + FRINGE_H, fringe, 1)
    box(RR, read, 9)
    text(o, RR[0] + RR[2] / 2, RR[1] + 13, 'root', INK, anchor='middle', weight=600)
    box(IR, cached)
    for i in range(BR_N):
        if i == BR_GAP: text(o, br_x(i) + BR_W / 2, BR_Y + 10, '…', anchor='middle'); continue
        box((br_x(i), BR_Y, BR_W, BR_H), cached if i == 0 else plain)
    leaf = mix('#5d6b60', 30)
    for k in range(LF_N):
        if k == 0: box((lf_x(k), LF_Y, LF_W, LF_H), cached, 1)
        else: o.append(f'<rect x="{lf_x(k):.1f}" y="{LF_Y}" width="{LF_W}" height="{LF_H}" rx="1" fill="{leaf}"/>')
    box(NAMES, read)
    text(o, NAMES[0] + NAMES[2] / 2, NAMES[1] + 12, 'names of /', INK, anchor='middle')
    text(o, 236, IR[1] + 10, 'inode table')
    text(o, 18, 300, 'Base · latest commit · 70,000 files', INK, 11.5, weight=600)
    text(o, 322, 300, 'read-only', anchor='end')

    # the Notebook sheet
    x, y, w, h = SHEET
    c = 10
    o.append(f'<path d="M{x} {y} H{x + w} V{y + h - c} L{x + w - c} {y + h} H{x} Z" fill="{mix(ORANGE, 12)}" stroke="{ORANGE}" stroke-width="1.8"/>')
    o.append(f'<path d="M{x + w} {y + h - c} H{x + w - c} V{y + h} Z" fill="{mix(ORANGE, 25)}" stroke="{ORANGE}" stroke-width="1"/>')
    text(o, x + 8, y + 15, 'Notebook · live page', INK, 11.5, weight=600)
    text(o, x + 8, y + 31, 'empty')

    # the bind and the look
    arrow(o, BIND_X, SHEET[1] + SHEET[3], BIND_X, RR[1], TONE, 2.2)
    text(o, BIND_X - 6, 165, 'bound to this root', TONE, weight=600, halo=True, anchor='end')
    x, y, w, h = CMD
    rect(o, x, y, w, h, PAPER, INK, 1.4, rx=5)
    text(o, x + 10, y + 18, '$ cat README.md', INK, 11.5, weight=600, family='ui-monospace, Menlo, monospace')
    arrow(o, LOOK_X, y + h, LOOK_X, RR[1], INK, 2)
    nx, ny, nw, nh = LOOK_X - 116, SHEET[1] + 19, 108, 17
    rect(o, nx, ny, nw, nh, PAPER, INK, 1.2, dash='2 2')
    text(o, nx + nw / 2, ny + 12, 'no row · 3 seeks', INK, anchor='middle', weight=600)
    walk = [((RR[0] + RR[2] / 2, RR[1] + RR[3]), (IR[0] + IR[2] / 2, IR[1])),
            ((IR[0] + IR[2] / 2, IR[1] + IR[3]), (br_x(0) + BR_W / 2, BR_Y)),
            ((br_x(0) + BR_W / 2, BR_Y + BR_H), (lf_x(0) + LF_W / 2, LF_Y)),
            ((lf_x(0) + LF_W / 2 + 3, LF_Y), (NAMES[0] + 26, NAMES[1] + NAMES[3]))]
    for a, b in walk: arrow(o, *a, *b, INK, 1.8)
    text(o, NAMES[0], NAMES[1] - 6, 'README.md = serial 7', INK, weight=600, halo=True)
    text(o, 18, 287, 'its row: the same 3 pages again, from the cache', GREEN, weight=600)

    # the shared cache
    rect(o, 10, CACHE_Y, 320, CACHE_H, mix(GREEN, 10), GREEN, 2, rx=6)
    text(o, 18, CACHE_Y + 13, f'shared cache · {CACHE_MIB} MiB', INK, weight=600)
    text(o, 18, CACHE_Y + 27, 'every Workspace on the daemon')
    for i in range(5):
        rect(o, slot_x(i), CACHE_Y + 8, CACHE_S, CACHE_S, mix(GREEN, 35), GREEN, 1.2, rx=2)

    # what the mount needs ready
    y, bx, bw = STRIP_Y, STRIP_BX, STRIP_BW
    line(o, 10, y - 4, W - 10, y - 4, RULE, 1)
    text(o, 10, y + 10, 'What the mount needs ready', INK, 11.5, weight=600)
    text(o, 10, y + 27, 'overlayfs, call 130', RED, weight=600)
    u = bw / OV_LOWERS
    for k in range(OV_LOWERS):
        o.append(f'<rect x="{bx + k * u:.2f}" y="{y + 18}" width="{max(0.7, u - 0.45):.2f}" height="11" fill="{RED}"/>')
    text(o, bx + bw + 6, y + 27, f'{OV_LOWERS} dirs', RED, weight=600)
    text(o, 10, y + 42, 'LayerFS', TONE, weight=600)
    o.append(f'<rect x="{bx}" y="{y + 33}" width="3" height="11" fill="{ORANGE}"/>')
    o.append(f'<rect x="{bx + 5}" y="{y + 33}" width="3" height="11" fill="{MUTED}"/>')
    text(o, bx + 14, y + 42, 'a template copy and one root', TONE, weight=600)

    # the counters, as the live figure shows them under the picture
    line(o, 10, H + 2, W - 10, H + 2, RULE, 1)
    for j, row in enumerate((stats[:2], stats[2:])):
        cx = 10
        for name, value in row:
            text(o, cx, H + 20 + 18 * j, name, MUTED, 11.5)
            cx += 6.1 * len(name) + 6
            text(o, cx, H + 20 + 18 * j, value, INK, 14, weight=700)
            cx += 26
    fig.save(fname)


if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(out, exist_ok=True)
    mount_svg(os.path.join(out, 'mount.svg'))
    if '--model' in sys.argv: model()
