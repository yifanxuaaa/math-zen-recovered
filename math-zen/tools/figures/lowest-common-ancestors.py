# Figures for the lowest common ancestors note.
#
#   python3 tools/figures/lowest-common-ancestors.py ../find-peace-in-math/notes/lowest-common-ancestors/assets
#
# lifting.svg: a binary lifting query on a tree: the deeper node climbs 2 + 1
#   levels to the depth of the other, then both jump 2 and 1 levels, and their
#   parent is the answer. Jumps of 4 would meet, so they are not taken.
# euler.svg: the Euler tour of a 7-node tree with the depth of each entry; the
#   shallowest entry between the first visits of c and e is their LCA, a.
# marking.svg: the plain version of marking.js, the end of the search for the
#   lowest common ancestors of X and Y in the criss-cross commit graph.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'


def node(o, x, y, name, fill=PAPER, stroke=INK, width=1.3, r=11, color=INK, size=11):
    o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')
    if name:
        o.append(f'<text x="{x:.1f}" y="{y + 4:.1f}" text-anchor="middle" fill="{color}" font-size="{size}" font-weight="600">{name}</text>')


def arc(o, x, y1, y2, side, col, label):
    """a curved jump from depth y1 up to y2, bulging to one side"""
    bulge = 26 * side
    o.append(f'<path d="M{x + 9 * side:.1f} {y1:.1f} C{x + bulge + 8 * side:.1f} {y1:.1f} {x + bulge + 8 * side:.1f} {y2:.1f} {x + 9 * side:.1f} {y2:.1f}" fill="none" stroke="{col}" stroke-width="1.8"/>')
    # arrow head at the end
    ex, ey = x + 9 * side, y2
    o.append(f'<path d="M{ex + 7 * side:.1f} {ey - 4:.1f} L{ex:.1f} {ey:.1f} L{ex + 7 * side:.1f} {ey + 4:.1f}" fill="none" stroke="{col}" stroke-width="1.6"/>')
    tx = x + bulge + (14 if side > 0 else -14)
    o.append(f'<text x="{tx:.1f}" y="{(y1 + y2) / 2 + 4:.1f}" text-anchor="middle" fill="{col}" font-weight="600">{label}</text>')


def lifting(fname):
    W, H = 340, 350
    fig = Figure(W, H, 'Binary lifting: a query on a tree')
    o = fig.o
    D = 28
    Y = lambda d: 44 + d * D
    # the spine: root at depth 0, a at depth 2; left branch to u (depth 9), right to v (depth 6)
    root, p1, a = (170, Y(0)), (170, Y(1)), (170, Y(2))
    left = [(116, Y(d)) for d in range(3, 10)]   # depths 3..9, u at the end
    right = [(224, Y(d)) for d in range(3, 7)]   # depths 3..6, v at the end
    side = [(282, Y(2)), (70, Y(8)), (304, Y(3))]  # other children, for a tree that is not a path
    edges = [(root, p1), (p1, a), (a, left[0]), (a, right[0]), (p1, side[0]), (left[4], side[1]), (side[0], side[2])]
    edges += list(zip(left, left[1:])) + list(zip(right, right[1:]))
    for (x1, y1), (x2, y2) in edges:
        o.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{RULE}" stroke-width="1.6"/>')
    for d in range(10):
        fig.text(16, Y(d) + 4, str(d), halo=False, size=10)
    fig.text(12, 34, 'depth', halo=False, size=10)
    for p in [root, p1] + side:
        node(o, *p, '', r=7, stroke=MUTED)
    for p in left[:-1] + right[:-1]:
        node(o, *p, '', r=7, stroke=MUTED)
    node(o, *a, 'a', fill=GOAL, color=PAPER)
    node(o, *left[-1], 'u')
    node(o, *right[-1], 'v')
    # equalize: u climbs 3 = 2 + 1 (depth 9 -> 7 -> 6)
    arc(o, left[0][0], Y(9), Y(7), 1, INK, '2')
    arc(o, left[0][0], Y(7), Y(6), 1, INK, '1')
    # both jump 2 (6 -> 4) and 1 (4 -> 3); 4 would reach depth 2, where they meet
    arc(o, left[0][0], Y(6), Y(4), -1, LINE, '2')
    arc(o, left[0][0], Y(4), Y(3), -1, LINE, '1')
    arc(o, right[0][0], Y(6), Y(4), 1, LINE, '2')
    arc(o, right[0][0], Y(4), Y(3), 1, LINE, '1')
    fig.title('Binary lifting: lca(u, v)')
    fig.text(12, 330, 'black: u climbs 3 = 2 + 1 to the depth of v', halo=False, size=10, fill=INK)
    fig.text(12, 343, 'rust: both jump 2, then 1 (4 would meet); then one parent up: a', halo=False, size=10, fill=LINE)
    fig.save(os.path.join(OUT, fname))


def euler(fname):
    W, H = 340, 250
    fig = Figure(W, H, 'The Euler tour of a tree and a range minimum')
    o = fig.o
    pos = {'r': (170, 46), 'a': (110, 82), 'b': (230, 82), 'c': (80, 118), 'd': (140, 118), 'e': (140, 154), 'f': (230, 118)}
    parent = {'a': 'r', 'b': 'r', 'c': 'a', 'd': 'a', 'e': 'd', 'f': 'b'}
    for ch, p in parent.items():
        o.append(f'<line x1="{pos[p][0]}" y1="{pos[p][1]}" x2="{pos[ch][0]}" y2="{pos[ch][1]}" stroke="{RULE}" stroke-width="1.6"/>')
    for n, (x, y) in pos.items():
        if n == 'a':
            node(o, x, y, n, fill=GOAL, color=PAPER)
        elif n in 'ce':
            node(o, x, y, n, stroke=LINE, width=2)
        else:
            node(o, x, y, n)
    tour = 'r a c a d e d a r b f b r'.split()
    depth = {'r': 0, 'a': 1, 'b': 1, 'c': 2, 'd': 2, 'e': 3, 'f': 2}
    x0, cw, ybase = 26, 22.6, 236
    lo, hi = tour.index('c'), tour.index('e')
    o.append(f'<rect x="{x0 + lo * cw - cw / 2:.1f}" y="176" width="{(hi - lo + 1) * cw:.1f}" height="66" fill="{LINE}" fill-opacity="0.10" stroke="none"/>')
    pts = []
    for i, n in enumerate(tour):
        x = x0 + i * cw
        y = 184 + depth[n] * 12
        pts.append((x, y))
    o.append('<path d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'" fill="none" stroke="{MUTED}" stroke-width="1.2"/>')
    for i, (n, (x, y)) in enumerate(zip(tour, pts)):
        is_min = i == tour.index('a', lo)
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3" fill="{GOAL if is_min else PAPER}" stroke="{INK}" stroke-width="1"/>')
        o.append(f'<text x="{x:.1f}" y="{ybase:.1f}" text-anchor="middle" fill="{GOAL if is_min else INK}" font-weight="{700 if is_min else 400}">{n}</text>')
    fig.title('Euler tour + range minimum')
    fig.text(326, 20, 'lca(c, e) = a', anchor='end', fill=GOAL, weight=600, halo=False)
    fig.text(12, 172, 'tour (dots: depth)', halo=False, size=10)
    fig.save(os.path.join(OUT, fname))


# The graph of marking.js.
NODES = {'R': (30, 100), 'a1': (92, 55), 'b1': (92, 145), 'A': (154, 55), 'B': (154, 145),
         'M1': (222, 55), 'M2': (222, 145), 'X': (296, 55), 'Y': (296, 145)}
PARENTS = {'R': [], 'a1': ['R'], 'b1': ['R'], 'A': ['a1'], 'B': ['b1'],
           'M1': ['A', 'B'], 'M2': ['B', 'A'], 'X': ['M1'], 'Y': ['M2']}


def ancestors(v):
    seen, queue = {v}, [v]
    while queue:
        n = queue.pop(0)
        for p in PARENTS[n]:
            if p not in seen:
                seen.add(p)
                queue.append(p)
    return seen


def lowest(x, y):
    common = ancestors(x) & ancestors(y)
    struck = {p for c in common for p in PARENTS[c]}
    return common, struck, common - struck


def marking(fname):
    x, y = 'X', 'Y'
    ax, ay = ancestors(x), ancestors(y)
    common, struck, low = lowest(x, y)
    W, H = 340, 200
    fig = Figure(W, H, 'The lowest common ancestors of X and Y in a criss-cross merge')
    o = fig.o
    for child, ps in PARENTS.items():
        for p in ps:
            (x1, y1), (x2, y2) = NODES[p], NODES[child]
            o.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{RULE}" stroke-width="1"/>')
            if child in ax:
                o.append(f'<line x1="{x1}" y1="{y1 - 2}" x2="{x2}" y2="{y2 - 2}" stroke="{GOAL}" stroke-width="1.3"/>')
            if child in ay:
                o.append(f'<line x1="{x1}" y1="{y1 + 2}" x2="{x2}" y2="{y2 + 2}" stroke="{LINE}" stroke-width="1.3"/>')
    for n, (cx, cy) in NODES.items():
        if n in low:
            fill, stroke, width, color = GOAL, INK, 2.6, PAPER
        elif n in struck:
            fill, stroke, width, color = RULE, GOAL if n in ax else RULE, 2.6 if n in ax else 1, MUTED
        else:
            fill = '#ecc9bd' if n in ay else PAPER
            stroke, width = (GOAL, 2.6) if n in ax else (RULE, 1)
            color = INK
        node(o, cx, cy, n, fill=fill, stroke=stroke, width=width, r=14, color=color, size=11 if len(n) > 1 else 12)
        if n in (x, y):
            fig.text(cx, cy + (-20 if cy < 100 else 30), 'x' if n == x else 'y', anchor='middle', halo=False, size=11)
    fig.title('Lowest common ancestors, two walks')
    fig.text(12, 194, f'common: {", ".join(sorted(common))}; parents struck: {", ".join(sorted(struck))}; lowest: {" and ".join(sorted(low))}', halo=False, size=10)
    fig.save(os.path.join(OUT, fname))
    return sorted(common), sorted(struck), sorted(low)


if __name__ == '__main__':
    lifting('lifting.svg')
    euler('euler.svg')
    print(marking('marking.svg'), lowest('A', 'B'))
