# Figures for the paper reading "Making Data Structures Persistent"
# (Driscoll, Sarnak, Sleator and Tarjan, 1989).
#
#   python3 tools/figures/making-data-structures-persistent.py ../find-peace-in-math/papers/making-data-structures-persistent/assets
#
# cards.svg         the opening picture: a linked structure as index cards on a board.
#                   A change goes on a spare line with its version; a full card is
#                   copied fresh, and the card that pointed to it gets a note.
# copying.svg       node copying on a doubly linked list with p = 2 predecessors and
#                   e = 2 extra fields per node, after four updates (the final state of
#                   assets/copying.js, which holds the same nodes, built step by step).
# version-list.svg  full persistence: a version tree, its version list, and a change in
#                   a new version bracketed by a copy of the old value at the next version.
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER
from characters import character

out = sys.argv[1]
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'   # goal green, light: a new card or entry
BLUSH = '#f1d9d0'  # rule rust, light: a full card
BLUE = '#3275b4'


def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def head(o, x, y, ux, uy, col, s=6):
    px, py = -uy, ux
    o.append(f'<path d="M{x:.1f} {y:.1f}L{x - s * ux + s * 0.55 * px:.1f} {y - s * uy + s * 0.55 * py:.1f}L{x - s * ux - s * 0.55 * px:.1f} {y - s * uy - s * 0.55 * py:.1f}Z" fill="{col}"/>')


# ---------- cards.svg: the opening -----------------------------------------------------

def cards(fname):
    W, H = 680, 330
    fig = Figure(W, H, 'A linked structure drawn as index cards on a board, joined by strings. Each card has a few spare lines at the bottom. On the card Ann, a spare line says: from version 5, next is the new Bea. The old card Bea is full: both of its spare lines hold changes from versions 2 and 4, so it has been copied onto a fresh card, new Bea, which Claude is writing with a pencil. Old versions still follow the old strings and read only the notes from their own time.')
    o = fig.o

    def card(x, y, name, lines, spare, fill=PAPER, edge=INK, faded=False):
        op = ' opacity="0.55"' if faded else ''
        o.append(f'<g{op}>')
        o.append(f'<rect x="{x}" y="{y}" width="150" height="{36 + 20 * (len(lines) + len(spare))}" rx="6" fill="{fill}" stroke="{edge}" stroke-width="1.4"/>')
        fig.text(x + 12, y + 22, name, fill=INK, weight=600, size=14, halo=False)
        yy = y + 42
        for t in lines:
            fig.text(x + 12, yy, t, fill=INK, size=13, halo=False); yy += 20
        for t in spare:
            o.append(f'<line x1="{x + 10}" y1="{yy + 4}" x2="{x + 140}" y2="{yy + 4}" stroke="{RULE}" stroke-dasharray="3 3"/>')
            if t: fig.text(x + 12, yy, t, fill=GOAL, size=12, halo=False)
            yy += 20
        o.append('</g>')

    # strings first
    def string(x0, y0, x1, y1, col=MUTED, dash=None):
        o.append(f'<path d="M{x0} {y0}C{(x0 + x1) / 2} {y0 - 20} {(x0 + x1) / 2} {y1 - 20} {x1} {y1}" fill="none" stroke="{col}" stroke-width="1.6"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
        o.append(f'<circle cx="{x1}" cy="{y1}" r="3" fill="{col}"/>')
    string(170, 90, 232, 74, MUTED, '4 3')                 # Ann -> old Bea (old versions)
    string(170, 128, 250, 222, GOAL)                      # Ann's note -> new Bea
    string(382, 74, 470, 112, MUTED, '4 3')               # old Bea -> Cy
    string(400, 222, 470, 150, GOAL)                      # new Bea -> Cy
    card(20, 52, 'Ann', ['next: Bea'], ['from v5: next → new Bea', ''])
    card(232, 52, 'Bea', ['next: Cy'], ['from v2: next → Dee', 'from v4: next → Cy'], fill=BLUSH, edge=LINE, faded=True)
    card(250, 200, 'new Bea · v5', ['next: Cy'], ['', ''], fill=SOFT, edge=GOAL)
    card(470, 92, 'Cy', ['next: —'], [])
    o.append(f'<line x1="307" y1="174" x2="307" y2="194" stroke="{LINE}" stroke-width="1.3" stroke-dasharray="4 3"/>')
    head(o, 307, 199, 0, 1, LINE)
    fig.text(307, 40, 'full: two changes already', anchor='middle', fill=LINE, size=12, halo=False)
    fig.text(414, 296, 'a fresh copy', anchor='start', fill=GOAL, size=12, halo=False)
    character(o, 560, 300, 8, '#c34f4b', 'brush', -1, 2)
    fig.text(20, 212, 'A change goes on a spare line,', fill=INK, size=13, halo=False)
    fig.text(20, 230, 'stamped with its version.', fill=INK, size=13, halo=False)
    fig.text(20, 258, 'A full card is copied fresh;', fill=INK, size=13, halo=False)
    fig.text(20, 276, 'cards pointing at it get a note.', fill=INK, size=13, halo=False)
    fig.text(20, 318, 'Old versions follow the old strings and read only the notes from their time.', size=13, halo=False)
    fig.save(fname)


# ---------- the node-copying run of copying.svg and copying.js -------------------------

# The final state after four updates. Each node: name, stamp, val, next, prev,
# extra entries [stamp, field, target], copy (or None), column, row.
FINAL = {
    'A':  ['A', 0, 1, 'B', None, [[4, 'next', 'B′']], None, 0, 0],
    'B':  ['B', 0, 2, 'C', 'A', [[1, 'next', 'X'], [2, 'next', 'Y']], 'B′', 1, 0],
    'Y':  ['Y', 2, 6, 'X', 'B', [], 'Y′', 2, 0],
    'X':  ['X', 1, 5, 'C', 'B', [[2, 'prev', 'Y'], [3, 'next', 'Z']], 'X′', 3, 0],
    'Z':  ['Z', 3, 7, 'C', 'X', [[4, 'prev', 'X′']], None, 4, 0],
    'C':  ['C', 0, 3, 'D', 'B', [[1, 'prev', 'X'], [3, 'prev', 'Z']], None, 5, 0],
    'D':  ['D', 0, 4, None, 'C', [], None, 6, 0],
    'B′': ['B′', 4, 2, 'Y′', 'A', [], None, 1, 1],
    'Y′': ['Y′', 4, 8, 'X′', 'B′', [], None, 2, 1],
    'X′': ['X′', 4, 5, 'Z', 'Y′', [], None, 3, 1],
}
CW, CX0, COLW, ROWY, LH = 74, 14, 80, (58, 184), 14


def read(version):
    """the list of version `version`, read forward from A as the paper navigates"""
    def field(n, f):
        node = FINAL[n]
        best, val = node[1], node[3] if f == 'next' else node[4]
        for s, g, t in node[5]:
            if g == f and best < s <= version: best, val = s, t
        return val
    out, n = [], 'A'
    while n:
        out.append(n); n = field(n, 'next')
    return out


def copying(fname):
    W, H = 584, 318
    reads = {v: read(v) for v in range(5)}
    assert reads[2] == ['A', 'B', 'Y', 'X', 'C', 'D'] and reads[4] == ['A', 'B′', 'Y′', 'X′', 'Z', 'C', 'D'], reads
    fig = Figure(W, H, 'Node copying on a doubly linked list after four updates. Each node is a card with its version stamp, its value, its original next and prev pointers, and two extra fields. Version 1 inserted X, version 2 inserted Y, version 3 inserted Z, filling the extra fields of B, X and C. Version 4 changed the value in Y: Y was copied to Y′, and its full predecessors B and X were copied to B′ and X′; A and Z received an extra entry stamped 4. Reading version 2 from A gives A, B, Y, X, C, D; reading version 4 gives A, B′, Y′, X′, Z, C, D.')
    o = fig.o
    fig.title('Node copying, after four updates (p = 2, e = 2)')
    for k, (name, stamp, val, nxt, prv, extra, copy, col, row) in FINAL.items():
        x, y = CX0 + COLW * col, ROWY[row]
        dead = copy is not None
        new = stamp == 4
        fill = SOFT if new else BLUSH if dead else PAPER
        o.append(f'<g{" opacity=\"0.6\"" if dead else ""}>')
        o.append(f'<rect x="{x}" y="{y}" width="{CW}" height="{LH * 6 + 8}" rx="5" fill="{fill}" stroke="{GOAL if new else LINE if dead else INK}" stroke-width="1.3"/>')
        o.append(f'<text x="{x + 6}" y="{y + 15}" fill="{INK}" font-weight="600" font-size="12">{esc(name)}</text>')
        o.append(f'<text x="{x + CW - 6}" y="{y + 15}" text-anchor="end" fill="{MUTED}" font-size="11">v{stamp}</text>')
        rows = [f'val {val}', f'next {nxt or "—"}', f'prev {prv or "—"}']
        for n, t in enumerate(rows):
            o.append(f'<text x="{x + 6}" y="{y + 15 + LH * (n + 1)}" fill="{INK}" font-family="{MONO}" font-size="11">{esc(t)}</text>')
        for n in range(2):
            yy = y + 15 + LH * (n + 4)
            o.append(f'<line x1="{x + 4}" y1="{yy + 3}" x2="{x + CW - 4}" y2="{yy + 3}" stroke="{RULE}" stroke-dasharray="2 2"/>')
            if n < len(extra):
                s, f, t = extra[n]
                o.append(f'<text x="{x + 6}" y="{yy}" fill="{GOAL if s == 4 else INK}" font-family="{MONO}" font-size="11">{s} {f} {esc(t)}</text>')
        o.append('</g>')
        if dead:
            cx = x + CW / 2
            o.append(f'<line x1="{cx}" y1="{y + LH * 6 + 8}" x2="{cx}" y2="{ROWY[1] - 7}" stroke="{LINE}" stroke-width="1.3" stroke-dasharray="4 3"/>')
            head(o, cx, ROWY[1] - 1, 0, 1, LINE)
    fig.text(CX0 + COLW * 4, ROWY[1] + 18, 'copy pointers: dashed', halo=False)
    fig.text(CX0 + COLW * 4, ROWY[1] + 36, 'extra entry: stamp field target', halo=False)
    fig.text(CX0 + COLW * 4, ROWY[1] + 54, 'new in version 4: green', fill=GOAL, halo=False)
    y = 296
    fig.text(CX0, y, 'version 2 reads  ' + '  '.join(reads[2]), fill=INK, halo=False)
    fig.text(CX0, y + 17, 'version 4 reads  ' + '  '.join(reads[4]), fill=INK, halo=False)
    fig.save(fname)
    for v in range(5): print(f'v{v} reads', ' '.join(reads[v]))


# ---------- version-list.svg -----------------------------------------------------------

def version_list(fname):
    W, H = 600, 244
    fig = Figure(W, H, 'Full persistence. Left: a version tree in which versions 1 and 2 come from version 0, version 3 from version 1, and the new version 4 from version 1. Right: the version list before, 0 1 3 2, and after inserting 4 right after its parent 1, 0 1 4 3 2: the descendants of 1 stay together after it. A field that had the value a since version 0 gets the value b in version 4. Two entries are added: b stamped 4, and a again stamped 3, the version after 4 in the list, so that only version 4 sees b.')
    o = fig.o
    fig.title('Version tree and version list')
    pos = {0: (90, 60), 1: (50, 120), 2: (130, 120), 3: (20, 180), 4: (80, 180)}
    for a, b in ((0, 1), (0, 2), (1, 3), (1, 4)):
        (ax, ay), (bx, by) = pos[a], pos[b]
        import math
        d = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / d, (by - ay) / d
        col = GOAL if b == 4 else MUTED
        o.append(f'<line x1="{ax + ux * 12:.1f}" y1="{ay + uy * 12:.1f}" x2="{bx - ux * 18:.1f}" y2="{by - uy * 18:.1f}" stroke="{col}" stroke-width="1.3"/>')
        head(o, bx - ux * 13, by - uy * 13, ux, uy, col)
    for v, (x, y) in pos.items():
        new = v == 4
        o.append(f'<circle cx="{x}" cy="{y}" r="12" fill="{SOFT if new else PAPER}" stroke="{GOAL if new else INK}" stroke-width="1.4"/>')
        fig.text(x, y + 4, str(v), anchor='middle', fill=INK, halo=False)
    fig.text(90, 216, 'version tree; 4 is new', anchor='middle', halo=False)

    def strip(x, y, items, mark=None):
        for n, v in enumerate(items):
            new = v == mark
            o.append(f'<rect x="{x + 34 * n}" y="{y}" width="30" height="26" rx="4" fill="{SOFT if new else PAPER}" stroke="{GOAL if new else RULE}"/>')
            fig.text(x + 34 * n + 15, y + 18, str(v), anchor='middle', fill=INK, halo=False)
    fig.text(230, 52, 'version list before', fill=INK, halo=False)
    strip(370, 34, [0, 1, 3, 2])
    fig.text(230, 98, 'after inserting 4', fill=INK, halo=False)
    strip(370, 80, [0, 1, 4, 3, 2], mark=4)
    fig.text(370 + 34 * 1 + 15, 122, '└─ descendants of 1 ─┘', anchor='start', size=11, halo=False)
    # the field entries
    fig.text(230, 158, 'a field changes from a to b in version 4:', fill=INK, halo=False)
    for n, (s, v, new) in enumerate([('0', 'a', False), ('4', 'b', True), ('3', 'a', True)]):
        x = 230 + 96 * n
        o.append(f'<rect x="{x}" y="{170}" width="86" height="26" rx="4" fill="{SOFT if new else PAPER}" stroke="{GOAL if new else RULE}"/>')
        o.append(f'<text x="{x + 43}" y="{188}" text-anchor="middle" fill="{INK}" font-family="{MONO}" font-size="12">stamp {s}: {v}</text>')
    fig.text(230, 216, 'A read takes the nearest stamp at or left of its version', size=12, halo=False)
    fig.text(230, 232, 'in the list: only 4 (and its later children) see b.', size=12, halo=False)
    fig.save(fname)


cards(out + '/cards.svg')
copying(out + '/copying.svg')
version_list(out + '/version-list.svg')
