# Figures for the Trust Region Policy Optimization page, from the cliff world.
# This is the Python port of assets/gridworld.js: the same world, the same
# seeded walks (mulberry32), the same estimates and the same two updates, so
# that the plain pictures show what the movable ones compute.
#
# cliff.svg: the opening picture, one telling frame. The Walker knows the long
#   way round; after the first ten walks, Bold has trusted the map everywhere
#   and its next walks run into the fog and off the cliff, while Careful has
#   changed a little and its walks stay where the map is clear. assets/cliff.js
#   is its moving version.
# run.svg: vanilla policy gradient against TRPO on the same world with the same
#   walks per iteration, the exact return eta of each policy and the mean KL of
#   each update. assets/run.js is its moving version, with sliders.
#
# Usage: python3 tools/figures/trpo-gridworld.py ../find-peace-in-math/papers/trust-region-policy-optimization/assets
# With --check it prints the numbers that the scripts' captions show.
import math, sys
from plot import *

# ---- The world: 4 x 12 cells, the start S at the bottom left, the goal G at
# the bottom right, the cliff between them. Moves up, right, down, left.
ROWS, COLS = 4, 12
CELLS = ROWS * COLS
START, GOAL = 36, 47
GAMMA = 0.95
MOVES = ((-1, 0), (0, 1), (1, 0), (0, -1))
HORIZON = 100  # a walk stops after this many steps (0.95^100 < 0.006)
POW = [1.0]    # gamma^t by repeated products, as in gridworld.js
for _ in range(HORIZON): POW.append(POW[-1] * GAMMA)

def cliff(s): return s // COLS == 3 and 1 <= s % COLS <= 10
def ends(s): return cliff(s) or s == GOAL
LIVE = [s for s in range(CELLS) if not ends(s)]

def step(s, a):
    r, c = divmod(s, COLS)
    r2, c2 = r + MOVES[a][0], c + MOVES[a][1]
    if not (0 <= r2 < ROWS and 0 <= c2 < COLS): r2, c2 = r, c
    s2 = r2 * COLS + c2
    return s2, (-100.0 if cliff(s2) else -1.0)

# ---- The settings of the story (see the note at the top of gridworld.js).
HABIT = 4.0    # the start: logit 4 on the long way round, 0 elsewhere
WALKS = 10     # walks per round
DELTA = 0.01   # Careful: mean KL of one update at most this
BOLD = 6.0     # Bold: add 6 to the logit of the best-looking move in every walked cell
BACKTRACK = 10 # halvings in Careful's line search
SEED = 92

def habit(s):
    """the long way round: up the left side, along the top, down the right side"""
    r, c = divmod(s, COLS)
    if c == COLS - 1: return 2
    if r == 0: return 1
    if c == 0: return 0
    return None

def start_theta():
    return [[HABIT if a == habit(s) else 0.0 for a in range(4)] for s in range(CELLS)]

def mulberry32(seed):
    a = seed & 0xffffffff
    def next_():
        nonlocal a
        a = (a + 0x6d2b79f5) & 0xffffffff
        t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xffffffff
        t = (t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xffffffff)) & 0xffffffff)) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296
    return next_

def logsoftmax(row):
    m = max(row)
    z = math.log(math.exp(row[0] - m) + math.exp(row[1] - m) + math.exp(row[2] - m) + math.exp(row[3] - m))
    return [v - m - z for v in row]

def policy(theta): return [[math.exp(v) for v in logsoftmax(row)] for row in theta]

def solve(A, b):
    """Gaussian elimination with partial pivoting, in the same order as gridworld.js"""
    n = len(b)
    M = [A[i][:] + [b[i]] for i in range(n)]
    for k in range(n):
        p = k
        for i in range(k + 1, n):
            if abs(M[i][k]) > abs(M[p][k]): p = i
        M[k], M[p] = M[p], M[k]
        for i in range(k + 1, n):
            f = M[i][k] / M[k][k]
            if f != 0.0:
                for j in range(k, n + 1): M[i][j] -= f * M[k][j]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        acc = M[i][n]
        for j in range(i + 1, n): acc -= M[i][j] * x[j]
        x[i] = acc / M[i][i]
    return x

def evaluate(pi):
    """V, Q, A, the discounted visits rho and eta = V(S), exactly"""
    n = len(LIVE); index = {s: i for i, s in enumerate(LIVE)}
    M = [[0.0] * n for _ in range(n)]; b = [0.0] * n
    for i, s in enumerate(LIVE):
        M[i][i] += 1.0
        for a in range(4):
            s2, r = step(s, a)
            b[i] += pi[s][a] * r
            if not ends(s2): M[i][index[s2]] -= GAMMA * pi[s][a]
    v = solve(M, b)
    e = [0.0] * n; e[index[START]] = 1.0
    u = solve([[M[j][i] for j in range(n)] for i in range(n)], e)
    V = [0.0] * CELLS; rho = [0.0] * CELLS
    for i, s in enumerate(LIVE): V[s] = v[i]; rho[s] = u[i]
    Q = [[0.0] * 4 for _ in range(CELLS)]
    for s in LIVE:
        for a in range(4):
            s2, r = step(s, a); Q[s][a] = r + GAMMA * V[s2]
    A = [[Q[s][a] - V[s] for a in range(4)] for s in range(CELLS)]
    return dict(V=V, Q=Q, A=A, rho=rho, eta=V[START])

def sample(pi, rng, k=WALKS):
    """k walks from S; each is its cells, its moves and how it ended"""
    walks = []
    for _ in range(k):
        s = START; cells = [s]; moves = []; rewards = []
        while len(moves) < HORIZON:
            u = rng(); a = 0; acc = pi[s][0]
            while a < 3 and u >= acc: a += 1; acc += pi[s][a]
            s, r = step(s, a)
            moves.append(a); rewards.append(r); cells.append(s)
            if ends(s): break
        walks.append(dict(cells=cells, moves=moves, rewards=rewards, end='goal' if s == GOAL else 'cliff' if cliff(s) else 'tired'))
    return walks

def estimate(pi, walks):
    """The Mapmaker's map from the walks: Monte-Carlo returns, each cell's mean
    return as its baseline, advantages per visit, the visit counts (the fog),
    and the map itself, x[s][a], which is also the natural-gradient direction."""
    visits = []
    for w in walks:
        G = 0.0; back = []
        for t in range(len(w['moves']) - 1, -1, -1):
            G = w['rewards'][t] + GAMMA * G
            back.append((w['cells'][t], w['moves'][t], t, G))
        visits += back[::-1]
    n = [0] * CELLS; nsa = [[0] * 4 for _ in range(CELLS)]; total = [0.0] * CELLS
    for s, a, t, G in visits: n[s] += 1; nsa[s][a] += 1; total[s] += G
    base = [total[s] / n[s] if n[s] else 0.0 for s in range(CELLS)]
    visits = [(s, a, POW[t], G - base[s]) for s, a, t, G in visits]  # weight gamma^t, as in rho
    W = 0.0
    for v in visits: W += v[2]
    Ws = [0.0] * CELLS; g = [[0.0] * 4 for _ in range(CELLS)]
    for s, a, w, adv in visits:
        Ws[s] += w
        for b in range(4): g[s][b] += w * ((1.0 if b == a else 0.0) - pi[s][b]) * adv / W
    # F is block diagonal: (Ws/W)(diag pi - pi pi^T) per cell, so F x = g is solved cell by cell
    x = [[(g[s][b] / ((Ws[s] / W) * pi[s][b]) if Ws[s] > 0 and pi[s][b] > 0 else 0.0) for b in range(4)] for s in range(CELLS)]
    xFx = 0.0
    for s in range(CELLS):
        m2 = 0.0; m1 = 0.0
        for b in range(4): m2 += pi[s][b] * x[s][b] * x[s][b]; m1 += pi[s][b] * x[s][b]
        xFx += (Ws[s] / W) * (m2 - m1 * m1)
    return dict(visits=visits, W=W, n=n, nsa=nsa, g=g, x=x, xFx=xFx)

def check(theta, theta2, est):
    """the sampled surrogate gain and the sampled mean KL of a new policy"""
    old = [logsoftmax(row) for row in theta]; new = [logsoftmax(row) for row in theta2]
    gain = 0.0; div = 0.0
    for s, a, w, adv in est['visits']:
        gain += w * (math.exp(new[s][a] - old[s][a]) - 1.0) * adv / est['W']
        k = 0.0
        for b in range(4): k += math.exp(old[s][b]) * (old[s][b] - new[s][b])
        div += w * k / est['W']
    return gain, div

def careful(theta, pi, est, delta=DELTA):
    """TRPO: the natural-gradient step scaled to the edge of the trust region, then halved until it helps"""
    if est['xFx'] <= 0: return theta, dict(beta=0.0, kl=0.0, tries=0)
    beta = math.sqrt(2 * delta / est['xFx'])
    for tries in range(BACKTRACK):
        theta2 = [[theta[s][a] + beta * est['x'][s][a] for a in range(4)] for s in range(CELLS)]
        gain, div = check(theta, theta2, est)
        if gain > 0 and div <= delta: return theta2, dict(beta=beta, kl=div, tries=tries)
        beta *= 0.5
    return theta, dict(beta=0.0, kl=0.0, tries=BACKTRACK)

def bold(theta, pi, est):
    """trust the map everywhere: in every cell where two or more moves were
    tried, however few times, make the best-looking one much more likely"""
    theta2 = [row[:] for row in theta]
    for s in range(CELLS):
        tried = [a for a in range(4) if est['nsa'][s][a] > 0]
        if len(tried) < 2: continue
        best = tried[0]
        for a in tried[1:]:
            if est['x'][s][a] > est['x'][s][best]: best = a
        theta2[s][best] += BOLD
    _, div = check(theta, theta2, est)
    return theta2, dict(kl=div)

def vanilla(theta, pi, est, rate):
    """vanilla policy gradient: a fixed step along the ordinary gradient"""
    theta2 = [[theta[s][a] + rate * est['g'][s][a] for a in range(4)] for s in range(CELLS)]
    _, div = check(theta, theta2, est)
    return theta2, dict(kl=div)

def run(kind, rounds, seed=SEED, delta=DELTA, rate=None, keep=False):
    """rounds of: walk, map, update. Each round keeps the exact eta of the policy that walked."""
    rng = mulberry32(seed); theta = start_theta(); out = []
    for k in range(rounds + 1):
        pi = policy(theta); truth = evaluate(pi)
        row = dict(eta=truth['eta'])
        if keep: row.update(pi=pi, truth=truth)
        if k < rounds:
            walks = sample(pi, rng); est = estimate(pi, walks)
            if kind == 'careful': theta, info = careful(theta, pi, est, delta)
            elif kind == 'bold': theta, info = bold(theta, pi, est)
            else: theta, info = vanilla(theta, pi, est, rate)
            row.update(info)
            if keep: row.update(walks=walks, est=est)
        out.append(row)
    return out

def best():
    V = [0.0] * CELLS
    for _ in range(2000):
        V = [0.0 if ends(s) else max(r + GAMMA * V[s2] for s2, r in (step(s, a) for a in range(4))) for s in range(CELLS)]
    return V[START]

# ---- Drawing. Raw colours here are the site tokens converted to sRGB
# (an <img> cannot read CSS variables).
WALKER = '#6f4045'   # --color-reinforcement-ink
MAPPER = '#245175'   # --color-machine-ink
ORANGE = '#cf7b26'   # --color-plot-orange
RED = '#c34f4b'      # --color-plot-red
FOG = '#e7eae0'      # --color-surface mixed with --color-rule
CLIFF = '#f2d8d7'    # --color-plot-red, soft
GOALS = '#cbd8d1'    # --color-accent, soft
PAPERY = '#faf8ee'   # --color-paper

def fog_of(n): return 0.92 * max(0.0, 1 - n / 8) ** 1.4

def blocky(o, cx, y, u, body, tool, flip=False):
    """the characters of cliff.js"""
    d = -1 if flip else 1
    def block(x, w, top, h, fill=body):
        x0 = cx + (x * u if not flip else -(x + w) * u)
        o.append(f'<rect x="{x0:.1f}" y="{y - top * u:.1f}" width="{w * u:.1f}" height="{h * u:.1f}" fill="{fill}"/>')
    block(-4.5, 9, 7, 5); block(-5.5, 1, 5, 2); block(4.5, 1, 5, 2)
    for leg in (-3.5, -1.5, 0.5, 2.5): block(leg, 1, 2, 2)
    block(-2.1, 1, 6, 2, INK); block(1.9, 1, 6, 2, INK)
    if tool == 'stick':
        block(-3.5, 7, 8, 1, INK); block(-1.5, 5, 9, 1, INK); block(6.6, 0.8, 7.5, 7.5, MUTED)
    else:
        block(-4.5, 9, 8.6, 0.8, INK); block(-2.5, 5, 9.6, 1, INK)
        block(-9.6, 4.6, 6.6, 4.4, PAPERY); block(-9.2, 1.2, 6.2, 1, MAPPER); block(-7.8, 1.2, 4.8, 1, RED); block(-6.4, 1.2, 6.2, 1, MAPPER)

def cliff_svg(fname, bold_rows, careful_rows):
    W, H, U, X0, Y0 = 520, 392, 38, 32, 120
    fig = Figure(W, H, 'The cliff world: a grid of 4 by 12 cells with the start at the bottom left, the goal at the bottom right and the cliff between them. The Mapmaker’s map from ten walks is clear along the long way round and foggy near the cliff. Orange footprints: Bold trusted the map everywhere and its walks run along the edge into the fog and fall off the cliff. Dark footprints: Careful changed its habits a little and its walks stay on the clear path to the goal.')
    o = fig.o
    o.append('<defs><filter id="fog" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="4.3"/></filter>'
             f'<clipPath id="grid"><rect x="{X0}" y="{Y0}" width="{COLS * U}" height="{ROWS * U}"/></clipPath></defs>')
    est = bold_rows[0]['est']
    def xy(s): return X0 + (s % COLS) * U, Y0 + (s // COLS) * U
    def mid(s): x, y = xy(s); return x + U / 2, y + U / 2
    for s in range(CELLS):
        x, y = xy(s)
        o.append(f'<rect x="{x}" y="{y}" width="{U}" height="{U}" fill="{CLIFF if cliff(s) else GOALS if s == GOAL else PAPER}"/>')
    for s in LIVE:
        x, y = xy(s); cx, cy = mid(s)
        corners = (((x + 1, y + 1), (x + U - 1, y + 1)), ((x + U - 1, y + 1), (x + U - 1, y + U - 1)), ((x + U - 1, y + U - 1), (x + 1, y + U - 1)), ((x + 1, y + U - 1), (x + 1, y + 1)))
        for a, (p, q) in enumerate(corners):
            v = est['x'][s][a] if est['nsa'][s][a] > 0 else 0.0
            if abs(v) > 0.05:
                o.append(f'<path d="M{cx} {cy}L{p[0]} {p[1]}L{q[0]} {q[1]}Z" fill="{MAPPER if v >= 0 else RED}" fill-opacity="{0.1 + 0.42 * min(1, abs(v) / 12):.2f}"/>')
    o.append('<g filter="url(#fog)" clip-path="url(#grid)">')
    for s in LIVE:
        x, y = xy(s)
        o.append(f'<rect x="{x - 2}" y="{y - 2}" width="{U + 4}" height="{U + 4}" fill="{FOG}" fill-opacity="{fog_of(est["n"][s]):.2f}"/>')
    o.append('</g>')
    for c in range(COLS + 1): o.append(f'<line x1="{X0 + c * U}" y1="{Y0}" x2="{X0 + c * U}" y2="{Y0 + ROWS * U}" stroke="{RULE}"/>')
    for r in range(ROWS + 1): o.append(f'<line x1="{X0}" y1="{Y0 + r * U}" x2="{X0 + COLS * U}" y2="{Y0 + r * U}" stroke="{RULE}"/>')
    sx, sy = xy(START); gx, gy = xy(GOAL)
    fig.text(sx + 5, sy + 15, 'S', fill=INK, weight=600, halo=False, size=14)
    fig.text(gx + U / 2, gy + U / 2 + 6, 'G', anchor='middle', fill=GOAL, weight=700, halo=False, size=17)
    fig.text(X0 + 8.5 * U, Y0 + 3.5 * U + 5, 'the cliff', anchor='middle', fill=RED, halo=False, size=14)
    def trail(walks, col):
        for i, w in enumerate(walks):
            ox, oy = ((i % 5) - 2) * 2.5, (i // 5 - 0.5) * 3.0
            pts = 'L'.join(f'{mid(s)[0] + ox:.1f} {mid(s)[1] + oy:.1f}' for s in w['cells'])
            o.append(f'<path d="M{pts}" fill="none" stroke="{col}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 6.2" opacity="0.6"/>')
            if w['end'] == 'cliff':
                cx, cy = mid(w['cells'][-1]); cx += ox * 2.4; cy += oy * 1.6
                o.append(f'<path d="M{cx - 4:.1f} {cy - 4:.1f}L{cx + 4:.1f} {cy + 4:.1f}M{cx + 4:.1f} {cy - 4:.1f}L{cx - 4:.1f} {cy + 4:.1f}" stroke="{RED}" stroke-width="2" stroke-linecap="round"/>')
    bold_walks, careful_walks = bold_rows[1]['walks'], careful_rows[1]['walks']
    trail(careful_walks, WALKER); trail(bold_walks, ORANGE)
    # the characters, with what the Mapmaker says
    blocky(o, 52, 98, 4.6, WALKER, 'stick')
    fig.text(96, 76, 'The Walker', fill=WALKER, weight=600, halo=False, size=15); fig.text(96, 95, 'its habits', halo=False, size=14)
    blocky(o, W - 52, 98, 4.6, MAPPER, 'map', flip=True)
    fig.text(W - 88, 76, 'The Mapmaker', anchor='end', fill=MAPPER, weight=600, halo=False, size=15); fig.text(W - 88, 95, 'its map', anchor='end', halo=False, size=14)
    o.append(f'<rect x="{W - 300}" y="8" width="288" height="34" rx="12" fill="{PAPERY}" stroke="{MAPPER}"/>')
    fig.text(W - 156, 30, 'Away from your footprints, my map is fog.', anchor='middle', fill=INK, halo=False, size=13)
    # what each walker did after one change of habits
    nb, nc = sum(w['end'] == 'cliff' for w in bold_walks), sum(w['end'] == 'goal' for w in careful_walks)
    y = Y0 + ROWS * U + 30
    for col, text in ((ORANGE, f'Bold trusts the map in the fog: {nb} of 10 walks fall'), (WALKER, f'Careful changes a little: {nc} of 10 walks reach G')):
        o.append(f'<line x1="{X0}" y1="{y - 5}" x2="{X0 + 22}" y2="{y - 5}" stroke="{col}" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="0.1 6.2"/>')
        fig.text(X0 + 32, y, text, fill=INK, halo=False, size=14); y += 24
    y += 6
    x = X0
    for fill, op, text in ((MAPPER, 0.45, 'looked better'), (RED, 0.4, 'looked worse'), (FOG, 1, 'fog: few footprints')):
        o.append(f'<rect x="{x}" y="{y - 11}" width="14" height="11" fill="{fill}" fill-opacity="{op}"/>')
        fig.text(x + 20, y, text, halo=False, size=13); x += 20 + 8 * len(text) + 18
    fig.save(fname)
    return nb, nc

def run_svg(fname, pg, trpo, delta, rate):
    W, H, N = 340, 346, len(pg) - 1
    fig = Figure(W, H, f'Top: the exact return eta of each policy over {N} iterations, for TRPO with delta {delta} and for vanilla policy gradient with step size {rate}, from the same start with ten walks per iteration. Bottom: the mean KL of each update on a log scale, with delta dashed.')
    o = fig.o
    top = Plot(fig, (44, 36, 326, 150), (0, N), (-35, -8))
    low = Plot(fig, (44, 196, 326, 292), (0, N), (-6, 1))
    fig.title('η of each policy, computed exactly', x=12, y=18)
    for v in (-30, -20, -10):
        o.append(f'<line x1="44" x2="326" y1="{top.Y(v):.1f}" y2="{top.Y(v):.1f}" stroke="{RULE}" stroke-width="0.8"/>')
        fig.text(38, top.Y(v) + 4, f'−{-v}', anchor='end', halo=False)
    b, s0 = best(), pg[0]['eta']
    top.hline(b, col=MUTED, dash='2 4', width=1); fig.text(326, top.Y(b) - 4, f'best path, −{-b:.1f}', anchor='end')
    top.hline(s0, col=MUTED, dash='2 4', width=1); fig.text(326, top.Y(s0) + 13, f'start, −{-s0:.1f}', anchor='end')
    for rows, col in ((pg, ORANGE), (trpo, WALKER)):
        top.curve([(k, max(-35.0, r['eta'])) for k, r in enumerate(rows)], col, width=2)
    fig.text(12, 196 - 16, 'KL of each update, log scale; δ dashed', fill=INK, weight=600, size=13, halo=False)
    sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'
    for e in (-6, -4, -2, 0):
        o.append(f'<line x1="44" x2="326" y1="{low.Y(e):.1f}" y2="{low.Y(e):.1f}" stroke="{RULE}" stroke-width="0.8"/>')
        fig.text(38, low.Y(e) + 4, '1' if e == 0 else '10⁻' + sup[-e], anchor='end', halo=False)
    low.hline(math.log10(delta), col=WALKER, dash='5 4', width=1.3)
    for rows, col, hollow in ((pg, ORANGE, True), (trpo, WALKER, False)):
        for k, r in enumerate(rows[:-1]):
            y = max(-6.0, min(1.0, math.log10(max(r['kl'], 1e-9))))
            fill = PAPER if hollow else col
            o.append(f'<circle cx="{low.X(k + 0.5):.1f}" cy="{low.Y(y):.1f}" r="{2.6 if hollow else 2.8}" fill="{fill}" stroke="{col if hollow else "none"}" stroke-width="1.4"/>')
    for k in (0, 10, 20, 30): fig.text(low.X(k), 292 + 16, str(k), anchor='middle', halo=False)
    fig.text(185, 292 + 30 - 2, 'iteration', anchor='middle', halo=False)
    x = 12
    for col, text in ((WALKER, f'TRPO, \u03b4 = {delta}'), (ORANGE, f'vanilla policy gradient, \u03b1 = {rate}')):
        o.append(f'<line x1="{x}" y1="337" x2="{x + 18}" y2="337" stroke="{col}" stroke-width="2"/>')
        fig.text(x + 24, 341, text, halo=False); x += 24 + 5.6 * len(text) + 14
    fig.save(fname)

if __name__ == '__main__':
    if '--check' in sys.argv:
        B = run('bold', 2, keep=True); Cr = run('careful', 16)
        print('start', B[0]['eta'], 'bold', [r['eta'] for r in B], 'bold kl', B[0]['kl'])
        print('careful', [round(r['eta'], 3) for r in Cr]); print('best', best())
        sys.exit()
    out = sys.argv[1]
    bold_rows = run('bold', 2, keep=True)
    careful_rows = run('careful', 2, keep=True)
    nb, nc = cliff_svg(out + '/cliff.svg', bold_rows, careful_rows)
    pg = run('vanilla', 30, rate=30); trpo = run('careful', 30, delta=DELTA)
    run_svg(out + '/run.svg', pg, trpo, DELTA, 30)
    print(f'cliff.svg: Bold {bold_rows[0]["eta"]:.2f} -> {bold_rows[1]["eta"]:.2f} ({nb} of 10 fall); Careful -> {careful_rows[1]["eta"]:.2f} ({nc} of 10 reach G)')
    print(f'run.svg: TRPO last {trpo[-1]["eta"]:.2f}, PG last {pg[-1]["eta"]:.2f}')
