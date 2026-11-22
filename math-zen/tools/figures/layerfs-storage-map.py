# The shared map of LayerFS storage: the eight parts as a two-row snake. The
# write path runs along the top row (File tree -> Chunker -> Namer -> Index),
# turns down at the Index (a known name leaves upward: reused, 0 bytes) and back
# along the bottom row (Base finder -> Encoder -> Packs); the read path is the
# dashed step Packs -> Reader -> checked bytes out. Each page highlights the
# parts it is about. The jobs of the parts are in the list under the map on each
# page, so the map carries names and flow only and stays short enough to read
# on a phone and under the site's 300 px figure height.
#
#   python3 tools/figures/layerfs-storage-map.py ../find-peace-in-math/notes
#
# writes <notes>/<slug>/assets/map.svg for the three LayerFS storage pages.
import sys
from pathlib import Path

NOTES = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.')

INK = '#26392f'; MUTED = '#5d6b60'; RULE = '#d3d9c6'; PAPER = '#ffffff'
TONE_SOFT = '#faeed0'; TONE_INK = '#61481b'  # --color-generative-soft / -ink
GREEN = '#2d6a4f'                             # "already stored, 0 B" in the animations
HEADS = {MUTED: 'head-muted', TONE_INK: 'head-tone', GREEN: 'head-green'}

# Top row left to right, then bottom row right to left (the snake).
TOP_ROW = [('File tree',), ('Chunker',), ('Namer',), ('Index',)]
BOTTOM_ROW = [('Base', 'finder'), ('Encoder',), ('Packs',), ('Reader',)]

PAGES = {
    'canonical-identity-in-layerfs': {'parts': {'Namer', 'Index', 'Packs', 'Reader'}},
    'files-as-ropes-and-trees-in-layerfs': {'parts': {'File tree'}},
    'cas-cdc-and-delta-together-in-layerfs': {'parts': {'Chunker', 'Namer', 'Index', 'Base finder', 'Encoder', 'Packs'}},
}

W, H = 362, 202
X0, BW, GAP = 6, 76, 16          # four columns: 6 + 4*76 + 3*16 = 358
Y1, Y2, BH = 40, 118, 44          # the two rows
COLS = [X0 + k * (BW + GAP) for k in range(4)]
CX = [c + BW / 2 for c in COLS]


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def draw(slug, page):
    lit = page['parts']
    o = []
    text = lambda x, y, t, **kw: o.append(
        f'<text x="{x:.1f}" y="{y:.1f}"' + ''.join(f' {k.replace("_", "-")}="{v}"' for k, v in kw.items()) + f'>{esc(t)}</text>')
    line = lambda x1, y1, x2, y2, col, dash=None, width=1.5: o.append(
        f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"'
        + (f' stroke-dasharray="{dash}"' if dash else '') + f' marker-end="url(#{HEADS[col]})"/>')

    o.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="\'DM Sans\', system-ui, sans-serif" font-size="11" fill="{MUTED}">')
    o.append('<title>LayerFS storage: eight parts. A save runs File tree, Chunker, Namer, Index, then Base finder, Encoder, Packs; a known name leaves at the Index for 0 bytes; reads go Packs, Reader, checked bytes out.</title>')
    o.append('<defs>' + ''.join(f'<marker id="{m}" viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="{c}"/></marker>' for c, m in HEADS.items()) + '</defs>')

    def box(x, y, name_lines):
        name = ' '.join(name_lines)
        on = name in lit
        fill, stroke, sw = (TONE_SOFT, TONE_INK, 1.6) if on else (PAPER, RULE, 1)
        o.append(f'<rect x="{x}" y="{y}" width="{BW}" height="{BH}" rx="7" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')
        top = y + BH / 2 + 4.5 - 7.5 * (len(name_lines) - 1)
        for k, part in enumerate(name_lines):
            text(x + BW / 2, top + 15 * k, part, fill=TONE_INK if on else INK, font_weight=700, font_size=13, text_anchor='middle')
        return on

    top_on = [box(COLS[k], Y1, n) for k, n in enumerate(TOP_ROW)]
    bot_on = [box(COLS[3 - k], Y2, n) for k, n in enumerate(BOTTOM_ROW)]
    col_of = lambda a, b: TONE_INK if (a and b) else MUTED

    # A save comes in, at the File tree.
    text(X0, 13, 'A save comes in', fill=INK, font_weight=600, font_size=12)
    line(CX[0], 18, CX[0], Y1 - 2, MUTED)
    # Top row: write path to the right.
    for k in range(3):
        c = col_of(top_on[k], top_on[k + 1]) if k else (TONE_INK if top_on[0] else MUTED)
        line(COLS[k] + BW + 1, Y1 + BH / 2, COLS[k + 1] - 2, Y1 + BH / 2, c, width=2 if c == TONE_INK else 1.5)
    # A known name leaves at the Index: up and out, reused for nothing.
    line(CX[3], Y1 - 1, CX[3], 17, GREEN, width=1.8)
    text(CX[3] - 6, 13, 'known name: reused, 0 bytes', fill=GREEN, font_weight=600, text_anchor='end')
    # The turn: a new name goes on to the Base finder.
    c = col_of(top_on[3], bot_on[0])
    line(CX[3], Y1 + BH + 1, CX[3], Y2 - 2, c, width=2 if c == TONE_INK else 1.5)
    text(CX[3] - 6, (Y1 + BH + Y2) / 2 + 4, 'new name', fill=c, font_weight=600, text_anchor='end')
    # Bottom row: Base finder -> Encoder -> Packs (write), Packs -> Reader (read).
    for k in range(2):
        c = col_of(bot_on[k], bot_on[k + 1])
        line(COLS[3 - k] - 1, Y2 + BH / 2, COLS[2 - k] + BW + 2, Y2 + BH / 2, c, width=2 if c == TONE_INK else 1.5)
    c = col_of(bot_on[2], bot_on[3])
    line(COLS[1] - 1, Y2 + BH / 2, COLS[0] + BW + 2, Y2 + BH / 2, c, dash='4 3', width=1.7)
    # The Reader sends checked bytes back out.
    rc = TONE_INK if bot_on[3] else MUTED
    line(CX[0], Y2 + BH + 1, CX[0], H - 15, rc, dash='4 3', width=1.7)
    text(CX[0] + 8, H - 13, 'checked bytes back out', fill=rc, font_weight=600)
    # Key.
    kx = COLS[2] + 8
    o.append(f'<line x1="{kx}" y1="{H - 26}" x2="{kx + 20}" y2="{H - 26}" stroke="{MUTED}" stroke-width="1.5"/>')
    text(kx + 26, H - 22, 'save')
    o.append(f'<line x1="{kx}" y1="{H - 11}" x2="{kx + 20}" y2="{H - 11}" stroke="{MUTED}" stroke-width="1.7" stroke-dasharray="4 3"/>')
    text(kx + 26, H - 7, 'read')
    o.append('</svg>')

    out = NOTES / slug / 'assets'
    out.mkdir(parents=True, exist_ok=True)
    (out / 'map.svg').write_text('\n'.join(o) + '\n')
    return out / 'map.svg'


if __name__ == '__main__':
    for slug, page in PAGES.items():
        print(draw(slug, page))
