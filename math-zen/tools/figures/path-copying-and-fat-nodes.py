# Figures for the Path Copying and Fat Nodes note.
#
#   python3 tools/figures/path-copying-and-fat-nodes.py ../find-peace-in-math/notes/path-copying-and-fat-nodes/assets
#
# versions.svg  the version graph of the four kinds of persistence: one version only
#               (ephemeral), a path (partial), a tree (full), a DAG (confluent).
# sharing.svg   path copying on a binary search tree: version 0 has 7 keys; update 1
#               inserts 35 into version 0, update 2 inserts 55 into version 1, update 3
#               inserts 65 into version 1 again. All 19 nodes of the 4 versions, each
#               coloured by the update that made it. assets/sharing.js is its movable
#               version and holds the same nodes and positions (NODES below).
# fat-nodes.svg the same three insertions done with fat nodes, as a partially persistent
#               tree: the tree of version 0 plus three pointers stamped 1, 2, 3, and the
#               field list of node 70 read in versions 2 and 3.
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


def link(o, a, b, col, r=12, width=1.4, head=True, dash=None):
    (ax, ay), (bx, by) = a, b
    d = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / d, (by - ay) / d
    x0, y0, x1, y1 = ax + ux * r, ay + uy * r, bx - ux * (r + (1 if head else 0)), by - uy * (r + (1 if head else 0))
    o.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{col}" stroke-width="{width}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
    if head: arrow_head(o, x1, y1, ux, uy, col)


# ---------- versions.svg -------------------------------------------------------------

def versions(fname):
    W, H = 640, 214
    fig = Figure(W, H, 'Four version graphs. Ephemeral: only the newest version exists. Partially persistent: versions form a path, all can be read, only the newest updated. Fully persistent: versions form a tree, every version can be read and updated. Confluently persistent: versions form a directed acyclic graph, because an update may combine two versions.')
    o = fig.o
    panels = [
        ('ephemeral', 'only the newest', [(0.5, 0.45, '3', 'u')], [], {'3'}),
        ('partially persistent', 'a path', [(0.5, 0.0, '0', ''), (0.5, 0.3, '1', ''), (0.5, 0.6, '2', ''), (0.5, 0.9, '3', 'u')], [('0', '1'), ('1', '2'), ('2', '3')], {'3'}),
        ('fully persistent', 'a tree', [(0.5, 0.0, '0', 'u'), (0.25, 0.32, '1', 'u'), (0.75, 0.32, '2', 'u'), (0.1, 0.68, '3', 'u'), (0.45, 0.68, '4', 'u'), (0.75, 0.68, '5', 'u')], [('0', '1'), ('0', '2'), ('1', '3'), ('1', '4'), ('2', '5')], None),
        ('confluently persistent', 'a DAG: updates may meld', [(0.5, 0.0, '0', 'u'), (0.25, 0.32, '1', 'u'), (0.75, 0.32, '2', 'u'), (0.5, 0.68, '3', 'u'), (0.85, 0.68, '4', 'u')], [('0', '1'), ('0', '2'), ('1', '3'), ('2', '3'), ('2', '4')], None),
    ]
    PW = W / 4
    for n, (name, shape, nodes, edges, only) in enumerate(panels):
        x0 = n * PW
        fig.text(x0 + PW / 2, 22, name, anchor='middle', fill=INK, weight=600, size=13, halo=False)
        fig.text(x0 + PW / 2, 180, shape, anchor='middle', halo=False)
        pos = {k: (x0 + 24 + fx * (PW - 48), 50 + fy * 105) for fx, fy, k, _ in nodes}
        for a, b in edges:
            link(o, pos[a], pos[b], MUTED, r=11, width=1.2)
        for fx, fy, k, mark in nodes:
            x, y = pos[k]
            writable = only is None or k in only
            o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="11" fill="{GOAL if writable else PAPER}" fill-opacity="{0.18 if writable else 1}" stroke="{GOAL if writable else INK}" stroke-width="1.4"/>')
            o.append(f'<text x="{x:.1f}" y="{y + 4:.1f}" text-anchor="middle" fill="{INK}" font-size="12">{k}</text>')
        if n == 0:
            fig.text(x0 + PW / 2, 118, 'older versions', anchor='middle', size=11, halo=False)
            fig.text(x0 + PW / 2, 132, 'are gone', anchor='middle', size=11, halo=False)
    o.append(f'<circle cx="{W / 2 - 150}" cy="203" r="6" fill="{GOAL}" fill-opacity="0.18" stroke="{GOAL}" stroke-width="1.4"/>')
    fig.text(W / 2 - 138, 207, 'can be read and updated', halo=False)
    o.append(f'<circle cx="{W / 2 + 40}" cy="203" r="6" fill="{PAPER}" stroke="{INK}" stroke-width="1.4"/>')
    fig.text(W / 2 + 52, 207, 'can only be read', halo=False)
    fig.save(fname)


# ---------- the trees of sharing.svg ---------------------------------------------------

KEYS = [10, 20, 30, 35, 40, 50, 55, 60, 65, 70]
S, R, G, X0, Y0, RAD = 54, 64, 34, 30, 140, 12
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
    return X0 + S * KEYS.index(key), Y0 + R * depth - G * j


def reach(root):
    seen, todo = set(), [root]
    while todo:
        k = todo.pop()
        if k and k not in seen: seen.add(k); todo += [NODES[k][3], NODES[k][4]]
    return seen


def sharing(fname):
    W, H = 548, 372
    sizes = [len(reach(ROOTS[v])) for v in range(4)]
    fig = Figure(W, H, f'Path copying on a binary search tree. Version 0 holds 10, 20, 30, 40, 50, 60, 70. Update 1 inserts 35 into version 0 and copies the path 40, 20, 30. Update 2 inserts 55 into version 1 and copies 40, 60, 50. Update 3 inserts 65 into version 1 and copies 40, 60, 70. Each copy points to the old subtrees it did not change. The four versions hold {", ".join(map(str, sizes))} keys in {len(NODES)} nodes.')
    o = fig.o
    for k, v in NODES.items():
        for c in v[3:5]:
            if c: link(o, pos(k), pos(c), VCOL[v[5]], r=RAD, width=1.3)
    for k, v in NODES.items():
        x, y = pos(k)
        o.append(f'<circle cx="{x}" cy="{y}" r="{RAD}" fill="{VFILL[v[5]]}" stroke="{VCOL[v[5]]}" stroke-width="1.5"/>')
        o.append(f'<text x="{x}" y="{y + 4}" text-anchor="middle" fill="{INK}" font-size="11">{v[0]}</text>')
    for vv, k in ROOTS.items():
        x, y = pos(k)
        fig.text(x - RAD - 24, y + 4, f'v{vv}', anchor='end', fill=VCOL[vv], weight=600)
        o.append(f'<line x1="{x - RAD - 20}" y1="{y}" x2="{x - RAD - 7}" y2="{y}" stroke="{VCOL[vv]}" stroke-width="1.2"/>')
        arrow_head(o, x - RAD - 1, y, 1, 0, VCOL[vv])
    fig.title('Four versions, one set of nodes')
    ky = H - 14
    for n, (vv, words) in enumerate([(0, 'version 0'), (1, 'made by update 1'), (2, 'by update 2'), (3, 'by update 3')]):
        x = 16 + [0, 96, 228, 330][n]
        o.append(f'<circle cx="{x + 6}" cy="{ky - 4}" r="6" fill="{VFILL[vv]}" stroke="{VCOL[vv]}" stroke-width="1.5"/>')
        fig.text(x + 16, ky, words, halo=False)
    fig.text(W - 12, 20, f'{len(NODES)} nodes stored; full copies: {sum(sizes)}', anchor='end', halo=False)
    fig.save(fname)
    print('sharing.js NODES:', json.dumps({k: [v[0], *pos(k), v[3], v[4], v[5]] for k, v in NODES.items()}))
    print('version sizes', sizes)


# ---------- fat-nodes.svg -----------------------------------------------------------

def fat_nodes(fname):
    W, H = 640, 290
    fig = Figure(W, H, 'Fat nodes. The tree of version 0 with three extra pointers: 30 points right to 35 from version 1, 50 points right to 55 from version 2, 70 points left to 65 from version 3. Each stamped pointer is one entry added to a field list. A box shows the left field of node 70 as a list of two entries, (0, empty) and (3, 65); reading it in version 2 takes the entry with the largest stamp at most 2, which is empty, and in version 3 it gives 65.')
    o = fig.o
    T = {'40': (40, 0, '20', '60'), '20': (20, 1, '10', '30'), '60': (60, 1, '50', '70'), '10': (10, 2, None, None), '30': (30, 2, None, None), '50': (50, 2, None, None), '70': (70, 2, None, None),
         '35': (35, 3, None, None), '55': (55, 3, None, None), '65': (65, 3, None, None)}
    def p(k): return 28 + 34 * KEYS.index(T[k][0]), 52 + 62 * T[k][1]
    for k, v in T.items():
        for c in v[2:]:
            if c: link(o, p(k), p(c), INK, r=RAD, width=1.3)
    extra = [('30', '35', 1), ('50', '55', 2), ('70', '65', 3)]
    for a, b, stamp in extra:
        link(o, p(a), p(b), VCOL[stamp], r=RAD, width=1.6)
        (ax, ay), (bx, by) = p(a), p(b)
        fig.text((ax + bx) / 2 + (8 if bx > ax else -8), (ay + by) / 2 + 2, str(stamp), anchor='start' if bx > ax else 'end', fill=VCOL[stamp], weight=600)
    for k, v in T.items():
        x, y = p(k)
        made = {'35': 1, '55': 2, '65': 3}.get(k, 0)
        o.append(f'<circle cx="{x}" cy="{y}" r="{RAD}" fill="{VFILL[made]}" stroke="{VCOL[made]}" stroke-width="1.5"/>')
        o.append(f'<text x="{x}" y="{y + 4}" text-anchor="middle" fill="{INK}" font-size="11">{v[0]}</text>')
    fig.title('Fat nodes: every field keeps its history')
    fig.text(12, 38, 'version 0, and three stamped pointers', halo=False)
    # the field list of node 70
    bx, by = 384, 70
    fig.text(bx, by - 10, 'node 70, field left', fill=INK, weight=600, halo=False)
    rows = [('stamp', 'value'), ('0', '—'), ('3', '→ 65')]
    for n, (s, val) in enumerate(rows):
        y = by + 22 * n
        fill = PAPER if n == 0 else (VFILL[3] if s == '3' else PAPER)
        o.append(f'<rect x="{bx}" y="{y}" width="150" height="22" fill="{fill}" stroke="{RULE}"/>')
        o.append(f'<line x1="{bx + 60}" y1="{y}" x2="{bx + 60}" y2="{y + 22}" stroke="{RULE}"/>')
        weight = ' font-weight="600"' if n == 0 else ''
        o.append(f'<text x="{bx + 30}" y="{y + 15}" text-anchor="middle" fill="{INK if n else MUTED}" font-family="{MONO}" font-size="12"{weight}>{s}</text>')
        o.append(f'<text x="{bx + 105}" y="{y + 15}" text-anchor="middle" fill="{INK if n else MUTED}" font-family="{MONO}" font-size="12"{weight}>{val}</text>')
    fig.text(bx, by + 92, 'read in version 2: largest stamp ≤ 2 is 0', halo=False)
    fig.text(bx, by + 108, '→ empty, as it was then', halo=False)
    fig.text(bx, by + 132, 'read in version 3: largest stamp ≤ 3 is 3', halo=False)
    fig.text(bx, by + 148, '→ 65', halo=False)
    fig.text(bx, by + 176, 'a change appends one entry: O(1)', fill=INK, halo=False)
    fig.text(bx, by + 192, 'a read searches the list: O(log m)', fill=INK, halo=False)
    fig.save(fname)


versions(out + '/versions.svg')
sharing(out + '/sharing.svg')
fat_nodes(out + '/fat-nodes.svg')
