# Figures and numbers for the Ropes note.
#
#   python3 tools/figures/ropes.py ../find-peace-in-math/notes/ropes/assets [--measure]
#
# index.svg      the plain version of index.js: the rope of "Find your calm. Follow the idea."
#                with the weight of every concatenation node, and the walk of index(20).
# insert.svg     insert("own ", 10) as split + concat: the new rope shares every leaf and
#                every untouched subtree with the old one; only the nodes on two short paths
#                are new.
# fibonacci.svg  the smallest balanced rope of depth 4: length F(6) = 8, built like the
#                Fibonacci numbers, each node labelled with its length.
#
# With --measure it times inserting 4 bytes in the middle of a flat bytearray against a
# rope of 512-byte leaves (both in Python 3), and prints the table of the note.
import math, os, random, statistics, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'
BLUSH = '#f1d9d0'
TEXT = 'Find your calm. Follow the idea.'
LEAVES = ['Find ', 'your ', 'calm. ', 'Follow ', 'the ', 'idea.']  # also in index.js
SHAPE = (((0, 1), 2), ((3, 4), 5))  # the tree over the leaves, also in index.js
CW, X0 = 14, 26


def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


# ---------- drawing a rope over its characters ----------

def draw(fig, shape, leaves, top, levels, hot=(), new=(), path=(), x0=X0, cw=CW, leaf_y=None, total=False):
    """leaves are drawn as one row of characters; inner nodes as circles with their weight"""
    o = fig.o
    starts, at = [], 0
    for s in leaves: starts.append(at); at += len(s)
    leaf_y = leaf_y or top + 44 * levels
    info = {}
    def walk(t, d, name):
        if isinstance(t, int):
            a = starts[t]; b = a + len(leaves[t])
            info[name] = ('leaf', x0 + cw * (a + b) / 2, leaf_y, b - a, t)
            return b - a
        l = walk(t[0], d + 1, name + 'L'); r = walk(t[1], d + 1, name + 'R')
        lx, rx = info[name + 'L'][1], info[name + 'R'][1]
        info[name] = ('node', (lx + rx) / 2, top + 44 * d, l + r if total else l, None)
        return l + r
    walk(shape, 0, '')
    for name, (kind, x, y, w, _) in info.items():
        if kind == 'node':
            for side in 'LR':
                c = info[name + side]
                on = name + side in path
                o.append(f'<line x1="{x:.1f}" y1="{y + 13}" x2="{c[1]:.1f}" y2="{c[2] - (0 if c[0] == "leaf" else 13)}" stroke="{GOAL if on else MUTED}" stroke-width="{2 if on else 1.2}"/>')
    for name, (kind, x, y, w, t) in info.items():
        if kind == 'node':
            fill = SOFT if name in new else PAPER
            stroke = GOAL if (name in path or name in new) else INK
            o.append(f'<circle cx="{x:.1f}" cy="{y}" r="13" fill="{fill}" stroke="{stroke}" stroke-width="{1.8 if stroke == GOAL else 1.3}"/>')
            fig.text(x, y + 4.5, str(w), anchor='middle', fill=INK, halo=False, size=12, weight=600)
        else:
            a = starts[t]
            on = name in path
            o.append(f'<rect x="{x0 + cw * a:.1f}" y="{y}" width="{cw * w}" height="24" rx="3" fill="{SOFT if name in new else PAPER}" stroke="{GOAL if on or name in new else INK}" stroke-width="{1.8 if on else 1.2}"/>')
            for j, ch in enumerate(leaves[t]):
                cx = x0 + cw * (a + j) + cw / 2
                if (a + j) in hot:
                    o.append(f'<rect x="{cx - cw / 2 + 1:.1f}" y="{y + 3}" width="{cw - 2}" height="18" rx="2" fill="{BLUSH}"/>')
                o.append(f'<text x="{cx:.1f}" y="{y + 16.5}" text-anchor="middle" font-family="{MONO}" font-size="13" fill="{LINE if (a + j) in hot else INK}">{"·" if ch == " " else esc(ch)}</text>')
    return info


def index_svg(fname, i=20):
    fig = Figure(500, 262, f'The rope of “{TEXT}” and the walk of index({i})')
    fig.title(f'index({i}): compare with the weight, go left or right')
    path, t, name, k = set(), SHAPE, '', i
    steps = []
    while not isinstance(t, int):
        w = sum(len(LEAVES[j]) for j in leaves_of(t[0]))
        if k < w: steps.append(f'{k} < {w}: left'); name += 'L'; t = t[0]
        else: steps.append(f'{k} ≥ {w}: right, {k} − {w} = {k - w}'); name += 'R'; k -= w; t = t[1]
        path.add(name)
    draw(fig, SHAPE, LEAVES, 50, 3, hot={i}, path=path)
    for j in range(0, len(TEXT) + 1, 4):
        fig.text(X0 + CW * j, 222, str(j), anchor='middle', size=10, halo=False)
    fig.text(12, 248, esc('root: ' + ';  '.join(steps) + f';  leaf “{LEAVES[t]}”[{k}] = “{LEAVES[t][k]}”'), halo=False, size=11, fill=INK)
    fig.save(fname)


def leaves_of(t): return [t] if isinstance(t, int) else leaves_of(t[0]) + leaves_of(t[1])


def insert_svg(fname):
    fig = Figure(500, 474, 'Insert “own ” at position 10 by split and concat: the new rope shares every leaf and untouched subtree with the old one')
    fig.title('insert(10, “own ”) = concat(concat(left, “own ”), right)')
    fig.text(12, 42, 'before: split at 10 cuts the path above “calm. ”', halo=False, size=11)
    draw(fig, SHAPE, LEAVES, 66, 3, path={'L', 'LR'}, cw=13, x0=42)
    new_leaves = ['Find ', 'your ', 'own ', 'calm. ', 'Follow ', 'the ', 'idea.']
    new_shape = (((0, 1), 2), (3, ((4, 5), 6)))
    fig.text(12, 236, 'after: 3 new nodes and the new leaf in green; “Find your ” and “Follow the idea.” are shared', halo=False, size=11)
    draw(fig, new_shape, new_leaves, 262, 4, new={'', 'L', 'R', 'LR'}, cw=13, x0=20)
    fig.save(fname)


def fib_svg(fname):
    fig = Figure(500, 280, 'The smallest balanced rope of depth 4: length F(6) = 8, each node labelled with its length')
    fig.title('Smallest balanced rope of depth d: length F(d + 2)')
    def fibtree(d):
        if d == 0: return 'a'
        if d == 1: return ('a', 'a')
        return (fibtree(d - 1), fibtree(d - 2))
    t = fibtree(4)
    leaves = list('abcdefgh')[:len(leaves_of_s(t))]
    shape = index_shape(t, [0])
    draw(fig, shape, leaves, 46, 4, cw=40, x0=90, total=True)
    fig.text(12, 270, 'Each node joins the smallest ropes of depths d − 1 and d − 2: length F(d + 1) + F(d) = F(d + 2).', halo=False, size=11)
    fig.save(fname)


def leaves_of_s(t): return [t] if isinstance(t, str) else leaves_of_s(t[0]) + leaves_of_s(t[1])
def index_shape(t, c):
    if isinstance(t, str): c[0] += 1; return c[0] - 1
    return (index_shape(t[0], c), index_shape(t[1], c))


# ---------- the measurement ----------

LEAF = 512


def build(data, lo, hi):
    """a perfectly halved rope over leaves of LEAF bytes: (left, right, weight, length) or bytes"""
    n = (hi - lo + LEAF - 1) // LEAF
    if n <= 1: return data[lo:hi]
    mid = lo + (n // 2) * LEAF
    l, r = build(data, lo, mid), build(data, mid, hi)
    return (l, r, mid - lo, hi - lo)


def length(t): return len(t) if isinstance(t, bytes) else t[3]
def concat(a, b): return (a, b, length(a), length(a) + length(b))


def split(t, i):
    if isinstance(t, bytes): return t[:i], t[i:]
    l, r, w, _ = t
    if i < w:
        a, b = split(l, i); return a, concat(b, r) if b else r
    a, b = split(r, i - w); return (concat(l, a) if a else l), b


def insert(t, i, s):
    a, b = split(t, i)
    return concat(concat(a, s), b) if a else concat(s, b)


def measure():
    rng = random.Random(1)
    print(f'| File size | Flat array: bytes moved | Flat array, measured | Rope: depth | Rope, measured |')
    for mb in (1, 10, 100, 1000):
        L = mb * 10 ** 6
        data = bytes(rng.getrandbits(8) for _ in range(1000)) * (L // 1000)
        flat = bytearray(data)
        times = []
        for _ in range(21):
            i = L // 2 + rng.randrange(-1000, 1000)
            t0 = time.perf_counter(); flat[i:i] = b'own '; times.append(time.perf_counter() - t0)
        flat_t = statistics.median(times)
        rope = build(data, 0, L)
        depth = math.ceil(math.log2(L / LEAF))
        times = []
        for _ in range(21):
            i = L // 2 + rng.randrange(-1000, 1000)
            t0 = time.perf_counter(); rope = insert(rope, i, b'own '); times.append(time.perf_counter() - t0)
        rope_t = statistics.median(times)
        del flat, data
        print(f'| {mb:,} MB | {L // 2:,} | {flat_t * 1e6:,.0f} µs | {depth} | {rope_t * 1e6:,.1f} µs |')


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    index_svg(os.path.join(out, 'index.svg'))
    insert_svg(os.path.join(out, 'insert.svg'))
    fib_svg(os.path.join(out, 'fibonacci.svg'))
    if '--measure' in sys.argv: measure()
