# The static pictures of the note "Big-O and Cost: Worst, Expected and Amortized".
# Usage:
#   python3 tools/figures/big-o-and-cost.py ../find-peace-in-math/notes/big-o-and-cost/assets
# Writes bounds.svg, growth.svg, lookup.svg, doubling.svg and cursor.svg.
# growth, lookup, doubling and cursor are the versions without JavaScript of
# the movable pictures growth.js, lookup.js, doubling.js and cursor.js beside
# them, drawn with the same layout as the last step of each. bounds.svg has no
# movable version. It also prints the tables and numbers the note quotes.
#
# Where the numbers come from:
# - 1 ns a step: a round figure for one simple operation; the External-Memory
#   Model note measured 1.55 ns for a random load from the L1 cache on an
#   Apple M3 Max (23 November 2026).
# - 86 µs a page read: the same note's measured random 4 KiB pread with the
#   OS cache bypassed, on the same Mac.
# - big.db: Lesson 3's 400,000 rows in 11,111 leaves and 29 interior pages,
#   3 levels (sqlite3 3.51.0, dbstat).
# - Everything else (the doubling array, the lookups, the cursor) is counted
#   here, with the same rules as the movable pictures.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

SOFT = '#dfeadf'       # plot-goal mixed into white: read, used
RUST_SOFT = '#f4e1d9'  # plot-rule mixed into white: compared
BLUE = '#3f6aa8'
W = 360                # every picture is 360 units wide; no label below 12

STEP_NS = 1            # one simple operation
PAGE_NS = 86_000       # one random page read from the SSD (External-Memory Model)

def grouped(n): return f'{n:,}'

def duration(ns):
    """a time in nanoseconds in the unit that reads best"""
    s = ns / 1e9
    if ns < 1000: return f'{ns:.3g} ns'
    if ns < 1e6: return f'{ns / 1e3:.3g} µs'
    if ns < 1e9: return f'{ns / 1e6:.3g} ms'
    if s < 120: return f'{s:.3g} s'
    if s < 2 * 3600: return f'{s / 60:.0f} min'
    if s < 2 * 86400: return f'{s / 3600:.0f} hours'
    if s < 2 * 365.25 * 86400: return f'{s / 86400:.0f} days'
    y = s / (365.25 * 86400)
    if y < 1e6: return f'{grouped(round(y))} years'
    return f'{y / 1e6:.3g} million years'

SUP = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
def power(e): return '1' if e == 0 else '10' if e == 1 else '10' + str(e).translate(SUP)


class Pic(Figure):
    def rect(self, x, y, w, h, fill=PAPER, stroke=RULE, width=1, dash=None, rx=2):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"{d}/>')
    def small(self, x, y, t, anchor='start', fill=MUTED, size=12, weight=None):
        self.text(x, y, t, anchor=anchor, fill=fill, halo=False, size=size, weight=weight)
    def line(self, x1, y1, x2, y2, col=MUTED, width=1.2, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"{d}/>')
    def poly(self, pts, col, width=2, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        p = ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
        self.o.append(f'<polyline points="{p}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linejoin="round"{d}/>')
    def circle(self, x, y, r, fill, stroke=INK, width=1.2):
        self.o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')


# ---------- bounds.svg: O, Θ and Ω as curves ----------

def bounds(out):
    X0, X1, Y0, Y1 = 40, 340, 44, 214
    xs, ys = (0, 10), (0, 32)
    X = lambda n: X0 + (n - xs[0]) / (xs[1] - xs[0]) * (X1 - X0)
    Y = lambda v: Y1 - (v - ys[0]) / (ys[1] - ys[0]) * (Y1 - Y0)
    cost = lambda n: 1.5 * n + 4 + 2 * math.sin(1.7 * n)
    N0 = 4
    # From n0 on, n <= cost(n) <= 3n; before it the upper line is below the cost.
    pts = [i / 50 for i in range(501)]
    assert all(n <= cost(n) <= 3 * n for n in pts if n >= N0)
    assert cost(1) > 3 * 1
    f = Pic(W, 262, 'The cost of an algorithm, a wavy curve, against n. From n0 = 4 on it stays between two straight lines, 1 times n below and 3 times n above, drawn as a shaded band. Staying under 3n is f = O(n); staying over 1n is f = Ω(n); both together is f = Θ(n). Before n0 the cost is above 3n, which does not matter.')
    f.title('Bounds: the cost between two multiples of n')
    band = [(X(n), Y(3 * n)) for n in pts if n >= N0] + [(X(n), Y(n)) for n in reversed(pts) if n >= N0]
    f.o.append('<path d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in band) + f'Z" fill="{GOAL}" fill-opacity="0.12" stroke="none"/>')
    f.line(X0, Y1, X1, Y1, col=MUTED)
    f.line(X0, Y0, X0, Y1, col=MUTED)
    f.line(X(N0), Y0 + 8, X(N0), Y1, col=MUTED, dash='4 4')
    f.small(X(N0), Y1 + 16, 'n₀', anchor='middle', fill=INK)
    f.small(X1, Y1 + 16, 'n', anchor='end')
    f.small(X0 - 6, Y0 + 4, 'cost', anchor='end')
    f.poly([(X(n), Y(3 * n)) for n in pts if 3 * n <= ys[1]], LINE, width=1.6, dash='6 4')
    f.poly([(X(n), Y(n)) for n in pts], BLUE, width=1.6, dash='6 4')
    f.poly([(X(n), Y(cost(n))) for n in pts], INK, width=2.4)
    f.small(X(7.0), Y(3 * 7.0) - 9, '3n: f = O(n)', anchor='end', fill=LINE, weight=600)
    f.small(X(9.9), Y(9.9) + 30, '1n: f = Ω(n)', anchor='end', fill=BLUE, weight=600)
    f.small(X(9.9), Y(cost(9.9)) - 10, 'the cost f(n)', anchor='end', fill=INK, weight=600)
    f.small(X(N0) + 6, Y0 + 12, 'from n₀ on, both: f = Θ(n)', fill=GOAL, weight=600)
    f.small(X0 + 4, Y1 + 40, 'Before n₀ the cost may break the bound.', fill=INK)
    f.save(os.path.join(out, 'bounds.svg'))


# ---------- growth.svg: log n, n, n log n, n² on a log scale ----------
# Shared with growth.js.
GR_X0, GR_X1, GR_Y0, GR_Y1, GR_XD, GR_YD = 50, 300, 52, 236, 9, 18
CURVES = [  # name, function, colour, label place (log10 n, dx, dy, anchor)
    ('log n', lambda n: math.log2(n), INK, (8, 0, -8, 'end')),
    ('n', lambda n: n, GOAL, (8, 10, 18, 'start')),
    ('n log n', lambda n: n * math.log2(n), BLUE, (8, 0, -10, 'end')),
    ('n²', lambda n: n * n, LINE, (6, -10, -8, 'end')),
]
TIMES = [('1 ms', 1e6), ('1 s', 1e9), ('1 day', 86400e9), ('1 year', 365.25 * 86400e9)]

def gr_x(n): return GR_X0 + math.log10(n) / GR_XD * (GR_X1 - GR_X0)
def gr_y(v): return GR_Y1 - math.log10(max(v, 1)) / GR_YD * (GR_Y1 - GR_Y0)

def growth_table():
    rows = []
    for e in (1, 3, 6, 9):
        n = 10 ** e
        rows.append((n, [fn(n) for _, fn, _, _ in CURVES]))
    return rows

def growth(out, e=9):
    n = 10 ** e
    f = Pic(W, 314, 'Four counts of steps against n, both on log scales: log n stays near the bottom, n and n log n climb together, n² climbs twice as steeply and reaches 10 to the 18 at n = 10 to the 9. Dashed lines mark how many steps fit in 1 ms, 1 s, 1 day and 1 year at 1 ns a step. At n = 10 to the 9: log n is 30 ns, n is 1 s, n log n is 30 s and n² is 32 years.')
    f.title('How the counts grow')
    f.small(12, 38, "steps")
    for d in range(0, GR_YD + 1, 3):
        y = gr_y(10 ** d)
        f.line(GR_X0, y, GR_X1, y, col=RULE, width=0.6)
        if d % 6 == 0: f.small(GR_X0 - 6, y + 4, power(d), anchor='end')
    for d in range(0, GR_XD + 1, 3):
        x = gr_x(10 ** d)
        f.line(x, GR_Y1, x, GR_Y1 + 4, col=MUTED)
        f.small(x, GR_Y1 + 18, power(d), anchor='middle')
    f.small((GR_X0 + GR_X1) / 2, GR_Y1 + 34, 'n, the input size', anchor='middle')
    f.line(GR_X0, GR_Y1, GR_X1, GR_Y1, col=MUTED)
    f.line(GR_X0, GR_Y0, GR_X0, GR_Y1, col=MUTED)
    for name, ns in TIMES:
        y = gr_y(ns / STEP_NS)
        f.line(GR_X0, y, GR_X1 + 4, y, col=MUTED, width=1, dash='3 3')
        f.small(GR_X1 + 7, y + 4, name)
    grid = [10 ** (i / 20) for i in range(0, 20 * GR_XD + 1)]
    for name, fn, col, (le, dx, dy, anchor) in CURVES:
        f.poly([(gr_x(m), gr_y(fn(m))) for m in grid if m >= 1], col, width=2.2)
        m = 10 ** le
        f.small(gr_x(m) + dx, gr_y(fn(m)) + dy, name, anchor=anchor, fill=col, weight=600)
    x = gr_x(n)
    f.line(x, GR_Y0 - 4, x, GR_Y1, col=INK, width=1.2)
    f.small(x, GR_Y0 - 8, f'n = {power(e)}', anchor='middle', fill=INK, weight=600)
    for name, fn, col, _ in CURVES: f.circle(x, gr_y(fn(n)), 3.5, col, stroke=PAPER, width=1.2)
    vals = [duration(fn(n) * STEP_NS) for _, fn, _, _ in CURVES]
    f.small(12, 290, f'At 1 ns a step: log n {vals[0]}, n {vals[1]},', fill=INK)
    f.small(12, 306, f'n log n {vals[2]}, n² {vals[3]}.', fill=INK)
    f.save(os.path.join(out, 'growth.svg'))


# ---------- lookup.svg: linear search against a hash table ----------
# Shared with lookup.js: the same names, hash and layout.
NAMES = ['users', 'orders', 'items', 'pets', 'owners', 'visits', 'photos', 'tags',
         'notes', 'books', 'authors', 'loans', 'cities', 'stores', 'staff', 'payments',
         'invoices', 'products', 'reviews', 'carts', 'sessions', 'events', 'logs', 'messages',
         'threads', 'files', 'folders', 'albums', 'songs', 'artists', 'vets', 'genres']
MISSING = 'vendors'
assert len(NAMES) == 32 == len(set(NAMES)) and MISSING not in NAMES
LK_X0, LK_X1 = 12, 348

def fnv1a(s):
    """32-bit FNV-1a of the UTF-8 bytes"""
    h = 2166136261
    for b in s.encode():
        h = ((h ^ b) * 16777619) & 0xffffffff
    return h

def lookups(k):
    """for k names in a list and in k buckets: [(name, linear comparisons,
    bucket, hash comparisons)] for each name in list order, then the missing one"""
    names = NAMES[:k]
    chains = [[] for _ in range(k)]
    for s in names: chains[fnv1a(s) % k].append(s)
    out = []
    for i, s in enumerate(names):
        b = fnv1a(s) % k
        out.append((s, i + 1, b, chains[b].index(s) + 1))
    b = fnv1a(MISSING) % k
    out.append((MISSING, k, b, len(chains[b])))
    return chains, out

def lookup(out, k=16):
    chains, runs = lookups(k)
    found = runs[:-1]
    lin_avg, hash_avg = sum(r[1] for r in found) / k, sum(r[3] for r in found) / k
    deepest = max(len(c) for c in chains)
    f = Pic(W, 318, f'Looking up each of {k} names, then one missing name. Top: the names in a list; linear search compares them in order. Middle: the same names in {k} buckets of a hash table, with chains of at most {deepest}. Bottom: comparisons per lookup as pairs of bars: the list climbs from 1 to {k}, and {k} again for the missing name; the hash table stays at 1 to {max(r[3] for r in runs)}. Averages over the names found: {lin_avg:g} against {hash_avg:g}.')
    f.title('Find a name: a list or a hash table')
    cell = (LK_X1 - LK_X0) / k
    s, lin, b, hsh = runs[-1]
    f.small(12, 40, f'looking up “{s}”: not there', fill=INK)
    f.small(12, 62, f'List: compare the {k} names in order', fill=INK, weight=600)
    for i in range(k):
        f.rect(LK_X0 + i * cell + 0.5, 68, cell - 1, 18, fill=RUST_SOFT if i < lin else PAPER, stroke=LINE if i < lin else MUTED, width=1)
    f.small(12, 108, f'Hash table: {k} buckets, compare one chain', fill=INK, weight=600)
    for j in range(k):
        x = LK_X0 + j * cell + 0.5
        f.rect(x, 114, cell - 1, 6, fill=RUST_SOFT if j == b else RULE, stroke='none', width=0, rx=1)
        for d, _ in enumerate(chains[j]):
            on = j == b and d < hsh
            f.rect(x, 124 + d * 15, cell - 1, 12, fill=RUST_SOFT if on else SOFT, stroke=LINE if on else GOAL, width=1)
    f.small(12, 206, 'Comparisons for each lookup', fill=INK, weight=600)
    pitch = (LK_X1 - LK_X0) / (k + 1)
    unit = 64 / 16
    base = 278
    f.line(LK_X0, base, LK_X1, base, col=MUTED)
    for j, (_, lin, _, hsh) in enumerate(runs):
        x = LK_X0 + j * pitch
        f.rect(x + pitch * 0.08, base - lin * unit, pitch * 0.4, lin * unit, fill=LINE, stroke='none', width=0, rx=0.5)
        if hsh: f.rect(x + pitch * 0.5, base - hsh * unit, pitch * 0.4, hsh * unit, fill=GOAL, stroke='none', width=0, rx=0.5)
    f.rect(12, 297, 12, 10, fill=LINE, stroke='none', width=0)
    f.small(28, 306, f'list: average {lin_avg:g}, worst {k}')
    f.rect(190, 297, 12, 10, fill=GOAL, stroke='none', width=0)
    f.small(206, 306, f'hash: average {hash_avg:g}, worst {max(r[3] for r in runs)}')
    f.save(os.path.join(out, 'lookup.svg'))
    return lin_avg, hash_avg, deepest


# ---------- doubling.svg: appends to an array that doubles ----------
# Shared with doubling.js: capacity starts at 1; an append costs 1 to write,
# plus 1 for each element copied when the array is full and doubles. Each
# append pays 3 into the bank; the bank is 3n minus the total cost so far.
DB_N, DB_CHARGE = 33, 3
DB_X0, DB_X1, DB_Y0, DB_Y1, DB_TOP = 40, 348, 80, 232, 36

def appends(n):
    """[(cost, capacity after, total, bank)] for appends 1..n"""
    cap, size, total, out = 1, 0, 0, []
    for i in range(1, n + 1):
        cost = 1
        if size == cap:
            cost += size
            cap *= 2
        size += 1
        total += cost
        out.append((cost, cap, total, DB_CHARGE * i - total))
    return out

def doubling(out):
    run = appends(DB_N)
    assert all(bank >= 0 for *_, bank in run)
    assert [i + 1 for i, r in enumerate(run) if r[0] > 1] == [2, 3, 5, 9, 17, 33]
    cost, cap, total, bank = run[-1]
    assert (cost, cap, total, bank) == (33, 64, 96, 3) and run[-2][3] == 33
    f = Pic(W, 304, f'{DB_N} appends to an array that starts with 1 slot and doubles when full. Bars show the cost of each append: 1 to write, and at appends 2, 3, 5, 9, 17 and 33 also a copy of every element, 2, 3, 5, 9, 17 and 33 in all. A line shows the bank: each append pays 3, so the bank climbs between copies and each copy spends it, down to 3, never below zero. The array ends with 33 of 64 slots used; total cost 96, 2.9 per append.')
    f.title('Append to an array that doubles')
    f.small(12, 40, f'the array: {DB_N} of {cap} slots used', fill=INK)
    slot = (DB_X1 - 12) / 64
    for i in range(cap):
        f.rect(12 + i * slot + 0.4, 46, slot - 0.8, 12, fill=GOAL if i < DB_N else PAPER, stroke=GOAL if i < DB_N else RULE, width=0.6, rx=0.5)
    X = lambda i: DB_X0 + (i - 0.5) / DB_N * (DB_X1 - DB_X0)
    Y = lambda v: DB_Y1 - v / DB_TOP * (DB_Y1 - DB_Y0)
    for v in range(0, DB_TOP + 1, 10):
        f.line(DB_X0, Y(v), DB_X1, Y(v), col=RULE, width=0.6)
        f.small(DB_X0 - 6, Y(v) + 4, str(v), anchor='end')
    f.small(12, 72, 'cost')
    bw = (DB_X1 - DB_X0) / DB_N * 0.72
    for i, (c, *_rest) in enumerate(run, 1):
        f.rect(X(i) - bw / 2, Y(c), bw, Y(0) - Y(c), fill=LINE if c > 1 else GOAL, stroke='none', width=0, rx=0.5)
    f.line(DB_X0, Y(DB_CHARGE), DB_X1, Y(DB_CHARGE), col=INK, width=1, dash='4 3')
    f.poly([(X(0.5), Y(0))] + [(X(i), Y(r[3])) for i, r in enumerate(run, 1)], BLUE, width=2)
    f.circle(X(DB_N), Y(bank), 3.5, BLUE, stroke=PAPER)
    for i in (1, 9, 17, 25, 33):
        f.small(X(i), DB_Y1 + 16, str(i), anchor='middle')
    f.small((DB_X0 + DB_X1) / 2, DB_Y1 + 30, 'append number', anchor='middle')
    f.rect(12, 271, 12, 10, fill=GOAL, stroke='none', width=0)
    f.small(28, 280, 'write: 1')
    f.rect(98, 271, 12, 10, fill=LINE, stroke='none', width=0)
    f.small(114, 280, 'write + copy all')
    f.line(222, 276, 246, 276, col=BLUE, width=2)
    f.small(252, 280, 'bank')
    f.line(12, 293, 36, 293, col=INK, width=1, dash='4 3')
    f.small(42, 297, f'paid per append: {DB_CHARGE}')
    f.small(DB_X1, 297, f'total {total}, {total / DB_N:.2f} per append', anchor='end', fill=INK)
    f.save(os.path.join(out, 'doubling.svg'))
    return run


# ---------- cursor.svg: a B-tree cursor stepping through the rows ----------
# Shared with cursor.js: height 3, fan-out 3, 3 rows a leaf, 27 rows.
CU_F, CU_R = 3, 3
CU_LEAVES = CU_F * CU_F
CU_ROWS = CU_LEAVES * CU_R
CU_PITCH, CU_LEAF, CU_LX = 38, 30, 13
CU_BX0, CU_BX1, CU_BASE, CU_UNIT = 40, 348, 240, 14

def cursor_reads():
    """page reads at each next-row step: [(row, reads)] for rows 1..27"""
    out = []
    for row in range(CU_ROWS):
        leaf = row // CU_R
        if row == 0: reads = 3                       # root, interior, leaf
        elif row % CU_R: reads = 0                   # same leaf
        elif leaf % CU_F: reads = 1                  # next leaf, same parent
        else: reads = 2                              # climb to the root, new interior and leaf
        out.append((row + 1, reads))
    return out

def cursor(out):
    run = cursor_reads()
    total = sum(r for _, r in run)
    assert total == 1 + CU_F + CU_LEAVES == 13
    f = Pic(W, 284, f'A B-tree of height 3: a root, 3 interior pages and 9 leaves of 3 rows, 27 rows. A cursor visits the rows in order. Bars show the page reads at each step: 3 at the first row (root, interior page and leaf), 0 for a row in the same leaf, 1 when it moves to the next leaf, 2 when it also moves to the next interior page. {total} reads for {CU_ROWS} rows: every page once, {total / CU_ROWS:.2f} per row.')
    f.title('A cursor walks the rows in order')
    leaf_x = [CU_LX + j * CU_PITCH for j in range(CU_LEAVES)]
    mid_x = [leaf_x[CU_F * i + 1] + CU_LEAF / 2 for i in range(CU_F)]
    root_x = mid_x[1]
    for i, cx in enumerate(mid_x):
        f.line(root_x, 58, cx, 84, col=GOAL, width=1)
        for j in range(CU_F * i, CU_F * i + CU_F):
            f.line(cx, 102, leaf_x[j] + CU_LEAF / 2, 128, col=GOAL, width=1)
    f.rect(root_x - 28, 40, 56, 18, fill=SOFT, stroke=GOAL, width=1.2)
    f.small(root_x, 53, 'root', anchor='middle', fill=INK)
    for cx in mid_x: f.rect(cx - 28, 84, 56, 18, fill=SOFT, stroke=GOAL, width=1.2)
    for j, x in enumerate(leaf_x):
        f.rect(x, 128, CU_LEAF, 18, fill=SOFT, stroke=GOAL, width=1.2)
        for r in range(CU_R):
            f.rect(x + 2 + r * 9, 132, 8, 10, fill=GOAL, stroke='none', width=0, rx=1)
    f.small(12, 166, f'all {CU_ROWS} rows visited; every page read once', fill=INK)
    f.small(12, 184, 'Page reads at each step', fill=INK, weight=600)
    pitch = (CU_BX1 - CU_BX0) / CU_ROWS
    for v in range(4):
        y = CU_BASE - v * CU_UNIT
        f.line(CU_BX0, y, CU_BX1, y, col=RULE if v else MUTED, width=0.6 if v else 1)
        f.small(CU_BX0 - 6, y + 4, str(v), anchor='end')
    for row, reads in run:
        if reads:
            f.rect(CU_BX0 + (row - 1) * pitch + pitch * 0.15, CU_BASE - reads * CU_UNIT, pitch * 0.7, reads * CU_UNIT, fill=LINE if reads > 1 else GOAL, stroke='none', width=0, rx=0.5)
    for row in (1, 10, 19, 27):
        f.small(CU_BX0 + (row - 0.5) * pitch, CU_BASE + 16, str(row), anchor='middle')
    f.small(12, CU_BASE + 16, 'row')
    f.small(12, 276, f'{total} reads for {CU_ROWS} rows: {total / CU_ROWS:.2f} a row; worst step 3', fill=INK)
    f.save(os.path.join(out, 'cursor.svg'))
    return run, total


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    bounds(out)
    growth(out)
    lin_avg, hash_avg, deepest = lookup(out)
    run = doubling(out)
    crun, ctotal = cursor(out)

    print('growth table: n | log2 n | n | n log2 n | n^2, with the time at 1 ns and at 86 µs a step')
    for n, vals in growth_table():
        print(f'{grouped(n)} | ' + ' | '.join(f'{v:.3g}' for v in vals))
        print('   1 ns:  ' + ' | '.join(duration(v * STEP_NS) for v in vals))
        print('   86 µs: ' + ' | '.join(duration(v * PAGE_NS) for v in vals))
    print('time lines, in steps at 86 µs:', ', '.join(f'{name} = {ns / PAGE_NS:.3g}' for name, ns in TIMES))
    print(f'constants: 10^6 rows at 7 ns and 9 ns a row: {duration(7e6)} and {duration(9e6)}')
    print(f'n^2/100 at n = 10^6: {duration(1e12 / 100)}; n log2 n at 10^6: {duration(1e6 * math.log2(1e6))}')
    print(f'binary search over 10^9 sorted items: {math.ceil(math.log2(1e9))} probes: {duration(30)} in memory, {duration(30 * PAGE_NS)} as page reads')
    for k in (4, 16, 32):
        chains, runs = lookups(k)
        f = runs[:-1]
        print(f'lookup E={k}: list average {sum(r[1] for r in f) / k:g}, worst {k}; hash average {sum(r[3] for r in f) / k:.3g}, worst {max(r[3] for r in runs)}, longest chain {max(map(len, chains))}, missing name compares {runs[-1][3]}')
    print('doubling, appends 1..33: costs', [c for c, *_ in run])
    print('   banks', [r[3] for r in run])
    print('   total / n at n = 16, 17, 32, 33:', [f'{run[i - 1][2] / i:.2f}' for i in (16, 17, 32, 33)])
    print(f'cursor: reads per step {[r for _, r in crun]}; total {ctotal} for {CU_ROWS} rows = {ctotal / CU_ROWS:.3f}')
    print(f'big.db: 11,140 page reads for 400,000 rows = {11_140 / 400_000:.4f} a row, 1/{400_000 / 11_140:.1f}; (N/r)(1 + 1/(f - 1)) with r = 36, f = 384: {400_000 / 36 * (1 + 1 / 383):.0f}')
    print('wrote 5 pictures to', out)
