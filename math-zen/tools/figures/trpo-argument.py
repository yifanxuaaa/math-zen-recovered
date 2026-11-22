# Figures for "Why it works" on the TRPO page: the argument map and the proof
# pictures. The movable ones (map.js, coupling.js) replace map.svg and
# coupling.svg and compute the same things; keep the two in step.
#   map.svg         the chain of the argument as seven cards (the version of
#                   map.js without JavaScript, laid out in two columns)
#   advantages.svg  Lemma 1 on the cliff grid (4 x 12, gamma = 0.95, -1 a step,
#                   -100 for the cliff). pi follows the safe route along the top
#                   row with probability 0.9 and otherwise picks one of the four
#                   moves at random; pi~ walks the bold route along the cliff
#                   (up, 11 x right, down). Moves are deterministic and so is pi~,
#                   so one walk of pi~ is the whole expectation: its discounted
#                   advantages gamma^t A_pi(s_t, a_t) add up to eta(pi~) - eta(pi).
#                   The dashed chain is the telescoping sum: the level after t
#                   steps is sum_{k<t} gamma^k r_k + gamma^t V_pi(s_t)
#   series.svg      Theorem 1's sum for gamma = 0.95, alpha = 0.1: the bars
#                   gamma^t (1 - (1 - alpha)^t), their total
#                   alpha gamma / ((1 - gamma)(1 - gamma (1 - alpha))), and the
#                   looser alpha t gamma^t, whose total alpha gamma / (1 - gamma)^2
#                   is the paper's last step
#   coupling.svg    the default run of coupling.js: two walkers on 9 states for
#                   24 steps sharing one stream of random numbers (seed 198,
#                   alpha = 0.1), and P(n_t > 0) = 1 - (1 - alpha)^t beside the
#                   share of 400 coupled pairs that have disagreed by step t
# Colours are read from tokens.css (oklch, converted here to sRGB hex).
import math, os, re, sys
from plot import *

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'

# --- colours: the site's tokens ------------------------------------------------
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
for name, L, C, h in re.findall(r'--color-([\w-]+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)', open(os.path.join(os.path.dirname(__file__), '../../tokens.css')).read()):
    TOKENS[name] = oklch_hex(float(L) / 100, float(C), float(h))
WALKER = TOKENS['reinforcement-ink']; BOLD = TOKENS['plot-orange']; CLIFF = TOKENS['plot-red']
ACCENT = TOKENS['accent']; SOFT = TOKENS['math-soft']; SOFTINK = TOKENS['math-ink']
INK_, MUTED_, RULE_, PAPER_, SURFACE = TOKENS['ink'], TOKENS['muted'], TOKENS['rule'], TOKENS['figure'], TOKENS['surface']
GREEN = TOKENS['plot-goal']

def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
def line(o, x1, y1, x2, y2, col, w=1.2, dash=None, extra=''):
    o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{w}"' + (f' stroke-dasharray="{dash}"' if dash else '') + f'{extra}/>')
def rect(o, x, y, w, h, fill, extra=''):
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}"{extra}/>')
def text(f, x, y, t, **kw): f.text(x, y, t, **kw)  # t may hold tspans; no '<' in plain text
# pi with a tilde: the combining tilde sits off to the side in most fonts, so it is set as its own glyph
PT = 'π<tspan dx="-0.5em">˜</tspan><tspan dx="0.06em">\u200b</tspan>'
num = lambda v, d=2: f'{v:+.{d}f}'.replace('-', '−')
neg = lambda v, d=2: f'{v:.{d}f}'.replace('-', '−')

# --- the blocky walkers (the same blocks as walker() in coupling.js) ------------
def walker(o, cx, base, u, col, tilde=False):
    """a small character in the style of duel.js, looking right; pi~ wears its tilde as a hat"""
    def block(x, w, top, h, fill=col): rect(o, cx + x * u, base - top * u, w * u, h * u, fill)
    block(-4.5, 9, 7, 5); block(-5.5, 1, 5, 2); block(4.5, 1, 5, 2)
    for leg in (-3.5, -1.5, 0.5, 2.5): block(leg, 1, 2, 2)
    block(-2.1, 1, 6, 2, INK_); block(1.9, 1, 6, 2, INK_)
    if tilde:
        for x, top in ((-3.5, 8.6), (-2, 9.6), (-0.5, 9.1), (1, 8.6), (2.5, 9.6)): block(x, 1.5, top, 1)

# =============================================================================
# 1. advantages.svg: Lemma 1 on the cliff grid
# =============================================================================
GAMMA = 0.95; ROWS, COLS = 4, 12; START = (3, 0); GOAL_CELL = (3, 11); NOISE = 0.1
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]  # up, right, down, left
def is_cliff(r, c): return r == 3 and 1 <= c <= 10
def move(s, a):
    r, c = s; nr, nc = r + MOVES[a][0], c + MOVES[a][1]
    if not (0 <= nr < ROWS and 0 <= nc < COLS): nr, nc = r, c
    if is_cliff(nr, nc): return None, -100.0
    if (nr, nc) == GOAL_CELL: return None, -1.0
    return (nr, nc), -1.0
CELLS = [(r, c) for r in range(ROWS) for c in range(COLS) if not is_cliff(r, c) and (r, c) != GOAL_CELL]
def safe(s):  # the safe route: up to the top row, along it, down the last column
    r, c = s
    return 2 if c == 11 else 0 if r > 0 else 1
def pi(s): p = [NOISE / 4] * 4; p[safe(s)] += 1 - NOISE; return p
V = {s: 0.0 for s in CELLS}
for _ in range(4000):  # policy evaluation; gamma^4000 is far below rounding
    V = {s: sum(pi(s)[a] * (lambda n, r: r + (GAMMA * V[n] if n else 0.0))(*move(s, a)) for a in range(4)) for s in CELLS}
def Q(s, a):
    n, r = move(s, a); return r + (GAMMA * V[n] if n else 0.0)
BOLD_ROUTE = [0] + [1] * 11 + [2]
s = START; states = [s]; adv = []; levels = [V[START]]; ret = 0.0
for t, a in enumerate(BOLD_ROUTE):
    adv.append(Q(s, a) - V[s])
    n, r = move(s, a); ret += GAMMA ** t * r
    levels.append(ret + (GAMMA ** (t + 1) * V[n] if n else 0.0))
    s = n; states.append(n if n else GOAL_CELL)
eta_pi, eta_new = V[START], ret
disc = [GAMMA ** t * A for t, A in enumerate(adv)]
assert abs(sum(disc) - (eta_new - eta_pi)) < 1e-9
eps = max(abs(Q(s, a) - V[s]) for s in CELLS for a in range(4))
print(f'advantages: eta(pi) = {eta_pi:.4f}  eta(pi~) = {eta_new:.4f}  difference = {eta_new - eta_pi:.4f}  eps = max|A| = {eps:.2f}')
print('  A_pi(s_t, a_t) =', [round(x, 3) for x in adv])
print('  gamma^t A      =', [round(x, 3) for x in disc])
print('  levels         =', [round(x, 3) for x in levels])

fig = Figure(340, 300, f'Lemma 1 on the cliff grid. Top: the old policy pi usually takes the safe route along the top row; the new policy pi-tilde walks the bold route along the cliff in 13 steps. Bottom: a waterfall. It starts at eta(pi) = {eta_pi:.2f}; each orange bar is one step of pi-tilde scored by pi, gamma to the t times A_pi(s_t, a_t): +{disc[0]:.2f} for leaving the start, where pi sometimes slips into the cliff, {disc[1]:.2f} for turning along the cliff, small gains along it, and +{disc[11]:.2f} for the last step along the row, where pi would have climbed back up. The dashed chain joins the levels "walk t steps with pi-tilde, then let pi take over", and ends at eta(pi-tilde) = {eta_new:.2f}: the bars add up to {eta_new - eta_pi:+.2f}.')
o = fig.o
CS, GX, GY = 19, 56, 34  # cell size and grid corner
cx = lambda c: GX + (c + 0.5) * CS
cy = lambda r: GY + (r + 0.5) * CS
for r in range(ROWS):
    for c in range(COLS):
        fill = CLIFF if is_cliff(r, c) else (GREEN if (r, c) == GOAL_CELL else PAPER_)
        op = ' fill-opacity="0.2"' if is_cliff(r, c) or (r, c) == GOAL_CELL else ''
        rect(o, GX + c * CS, GY + r * CS, CS, CS, fill, f'{op} stroke="{RULE_}" stroke-width="1"')
text(fig, cx(0), cy(3) + 4, 'S', anchor='middle', fill=INK_, weight=600, halo=False, size=11)
text(fig, cx(11), cy(3) + 4, 'G', anchor='middle', fill=GREEN, weight=600, halo=False, size=11)
text(fig, cx(5.5), cy(3) + 4, 'cliff  −100', anchor='middle', fill=CLIFF, halo=False, size=11)
safe_path = [START]
s = START
while s != GOAL_CELL:
    n, _ = move(s, safe(s)); s = n if n else GOAL_CELL; safe_path.append(s)
o.append(f'<path d="M' + 'L'.join(f'{cx(c):.1f} {cy(r):.1f}' for r, c in safe_path) + f'" fill="none" stroke="{WALKER}" stroke-width="1.6" stroke-dasharray="2 3" stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/>')
o.append(f'<path d="M' + 'L'.join(f'{cx(c):.1f} {cy(r):.1f}' for r, c in states) + f'" fill="none" stroke="{BOLD}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>')
for t, (r, c) in enumerate(states[:-1]):
    o.append(f'<circle cx="{cx(c):.1f}" cy="{cy(r):.1f}" r="2.2" fill="{BOLD}"/>')
for t in (0, 1, 6, 11, 12):
    r, c = states[t]
    dx, dy = {0: (-9, 4), 12: (8, 2)}.get(t, (0, -5))
    text(fig, cx(c) + dx, cy(r) + dy, str(t), anchor='middle', fill=BOLD, weight=600, size=10)
# key, beside the title
line(o, 222, 16, 238, 16, WALKER, 1.6, '2 3', ' stroke-linecap="round"'); text(fig, 242, 20, 'π, usually', halo=False, size=11)
line(o, 222, 28, 238, 28, BOLD, 2.4); text(fig, 242, 32, PT + ', step t', halo=False, size=11)
fig.title('One walk of ' + PT + ', scored by π')

# the waterfall: start column at -1, steps 0..12, end column at 13
p = Plot(fig, (56, 136, 326, 262), (-1.6, len(adv) + 0.6), (-16.3, -9.0))
X = p.X; Y = p.Y
for v in (-15, -13, -11, -9):
    line(o, p.x0, Y(v), p.x1, Y(v), RULE_, 1)
    text(fig, p.x0 - 6, Y(v) + 4, neg(v, 0), anchor='end', halo=False, size=11)
text(fig, p.x0 - 6, p.y0 - 8, 'return', anchor='end', halo=False, size=11)
BW, MW, END = 0.62, 0.42, len(adv)
line(o, X(-1 - MW), Y(eta_pi), X(-1 + MW), Y(eta_pi), WALKER, 3)
line(o, X(END - MW), Y(eta_new), X(END + MW), Y(eta_new), BOLD, 3)
for t in range(END):
    lo, hi = sorted((levels[t], levels[t + 1]))
    rect(o, X(t - BW / 2), Y(hi), X(BW) - X(0), max(1.0, Y(lo) - Y(hi)), BOLD, ' fill-opacity="0.85"')
for t in range(END + 1):  # level t joins what comes before it to bar t (or the end mark)
    xa = X(-1 + MW) if t == 0 else X(t - 1 + BW / 2)
    xb = X(END - MW) if t == END else X(t - BW / 2)
    line(o, xa, Y(levels[t]), xb, Y(levels[t]), INK_, 1.1, '2.5 2.5')
# the total, as a bracket at the end column from eta(pi) up to eta(pi~)
line(o, X(-1 + MW), Y(eta_pi), X(END), Y(eta_pi), MUTED_, 1, '1 3')
xe = X(END)
line(o, xe, Y(eta_pi), xe, Y(eta_new) + 5, INK_, 1.2)
o.append(f'<path d="M{xe - 3.5:.1f} {Y(eta_new) + 9:.1f}L{xe:.1f} {Y(eta_new) + 4:.1f}L{xe + 3.5:.1f} {Y(eta_new) + 9:.1f}" fill="none" stroke="{INK_}" stroke-width="1.2"/>')
text(fig, X(-1.3), Y(-10.05), f'sum of the bars = η({PT}) − η(π) = {num(eta_new - eta_pi)}', fill=INK_, weight=600, size=11)
text(fig, X(-1 - MW), Y(eta_pi) + 15, f'η(π) = {neg(eta_pi)}', fill=WALKER, weight=600, size=11)
text(fig, X(END + MW), Y(eta_new) - 8, f'η({PT}) = {neg(eta_new)}', anchor='end', fill=INK_, weight=600, size=11)
for t, side in ((0, -1), (1, 1), (11, -1)):  # beside the bar, half way up
    x = X(t + side * (BW / 2)) + side * 3
    text(fig, x, Y((levels[t] + levels[t + 1]) / 2) + 4, num(disc[t]), anchor='end' if side < 0 else 'start', fill=BOLD, weight=600, size=10)
for t in (0, 4, 8, 12):
    text(fig, X(t), p.y1 + 14, ('t = ' if t == 0 else '') + str(t), anchor='middle', halo=False, size=11)
SUB = lambda m, s: f'{m}<tspan baseline-shift="sub" font-size="75%">{s}</tspan>'
fig.o.append(f'<text x="12" y="292" font-size="10.5" fill="{MUTED_}">Bars: γ<tspan baseline-shift="super" font-size="75%">t</tspan>{SUB("A", "π")}({SUB("s", "t")}, {SUB("a", "t")}).  Dashed: walk t steps with {PT}, then follow π.</text>')
fig.save(os.path.join(OUT, 'advantages.svg'))

# =============================================================================
# 2. series.svg: Theorem 1's sum
# =============================================================================
ALPHA, TMAX = 0.1, 100
bars = [GAMMA ** t * (1 - (1 - ALPHA) ** t) for t in range(TMAX)]
loose = [GAMMA ** t * ALPHA * t for t in range(TMAX)]
total = ALPHA * GAMMA / ((1 - GAMMA) * (1 - GAMMA * (1 - ALPHA)))
total_loose = ALPHA * GAMMA / (1 - GAMMA) ** 2
assert abs(sum(GAMMA ** t * (1 - (1 - ALPHA) ** t) for t in range(5000)) - total) < 1e-9
assert abs(sum(GAMMA ** t * ALPHA * t for t in range(5000)) - total_loose) < 1e-9
print(f'series: alpha = {ALPHA}, gamma = {GAMMA}: total = {total:.4f} (first {TMAX} bars {sum(bars):.4f}), loose total = {total_loose:.4f}; times 4 alpha: {4 * ALPHA * total:.4f} eps <= {4 * ALPHA * total_loose:.4f} eps')
fig = Figure(340, 268, f'Bars for t from 0 to 99: gamma to the t times 1 minus (1 minus alpha) to the t, for gamma = 0.95 and alpha = 0.1. They are the product of two thin curves: the chance 1 minus 0.9 to the t that the walkers have disagreed by step t, which rises to 1, and the discount 0.95 to the t, which falls. The bars peak near t = 11 and add up to {total:.2f}. A dashed curve, alpha t gamma to the t, lies above every bar and adds up to {total_loose:.0f}, the looser total in the paper\'s last step.')
o = fig.o
p = Plot(fig, (44, 72, 326, 224), (-0.5, TMAX), (0, 1.0))
for v in (0, 0.5, 1):
    line(o, p.x0, p.Y(v), p.x1, p.Y(v), RULE_ if v else MUTED_, 1)
    text(fig, p.x0 - 6, p.Y(v) + 4, f'{v:g}', anchor='end', halo=False, size=11)
w = p.X(1) - p.X(0)
for t, b in enumerate(bars):
    if b > 0: rect(o, p.X(t) - w * 0.36, p.Y(b), w * 0.72, p.Y(0) - p.Y(b), GREEN, ' fill-opacity="0.85"')
p.curve([(t, 1 - (1 - ALPHA) ** t) for t in range(TMAX)], BOLD, width=1.6)
p.curve([(t, GAMMA ** t) for t in range(TMAX)], MUTED_, width=1.2, dash='4 3')
p.curve([(t, l) for t, l in enumerate(loose)], INK_, width=1.2, dash='2 2.5')
SUP = lambda m, s: f'{m}<tspan baseline-shift="super" font-size="75%">{s}</tspan>'
text(fig, p.X(99), p.Y(1) + 21, f'1 − (1 − α){SUP("", "t")}: the walkers have disagreed', anchor='end', fill=BOLD, weight=600, size=11)
text(fig, p.X(6.5), p.Y(GAMMA ** 4), SUP('γ', 't'), anchor='start', fill=MUTED_, size=11)
text(fig, p.X(31), p.Y(loose[31]) - 4, f'αtγ{SUP("", "t")}, sum {total_loose:.0f}', anchor='start', fill=INK_, size=11)
text(fig, p.X(19), p.Y(0.47), f'bars, sum {total:.2f}', anchor='start', fill=GREEN, weight=600, size=11)
for t in (0, 20, 40, 60, 80):
    text(fig, p.X(t), p.y1 + 15, ('t = ' if t == 0 else '') + str(t), anchor='middle', halo=False, size=11)
fig.title(f'Theorem 1’s sum, γ = {GAMMA}, α = {ALPHA}')
text(fig, 12, 40, f'Σ γ{SUP("", "t")}(1 − (1 − α){SUP("", "t")}) = αγ / ((1 − γ)(1 − γ(1 − α))) = {total:.2f}', fill=INK_, halo=False, size=11)
text(fig, 12, 56, f'and ≤ αγ / (1 − γ)² = Σ αtγ{SUP("", "t")} = {total_loose:.1f}, the paper’s last step', fill=INK_, halo=False, size=11)
text(fig, 12, 258, f'Times 4αε: |η({PT}) − L<tspan baseline-shift="sub" font-size="75%">π</tspan>({PT})| ≤ {4 * ALPHA * total:.2f} ε, loosened to {4 * ALPHA * total_loose:.1f} ε.', halo=False, size=11)
fig.save(os.path.join(OUT, 'series.svg'))

# =============================================================================
# 3. coupling.svg: two walkers sharing one stream of random numbers
# =============================================================================
# The same run as coupling.js: T steps on LEVELS states from START. Each step
# draws u then v from one seeded stream (the LCG of duel.js). pi steps up when
# v < p(s), down otherwise; pi~ uses the same v at its own state and goes the
# other way when the coin u < alpha comes up. So while the two stand on the
# same state their actions differ with probability alpha exactly, and n_t (coins
# that came up before step t) is zero exactly with probability (1 - alpha)^t.
T, LEVELS, START_S, SEED, PAIRS = 24, 9, 4, 198, 400
def lcg(seed):
    state = seed % 4294967296
    def draw():
        nonlocal state
        state = (state * 1664525 + 1013904223) % 4294967296
        return state / 4294967296
    return draw
def p_up(s): return min(0.9, max(0.1, 0.5 + 0.07 * (START_S - s)))
def coupled(seed, alpha):
    r = lcg(seed); s = st = START_S; a_path = [s]; b_path = [st]; coins = []
    for t in range(T):
        u, v = r(), r()
        a = 1 if v < p_up(s) else -1
        b = 1 if v < p_up(st) else -1
        if u < alpha: b = -b
        coins.append(u < alpha)
        s = min(LEVELS - 1, max(0, s + a)); st = min(LEVELS - 1, max(0, st + b))
        a_path.append(s); b_path.append(st)
    return a_path, b_path, coins
def share_disagreed(seed, alpha):
    """the share of PAIRS coupled pairs (seeds seed + 7919 k) with n_t > 0, t = 0..T"""
    count = [0] * (T + 1)
    for k in range(PAIRS):
        r = lcg(seed + 7919 * (k + 1)); hit = False
        for t in range(T):
            u, _ = r(), r()
            hit = hit or u < alpha
            if hit: count[t + 1] += 1
    return [c / PAIRS for c in count]
A_PATH, B_PATH, COINS = coupled(SEED, ALPHA)
FIRST = COINS.index(True)
EMP = share_disagreed(SEED, ALPHA)
print(f'coupling: seed {SEED}, alpha {ALPHA}: coins at steps {[t for t, c in enumerate(COINS) if c]}, first at step {FIRST}')
print('  pi  :', A_PATH); print('  pi~ :', B_PATH)
print('  share with n_t > 0:', [round(e, 3) for e in EMP[::6]], ' theory:', [round(1 - (1 - ALPHA) ** t, 3) for t in range(0, T + 1, 6)])

CX0, CX1 = 40, 306
XT = lambda t: CX0 + t * (CX1 - CX0) / T
YS = lambda s: 152 - s * 11
YP = lambda q: 276 - q * 72
fig = Figure(340, 344, f'Two walkers on nine states for {T} steps, sharing one stream of random numbers, with alpha = {ALPHA}. A row of coins above shows the steps whose coin came up: the first is step {FIRST}. Until then the Walker (pi) and the orange walker (pi-tilde) take the same steps side by side; after it they part. Below, the curve 1 minus 0.9 to the t rises from 0 towards 1, the chance that the coins have come up at least once by step t; dots, the share of {PAIRS} coupled pairs that have, lie on it. The right-hand scale reads the same curve as the bound on the gap at step t, 4 alpha epsilon times that chance.')
o = fig.o
fig.title('Two walkers, one set of coins')
text(fig, 8, 48, 'coins', halo=False, size=11)
for t, c in enumerate(COINS):
    x = XT(t + 0.5)
    o.append(f'<circle cx="{x:.1f}" cy="44" r="4.2" fill="{BOLD if c else PAPER_}" stroke="{BOLD if c else RULE_}" stroke-width="1.2"/>')
o.append(f'<rect x="{XT(FIRST + 0.5):.1f}" y="56" width="{CX1 + 14 - XT(FIRST + 0.5):.1f}" height="104" fill="{BOLD}" fill-opacity="0.07"/>')
line(o, XT(FIRST + 0.5), 52, XT(FIRST + 0.5), 160, BOLD, 1, '2 3')
for s in range(LEVELS): line(o, CX0, YS(s), CX1, YS(s), RULE_, 1)
text(fig, 8, 68, 'state', halo=False, size=11)
def path_d(path, off): return 'M' + 'L'.join(f'{XT(t):.1f} {YS(s) + off:.1f}' for t, s in enumerate(path))
o.append(f'<path d="{path_d(B_PATH, 1.7)}" fill="none" stroke="{BOLD}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>')
o.append(f'<path d="{path_d(A_PATH, -1.7)}" fill="none" stroke="{WALKER}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>')
same = A_PATH[T] == B_PATH[T]
close = abs(A_PATH[T] - B_PATH[T]) <= 2  # up to two rows apart, the two would overlap
walker(o, XT(T) - (11 if close else 0), YS(A_PATH[T]) - 4, 1.9, WALKER)
walker(o, XT(T) + (11 if close else 0), YS(B_PATH[T]) - 4, 1.9, BOLD, tilde=True)
text(fig, (CX0 + XT(FIRST + 0.5)) / 2, 174, 'same state', anchor='middle', halo=False, size=11)
text(fig, (XT(FIRST + 0.5) + CX1) / 2, 174, 'n<tspan baseline-shift="sub" font-size="75%">t</tspan> &gt; 0: they may differ', anchor='middle', fill=BOLD, halo=False, size=11)
# the chance of a disagreement so far, and the gap bound it gives
for q in (0, 0.5, 1):
    line(o, CX0, YP(q), CX1, YP(q), RULE_ if q else MUTED_, 1)
    text(fig, CX0 - 6, YP(q) + 4, f'{q:g}', anchor='end', halo=False, size=11)
    text(fig, CX1 + 5, YP(q) + 4, f'{4 * ALPHA * q:.2f}ε'.replace('0.00ε', '0'), halo=False, size=10)
text(fig, CX0, YP(1) - 10, 'P(n<tspan baseline-shift="sub" font-size="75%">t</tspan> &gt; 0) = 1 − (1 − α)<tspan baseline-shift="super" font-size="75%">t</tspan>', fill=BOLD, weight=600, size=11)
text(fig, 334, YP(1) - 10, 'gap ≤', anchor='end', halo=False, size=11)
o.append(f'<path d="M' + 'L'.join(f'{XT(i / 8):.1f} {YP(1 - (1 - ALPHA) ** (i / 8)):.1f}' for i in range(8 * T + 1)) + f'" fill="none" stroke="{BOLD}" stroke-width="2" stroke-linejoin="round"/>')
for t in range(1, T + 1):
    o.append(f'<circle cx="{XT(t):.1f}" cy="{YP(EMP[t]):.1f}" r="1.9" fill="{INK_}"/>')
for t in range(0, T + 1, 6):
    text(fig, XT(t), 292, ('t = ' if t == 0 else '') + str(t), anchor='middle', halo=False, size=11)
# key
line(o, 12, 312, 28, 312, WALKER, 2.2); text(fig, 32, 316, 'π', halo=False, size=11)
line(o, 52, 312, 68, 312, BOLD, 2.2); text(fig, 72, 316, PT, halo=False, size=11)
o.append(f'<circle cx="98" cy="312" r="4.2" fill="{BOLD}"/>'); text(fig, 106, 316, 'a coin came up: their actions differ', halo=False, size=11)
o.append(f'<circle cx="16" cy="330" r="1.9" fill="{INK_}"/>'); text(fig, 24, 334, f'share of {PAIRS} coupled pairs with n<tspan baseline-shift="sub" font-size="75%">t</tspan> &gt; 0 (α = {ALPHA})', halo=False, size=11)
fig.save(os.path.join(OUT, 'coupling.svg'))

# =============================================================================
# 4. map.svg: the chain of the argument, without interaction
# =============================================================================
# The cards, glyphs and words are those of map.js (keep the two in step); here
# they sit in two columns, the width of the plain picture.
GLYPHS = {
    'sum': '<path d="M4 26.5H28" stroke-opacity="0.45"/><path d="M6.5 25V16.5h4V25M13.5 16.5v4h4v-4M20.5 20.5V8.5h4v12" fill="currentColor" fill-opacity="0.18"/><path d="M10.5 16.5h3M17.5 20.5h3" stroke-dasharray="1.5 1.5"/>',
    'touch': '<path d="M4 25Q16 -1 28 25"/><path d="M8 25Q16 1 24 25" stroke-dasharray="2.5 2"/><circle cx="16" cy="12" r="2" fill="currentColor" stroke="none"/>',
    'fork': '<path d="M4 16H13"/><path d="M13 16C19 16 20 8 28 8"/><path d="M13 16C19 16 20 24 28 24" stroke-dasharray="2.5 2"/><circle cx="13" cy="16" r="2.4" fill="currentColor" stroke="none"/>',
    'square': '<path d="M4 24.5H28" stroke-opacity="0.45"/><path d="M6 6Q16 39 26 6"/><circle cx="16" cy="22.5" r="2" fill="currentColor" stroke="none"/>',
    'bumps': '<path d="M3 25C8 25 9 9 13 9S18 25 23 25"/><path d="M9 25C14 25 15 12 19 12S24 25 29 25" stroke-dasharray="2.5 2"/>',
    'stairs': '<path d="M4 26H10V20H16V14H22V8H28"/><circle cx="10" cy="20" r="1.8" fill="currentColor" stroke="none"/><circle cx="16" cy="14" r="1.8" fill="currentColor" stroke="none"/><circle cx="22" cy="8" r="1.8" fill="currentColor" stroke="none"/>',
    'ball': '<circle cx="16" cy="16" r="11" stroke-dasharray="2.5 2.2"/><path d="M16 16L23.5 8.5M18.6 8.6h4.9v4.9"/><circle cx="16" cy="16" r="2" fill="currentColor" stroke="none"/>',
}
STEPS = [
    ('1 · exact', 'Performance difference', 'sum', 'The new return is the old one plus the old advantages, added up along the new walk.'),
    ('2 · approximation', 'Surrogate', 'touch', 'The same sum on the old policy’s states: easy to estimate, exact to first order.'),
    ('3 · lemma', 'Coupling', 'fork', 'With shared dice, the two walks stay together until they first disagree.'),
    ('4 · Theorem 1', 'Improvement bound', 'square', 'Add up those gaps: the surrogate is off by at most a constant times α².'),
    ('5 · Pinsker', 'KL bound', 'bumps', 'Total variation squared is at most KL, so the penalty can be paid in KL.'),
    ('6 · guarantee', 'Monotonic improvement', 'stairs', 'Maximize the surrogate minus the penalty: the return never goes down.'),
    ('in practice', 'Trust region', 'ball', 'Swap the penalty for a limit δ on the average KL, and solve it approximately.'),
]
def width(t, size):
    narrow, wide = set('ijlt.,:;’()|!fr '), set('mwMW')
    return size * sum(0.3 if c in narrow else 0.8 if c in wide else 0.68 if c.isupper() else 0.57 for c in t)
def wrap(t, size, room):
    lines, cur = [], ''
    for word in t.split():
        trial = (cur + ' ' + word).strip()
        if cur and width(trial, size) > room: lines.append(cur); cur = word
        else: cur = trial
    return lines + [cur]
W, M, GAP_X, GAP_Y, PADC = 440, 12, 26, 30, 12
CW = (W - 2 * M - GAP_X) / 2
LINE_SIZE, LINE_H = 11.5, 15.5
wrapped = [wrap(line, LINE_SIZE, CW - 2 * PADC) for *_, line in STEPS]
CH = PADC + 26 + 10 + 16 + max(len(w) for w in wrapped) * LINE_H + 8
slots = [(0, 0), (1, 0), (0, 1), (1, 1), (0, 2), (1, 2), (1, 3)]
TOP = 14
box = lambda k: (M + slots[k][0] * (CW + GAP_X), TOP + slots[k][1] * (CH + GAP_Y))
H = TOP + 4 * CH + 3 * GAP_Y + 14
fig = Figure(W, round(H), 'The argument of Why it works as seven linked cards. 1, exact: the performance difference, the new return is the old one plus the old advantages added up along the new walk. 2, approximation: the surrogate, the same sum on the old policy’s states. 3, lemma: coupling, with shared dice the two walks stay together until they first disagree. 4, Theorem 1: the improvement bound, the surrogate is off by at most a constant times alpha squared. 5, Pinsker: the KL bound. 6, guarantee: monotonic improvement. A dashed arrow leads from 6 to the practical step, the trust region: a limit delta on the average KL, solved approximately.')
o = fig.o
for k, (kicker, name, glyph, _) in enumerate(STEPS):
    x, y = box(k)
    dash = ' stroke-dasharray="4 3"' if k == 6 else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{CW:.1f}" height="{CH:.1f}" rx="8" fill="{SURFACE}" stroke="{RULE_}" stroke-width="1"{dash}/>')
    o.append(f'<rect x="{x + PADC:.1f}" y="{y + PADC:.1f}" width="26" height="26" rx="6" fill="{TOKENS["paper"]}"/>')
    o.append(f'<g transform="translate({x + PADC + 4:.1f} {y + PADC + 4:.1f}) scale(0.5625)" color="{MUTED_}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{GLYPHS[glyph]}</g>')
    text(fig, x + PADC + 34, y + PADC + 17, kicker, halo=False, size=11)
    text(fig, x + PADC, y + PADC + 26 + 22, name, fill=INK_, weight=600, halo=False, size=13.5)
    for i, ln in enumerate(wrapped[k]):
        text(fig, x + PADC, y + PADC + 26 + 22 + 18 + i * LINE_H, ln, halo=False, size=LINE_SIZE)
def arrow(i, j):
    (xa, ya), (xb, yb) = box(i), box(j)
    pad, r = 5, 9
    if ya == yb:  # along a row
        y = ya + CH / 2; x0, x1 = xa + CW + pad, xb - pad
        o.append(f'<path d="M{x0:.1f} {y:.1f}H{x1:.1f}M{x1 - 5:.1f} {y - 4:.1f}L{x1:.1f} {y:.1f}L{x1 - 5:.1f} {y + 4:.1f}" fill="none" stroke="{MUTED_}" stroke-opacity="0.7" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>')
        return
    ax, bx = xa + CW / 2, xb + CW / 2
    y0, y1 = ya + CH + pad, yb - pad
    dash = ' stroke-dasharray="4 4"' if j == 6 else ''
    if abs(ax - bx) < 1: d = f'M{ax:.1f} {y0:.1f}V{y1:.1f}'
    else:
        mid = (ya + CH + yb) / 2; s = -1 if bx < ax else 1
        d = f'M{ax:.1f} {y0:.1f}V{mid - r:.1f}Q{ax:.1f} {mid:.1f} {ax + s * r:.1f} {mid:.1f}H{bx - s * r:.1f}Q{bx:.1f} {mid:.1f} {bx:.1f} {mid + r:.1f}V{y1:.1f}'
    o.append(f'<path d="{d}" fill="none" stroke="{MUTED_}" stroke-opacity="0.7" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"{dash}/>')
    o.append(f'<path d="M{bx - 4:.1f} {y1 - 5:.1f}L{bx:.1f} {y1:.1f}L{bx + 4:.1f} {y1 - 5:.1f}" fill="none" stroke="{MUTED_}" stroke-opacity="0.7" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>')
for i in range(6): arrow(i, i + 1)
lx, ly = M + 4, box(6)[1] + CH / 2 - 12
line(o, lx, ly, lx + 22, ly, MUTED_, 1.5); text(fig, lx + 30, ly + 4, 'a proved step', halo=False, size=11)
line(o, lx, ly + 22, lx + 22, ly + 22, MUTED_, 1.5, '3 2.5'); text(fig, lx + 30, ly + 26, 'a practical choice: the', halo=False, size=11)
text(fig, lx + 30, ly + 41, 'guarantee does not carry over', halo=False, size=11)
fig.save(os.path.join(OUT, 'map.svg'))
print(f'map: {W} x {H:.0f}, card height {CH:.0f}')
