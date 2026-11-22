# Figures and tables for the Edit Distance and Longest Common Subsequence note.
#
#   python3 tools/figures/edit-distance-and-lcs.py ../find-peace-in-math/notes/edit-distance-and-lcs/assets
#
# alignment.svg   kitten over sitting, aligned: two substitutions, one insertion, and the
#                 four letters that stay (an LCS)
# table.svg       the filled Levenshtein table of kitten and sitting with one optimal path
#                 traced back. assets/table.js is its movable version and computes the same
#                 tables in the browser.
# hirschberg.svg  Hirschberg's split for kitten and sitting: the forward row at the middle
#                 of A, the backward row, their sums, and the two smaller problems left
#
# With no argument it prints the note's tables.
import random, sys
from plot import *

out = sys.argv[1] if len(sys.argv) > 1 else None
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

def lev_table(a, b):
    n, m = len(a), len(b)
    D = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1): D[i][0] = i
    for j in range(m + 1): D[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            D[i][j] = min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
    return D

def lcs_table(a, b):
    n, m = len(a), len(b)
    L = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            L[i][j] = L[i - 1][j - 1] + 1 if a[i - 1] == b[j - 1] else max(L[i - 1][j], L[i][j - 1])
    return L

def lev_path(a, b, D):
    """one optimal path from (n, m) back to (0, 0), preferring the diagonal"""
    i, j, path = len(a), len(b), []
    while i or j:
        path.append((i, j))
        if i and j and D[i][j] == D[i - 1][j - 1] + (a[i - 1] != b[j - 1]):
            i, j = i - 1, j - 1
        elif i and D[i][j] == D[i - 1][j] + 1:
            i -= 1
        else:
            j -= 1
    path.append((0, 0))
    return path[::-1]

def lcs_row(a, b, count):
    """last row of the LCS table of a and b, keeping one row"""
    row = [0] * (len(b) + 1)
    for x in a:
        prev_diag, row[0] = 0, 0
        for j in range(1, len(b) + 1):
            keep = row[j]
            row[j] = prev_diag + 1 if x == b[j - 1] else max(row[j], row[j - 1])
            prev_diag = keep
        count[0] += len(b)
    return row

def hirschberg(a, b, count):
    n, m = len(a), len(b)
    if n == 0 or m == 0:
        return ''
    if n == 1:
        return a if a in b else ''
    if m == 1:
        return b if b in a else ''
    h = n // 2
    F = lcs_row(a[:h], b, count)
    G = lcs_row(a[h:][::-1], b[::-1], count)[::-1]
    j = max(range(m + 1), key=lambda j: F[j] + G[j])
    return hirschberg(a[:h], b[:j], count) + hirschberg(a[h:], b[j:], count)

def is_subseq(s, t):
    it = iter(t)
    return all(c in it for c in s)

def tables():
    rng = random.Random(1975)
    pairs = [('kitten', 'sitting'), ('sunday', 'saturday'), ('intention', 'execution'), ('abcabba', 'cbabac')]
    r1 = ''.join(rng.choice('ACGT') for _ in range(1000))
    r2 = ''.join(rng.choice('ACGT') for _ in range(1000))
    print('| A | B | n | m | d | L | n+m-2L |')
    for a, b in pairs + [('random DNA, 1,000', 'random DNA, 1,000')]:
        x, y = (r1, r2) if a.startswith('random') else (a, b)
        d = lev_table(x, y)[-1][-1]
        L = lcs_table(x, y)[-1][-1]
        print(f'| {a} | {b} | {len(x)} | {len(y)} | {d} | {L} | {len(x) + len(y) - 2 * L} |')
    print('\n| n = m | cells, full table | cells, Hirschberg | ratio | numbers kept, full table | numbers kept, Hirschberg |')
    for n in (250, 500, 1000, 2000):
        a = ''.join(rng.choice('ACGT') for _ in range(n))
        b = ''.join(rng.choice('ACGT') for _ in range(n))
        count = [0]
        s = hirschberg(a, b, count)
        assert is_subseq(s, a) and is_subseq(s, b)
        if n <= 1000:
            assert len(s) == lcs_table(a, b)[-1][-1]
        print(f'| {n:,} | {n * n:,} | {count[0]:,} | {count[0] / (n * n):.2f} | {(n + 1) ** 2:,} | {2 * (n + 1):,} |')

if out is None:
    tables()
    sys.exit()

A, B = 'kitten', 'sitting'
D = lev_table(A, B)
path = lev_path(A, B, D)
print('levenshtein', D[-1][-1], 'path', path)

# --- alignment.svg ----------------------------------------------------------------

W, H = 500, 218
fig = Figure(W, H, 'kitten aligned with sitting: k is substituted by s, e by i, and g is inserted at the end; the letters i, t, t and n stay, and they form a longest common subsequence')
o = fig.o
fig.title('An alignment of kitten with sitting: cost 3')
CELL, CH = 30, 30
# columns of the alignment: (a or None, b or None)
cols = []
for (i0, j0), (i1, j1) in zip(path, path[1:]):
    cols.append((A[i1 - 1] if i1 > i0 else None, B[j1 - 1] if j1 > j0 else None))
x0 = (W - CELL * len(cols)) / 2
ya, yb = 56, 132
fig.text(x0 - 12, ya + 20, 'A', anchor='end', fill=INK, halo=False)
fig.text(x0 - 12, yb + 20, 'B', anchor='end', fill=INK, halo=False)
for k, (ca, cb) in enumerate(cols):
    x = x0 + CELL * k
    kind = 'ins' if ca is None else 'del' if cb is None else 'keep' if ca == cb else 'sub'
    fill = {'keep': (GOAL, 0.2), 'sub': (LINE, 0.2), 'ins': (PAPER, 1), 'del': (PAPER, 1)}[kind]
    for y, c in ((ya, ca), (yb, cb)):
        if c is None:
            o.append(f'<rect x="{x + 3}" y="{y + 3}" width="{CELL - 6}" height="{CH - 6}" fill="none" stroke="{MUTED}" stroke-dasharray="3 3"/>')
            continue
        o.append(f'<rect x="{x}" y="{y}" width="{CELL}" height="{CH}" fill="{fill[0]}" fill-opacity="{fill[1]}" stroke="{RULE}"/>')
        o.append(f'<text x="{x + CELL / 2}" y="{y + 20}" text-anchor="middle" font-family="{MONO}" font-size="16" fill="{INK}">{c}</text>')
    if kind in ('keep', 'sub'):
        col = GOAL if kind == 'keep' else LINE
        o.append(f'<line x1="{x + CELL / 2}" y1="{ya + CH}" x2="{x + CELL / 2}" y2="{yb}" stroke="{col}" stroke-width="2"' + ('' if kind == 'keep' else ' stroke-dasharray="4 3"') + '/>')
    label = {'keep': '', 'sub': 'substitute', 'ins': 'insert', 'del': 'delete'}[kind]
    if label:
        fig.text(x + CELL / 2, yb + CH + 16, label, anchor='middle', size=11, fill=LINE if kind == 'sub' else MUTED)
fig.text(W / 2, 206, 'Solid: equal letters, kept (i t t n is an LCS). Dashed: substitutions.', anchor='middle', halo=False)
fig.save(out + '/alignment.svg')

# --- table.svg --------------------------------------------------------------------

W, H = 440, 360
fig = Figure(W, H, 'The Levenshtein table of kitten (rows) and sitting (columns). Each cell holds the distance between two prefixes; the bottom-right cell is 3. A traced-back path of optimal steps runs from the top-left to the bottom-right corner.')
o = fig.o
fig.title('The table D[i][j] for kitten and sitting')
C = 38
gx, gy = 70, 64
onpath = set(path)
for j in range(len(B) + 1):
    fig.text(gx + C * j + C / 2, gy - 8, '' if j == 0 else B[j - 1], anchor='middle', fill=INK, halo=False, size=14)
for i in range(len(A) + 1):
    fig.text(gx - 10, gy + C * i + C / 2 + 5, '' if i == 0 else A[i - 1], anchor='end', fill=INK, halo=False, size=14)
for i in range(len(A) + 1):
    for j in range(len(B) + 1):
        x, y = gx + C * j, gy + C * i
        fill = (GOAL, 0.18) if (i, j) in onpath else (PAPER, 1)
        o.append(f'<rect x="{x}" y="{y}" width="{C}" height="{C}" fill="{fill[0]}" fill-opacity="{fill[1]}" stroke="{RULE}"/>')
        o.append(f'<text x="{x + C / 2}" y="{y + C / 2 + 5}" text-anchor="middle" font-size="14" fill="{INK}">{D[i][j]}</text>')
for (i0, j0), (i1, j1) in zip(path, path[1:]):
    sub = i1 > i0 and j1 > j0 and A[i1 - 1] != B[j1 - 1]
    col = LINE if sub or not (i1 > i0 and j1 > j0) else GOAL
    o.append(f'<line x1="{gx + C * j0 + C / 2 + 6 * (j1 - j0)}" y1="{gy + C * i0 + C / 2 + 6 * (i1 - i0)}" x2="{gx + C * j1 + C / 2 - 6 * (j1 - j0)}" y2="{gy + C * i1 + C / 2 - 6 * (i1 - i0)}" stroke="{col}" stroke-width="2"/>')
fig.text(gx - 50, gy + C * (len(A) + 1) + 22, 'Green: keep a letter (cost 0). Rust: substitute or insert (cost 1).', halo=False)
fig.save(out + '/table.svg')

# --- hirschberg.svg ---------------------------------------------------------------

W, H = 500, 370
h = len(A) // 2
cnt = [0]
F = lcs_row(A[:h], B, cnt)
G = lcs_row(A[h:][::-1], B[::-1], cnt)[::-1]
S = [f + g for f, g in zip(F, G)]
js = max(range(len(B) + 1), key=lambda j: S[j])
L = lcs_table(A, B)
print('F', F, 'G', G, 'sum', S, 'j*', js, 'LCS', L[-1][-1])
fig = Figure(W, H, f'Hirschberg\'s split for kitten and sitting. The forward pass fills the LCS table down to the middle row of A, the backward pass fills it up from the bottom to the same row; adding the two rows gives {S[js]} at j = {js}, the LCS length, and leaves two smaller problems, the top-left and the bottom-right rectangles.')
o = fig.o
fig.title('Hirschberg: meet in the middle row, then recurse on two corners')
C = 34
gx, gy = 70, 70
n, m = len(A), len(B)
# the two rectangles left
o.append(f'<rect x="{gx}" y="{gy}" width="{C * (js + 1)}" height="{C * (h + 1)}" fill="{GOAL}" fill-opacity="0.08" stroke="{GOAL}" stroke-dasharray="5 4"/>')
o.append(f'<rect x="{gx + C * js}" y="{gy + C * h}" width="{C * (m + 1 - js)}" height="{C * (n + 1 - h)}" fill="{GOAL}" fill-opacity="0.08" stroke="{GOAL}" stroke-dasharray="5 4"/>')
for j in range(m + 1):
    fig.text(gx + C * j + C / 2, gy - 8, '' if j == 0 else B[j - 1], anchor='middle', fill=INK, halo=False, size=14)
for i in range(n + 1):
    fig.text(gx - 10, gy + C * i + C / 2 + 5, '' if i == 0 else A[i - 1], anchor='end', fill=INK, halo=False, size=14)
for i in range(n + 1):
    for j in range(m + 1):
        o.append(f'<rect x="{gx + C * j}" y="{gy + C * i}" width="{C}" height="{C}" fill="none" stroke="{RULE}"/>')
for j in range(m + 1):
    x = gx + C * j + C / 2
    fig.text(x, gy + C * h + C / 2 - 3, str(F[j]), anchor='middle', fill=GOAL, weight=600, halo=False, size=13)
    fig.text(x, gy + C * h + C / 2 + 13, str(G[j]), anchor='middle', fill=LINE, weight=600, halo=False, size=13)
o.append(f'<rect x="{gx + C * js + 2}" y="{gy + C * h + 2}" width="{C - 4}" height="{C - 4}" fill="none" stroke="{INK}" stroke-width="2"/>')
# arrows for the two passes
ax = gx + C * (m + 1) + 16
o.append(f'<path d="M{ax} {gy + 4}L{ax} {gy + C * h + 10}" stroke="{GOAL}" stroke-width="2" fill="none"/><path d="M{ax - 5} {gy + C * h + 2}L{ax} {gy + C * h + 12}L{ax + 5} {gy + C * h + 2}" fill="none" stroke="{GOAL}" stroke-width="2"/>')
o.append(f'<path d="M{ax + 18} {gy + C * (n + 1) - 4}L{ax + 18} {gy + C * (h + 1) - 10}" stroke="{LINE}" stroke-width="2" fill="none"/><path d="M{ax + 13} {gy + C * (h + 1) - 2}L{ax + 18} {gy + C * (h + 1) - 12}L{ax + 23} {gy + C * (h + 1) - 2}" fill="none" stroke="{LINE}" stroke-width="2"/>')
fig.text(ax + 8, gy + 10, 'forward', fill=GOAL, halo=False, size=11)
fig.text(ax + 26, gy + C * (n + 1) - 6, 'backward', fill=LINE, halo=False, size=11)
fig.text(gx, gy + C * (n + 1) + 22, f'Row {h}: green F(j) = L(kit, B[1..j]), rust G(j) = L(ten, B[j+1..7]).', halo=False)
fig.text(gx, gy + C * (n + 1) + 40, f'F + G = {", ".join(map(str, S))}: the maximum {S[js]} = L(A, B) first at j* = {js}.', halo=False)
fig.save(out + '/hirschberg.svg')
