# Figures and tables for the hash tables and universal hashing note.
#
#   python3 tools/figures/hash-tables-and-universal-hashing.py ../find-peace-in-math/notes/hash-tables-and-universal-hashing/assets
#
# chaining.svg  the plain version of chaining.js: sixteen keys, all multiples of 8, inserted
#               one by one into a table with chaining that doubles when n = m, hashed by
#               ((a x + b) mod 131) mod m with a new (a, b) at every resize. Same keys and
#               draws as chaining.js.
# resize.svg    total work of n inserts when the table doubles, against growing by 4 slots.
# probes.svg    keys or slots examined per lookup against the load factor: the proved bound
#               for chaining and Knuth's formulas for linear probing.
# Printed: the exact universality check for p = 13, m = 4, and the measured table of the note
# (chaining and linear probing with the family for p = 2^31 - 1, m = 2^14).
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, Plot, INK, MUTED, RULE, GOAL, LINE, PAPER

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
SOFT = '#e6efe3'   # the goal green, light: the key just inserted
BLUSH = '#f1d9d0'  # the rule rust, light: a key moved by a resize

# ---------- the movable picture's run (the same numbers as chaining.js) ----------
P = 131
KEYS = [8 * k for k in (5, 12, 3, 9, 14, 1, 7, 16, 10, 2, 13, 6, 11, 4, 15, 8)]
DRAWS = [(37, 121), (31, 15), (84, 123), (28, 14), (64, 48)]   # (a, b) for m = 1, 2, 4, 8, 16


def run_chaining(keys, draws, universal=True):
    """Insert the keys with the doubling rule; return the final table, (a, b), m and the work."""
    m, n, work = 1, 0, 0
    d = iter(draws)
    a, b = next(d)
    h = (lambda x: ((a * x + b) % P) % m) if universal else (lambda x: x % m)
    table = [[]]
    for x in keys:
        if n == m:
            old = [y for chain in table for y in chain]
            m *= 2
            a, b = next(d)
            table = [[] for _ in range(m)]
            for y in old:
                table[((a * y + b) % P) % m if universal else y % m].append(y)
            work += m + n          # allocate 2m slots (the new m), move n keys
        table[((a * x + b) % P) % m if universal else x % m].append(x)
        n += 1
        work += 1
    return table, (a, b), m, work


def chaining(fname):
    table, (a, b), m, work = run_chaining(KEYS, DRAWS)
    W, H = 340, 236
    fig = Figure(W, H, 'Sixteen keys in a hash table with chaining')
    o = fig.o
    fig.title(f'Chaining, m = {m} buckets')
    fig.text(12, 40, f'h(x) = (({a}x + {b}) mod {P}) mod {m}', fill=INK, halo=False)
    last = KEYS[-1]
    r = (a * last + b) % P
    fig.text(12, 58, f'h({last}) = {r} mod {m} = {r % m}', halo=False)
    cw, x0, top = 20, 10, 72
    for i in range(m):
        o.append(f'<rect x="{x0 + i * cw}" y="{top}" width="{cw}" height="16" fill="{PAPER}" stroke="{RULE}"/>')
        fig.text(x0 + i * cw + cw / 2, top + 12, str(i), anchor='middle', halo=False, size=9)
    for i, chain in enumerate(table):
        for j, x in enumerate(chain):
            y = top + 22 + j * 19
            new = x == last
            o.append(f'<line x1="{x0 + i * cw + cw / 2}" y1="{y - 6}" x2="{x0 + i * cw + cw / 2}" y2="{y}" stroke="{MUTED}"/>')
            o.append(f'<rect x="{x0 + i * cw + 1}" y="{y}" width="{cw - 2}" height="15" rx="3" fill="{SOFT if new else PAPER}" stroke="{GOAL if new else INK}" stroke-width="{1.4 if new else 1}"/>')
            fig.text(x0 + i * cw + cw / 2, y + 11, str(x), anchor='middle', fill=INK, halo=False, size=9.5, weight=700 if new else None)
    n = len(KEYS)
    longest = max(len(c) for c in table)
    stats = [('n / m', f'{n} / {m}'), ('α', f'{n / m:.2f}'), ('longest chain', str(longest)), ('work per insert', f'{work / n:.2f}')]
    sy = 176
    for j, (name, value) in enumerate(stats):
        x = 10 + j * 81
        o.append(f'<rect x="{x}" y="{sy}" width="76" height="48" rx="6" fill="#f7f6ee"/>')
        fig.text(x + 8, sy + 16, name, halo=False, size=10.5)
        o.append(f'<text x="{x + 8}" y="{sy + 38}" fill="{INK}" font-family="Fraunces, Georgia, serif" font-size="17">{value}</text>')
    fig.save(os.path.join(OUT, fname))
    return work, longest


# ---------- total work of n inserts: doubling against growing by a constant ----------

def work_curve(N, grow):
    m, n, total, pts = 1, 0, 0, [(0, 0)]
    for _ in range(N):
        if n == m:
            new = grow(m)
            total += new + n
            m = new
        total += 1
        n += 1
        pts.append((n, total))
    return pts


def resize(fname):
    N = 64
    dbl = work_curve(N, lambda m: 2 * m)
    add = work_curve(N, lambda m: m + 4)
    fig = Figure(340, 250, 'Total work of n inserts: doubling against growing by 4 slots')
    fig.title('Total work of n inserts')
    p = Plot(fig, (46, 36, 326, 210), (0, N), (0, 1200))
    for t in (300, 600, 900, 1200):
        fig.o.append(f'<line x1="{p.x0}" y1="{p.Y(t):.1f}" x2="{p.x1}" y2="{p.Y(t):.1f}" stroke="{RULE}" stroke-width="1"/>')
    p.axis(0, xticks=(0, 16, 32, 48, 64), yticks=(0, 300, 600, 900, 1200), yaxis=0)
    p.curve([(0, 0), (N, 7 * N)], INK, 1.3, dash='4 4')
    step = []
    for (x0, y0), (x1, y1) in zip(dbl, dbl[1:]):
        step += [(x0, y1), (x1, y1)] if y1 - y0 > 1 else [(x0, y0), (x1, y1)]
    p.curve(step, GOAL, 2.6)
    p.curve(add, LINE, 2)
    p.label(64, 7 * 64, 'bound 7n', dx=-4, dy=-8, anchor='end', fill=INK)
    p.label(64, dbl[-1][1], f'doubling: {dbl[-1][1]}', dx=-4, dy=16, anchor='end', fill=GOAL)
    p.label(50, add[50][1], f'grow by 4: {add[-1][1]} at n = 64', dx=-6, dy=-6, anchor='end', fill=LINE)
    fig.text(326, 238, 'inserts n', anchor='end', halo=False)
    fig.save(os.path.join(OUT, fname))
    return dbl[-1][1], add[-1][1]


# ---------- probes against the load factor ----------

def probes(fname):
    fig = Figure(340, 250, 'Keys or slots examined per lookup against the load factor')
    fig.title('Examined per lookup, against α')
    p = Plot(fig, (40, 36, 326, 210), (0, 1), (0, 12))
    for t in (3, 6, 9, 12):
        fig.o.append(f'<line x1="{p.x0}" y1="{p.Y(t):.1f}" x2="{p.x1}" y2="{p.Y(t):.1f}" stroke="{RULE}" stroke-width="1"/>')
    p.axis(0, xticks=(0, 0.25, 0.5, 0.75, 1), yticks=(0, 3, 6, 9, 12), yaxis=0)
    xs = [i / 400 for i in range(0, 400)]
    miss = [(a, 0.5 * (1 + 1 / (1 - a) ** 2)) for a in xs if 0.5 * (1 + 1 / (1 - a) ** 2) <= 12.5]
    hit = [(a, 0.5 * (1 + 1 / (1 - a))) for a in xs if 0.5 * (1 + 1 / (1 - a)) <= 12.5]
    p.curve([(0, 1), (1, 2)], GOAL, 2.6)
    p.curve([(0, 0), (1, 1)], GOAL, 1.6, dash='5 4')
    p.curve(miss, LINE, 2.4)
    p.curve(hit, LINE, 1.6, dash='5 4')
    key = [(GOAL, 2.6, None, 'chaining, hit: 1 + α (bound)'), (GOAL, 1.6, '5 4', 'chaining, miss: α (bound)'),
           (LINE, 2.4, None, 'linear probing, miss: ½(1 + 1/(1−α)²)'), (LINE, 1.6, '5 4', 'linear probing, hit: ½(1 + 1/(1−α))')]
    for j, (col, wd, dash, label) in enumerate(key):
        y = 56 + 17 * j
        fig.o.append(f'<line x1="56" y1="{y - 4}" x2="76" y2="{y - 4}" stroke="{col}" stroke-width="{wd}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
        fig.text(82, y, label, fill=col, size=11)
    fig.text(326, 238, 'load factor α = n/m', anchor='end', halo=False)
    fig.save(os.path.join(OUT, fname))


# ---------- printed checks ----------

def universality(p=13, m=4):
    worst, total = 0, p * (p - 1)
    for k in range(p):
        for l in range(k + 1, p):
            c = sum(1 for a in range(1, p) for b in range(p) if ((a * k + b) % p) % m == ((a * l + b) % p) % m)
            worst = max(worst, c)
    return worst, total


def measured(alpha, m=1 << 14, trials=5, queries=20000, seed=1):
    PP = (1 << 31) - 1
    rng = random.Random(seed)
    tot = [0.0] * 4
    for _ in range(trials):
        a, b = rng.randrange(1, PP), rng.randrange(PP)
        h = lambda x: ((a * x + b) % PP) % m
        n = int(alpha * m)
        keys = rng.sample(range(PP), n + queries)
        stored, absent = keys[:n], keys[n:]
        chains = [0] * m
        pos = 0
        for x in stored:
            chains[h(x)] += 1
            pos += chains[h(x)]        # position of x in its chain, appending at the end
        miss = sum(chains[h(y)] for y in absent) / queries
        hit = pos / n
        slots = [None] * m
        probes_in = 0
        for x in stored:
            i, c = h(x), 1
            while slots[i] is not None:
                i, c = (i + 1) % m, c + 1
            slots[i] = x
            probes_in += c
        lp_hit = probes_in / n
        lp_miss = 0
        for y in absent:
            i, c = h(y), 1
            while slots[i] is not None:
                i, c = (i + 1) % m, c + 1
            lp_miss += c
        lp_miss /= queries
        for j, v in enumerate((miss, hit, lp_miss, lp_hit)):
            tot[j] += v / trials
    return tot


if __name__ == '__main__':
    work, longest = chaining('chaining.svg')
    d, a = resize('resize.svg')
    probes('probes.svg')
    print(f'chaining.svg: total work {work} for {len(KEYS)} inserts, longest chain {longest}')
    _, _, _, w2 = run_chaining(KEYS, DRAWS, universal=False)
    t2 = run_chaining(KEYS, DRAWS, universal=False)[0]
    print(f'x mod m on the same keys: longest chain {max(len(c) for c in t2)}, work {w2}')
    print(f'resize.svg: n = 64, doubling {d}, grow by 4 {a}')
    worst, total = universality()
    print(f'universality p = 13, m = 4: worst pair collides under {worst} of {total} functions = {worst / total:.4f}')
    print('| α | chaining miss | chaining hit | LP miss | LP hit | Knuth miss | Knuth hit |')
    for al in (0.25, 0.5, 0.75, 0.9):
        mi, hi, lm, lh = measured(al)
        print(f'| {al} | {mi:.3f} | {hi:.3f} | {lm:.2f} | {lh:.2f} | {0.5 * (1 + 1 / (1 - al) ** 2):.2f} | {0.5 * (1 + 1 / (1 - al)):.2f} |')
