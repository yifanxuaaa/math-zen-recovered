# Figures and numbers for the Natural Gradient note.
#
# Two examples, both a policy choosing between actions:
#   * three actions with probabilities pi = (0.6, 0.3, 0.1), advantages
#     A = (-0.4, 0.5, 0.9) (their pi-average is 0), parameters the logits
#     theta = (z1, z2) with z3 = 0 fixed. The gain of a step d is the linear
#     model g'd of L(d) = sum_a pi_new(a) A(a); the steps are measured inside
#     the KL ball 1/2 d'Fd = delta with delta = 0.02.
#       steepest.svg   the step plane: the KL ellipse, the circle of the same
#                      KL along g, the level lines of g'd, and where they touch
#   * a two-armed bandit: arm 1 pays 1, arm 2 pays 0, the policy picks arm 1
#     with probability p, so f = p. Two coordinates for the same policy:
#     p itself, and its logit z = log(p / (1 - p)).
#       invariance.svg          plain gradient ascent, theta <- theta + eta g,
#                               in p and in z, eta = 0.25, 16 steps from p = 0.1
#       invariance-natural.svg  natural gradient ascent, theta <- theta + eta F^-1 g
#       step.svg                KL(0.9 || p) along the natural step from p = 0.9
#                               with delta = 0.02: the quadratic picture and the
#                               truth, and the line search that shrinks by 0.8
# steepest.js and invariance.js draw the same frames with the same numbers;
# keep them in step.
import math, sys
from plot import *

OUT = sys.argv[1]
KLC = '#6f4045'      # --color-reinforcement-ink, the KL ellipse
ORANGE = '#cf7b26'   # --color-plot-orange, the gain (the surrogate's level lines)
NAT = GOAL           # --color-accent / --color-plot-goal, the natural gradient
PLAIN = MUTED        # --color-muted, the plain gradient
fmt = lambda v, n=3: f'{v:.{n}f}'.replace('-', '−')

def softmax(z):
    m = max(z); e = [math.exp(v - m) for v in z]; s = sum(e); return [v / s for v in e]
def kl(p, q): return sum(a * math.log(a / b) for a, b in zip(p, q) if a > 0)

# ------------------------------------------------------------ three actions --
PI = (0.6, 0.3, 0.1); A = (-0.4, 0.5, 0.9); DELTA = 0.02
Z0 = (math.log(PI[0] / PI[2]), math.log(PI[1] / PI[2]), 0.0)
assert abs(sum(p * a for p, a in zip(PI, A))) < 1e-12
F = ((PI[0] * (1 - PI[0]), -PI[0] * PI[1]), (-PI[0] * PI[1], PI[1] * (1 - PI[1])))
g = (PI[0] * A[0], PI[1] * A[1])                         # d/dz_i of sum_a pi_a A_a, at mean advantage 0
det = F[0][0] * F[1][1] - F[0][1] ** 2
Finv = ((F[1][1] / det, -F[0][1] / det), (-F[1][0] / det, F[0][0] / det))
mv = lambda M, v: (M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1])
dot = lambda u, v: u[0] * v[0] + u[1] * v[1]
s = mv(Finv, g)                                          # the natural gradient, = (A1 - A3, A2 - A3)
gs = dot(g, s); gFg = dot(g, mv(F, g)); gn = math.hypot(*g)
beta = math.sqrt(2 * DELTA / gs); dN = (beta * s[0], beta * s[1])
bp = math.sqrt(2 * DELTA / gFg); dP = (bp * g[0], bp * g[1])    # plain direction, cut to KL delta
R = math.hypot(*dP)                                      # the circle through it
tr = F[0][0] + F[1][1]; disc = math.sqrt(tr * tr - 4 * det)
lam = ((tr + disc) / 2, (tr - disc) / 2)
vec = lambda l: (lambda x, y: (x / math.hypot(x, y), y / math.hypot(x, y)))(-F[0][1], F[0][0] - l)
V = (vec(lam[0]), vec(lam[1]))
ang = math.degrees(math.acos(dot(g, s) / gn / math.hypot(*s)))
newpi = lambda d: softmax([Z0[0] + d[0], Z0[1] + d[1], 0.0])
L = lambda d: sum(p * a for p, a in zip(newpi(d), A))
print('three actions: F =', F, ' g =', g, ' s = F^-1 g =', tuple(round(x, 4) for x in s))
print(f'  eigenvalues {lam[0]:.4f} {lam[1]:.4f}, semi-axes {math.sqrt(2*DELTA/lam[0]):.3f} {math.sqrt(2*DELTA/lam[1]):.3f}, angle g to s {ang:.1f} deg')
print(f'  natural: beta {beta:.4f} d {dN[0]:.4f} {dN[1]:.4f} gain g.d {dot(g, dN):.4f} true L {L(dN):.4f} true KL {kl(PI, newpi(dN)):.4f} pi {[round(x, 3) for x in newpi(dN)]}')
print(f'  plain:   scale {bp:.4f} d {dP[0]:.4f} {dP[1]:.4f} gain g.d {dot(g, dP):.4f} true L {L(dP):.4f} true KL {kl(PI, newpi(dP)):.4f} pi {[round(x, 3) for x in newpi(dP)]} circle r {R:.4f}')
dA = (-1.0, 1.0); bA = math.sqrt(2 * DELTA / dot(dA, mv(F, dA))); dA = (bA * dA[0], bA * dA[1])   # an Adam-style first step, eta * sign(g)
print(f'  Adam-style first step sign(g) cut to KL delta: d {dA[0]:.4f} {dA[1]:.4f} gain {dot(g, dA):.4f} true KL {kl(PI, newpi(dA)):.4f} pi {[round(x, 4) for x in newpi(dA)]}')
print(f'  pi3 after natural {newpi(dN)[2]:.4f}, after plain {newpi(dP)[2]:.4f}')

# --- steepest.svg -------------------------------------------------------------
fig = Figure(340, 320, 'The step plane: the KL ellipse, a circle, level lines of the gain, and the two steepest steps')
S = 150; CX, CY = 176, 172
X = lambda d1: CX + S * d1; Y = lambda d2: CY - S * d2
def markers(fig):
    m = ''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k, c in (('n', NAT), ('p', PLAIN), ('o', ORANGE)))
    fig.o.append(f'<defs>{m}<clipPath id="plane"><rect x="12" y="34" width="316" height="262"/></clipPath></defs>')
def arrow(fig, x1, y1, x2, y2, col, k, width=2.2):
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round" marker-end="url(#a{k})"/>')
markers(fig)
u = (-g[1] / gn, g[0] / gn)                                # along a level line
def level(c, col, width, dash=None, opacity=None):
    b = (c * g[0] / gn ** 2, c * g[1] / gn ** 2)
    fig.o.append(f'<line x1="{X(b[0] - 2 * u[0]):.1f}" y1="{Y(b[1] - 2 * u[1]):.1f}" x2="{X(b[0] + 2 * u[0]):.1f}" y2="{Y(b[1] + 2 * u[1]):.1f}" stroke="{col}" stroke-width="{width}"' + (f' stroke-dasharray="{dash}"' if dash else '') + (f' stroke-opacity="{opacity}"' if opacity else '') + ' clip-path="url(#plane)"/>')
fig.o.append(f'<line x1="12" y1="{CY}" x2="328" y2="{CY}" stroke="{RULE}" stroke-width="1"/><line x1="{CX}" y1="34" x2="{CX}" y2="296" stroke="{RULE}" stroke-width="1"/>')
for c in (-0.15, -0.1, -0.05, 0.0, 0.05, 0.15):
    level(c, ORANGE, 1, opacity=0.35)
ell = [(math.sqrt(2 * DELTA / lam[0]) * math.cos(t) * V[0][0] + math.sqrt(2 * DELTA / lam[1]) * math.sin(t) * V[1][0],
        math.sqrt(2 * DELTA / lam[0]) * math.cos(t) * V[0][1] + math.sqrt(2 * DELTA / lam[1]) * math.sin(t) * V[1][1]) for t in grid(0, 2 * math.pi, 180)]
fig.o.append(f'<path d="M' + 'L'.join(f'{X(a):.1f} {Y(b):.1f}' for a, b in ell) + f'Z" fill="{KLC}" fill-opacity="0.06" stroke="{KLC}" stroke-width="1.8" stroke-dasharray="6 4"/>')
fig.o.append(f'<circle cx="{CX}" cy="{CY}" r="{S * R:.1f}" fill="none" stroke="{PLAIN}" stroke-width="1.3"/>')
level(dot(g, dP), PLAIN, 1.3, dash='3 3')
level(dot(g, dN), ORANGE, 2)
arrow(fig, CX, CY, X(dP[0]), Y(dP[1]), PLAIN, 'p')
arrow(fig, CX, CY, X(dN[0]), Y(dN[1]), NAT, 'n', width=2.6)
# g drawn again at the touching point: it is normal to the ellipse there
k = 0.55 / gn
arrow(fig, X(dN[0]), Y(dN[1]), X(dN[0]) + 30 * g[0] / gn, Y(dN[1]) - 30 * g[1] / gn, ORANGE, 'o', width=1.6)
for d, col in ((dP, PLAIN), (dN, NAT)):
    fig.o.append(f'<circle cx="{X(d[0]):.1f}" cy="{Y(d[1]):.1f}" r="4" fill="{col}" stroke="{INK}" stroke-width="1.2"/>')
fig.o.append(f'<circle cx="{CX}" cy="{CY}" r="4" fill="{PAPER}" stroke="{INK}" stroke-width="1.4"/>')
fig.text(X(dN[0]) - 8, Y(dN[1]) + 18, 'natural: F⁻¹g', anchor='end', fill=NAT, weight=600)
fig.text(X(dP[0]) - 6, Y(dP[1]) - 10, 'plain: g', anchor='end', fill=INK, weight=600)
fig.text(X(0.66) + 4, Y(0.72), 'KL = δ', fill=KLC, weight=600)
fig.text(CX + 8, CY + S * R + 14, 'equal length', fill=PLAIN)
ga = (g[0] / gn, -g[1] / gn)                               # screen direction of g
arrow(fig, 250, 282, 250 + 34 * ga[0], 282 + 34 * ga[1], ORANGE, 'o', width=1.6)
fig.text(256, 286, 'gain rises', fill=ORANGE)
fig.text(322, CY - 4, 'Δz₁', anchor='end', halo=False)
fig.text(CX - 6, 48, 'Δz₂', anchor='end')
fig.text(12, 312, 'Orange lines: steps of equal gain gᵀd.', halo=False)
fig.title('Steepest inside a KL ball')
fig.save(OUT + '/steepest.svg')

# ------------------------------------------------------------------ bandit --
sig = lambda z: 1 / (1 + math.exp(-z)); logit = lambda p: math.log(p / (1 - p))
def kl2(p, q): return p * math.log(p / q) + (1 - p) * math.log((1 - p) / (1 - q))
P0 = 0.1; ETA = 0.25; N = 16

def runs(eta, n=N):
    """p after each step, for the four rules; None once a path has left (0, 1)"""
    out = {'plain-p': [P0], 'plain-z': [P0], 'nat-p': [P0], 'nat-z': [P0]}
    p, z, q, w = P0, logit(P0), P0, logit(P0)
    for _ in range(n):
        p = p + eta * 1.0 if p is not None else None                  # g_p = 1
        if p is not None and p >= 1: out['plain-p'].append(p); p = None
        else: out['plain-p'].append(p)
        r = sig(z); z = z + eta * r * (1 - r); out['plain-z'].append(sig(z))   # g_z = p(1 - p)
        q = q + eta * q * (1 - q); out['nat-p'].append(q)              # F_p^-1 g_p = p(1 - p)
        w = w + eta; out['nat-z'].append(sig(w))                       # F_z^-1 g_z = 1
    return out

R1 = runs(ETA, 1)
print(f'bandit, one step from p = {P0} with eta = {ETA}:')
for key in ('plain-p', 'plain-z', 'nat-p', 'nat-z'):
    q = R1[key][1]; print(f'  {key:8s} new p {q:.4f}  moved {q - P0:+.4f}  KL {kl2(P0, q):.5f}')
print(f'  plain ratio {(R1["plain-p"][1] - P0) / (R1["plain-z"][1] - P0):.1f}  1/(p(1-p))^2 = {1 / (P0 * (1 - P0)) ** 2:.1f}')
RR = runs(ETA)
print('  16 steps:', {k: [None if v is None else round(v, 3) for v in vs] for k, vs in RR.items()})
print(f'  natural gap max {max(abs(a - b) for a, b in zip(RR["nat-p"], RR["nat-z"])):.4f}')
for e in (0.05, 0.1, 0.25, 0.5):
    r = runs(e); print(f'  eta {e}: natural gap {max(abs(a - b) for a, b in zip(r["nat-p"], r["nat-z"])):.4f}, plain-p leaves at step {next((i for i, v in enumerate(r["plain-p"]) if v is None or v >= 1), None)}, plain-z after 16: {r["plain-z"][-1]:.3f}')

print(f'logit steps of length 1: KL(sig 0 || sig 1) = {kl2(sig(0), sig(1)):.4f} (p {sig(0):.4f} -> {sig(1):.4f}), KL(sig 5 || sig 6) = {kl2(sig(5), sig(6)):.5f} (p {sig(5):.4f} -> {sig(6):.4f})')
print(f'Adam-style first step from p = {P0}, eta * sign(g) with eta = {ETA}: in p to {P0 + ETA:.4f}, in z to {sig(logit(P0) + ETA):.4f}')

def panel(name, title, keys, col, note):
    fig = Figure(340, 306, title)
    p = Plot(fig, (46, 44, 322, 244), (0, N), (0, 1))
    for y in (0.25, 0.5, 0.75): p.hline(y, col=RULE, dash=None, width=1)
    p.hline(1, col=MUTED, dash='4 3', width=1)
    p.axis(at=0, xticks=(0, 4, 8, 12, 16), yticks=(0, 0.5, 1), yaxis=0)
    for key, dash, filled in keys:
        pts = []
        for k, v in enumerate(RR[key]):
            if v is None: break
            if v >= 1:                                  # left (0, 1): stop where it crosses p = 1
                a = pts[-1]; t = (1 - a[1]) / (v - a[1]); pts.append((a[0] + t, 1)); break
            pts.append((k, v))
        p.curve(pts, col, width=2, dash=dash)
        for k, v in pts:
            if k == int(k) and v < 1:
                fig.o.append(f'<circle cx="{p.X(k):.1f}" cy="{p.Y(v):.1f}" r="3" fill="{col if filled else PAPER}" stroke="{col}" stroke-width="1.4"/>')
        if pts[-1][1] >= 1:
            x, y = p.X(pts[-1][0]), p.Y(1)
            fig.o.append(f'<path d="M{x-5:.1f} {y-5:.1f}L{x+5:.1f} {y+5:.1f}M{x-5:.1f} {y+5:.1f}L{x+5:.1f} {y-5:.1f}" stroke="{INK}" stroke-width="1.8"/>')
    fig.text(184, 277, 'step k', anchor='middle', halo=False)
    fig.text(12, 150, 'p', anchor='middle', halo=False, fill=INK, weight=600)
    for x0, filled, t in ((60, True, 'in p'), (130, False, 'in logit z')):
        fig.o.append(f'<circle cx="{x0}" cy="{294}" r="3.5" fill="{col if filled else PAPER}" stroke="{col}" stroke-width="1.4"/>')
        fig.text(x0 + 8, 298, t, halo=False)
    for x, y, t, c, a in note: fig.text(p.X(x), p.Y(y), t, anchor=a, fill=c, weight=600)
    fig.title(title)
    fig.save(OUT + '/' + name)

pz = RR['plain-z'][-1]
panel('invariance.svg', 'Plain gradient, α = 0.25', (('plain-p', None, True), ('plain-z', '5 4', False)), PLAIN,
      ((3.9, 0.93, 'in p: leaves [0, 1]', INK, 'start'), (N, pz + 0.07, 'in logit z', INK, 'end')))
panel('invariance-natural.svg', 'Natural gradient, α = 0.25', (('nat-p', None, True), ('nat-z', '5 4', False)), NAT,
      ((9.4, 0.36, 'in p and in logit z', NAT, 'start'),))

# --- step.svg: the line search along the natural step from p = 0.9 ------------
PS = 0.9; Fp = 1 / (PS * (1 - PS)); sP = Fp ** -1 * 1.0      # s = F^-1 g with g_p = 1
betaP = math.sqrt(2 * DELTA / (sP * Fp * sP)); full = PS + betaP * sP
zfull = sig(logit(PS) + math.sqrt(2 * DELTA / (PS * (1 - PS))))
lo, hi = PS, 0.9999
while hi - lo > 1e-10:
    mid = (lo + hi) / 2; lo, hi = (mid, hi) if kl2(PS, mid) < DELTA else (lo, mid)
cross = lo
print(f'step from p = {PS}: F = {Fp:.3f}, s = {sP:.3f}, beta = {betaP:.4f}, full step to p = {full:.4f}, KL {kl2(PS, full):.5f}; true KL = delta at p = {cross:.4f}')
tries = []
for j in range(6):
    q = PS + 0.8 ** j * betaP * sP; tries.append((q, kl2(PS, q)))
    print(f'  try {j}: fraction {0.8 ** j:.3f} p {q:.4f} KL {kl2(PS, q):.5f}', 'accept' if kl2(PS, q) <= DELTA else 'reject')
    if kl2(PS, q) <= DELTA: break
print(f'  the same step in logit coordinates lands at p = {zfull:.4f}, KL {kl2(PS, zfull):.5f}')

fig = Figure(340, 300, 'KL from p = 0.9 along the natural step: the quadratic picture and the true KL, and the line search')
p = Plot(fig, (50, 44, 322, 244), (0.88, 1.0), (0, 0.05))
p.axis(at=0, xticks=(0.9, 0.92, 0.94, 0.96, 0.98, 1.0), yticks=(0, 0.02, 0.04), yaxis=0.88, fmt='{:g}')
p.hline(DELTA, col=MUTED, dash='4 3', width=1.1)
qs = [x for x in grid(0.88, 0.9985, 300)]
p.curve([(x, 0.5 * Fp * (x - PS) ** 2) for x in qs if 0.5 * Fp * (x - PS) ** 2 <= 0.05], KLC, width=1.8, dash='6 4')
p.curve([(x, kl2(PS, x)) for x in qs if kl2(PS, x) <= 0.05], KLC, width=2.4)
p.vline(full, 0, kl2(PS, full), col=MUTED, dash='2 3', width=1)
fig.o.append(f'<circle cx="{p.X(full):.1f}" cy="{p.Y(DELTA):.1f}" r="3.5" fill="{PAPER}" stroke="{KLC}" stroke-width="1.4"/>')
x, y = p.X(full), p.Y(kl2(PS, full))
fig.o.append(f'<path d="M{x-5:.1f} {y-5:.1f}L{x+5:.1f} {y+5:.1f}M{x-5:.1f} {y+5:.1f}L{x+5:.1f} {y-5:.1f}" stroke="{INK}" stroke-width="1.8"/>')
acc = tries[-1]
p.dot(acc[0], acc[1], col=NAT, r=5)
p.label(full, kl2(PS, full), f'full step: KL {fmt(kl2(PS, full))}', dx=-10, dy=4, fill=INK, weight=600, anchor='end')
p.label(acc[0], acc[1], f'0.8 × step: {fmt(acc[1])}', dx=-8, dy=-12, fill=NAT, weight=600, anchor='end')
p.label(1.0, DELTA, 'δ = 0.02', dx=-2, dy=-6, fill=MUTED, anchor='end')
p.label(0.905, 0.008, 'quadratic', dx=0, dy=0, fill=KLC)
p.label(0.905, 0.008, '½ F Δp²', dx=0, dy=14, fill=KLC)
p.label(0.961, 0.046, 'true KL', anchor='end', fill=KLC, weight=600)
fig.text(186, 280, 'new probability p', anchor='middle', halo=False)
fig.title('Where the step really lands')
fig.save(OUT + '/step.svg')
