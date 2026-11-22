# Figures and tables for the Diff: the Myers Algorithm note.
#
#   python3 tools/figures/myers-diff.py ../find-peace-in-math/notes/myers-diff/assets
#
# snakes.svg  the edit graph of A = abcabba and B = cbabac (Myers' own example) with every
#             furthest-reaching D-path of the greedy search, D = 0 to 5, and the shortest
#             edit script it finds. assets/snakes.js is its movable version and runs the
#             same search in the browser.
#
# With no argument it prints the note's tables: the furthest-reaching table V, and the
# work of the greedy algorithm against the full table on files of 2,000 lines.
import random, sys
from plot import *

out = sys.argv[1] if len(sys.argv) > 1 else None
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

def myers(a, b, count=None):
    """Myers' greedy algorithm (Figure 2 of the paper). Returns D, the list of V after
    each round (as dicts k -> x), and the steps (D, k, start, end, from_k)."""
    N, M = len(a), len(b)
    V = {1: 0}
    history, steps = [], []
    for D in range(N + M + 1):
        cur = {}
        for k in range(-D, D + 1, 2):
            if k == -D or (k != D and V[k - 1] < V[k + 1]):
                x, fk = V[k + 1], k + 1  # vertical edge: insert b_y
            else:
                x, fk = V[k - 1] + 1, k - 1  # horizontal edge: delete a_x
            y = x - k
            sx = x
            while x < N and y < M and a[x] == b[y]:
                x, y = x + 1, y + 1
                if count is not None: count[0] += 1
            if count is not None: count[1] += 1
            cur[k] = x
            steps.append((D, k, (sx, sx - k), (x, y), fk))
            if x >= N and y >= M:
                V.update(cur)
                history.append(dict(cur))
                return D, history, steps
        V.update(cur)
        history.append(dict(cur))
    raise AssertionError

def trace(a, b, D, history):
    """the optimal path as a list of points, from (0,0) to (N,M)"""
    N, M = len(a), len(b)
    x, y = N, M
    pts = [(x, y)]
    for d in range(D, 0, -1):
        k = x - y
        prev = history[d - 1]
        if k == -d or (k != d and prev.get(k - 1, -1) < prev.get(k + 1, -1)):
            pk = k + 1
            px = prev[pk]; py = px - pk
            sx, sy = px, py + 1
        else:
            pk = k - 1
            px = prev[pk]; py = px - pk
            sx, sy = px + 1, py
        while x > sx:  # the snake, backwards
            x, y = x - 1, y - 1
            pts.append((x, y))
        pts.append((px, py))
        x, y = px, py
    while x > 0:
        x, y = x - 1, y - 1
        pts.append((x, y))
    return pts[::-1]

def script(a, b, pts):
    lines = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x1 > x0 and y1 > y0: lines.append('  ' + a[x0])
        elif x1 > x0: lines.append('- ' + a[x0])
        else: lines.append('+ ' + b[y0])
    return lines

A, B = 'abcabba', 'cbabac'
D, history, steps = myers(A, B)
pts = trace(A, B, D, history)
print('D =', D)
print('path', pts)
print('script', script(A, B, pts))
print('V table:')
ks = range(-D, D + 1)
print('| D | ' + ' | '.join(f'k = {k}' for k in ks) + ' |')
for d, row in enumerate(history):
    print(f'| {d} | ' + ' | '.join(str(row[k]) if k in row else '' for k in ks) + ' |')
print('steps', steps)

def tables():
    rng = random.Random(1986)
    N = 2000
    print('\n| edits | D | snake steps | other steps | table cells N*M |')
    base = [rng.randrange(10**9) for _ in range(N)]
    for e in (0, 10, 100, 1000):
        b = list(base)
        for _ in range(e):
            if rng.random() < 0.5 and b:
                del b[rng.randrange(len(b))]
            else:
                b.insert(rng.randrange(len(b) + 1), rng.randrange(10**9))
        c = [0, 0]
        d, _, _ = myers(base, b, c)
        print(f'| {e} | {d} | {c[0]:,} | {c[1]:,} | {N * len(b):,} |')
    other = [rng.randrange(10**9) for _ in range(N)]
    c = [0, 0]
    d, _, _ = myers(base, other, c)
    print(f'| unrelated | {d} | {c[0]:,} | {c[1]:,} | {N * N:,} |')

if out is None:
    tables()
    sys.exit()

# --- snakes.svg ---------------------------------------------------------------------

N, M = len(A), len(B)
C = 44
GX, GY = 56, 66
W, H = 440, 444
X = lambda x: GX + C * x
Y = lambda y: GY + C * y
fig = Figure(W, H, 'The edit graph of A = abcabba (across) and B = cbabac (down). Diagonal edges mark equal letters. The furthest-reaching paths of the greedy search are drawn for D = 0 to 5, each a horizontal or vertical step followed by a run of diagonals, and the shortest edit script, with 5 edits, is highlighted from the top-left to the bottom-right corner.')
o = fig.o
fig.title('Greedy diagonal snakes: A = abcabba, B = cbabac, D = 5')
for x in range(1, N + 1):
    fig.text((X(x - 1) + X(x)) / 2, GY - 10, A[x - 1], anchor='middle', fill=INK, halo=False, size=14)
for y in range(1, M + 1):
    fig.text(GX - 12, (Y(y - 1) + Y(y)) / 2 + 5, B[y - 1], anchor='end', fill=INK, halo=False, size=14)
for x in range(N + 1):
    o.append(f'<line x1="{X(x)}" y1="{Y(0)}" x2="{X(x)}" y2="{Y(M)}" stroke="{RULE}"/>')
for y in range(M + 1):
    o.append(f'<line x1="{X(0)}" y1="{Y(y)}" x2="{X(N)}" y2="{Y(y)}" stroke="{RULE}"/>')
for x in range(1, N + 1):
    for y in range(1, M + 1):
        if A[x - 1] == B[y - 1]:
            o.append(f'<line x1="{X(x - 1)}" y1="{Y(y - 1)}" x2="{X(x)}" y2="{Y(y)}" stroke="{MUTED}" stroke-dasharray="3 3"/>')
inside = lambda p: 0 <= p[0] <= N and 0 <= p[1] <= M
for (d, k, start, end, fk) in steps:
    if d > 0:
        px = history[d - 1][fk]; prev = (px, px - fk)
        if inside(prev) and inside(start):
            o.append(f'<line x1="{X(prev[0])}" y1="{Y(prev[1])}" x2="{X(start[0])}" y2="{Y(start[1])}" stroke="{LINE}" stroke-width="1.6" stroke-opacity="0.55"/>')
    if end != start and inside(end):
        o.append(f'<line x1="{X(start[0])}" y1="{Y(start[1])}" x2="{X(end[0])}" y2="{Y(end[1])}" stroke="{GOAL}" stroke-width="3" stroke-opacity="0.45"/>')
o.append('<path d="M' + 'L'.join(f'{X(x)} {Y(y)}' for x, y in pts) + f'" fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>')
for (d, k, start, end, fk) in steps:
    if inside(end):
        o.append(f'<circle cx="{X(end[0])}" cy="{Y(end[1])}" r="9" fill="{PAPER}" stroke="{GOAL}" stroke-width="1.4"/>')
        o.append(f'<text x="{X(end[0])}" y="{Y(end[1]) + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="{GOAL}">{d}</text>')
fig.text(GX, Y(M) + 30, 'Circles: the furthest point of each D-path, labelled with D.', halo=False)
fig.text(GX, Y(M) + 48, 'Green: snakes. Rust: the one edit before each snake.', halo=False)
fig.text(GX, Y(M) + 66, 'Black: the shortest edit script, ' + ' '.join(s.replace('  ', '=').replace(' ', '') for s in script(A, B, pts)) + '.', halo=False)
fig.save(out + '/snakes.svg')
