# Figures for the Path Copying and Fat Nodes note.
#
#   python3 tools/figures/path-copying-and-fat-nodes.py ../find-peace-in-math/notes/path-copying-and-fat-nodes/assets
#
# sharing.svg   path copying on a binary search tree: version 0 has 7 keys; update 1
#               inserts 35 into version 0, update 2 inserts 55 into version 1, update 3
#               inserts 65 into version 1 again. All 19 nodes of the 4 versions, each
#               coloured by the update that made it. assets/sharing.js is its movable
#               version and holds the same nodes and positions (printed below).
#               The layout is 404 units wide so that labels stay readable on a phone:
#               copies stack above their originals, nudged sideways (OFF) so that
#               no edge runs through another node.
# fat-nodes.svg fat nodes on the same keys, but as a partially persistent tree: updates
#               1, 2, 3 insert 35, 55, 65, each into the newest version. The tree of
#               version 0 plus three pointers stamped 1, 2, 3, and the field list of
#               node 70 read in versions 2 and 3.
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

out = sys.argv[1]
BLUE = '#3275b4'
VCOL = {0: INK, 1: GOAL, 2: LINE, 3: BLUE}           # the update that made a node
VFILL = {0: PAPER, 1: '#e6efe3', 2: '#f1d9d0', 3: '#dde8f3'}
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"


def arrow_head(o, x, y, ux, uy, col, size=6):
    """a small filled arrow head at (x, y) pointing along (ux, uy)"""
    px, py = -uy, ux
    pts = [(x, y), (x - size * ux + size * 0.55 * px, y - size * uy + size * 0.55 * py), (x - size * ux - size * 0.55 * px, y - size * uy - size * 0.55 * py)]
    o.append(f'<path d="M{pts[0][0]:.1f} {pts[0][1]:.1f}L{pts[1][0]:.1f} {pts[1][1]:.1f}L{pts[2][0]:.1f} {pts[2][1]:.1f}Z" fill="{col}"/>')


def link(o, a, b, col, r=13, width=1.4):
    (ax, ay), (bx, by) = a, b
    d = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / d, (by - ay) / d
    x0, y0, x1, y1 = ax + ux * r, ay + uy * r, bx - ux * (r + 1), by - uy * (r + 1)
    o.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1 - ux * 4:.1f}" y2="{y1 - uy * 4:.1f}" stroke="{col}" stroke-width="{width}"/>')
    arrow_head(o, x1, y1, ux, uy, col)


# ---------- the trees of sharing.svg ---------------------------------------------------

KEYS = [10, 20, 30, 35, 40, 50, 55, 60, 65, 70]
S, R, G, X0, Y0, RAD = 40, 70, 50, 22, 176, 13
OFF = {'30a': 6, '50b': 6, '70c': -6, '20a': -6, '60b': 8, '60c': 12}
# id: (key, depth, copy index, left, right, update that made it)
NODES = {
    '40': (40, 0, 0, '20', '60', 0), '20': (20, 1, 0, '10', '30', 0), '60': (60, 1, 0, '50', '70', 0),
    '10': (10, 2, 0, None, None, 0), '30': (30, 2, 0, None, None, 0), '50': (50, 2, 0, None, None, 0), '70': (70, 2, 0, None, None, 0),
    '35': (35, 3, 0, None, None, 1), '30a': (30, 2, 1, None, '35', 1), '20a': (20, 1, 1, '10', '30a', 1), '40a': (40, 0, 1, '20a', '60', 1),
    '55': (55, 3, 0, None, None, 2), '50b': (50, 2, 1, None, '55', 2), '60b': (60, 1, 1, '50b', '70', 2), '40b': (40, 0, 2, '20a', '60b', 2),
    '65': (65, 3, 0, None, None, 3), '70c': (70, 2, 1, '65', None, 3), '60c': (60, 1, 2, '50', '70c', 3), '40c': (40, 0, 3, '20a', '60c', 3),
}
ROOTS = {0: '40', 1: '40a', 2: '40b', 3: '40c'}


def pos(k):
    key, depth, j = NODES[k][:3]
    return X0 + S * KEYS.index(key) + OFF.get(k, 0), Y0 + R * depth - G * j


def reach(root):
    seen, todo = set(), [root]
    while todo:
        k = todo.pop()
        if k and k not in seen: seen.add(k); todo += [NODES[k][3], NODES[k][4]]
    return seen


def sharing(fname):
    W, H, DY = 404, 470, 30
    sizes = [len(reach(ROOTS[v])) for v in range(4)]
    fig = Figure(W, H, f'Path copying on a binary search tree. Version 0 holds 10, 20, 30, 40, 50, 60, 70. Update 1 inserts 35 into version 0 and copies the path 40, 20, 30. Update 2 inserts 55 into version 1 and copies 40, 60, 50. Update 3 inserts 65 into version 1 again and copies 40, 60, 70. Each copy points to the old subtrees it did not change. The four versions hold {", ".join(map(str, sizes))} keys in {len(NODES)} nodes.')
    o = fig.o
    o.append(f'<g transform="translate(0 {DY})">')
    for k, v in NODES.items():
        for c in v[3:5]:
            if c: link(o, pos(k), pos(c), VCOL[v[5]], width=1.3)
    for k, v in NODES.items():
        x, y = pos(k)
        o.append(f'<circle cx="{x}" cy="{y}" r="{RAD}" fill="{VFILL[v[5]]}" stroke="{VCOL[v[5]]}" stroke-width="1.5"/>')
        o.append(f'<text x="{x}" y="{y + 5}" text-anchor="middle" fill="{INK}" font-size="14">{v[0]}</text>')
    for vv, k in ROOTS.items():
        x, y = pos(k)
        fig.text(x - RAD - 22, y + 5, f'v{vv}', anchor='end', fill=VCOL[vv], weight=600, size=14)
        o.append(f'<line x1="{x - RAD - 18}" y1="{y}" x2="{x - RAD - 7}" y2="{y}" stroke="{VCOL[vv]}" stroke-width="1.3"/>')
        arrow_head(o, x - RAD - 1, y, 1, 0, VCOL[vv])
    o.append('</g>')
    fig.title('Four versions, one set of nodes')
    fig.text(W - 10, 20, f'{len(NODES)} nodes; full copies: {sum(sizes)}', anchor='end', halo=False)
    for n, (vv, words) in enumerate([(0, 'version 0'), (1, 'update 1'), (2, 'update 2'), (3, 'update 3')]):
        x = 14 + 96 * n
        o.append(f'<circle cx="{x + 6}" cy="{H - 18}" r="6" fill="{VFILL[vv]}" stroke="{VCOL[vv]}" stroke-width="1.5"/>')
        fig.text(x + 16, H - 14, words, halo=False)
    fig.save(fname)
    print('sharing.js NODES:', json.dumps({k: [v[0], *pos(k), v[3], v[4], v[5]] for k, v in NODES.items()}))
    print('version sizes', sizes)


# ---------- fat-nodes.svg -----------------------------------------------------------

def fat_nodes(fname):
    W, H = 404, 436
    fig = Figure(W, H, 'Fat nodes. Updates 1, 2 and 3 insert 35, 55 and 65, each into the newest version. The tree of version 0 gets three extra pointers: 30 points right to 35 from version 1, 50 points right to 55 from version 2, 70 points left to 65 from version 3. Each is one pair added to a field list. A table shows the left field of node 70 as two pairs, (0, empty) and (3, 65): read in version 2, the largest stamp at most 2 is 0, so the field is empty; read in version 3, it holds 65.')
    o = fig.o
    T = {'40': (40, 0, '20', '60'), '20': (20, 1, '10', '30'), '60': (60, 1, '50', '70'), '10': (10, 2, None, None), '30': (30, 2, None, None), '50': (50, 2, None, None), '70': (70, 2, None, None),
         '35': (35, 3, None, None), '55': (55, 3, None, None), '65': (65, 3, None, None)}
    def p(k): return 22 + 40 * KEYS.index(T[k][0]), 70 + 62 * T[k][1]
    for k, v in T.items():
        for c in v[2:]:
            if c: link(o, p(k), p(c), INK, width=1.3)
    for a, b, stamp in [('30', '35', 1), ('50', '55', 2), ('70', '65', 3)]:
        link(o, p(a), p(b), VCOL[stamp], width=1.8)
        (ax, ay), (bx, by) = p(a), p(b)
        fig.text((ax + bx) / 2 + (9 if bx > ax else -9), (ay + by) / 2 + 3, f'v{stamp}', anchor='start' if bx > ax else 'end', fill=VCOL[stamp], weight=600, size=13)
    for k, v in T.items():
        x, y = p(k)
        made = {'35': 1, '55': 2, '65': 3}.get(k, 0)
        o.append(f'<circle cx="{x}" cy="{y}" r="{RAD}" fill="{VFILL[made]}" stroke="{VCOL[made]}" stroke-width="1.5"/>')
        o.append(f'<text x="{x}" y="{y + 5}" text-anchor="middle" fill="{INK}" font-size="14">{v[0]}</text>')
    fig.title('Fat nodes: every field keeps its history')
    fig.text(12, 40, 'updates 1, 2, 3 each insert into the newest version', size=13, halo=False)
    bx, by = 22, 310
    fig.text(bx, by - 10, 'node 70, field left', fill=INK, weight=600, size=13, halo=False)
    for n, (s, val) in enumerate([('stamp', 'value'), ('0', '—'), ('3', '→ 65')]):
        y = by + 24 * n
        fill = VFILL[3] if s == '3' else PAPER
        o.append(f'<rect x="{bx}" y="{y}" width="150" height="24" fill="{fill}" stroke="{RULE}"/>')
        o.append(f'<line x1="{bx + 60}" y1="{y}" x2="{bx + 60}" y2="{y + 24}" stroke="{RULE}"/>')
        weight = ' font-weight="600"' if n == 0 else ''
        for cx, t in ((bx + 30, s), (bx + 105, val)):
            o.append(f'<text x="{cx}" y="{y + 16.5}" text-anchor="middle" fill="{INK if n else MUTED}" font-family="{MONO}" font-size="13"{weight}>{t}</text>')
    tx = 190
    for n, (t, col) in enumerate([('read in version 2:', INK), ('largest stamp ≤ 2 is 0', MUTED), ('→ empty, as it was then', MUTED), ('read in version 3:', INK), ('largest stamp ≤ 3 is 3 → 65', MUTED)]):
        fig.text(tx, by + 4 + 19 * n + (8 if n >= 3 else 0), t, fill=col, size=13, halo=False)
    fig.text(bx, H - 16, 'a write adds one pair: O(1) space; a read searches: O(log m)', fill=INK, size=13, halo=False)
    fig.save(fname)


sharing(out + '/sharing.svg')
fat_nodes(out + '/fat-nodes.svg')
