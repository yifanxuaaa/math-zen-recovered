# Figures and numbers for the B-Trees note.
#
#   python3 tools/figures/b-trees.py ../find-peace-in-math/notes/b-trees/assets
#
# height.svg   the B-tree of minimum degree t = 3 and height 2 with the fewest keys,
#              17 = 2t^h - 1: one key at the root, then 2, then 2t nodes of t - 1 keys.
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
CW, CH = 22, 24  # one key cell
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
        fig.text(x + cw / 2, y + 16.5, str(k), anchor='middle', fill=LINE if hotk else INK, halo=False, weight=600 if hotk else None)
    return x0, w


def child_x(x0, j, cw=CW):  # where the pointer to child j leaves a node
    return x0 + 3 + cw * j


def link(fig, x1, y1, x2, y2, col=MUTED, width=1.2):
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1}" x2="{x2:.1f}" y2="{y2}" stroke="{col}" stroke-width="{width}"/>')


# ---------- height.svg ----------

def height_svg(fname):
    fig = Figure(540, 262, 'The B-tree of minimum degree 3 and height 2 with the fewest keys: 17 keys in 9 nodes')
    fig.title('Fewest keys for t = 3, h = 2: n = 2t² − 1 = 17')
    ys = (52, 118, 184)
    leaves = [[1, 2], [4, 5], [7, 8], [10, 11], [13, 14], [16, 17]]
    lx = [36 + 68 * j for j in range(6)]
    mids = [[3, 6], [12, 15]]
    mx = [lx[1], lx[4]]
    rx = (mx[0] + mx[1]) / 2
    r0, _ = node(fig, rx, ys[0], [9], fill=SOFT, stroke=GOAL)
    for m in range(2):
        link(fig, child_x(r0, m), ys[0] + CH, mx[m], ys[1])
        m0, _ = node(fig, mx[m], ys[1], mids[m])
        for c in range(3):
            link(fig, child_x(m0, c), ys[1] + CH, lx[3 * m + c], ys[2])
    for j in range(6):
        node(fig, lx[j], ys[2], leaves[j])
    for d, (a, b) in enumerate((('depth 0', '1 node × 1 key'), ('depth 1', '2 nodes × (t − 1)'), ('depth 2', '2t nodes × (t − 1)'))):
        fig.text(418, ys[d] + 9, a, fill=INK, halo=False, size=11)
        fig.text(418, ys[d] + 23, b, halo=False, size=11)
    fig.text(12, 250, 'n = 1 + 2(t − 1)(1 + t) = 1 + 4 + 12 = 17. One key fewer and the height drops to 1.', halo=False, fill=INK)
    fig.save(fname)


# ---------- split.svg ----------

def split_svg(fname):
    fig = Figure(500, 214, 'Splitting a full child of minimum degree 3: its median 40 moves up into the parent')
    fig.title('Split a full child, t = 3')
    # before
    p0, _ = node(fig, 120, 50, [20, 60])
    link(fig, child_x(p0, 1), 50 + CH, 120, 120, GOAL, 1.6)
    c0, cw = node(fig, 120, 120, [30, 35, 40, 45, 50], fill=PAPER, stroke=GOAL, hot=(40,))
    for j in range(6):
        link(fig, child_x(c0, j), 120 + CH, child_x(c0, j), 120 + CH + 14, RULE)
    fig.text(120, 182, 'before: child y full, 2t − 1 = 5 keys', anchor='middle', halo=False)
    fig.o.append(f'<path d="M226 110 L264 110" stroke="{MUTED}" stroke-width="1.4" marker-end="url(#arr)"/>')
    fig.o.insert(2, f'<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="{MUTED}" stroke-width="1.6"/></marker></defs>')
    # after
    q0, _ = node(fig, 380, 50, [20, 40, 60], hot=(40,))
    y0, _ = node(fig, 330, 120, [30, 35], stroke=GOAL)
    z0, _ = node(fig, 430, 120, [45, 50], fill=SOFT, stroke=GOAL)
    link(fig, child_x(q0, 1), 50 + CH, 330, 120, GOAL, 1.6)
    link(fig, child_x(q0, 2), 50 + CH, 430, 120, GOAL, 1.6)
    for j in range(3):
        link(fig, child_x(y0, j), 120 + CH, child_x(y0, j), 120 + CH + 14, RULE)
        link(fig, child_x(z0, j), 120 + CH, child_x(z0, j), 120 + CH + 14, RULE)
    fig.text(330, 178, 'y keeps', anchor='middle', halo=False)
    fig.text(330, 192, 't − 1 = 2 keys', anchor='middle', halo=False)
    fig.text(430, 178, 'new node z', anchor='middle', halo=False)
    fig.text(430, 192, 't − 1 = 2 keys', anchor='middle', halo=False)
    fig.text(380, 34, 'parent had room for the median', anchor='middle', halo=False, size=11)
    fig.save(fname)


# ---------- bplus.svg ----------

def bplus_svg(fname):
    fig = Figure(500, 200, 'A B+ tree: separators in the inner node, every key and its record in a leaf, leaves linked left to right')
    fig.title('A B+ tree: all keys in the leaves')
    fig.o.insert(2, f'<defs><marker id="nx" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="{GOAL}" stroke-width="1.6"/></marker></defs>')
    r0, _ = node(fig, 250, 48, [30, 60])
    leaves = [[10, 20], [30, 40, 50], [60, 70, 80]]
    lx = [90, 250, 410]
    x0s = []
    for j, keys in enumerate(leaves):
        link(fig, child_x(r0, j), 48 + CH, lx[j], 112)
        x0, w = node(fig, lx[j], 112, keys)
        x0s.append((x0, w))
        for m in range(len(keys)):
            cx = x0 + 3 + CW * m + CW / 2
            fig.o.append(f'<rect x="{cx - 8:.1f}" y="{112 + CH + 8}" width="16" height="12" rx="2" fill="{SOFT}" stroke="{GOAL}" stroke-width="1"/>')
            link(fig, cx, 112 + CH, cx, 112 + CH + 8, RULE)
    for j in range(2):
        a = x0s[j][0] + x0s[j][1]
        b = x0s[j + 1][0]
        fig.o.append(f'<line x1="{a + 2:.1f}" y1="124" x2="{b - 3:.1f}" y2="124" stroke="{GOAL}" stroke-width="1.6" marker-end="url(#nx)"/>')
    fig.text(292, 64, 'separators: copies of keys', halo=False, size=11)
    fig.text(12, 186, 'Records under every leaf key. A range scan finds its first key, then follows the leaf links.', halo=False, size=11)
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
    fig = Figure(500, 236, f'The B-tree of minimum degree 2 after inserting {len(KEYS)} keys')
    fig.title(f't = 2 after {len(KEYS)} inserts')
    levels = []
    def collect(x, d):
        if len(levels) <= d: levels.append([])
        levels[d].append(x)
        for c in x.kids: collect(c, d + 1)
    collect(root, 0)
    ys = [50 + 66 * d for d in range(len(levels))]
    pos = {}
    leaves = levels[-1]
    widths = [len(l.keys) * CW + 6 for l in leaves]
    total = sum(widths) + 12 * (len(leaves) - 1)
    x = (500 - total) / 2
    for l, w in zip(leaves, widths):
        pos[id(l)] = x + w / 2; x += w + 12
    for d in range(len(levels) - 2, -1, -1):
        for n in levels[d]:
            pos[id(n)] = (pos[id(n.kids[0])] + pos[id(n.kids[-1])]) / 2
    for d, lvl in enumerate(levels):
        for n in lvl:
            x0, _ = node(fig, pos[id(n)], ys[d], n.keys)
            for j, c in enumerate(n.kids):
                link(fig, child_x(x0, j), ys[d] + CH, pos[id(c)], ys[d + 1])
    fig.text(12, 222, 'inserted in order: ' + ' '.join(map(str, KEYS)), halo=False, size=11)
    fig.save(fname)


# ---------- the table ----------

def table():
    print('| Keys n | t = 2 | t = 16 | t = 128 | t = 512 | binary search tree, balanced |')
    for n in (10 ** 6, 10 ** 9, 10 ** 12):
        row = []
        for t in (2, 16, 128, 512):
            h = 0
            while 2 * t ** (h + 1) - 1 <= n: h += 1   # the largest h with 2t^h - 1 <= n
            assert h == math.floor(math.log((n + 1) / 2, t) + 1e-12)
            row.append(h + 1)                          # nodes read on a root-to-leaf path
        row.append(math.ceil(math.log2(n + 1)))
        print(f'| $10^{{{round(math.log10(n))}}}$ | ' + ' | '.join(map(str, row)) + ' |')


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    height_svg(os.path.join(out, 'height.svg'))
    split_svg(os.path.join(out, 'split.svg'))
    bplus_svg(os.path.join(out, 'bplus.svg'))
    insert_svg(os.path.join(out, 'insert.svg'))
    table()
