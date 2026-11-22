# Figures and numbers for the Ropes note.
#
#   python3 tools/figures/ropes.py ../find-peace-in-math/notes/ropes/assets [--measure]
#
# insert.svg   the plain version of insert.js: insert("own ", 10) into the rope of
#              "Find your calm. Follow the idea." as split + concat. Top: the old rope with
#              the path to position 10. Bottom: the new rope; its three new nodes and new
#              leaf are green, everything else is shared with the old rope. 340 units wide,
#              so that it shows at about its own size on a phone.
#
# With --measure it times inserting 4 bytes in the middle of a flat bytearray against a
# rope of 512-byte leaves (both in Python 3), and prints the table of the note.
import math, os, random, statistics, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'
CW, X0, DY, R = 8.5, 8, 34, 11  # also in insert.js


def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def draw(fig, shape, leaves, top, leaf_y, new=(), path=(), cut=None):
    """shape: nested pairs of leaf indexes; inner nodes are circles showing their weight"""
    o = fig.o
    starts, at = [], 0
    for t in leaves: starts.append(at); at += len(t)
    info = {}
    def walk(t, d, name):
        if isinstance(t, int):
            a = starts[t]
            info[name] = ('leaf', X0 + CW * (a + len(leaves[t]) / 2), leaf_y, len(leaves[t]), t)
            return len(leaves[t])
        l = walk(t[0], d + 1, name + 'L'); r = walk(t[1], d + 1, name + 'R')
        info[name] = ('node', (info[name + 'L'][1] + info[name + 'R'][1]) / 2, top + DY * d, l, None)
        return l + r
    walk(shape, 0, '')
    for name, (kind, x, y, w, _) in info.items():
        if kind != 'node': continue
        for side in 'LR':
            c = info[name + side]
            on = name + side in path
            o.append(f'<line x1="{x:.1f}" y1="{y + R}" x2="{c[1]:.1f}" y2="{c[2] - (0 if c[0] == "leaf" else R)}" stroke="{GOAL if on else MUTED}" stroke-width="{2 if on else 1.2}"/>')
    for name, (kind, x, y, w, t) in info.items():
        green = name in new
        if kind == 'node':
            o.append(f'<circle cx="{x:.1f}" cy="{y}" r="{R}" fill="{SOFT if green else PAPER}" stroke="{GOAL if green or name in path else INK}" stroke-width="{1.8 if green or name in path else 1.3}"/>')
            fig.text(x, y + 4, str(w), anchor='middle', fill=INK, halo=False, size=11.5, weight=600)
        else:
            a = starts[t]
            o.append(f'<rect x="{X0 + CW * a:.1f}" y="{y}" width="{CW * w:.1f}" height="22" rx="3" fill="{SOFT if green else PAPER}" stroke="{GOAL if green or name in path else INK}" stroke-width="{1.7 if green or name in path else 1.1}"/>')
            for j, ch in enumerate(leaves[t]):
                o.append(f'<text x="{X0 + CW * (a + j) + CW / 2:.1f}" y="{y + 15.5}" text-anchor="middle" font-family="{MONO}" font-size="12" fill="{INK}">{"·" if ch == " " else esc(ch)}</text>')
    if cut is not None:
        x = X0 + CW * cut
        o.append(f'<line x1="{x:.1f}" y1="{leaf_y - 6}" x2="{x:.1f}" y2="{leaf_y + 28}" stroke="{LINE}" stroke-width="2"/>')


def insert_svg(fname):
    old = ['Find ', 'your ', 'calm. ', 'Follow ', 'the ', 'idea.']
    new = ['Find ', 'your ', 'own ', 'calm. ', 'Follow ', 'the ', 'idea.']
    fig = Figure(340, 354, 'Insert “own ” at position 10 by split and concat: the new rope shares every old leaf and two old subtrees with the old rope')
    fig.text(8, 16, 'before: the walk to position 10, and the cut', halo=False, fill=INK, size=12)
    draw(fig, (((0, 1), 2), ((3, 4), 5)), old, 34, 126, path={'L', 'LR'}, cut=10)
    fig.text(8, 178, 'after: 3 new nodes and the new leaf (green)', halo=False, fill=INK, size=12)
    draw(fig, (((0, 1), 2), (3, ((4, 5), 6))), new, 196, 324, new={'', 'L', 'R', 'LR'})
    fig.save(fname)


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
    insert_svg(os.path.join(out, 'insert.svg'))
    if '--measure' in sys.argv: measure()
