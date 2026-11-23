# Figures for the Proximal Policy Optimization page, from the cliff world of
# the TRPO page. This is the Python port of the PPO page's assets/gridworld.js
# (itself a copy of the TRPO page's, with the PPO update added): the same
# world, the same seeded walks (mulberry32), the same estimates and the same
# updates, so that the plain pictures show what the movable ones compute.
#
# leash.svg: the opening picture, one telling frame. The same ten walks are
#   reworked for ten passes, without and with the clip; the score after each
#   pass; and the next ten walks of each (orange: no leash, they fall; blue:
#   the leash, they reach the goal). assets/leash.js is its moving version.
# clip.svg: the paper's Figure 1. One term of L^CLIP as a function of the
#   ratio r, for A > 0 and A < 0, with the unclipped r A and the flat part
#   shaded. assets/clip.js is its moving version (drag r, choose epsilon).
# run.svg: PPO with and without the clip (K epochs per batch) and TRPO for
#   reference, 30 iterations on the cliff: the exact eta, the mean KL of each
#   update, the share of ratios outside [1 - eps, 1 + eps], and the spread of
#   the ratios epoch by epoch in the first iteration. assets/run.js is its
#   moving version, with eps and K.
#
# Usage: python3 tools/figures/ppo.py ../find-peace-in-math/papers/proximal-policy-optimization/assets
# With --check it prints the numbers the captions show; with --sweep, how
# typical the opening's story is over seeds 1 to 100.
import math, os, re, sys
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

# ---- The settings (see the notes in gridworld.js).
HABIT = 4.0    # the start: logit 4 on the long way round, 0 elsewhere
WALKS = 10     # walks per round
DELTA = 0.01   # TRPO's Careful: mean KL of one update at most this
BACKTRACK = 10 # halvings in Careful's line search
SEED = 34      # PPO.seed
RATE = 3.0     # alpha, the step of one epoch
EPOCHS = 10    # K
EPS = 0.2      # epsilon, the clip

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
    """V and eta = V(S), exactly, by a linear solve over the 37 cells where a walk can be"""
    n = len(LIVE); index = {s: i for i, s in enumerate(LIVE)}
    M = [[0.0] * n for _ in range(n)]; b = [0.0] * n
    for i, s in enumerate(LIVE):
        M[i][i] += 1.0
        for a in range(4):
            s2, r = step(s, a)
            b[i] += pi[s][a] * r
            if not ends(s2): M[i][index[s2]] -= GAMMA * pi[s][a]
    v = solve(M, b)
    V = [0.0] * CELLS
    for i, s in enumerate(LIVE): V[s] = v[i]
    return dict(V=V, eta=V[START])

def eta_of(theta): return evaluate(policy(theta))['eta']

def sample(pi, rng, k=WALKS):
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
    """the Mapmaker's map: Monte-Carlo returns, each cell's mean return as its
    baseline, visits (s, a, gamma^t, advantage), counts, the gradient g and the
    natural-gradient direction x (the map's shading)"""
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
    visits = [(s, a, POW[t], G - base[s]) for s, a, t, G in visits]
    W = 0.0
    for v in visits: W += v[2]
    Ws = [0.0] * CELLS; g = [[0.0] * 4 for _ in range(CELLS)]
    for s, a, w, adv in visits:
        Ws[s] += w
        for b in range(4): g[s][b] += w * ((1.0 if b == a else 0.0) - pi[s][b]) * adv / W
    x = [[(g[s][b] / ((Ws[s] / W) * pi[s][b]) if Ws[s] > 0 and pi[s][b] > 0 else 0.0) for b in range(4)] for s in range(CELLS)]
    xFx = 0.0
    for s in range(CELLS):
        m2 = 0.0; m1 = 0.0
        for b in range(4): m2 += pi[s][b] * x[s][b] * x[s][b]; m1 += pi[s][b] * x[s][b]
        xFx += (Ws[s] / W) * (m2 - m1 * m1)
    return dict(visits=visits, W=W, n=n, nsa=nsa, g=g, x=x, xFx=xFx)

def check(theta, theta2, est):
    """the sampled surrogate gain and the sampled mean KL of new logits"""
    old = [logsoftmax(row) for row in theta]; new = [logsoftmax(row) for row in theta2]
    gain = 0.0; div = 0.0
    for s, a, w, adv in est['visits']:
        gain += w * (math.exp(new[s][a] - old[s][a]) - 1.0) * adv / est['W']
        k = 0.0
        for b in range(4): k += math.exp(old[s][b]) * (old[s][b] - new[s][b])
        div += w * k / est['W']
    return gain, div

def careful(theta, est, delta=DELTA):
    """TRPO, for reference"""
    if est['xFx'] <= 0: return dict(theta=theta, kl=0.0)
    beta = math.sqrt(2 * delta / est['xFx'])
    for _ in range(BACKTRACK):
        theta2 = [[theta[s][a] + beta * est['x'][s][a] for a in range(4)] for s in range(CELLS)]
        gain, div = check(theta, theta2, est)
        if gain > 0 and div <= delta: return dict(theta=theta2, kl=div)
        beta *= 0.5
    return dict(theta=theta, kl=0.0)

def clipped(r, adv, eps): return (adv > 0 and r > 1 + eps) or (adv < 0 and r < 1 - eps)

def ratios(theta, theta2, est, eps=EPS):
    old = [logsoftmax(row) for row in theta]; new = [logsoftmax(row) for row in theta2]
    r = [math.exp(new[s][a] - old[s][a]) for s, a, _, _ in est['visits']]
    out = sum(1 for v in r if v < 1 - eps or v > 1 + eps)
    return dict(ratios=r, outside=out / len(r), rmin=min(r), rmax=max(r))

def ppo(theta, est, eps=EPS, epochs=EPOCHS, rate=RATE, clip=True, keep=False):
    """K epochs of full-batch gradient ascent on the sampled L^CLIP (or, without the clip, L^CPI)"""
    old = [logsoftmax(row) for row in theta]
    th = [row[:] for row in theta]; kept = []
    for _ in range(epochs):
        cur = [logsoftmax(row) for row in th]
        grad = [[0.0] * 4 for _ in range(CELLS)]
        for s, a, w, adv in est['visits']:
            r = math.exp(cur[s][a] - old[s][a])
            if clip and clipped(r, adv, eps): continue
            c = w * adv * r / est['W']
            for b in range(4): grad[s][b] += c * ((1.0 if b == a else 0.0) - math.exp(cur[s][b]))
        th = [[v + rate * grad[s][b] for b, v in enumerate(row)] for s, row in enumerate(th)]
        if keep: kept.append(th)
    out = dict(theta=th, kl=check(theta, th, est)[1], epochs=kept if keep else None)
    out.update(ratios(theta, th, est, eps))
    return out

def run(kind, rounds, seed=SEED, eps=EPS, epochs=EPOCHS, rate=RATE, delta=DELTA, keep=False):
    """rounds of walk, map, update; each row has the exact eta of the policy that walked"""
    rng = mulberry32(seed); theta = start_theta(); out = []
    for k in range(rounds + 1):
        pi = policy(theta)
        row = dict(eta=evaluate(pi)['eta'])
        if keep: row.update(theta=theta, pi=pi)
        if k < rounds:
            walks = sample(pi, rng); est = estimate(pi, walks)
            nxt = careful(theta, est, delta) if kind == 'careful' else ppo(theta, est, eps, epochs, rate, kind == 'clip', keep)
            theta = nxt['theta']; row['kl'] = nxt['kl']
            for key in ('outside', 'rmin', 'rmax'):
                if key in nxt: row[key] = nxt[key]
            if keep: row.update(walks=walks, est=est, epochs=nxt.get('epochs'), ratios=nxt.get('ratios'))
        out.append(row)
    return out

def best():
    V = [0.0] * CELLS
    for _ in range(2000):
        V = [0.0 if ends(s) else max(r + GAMMA * V[s2] for s2, r in (step(s, a) for a in range(4))) for s in range(CELLS)]
    return V[START]

def bars(est, pi):
    """the opening's bars: in each walked cell, the tried move the map liked
    best, if it looked better than usual and was not already the habit"""
    out = []
    for s in range(CELLS):
        best_a = -1
        for a in range(4):
            if est['nsa'][s][a] and est['x'][s][a] > 0.05 and pi[s][a] < 0.5 and (best_a < 0 or est['x'][s][a] > est['x'][s][best_a]): best_a = a
        if best_a >= 0: out.append((s, best_a))
    return out

def opening(seed=SEED):
    """the numbers of the opening: the first walks, the passes of both acts, the next walks, 16 clipped rounds and Careful's"""
    rows = {kind: run(kind, 1, seed=seed, keep=True) for kind in ('noclip', 'clip')}
    theta0, est = rows['clip'][0]['theta'], rows['clip'][0]['est']
    pi0 = rows['clip'][0]['pi']
    passes = {kind: [rows[kind][0]['eta']] + [eta_of(th) for th in rows[kind][0]['epochs']] for kind in rows}
    ratio = {kind: [[math.exp(logsoftmax(th[s])[a]) / pi0[s][a] for s, a in bars(est, pi0)] for th in rows[kind][0]['epochs']] for kind in rows}
    # the next ten walks of each, from the same random stream
    nxt = {}
    for kind in rows:
        r2 = run(kind, 2, seed=seed, keep=True)
        nxt[kind] = r2[1]['walks']
    return dict(rows=rows, passes=passes, ratio=ratio, bars=bars(est, pi0), next=nxt, est=est, pi0=pi0,
                clip16=run('clip', 16, seed=seed), careful16=run('careful', 16, seed=seed))

def sweep(seeds=range(1, 101), eps=EPS, epochs=EPOCHS, rate=RATE):
    """how typical the opening is: one batch from the long way round, and 16 clipped rounds"""
    res = dict(n=0, nc_worse=0, nc_crash=0, c_better=0, c_worse1=0, c_up16=0, c_rise_all=0, both=[], k1_worse=0,
               c16=[], car16=[], nc16=[], car_up16=0, car_rise_all=0)
    for seed in seeds:
        nc = run('noclip', 1, seed=seed, eps=eps, epochs=epochs, rate=rate)
        c = run('clip', 16, seed=seed, eps=eps, epochs=epochs, rate=rate)
        k1 = run('clip', 1, seed=seed, eps=eps, epochs=1, rate=rate)
        car = run('careful', 16, seed=seed)
        d0, d1 = nc[1]['eta'] - nc[0]['eta'], c[1]['eta'] - c[0]['eta']
        res['n'] += 1
        res['nc_worse'] += d0 < 0; res['nc_crash'] += d0 < -8
        res['c_better'] += d1 > 0; res['c_worse1'] += d1 < -1
        res['k1_worse'] += k1[1]['eta'] < k1[0]['eta']
        res['c_up16'] += c[16]['eta'] > c[0]['eta']
        res['c_rise_all'] += all(c[k]['eta'] > c[k - 1]['eta'] for k in range(1, 17))
        res['car_up16'] += car[16]['eta'] > car[0]['eta']
        res['car_rise_all'] += all(car[k]['eta'] > car[k - 1]['eta'] for k in range(1, 17))
        res['c16'].append(c[16]['eta']); res['car16'].append(car[16]['eta'])
        if d0 < -8 and d1 > 0: res['both'].append(seed)
    return res

# ---- Drawing. Colours are the site's tokens converted to sRGB (an <img>
# cannot read CSS variables), as in trpo-argument.py.
def oklch_hex(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s_ = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
           -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
           -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_)
    enc = lambda x: 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
    return '#' + ''.join(f'{round(255 * min(1, max(0, enc(x)))):02x}' for x in rgb)
TOKENS = {}
for name, L, C, h in re.findall(r'--color-([\w-]+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tokens.css')).read()):
    TOKENS[name] = oklch_hex(float(L) / 100, float(C), float(h))
def mixed(a, b, t):
    """t of colour a and 1 - t of b, in sRGB (close enough for a soft fill)"""
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(t * x + (1 - t) * y):02x}' for x, y in zip(pa, pb))
WALKER = TOKENS['reinforcement-ink']; MAPPER = TOKENS['machine-ink']
FREE = TOKENS['plot-orange']; LEASH = TOKENS['plot-blue']; RED = TOKENS['plot-red']
INK_, MUTED_, RULE_, FIGURE, SURFACE, PAPERY, ACCENT = (TOKENS[k] for k in ('ink', 'muted', 'rule', 'figure', 'surface', 'paper', 'accent'))
FOG = mixed(SURFACE, RULE_, 0.45)
CLIFF_SOFT = mixed(RED, FIGURE, 0.22)
GOAL_SOFT = mixed(ACCENT, FIGURE, 0.24)

def fog_of(n): return 0.92 * max(0.0, 1 - n / 8) ** 1.4

def blocky(o, cx, y, u, body, tool, flip=False):
    """the characters of leash.js (and the TRPO page's cliff.js)"""
    def block(x, w, top, h, fill=body):
        x0 = cx + (x * u if not flip else -(x + w) * u)
        o.append(f'<rect x="{x0:.1f}" y="{y - top * u:.1f}" width="{w * u:.1f}" height="{h * u:.1f}" fill="{fill}"/>')
    block(-4.5, 9, 7, 5); block(-5.5, 1, 5, 2); block(4.5, 1, 5, 2)
    for leg in (-3.5, -1.5, 0.5, 2.5): block(leg, 1, 2, 2)
    block(-2.1, 1, 6, 2, INK_); block(1.9, 1, 6, 2, INK_)
    if tool == 'stick':
        block(-3.5, 7, 8, 1, INK_); block(-1.5, 5, 9, 1, INK_); block(6.6, 0.8, 7.5, 7.5, MUTED_)
    else:
        block(-4.5, 9, 8.6, 0.8, INK_); block(-2.5, 5, 9.6, 1, INK_)
        block(-9.6, 4.6, 6.6, 4.4, PAPERY); block(-9.2, 1.2, 6.2, 1, MAPPER); block(-7.8, 1.2, 4.8, 1, RED); block(-6.4, 1.2, 6.2, 1, MAPPER)

def minus(v, d=2): return f'{v:.{d}f}'.replace('-', '−')

def leash_svg(fname, O):
    """the opening, one frame: the first map, the next walks of both acts, and the score after each pass"""
    W, H, U, X0, Y0 = 520, 512, 38, 32, 120
    nf = sum(w['end'] == 'cliff' for w in O['next']['noclip']); ng = sum(w['end'] == 'goal' for w in O['next']['clip'])
    p_no, p_le = O['passes']['noclip'], O['passes']['clip']
    fig = Figure(W, H, f'The cliff world: a grid of 4 by 12 cells with the start at the bottom left, the goal at the bottom right and the cliff between them. The Mapmaker’s map from ten walks is clear along the long way round and foggy elsewhere. The Walker goes over the same ten walks ten times. Orange footprints, no leash: its next walks step down from the top row into the fog and {nf} of 10 fall off the cliff. Blue footprints, the leash: each move stops being pushed once it is 20% more likely than when the walks were taken, and {ng} of 10 next walks reach the goal. Below, the exact score after each pass: both rise from {minus(p_no[0])} to {minus(p_no[1])} after the first pass; without the leash the score then falls to {minus(p_no[-1])}, with it it stays at {minus(p_le[-1])}.')
    o = fig.o
    o.append('<defs><filter id="fog" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="4.3"/></filter>'
             f'<clipPath id="grid"><rect x="{X0}" y="{Y0}" width="{COLS * U}" height="{ROWS * U}"/></clipPath></defs>')
    est = O['est']
    def xy(s): return X0 + (s % COLS) * U, Y0 + (s // COLS) * U
    def mid(s): x, y = xy(s); return x + U / 2, y + U / 2
    for s in range(CELLS):
        x, y = xy(s)
        o.append(f'<rect x="{x}" y="{y}" width="{U}" height="{U}" fill="{CLIFF_SOFT if cliff(s) else GOAL_SOFT if s == GOAL else FIGURE}"/>')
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
    for c in range(COLS + 1): o.append(f'<line x1="{X0 + c * U}" y1="{Y0}" x2="{X0 + c * U}" y2="{Y0 + ROWS * U}" stroke="{RULE_}"/>')
    for r in range(ROWS + 1): o.append(f'<line x1="{X0}" y1="{Y0 + r * U}" x2="{X0 + COLS * U}" y2="{Y0 + r * U}" stroke="{RULE_}"/>')
    sx, sy = xy(START); gx, gy = xy(GOAL)
    fig.text(sx + 5, sy + 15, 'S', fill=INK_, weight=600, halo=False, size=14)
    fig.text(gx + U / 2, gy + U / 2 + 6, 'G', anchor='middle', fill=ACCENT, weight=700, halo=False, size=17)
    fig.text(X0 + 6 * U, Y0 + 3.5 * U + 5, 'the cliff', anchor='middle', fill=RED, halo=False, size=14)
    def trail(walks, col):
        for i, w in enumerate(walks):
            ox, oy = ((i % 5) - 2) * 2.5, (i // 5 - 0.5) * 3.0
            pts = 'L'.join(f'{mid(s)[0] + ox:.1f} {mid(s)[1] + oy:.1f}' for s in w['cells'])
            o.append(f'<path d="M{pts}" fill="none" stroke="{col}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 6.2" opacity="0.65"/>')
            if w['end'] == 'cliff':
                cx, cy = mid(w['cells'][-1]); cx += ox * 2.4; cy += oy * 1.6
                o.append(f'<path d="M{cx - 4:.1f} {cy - 4:.1f}L{cx + 4:.1f} {cy + 4:.1f}M{cx + 4:.1f} {cy - 4:.1f}L{cx - 4:.1f} {cy + 4:.1f}" stroke="{RED}" stroke-width="2" stroke-linecap="round"/>')
    trail(O['next']['clip'], LEASH); trail(O['next']['noclip'], FREE)
    blocky(o, 52, 98, 4.6, WALKER, 'stick')
    fig.text(96, 76, 'The Walker', fill=WALKER, weight=600, halo=False, size=15); fig.text(96, 95, 'its habits', halo=False, size=14)
    blocky(o, W - 52, 98, 4.6, MAPPER, 'map', flip=True)
    fig.text(W - 88, 76, 'The Mapmaker', anchor='end', fill=MAPPER, weight=600, halo=False, size=15); fig.text(W - 88, 95, 'its map', anchor='end', halo=False, size=14)
    o.append(f'<rect x="{W - 318}" y="8" width="306" height="34" rx="12" fill="{PAPERY}" stroke="{MAPPER}"/>')
    fig.text(W - 165, 30, 'The same ten walks, ten passes. Leash or not?', anchor='middle', fill=INK_, halo=False, size=13)
    # what each did after ten passes
    y = Y0 + ROWS * U + 28
    for col, text in ((FREE, f'No leash: {nf} of the next 10 walks fall'), (LEASH, f'Leash (±20%): {ng} of the next 10 walks reach G')):
        o.append(f'<line x1="{X0}" y1="{y - 5}" x2="{X0 + 22}" y2="{y - 5}" stroke="{col}" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="0.1 6.2"/>')
        fig.text(X0 + 32, y, text, fill=INK_, halo=False, size=14); y += 22
    # the score after each pass
    top, bottom = y + 18, y + 104
    pl = Plot(fig, (X0 + 40, top, X0 + 300, bottom), (0, EPOCHS), (-42, -12))
    fig.text(X0, top - 10, 'Score after each pass over the same ten walks', fill=INK_, weight=600, size=13, halo=False)
    for v in (-40, -30, -20):
        o.append(f'<line x1="{pl.X(0):.1f}" x2="{pl.X(EPOCHS):.1f}" y1="{pl.Y(v):.1f}" y2="{pl.Y(v):.1f}" stroke="{RULE_}" stroke-width="0.8"/>')
        fig.text(pl.X(0) - 6, pl.Y(v) + 4, minus(v, 0), anchor='end', halo=False)
    pl.hline(p_no[0], col=MUTED_, dash='2 4', width=1)
    fig.text(pl.X(EPOCHS), pl.Y(p_no[0]) + 13, 'start', anchor='end', halo=False)
    pl.curve([(k, v) for k, v in enumerate(p_no)], FREE, width=2.2)
    pl.curve([(k, v) for k, v in enumerate(p_le)], LEASH, width=2.2)
    for k in (0, 5, 10): fig.text(pl.X(k), bottom + 16, str(k), anchor='middle', halo=False)
    fig.text(pl.X(EPOCHS / 2), bottom + 30, 'pass', anchor='middle', halo=False)
    fig.text(pl.X(EPOCHS) + 8, pl.Y(p_le[-1]) + 4, f'leash {minus(p_le[-1])}', fill=LEASH, halo=False, size=13)
    fig.text(pl.X(EPOCHS) + 8, pl.Y(p_no[-1]) + 4, f'no leash {minus(p_no[-1])}', fill=FREE, halo=False, size=13)
    x = X0
    yk = H - 8
    for fill, op, text in ((MAPPER, 0.45, 'looked better'), (RED, 0.4, 'looked worse'), (FOG, 1, 'fog: few footprints')):
        o.append(f'<rect x="{x}" y="{yk - 11}" width="14" height="11" fill="{fill}" fill-opacity="{op}"/>')
        fig.text(x + 20, yk, text, halo=False, size=13); x += 20 + 7.4 * len(text) + 18
    fig.save(fname)

def clip_svg(fname, eps=EPS):
    """the paper's Figure 1: one term of L^CLIP against r, for A > 0 and A < 0"""
    W, H = 360, 270
    fig = Figure(W, H, f'One term of the clipped objective against the ratio r from 0 to 2, with epsilon = {eps}. Left, advantage positive: the dashed orange line r A rises steadily; the solid blue clipped term follows it up to r = 1 + epsilon and is flat beyond, where the shaded region marks a slope of 0. Right, advantage negative: the clipped term is flat below r = 1 − epsilon and follows r A above it. Both lines meet at r = 1 with the same slope.')
    o = fig.o
    o.append(f'<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="{SURFACE}"/><line x1="0" y1="0" x2="0" y2="6" stroke="{RULE_}" stroke-width="1.5"/></pattern></defs>')
    fig.title('One term of the objective, against r', x=12, y=18)
    Y0, Y1 = 60, 200
    for adv, x0, x1, yr, name in ((1, 36, 172, (-0.25, 2.1), 'Â &gt; 0 (looked better)'), (-1, 212, 348, (-2.1, 0.25), 'Â &lt; 0 (looked worse)')):
        p = Plot(fig, (x0, Y0, x1, Y1), (0, 2), yr)
        lo, hi = 1 - eps, 1 + eps
        f0, f1_ = (hi, 2) if adv > 0 else (0, lo)
        o.append(f'<rect x="{p.X(lo):.1f}" y="{Y0}" width="{p.X(hi) - p.X(lo):.1f}" height="{Y1 - Y0}" fill="{LEASH}" fill-opacity="0.07"/>')
        o.append(f'<rect x="{p.X(f0):.1f}" y="{Y0}" width="{p.X(f1_) - p.X(f0):.1f}" height="{Y1 - Y0}" fill="url(#hatch)"/>')
        # A < 0: the zero line runs along the top, so the name sits under the flat part instead
        fig.text((p.X(f0) + p.X(f1_)) / 2, Y0 + 12 if adv > 0 else p.Y(lo * adv) + 16, 'flat', anchor='middle', halo=False, size=11)
        o.append(f'<line x1="{p.X(1):.1f}" x2="{p.X(1):.1f}" y1="{Y0}" y2="{Y1}" stroke="{RULE_}"/>')
        o.append(f'<line x1="{x0}" x2="{x1}" y1="{p.Y(0):.1f}" y2="{p.Y(0):.1f}" stroke="{MUTED_}" stroke-width="1.2"/>')
        for v in (lo, hi): o.append(f'<line x1="{p.X(v):.1f}" x2="{p.X(v):.1f}" y1="{Y0}" y2="{Y1}" stroke="{LEASH}" stroke-dasharray="3 3"/>')
        p.curve([(0, 0), (2, 2 * adv)], FREE, width=1.8, dash='6 4')
        def term(r): return min(r * adv, max(lo, min(hi, r)) * adv)
        p.curve([(r, term(r)) for r in (0, lo, hi, 2)], LEASH, width=2.6)
        o.append(f'<circle cx="{p.X(1):.1f}" cy="{p.Y(adv):.1f}" r="5.5" fill="{FIGURE}" stroke="{INK_}" stroke-width="1.5"/>')
        fig.text(x0, 38, name, fill=INK_, halo=False)
        fig.text(p.X(lo) - 2, Y0 - 5, '1−ε', anchor='end', fill=LEASH, halo=False, size=11)
        fig.text(p.X(hi) + 2, Y0 - 5, '1+ε', fill=LEASH, halo=False, size=11)
        for v in (0, 1, 2): fig.text(p.X(v), Y1 + 14, str(v), anchor='middle', halo=False)
        fig.text((x0 + x1) / 2, Y1 + 30, 'the ratio r', anchor='middle', halo=False)
    y = H - 26; x = 12
    for col, text, dash in ((LEASH, 'min(r Â, clip(r) Â)', None), (FREE, 'r Â, unclipped', '6 4')):
        o.append(f'<line x1="{x}" y1="{y - 4}" x2="{x + 18}" y2="{y - 4}" stroke="{col}" stroke-width="2"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
        fig.text(x + 24, y, text, halo=False); x += 24 + 6.2 * len(text) + 14
    y = H - 8; x = 12
    o.append(f'<rect x="{x}" y="{y - 10}" width="14" height="10" fill="url(#hatch)" stroke="{RULE_}"/>')
    fig.text(x + 20, y, f'flat: slope 0, no push (ε = {eps})', halo=False)
    fig.save(fname)

def spread(kind, eps=EPS, epochs=EPOCHS):
    """iteration 1, epoch by epoch: the lowest and highest ratio and the share outside"""
    row = run(kind, 1, eps=eps, epochs=epochs, keep=True)[0]
    out = [dict(lo=1.0, hi=1.0, out=0.0)]
    for th in row['epochs']:
        r = ratios(row['theta'], th, row['est'], eps)
        out.append(dict(lo=r['rmin'], hi=r['rmax'], out=r['outside']))
    return out

def run_svg(fname, R, N):
    """the computed run: eta, KL, share outside, and iteration 1's ratios epoch by epoch"""
    W, H = 340, 552
    c, f, t = R['clip'], R['noclip'], R['careful']
    sc, sf = R['spread']['clip'], R['spread']['noclip']
    fig = Figure(W, H, f'Thirty iterations on the cliff world for PPO with the clip (epsilon {EPS}, {EPOCHS} epochs of step {RATE:g} per batch), PPO without the clip, and TRPO with delta {DELTA}, from the same start and seed. Top: the exact return eta; with the clip it rises from {minus(c[0]["eta"])} to {minus(c[-1]["eta"])}, without it it falls to {minus(min(r["eta"] for r in f))} after the first update and recovers, TRPO ends at {minus(t[-1]["eta"])}. Second: the mean KL of each update on a log scale; the clipped updates reach {max(r["kl"] for r in c[:-1]):.3f}, above TRPO’s delta, and the unclipped ones {max(r["kl"] for r in f[:-1]):.1f}. Third: the share of ratios outside the band after the epochs, up to {max(r["outside"] for r in c[:-1]):.0%} with the clip and {max(r["outside"] for r in f[:-1]):.0%} without. Bottom: in iteration 1, the lowest and highest ratio after each epoch on a log scale; with the clip they end at {sc[-1]["lo"]:.3f} and {sc[-1]["hi"]:.2f}, outside the shaded band, without it at {sf[-1]["lo"]:.3f} and {sf[-1]["hi"]:.0f}.')
    o = fig.o
    X0, X1 = 44, 326
    def X(k): return X0 + k / N * (X1 - X0)
    def level(y, label):
        o.append(f'<line x1="{X0}" x2="{X1}" y1="{y:.1f}" y2="{y:.1f}" stroke="{RULE_}" stroke-width="0.8"/>')
        fig.text(X0 - 6, y + 4, label, anchor='end', halo=False)
    def title(y, text): fig.text(12, y, text, fill=INK_, weight=600, size=13, halo=False)
    sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'
    def power(e): return '10' + ('⁻' if e < 0 else '') + ''.join(sup[int(d)] for d in str(abs(e)))
    # eta
    ETA, LO, HI = (36, 128), -40, -10
    def Y(v): return ETA[1] - (max(LO, min(HI, v)) - LO) / (HI - LO) * (ETA[1] - ETA[0])
    title(18, 'η of each policy, computed exactly')
    for v in (-40, -30, -20, -10): level(Y(v), minus(v, 0))
    s0 = c[0]['eta']
    o.append(f'<line x1="{X0}" x2="{X1}" y1="{Y(s0):.1f}" y2="{Y(s0):.1f}" stroke="{MUTED_}" stroke-dasharray="2 4"/>')
    fig.text(X1, Y(s0) + 13, f'start, {minus(s0)}', anchor='end', halo=False)
    for rows, col, w, dash in ((t, MUTED_, 1.6, '5 3'), (f, FREE, 2, None), (c, LEASH, 2, None)):
        d = 'M' + 'L'.join(f'{X(k):.1f} {Y(r["eta"]):.1f}' for k, r in enumerate(rows))
        o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linejoin="round"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
    # KL
    KLP, KLO, KHI = (170, 236), -6, 1
    def KY(kl): return KLP[1] - (max(KLO, min(KHI, math.log10(max(kl, 1e-12)))) - KLO) / (KHI - KLO) * (KLP[1] - KLP[0])
    title(KLP[0] - 14, 'Mean KL of each update, log scale')
    for e in (-4, -2, 0): level(KY(10 ** e), '1' if e == 0 else power(e))
    fig.text(X0 - 6, KY(10 ** KLO) + 4, '≤10⁻⁶', anchor='end', halo=False)
    o.append(f'<line x1="{X0}" x2="{X1}" y1="{KY(DELTA):.1f}" y2="{KY(DELTA):.1f}" stroke="{MUTED_}" stroke-width="1.2" stroke-dasharray="5 3"/>')
    for rows, col, n in ((t, MUTED_, 0), (f, FREE, 1), (c, LEASH, 2)):
        for k, r in enumerate(rows[:-1]):
            if n == 1: o.append(f'<circle cx="{X(k + 0.5):.1f}" cy="{KY(r["kl"]):.1f}" r="2.6" fill="{FIGURE}" stroke="{col}" stroke-width="1.4"/>')
            else: o.append(f'<circle cx="{X(k + 0.5):.1f}" cy="{KY(r["kl"]):.1f}" r="{1.8 if n == 0 else 2.8}" fill="{col}"' + (' opacity="0.7"' if n == 0 else '') + '/>')
    # the limit's name on the title line, clear of the dots: a dashed swatch, then delta
    o.append(f'<line x1="{X1 - 70}" x2="{X1 - 52}" y1="{KLP[0] - 18}" y2="{KLP[0] - 18}" stroke="{MUTED_}" stroke-width="1.2" stroke-dasharray="5 3"/>')
    fig.text(X1, KLP[0] - 14, f'δ = {DELTA}', anchor='end', halo=False)
    # share outside
    OUT = (272, 318)
    def OY(v): return OUT[1] - v * (OUT[1] - OUT[0])
    title(OUT[0] - 14, f'Share of ratios outside [{1 - EPS:g}, {1 + EPS:g}] after the epochs')
    for v, lab in ((0, '0'), (0.5, '½'), (1, '1')): level(OY(v), lab)
    for rows, col, dx in ((f, FREE, 1.6), (c, LEASH, -1.6)):
        for k, r in enumerate(rows[:-1]):
            o.append(f'<line x1="{X(k + 0.5) + dx:.1f}" x2="{X(k + 0.5) + dx:.1f}" y1="{OY(0):.1f}" y2="{OY(r["outside"]):.1f}" stroke="{col}" stroke-width="2.4"/>')
    for k in (0, 10, 20, 30): fig.text(X(k), OUT[1] + 16, str(k), anchor='middle', halo=False)
    fig.text((X0 + X1) / 2, OUT[1] + 30, 'iteration', anchor='middle', halo=False)
    # iteration 1, epoch by epoch
    SP, RLO, RHI = (386, 476), -3, 2
    def RY(r): return SP[1] - (max(RLO, min(RHI, math.log10(max(r, 1e-12)))) - RLO) / (RHI - RLO) * (SP[1] - SP[0])
    def EX(k): return X0 + k / EPOCHS * (X1 - X0)
    title(SP[0] - 16, 'Iteration 1: lowest and highest ratio, by epoch')
    o.append(f'<rect x="{X0}" y="{RY(1 + EPS):.1f}" width="{X1 - X0}" height="{RY(1 - EPS) - RY(1 + EPS):.1f}" fill="{LEASH}" fill-opacity="0.14"/>')
    for e in (-3, -2, -1, 0, 1, 2): level(RY(10 ** e), {0: '1', 1: '10', 2: '100'}.get(e, power(e)))
    fig.text(X1 - 4, RY(1 - EPS) + 12, f'the band, 1 ± {EPS:g}', anchor='end', fill=LEASH, size=11, halo=False)
    for rows, col in ((sf, FREE), (sc, LEASH)):
        for side in ('lo', 'hi'):
            d = 'M' + 'L'.join(f'{EX(k):.1f} {RY(r[side]):.1f}' for k, r in enumerate(rows))
            o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="2" stroke-linejoin="round"/>')
    for k in (0, 5, 10): fig.text(EX(k), SP[1] + 16, str(k), anchor='middle', halo=False)
    fig.text((X0 + X1) / 2, SP[1] + 30, 'epoch', anchor='middle', halo=False)
    x = 12; y = H - 12
    for col, text, dash in ((LEASH, 'PPO, clip', None), (FREE, 'PPO, no clip', None), (MUTED_, f'TRPO, δ = {DELTA}', '5 3')):
        o.append(f'<line x1="{x}" y1="{y - 4}" x2="{x + 18}" y2="{y - 4}" stroke="{col}" stroke-width="2"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
        fig.text(x + 24, y, text, halo=False); x += 24 + 6.2 * len(text) + 14
    fig.save(fname)

def runs(N=30):
    return dict(clip=run('clip', N), noclip=run('noclip', N), careful=run('careful', N),
                spread=dict(clip=spread('clip'), noclip=spread('noclip')))

def numbers(O, R):
    """the numbers the captions and the text quote"""
    nx = O['next']; c16 = O['clip16']; car = O['careful16']
    cnt = lambda ws, e: sum(w['end'] == e for w in ws)
    out = []
    out.append(f"settings: seed {SEED}, alpha {RATE:g}, K {EPOCHS}, eps {EPS}, ten walks per round, start logit {HABIT:g} on the long way round")
    out.append(f"start eta {O['passes']['clip'][0]:.4f}; first walks: {cnt(O['rows']['clip'][0]['walks'], 'goal')} goal, {cnt(O['rows']['clip'][0]['walks'], 'cliff')} cliff")
    out.append('passes, no clip: ' + ' '.join(f'{v:.2f}' for v in O['passes']['noclip']))
    out.append('passes, clip:    ' + ' '.join(f'{v:.2f}' for v in O['passes']['clip']))
    out.append(f"next walks: no clip {cnt(nx['noclip'], 'goal')} goal / {cnt(nx['noclip'], 'cliff')} cliff; clip {cnt(nx['clip'], 'goal')} goal / {cnt(nx['clip'], 'cliff')} cliff")
    out.append('bars (cell, move): ' + ', '.join(f"({s},{'URDL'[a]})" for s, a in O['bars']))
    out.append('bar ratios after 10 passes, no clip: ' + ', '.join(f'{v:.2f}' for v in O['ratio']['noclip'][-1]))
    out.append('bar ratios after 10 passes, clip:    ' + ', '.join(f'{v:.2f}' for v in O['ratio']['clip'][-1]))
    out.append('KL of round 1: no clip %.4f, clip %.4f' % (O['rows']['noclip'][0]['kl'], O['rows']['clip'][0]['kl']))
    out.append('clip, 16 rounds: ' + ' '.join(f"{r['eta']:.2f}" for r in c16))
    out.append('careful, 16 rounds: ' + ' '.join(f"{r['eta']:.2f}" for r in car))
    for key in ('clip', 'noclip', 'careful'):
        rows = R[key]; et = [r['eta'] for r in rows]; st = rows[:-1]
        worst = max(et[k - 1] - et[k] for k in range(1, len(et)))
        falls = sum(et[k] < et[k - 1] - 1e-9 for k in range(1, len(et)))
        line = f"run {key}: last {et[-1]:.2f}, low {min(et):.2f}, worst drop {worst:.2f}, falls {falls}, max KL {max(r['kl'] for r in st):.4f}"
        if key != 'careful': line += f", max outside {max(r['outside'] for r in st):.3f}, ratios {min(r['rmin'] for r in st):.2e} .. {max(r['rmax'] for r in st):.2f}"
        out.append(line)
    for key in ('clip', 'noclip'):
        sp = R['spread'][key]
        out.append(f"iteration 1, {key}: lowest/highest after each epoch: " + ' '.join(f"{r['lo']:.3f}/{r['hi']:.2f}" for r in sp) + f"; outside after K: {sp[-1]['out']:.3f}")
    return '\n'.join(out)

if __name__ == '__main__':
    if '--sweep' in sys.argv:
        import statistics as st
        r = sweep()
        print({k: v for k, v in r.items() if not isinstance(v, list)})
        print('both stories:', r['both'])
        print(f"mean eta after 16 rounds: clip {st.mean(r['c16']):.2f}, careful {st.mean(r['car16']):.2f}")
        sys.exit()
    O = opening(); R = runs()
    if '--check' in sys.argv:
        print(numbers(O, R)); sys.exit()
    out = sys.argv[1]
    leash_svg(out + '/leash.svg', O)
    clip_svg(out + '/clip.svg')
    run_svg(out + '/run.svg', R, 30)
    print(numbers(O, R))
