# Figures and numbers for chapter 1's "How LayerFS works, call after call" and "Per-call
# costs, side by side" (note layerfs-overlay-and-overlayfs).
#
#   python3 tools/figures/layerfs-overlay-layerfs.py \
#       ../find-peace-in-math/notes/layerfs-overlay-and-overlayfs/assets [--model]
#
# layerfs.svg   the plain version of layerfs.js: the last step, call 131 of agent A sealed
#               for its commit. The Notebook's live page over its sealed page over the
#               Base, the Branch of commits with the newest root sharing every unchanged
#               page of the one before, and the four counters.
# percall.svg   the plain version of percall.js: against the number of calls N (1 to 200),
#               the layers a call's mount stands on (overlayfs: one lower directory more
#               per call, up to Docker's 128; LayerFS: the Base and at most two pages of
#               the Notebook) and the bytes kept so far (log scale).
# With --model it prints every number the two pictures and the hand-off quote, and the
# model's CPU time and peak RSS.
#
# The story is chapter 1's, spread over Bash calls, each in its own Workspace: mount over
# the latest commit, run, commit, unmount.
#   call 1        edit the 40-byte line at byte 9,000,000 of src/big.txt (24 MiB)
#   call 2        mv src lib (src/ holds big.txt and 999 files of 4 KiB)
#   between 2, 3  agent B, on the same Branch, commits README.md and one line of
#                 src/util.rs, made on an older Base
#   call 3        rm -r build (100 files)
#   call 4        create notes.md (4 KiB) at the root
#   calls 5 ... N each edit one 40-byte line of lib/big.txt
#
# LayerFS, as LayerFS 2.0 (branch layerfs_v2_0_0 at 8676948f10) does it:
#   mount     engine/crates/layerfs-store-service/src/overlay/workspaces.rs: the Workspace's
#             file is a copy of a closed template (Owner::start_copy), and admission is a
#             count; docs/general/workspace-filesystem-view.md: no full-base scan, import,
#             copy or dependency restoration; the file is deleted at terminal unmount.
#   run       the Notebook rows of layerfs-overlay-and-overlayfs.py's model (rename.rs,
#             remove.rs, payload/cells.rs Window::trim), counted for a fresh Notebook per
#             call, so the root's inode row is written again in every call that changes it.
#   commit    layerfs-overlay/src/lifetime/generation.rs capture: the active generation
#             becomes the captured one, the next one active, no row copied; Commit does not
#             wait for commands (docs/general/sdk.md, "captures the shared published
#             frontier"). The bytes a commit stores reuse chapter 6's model
#             (commit-and-install-in-layerfs.py: the inode table's pages on the paths to the
#             changed serials, exact; each directory and file page at most 8 KiB; piece,
#             FileState and FilesystemRoot sizes), run once per call: [modelled, upper bound].
#   merge     B's Publisher finds the head moved and merges by serial (merge/serial.rs); the
#             merged root's own new pages are those holding changes of both sides, as
#             chapter 6's model counts them.
#   layers    the view holds rows of at most two local generations (generation.rs,
#             composition.rs), so a lookup asks the live page, at most one sealed page and
#             the Base.
# overlayfs, call after call: the numbers of the other picture of that section,
#   math-zen/tools/figures/layerfs-overlay-stack.py (play()): each call mounts a fresh upper
#   directory over the plates, and its upper becomes one more plate; call 1 copies big.txt
#   up (25,165,824 B), call 2's mv copies src/ (29,257,728 B); overlayfs cannot merge, so
#   agent B's commit means a merged tree extracted onto local disk as one plate
#   (311,881,728 B, other files modelled at 4 KiB), and the stack starts again from it;
#   calls 5 on copy big.txt up again each. Docker's overlay2 refuses more than 128 lower
#   layers (maxDepth), so call 131 is refused; the kernel's limit is 500 (OVL_MAX_STACK).
#   That script stops at call 131; this one carries its rule on (one plate and 24 MiB per
#   call) to call 200 for the chart, as the kernel alone would allow.
import importlib.util, math, os, resource, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)


def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C6 = load('commit-and-install-in-layerfs')       # chapter 6's commit model
C1 = load('layerfs-overlay-and-overlayfs')       # chapter 1's Notebook and overlay model

MIB = 2 ** 20
BIG = 24 * MIB                     # src/big.txt, later lib/big.txt
SMALL = 4096
SRC_BYTES = BIG + 999 * SMALL      # src/: 29,257,728 B
N_FILES = 70_000
CALLS = 200                        # the end of the chart
C1_LAST = 131                      # the end of layerfs.js's fast-forward: Docker refuses overlayfs's call 131
DOCKER_OK = 130                    # the last call Docker mounts in the stack model
DOCKER_MAX, KERNEL_MAX = 128, 500
PAGE = C6.PAGE_BYTES               # 8,192: a directory or file page, at most

# ---------- LayerFS, call after call ----------


def notebook_rows():
    """rows each call writes in its own fresh Notebook, and the payload bytes"""
    base = C1.base_tree()
    lower = C1.lower_paths(base)
    serial = {p: s for s, p in zip([s for s in base if s != 1], lower)}
    fresh = lambda: C1.Notebook(base)
    rows = {}
    nb = fresh()
    length, mask = nb.write(serial['src/big.txt'], C1.EDIT_AT, C1.EDIT_LEN)
    rows[1] = dict(rows=nb.rows(1), chips=['big.txt inode row', f'cell row {length + mask:,} B'],
                   payload=nb.bytes(1), cell=(length, mask))
    nb = fresh()
    nb.rename(1, 'src', 'lib', serial['src'])
    rows[2] = dict(rows=nb.rows(1), chips=['× src', 'lib → src’s serial', '/ inode row'], payload=0)
    # 100 whiteouts in build/ and one for build; inode rows: 100 files (nlink 0), build/,
    # and the root (its count of entries), the root's row being new in this Notebook
    nb = fresh()
    b = serial['build']
    for p, s in serial.items():
        if p.startswith('build/'):
            nb.unlink(b, p.split('/')[-1], s)
    nb.unlink(1, 'build', b)
    whiteouts = sum(1 for v in nb.entry.values() if v is None)
    rows[3] = dict(rows=nb.rows(1), chips=[f'{whiteouts} × whiteouts', f'{len(nb.inode)} inode rows'],
                   payload=0)
    # a name row, the new file's and the root's inode rows, one dense 4 KiB cell
    nb = fresh()
    nb.create(1, 'notes.md', SMALL)
    rows[4] = dict(rows=nb.rows(1), chips=['name row', f'{len(nb.inode)} inode rows', 'cell row 4,096 B'],
                   payload=nb.bytes(1))
    # a later 40-byte line: one cell (two if it straddles a boundary), at most 4,608 B each
    worst = C1.CELL + C1.CELL // 8
    rows['ff'] = dict(rows=2, chips=['big.txt inode row', f'cell row ≤ {worst:,} B'], payload=worst)
    return rows


def commit_costs():
    """bytes each call's commit stores, chapter 6's model at N = 70,000, per call"""
    n = C6.STORY_N
    t = C6.Table(n)
    s = C6.story(n)
    big, root, readme, util = s['src/big.txt'], s['root'], s['README.md'], s['src/util.rs']
    build = [s['build/']] + list(s['build/* (100 files)'])
    file_tail = C6.FILE_PAGES_WRITTEN * PAGE + C6.PIECE + C6.FILE_STATE   # the edited rope
    out = {}

    def one(key, what, deleted=(), inserted=(), changed=(), dirs=0, files=0):
        r, w, b = C6.update(t, deleted=deleted, inserted=inserted, changed=changed)
        total = b + dirs * PAGE + files + C6.FS_ROOT
        objects = w + dirs + (C6.FILE_PAGES_WRITTEN + 2 if files == file_tail else 0) \
            + (1 if files == SMALL else 0) + 1
        out[key] = dict(what=what, inode_pages=w, inode_bytes=b, read=r, dirs=dirs, files=files,
                        bytes=total, objects=objects)

    one(1, 'big.txt: inode pages on its path, 5 file pages, a piece, a FileState, a root',
        changed=[big], files=file_tail)
    one(2, "the root's inode pages and its listing page, a root", changed=[root], dirs=1)
    one(3, "the pages that held build/'s 101 serials, the root's listing, a root",
        deleted=build, changed=[root], dirs=1)
    one(4, "notes.md (a 4 KiB file), the root's inode pages and listing, a root",
        inserted=[n + 1], changed=[root], dirs=1, files=SMALL)
    out['ff'] = dict(out[1], what='as call 1: the edited file and its inode pages')
    # B's merge: pages of the merged root holding changes of both sides (A's calls 1-2 on
    # one side, B's two files on the other); every other page it emits already exists
    a_side = t.path_pages([big, root])
    b_side = t.path_pages([readme, util])
    merge_new = len(a_side & b_side)
    out['merge'] = dict(walked=2, merge_new=merge_new, bytes=merge_new * PAGE + C6.FS_ROOT,
                        height=t.height, table_pages=t.pages())
    return out


def layerfs_per_call(costs, n_calls=CALLS):
    """cumulative bytes stored by commits on the Branch after each call: A's commits and,
    before call 3, the merged root's own new pages (B's own files are not counted, as the
    overlayfs side does not count B's plate)"""
    cum, total = [], 0
    for k in range(1, n_calls + 1):
        total += costs[k]['bytes'] if k in costs else costs['ff']['bytes']
        if k == 3:
            total += costs['merge']['bytes']             # B's merged root, before call 3
        cum.append(total)
    return cum

# ---------- overlayfs, call after call ----------


def overlay_per_call(n_calls=CALLS):
    """per call k (1-based): (lower layers under its mount, layers a lookup of README.md
    consults, bytes copied in all after it), from layerfs-overlay-stack.py's play()"""
    stack = load('layerfs-overlay-stack')
    ev = {e['call']: e for e in stack.play()}
    rows = []
    for k in range(1, n_calls + 1):
        e = ev.get(k)
        if e and not e.get('refused'):
            rows.append((e['lowers'], e['look'], e['copied']))
        else:                                            # Docker refuses; the kernel would go on
            lw, look, copied = rows[-1]
            rows.append((lw + 1, look + 1, copied + BIG))
    return rows, dict(extract=ev['B']['extract'], refused=next(k for k, e in ev.items() if isinstance(k, int) and e.get('refused')))


def model(out=print):
    t0 = time.process_time()
    rows = notebook_rows()
    costs = commit_costs()
    lf = layerfs_per_call(costs)
    ov, extra = overlay_per_call()
    ov_cum = [c for _, _, c in ov]
    source = 'layerfs-overlay-stack.py play(), carried on past its call 131 at one plate and 24 MiB per call'
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2 ** 20 if sys.platform == 'darwin' else rss / 1024
    if out:
        out('## LayerFS, one Workspace per call (Notebook rows; commit bytes [modelled, upper bound])')
        for k in (1, 2, 3, 4, 'ff'):
            r, cst = rows[k], costs[k]
            out(f"  call {str(k):>2}: rows {r['rows']:>3}  payload {r['payload']:>5,} B  chips {r['chips']}")
            out(f"           commit stores {cst['bytes']:>7,} B = {cst['inode_pages']} inode pages "
                f"({cst['inode_bytes']:,} B exact) + {cst['dirs']} directory page(s) <= {PAGE:,} B + "
                f"files {cst['files']:,} B + root {C6.FS_ROOT} B; objects {cst['objects']}; {cst['what']}")
        m = costs['merge']
        out(f"  B's merge: walks {m['walked']} serials; merged root's own new pages {m['merge_new']}, "
            f"<= {m['bytes']:,} B; inode table h = {m['height']}, {m['table_pages']:,} pages at {N_FILES:,} files")
        out(f"  cell row of call 1: {rows[1]['cell'][0]:,} + {rows[1]['cell'][1]} = {rows[1]['payload']:,} B")
        out('  layers under a call: the Base + 1 (live page) while running, + 2 (sealed page) while committing')
        out('  bytes copied by LayerFS in every call: 0')
        out()
        out(f'## overlayfs, one mount per call (source: {source})')
        out(f"  agent B's commit: merged tree extracted as one plate, {extra['extract']:,} B copied")
        for k in (1, 2, 3, 4, 5, 10, 50, 100, 128, 129, 130, 131, 200):
            lowers, look, copied = ov[k - 1]
            out(f'  call {k:>3}: lower layers {lowers:>3}, README.md looked up in {look:>3} layers, '
                f'copied in all {copied:>14,} B' + (' (Docker refuses)' if lowers > DOCKER_MAX else ''))
        first = next(k for k, (lw, _, _) in enumerate(ov, 1) if lw > DOCKER_MAX)
        kern = next((k for k, (lw, _, _) in enumerate(ov, 1) if lw > KERNEL_MAX), None)
        out(f'  Docker refuses the mount at call {first} (stack model: {extra["refused"]}); the kernel at the call '
            f'needing {KERNEL_MAX + 1} lowers (call {KERNEL_MAX + 3} here)')
        out()
        out('## Bytes after N calls: overlayfs copied in all; LayerFS stored by commits (B\'s merged root included)')
        for k in (1, 2, 3, 4, 5, 10, 50, 100, 128, 130, 131, 200):
            out(f'  N = {k:>3}: overlayfs {ov_cum[k - 1]:>14,} B   LayerFS {lf[k - 1]:>11,} B   '
                f'ratio {ov_cum[k - 1] / lf[k - 1]:>6,.0f}x')
        per_ov, per_lf = BIG, costs['ff']['bytes']
        out(f'  per big.txt call: overlayfs {per_ov:,} B copied; LayerFS {per_lf:,} B stored, 0 copied '
            f'(ratio {per_ov / per_lf:,.0f}x)')
        out(f'\nmodel CPU time {cpu:.3f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]})')
    return dict(rows=rows, costs=costs, lf=lf, ov=ov, ov_cum=ov_cum, source=source, extra=extra, cpu=cpu, rss=rss_mib)


# ---------- the pictures ----------
# The Overlay chapters' colours (DESIGN.md, "Colours"), as the hex of their tokens.
INK = '#26392f'; MUTED = '#5d6b60'; RULE = '#d3d9c6'; PAPER = '#ffffff'; SURFACE = '#fdfcf8'
ORANGE = '#cf7b26'; ORANGE_SOFT = '#f8ead9'; ORANGE_PALE = '#fcf4ec'
BLUE = '#3275b4'; BLUE_SOFT = '#e0eaf4'; BLUE_PALE = '#eef3f9'
GREEN = '#318454'; GREEN_SOFT = '#e0efe5'; GREEN_MID = '#c6dfcf'
RED = '#c34f4b'; RED_FAINT = '#f0d3d2'
TONE = '#554b74'; TONE_SOFT = '#eae7f8'; TONE_FAINT = '#d4d0e0'   # --color-language-ink / -soft
BAR_FILL = '#eceeea'


def esc(t): return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


class Svg:
    def __init__(self, w, h, title):
        self.w, self.h = w, h
        self.o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
                  f'font-family="\'DM Sans\', system-ui, sans-serif" font-size="11" fill="{MUTED}">',
                  f'<title>{esc(title)}</title>', f'<rect width="{w}" height="{h}" fill="{PAPER}"/>']

    def rect(self, x, y, w, h, fill='none', stroke=INK, sw=1.2, dash=None, rx=3):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def text(self, x, y, t, anchor='start', fill=MUTED, size=11, weight=None, halo=False):
        extra = f' font-weight="{weight}"' if weight else ''
        h = f' paint-order="stroke" stroke="{PAPER}" stroke-width="4" stroke-linejoin="round"' if halo else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" fill="{fill}" font-size="{size}"{extra}{h}>{esc(t)}</text>')

    def line(self, x1, y1, x2, y2, stroke=MUTED, sw=1, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def path(self, pts, stroke, sw=2, dash=None):
        d = 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
        da = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"{da}/>')

    def circle(self, cx, cy, r, fill, stroke, sw=1.6):
        self.o.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')

    def save(self, path):
        self.o.append('</svg>')
        with open(path, 'w') as f:
            f.write('\n'.join(self.o) + '\n')


# layerfs.svg: the geometry of layerfs.js (W 340; plates, Base, Branch), last step, plus
# the strip of plates (overlayfs at the same call, from the stack model) against LayerFS's
# one root, and the four counters that the page shows under the live picture.
LW, LH = 340, 430
LIVE_Y, SEALED_Y, PLATE_H = 54, 104, 44
BASE_Y, BASE_H = 154, 60
CY, ROOT_Y, ROOT_OLD, ROOT_NOW, SQ_Y = 240, 268, 128, 236, 294
EDIT_AT = C1.EDIT_AT


def chip_w(t): return 6.3 * len(t) + 12


def chips(s, x, y, items, fill, stroke):
    for t in items:
        w = chip_w(t)
        white = '×' in t
        s.rect(x, y, w, 18, fill=PAPER if white else fill, stroke=MUTED if white else stroke, sw=1.3,
               dash='3 2' if white else None, rx=4)
        s.text(x + w / 2, y + 13, t, 'middle', MUTED if white else INK)
        x += w + 5


def layerfs_svg(path, m):
    rows, costs, lf = m['rows'], m['costs'], m['lf']
    s = Svg(LW, LH, f'LayerFS at call {C1_LAST}, committing: the Notebook’s live page over one sealed page over '
                    f'the Base, and the Branch, whose newest root shares every unchanged page of the one before. '
                    f'Below, overlayfs at the same call needs {C1_LAST - 2} plates, past Docker’s {DOCKER_MAX}, against LayerFS’s one root. Layers: the Base and 2; bytes copied 0; {lf[C1_LAST - 1]:,} B stored by {C1_LAST} commits and the merge, modelled.')
    s.text(10, 17, f'Call {C1_LAST} of {C1_LAST}: one line of lib/big.txt', fill=TONE, size=13, weight=700)
    for j, name in enumerate(['1 mount', '2 run', '3 commit', '4 unmount']):
        x = 10 + j * 82
        on = j == 2
        s.rect(x, 25, 74, 20, fill=TONE_SOFT if on else 'none', stroke=TONE if on else RULE, sw=1.6 if on else 1, rx=10)
        s.text(x + 37, 39, name, 'middle', TONE if on else MUTED, weight=600 if on else None)
        if j < 3: s.text(x + 78, 39, '›', 'middle')
    # live page, empty; sealed page with the call's rows
    s.rect(10, LIVE_Y, 320, PLATE_H, fill=ORANGE_PALE, stroke=ORANGE, sw=1.8, rx=6)
    s.text(18, LIVE_Y + 15, 'Notebook · live page', fill=INK, size=11.5, weight=600)
    s.text(322, LIVE_Y + 15, 'background writes land here', 'end')
    s.text(18, LIVE_Y + 34, 'empty')
    s.rect(10, SEALED_Y, 320, PLATE_H, fill=BLUE_PALE, stroke=BLUE, sw=1.8, rx=6)
    s.text(18, SEALED_Y + 15, 'Notebook · sealed page', fill=INK, size=11.5, weight=600)
    chips(s, 18, SEALED_Y + 21, rows['ff']['chips'], BLUE_SOFT, BLUE)
    # the Base
    s.rect(10, BASE_Y, 320, BASE_H, fill=SURFACE, stroke=RULE, sw=1.2, rx=6)
    s.text(18, BASE_Y + 15, f'Base · commit {C1_LAST}', fill=INK, size=11.5, weight=600)
    s.text(322, BASE_Y + 15, 'read-only', 'end')
    s.rect(18, BASE_Y + 21, 304, 16, fill=BAR_FILL, stroke=RULE, sw=1, rx=2)
    s.text(24, BASE_Y + 33, 'lib/big.txt · 24 MiB')
    tick = 18 + 304 * EDIT_AT / BIG
    s.rect(tick - 1.5, BASE_Y + 19, 3, 20, fill=INK, stroke='none', sw=0, rx=0)
    s.text(18, BASE_Y + 53, 'lib/ (1,000 files) · README.md · notes.md …')
    # the Branch
    labels = ['c0', 'c2', 'B', 'c4', '…', f'c{C1_LAST - 1}', f'c{C1_LAST}']
    x = lambda j: 64 + j * 43
    s.text(10, CY + 4, 'Branch')
    s.line(x(0), CY, x(6), CY, RULE, 1.6)
    for j, t in enumerate(labels):
        if t == '…':
            s.text(x(j), CY + 4, '…', 'middle'); continue
        newest, merge = j == 6, j == 2
        s.circle(x(j), CY, 6.5, TONE_SOFT if newest else SURFACE, TONE if newest else GREEN if merge else MUTED)
        s.text(x(j), CY - 11, t, 'middle', INK if newest else MUTED)
    s.text(10, ROOT_Y + 4, 'roots')
    s.text(10, SQ_Y + 10, 'pages')
    sq = lambda i: 66 + i * 44
    new = [1]
    for i in range(6):
        s.line(ROOT_OLD, ROOT_Y + 6, sq(i) + 12, SQ_Y, RULE, 1.1)
    for i in range(6):
        ty = SQ_Y + 19 if i in new else SQ_Y
        s.line(ROOT_NOW, ROOT_Y + 6, sq(i) + 12, ty, INK if i in new else GREEN, 1.5)
        if i in new: s.rect(sq(i), SQ_Y + 19, 24, 13, fill=PAPER, stroke=INK, sw=1.3, rx=2)
    for i in range(6):
        shared = i not in new
        s.rect(sq(i), SQ_Y, 24, 13, fill=GREEN_SOFT if shared else SURFACE, stroke=GREEN if shared else RULE, sw=1.2, rx=2)
    s.circle(ROOT_OLD, ROOT_Y, 6, SURFACE, MUTED, 1.4)
    s.text(ROOT_OLD - 10, ROOT_Y + 4, f'c{C1_LAST - 1}’s root', 'end')
    s.circle(ROOT_NOW, ROOT_Y, 6, TONE_SOFT, TONE)
    s.text(ROOT_NOW + 10, ROOT_Y + 4, f'c{C1_LAST}’s root: new', fill=INK)
    per = costs['ff']['bytes']
    s.text(10, 340, f'commit {C1_LAST}: {per / 1000:.1f} kB stored (modelled), 0 copied')
    # the strip: what a mount stands on (overlayfs: call 131 needs 129 plates)
    y, sx, sw = 350, 74, 176
    u = sw / 140
    plates = C1_LAST - 2
    s.line(10, y, 330, y, RULE, 1)
    s.text(10, y + 14, 'What a mount stands on', fill=INK, weight=600)
    dx = sx + DOCKER_MAX * u
    s.text(dx, y + 14, f'Docker {DOCKER_MAX}', 'middle')
    for row, name, col in ((0, 'overlayfs', RED), (1, 'LayerFS', TONE)):
        ry = y + 20 + row * 14
        s.text(10, ry + 9, name, fill=col, weight=600)
        s.rect(sx, ry, sw, 10, stroke=RULE, sw=1, rx=2)
        n = 1 if row else plates
        s.rect(sx, ry, max(3, n * u), 10, fill=col, stroke='none', sw=0, rx=2)
        s.text(sx + sw + 8, ry + 9, '1 root' if row else f'{n} plates ✕', fill=col, weight=600)
    s.line(dx, y + 18, dx, y + 46, MUTED, 1.2, '3 2')
    # the counters
    s.line(10, 400, 330, 400, RULE, 1)
    for cx, name, value in [(10, 'Base + local', '1 + 2'), (92, 'lookup asks', '≤ 3 layers'),
                            (172, 'copied', '0 B'), (226, 'stored, modelled', f'{lf[C1_LAST - 1] / 1e6:.2f} MB')]:
        s.text(cx, 414, name)
        s.text(cx, 428, value, fill=INK, size=12, weight=700)
    s.save(path)


# percall.svg: the geometry of percall.js at N = 200
PW_, PH_ = 340, 372
X0, X1 = 46, 326
A0, A1, AMAX = 46, 166, 220
B0, B1, BMAX = 222, 334, 6e9


def percall_svg(path, m):
    ov, ov_cum, lf = m['ov'], m['ov_cum'], m['lf']
    X = lambda n: X0 + (n - 1) / (CALLS - 1) * (X1 - X0)
    YA = lambda v: A1 - v / AMAX * (A1 - A0)
    YB = lambda v: B1 - v / BMAX * (B1 - B0)
    s = Svg(PW_, PH_, f'Against the number of calls N, 1 to {CALLS}. Top: overlayfs stands on one more lower '
                      f'layer per call, past Docker’s limit of {DOCKER_MAX} at call {DOCKER_OK + 1}; LayerFS on the '
                      f'Base and at most 2 pages, 3, flat. Bottom, to scale: overlayfs has copied {ov_cum[-1]:,} B '
                      f'after {CALLS} calls, LayerFS stored {lf[-1]:,} B by its commits, modelled.')
    s.text(8, 16, 'Layers under call N', fill=INK, size=12.5, weight=700)
    s.text(X1, 16, f'kernel’s limit, {KERNEL_MAX}: far above ↑', 'end')
    for v in (0, 50, 100, 150, 200):
        s.line(X0, YA(v), X1, YA(v), RULE, 0.8 if v else 1.2)
        s.text(X0 - 6, YA(v) + 4, str(v), 'end')
    s.line(X0, YA(DOCKER_MAX), X1, YA(DOCKER_MAX), MUTED, 1.2, '5 4')
    s.text(X0 + 4, YA(DOCKER_MAX) - 5, f'Docker’s limit: {DOCKER_MAX} lower layers', halo=True)
    s.path([(X(k), YA(ov[k - 1][0])) for k in range(1, DOCKER_OK + 1)], RED, 2.4)
    s.path([(X(k), YA(ov[k - 1][0])) for k in range(DOCKER_OK, CALLS + 1)], RED, 2.4, '5 3')
    s.path([(X(1), YA(3)), (X(CALLS), YA(3))], TONE, 2.6)
    s.text(X(95), YA(58), 'overlayfs: one plate per call', fill=RED, weight=600, halo=True)
    s.text(X1, YA(3) - 6, 'LayerFS: Base + ≤ 2 pages = 3', 'end', fill=TONE, weight=600, halo=True)
    for v in (1, 50, 100, 150, 200):
        s.text(X(v), A1 + 14, str(v), 'middle')
    s.text(8, B0 - 16, 'Bytes after N calls', fill=INK, size=12.5, weight=700)
    s.text(X1, B0 - 16, 'to scale', 'end')
    for v in (0, 2e9, 4e9, 6e9):
        s.line(X0, YB(v), X1, YB(v), RULE, 0.8 if v else 1.2)
        s.text(X0 - 6, YB(v) + 4, f'{v / 1e9:g} GB' if v else '0', 'end')
    s.path([(X(k), YB(ov_cum[k - 1])) for k in range(1, CALLS + 1)], RED, 2.4)
    s.path([(X(k), YB(lf[k - 1])) for k in range(1, CALLS + 1)], TONE, 2.6)
    s.text(X(12), YB(3.6e9), 'overlayfs: bytes copied', fill=RED, weight=600, halo=True)
    s.text(X1, YB(0) - 6, 'LayerFS: stored (modelled), too thin to see', 'end', fill=TONE, weight=600, halo=True)
    for v in (1, 50, 100, 150, 200):
        s.text(X(v), B1 + 14, str(v), 'middle')
    s.text((X0 + X1) / 2, PH_ - 4, 'calls N', 'middle')
    # end values at N = 200
    for y, c in ((YA(ov[-1][0]), RED), (YA(3), TONE), (YB(ov_cum[-1]), RED), (YB(lf[-1]), TONE)):
        s.circle(X(CALLS), y, 4, PAPER, c, 2)
    s.text(X(CALLS) - 6, A0 + 10, f'N = {CALLS}', 'end', fill=INK, weight=600, halo=True)
    s.save(path)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = args[0] if args else os.path.join(HERE, '..', '..', '..', 'find-peace-in-math', 'notes',
                                            'layerfs-overlay-and-overlayfs', 'assets')
    m = model(out=print if '--model' in sys.argv else None)
    layerfs_svg(os.path.join(out, 'layerfs.svg'), m)
    percall_svg(os.path.join(out, 'percall.svg'), m)


if __name__ == '__main__':
    main()
