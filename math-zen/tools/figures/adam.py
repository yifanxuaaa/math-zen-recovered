# Figures and numbers for the Adam paper reading.
#
# The landscape is the Training series' long valley f(z) = 1/2 zᵀAz with
# A = diag(1, 25) (kappa = 25), started at z0 = (-4, 1), and the same valley
# turned by 30 degrees, A = R diag(1, 25) Rᵀ, with the start turned too,
# z0 = R (-4, 1). Noisy gradients are g = grad f + xi, xi ~ N(0, sigma²/B I) with
# sigma = 4 and B = 16, drawn once from a fixed seed (mulberry32 and Box-Muller,
# the same in race.js) and shared by every noisy method.
#   idea.svg          the opening: a character walks the floor of the valley
#   weights.svg       bias correction: the weights of m_t, and the weight left on m_0 = 0
#   start.svg         m_t and sqrt(v_t) against their corrected versions for a constant gradient
#   race.svg          the six methods on the long valley, exact gradients, and their loss
#   race-turned.svg   the same on the turned valley
# race.js runs the same six methods; its numbers are the ones printed here.
#
# Step sizes: GD keeps the series' 0.07 and SGD the same. The others take the
# value from the grid 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2 (momentum also
# beta in 0.5, 0.9) with the lowest mean f over the first 200 steps on the long
# valley with exact gradients, except Adam: it takes RMSProp's eta (0.2), so that
# the two differ only by momentum and the bias correction. Its own best, 0.5,
# gets lower sooner but swings out of the picture past x = 1 (printed below).
# Adam keeps its defaults beta1 = 0.9,
# beta2 = 0.999, eps = 1e-8; RMSProp uses alpha = 0.9 and sigma_0 = |g_0| as in
# the Adaptive Learning Rates note; AdaGrad and RMSProp add eps = 1e-8.
import math, sys
from plot import *
from characters import character

GREEN = '#318454'; RED = '#c34f4b'; BLUE = '#3275b4'; VIOLET = '#7c61a8'; ORANGE = '#cf7b26'
C, S = math.cos(math.pi / 6), math.sin(math.pi / 6)
EPS = 1e-8; N = 200; SEED = 2014; SIGMA = 4; BATCH = 16
GRID = (0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2)
NAMES = {'gd': 'GD', 'sgd': 'SGD', 'mom': 'Momentum', 'adagrad': 'AdaGrad', 'rms': 'RMSProp', 'adam': 'Adam'}
COLOURS = {'gd': MUTED, 'sgd': ORANGE, 'mom': BLUE, 'adagrad': VIOLET, 'rms': RED, 'adam': GREEN}
ORDER = ('gd', 'sgd', 'mom', 'adagrad', 'rms', 'adam')

def valley(turned, scale=1.0):
    if not turned: return ((scale, 0.0), (0.0, 25.0 * scale)), (-4.0, 1.0)
    A = ((C * C + 25 * S * S, C * S * (1 - 25)), (C * S * (1 - 25), S * S + 25 * C * C))
    return tuple(tuple(scale * a for a in row) for row in A), (-4 * C - S, -4 * S + C)
def grad(A, z): return (A[0][0] * z[0] + A[0][1] * z[1], A[1][0] * z[0] + A[1][1] * z[1])
def f(A, z): g = grad(A, z); return 0.5 * (z[0] * g[0] + z[1] * g[1])

def mulberry32(a):
    """the same 32-bit generator as race.js"""
    def r():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xffffffff; t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xffffffff
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xffffffff)) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296
    return r
def noise(n=N, seed=SEED, sd=SIGMA / math.sqrt(BATCH)):
    r = mulberry32(seed); out = []
    for _ in range(n):
        u1 = 1 - r(); u2 = r(); m = sd * math.sqrt(-2 * math.log(u1))
        out.append((m * math.cos(2 * math.pi * u2), m * math.sin(2 * math.pi * u2)))
    return out
XI = noise()

def run(method, eta, turned, noisy=False, beta=0.9, scale=1.0, correct=True, n=N):
    """the points z_0 .. z_n and the step of each coordinate divided by eta"""
    A, z = valley(turned, scale); z = list(z); a = [0.0, 0.0]; b = [0.0, 0.0]; path = [tuple(z)]; moves = []
    for t in range(1, n + 1):
        g = grad(A, z)
        if noisy or method == 'sgd': g = (g[0] + XI[t - 1][0], g[1] + XI[t - 1][1])
        d = [0.0, 0.0]
        for i in range(2):
            if method in ('gd', 'sgd'): d[i] = g[i]
            elif method == 'mom': a[i] = beta * a[i] + g[i]; d[i] = a[i]
            elif method == 'adagrad': a[i] += g[i] ** 2; d[i] = g[i] / (math.sqrt(a[i]) + EPS)
            elif method == 'rms':
                a[i] = g[i] ** 2 if t == 1 else 0.9 * a[i] + 0.1 * g[i] ** 2; d[i] = g[i] / (math.sqrt(a[i]) + EPS)
            else:
                a[i] = 0.9 * a[i] + 0.1 * g[i]; b[i] = 0.999 * b[i] + 0.001 * g[i] ** 2
                m, v = (a[i] / (1 - 0.9 ** t), b[i] / (1 - 0.999 ** t)) if correct else (a[i], b[i])
                d[i] = m / (math.sqrt(v) + EPS)
        z = [z[0] - eta * d[0], z[1] - eta * d[1]]; moves.append(d); path.append(tuple(z))
    return path, moves

def mean_f(A, path): return sum(f(A, z) for z in path[1:]) / (len(path) - 1)
def first_below(A, path, level=1e-2): return next((k for k, z in enumerate(path) if f(A, z) < level), None)
def stays_below(A, path, level=1e-2):
    k = len(path)
    while k > 0 and f(A, path[k - 1]) < level: k -= 1
    return k if k < len(path) else None

# --- the step sizes ----------------------------------------------------------------
LONG, _ = valley(False)
PICK = {'gd': (0.07, None), 'sgd': (0.07, None)}
for m in ('mom', 'adagrad', 'rms', 'adam'):
    scores = []
    for beta in ((0.5, 0.9) if m == 'mom' else (None,)):
        for e in GRID:
            try: scores.append((mean_f(LONG, run(m, e, False, beta=beta or 0.9)[0]), e, beta))
            except OverflowError: pass
    best = min(scores); PICK[m] = (best[1], best[2])
    if m == 'adam':
        PICK[m] = (PICK['rms'][0], None)
        p = run('adam', best[1], False)[0]
        print(f'adam     grid best eta = {best[1]} (mean f {best[0]:.3g}, largest x {max(z[0] for z in p):.2f}); the race uses eta = {PICK[m][0]} (mean f {mean_f(LONG, run("adam", PICK[m][0], False)[0]):.3g})')
        continue
    print(f'{m:8s} best of grid by mean f over 200 steps: eta = {best[1]}' + (f', beta = {best[2]}' if best[2] else '') + f'  (mean f {best[0]:.3g})')
def race(m, turned, noisy):
    eta, beta = PICK[m]; return run(m, eta, turned, noisy=noisy, beta=beta or 0.9)

# --- the numbers in the page ---------------------------------------------------------
for turned in (False, True):
    A, _ = valley(turned)
    for noisy in (False, True):
        cells = []
        for m in ORDER:
            p, _ = race(m, turned, noisy)
            cells.append(f'{NAMES[m]}: first<0.01 {first_below(A, p)}, stays from {stays_below(A, p)}, mean f 101-200 {sum(f(A, z) for z in p[101:]) / 100:.2g}')
        print('turned' if turned else 'long  ', 'noisy' if noisy else 'exact', ' | '.join(cells))
for m in ('adam', 'rms'):
    for noisy in (False, True):
        mv = race(m, False, noisy)[1]
        print(f'{NAMES[m]:8s} {"noisy" if noisy else "exact"}: mean |step|/eta over steps 101-200, long valley: x {sum(abs(d[0]) for d in mv[100:]) / 100:.2f}, y {sum(abs(d[1]) for d in mv[100:]) / 100:.2f}')
big = max(abs(d) for turned in (False, True) for noisy in (False, True) for mv in race('adam', turned, noisy)[1] for d in mv)
print(f'largest Adam step over eta in the race: {big:.2f}   bound for the sparsest case (1-b1)/sqrt(1-b2) = {0.1 / math.sqrt(0.001):.2f}')
p1, _ = run('adam', PICK['adam'][0], False); p100, _ = run('adam', PICK['adam'][0], False, scale=100)
print('Adam with f scaled by 100: largest difference of the path', max(max(abs(a - b) for a, b in zip(u, v)) for u, v in zip(p1, p100)))
pg, _ = run('gd', 0.07, False, scale=100, n=5); print('GD with f scaled by 100, eta 0.07: |z| after 5 steps', f'{math.hypot(*pg[-1]):.3g}')
for t in (1, 10, 100, 1000): print(f'uncorrected step for a constant gradient at t = {t}: (1-b1^t)/sqrt(1-b2^t) = {(1 - 0.9 ** t) / math.sqrt(1 - 0.999 ** t):.2f}')
print('first step with only m corrected: 1/sqrt(1-b2) =', f'{1 / math.sqrt(0.001):.1f}', '; only v corrected: 1-b1 =', 0.1)
pu, _ = run('adam', PICK['adam'][0], False, correct=False)
print('Adam without bias correction, long valley: first f<0.01', first_below(LONG, pu), ' mean f', f'{mean_f(LONG, pu):.3g}', ' first step', tuple(round(v - w, 3) for v, w in zip(pu[1], pu[0])))
print('weights at t = 10: sum', f'{1 - 0.9 ** 10:.3f}', ' left on m_0:', f'{0.9 ** 10:.3f}')

# --- idea.svg: the opening -----------------------------------------------------------
def ellipse_pts(cx, cy, rx, ry, n=120): return [(cx + rx * math.cos(t), cy + ry * math.sin(t)) for t in grid(0, 2 * math.pi, n)]
def idea(fname):
    fig = Figure(440, 250, 'A long valley seen from above. A grey path zigzags from wall to wall: one step size for every direction. A green path runs calmly along the floor to the lowest point, where a small green character stands with a magnifying glass. Two notes beside it read: which way have I been going, and how steep is each direction, usually.')
    o = fig.o
    p = Plot(fig, (10, 30, 430, 170), (-5.2, 1.2), (-1.07, 1.07))
    for k in (1, 2, 3, 4, 5, 6): p.curve(ellipse_pts(0, 0, k, k / 5), RULE, width=1.1)
    gd, _ = run('gd', 0.07, False, n=60); p.curve(gd, MUTED, width=1.5)
    # a gentler step than the race's 0.2, which dips far below the floor and swings past the
    # minimum under the character: with eta = 0.1 Adam curves down, runs along the floor and stops
    ad, _ = run('adam', 0.1, False, n=150); p.curve(ad, GREEN, width=2.6)
    p.dot(-4, 1, col=PAPER, r=4.5)
    p.dot(0, 0, col=GREEN, r=3.5)
    character(o, p.X(0.62), p.Y(0) - 6, 4.2, GREEN, 'lens', -1, 1)
    fig.title('Adam on a long valley')
    fig.text(p.X(-3.7), p.Y(-0.98) + 2, 'one step size for all: from wall to wall', fill=MUTED, halo=False)
    for x, text, under in ((14, 'Which way was I going?', 'keeps going that way'), (226, 'How steep, in each direction?', 'small steps where it is steep')):
        o.append(f'<rect x="{x}" y="{184}" width="{200}" height="26" rx="13" fill="{PAPER}" stroke="{GREEN}" stroke-width="1.2"/>')
        fig.text(x + 100, 201, text, anchor='middle', fill=INK, halo=False)
        fig.text(x + 100, 232, under, anchor='middle', halo=False)
    fig.save(fname)

# --- weights.svg and start.svg: bias correction ----------------------------------------
def weights(fname):
    t = 10
    fig = Figure(340, 260, 'The weights of the moving average m_10 with beta1 = 0.9: ten bars on the gradients g_1 to g_10 that grow towards the newest and add up to 1 minus 0.9 to the tenth, about 0.65. A dashed bar on m_0 = 0 carries the remaining 0.35.')
    p = Plot(fig, (40, 40, 328, 206), (-0.7, t + 0.7), (0, 0.4))
    for y in (0.1, 0.2, 0.3, 0.4): p.hline(y, col=RULE, dash='', width=0.8)
    p.axis(at=0, yticks=(0, 0.1, 0.2, 0.3, 0.4), yaxis=-0.7, fmt='{:g}')
    w = 0.34
    x0 = p.X(0 - w); x1 = p.X(0 + w)
    fig.o.append(f'<rect x="{x0:.1f}" y="{p.Y(0.9 ** t):.1f}" width="{x1 - x0:.1f}" height="{p.Y(0) - p.Y(0.9 ** t):.1f}" fill="none" stroke="{LINE}" stroke-width="1.4" stroke-dasharray="4 3"/>')
    for i in range(1, t + 1):
        h = 0.1 * 0.9 ** (t - i)
        fig.o.append(f'<rect x="{p.X(i - w):.1f}" y="{p.Y(h):.1f}" width="{p.X(i + w) - p.X(i - w):.1f}" height="{p.Y(0) - p.Y(h):.1f}" fill="{GOAL}"/>')
    for i in range(0, t + 1): fig.text(p.X(i), p.Y(0) + 16, 'm₀' if i == 0 else f'g{"".join("₀₁₂₃₄₅₆₇₈₉"[int(c)] for c in str(i))}', anchor='middle', halo=False, size=11)
    p.label(0, 0.9 ** t, f'β₁¹⁰ = {0.9 ** t:.2f} on m₀ = 0', dx=-8, dy=-8, fill=LINE, weight=600)
    p.label(t, 0.1, f'1 − β₁¹⁰ = {1 - 0.9 ** t:.2f} in all', dx=6, dy=-14, anchor='end', fill=GOAL, weight=600)
    fig.title('The weights of m₁₀, β₁ = 0.9')
    fig.text(12, 250, 'Together they add up to 1; the gradients get only 0.65', halo=False)
    fig.save(fname)

def start(fname):
    fig = Figure(340, 260, 'For a constant gradient g = 1: the corrected estimates are 1 from the first step. The uncorrected m_t climbs from 0.1 to 1 within about 30 steps, and the uncorrected square root of v_t is still below 0.25 after 60 steps.')
    p = Plot(fig, (40, 40, 328, 206), (0, 60), (0, 1.1))
    for y in (0.25, 0.5, 0.75, 1): p.hline(y, col=RULE, dash='', width=0.8)
    p.axis(at=0, xticks=(0, 20, 40, 60), yticks=(0, 0.5, 1), yaxis=0, fmt='{:g}')
    ts = range(1, 61)
    p.curve([(t, 1) for t in ts], GOAL, width=2.4)
    p.curve([(t, 1 - 0.9 ** t) for t in ts], LINE, width=1.8)
    p.curve([(t, math.sqrt(1 - 0.999 ** t)) for t in ts], LINE, width=1.8, dash='5 4')
    p.label(60, 1, 'm̂ₜ and √v̂ₜ', dx=0, dy=-8, anchor='end', fill=GOAL, weight=600)
    p.label(22, 1 - 0.9 ** 22, 'mₜ', dx=0, dy=18, fill=LINE, weight=600)
    p.label(60, math.sqrt(1 - 0.999 ** 60), '√vₜ', dx=0, dy=-8, anchor='end', fill=LINE, weight=600)
    p.label(60, 0, 'step t', dy=30, anchor='end', halo=False)
    fig.title('A constant gradient g = 1')
    fig.text(12, 250, 'Uncorrected, m starts low and √v lower still', halo=False)
    fig.save(fname)

# --- race.svg and race-turned.svg ---------------------------------------------------------
BOX = (12, 30, 328, 30 + 3.2 * 316 / 6)          # 6 x 3.2 units at 52.7 pixels per unit, as in the note
VIEW = {False: (-5, 1, -1.6, 1.6), True: (-5, 1, -2.6, 0.6)}
LEVELS = (0.5, 1, 2, 3, 4, 5, 6)
INSET = (52, 232, 328, 316)                       # the loss panel: steps 0..200, log10 f from -4 to 2
def race_picture(turned, fname):
    fig = Figure(340, 352, ('The turned valley' if turned else 'The long valley') + ': six optimizers for 200 steps with exact gradients (SGD with its minibatch noise), and their loss')
    x0, x1, y0, y1 = VIEW[turned]
    p = Plot(fig, BOX, (x0, x1), (y0, y1))
    fig.o.append(f'<rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2] - BOX[0]}" height="{BOX[3] - BOX[1]:.1f}" fill="none" stroke="{RULE}"/>')
    fig.o.append(f'<clipPath id="v"><rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2] - BOX[0]}" height="{BOX[3] - BOX[1]:.1f}"/></clipPath><g clip-path="url(#v)">')
    for k in LEVELS:
        pts = [(k * math.cos(t), k * math.sin(t) / 5) for t in grid(0, 2 * math.pi, 120)]
        p.curve([(C * u - S * v, S * u + C * v) for u, v in pts] if turned else pts, RULE, width=1.1)
    runs = {m: race(m, turned, False)[0] for m in ORDER}
    for m in ORDER: p.curve(runs[m], COLOURS[m], width=2.2 if m == 'adam' else 1.4)
    fig.o.append('</g>')
    A, z0 = valley(turned)
    p.dot(*z0, col=PAPER, r=4.5); p.dot(0, 0, col=INK, r=3)
    p.label(*z0, 'θ₀', dx=-8, dy=-6 if not turned else 16, anchor='end', fill=INK, weight=600)
    fig.title(('Turned by 30°' if turned else 'The long valley') + ', exact gradients')
    q = Plot(fig, INSET, (0, N), (-4, 2))
    fig.text(12, 220, 'Loss f, log scale', fill=INK, weight=600, halo=False)
    for e in range(-4, 3, 2):
        fig.o.append(f'<line x1="{INSET[0]}" y1="{q.Y(e):.1f}" x2="{INSET[2]}" y2="{q.Y(e):.1f}" stroke="{RULE}" stroke-width="0.8"/>')
        fig.text(INSET[0] - 6, q.Y(e) + 4, {-4: '0.0001', -2: '0.01', 0: '1', 2: '100'}[e], anchor='end', halo=False)
    fig.o.append(f'<clipPath id="i"><rect x="{INSET[0]}" y="{INSET[1] - 1}" width="{INSET[2] - INSET[0]}" height="{INSET[3] - INSET[1] + 2}"/></clipPath><g clip-path="url(#i)">')
    for m in ORDER: q.curve([(t, math.log10(max(f(A, z), 1e-5))) for t, z in enumerate(runs[m])], COLOURS[m], width=2 if m == 'adam' else 1.3)
    fig.o.append('</g>')
    for t in (0, 50, 100, 150, 200): fig.text(q.X(t), INSET[3] + 14, str(t), anchor='middle', halo=False)
    x = 12
    for m in ORDER:
        fig.text(x, 344, NAMES[m], fill=COLOURS[m], weight=600, halo=False); x += {'gd': 28, 'sgd': 38, 'mom': 74, 'adagrad': 64, 'rms': 66, 'adam': 0}[m]
    fig.save(fname)

if len(sys.argv) > 1:
    d = sys.argv[1]
    idea(d + '/idea.svg'); weights(d + '/weights.svg'); start(d + '/start.svg')
    race_picture(False, d + '/race.svg'); race_picture(True, d + '/race-turned.svg')
