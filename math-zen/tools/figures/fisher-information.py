# Figures for the Fisher information note.
#   steps.svg      the same step in p moves a coin by very different KL amounts
#   score.svg      each sample's log-likelihood and its slope at θ (the score)
#   sharpness.svg  the expected log-likelihood is sharper when σ is smaller
#   ball.svg       the exact KL ball and the Fisher ellipse in the logits of a
#                  3-action softmax, at three places (still version of ball.js)
# It also prints the numbers quoted in the note.
import math, sys
from plot import *

OUT = sys.argv[1]
REIN = '#6f4045'          # --color-reinforcement-ink: the KL ellipse, dashed
RULE_LINE = '#b8c2ad'     # region boundaries in the logit plane

def kl_bern(p, q): return p*math.log(p/q) + (1-p)*math.log((1-p)/(1-q))
def fisher_bern(p): return 1/(p*(1-p))

# --- Numbers for the note --------------------------------------------------
print('Bernoulli, a step of 0.01 in p: p, F(p), exact KL, half F d^2, F in the logit')
for p in (0.5, 0.1, 0.02, 0.01):
    print(f'  {p:5}  F={fisher_bern(p):8.2f}  KL={kl_bern(p, p+0.01):.6f}  quad={0.5*fisher_bern(p)*1e-4:.6f}  F_logit={p*(1-p):.4f}')
print(f'  ratio KL(0.01->0.02)/KL(0.5->0.51) = {kl_bern(0.01,0.02)/kl_bern(0.5,0.51):.1f}')
print(f'  ratio KL(0.02->0.03)/KL(0.5->0.51) = {kl_bern(0.02,0.03)/kl_bern(0.5,0.51):.1f}')
print('Bernoulli, a step of 1 in the logit z (p = sigmoid z):')
sig = lambda z: 1/(1+math.exp(-z))
for z in (0.0, -2.2, -4.6):
    print(f'  z={z:5} p={sig(z):.4f}  KL={kl_bern(sig(z), sig(z+1)):.5f}  quad={0.5*sig(z)*(1-sig(z)):.5f}')

# --- steps.svg: the same Δp, different KL ----------------------------------
D = 0.01
fig = Figure(340, 262, 'The KL divergence of a coin from p to p + 0.01, against p, with the Fisher prediction')
box = (46, 40, 326, 222); x0, y0, x1, y1 = box
p = Plot(fig, box, (0, 1), (0, 0.006))
p.axis(xticks=(0.25, 0.5, 0.75, 1), fmt='{:g}')
o = fig.o
xa = p.X(0)
o.append(f'<line x1="{xa:.1f}" y1="{y0}" x2="{xa:.1f}" y2="{y1}" stroke="{MUTED}" stroke-width="1"/>')
for t in (0.002, 0.004, 0.006):
    o.append(f'<line x1="{xa-4:.1f}" y1="{p.Y(t):.1f}" x2="{xa:.1f}" y2="{p.Y(t):.1f}" stroke="{MUTED}" stroke-width="1"/>')
    fig.text(xa-7, p.Y(t)+4, f'{t:g}', anchor='end', halo=False)
o.append(f'<clipPath id="steps-clip"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#steps-clip)">')
ps = [0.004 + (0.985-0.004)*i/600 for i in range(601)]
p.curve([(q, 0.5*fisher_bern(q)*D*D) for q in ps], REIN, width=2, dash='6 4')
p.curve([(q, kl_bern(q, q+D)) for q in ps], INK, width=2.4)
o.append('</g>')
for q, dx, anchor in ((0.5, 0, 'middle'), (0.02, 8, 'start')):
    k = kl_bern(q, q+D)
    p.dot(q, k, col=PAPER, r=4.5)
    p.label(q, k, f'{q:g} → {q+D:g}: {k:.4f}', dx=dx, dy=-10, anchor=anchor, fill=INK, weight=600)
p.label(0.62, 0.0036, 'exact KL', fill=INK, weight=600)
p.label(0.62, 0.0029, '½ F(p) · 0.01²', fill=REIN, weight=600)
fig.text(12, 254, 'Horizontal: p, the chance of heads.', halo=False)
fig.title('One step of 0.01 in p, from different p')
fig.save(OUT + '/steps.svg')

# --- score.svg: per-sample log-likelihoods and their slopes ----------------
# N(θ', 1) with true θ = 0; samples at the 10th, 30th, 50th, 70th and 90th
# percentiles. log p_θ'(x) = −(x − θ')²/2 + const; the score at θ = 0 is x.
# Each curve is shifted by a constant so that all pass through 0 at θ: a
# constant changes no slope, and the fan of tangents shows the scores.
Z = [-1.2816, -0.5244, 0.0, 0.5244, 1.2816]
fig = Figure(340, 262, 'Log-likelihoods of five samples of a normal distribution with mean 0, as functions of the mean being tried, each shifted to pass through 0 at the true mean. Their slopes there, the scores, are −1.28, −0.52, 0, 0.52 and 1.28, and average to 0; so does the slope of the expected log-likelihood.')
box = (34, 40, 326, 222); x0, y0, x1, y1 = box
p = Plot(fig, box, (-3, 3), (-4.6, 1.6))
p.axis(at=-4.6, xticks=(-2, -1, 1, 2), fmt='{:g}')
o = fig.o
o.append(f'<clipPath id="score-clip"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#score-clip)">')
ts = grid(-3, 3, 300)
for x in Z:
    p.curve([(t, x*t - t*t/2) for t in ts], RULE_LINE, width=1.4)
p.curve([(t, -t*t/2) for t in ts], INK, width=2.6)
o.append('</g>')
p.vline(0, -4.6, 1.6, col=MUTED, dash='3 4', width=1)
H = 0.75
for x in Z:                                        # the tangent at θ = 0: slope x
    p.curve([(-H, -x*H), (H, x*H)], LINE, width=2.2)
for x in Z:
    if x == 0: continue
    p.label(H, x*H, f'{x:+.2f}'.replace('-', '−'), dx=5, dy=4, fill=LINE, weight=600)
p.dot(0, 0, col=PAPER, r=4)
p.label(-1.25, -1.15, 'average', anchor='end', fill=INK, weight=600)
p.label(-2.95, 1.25, 'scores: slopes at θ', fill=LINE, weight=600)
p.label(3, -4.6, 'θ′', dx=-2, dy=16, anchor='end', fill=INK)
p.label(0, -4.6, 'θ', dy=16, anchor='middle', fill=INK)
fig.text(12, 254, 'Thin: five samples, moved to meet at θ.', halo=False)
fig.title('Each sample pulls; on average the pulls cancel')
fig.save(OUT + '/score.svg')

# --- sharpness.svg: expected log-likelihood for three σ --------------------
fig = Figure(340, 262, 'The expected log-likelihood of a normal mean, minus its peak value, for σ = 0.5, 1 and 2: the curvature at the peak is the Fisher information 4, 1 and 0.25')
box = (34, 40, 326, 222); x0, y0, x1, y1 = box
p = Plot(fig, box, (-3, 3), (-4.2, 0.6))
p.axis(at=-4.2, xticks=(-2, -1, 1, 2), fmt='{:g}')
o = fig.o
o.append(f'<clipPath id="sharp-clip"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#sharp-clip)">')
for s, op in ((2, 0.45), (1, 0.7), (0.5, 1.0)):
    o.append(f'<g opacity="{op}">'); p.curve([(t, -t*t/(2*s*s)) for t in ts], INK, width=2.4); o.append('</g>')
o.append('</g>')
p.dot(0, 0, col=PAPER, r=4)
p.label(0, -3.9, 'σ = 0.5, F = 4', anchor='middle', fill=INK, weight=600)
p.label(1.72, -1.45, 'σ = 1, F = 1', fill=INK, weight=600)
p.label(1.35, -0.12, 'σ = 2, F = 0.25', fill=INK, weight=600)
p.label(3, -4.2, 'θ′', dx=-2, dy=16, anchor='end', fill=INK)
p.label(0, -4.2, 'θ', dy=16, anchor='middle', fill=INK)
fig.text(12, 254, 'Each curve is −½ F θ′²: minus the KL from θ to θ′.', halo=False)
fig.title('A sharper peak is more information')
fig.save(OUT + '/sharpness.svg')

# --- ball.svg: KL ball and Fisher ellipse in the logit plane ---------------
# Three actions with logits (z1, z2, 0). KL(π_θ ‖ π_θ+d) = LSE(z + d) − LSE(z) − pᵀd.
def lse(z): m = max(z); return m + math.log(sum(math.exp(v-m) for v in z))
def probs(t): z = (t[0], t[1], 0.0); l = lse(z); return [math.exp(v-l) for v in z]
def kl_soft(t, d):
    pr = probs(t)
    return lse((t[0]+d[0], t[1]+d[1], 0.0)) - lse((t[0], t[1], 0.0)) - pr[0]*d[0] - pr[1]*d[1]
def fisher_soft(t):
    a, b, _ = probs(t)
    return ((a*(1-a), -a*b), (-a*b, b*(1-b)))
def ray(t, u, delta):
    lo, hi = 0.0, 1.0
    while kl_soft(t, (hi*u[0], hi*u[1])) < delta and hi < 80: hi *= 2
    for _ in range(60):
        mid = (lo+hi)/2
        if kl_soft(t, (mid*u[0], mid*u[1])) < delta: lo = mid
        else: hi = mid
    return lo
def ellipse_r(t, u, delta):
    F = fisher_soft(t)
    q = u[0]*(F[0][0]*u[0] + F[0][1]*u[1]) + u[1]*(F[1][0]*u[0] + F[1][1]*u[1])
    return math.sqrt(2*delta/q)

DELTA = 0.05
SPOTS = [(0.0, 0.0), (3.0, 0.0), (-1.5, -1.5)]
print(f'Softmax over 3 actions, logits (z1, z2, 0), delta = {DELTA}:')
for t in SPOTS:
    F = fisher_soft(t)
    tr = F[0][0]+F[1][1]; det = F[0][0]*F[1][1]-F[0][1]**2
    l1 = tr/2 + math.sqrt(tr*tr/4-det); l2 = tr/2 - math.sqrt(tr*tr/4-det)
    worst = 0
    for i in range(360):
        a = 2*math.pi*i/360; u = (math.cos(a), math.sin(a))
        worst = max(worst, abs(ray(t, u, DELTA)/ellipse_r(t, u, DELTA) - 1))
    print(f'  theta={t} p={[round(v,3) for v in probs(t)]} F={[[round(v,4) for v in r] for r in F]} eig={l1:.4f},{l2:.4f} '
          f'axes={math.sqrt(2*DELTA/l1):.2f},{math.sqrt(2*DELTA/l2):.2f} max radius gap={worst:.1%}')
for dl in (0.01, 0.05, 0.2):
    t = (3.0, 0.0); worst = 0
    for i in range(360):
        a = 2*math.pi*i/360; u = (math.cos(a), math.sin(a))
        worst = max(worst, abs(ray(t, u, dl)/ellipse_r(t, u, dl) - 1))
    print(f'  at (3, 0), delta={dl}: max radius gap {worst:.1%}')

fig = Figure(340, 340, 'The plane of two logits of a three-action softmax, the third fixed at 0. Around three points, the exact KL ball of radius 0.05, solid, and the Fisher ellipse, dashed. At the centre both are small and nearly the same; where one action is nearly certain both stretch far, and the exact ball is lopsided.')
box = (34, 34, 326, 326); x0, y0, x1, y1 = box
p = Plot(fig, box, (-3.5, 6.5), (-3.5, 6.5))
o = fig.o
o.append(f'<clipPath id="ball-clip"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#ball-clip)">')
for seg in (((0, 0), (6.5, 6.5)), ((0, 0), (0, -3.5)), ((0, 0), (-3.5, 0))):
    p.curve(list(seg), RULE_LINE, width=1.2, dash='4 4')
for (zx, zy), name in (((5.0, 3.6), 'a₁ likely'), ((0.3, 5.6), 'a₂ likely'), ((-3.3, 0.6), 'a₃ likely')):
    p.label(zx, zy, name, fill=MUTED)
for t in SPOTS:
    angles = [2*math.pi*i/240 for i in range(241)]
    ex = []; el = []
    for a in angles:
        u = (math.cos(a), math.sin(a))
        r = ray(t, u, DELTA); ex.append((t[0]+r*u[0], t[1]+r*u[1]))
        r = ellipse_r(t, u, DELTA); el.append((t[0]+r*u[0], t[1]+r*u[1]))
    p.curve(ex, INK, width=2.2)
    p.curve(el, REIN, width=2, dash='6 4')
    p.dot(t[0], t[1], col=PAPER, r=4)
o.append('</g>')
# axes through 0
o.append(f'<line x1="{x0}" y1="{p.Y(0):.1f}" x2="{x1}" y2="{p.Y(0):.1f}" stroke="{MUTED}" stroke-width="0.8" opacity="0.5"/>')
o.append(f'<line x1="{p.X(0):.1f}" y1="{y0}" x2="{p.X(0):.1f}" y2="{y1}" stroke="{MUTED}" stroke-width="0.8" opacity="0.5"/>')
for t in (-2, 2, 4, 6):
    fig.text(p.X(t), p.Y(0)+14, f'{t}'.replace('-', '−'), anchor='middle')
    fig.text(p.X(0)-5, p.Y(t)+4, f'{t}'.replace('-', '−'), anchor='end')
p.label(6.4, 0, 'z₁', dy=-6, anchor='end', fill=INK, weight=600)
p.label(0, 6.4, 'z₂', dx=6, dy=8, fill=INK, weight=600)
fig.text(12, 334, 'Solid: the exact KL is 0.05. Dashed: ½ dᵀF d = 0.05.', halo=False)
fig.title('KL balls in the logit plane')
fig.save(OUT + '/ball.svg')
