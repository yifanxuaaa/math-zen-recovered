# The static pictures of the note "The External-Memory Model".
# Usage:
#   python3 tools/figures/external-memory-model.py ../find-peace-in-math/notes/external-memory-model/assets
# Writes ladder.svg, model.svg, scan.svg, search.svg and timeline.svg. ladder,
# scan, search and timeline are the versions without JavaScript of the movable
# pictures ladder.js, scan.js, search.js and timeline.js beside them, drawn with
# the same layout as the last step of each. It also prints the table of page
# reads for binary search and a B-tree that the note quotes.
#
# Where the numbers come from:
# - "measured": a small C program (pread with and without F_NOCACHE, a random
#   pointer chase, a sequential sum), run twice on an Apple M3 Max, 36 GiB RAM,
#   1 TB Apple SSD AP1024Z, macOS 26.4.1, Apple clang 16.0.0 -O2, on
#   23 November 2026. Each test is the median of 3 runs; both runs are listed in
#   the note's Items to Recheck. The values below are the rounded middles.
# - "classic": Peter Norvig, "Teach Yourself Programming in Ten Years" (2001),
#   table "Approximate timing for various operations on a typical PC"; the SSD
#   row is from the "Latency Numbers Every Programmer Should Know" table
#   credited to Jeff Dean (figures "~2012").
# - big.db: the 45 MB file of 400,000 rows the database lessons time
#   (minisql/tests/fixtures/make.sh), measured with sqlite3 3.51.0's dbstat:
#   11,111 leaf pages of 36 or 37 rows, 29 interior pages, 3 levels.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#dfeadf'       # read, in memory: plot-goal mixed into white
RUST_SOFT = '#f4e1d9'  # plot-rule mixed into white
BLUE = '#3f6aa8'
BLUE_SOFT = '#dfe6f2'
PALE = '#f1f4ee'       # in memory but not used

def grouped(n): return f'{n:,}'

def duration(ns):
    """a latency in the unit that reads best"""
    if ns < 1000: return f'{ns:.3g} ns'
    if ns < 1e6: return f'{ns / 1e3:.3g} µs'
    return f'{ns / 1e6:.3g} ms'

def human(seconds):
    """a duration of seconds in plain words, for 'if an L1 load took 1 second'"""
    for unit, size in [('days', 86400), ('hours', 3600), ('minutes', 60)]:
        if seconds >= 2 * size: return f'{seconds / size:.0f} {unit}'
    return f'{seconds:.0f} second' + ('' if round(seconds) == 1 else 's')


# ---------- the numbers ----------

# Measured on this Mac (bench runs 1 and 2, nanoseconds).
L1_NS = 1.55          # pointer chase in 32 KiB: 1.55, 1.54
L2_NS = 9.3           # pointer chase in 2 MiB: 9.33, 9.35
RAM_NS = 190          # pointer chase in 1 GiB: 202, 177 (64 MiB: 233, 148)
CACHE_NS = 1600       # random 4 KiB pread, OS cache warm: 1.77, 1.38 µs
SSD_NS = 86_000       # random 4 KiB pread, F_NOCACHE: 86.4, 86.7 µs
SSD_1B_NS = 114_000   # random 1-byte pread, F_NOCACHE: 112.6, 116.4 µs
SSD_16K_NS = 112_000  # random 16 KiB pread, F_NOCACHE: 111.3, 113.3 µs
SSD_64K_NS = 161_000  # random 64 KiB pread, F_NOCACHE: 161.0, 161.0 µs
SEQ4K_NS = 27_000     # sequential 4 KiB pread, F_NOCACHE: 27.8, 27.1 µs
SEQ1M_NS = 360_000    # sequential 1 MiB pread, F_NOCACHE: 369, 358 µs

# Norvig 2001 (and the ~2012 table for the SSD), nanoseconds.
CLASSIC = {'L1': 0.5, 'L2': 7, 'RAM': 100, 'SSD': 150_000, 'disk': 8_000_000}

# (key, name, size, unit moved, measured ns or None, what the measurement is)
LADDER = [
    ('L1', 'L1 cache', '128 KiB a core', 'lines of 128 B', L1_NS, 'random load'),
    ('L2', 'L2 cache', '16 MiB', 'lines of 128 B', L2_NS, 'random load'),
    ('RAM', 'RAM', '36 GiB', 'lines of 128 B', RAM_NS, 'random load'),
    ('cache', 'OS page cache', 'part of RAM', 'pages of 16 KiB', CACHE_NS, '4 KiB pread'),
    ('SSD', 'SSD', '1 TB', 'blocks of 4 KiB', SSD_NS, '4 KiB pread'),
    ('disk', 'Hard disk', 'not in this Mac', 'sectors', None, 'seek'),
]
assert all(a[4] is None or a[4] > b[4] for a, b in zip(LADDER[1:], LADDER) if b[4])

# big.db and the B-tree over it.
ROWS = 400_000
ROWS_PER_LEAF = 36
LEAVES = 11_111
FANOUT = 384          # 11,110 cells in 29 interior pages: 383 on average, so about 384 children
assert round(11_110 / 29) == 383 and math.ceil(ROWS / 37) <= LEAVES <= math.ceil(ROWS / 36)

def binary_search_reads(n, per_block, target):
    """(distinct blocks read, probes) of a binary search for position target
    among n sorted items stored per_block to a block"""
    lo, hi, blocks, probes = 0, n - 1, set(), 0
    while lo <= hi:
        mid = (lo + hi) // 2
        probes += 1
        blocks.add(mid // per_block)
        if mid == target: break
        if mid < target: lo = mid + 1
        else: hi = mid - 1
    return len(blocks), probes

def btree_height(n, per_leaf, fanout):
    """pages on a root-to-leaf path: the leaves, then index levels until one page"""
    pages, h = math.ceil(n / per_leaf), 1
    while pages > 1:
        pages = math.ceil(pages / fanout); h += 1
    return h

def search_table():
    rows = []
    for n in (ROWS, 10**7, 10**9):
        formula = math.ceil(math.log2(n / ROWS_PER_LEAF))
        rows.append((n, math.ceil(n / ROWS_PER_LEAF), formula, btree_height(n, ROWS_PER_LEAF, FANOUT)))
        # the note's formula for the B-tree column: 1 + ceil(log_f(N/r))
        assert rows[-1][3] == 1 + math.ceil(math.log(n / ROWS_PER_LEAF) / math.log(FANOUT))
    # The first row is big.db: the B-tree has 3 levels (dbstat), and a binary
    # search over its rows reads about 14 pages (13.3 on average, 15 at worst).
    assert rows[0][2:] == (14, 3)
    res = [binary_search_reads(ROWS, ROWS_PER_LEAF, t) for t in range(ROWS)]
    worst, mean = max(p for p, _ in res), sum(p for p, _ in res) / ROWS
    assert worst == 15 and 13.2 < mean < 13.4 and max(q for _, q in res) == 19
    return rows, worst, mean


class Pic(Figure):
    def rect(self, x, y, w, h, fill=PAPER, stroke=RULE, width=1, dash=None, rx=3):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"{d}/>')
    def small(self, x, y, t, anchor='middle', fill=MUTED, size=10, weight=None):
        self.text(x, y, t, anchor=anchor, fill=fill, halo=False, size=size, weight=weight)
    def line(self, x1, y1, x2, y2, col=MUTED, width=1.2, dash=None, arrow=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        a = f' marker-end="url(#{arrow})"' if arrow else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"{d}{a}/>')
    def circle(self, x, y, r, fill, stroke=INK, width=1.2):
        self.o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')
    def arrowhead(self, name, col):
        self.o.append(f'<defs><marker id="{name}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{col}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')


# ---------- ladder.svg: the memory hierarchy on a log scale ----------
# Shared with ladder.js: the axis runs from 0.1 ns to 100 ms.
LAD_X0, LAD_X1, LAD_LO, LAD_HI, LAD_TOP, LAD_ROW = 112, 328, -1, 8, 50, 40

def lad_x(ns): return LAD_X0 + (math.log10(ns) - LAD_LO) / (LAD_HI - LAD_LO) * (LAD_X1 - LAD_X0)

def ladder(out):
    H = LAD_TOP + len(LADDER) * LAD_ROW + 26
    f = Pic(340, H, 'The memory hierarchy on a log scale, top to bottom: L1 cache, 128 KiB a core, 1.5 ns a random load; L2 cache, 16 MiB, 9 ns; RAM, 36 GiB, about 0.2 µs; the OS page cache, part of RAM, 1.6 µs for a 4 KiB pread; the SSD, 1 TB, 86 µs for a random 4 KiB pread; a hard disk, about 8 ms a seek. All but the disk are measured on an Apple M3 Max in 2026; open marks are the classic table of 2001 (0.5 ns, 7 ns, 100 ns, 8 ms) and about 2012 for the SSD (150 µs). Each rung is 6 to 50 times slower than the one above.')
    f.title('The memory hierarchy, fast to slow')
    # Axis: one tick per decade, labels at 1 ns, 1 µs, 1 ms.
    for d in range(LAD_LO, LAD_HI + 1):
        x = lad_x(10 ** d)
        f.line(x, LAD_TOP - 6, x, LAD_TOP + len(LADDER) * LAD_ROW - 6, col=RULE, width=0.6)
        label = {0: '1 ns', 3: '1 µs', 6: '1 ms'}.get(d)
        if label: f.small(x, LAD_TOP - 10, label, size=9)
    for i, (key, name, size, unit, ns, what) in enumerate(LADDER):
        y = LAD_TOP + i * LAD_ROW
        f.small(12, y + 10, name, anchor='start', fill=INK, size=11, weight=600)
        f.small(12, y + 23, size, anchor='start', size=9)
        if ns:
            f.rect(LAD_X0, y + 1, lad_x(ns) - LAD_X0, 11, fill=SOFT, stroke=GOAL, width=1, rx=2)
        c = CLASSIC.get(key)
        if c:
            x = lad_x(c)
            f.o.append(f'<path d="M{x:.1f} {y - 1:.1f}L{x + 4:.1f} {y + 6.5:.1f}L{x:.1f} {y + 14:.1f}L{x - 4:.1f} {y + 6.5:.1f}Z" fill="{PAPER}" stroke="{LINE}" stroke-width="1.3"/>')
        if ns:
            note = f'{duration(ns)} a {what}' + (f'   (then: {duration(c)})' if c else '')
        else:
            note = f'about {duration(c)} a {what} (cited)'
        f.small(LAD_X0, y + 25, note, anchor='start', fill=INK if ns else MUTED, size=9)
    y = LAD_TOP + len(LADDER) * LAD_ROW + 4
    f.rect(12, y, 14, 9, fill=SOFT, stroke=GOAL, width=1, rx=2)
    f.small(30, y + 8, 'measured on this Mac, 2026', anchor='start', size=9)
    x = 186
    f.o.append(f'<path d="M{x:.1f} {y - 1:.1f}L{x + 4:.1f} {y + 4.5:.1f}L{x:.1f} {y + 10:.1f}L{x - 4:.1f} {y + 4.5:.1f}Z" fill="{PAPER}" stroke="{LINE}" stroke-width="1.3"/>')
    f.small(x + 8, y + 8, 'classic table, 2001 (SSD ~2012)', anchor='start', size=9)
    f.save(os.path.join(out, 'ladder.svg'))


# ---------- model.svg: memory of M items, disk in blocks of B ----------

def model(out):
    f = Pic(340, 214, 'The external-memory model. Above, the CPU and a memory that holds M items, drawn as M/B = 4 slots of one block each. Below, the disk: N items in N/B blocks of B items. An arrow carries one whole block between them; each block moved costs 1. Work on items already in memory costs nothing.')
    f.title('The model: count the blocks that move')
    f.arrowhead('model-a', GOAL)
    f.rect(12, 40, 58, 52, fill=PAPER, stroke=MUTED, width=1.2, rx=5)
    f.small(41, 70, 'CPU', fill=INK, size=12, weight=600)
    f.line(72, 66, 92, 66, col=MUTED, width=1.2)
    f.rect(94, 36, 234, 60, fill=PAPER, stroke=MUTED, width=1.2, rx=5)
    f.small(102, 50, 'memory: M items', anchor='start', fill=INK, size=11, weight=600)
    f.small(320, 50, 'free to use', anchor='end', fill=GOAL, size=10)
    for k in range(4):
        x = 102 + k * 56
        f.rect(x, 58, 50, 28, fill=SOFT if k < 3 else PAPER, stroke=RULE, width=1, rx=3)
        for j in range(1, 8): f.line(x + j * 50 / 8, 58, x + j * 50 / 8, 86, col=RULE, width=0.5)
    f.small(211, 108, 'M/B blocks fit', size=9)
    # The disk.
    f.small(12, 150, 'disk: N items in N/B blocks of B', anchor='start', fill=INK, size=11, weight=600)
    for k in range(12):
        x = 12 + k * 26.3
        f.rect(x, 158, 24, 22, fill=SOFT if k == 6 else PAPER, stroke=GOAL if k == 6 else RULE, width=1.4 if k == 6 else 1, rx=2)
        for j in range(1, 4): f.line(x + j * 6, 158, x + j * 6, 180, col=RULE, width=0.5)
    f.line(12 + 6 * 26.3 + 12, 154, 12 + 6 * 26.3 + 12 - 20, 92, col=GOAL, width=1.6, arrow='model-a')
    f.small(196, 128, 'one whole block: cost 1', anchor='start', fill=GOAL, size=10, weight=600)
    f.small(170, 202, 'Cost of an algorithm = number of blocks moved.', fill=INK, size=11)
    f.save(os.path.join(out, 'model.svg'))


# ---------- scan.svg: the layout of scan.js at its last step ----------
# Shared with scan.js.
SC_N, SC_B, SC_X0, SC_CELL = 48, 8, 14, 6.5
SC_ROWS = [(44, 'Use every item', 'all'), (120, 'Use one item per block', 'one')]

def scan(out):
    blocks = SC_N // SC_B
    f = Pic(340, 202, f'A scan of {SC_N} items stored {SC_B} to a block, {blocks} blocks. Top: every item is used, {SC_N} items. Bottom: one item per block is used, {blocks} items. Both read the same {blocks} blocks, because a block is read whole either way.')
    f.title('A scan reads whole blocks')
    for y, label, mode in SC_ROWS:
        f.small(12, y, label, anchor='start', fill=INK, size=11, weight=600)
        for i in range(SC_N):
            used = mode == 'all' or i % SC_B == 0
            f.rect(SC_X0 + i * SC_CELL, y + 8, SC_CELL, 20, fill=GOAL if used else PALE, stroke=PAPER, width=0.6, rx=0)
        for b in range(blocks):
            f.rect(SC_X0 + b * SC_B * SC_CELL, y + 8, SC_B * SC_CELL, 20, fill='none', stroke=MUTED, width=1.2, rx=2)
        used = SC_N if mode == 'all' else blocks
        f.small(12, y + 44, f'{blocks} block reads · {used} items used', anchor='start', fill=INK, size=10)
    f.text(170, 192, f'The same {blocks} reads: the cost is in the blocks.', anchor='middle', fill=GOAL, weight=600, size=12, halo=False)
    f.save(os.path.join(out, 'scan.svg'))


# ---------- search.svg: the layout of search.js at its last step ----------
# Shared with search.js: 64 keys, 1 to 64, in blocks of B keys. The B-tree hangs
# from SE_TREE; its leaves are the same blocks as the strip above.
SE_N, SE_X0, SE_CELL, SE_STRIP, SE_TREE = 64, 10, 5, 126, 182

def btree_levels(n, b):
    """block counts from the leaves up: n/b leaves, then /b per level up to 1"""
    levels = [math.ceil(n / b)]
    while levels[-1] > 1: levels.append(math.ceil(levels[-1] / b))
    return levels

def search_layout(nlevels):
    """(gap between levels, y of the leaves, height of the picture)"""
    gap = 30 if nlevels <= 4 else 25
    leaf = SE_TREE + (nlevels - 1) * gap
    return gap, leaf, leaf + 62

def search(out, B=4, key=45):
    t = key - 1
    reads, probes = binary_search_reads(SE_N, B, t)
    levels = btree_levels(SE_N, B)
    assert (reads, probes, len(levels)) == (4, 6, 3)
    for b, (r, h) in {2: (5, 6), 8: (3, 2), 16: (2, 2)}.items():
        # the other block sizes of the slider, for key 45
        assert (binary_search_reads(SE_N, b, t)[0], len(btree_levels(SE_N, b))) == (r, h)
    gap, leaf, H = search_layout(len(levels))
    f = Pic(340, H, f'Finding key {key} among keys 1 to {SE_N} stored {B} to a block, {SE_N // B} blocks. Top: binary search over the sorted file probes positions 32, 48, 40, 44, 46 and 45; the first four probes land in four different blocks, and the last two in a block already read, so it reads {reads} blocks. Bottom: a B-tree whose nodes are blocks of {B}: the root, one block of the level below, and one leaf, {len(levels)} block reads.')
    f.title(f'Find key {key}: binary search or a B-tree')
    cell = SE_CELL
    # Top: binary search.
    f.small(10, 44, 'Binary search over the sorted file', anchor='start', fill=INK, size=11, weight=600)
    f.small(330, 44, f'{reads} block reads', anchor='end', fill=GOAL, size=11, weight=600)
    lo, hi, seen, path = 0, SE_N - 1, set(), []
    while lo <= hi:
        mid = (lo + hi) // 2
        path.append((mid, mid // B in seen)); seen.add(mid // B)
        if mid == t: break
        if mid < t: lo = mid + 1
        else: hi = mid - 1
    for blk in range(SE_N // B):
        x = SE_X0 + blk * B * cell
        f.rect(x, SE_STRIP, B * cell, 16, fill=SOFT if blk in seen else PAPER, stroke=MUTED, width=1, rx=1.5)
    for k, (mid, free) in enumerate(path):
        x = SE_X0 + (mid + 0.5) * cell
        y = 58 + k * 9
        f.line(x, y, x, SE_STRIP, col=RULE, width=0.8, dash='2 2')
        f.circle(x, y, 3.2, PAPER if free else GOAL, stroke=INK, width=1)
    f.small(SE_X0 + (t + 0.5) * cell, SE_STRIP + 28, f'key {key}', fill=INK, size=9)
    # Bottom: the B-tree, root at the top.
    f.small(10, 168, f'B-tree, {B} keys a block', anchor='start', fill=INK, size=11, weight=600)
    f.small(330, 168, f'{len(levels)} block reads', anchor='end', fill=GOAL, size=11, weight=600)
    span = B * cell
    centers = []
    for lvl, count in enumerate(levels):
        if lvl == 0: cs = [SE_X0 + (j + 0.5) * span for j in range(count)]
        else:
            below = centers[-1]
            cs = [(below[j * B] + below[min(len(below), (j + 1) * B) - 1]) / 2 for j in range(count)]
        centers.append(cs)
    for lvl, cs in enumerate(centers):
        y = leaf - lvl * gap
        onpath = t // B ** (lvl + 1)
        for j, cx in enumerate(cs):
            if lvl > 0:
                for c in range(j * B, min(len(centers[lvl - 1]), (j + 1) * B)):
                    hot = j == onpath and c == t // B ** lvl
                    f.line(cx, y + 12, centers[lvl - 1][c], y + gap, col=GOAL if hot else RULE, width=1.4 if hot else 0.7)
            f.rect(cx - span / 2, y, span, 12, fill=SOFT if j == onpath else PAPER, stroke=GOAL if j == onpath else MUTED, width=1.4 if j == onpath else 1, rx=1.5)
    f.small(SE_X0 + (t + 0.5) * cell, leaf + 24, f'key {key}', fill=INK, size=9)
    f.text(170, leaf + 48, f'binary search {reads} reads · B-tree {len(levels)} reads', anchor='middle', fill=INK, weight=600, size=12, halo=False)
    f.save(os.path.join(out, 'search.svg'))


# ---------- timeline.svg: the layout of timeline.js at its last step ----------
# Shared with timeline.js: 256 blocks of 4 KiB, 1 MiB in all, three ways.
TL_BLOCKS = 256
TL_LANES = [
    ('256 random 4 KiB reads', TL_BLOCKS * SSD_NS / 1e6, LINE),
    ('256 sequential 4 KiB reads', TL_BLOCKS * SEQ4K_NS / 1e6, BLUE),
    ('one sequential 1 MiB read', SEQ1M_NS / 1e6, GOAL),
]
TL_X0, TL_X1, TL_MS = 12, 328, 24

def tl_x(ms): return TL_X0 + ms / TL_MS * (TL_X1 - TL_X0)

def timeline(out):
    assert [round(ms, 2) for _, ms, _ in TL_LANES] == [22.02, 6.91, 0.36]
    f = Pic(340, 244, 'One MiB read from the SSD three ways, with the OS cache bypassed. 256 random 4 KiB reads take 22 ms; 256 sequential 4 KiB reads take 6.9 ms; one sequential 1 MiB read takes 0.36 ms, 60 times faster than the random reads.')
    f.title('The same 1 MiB, read three ways')
    for d in range(0, TL_MS + 1, 4):
        x = tl_x(d)
        f.line(x, 40, x, 194, col=RULE, width=0.6)
        f.small(x, 208, f'{d} ms', size=9)
    for i, (label, ms, col) in enumerate(TL_LANES):
        y = 52 + i * 50
        f.text(12, y, label, fill=INK, size=11, weight=600)
        f.rect(TL_X0, y + 6, TL_X1 - TL_X0, 14, fill=PAPER, stroke=RULE, width=1, rx=2)
        f.rect(TL_X0, y + 6, max(2, tl_x(ms) - TL_X0), 14, fill=col, stroke='none', width=0, rx=2)
        tx = tl_x(ms) + 4
        f.text(tx if tx < 260 else tl_x(ms) - 4, y + 34, f'done at {ms:.2f} ms' if ms < 1 else f'done at {ms:.1f} ms', anchor='start' if tx < 260 else 'end', fill=INK, size=10)
    f.small(170, 232, 'one read at a time, OS cache bypassed (F_NOCACHE)', size=10)
    f.save(os.path.join(out, 'timeline.svg'))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for draw in (ladder, model, scan, search, timeline): draw(out)
    rows, worst, mean = search_table()
    print('rows | leaf pages | binary search ceil(log2(N/36)) | B-tree height (fan-out 384)')
    for n, leaves, bs, h in rows: print(f'{grouped(n)} | {grouped(leaves)} | {bs} | {h}')
    print(f'big.db, binary search over the rows: {mean:.1f} pages on average, {worst} at worst')
    for key, name, size, unit, ns, what in LADDER:
        if ns: print(f'{name}: {duration(ns)}; if an L1 load took 1 s: {human(ns / L1_NS)}')
    print(f'disk seek (cited): if an L1 load took 1 s: {human(CLASSIC["disk"] / L1_NS)}')
    print(f'45 MB file, 11,141 pages: random 4 KiB reads {11_141 * SSD_NS / 1e9:.2f} s; sequential 1 MiB reads {45_633_536 / (1 << 20) * SEQ1M_NS / 1e6:.1f} ms')
    print('wrote 5 pictures to', out)
