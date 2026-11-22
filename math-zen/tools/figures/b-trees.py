# Figures and numbers for the B-Trees note.
#
#   python3 tools/figures/b-trees.py ../find-peace-in-math/notes/b-trees/assets
#
# split.svg    splitting a full child (2t - 1 = 5 keys): the median moves up into the
#              parent, the rest becomes two nodes of t - 1 = 2 keys.
# bplus.svg    a B+ tree: separators in the inner node, every key in a leaf, leaves
#              linked from left to right.
# insert.svg   the plain version of insert.js: the B-tree of minimum degree 2 after
#              inserting the 18 keys of KEYS with splits on the way down.
#
# It also prints the table of worst-case heights used in the note.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

SOFT = '#e6efe3'
BLUSH = '#f1d9d0'
CW, CH = 20, 24  # one key cell
# The pictures are 340 to 360 units wide, so they show at about their own size on a phone.
KEYS = [50, 20, 80, 10, 30, 60, 90, 40, 70, 25, 35, 15, 85, 95, 5, 65, 75, 45]  # also in insert.js


def node(fig, cx, y, keys, fill=PAPER, stroke=INK, hot=(), cw=CW):
    w = len(keys) * cw + 6
    x0 = cx - w / 2
    fig.o.append(f'<rect x="{x0:.1f}" y="{y}" width="{w}" height="{CH}" rx="4" fill="{fill}" stroke="{stroke}" stroke-width="1.3"/>')
    for j, k in enumerate(keys):
        x = x0 + 3 + cw * j
        if j: fig.o.append(f'<line x1="{x:.1f}" y1="{y + 4}" x2="{x:.1f}" y2="{y + CH - 4}" stroke="{RULE}" stroke-width="1"/>')
        hotk = k in hot
        if hotk: fig.o.append(f'<rect x="{x + 1:.1f}" y="{y + 3}" width="{cw - 2}" height="{CH - 6}" rx="3" fill="{BLUSH}"/>')
        fig.text(x + cw / 2, y + 17, str(k), anchor='middle', fill=LINE if hotk else INK, halo=False, weight=600 if hotk else None, size=13)
    return x0, w


def child_x(x0, j, cw=CW):  # where the pointer to child j leaves a node
    return x0 + 3 + cw * j


def link(fig, x1, y1, x2, y2, col=MUTED, width=1.2):
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1}" x2="{x2:.1f}" y2="{y2}" stroke="{col}" stroke-width="{width}"/>')


# ---------- split.svg ----------

def split_svg(fname):
    fig = Figure(340, 250, 'Splitting a full child of minimum degree 3: its middle key 40 moves up into the parent')
    # before, on top
    fig.text(12, 22, 'before: the child y is full (2t − 1 = 5 keys)', halo=False, fill=INK)
    p0, _ = node(fig, 170, 34, [20, 60])
    link(fig, child_x(p0, 1), 34 + CH, 170, 80, GOAL, 1.6)
    c0, _ = node(fig, 170, 80, [30, 35, 40, 45, 50], stroke=GOAL, hot=(40,))
    for j in range(6):
        link(fig, child_x(c0, j), 80 + CH, child_x(c0, j), 80 + CH + 12, RULE)
    # after, below
    fig.text(12, 146, 'after: 40 moved up; y and the new node z keep 2 each', halo=False, fill=INK)
    q0, _ = node(fig, 170, 158, [20, 40, 60], hot=(40,))
    y0, _ = node(fig, 110, 210, [30, 35], stroke=GOAL)
    z0, _ = node(fig, 230, 210, [45, 50], fill=SOFT, stroke=GOAL)
    link(fig, child_x(q0, 1), 158 + CH, 110, 210, GOAL, 1.6)
    link(fig, child_x(q0, 2), 158 + CH, 230, 210, GOAL, 1.6)
    for j in range(3):
        link(fig, child_x(y0, j), 210 + CH, child_x(y0, j), 210 + CH + 10, RULE)
        link(fig, child_x(z0, j), 210 + CH, child_x(z0, j), 210 + CH + 10, RULE)
    fig.text(110 - 34, 226, 'y', anchor='end', halo=False)
    fig.text(230 + 34, 226, 'z', halo=False)
    fig.save(fname)


# ---------- bplus.svg ----------

def bplus_svg(fname):
    fig = Figure(340, 196, 'A B+ tree: separators in the inner node, every key and its record in a leaf, leaves linked left to right')
    fig.o.insert(2, f'<defs><marker id="nx" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="{GOAL}" stroke-width="1.6"/></marker></defs>')
    r0, _ = node(fig, 170, 30, [30, 60])
    fig.text(170 + 30, 46, 'separators', halo=False, size=12)
    leaves = [[10, 20], [30, 40, 50], [60, 70, 80]]
    lx = [42, 166, 290]
    x0s = []
    for j, keys in enumerate(leaves):
        link(fig, child_x(r0, j), 30 + CH, lx[j], 96)
        x0, w = node(fig, lx[j], 96, keys)
        x0s.append((x0, w))
        for m in range(len(keys)):
            cx = x0 + 3 + CW * m + CW / 2
            fig.o.append(f'<rect x="{cx - 7:.1f}" y="{96 + CH + 8}" width="14" height="12" rx="2" fill="{SOFT}" stroke="{GOAL}" stroke-width="1"/>')
            link(fig, cx, 96 + CH, cx, 96 + CH + 8, RULE)
    for j in range(2):
        a = x0s[j][0] + x0s[j][1]
        b = x0s[j + 1][0]
        fig.o.append(f'<line x1="{a + 2:.1f}" y1="108" x2="{b - 3:.1f}" y2="108" stroke="{GOAL}" stroke-width="1.6" marker-end="url(#nx)"/>')
    fig.text(12, 166, 'Each leaf key has its record (green box).', halo=False, size=12)
    fig.text(12, 184, 'A range scan follows the leaf links.', halo=False, size=12)
    fig.save(fname)


# ---------- insert.svg: the final tree of insert.js ----------

T = 2
class Node:
    def __init__(self, leaf=True): self.keys = []; self.kids = []; self.leaf = leaf


def split(x, i):
    y = x.kids[i]; z = Node(y.leaf)
    mid = y.keys[T - 1]; z.keys = y.keys[T:]; y.keys = y.keys[:T - 1]
    if not y.leaf: z.kids = y.kids[T:]; y.kids = y.kids[:T]
    x.kids.insert(i + 1, z); x.keys.insert(i, mid)


def insert(root, key):
    if len(root.keys) == 2 * T - 1:
        s = Node(False); s.kids = [root]; split(s, 0); root = s
    x = root
    while not x.leaf:
        i = sum(1 for k in x.keys if key > k)
        if len(x.kids[i].keys) == 2 * T - 1:
            split(x, i)
            if key > x.keys[i]: i += 1
        x = x.kids[i]
    x.keys.append(key); x.keys.sort()
    return root


def check(x, lo=-math.inf, hi=math.inf, depth=0, is_root=True, depths=None):
    """the B-tree invariants, for the test below"""
    assert x.keys == sorted(x.keys) and all(lo < k < hi for k in x.keys)
    assert len(x.keys) <= 2 * T - 1 and (is_root or len(x.keys) >= T - 1)
    if x.leaf: depths.add(depth); return
    assert len(x.kids) == len(x.keys) + 1
    bounds = [lo] + x.keys + [hi]
    for j, c in enumerate(x.kids): check(c, bounds[j], bounds[j + 1], depth + 1, False, depths)


def insert_svg(fname):
    root = Node()
    for k in KEYS:
        root = insert(root, k)
        d = set(); check(root, depths=d); assert len(d) == 1
    fig = Figure(360, 196, f'The B-tree of minimum degree 2 after inserting {len(KEYS)} keys')
    levels = []
    def collect(x, d):
        if len(levels) <= d: levels.append([])
        levels[d].append(x)
        for c in x.kids: collect(c, d + 1)
    collect(root, 0)
    ys = [18 + 58 * d for d in range(len(levels))]
    pos = {}
    leaves = levels[-1]
    widths = [len(l.keys) * CW + 6 for l in leaves]
    total = sum(widths) + 8 * (len(leaves) - 1)
    x = (360 - total) / 2
    for l, w in zip(leaves, widths):
        pos[id(l)] = x + w / 2; x += w + 8
    for d in range(len(levels) - 2, -1, -1):
        for n in levels[d]:
            pos[id(n)] = (pos[id(n.kids[0])] + pos[id(n.kids[-1])]) / 2
    for d, lvl in enumerate(levels):
        for n in lvl:
            x0, _ = node(fig, pos[id(n)], ys[d], n.keys)
            for j, c in enumerate(n.kids):
                link(fig, child_x(x0, j), ys[d] + CH, pos[id(c)], ys[d + 1])
    fig.text(12, 182, f'after all {len(KEYS)} keys: height 2, every leaf at depth 2', halo=False, size=12)
    fig.save(fname)


# ---------- the table ----------

def table():
    print('| Keys n | t = 2 | t = 16 | t = 128 | t = 256 | balanced binary tree |')
    for n in (10 ** 6, 10 ** 9):
        row = []
        for t in (2, 16, 128, 256):
            h = 0
            while 2 * t ** (h + 1) - 1 <= n: h += 1   # the largest h with 2t^h - 1 <= n
            assert h == math.floor(math.log((n + 1) / 2, t) + 1e-12)
            row.append(h + 1)                          # nodes read on a root-to-leaf path
        row.append(math.ceil(math.log2(n + 1)))
        print(f'| $10^{{{round(math.log10(n))}}}$ | ' + ' | '.join(map(str, row)) + ' |')


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    split_svg(os.path.join(out, 'split.svg'))
    bplus_svg(os.path.join(out, 'bplus.svg'))
    insert_svg(os.path.join(out, 'insert.svg'))
    table()
