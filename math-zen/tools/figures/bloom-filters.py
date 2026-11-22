# Figures and the simulation table for the Bloom filters note.
#
#   python3 tools/figures/bloom-filters.py ../find-peace-in-math/notes/bloom-filters/assets
#   python3 tools/figures/bloom-filters.py --table   # print the formula-vs-simulation table
#
# rate.svg: the false-positive rate (1 - e^(-k/b))^k against bits per key b, for
#   k = 1, 2, 4, 8, and the rate with the best k for each b.
# k.svg: the rate against k for b = 10 bits per key, with its minimum at k = 10 ln 2.
# filter.svg: the plain version of filter.js, the 32-bit filter after six names,
#   with the false positive "olive" looked up (k = 3). Same hash as filter.js.
import hashlib, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, Plot, INK, MUTED, RULE, GOAL, LINE, PAPER

M32 = 0xffffffff


def rate(k, b):
    return (1 - math.exp(-k / b)) ** k


def best(b):
    return 0.5 ** (b * math.log(2))


def logticks(fig, pl, lo, hi):
    for e in range(lo, hi + 1):
        y = pl.Y(e)
        fig.o.append(f'<line x1="{pl.x0 - 4}" y1="{y:.1f}" x2="{pl.x0}" y2="{y:.1f}" stroke="{MUTED}" stroke-width="1"/>')
        fig.o.append(f'<line x1="{pl.x0}" y1="{y:.1f}" x2="{pl.x1}" y2="{y:.1f}" stroke="{RULE}" stroke-width="0.6"/>')
        lab = '1' if e == 0 else f'10<tspan dy="-5" font-size="9">{e}</tspan>'
        fig.o.append(f'<text x="{pl.x0 - 7}" y="{y + 4:.1f}" text-anchor="end" fill="{MUTED}">{lab}</text>')


def rate_figure(fname):
    W, H = 340, 240
    fig = Figure(W, H, 'False-positive rate against bits per key')
    pl = Plot(fig, (46, 34, 326, 206), (0, 20), (-6, 0))
    logticks(fig, pl, -6, 0)
    cols = {1: MUTED, 2: '#7a8f6e', 4: GOAL, 8: INK}
    for k, col in cols.items():
        pts = [(b, math.log10(rate(k, b))) for b in [0.2 + 0.1 * i for i in range(199)]]
        pts = [(b, y) for b, y in pts if y >= -6]
        pl.curve(pts, col, width=1.6)
        bx = 20 if pts[-1][0] >= 19.9 else pts[-1][0]
        pl.label(bx, pts[-1][1], f'k = {k}', dx=-2, dy=-6, anchor='end', fill=col)
    env = [(b, math.log10(best(b))) for b in [0.2 + 0.1 * i for i in range(199)] if math.log10(best(b)) >= -6]
    pl.curve(env, LINE, width=2, dash='6 4')
    pl.label(7, math.log10(best(7)), 'best k = b ln 2: rate 0.6185ᵇ', dx=-4, dy=26, fill=LINE)
    fig.o.append(f'<line x1="{pl.X(0)}" y1="{pl.Y(-6)}" x2="{pl.X(20)}" y2="{pl.Y(-6)}" stroke="{MUTED}" stroke-width="1"/>')
    for t in range(0, 21, 4):
        fig.o.append(f'<line x1="{pl.X(t):.1f}" y1="{pl.Y(-6):.1f}" x2="{pl.X(t):.1f}" y2="{pl.Y(-6) + 4:.1f}" stroke="{MUTED}" stroke-width="1"/>')
        fig.text(pl.X(t), pl.Y(-6) + 16, str(t), anchor='middle', halo=False)
    fig.title('False positives against bits per key')
    fig.text(326, 234, 'bits per key b = m/n', anchor='end', halo=False)
    fig.save(os.path.join(OUT, fname))


def k_figure(fname):
    W, H = 340, 230
    b = 10
    fig = Figure(W, H, 'False-positive rate against k for 10 bits per key')
    pl = Plot(fig, (46, 34, 326, 196), (0, 16), (-3, -1))
    logticks(fig, pl, -3, -1)
    pts = [(k, math.log10(rate(k, b))) for k in [0.6 + 0.05 * i for i in range(309)]]
    pts = [(k, y) for k, y in pts if -3 <= y <= -1]
    pl.curve(pts, GOAL, width=2)
    for k in range(1, 17):
        y = math.log10(rate(k, b))
        if -3 <= y <= -1:
            pl.dot(k, y, col=PAPER if k != 7 else GOAL, r=3.2)
    ks = b * math.log(2)
    pl.vline(ks, -3, math.log10(rate(ks, b)), col=LINE, dash='4 3', width=1.3)
    pl.label(ks, -2.92, f'k* = 10 ln 2 = {ks:.2f}', dx=5, fill=LINE)
    pl.label(7, math.log10(rate(7, b)), f'k = 7: {100 * rate(7, b):.3f} %', dx=8, dy=22, fill=INK)
    fig.o.append(f'<line x1="{pl.X(0)}" y1="{pl.Y(-3)}" x2="{pl.X(16)}" y2="{pl.Y(-3)}" stroke="{MUTED}" stroke-width="1"/>')
    for t in range(0, 17, 2):
        fig.o.append(f'<line x1="{pl.X(t):.1f}" y1="{pl.Y(-3):.1f}" x2="{pl.X(t):.1f}" y2="{pl.Y(-3) + 4:.1f}" stroke="{MUTED}" stroke-width="1"/>')
        fig.text(pl.X(t), pl.Y(-3) + 16, str(t), anchor='middle', halo=False)
    fig.title('False positives against k, 10 bits per key')
    fig.text(326, 224, 'hash functions k', anchor='end', halo=False)
    fig.save(os.path.join(OUT, fname))


# The toy filter of filter.js.
def mix(x):
    x &= M32
    x ^= x >> 16
    x = (x * 0x7feb352d) & M32
    x ^= x >> 15
    x = (x * 0x846ca68b) & M32
    x ^= x >> 16
    return x


def fnv(word):
    h = 0x811c9dc5
    for c in word.encode():
        h = ((h ^ c) * 0x01000193) & M32
    return h


def positions(word, k, m=32):
    return [mix(fnv(word) + i * 0x9e3779b9) % m for i in range(k)]


def filter_figure(fname):
    INSERT = ['apple', 'pear', 'plum', 'fig', 'kiwi', 'lime']
    k, m = 3, 32
    bits = [False] * m
    for w in INSERT:
        for b in positions(w, k):
            bits[b] = True
    q = 'olive'
    pos = positions(q, k)
    W, H = 340, 222
    fig = Figure(W, H, 'A Bloom filter of 32 bits after six names, and a false positive')
    o = fig.o
    COLS, CW, CH, X0, ROWS = 16, 19, 22, 18, (104, 164)
    cx = lambda b: X0 + (b % COLS) * CW
    cy = lambda b: ROWS[b // COLS]
    wx, wy = 170, 62
    for b in sorted(set(pos)):
        x, y = cx(b) + CW / 2, cy(b)
        o.append(f'<path d="M{wx} {wy + 9} C{wx} {wy + 40} {x} {y - 30} {x} {y - 1}" fill="none" stroke="{INK}" stroke-width="1.3"/>')
    for b in range(m):
        x, y = cx(b), cy(b)
        o.append(f'<rect x="{x}" y="{y}" width="{CW}" height="{CH}" fill="{GOAL if bits[b] else PAPER}" fill-opacity="{0.55 if bits[b] else 1}" stroke="{RULE}" stroke-width="0.8"/>')
        o.append(f'<text x="{x + CW / 2}" y="{y + 15}" text-anchor="middle" font-size="11" fill="{PAPER if bits[b] else MUTED}">{1 if bits[b] else 0}</text>')
    for b in pos:
        o.append(f'<rect x="{cx(b) - 1}" y="{cy(b) - 1}" width="{CW + 2}" height="{CH + 2}" fill="none" stroke="{INK}" stroke-width="1.8"/>')
    for b in range(0, m, 4):
        o.append(f'<text x="{cx(b) + CW / 2}" y="{cy(b) + CH + 11}" text-anchor="middle" font-size="10">{b}</text>')
    set_by = {}
    for w in INSERT:
        for b in positions(w, k):
            set_by.setdefault(b, w)
    for b in set(pos):
        o.append(f'<text x="{cx(b) + CW / 2}" y="{cy(b) + CH + 23}" text-anchor="middle" font-size="10" font-weight="600" fill="{INK}">{set_by[b]}</text>')
    o.append(f'<rect x="{wx - 44}" y="{wy - 15}" width="88" height="24" rx="12" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
    fig.text(wx, wy + 2, q, anchor='middle', fill=INK, weight=600, halo=False)
    fig.text(wx, wy - 22, 'look up', anchor='middle', halo=False)
    fig.title('A Bloom filter, m = 32 bits')
    set_ = sum(bits)
    fig.text(12, 216, f'k = 3; apple, pear, plum, fig, kiwi, lime inserted; {set_} bits set; “{q}”: bits {", ".join(map(str, pos))} all 1', halo=False, size=10)
    fig.save(os.path.join(OUT, fname))
    return pos, set_


# ---------------------------------------------------------------------------
# The table: real filters built with SHA-512, against the formula.

def indices(prefix, count, k, m):
    """k indices in [0, m) for each of `count` keys, from 32-bit words of SHA-512."""
    import numpy as np
    out = np.empty((count, k), dtype=np.int64)
    for i in range(count):
        d = hashlib.sha512(f'{prefix}-{i}'.encode()).digest()
        out[i] = np.frombuffer(d, dtype='<u4')[:k]
    return out % m


def exact(m, n, k):
    """E[(X/m)^k], X = bits set after k*n uniform hash values: the exact rate
    under uniform hashing. The law of X is the occupancy law, by a recursion
    over the k*n values (each one hits a set bit with probability j/m)."""
    dist = [1.0] + [0.0] * m
    for _ in range(k * n):
        new = [0.0] * (m + 1)
        for j, pj in enumerate(dist):
            if pj:
                new[j] += pj * j / m
                if j < m:
                    new[j + 1] += pj * (m - j) / m
        dist = new
    return sum(pj * (j / m) ** k for j, pj in enumerate(dist))


def table():
    import numpy as np
    n, queries = 100_000, 1_000_000
    print('| Bits per key b | k | Formula (1 − e^(−k/b))^k | (bits set / m)^k | Simulated | False positives |')
    print('| ---: | ---: | ---: | ---: | ---: | ---: |')
    for b in (4, 6, 8, 10, 12, 16):
        k = max(1, round(b * math.log(2)))
        m = b * n
        bits = np.zeros(m, dtype=bool)
        bits[indices('key', n, k, m).ravel()] = True
        q = indices('absent', queries, k, m)
        fp = int(np.all(bits[q], axis=1).sum())
        filled = (bits.sum() / m) ** k
        print(f'| {b} | {k} | {100 * rate(k, b):.4f} % | {100 * filled:.4f} % | {100 * fp / queries:.4f} % | {fp:,} of {queries:,} |')
    print()
    print('| m | n | k | Formula (1 − e^(−kn/m))^k | Lower bound (1 − (1 − 1/m)^(kn))^k | Exact E[(X/m)^k] |')
    print('| ---: | ---: | ---: | ---: | ---: | ---: |')
    for m, n, k in ((32, 6, 3), (32, 6, 6), (64, 8, 5), (256, 32, 6), (1024, 128, 6)):
        f = (1 - math.exp(-k * n / m)) ** k
        lo = (1 - (1 - 1 / m) ** (k * n)) ** k
        print(f'| {m} | {n} | {k} | {100 * f:.3f} % | {100 * lo:.3f} % | {100 * exact(m, n, k):.3f} % |')


if __name__ == '__main__':
    if '--table' in sys.argv:
        table()
        sys.exit()
    OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
    rate_figure('rate.svg')
    k_figure('k.svg')
    print(filter_figure('filter.svg'))
