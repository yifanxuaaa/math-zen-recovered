# Figures and numbers for the Adaptive Learning Rates note.
#
# The landscape is the Training series' long valley f(z) = 1/2 zᵀAz with
# A = diag(1, 25) (kappa = 25), started at z0 = (-4, 1), and the same valley
# turned by 30 degrees, A = R diag(1, 25) Rᵀ, whose start is turned with it,
# z0 = R (-4, 1), so that plain gradient descent walks the same path, turned.
#   valley.svg   the long valley: GD, AdaGrad and RMSProp for 200 steps, and
#                below it the step size eta/sigma of each coordinate
#   turned.svg   the same on the turned valley
# valley.js draws the same frames and runs the same three methods; its numbers
# are the ones printed here.
#
# Step sizes: GD keeps the series' 0.07. AdaGrad and RMSProp each get the value
# from the grid 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2 with the lowest mean f over
# the first 200 steps on the long valley (this script finds them: 1 and 0.2).
# The note's second setting gives both adaptive methods eta = 0.1.
# RMSProp uses alpha = 0.9 and, like the author's notes, sigma_0 = |g_0|.
# Both use eps = 1e-8 inside the division.
import math, sys
from plot import *

VIOLET = '#7c61a8'; RED = '#c34f4b'           # --color-plot-violet and --color-plot-red
C, S = math.cos(math.pi / 6), math.sin(math.pi / 6)
EPS = 1e-8; ALPHA = 0.9; N = 200
GRID = (0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2)

def valley(turned):
    """the matrix A and the start z0"""
    if not turned: return ((1.0, 0.0), (0.0, 25.0)), (-4.0, 1.0)
    A = ((C * C + 25 * S * S, C * S * (1 - 25)), (C * S * (1 - 25), S * S + 25 * C * C))
    return A, (-4 * C - S, -4 * S + C)

def grad(A, z): return (A[0][0] * z[0] + A[0][1] * z[1], A[1][0] * z[0] + A[1][1] * z[1])
def f(A, z): g = grad(A, z); return 0.5 * (z[0] * g[0] + z[1] * g[1])

def run(method, eta, turned, n=N, schedule=None):
    """the points z_0 .. z_n and, per step, the step size eta/sigma of each coordinate"""
    A, z = valley(turned); z = list(z); s = [0.0, 0.0]; path = [tuple(z)]; steps = []
    for t in range(n):
        g = grad(A, z); e = eta * (schedule(t) if schedule else 1)
        if method == 'gd':
            z = [z[i] - e * g[i] for i in range(2)]; steps.append((e, e))
        else:
            for i in range(2):
                if method == 'adagrad': s[i] += g[i] ** 2
                else: s[i] = g[i] ** 2 if t == 0 else ALPHA * s[i] + (1 - ALPHA) * g[i] ** 2
            steps.append(tuple(e / (math.sqrt(s[i]) + EPS) for i in range(2)))
            z = [z[i] - steps[-1][i] * g[i] for i in range(2)]
        path.append(tuple(z))
    return path, steps

def first_below(A, path, level=1e-2): return next((k for k, z in enumerate(path) if f(A, z) < level), None)
def mean_f(A, path): return sum(f(A, z) for z in path[1:]) / (len(path) - 1)

# --- the step sizes -------------------------------------------------------------
LONG, _ = valley(False)
BEST = {'gd': 0.07}
for m in ('adagrad', 'rms'):
    scores = [(mean_f(LONG, run(m, e, False)[0]), e) for e in GRID]
    BEST[m] = min(scores)[1]
    print(m, 'mean f over 200 steps:', ' '.join(f'{e}: {v:.3g}' for v, e in scores), '-> eta =', BEST[m])
print('gd  mean f over 200 steps at 0.07:', f'{mean_f(LONG, run("gd", 0.07, False)[0]):.3g}',
      '(grid:', ' '.join(f'{e}: {mean_f(LONG, run("gd", e, False)[0]):.3g}' for e in GRID if e < 0.08), ')')
SAME = {'gd': 0.07, 'adagrad': 0.1, 'rms': 0.1}

# --- the numbers in the note's table --------------------------------------------
for name, etas in (('best', BEST), ('both 0.1', SAME)):
    for turned in (False, True):
        A, _ = valley(turned)
        for m in ('gd', 'adagrad', 'rms'):
            p, st = run(m, etas[m], turned)
            print(f'{name:8s} {"turned" if turned else "long  "} {m:8s} eta={etas[m]:<5} first f<1e-2: {first_below(A, p)}'
                  f'  highest f, steps 151-200: {max(f(A, z) for z in p[151:]):.2g}  z_200 = ({p[-1][0]:.3f}, {p[-1][1]:.3f})'
                  f'  eta/sigma at steps 1, 10, 200: {st[0][0]:.3g}/{st[0][1]:.3g}, {st[9][0]:.3g}/{st[9][1]:.3g}, {st[-1][0]:.3g}/{st[-1][1]:.3g}')
A, z0 = valley(True)
print('turned start', tuple(round(v, 3) for v in z0), 'gradient there', tuple(round(v, 2) for v in grad(A, z0)))
p, _ = run('rms', BEST['rms'], False, schedule=lambda t: 0.5 ** (t // 50))
print('RMSProp, eta halved every 50 steps: highest f, steps 151-200:', f'{max(f(LONG, z) for z in p[151:]):.2g}')

# --- the pictures ----------------------------------------------------------------
BOX = (12, 30, 328, 30 + 3.2 * 316 / 6)          # 6 x 3.2 units at 52.7 pixels per unit
VIEW = {False: (-5, 1, -1.6, 1.6), True: (-5, 1, -2.6, 0.6)}
LEVELS = (0.5, 1, 2, 3, 4, 5, 6)                  # sqrt(2f) of the drawn contours; valley.js uses the same
INSET = (52, 232, 328, 316)                       # the step-size panel: steps 0..200, log10 from -3 to 2

def contour(p, turned, k, col=RULE, width=1.1):
    pts = []
    for t in grid(0, 2 * math.pi, 120):
        u, v = k * math.cos(t), k * math.sin(t) / 5
        pts.append((C * u - S * v, S * u + C * v) if turned else (u, v))
    p.curve(pts, col, width=width)

def picture(turned, fname):
    fig = Figure(340, 352, ('The turned valley' if turned else 'The long valley') + ': gradient descent, AdaGrad and RMSProp for 200 steps, and the step size of each coordinate')
    x0, x1, y0, y1 = VIEW[turned]
    p = Plot(fig, BOX, (x0, x1), (y0, y1))
    fig.o.append(f'<rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2] - BOX[0]}" height="{BOX[3] - BOX[1]:.1f}" fill="none" stroke="{RULE}"/>')
    fig.o.append(f'<clipPath id="v"><rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2] - BOX[0]}" height="{BOX[3] - BOX[1]:.1f}"/></clipPath><g clip-path="url(#v)">')
    for k in LEVELS: contour(p, turned, k)
    runs = {m: run(m, BEST[m], turned) for m in ('gd', 'adagrad', 'rms')}
    for m, col, w in (('gd', MUTED, 1.4), ('adagrad', VIOLET, 1.8), ('rms', RED, 1.6)):
        p.curve(runs[m][0], col, width=w)
    fig.o.append('</g>')
    _, z0 = valley(turned)
    p.dot(*z0, col=PAPER, r=4.5); p.dot(0, 0, col=INK, r=3)
    p.label(*z0, 'θ₀', dx=-8, dy=-6 if not turned else 16, anchor='end', fill=INK, weight=600)
    fig.title(('Turned by 30°' if turned else 'The long valley') + ', κ = 25')
    # the step sizes eta/sigma, x solid and y dashed, on a log scale
    q = Plot(fig, INSET, (0, N), (-3, 2))
    fig.text(12, 220, 'Step size η/σ: x solid, y dashed', fill=INK, weight=600, halo=False)
    for e in (-3, -2, -1, 0, 1, 2):
        fig.o.append(f'<line x1="{INSET[0]}" y1="{q.Y(e):.1f}" x2="{INSET[2]}" y2="{q.Y(e):.1f}" stroke="{RULE}" stroke-width="0.8"/>')
        fig.text(INSET[0] - 6, q.Y(e) + 4, ('0.001', '0.01', '0.1', '1', '10', '100')[e + 3], anchor='end', halo=False)
    fig.o.append(f'<clipPath id="i"><rect x="{INSET[0]}" y="{INSET[1] - 1}" width="{INSET[2] - INSET[0]}" height="{INSET[3] - INSET[1] + 2}"/></clipPath><g clip-path="url(#i)">')
    for m, col in (('gd', MUTED), ('adagrad', VIOLET), ('rms', RED)):
        st = runs[m][1]
        for i, dash in ((0, None), (1, '4 3')):
            if m == 'gd' and i == 1: continue
            q.curve([(t + 1, math.log10(st[t][i])) for t in range(N)], col, width=1.5, dash=dash)
    fig.o.append('</g>')
    for t in (0, 50, 100, 150, 200): fig.text(q.X(t), INSET[3] + 14, str(t), anchor='middle', halo=False)
    fig.text(INSET[2], INSET[3] + 28, 'step', anchor='end', halo=False)
    fig.text(12, 344, 'GD', fill=MUTED, weight=600, halo=False)
    fig.text(40, 344, 'AdaGrad', fill=VIOLET, weight=600, halo=False)
    fig.text(98, 344, 'RMSProp', fill=RED, weight=600, halo=False)
    fig.save(fname)

if len(sys.argv) > 1:
    picture(False, sys.argv[1] + '/valley.svg')
    picture(True, sys.argv[1] + '/turned.svg')
