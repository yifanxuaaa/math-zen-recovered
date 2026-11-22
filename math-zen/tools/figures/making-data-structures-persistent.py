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
    W, H = 420, 330
    fig = Figure(W, H, 'A linked structure drawn as index cards joined by strings. Each card has two spare lines. Bea is full: her spare lines hold changes from versions 2 and 4. In version 5 Bea must point to a new card, Eve, so Bea is copied onto a fresh card, new Bea, that holds the change: next is Eve. Ann gets a note on her spare line: from version 5, next is new Bea. Old versions follow the dashed strings to the old Bea. Claude stands by with a pencil.')
    o = fig.o
    CWD = 124

    def card(x, y, name, lines, spare, fill=PAPER, edge=INK, faded=False):
        o.append(f'<g{" opacity=\"0.6\"" if faded else ""}>')
        o.append(f'<rect x="{x}" y="{y}" width="{CWD}" height="{36 + 20 * (len(lines) + len(spare))}" rx="6" fill="{fill}" stroke="{edge}" stroke-width="1.4"/>')
        fig.text(x + 10, y + 22, name, fill=INK, weight=600, size=14, halo=False)
        yy = y + 42
        for t in lines:
            fig.text(x + 10, yy, t, fill=INK, size=13, halo=False); yy += 20
        for t in spare:
            o.append(f'<line x1="{x + 8}" y1="{yy + 5}" x2="{x + CWD - 8}" y2="{yy + 5}" stroke="{RULE}" stroke-dasharray="3 3"/>')
            if t: fig.text(x + 10, yy, t, fill=GOAL, size=13, halo=False)
            yy += 20
        o.append('</g>')

    def string(x0, y0, x1, y1, col=MUTED, dash=None):
        o.append(f'<path d="M{x0} {y0}C{(x0 + x1) / 2} {y0} {(x0 + x1) / 2} {y1} {x1} {y1}" fill="none" stroke="{col}" stroke-width="1.6"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
        o.append(f'<circle cx="{x1}" cy="{y1}" r="3" fill="{col}"/>')
    string(132, 78, 148, 78, MUTED, '4 3')          # Ann -> old Bea, for old versions
    string(132, 98, 148, 230, GOAL)                # Ann's note -> new Bea
    string(272, 78, 288, 78, MUTED, '4 3')          # old Bea -> Cy
    string(272, 238, 288, 238, GOAL)               # new Bea -> Eve
    o.append(f'<line x1="350" y1="196" x2="350" y2="140" stroke="{GOAL}" stroke-width="1.6"/>')
    o.append(f'<circle cx="350" cy="137" r="3" fill="{GOAL}"/>')       # Eve -> Cy
    card(8, 40, 'Ann', ['next: Bea'], ['v5: → new Bea', ''])
    card(148, 40, 'Bea', ['next: Cy'], ['v2: → Dee', 'v4: → Cy'], fill=BLUSH, edge=LINE, faded=True)
    card(288, 40, 'Cy', ['next: —'], ['', ''])
    card(148, 196, 'new Bea · v5', ['next: Eve'], ['', ''], fill=SOFT, edge=GOAL)
    card(288, 196, 'Eve · v5', ['next: Cy'], ['', ''], fill=SOFT, edge=GOAL)
    o.append(f'<line x1="210" y1="138" x2="210" y2="188" stroke="{LINE}" stroke-width="1.4" stroke-dasharray="4 3"/>')
    head(o, 210, 194, 0, 1, LINE)
    fig.text(210, 30, 'full: no spare line left', anchor='middle', fill=LINE, size=13, halo=False)
    fig.text(220, 168, 'copied', fill=LINE, size=13, halo=False)
    fig.text(210, 316, 'a fresh copy holds the change', anchor='middle', fill=GOAL, size=13, halo=False)
    character(o, 62, 300, 7, '#c34f4b', 'brush', 1, 2)
    fig.save(fname)


# ---------- the node-copying run of copying.svg and copying.js -------------------------

# The final state after four updates. Each node: name, stamp, val, next, prev,
# extra entries [stamp, field, target], copy (or None), column, row.
FINAL = {
    'A':  ['A', 0, 1, 'B', None, [[4, 'next', 'B′']], None, 0, 0],
    'B':  ['B', 0, 2, 'C', 'A', [[1, 'next', 'X'], [2, 'next', 'Y']], 'B′', 1, 0],
    'Y':  ['Y', 2, 6, 'X', 'B', [], 'Y′', 2, 0],
    'X':  ['X', 1, 5, 'C', 'B', [[2, 'prev', 'Y'], [3, 'next', 'Z']], 'X′', 3, 0],
    'Z':  ['Z', 3, 7, 'C', 'X', [[4, 'prev', 'X′']], None, 0, 2],
    'C':  ['C', 0, 3, 'D', 'B', [[1, 'prev', 'X'], [3, 'prev', 'Z']], None, 1, 2],
    'D':  ['D', 0, 4, None, 'C', [], None, 2, 2],
    'B′': ['B′', 4, 2, 'Y′', 'A', [], None, 1, 1],
    'Y′': ['Y′', 4, 8, 'X′', 'B′', [], None, 2, 1],
    'X′': ['X′', 4, 5, 'Z', 'Y′', [], None, 3, 1],
}
CW, CX0, COLW, ROWY, LH = 74, 14, 80, (58, 184, 310), 14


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
    W, H = 344, 462
    reads = {v: read(v) for v in range(5)}
    assert reads[2] == ['A', 'B', 'Y', 'X', 'C', 'D'] and reads[4] == ['A', 'B′', 'Y′', 'X′', 'Z', 'C', 'D'], reads
    fig = Figure(W, H, 'Node copying on a doubly linked list after four updates. Each node is a card with its version stamp, its value, its original next and prev pointers, and two extra fields. Version 1 inserted X, version 2 inserted Y, version 3 inserted Z, filling the extra fields of B, X and C. Version 4 changed the value in Y: Y was copied to Y′, and its full predecessors B and X were copied to B′ and X′; A and Z received an extra entry stamped 4. Reading version 2 from A gives A, B, Y, X, C, D; reading version 4 gives A, B′, Y′, X′, Z, C, D.')
    o = fig.o
    fig.title('Node copying after four updates')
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
    fig.text(CX0 + COLW * 3 - 6, ROWY[2] + 30, 'extra fields:', size=11, halo=False)
    fig.text(CX0 + COLW * 3 - 6, ROWY[2] + 46, 'stamp field target', size=11, halo=False)
    fig.text(CX0 + COLW * 3 - 6, ROWY[2] + 70, 'green: version 4', fill=GOAL, size=11, halo=False)
    y = 430
    fig.text(CX0, y, 'version 2 reads  ' + '  '.join(reads[2]), fill=INK, halo=False)
    fig.text(CX0, y + 17, 'version 4 reads  ' + '  '.join(reads[4]), fill=INK, halo=False)
    fig.save(fname)
    for v in range(5): print(f'v{v} reads', ' '.join(reads[v]))


# ---------- version-list.svg -----------------------------------------------------------

def version_list(fname):
    import math
    W, H = 360, 318
    fig = Figure(W, H, 'Full persistence. A version tree in which versions 1 and 2 come from version 0, version 3 from version 1, and the new version 4 from version 1. The version list before is 0 1 3 2; after inserting 4 right after its parent 1 it is 0 1 4 3 2, and the descendants of 1 stay together after it. A field that had the value a since version 0 gets the value b in version 4. Two entries are added: b stamped 4, and a again stamped 3, the version after 4 in the list, so that only version 4 sees b.')
    o = fig.o
    fig.title('Version tree and version list')
    pos = {0: (80, 58), 1: (45, 112), 2: (115, 112), 3: (22, 166), 4: (72, 166)}
    for a, b in ((0, 1), (0, 2), (1, 3), (1, 4)):
        (ax, ay), (bx, by) = pos[a], pos[b]
        d = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / d, (by - ay) / d
        col = GOAL if b == 4 else MUTED
        o.append(f'<line x1="{ax + ux * 13:.1f}" y1="{ay + uy * 13:.1f}" x2="{bx - ux * 19:.1f}" y2="{by - uy * 19:.1f}" stroke="{col}" stroke-width="1.3"/>')
        head(o, bx - ux * 14, by - uy * 14, ux, uy, col)
    for v, (x, y) in pos.items():
        new = v == 4
        o.append(f'<circle cx="{x}" cy="{y}" r="13" fill="{SOFT if new else PAPER}" stroke="{GOAL if new else INK}" stroke-width="1.4"/>')
        fig.text(x, y + 5, str(v), anchor='middle', fill=INK, size=13, halo=False)
    fig.text(70, 200, 'version tree', anchor='middle', size=13, halo=False)

    def strip(x, y, items, mark=None):
        for n, v in enumerate(items):
            new = v == mark
            o.append(f'<rect x="{x + 34 * n}" y="{y}" width="30" height="26" rx="4" fill="{SOFT if new else PAPER}" stroke="{GOAL if new else RULE}"/>')
            fig.text(x + 34 * n + 15, y + 18, str(v), anchor='middle', fill=INK, size=13, halo=False)
    fig.text(176, 50, 'version list before', fill=INK, size=13, halo=False)
    strip(176, 58, [0, 1, 3, 2])
    fig.text(176, 112, 'after inserting 4', fill=INK, size=13, halo=False)
    strip(176, 120, [0, 1, 4, 3, 2], mark=4)
    o.append(f'<path d="M212 152v6h98v-6" fill="none" stroke="{MUTED}"/>')
    fig.text(261, 174, 'descendants of 1', anchor='middle', size=12, halo=False)
    fig.text(14, 232, 'a field changes from a to b in version 4:', fill=INK, size=13, halo=False)
    for n, (st, v, new) in enumerate([('0', 'a', False), ('4', 'b', True), ('3', 'a', True)]):
        x = 14 + 108 * n
        o.append(f'<rect x="{x}" y="242" width="98" height="26" rx="4" fill="{SOFT if new else PAPER}" stroke="{GOAL if new else RULE}"/>')
        o.append(f'<text x="{x + 49}" y="260" text-anchor="middle" fill="{INK}" font-family="{MONO}" font-size="13">stamp {st}: {v}</text>')
    fig.text(14, 290, 'A read takes the nearest stamp at or left of its', size=13, halo=False)
    fig.text(14, 308, 'version in the list: only 4 and its children see b.', size=13, halo=False)
    fig.save(fname)


cards(out + '/cards.svg')
copying(out + '/copying.svg')
version_list(out + '/version-list.svg')
