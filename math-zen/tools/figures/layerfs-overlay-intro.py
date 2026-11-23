# The two opening pictures of "Why LayerFS Has Its Own Overlay: LayerFS and overlayfs".
#
#   python3 tools/figures/layerfs-overlay-intro.py \
#       ../find-peace-in-math/notes/layerfs-overlay-and-overlayfs/assets
#
# intro.svg   the plain version of intro.js, at its last step: "Base and overlay". A
#             read-only base (README.md, src/big.txt, src/util.rs, build/) under a clear
#             overlay sheet that holds an edited big.txt, a whiteout for build/ and a new
#             notes.md; on top, what you see, with a line from each name down to the layer
#             that answers. Generic: no copy-up, no rows; neither system is named.
# cycle.svg   the plain version of cycle.js, with call 3 running: "One Bash call, one
#             Workspace". A Branch of commits; calls 1 and 2 have mounted over the newest
#             commit, run, committed and been unmounted (faint dashed ghosts); agent B has
#             committed; call 3 is mounted over B's commit and its command has run.
#
# The commands are the shared story of the six Overlay chapters: call 1 edits a line of
# src/big.txt, call 2 is `mv src lib`, call 3 is `rm -r build`. The tree of 70,000 files is
# LayerFS's largest test fixture (engine/crates/layerfs-store-service/tests/support/
# installed_store.rs at 8676948f10); the 1,000 calls of cycle.js's last step are an
# illustrative scale, not a measurement. Nothing here times anything.
#
# Colours (DESIGN.md): the base and commits grey on the surface colour; the overlay sheet
# and a mounted Workspace in the Overlay corner's tone; what is written on the overlay
# orange (the live, writable layer); a whiteout a dashed grey outline with ×; agent B's
# commit green (shared); a read a solid ink line. Static pictures cannot read the site's
# CSS variables, so the tokens are written out as their light-theme hex values, as the
# other Overlay figure scripts do.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

ORANGE = '#cf7b26'; ORANGE_SOFT = '#f8ead9'    # --color-plot-orange: written on the overlay
GREEN = '#318454'; GREEN_SOFT = '#e0efe5'      # --color-plot-green: shared
SURFACE = '#fefdf9'                            # --color-surface: the base, commits
TONE_SOFT = '#eae7f8'; TONE = '#554b74'        # --color-language-soft / -ink: the overlay
MONO = 'ui-monospace, Menlo, Consolas, monospace'
W = 340

FILES = 70_000          # installed_store.rs: the story's repository
ZOOM_CALLS = 1_000      # cycle.js's last step: an illustrative scale


def rect(o, x, y, w, h, fill, stroke, sw=1.2, dash=None, rx=4, opacity=None):
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"'
             + (f' stroke-dasharray="{dash}"' if dash else '') + (f' opacity="{opacity}"' if opacity is not None else '') + '/>')


def text(o, x, y, t, size=11.5, fill=INK, weight=None, anchor='middle', family=None, italic=False, halo=False):
    extra = (f' font-weight="{weight}"' if weight else '') + (f' font-family="{family}"' if family else '') \
        + (' font-style="italic"' if italic else '') \
        + (f' paint-order="stroke" stroke="{PAPER}" stroke-width="4" stroke-linejoin="round"' if halo else '')
    o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-size="{size}" fill="{fill}"{extra}>{t}</text>')


def arrow_down(o, x, y1, y2, col=INK, sw=1.4):
    o.append(f'<line x1="{x:.1f}" y1="{y1:.1f}" x2="{x:.1f}" y2="{y2 - 1:.1f}" stroke="{col}" stroke-width="{sw}"/>')
    o.append(f'<path d="M{x - 4:.1f} {y2 - 6:.1f} L{x:.1f} {y2:.1f} L{x + 4:.1f} {y2 - 6:.1f} Z" fill="{col}"/>')


def arrow(o, x1, y1, x2, y2, col=INK, sw=1.4):
    import math
    a = math.atan2(y2 - y1, x2 - x1); h = 6
    o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2 - 2 * math.cos(a):.1f}" y2="{y2 - 2 * math.sin(a):.1f}" stroke="{col}" stroke-width="{sw}"/>')
    p = lambda r: f'{x2 - h * math.cos(a + r):.1f} {y2 - h * math.sin(a + r):.1f}'
    o.append(f'<path d="M{x2:.1f} {y2:.1f} L{p(0.45)} L{p(-0.45)} Z" fill="{col}"/>')


# ---------- intro.svg: base and overlay ----------

COLS = [('README.md', '', 74), ('big.txt', 'in src/', 60), ('util.rs', 'in src/', 60), ('build/', 'folder', 60), ('notes.md', '', 60)]
GAP = 3.5
TH = 38
VIEW_Y, SHEET_Y, SHEET_H, BASE_Y = 30, 102, 56, 190


def col_x(j):
    return 5 + sum(w + GAP for _, _, w in COLS[:j])


def tile(o, x, y, w, name, sub, fill, stroke, sw=1.2, dash=None, ink=INK, sub_ink=MUTED, sub_weight=None):
    rect(o, x, y, w, TH, fill, stroke, sw, dash)
    text(o, x + w / 2, y + (16 if sub else 23), name, 11.5, ink, 600)
    if sub: text(o, x + w / 2, y + 31, sub, 11, sub_ink, sub_weight)


def intro_svg(fname):
    H = 270
    fig = Figure(W, H, 'Base and overlay: a read-only base of README.md, big.txt and util.rs in src/, and build/, under a clear overlay sheet that holds an edited big.txt, a whiteout hiding build/ and a new notes.md. What you see is the sheet on top of the base')
    o = fig.o
    # the eye and what you see
    o.append(f'<path d="M8 16 Q20 5 32 16 Q20 27 8 16 Z" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
    o.append(f'<circle cx="20" cy="16" r="4.2" fill="{INK}"/>')
    text(o, 38, 21, 'What you see', 13, INK, 700, anchor='start')
    # the base
    rect(o, 2, BASE_Y, W - 4, 50, SURFACE, RULE)
    for j, (name, sub, w) in enumerate(COLS[:4]):
        tile(o, col_x(j), BASE_Y + 6, w, name, sub, SURFACE, RULE)
    # the sheet, with a turned-up corner
    x0, x1, y0, y1, c = 2, W - 2, SHEET_Y, SHEET_Y + SHEET_H, 11
    o.append(f'<path d="M{x0} {y0} H{x1} V{y1 - c} L{x1 - c} {y1} H{x0} Z" fill="{TONE_SOFT}" fill-opacity="0.55" stroke="{TONE}" stroke-width="1.2"/>')
    o.append(f'<path d="M{x1} {y1 - c} H{x1 - c} V{y1} Z" fill="{TONE}" fill-opacity="0.22" stroke="{TONE}" stroke-width="1"/>')
    marks = {1: ('big.txt', 'edited'), 3: ('× build/', 'gone'), 4: ('notes.md', 'new')}
    for j, (name, sub) in marks.items():
        w = COLS[j][2]
        if j == 3: tile(o, col_x(j), SHEET_Y + 6, w, name, sub, PAPER, MUTED, 1.4, '4 3', MUTED, MUTED)
        else: tile(o, col_x(j), SHEET_Y + 6, w, name, sub, ORANGE_SOFT, ORANGE, 1.6, sub_ink=INK)
    # lines of sight: from what you see down to the layer that answers
    for j, (name, sub, w) in enumerate(COLS):
        cx = col_x(j) + w / 2
        arrow_down(o, cx, VIEW_Y + TH, SHEET_Y + 6 if j in marks else BASE_Y + 6)
    # what you see
    for j, (name, sub, w) in enumerate(COLS):
        x = col_x(j)
        if j == 3:
            tile(o, x, VIEW_Y, w, name, 'hidden', 'none', RULE, 1.2, '4 3', MUTED, MUTED); continue
        on_sheet = j in marks
        rect(o, x, VIEW_Y, w, TH, PAPER, INK)
        rect(o, x + 1, VIEW_Y + TH - 5, w - 2, 4, ORANGE if on_sheet else RULE, 'none', 0, rx=1.5)
        text(o, x + w / 2, VIEW_Y + 16, name, 11.5, INK, 600)
        text(o, x + w / 2, VIEW_Y + 31, 'from sheet' if on_sheet else 'from base', 11, INK if on_sheet else MUTED)
    text(o, 8, SHEET_Y - 6, 'Overlay: a clear sheet, writable', 11.5, TONE, 600, anchor='start', halo=True)
    text(o, 8, BASE_Y - 6, 'Base: read-only, never changes', 11.5, MUTED, 600, anchor='start', halo=True)
    text(o, W / 2, 262, 'what you see  =  sheet on top of base', 13, INK, 700)
    fig.save(fname)


# ---------- cycle.svg: one Bash call, one Workspace ----------

BRANCH_Y, BUB_Y, BUB_H, BUB_W = 194, 70, 60, 60
LEGEND = [(8, 18, 'mount over the latest commit'), (212, 18, 'run the command'), (8, 40, 'commit'), (212, 40, 'unmount')]
COMMITS = {'c0': (24, '0'), 'c1': (94, '1'), 'c2': (164, '2'), 'B': (206, 'B'), 'c3': (276, '3')}
CALLS = {1: ('c0', 'c1', 'edit big.txt'), 2: ('c1', 'c2', 'mv src lib'), 3: ('B', 'c3', 'rm -r build')}


def badge(o, cx, cy, n, on):
    o.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="8" fill="{TONE if on else PAPER}" stroke="{TONE if on else RULE}" stroke-width="1.2"/>')
    text(o, cx, cy + 4, str(n), 11, PAPER if on else MUTED, 700)


def commit(o, x, label, b=False):
    o.append(f'<circle cx="{x}" cy="{BRANCH_Y}" r="8" fill="{GREEN_SOFT if b else SURFACE}" stroke="{GREEN if b else MUTED}" stroke-width="1.6"/>')
    text(o, x, BRANCH_Y + 24, label, 11.5, GREEN if b else INK, 600)


def bubble(o, x0, title, cmd, over, ph):
    ghost = ph >= 4
    g = '<g opacity="0.5">' if ghost else '<g>'
    o.append(g)
    if ghost: rect(o, x0, BUB_Y, BUB_W, BUB_H, 'none', MUTED, 1.2, '4 3', rx=6)
    else: rect(o, x0, BUB_Y, BUB_W, BUB_H, PAPER, TONE, 1.6, rx=6)
    text(o, x0 + BUB_W / 2, BUB_Y + 14, title, 11.5, MUTED if ghost else INK, 700)
    ran = ph >= 2
    if ran: rect(o, x0 + 5, BUB_Y + 20, BUB_W - 10, 16, ORANGE_SOFT, ORANGE, 1.2, rx=3)
    else: rect(o, x0 + 5, BUB_Y + 20, BUB_W - 10, 16, TONE_SOFT, TONE, 1, rx=3)
    text(o, x0 + BUB_W / 2, BUB_Y + 32, 'changes' if ran else 'empty', 11, INK)
    rect(o, x0 + 5, BUB_Y + 39, BUB_W - 10, 16, SURFACE, RULE, 1, rx=3)
    text(o, x0 + BUB_W / 2, BUB_Y + 51, over, 11, MUTED)
    if ran and not ghost: text(o, x0 + BUB_W / 2, BUB_Y - 12, cmd, 11.5, INK, family=MONO)
    o.append('</g>')


def cycle_svg(fname):
    H = 256
    fig = Figure(W, H, 'One Bash call, one Workspace: a Branch of commits 0, 1, 2, B and the Workspaces of three calls. Calls 1 and 2 each mounted over the newest commit, ran, committed and were unmounted; agent B committed; call 3 is mounted over B and its command has run')
    o = fig.o
    active = 2                                   # call 3 has run its command
    for j, (x, y, t) in enumerate(LEGEND):
        on = j + 1 == active
        if on: rect(o, x - 2, y - 13, 28 + 6.6 * len(t), 18, TONE_SOFT, 'none', 0, rx=9)
        badge(o, x + 7, y - 4, j + 1, on)
        text(o, x + 20, y, t, 11.5, TONE if on else MUTED, 700 if on else None, anchor='start')
    text(o, W - 8, BRANCH_Y - 10, 'Branch', 11.5, MUTED, 600, anchor='end')
    arrow(o, 8, BRANCH_Y, W - 6, BRANCH_Y, RULE, 2)
    phase = {1: 4, 2: 4, 3: 2}
    for c, (frm, to, cmd) in CALLS.items():
        fx, tx = COMMITS[frm][0], COMMITS[to][0]
        x0 = (fx + tx) / 2 - BUB_W / 2
        past = phase[c] >= 4
        col = RULE if past else INK
        arrow(o, fx + 3, BRANCH_Y - 9, x0 + 10, BUB_Y + BUB_H + 1, col)
        if phase[c] >= 3: arrow(o, x0 + BUB_W - 10, BUB_Y + BUB_H + 1, tx - 3, BRANCH_Y - 9, col)
        bubble(o, x0, f'call {c}', cmd, f'over {COMMITS[frm][1]}', phase[c])
        if c == 3:
            badge(o, (fx + x0 + 10) / 2 - 9, (BRANCH_Y + BUB_Y + BUB_H) / 2, 1, False)
            badge(o, x0, BUB_Y + 2, 2, True)
    for k in ('c0', 'c1', 'c2'):
        commit(o, *COMMITS[k])
    commit(o, COMMITS['B'][0], 'agent B', b=True)
    text(o, W / 2, H - 22, 'Every call mounts again, so the mount must not', 11.5, INK)
    text(o, W / 2, H - 7, f'grow with the tree: {FILES:,} files or 7, same time.', 11.5, INK)
    fig.save(fname)


if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(out, exist_ok=True)
    intro_svg(os.path.join(out, 'intro.svg'))
    cycle_svg(os.path.join(out, 'cycle.svg'))
    print(f'intro.svg, cycle.svg written to {out}')
    print(f'numbers on these pictures: a tree of {FILES:,} files (installed_store.rs, 8676948f10); '
          f'{ZOOM_CALLS:,} calls in cycle.js\'s last step (illustrative scale); no timings')
