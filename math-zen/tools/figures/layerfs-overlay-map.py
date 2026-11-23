# The shared map of the LayerFS Overlay: the eight parts as a two-row snake,
# drawn like the storage map (layerfs-storage-map.py). A file call comes in at
# the Kernel, which sits outside LayerFS behind a boundary line, and runs right
# along the top row (Kernel -> Lookup -> Writer -> Notebook); the Notebook is
# sealed down to the Sealer and the commit runs left along the bottom row
# (Sealer -> Publisher -> Installer -> Base), where the Installer lays a new
# Base under the Notebook. The Lookup reads the Notebook and the Base (dashed).
# Each page highlights the parts it is about, in the Overlay corner's tone, and
# carries a small "n of 6". The jobs of the parts are in each page's text, so
# the map carries names and flow only and stays short enough to read on a
# phone and under the site's 300 px figure height.
#
#   python3 tools/figures/layerfs-overlay-map.py ../find-peace-in-math/notes
#
# writes <notes>/<slug>/assets/map.svg for the six LayerFS Overlay pages.
import sys
from pathlib import Path

NOTES = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.')

INK = '#26392f'; MUTED = '#5d6b60'; RULE = '#d3d9c6'; PAPER = '#ffffff'  # as plot.py
TONE_SOFT = '#eae7f8'; TONE_INK = '#554b74'  # --color-language-soft / -ink (oklch 93.5% 0.024 295 / 44% 0.067 295)
HEADS = {MUTED: 'head-muted', TONE_INK: 'head-tone'}

# Top row left to right, then bottom row right to left (the snake).
TOP_ROW = ['Kernel', 'Lookup', 'Writer', 'Notebook']
BOTTOM_ROW = ['Sealer', 'Publisher', 'Installer', 'Base']
ALL = set(TOP_ROW) | set(BOTTOM_ROW)

# Reading order: each page says "n of 6".
PAGES = {
    'layerfs-overlay-and-overlayfs': ALL,
    'the-workspace-view-in-layerfs': {'Lookup', 'Notebook', 'Base'},
    'names-serials-and-whiteouts-in-layerfs': {'Lookup', 'Writer', 'Notebook'},
    'cells-pieces-and-fall-through-in-layerfs': {'Writer', 'Notebook', 'Base', 'Lookup'},
    'capture-in-layerfs': {'Notebook', 'Sealer'},
    'commit-and-install-in-layerfs': {'Sealer', 'Publisher', 'Installer', 'Base'},
}

W, H = 362, 212
X0, BW, GAP = 6, 76, 16          # four columns: 6 + 4*76 + 3*16 = 358
Y1, Y2, BH = 44, 126, 44          # the two rows
COLS = [X0 + k * (BW + GAP) for k in range(4)]
CX = [c + BW / 2 for c in COLS]
EDGE_X = COLS[1] - GAP / 2        # the boundary between the Kernel and LayerFS
EDGE_Y = 100                      # ... and its turn, in the row gap above the Base


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def draw(slug, lit, n):
    o = []
    text = lambda x, y, t, **kw: o.append(
        f'<text x="{x:.1f}" y="{y:.1f}"' + ''.join(f' {k.replace("_", "-")}="{v}"' for k, v in kw.items()) + f'>{esc(t)}</text>')
    width = lambda col: 2 if col == TONE_INK else 1.5
    line = lambda x1, y1, x2, y2, col, dash=None: o.append(
        f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width(col)}"'
        + (f' stroke-dasharray="{dash}"' if dash else '') + f' marker-end="url(#{HEADS[col]})"/>')
    path = lambda d, col, dash=None: o.append(
        f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{width(col) + (0.2 if dash else 0)}" stroke-linejoin="round"'
        + (f' stroke-dasharray="{dash}"' if dash else '') + f' marker-end="url(#{HEADS[col]})"/>')
    col_of = lambda *names: TONE_INK if all(p in lit for p in names) else MUTED

    o.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="\'DM Sans\', system-ui, sans-serif" font-size="11" fill="{MUTED}">')
    o.append('<title>The LayerFS Overlay: eight parts. A file call goes from the Kernel, outside LayerFS, to the Lookup, the Writer and the Notebook; the Notebook is sealed by the Sealer, and the Publisher and Installer commit it and lay a new Base under the Notebook. The Lookup reads the Notebook and the Base.</title>')
    o.append('<defs>' + ''.join(f'<marker id="{m}" viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="{c}"/></marker>' for c, m in HEADS.items()) + '</defs>')

    # The boundary: the Kernel's corner is outside LayerFS.
    o.append(f'<path d="M{EDGE_X:.1f} 18V{EDGE_Y}H1" fill="none" stroke="{RULE}" stroke-width="1.5" stroke-dasharray="2 3"/>')
    text(EDGE_X + 5, 24, 'LayerFS', fill=MUTED, font_style='italic', font_size=10.5)
    text(W - 6, 13, f'{n} of 6', fill=MUTED, font_weight=600, text_anchor='end')

    def box(x, y, name):
        on = name in lit
        fill, stroke, sw = (TONE_SOFT, TONE_INK, 1.6) if on else (PAPER, RULE, 1)
        o.append(f'<rect x="{x}" y="{y}" width="{BW}" height="{BH}" rx="7" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')
        text(x + BW / 2, y + BH / 2 + 4.5, name, fill=TONE_INK if on else INK, font_weight=700, font_size=13, text_anchor='middle')

    for k, name in enumerate(TOP_ROW):
        box(COLS[k], Y1, name)
    for k, name in enumerate(BOTTOM_ROW):
        box(COLS[3 - k], Y2, name)

    # A file call comes in, at the Kernel.
    text(X0, 13, 'A file call', fill=INK, font_weight=600, font_size=12)
    line(CX[0], 18, CX[0], Y1 - 2, col_of('Kernel'))
    # Top row: Kernel -> Lookup -> Writer -> Notebook.
    for k in range(3):
        line(COLS[k] + BW + 1, Y1 + BH / 2, COLS[k + 1] - 2, Y1 + BH / 2, col_of(TOP_ROW[k], TOP_ROW[k + 1]))
    # The turn: the Notebook feeds the Sealer.
    c = col_of('Notebook', 'Sealer')
    line(CX[3], Y1 + BH + 1, CX[3], Y2 - 2, c)
    text(CX[3] - 6, (Y1 + BH + Y2) / 2 + 4, 'seal', fill=c, font_weight=600, text_anchor='end')
    # Bottom row: Sealer -> Publisher -> Installer -> Base.
    for k in range(3):
        line(COLS[3 - k] - 1, Y2 + BH / 2, COLS[2 - k] + BW + 2, Y2 + BH / 2, col_of(BOTTOM_ROW[k], BOTTOM_ROW[k + 1]))
    c = col_of('Installer', 'Base')
    text(EDGE_X, Y2 + BH + 15, 'new Base', fill=c, font_weight=600, text_anchor='middle')
    # Reads (dashed): the Lookup reads the Notebook (over the Writer) and the Base (up from below).
    ay, r = 31, 6
    nx, lx = CX[3] - 14, CX[1] + 14
    path(f'M{nx:.1f} {Y1 - 1}V{ay + r}Q{nx:.1f} {ay} {nx - r:.1f} {ay}H{lx + r:.1f}Q{lx:.1f} {ay} {lx:.1f} {ay + r}V{Y1 - 2}',
         col_of('Notebook', 'Lookup'), dash='4 3')
    bx, ux, ey = COLS[0] + BW - 14, CX[1] - 14, 112
    path(f'M{bx:.1f} {Y2 - 1}V{ey + r}Q{bx:.1f} {ey} {bx + r:.1f} {ey}H{ux - r:.1f}Q{ux:.1f} {ey} {ux:.1f} {ey - r}V{Y1 + BH + 2}',
         col_of('Base', 'Lookup'), dash='4 3')
    # Key.
    kx = COLS[2] + 8
    o.append(f'<line x1="{kx}" y1="{H - 26}" x2="{kx + 20}" y2="{H - 26}" stroke="{MUTED}" stroke-width="1.5"/>')
    text(kx + 26, H - 22, 'call, change, commit')
    o.append(f'<line x1="{kx}" y1="{H - 11}" x2="{kx + 20}" y2="{H - 11}" stroke="{MUTED}" stroke-width="1.7" stroke-dasharray="4 3"/>')
    text(kx + 26, H - 7, 'read')
    o.append('</svg>')

    out = NOTES / slug / 'assets'
    out.mkdir(parents=True, exist_ok=True)
    (out / 'map.svg').write_text('\n'.join(o) + '\n')
    return out / 'map.svg'


if __name__ == '__main__':
    for n, (slug, lit) in enumerate(PAGES.items(), 1):
        print(draw(slug, lit, n))
