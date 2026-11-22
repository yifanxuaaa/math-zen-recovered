# Figures and tables for the Softmax and Cross-Entropy note.
#   softmax.svg   three scores (cat, dog, fox) = (2, 1, 0.1) and their softmax at T = 1;
#                 the plain version of assets/softmax.js, same layout
#   surprise.svg  the cross-entropy loss -log p of the true class, against p
#   push.svg      a confidently wrong start, scores (-2, 3, 0) with cat the true class:
#                 the push -dL/dz = y - p on each score, the probabilities against the
#                 one-hot target, and p(cat) over 30 gradient steps (step size 1) for
#                 cross-entropy and for squared error; the plain version of assets/push.js
#   compare.svg   the pull -dL/dz on the true score against p(true), for cross-entropy
#                 (1 - p) and for squared error (4 p (1 - p)^2, all wrong mass on one class)
# It also prints the note's tables (temperature, cross-entropy vs squared error, the
# softmax Jacobian) as Markdown, and the numbers quoted in the text.
import math, sys
from plot import *

NAMES = ('cat', 'dog', 'fox')

def softmax(z, T=1.0):
    m = max(z); e = [math.exp((v - m) / T) for v in z]; s = sum(e)
    return [v / s for v in e]
def onehot(c, n=3): return [1.0 if j == c else 0.0 for j in range(n)]
def grad_ce(z, c):
    p = softmax(z); y = onehot(c, len(z)); return [p[j] - y[j] for j in range(len(z))]
def grad_mse(z, c):
    # L = sum_i (p_i - y_i)^2;  dL/dz_j = sum_i 2 (p_i - y_i) p_i (delta_ij - p_j)
    p = softmax(z); y = onehot(c, len(z)); S = sum(p[i] * (p[i] - y[i]) for i in range(len(z)))
    return [2 * p[j] * ((p[j] - y[j]) - S) for j in range(len(z))]
def run(z0, c, grad, steps=30, eta=1.0):
    zs = [list(z0)]
    for _ in range(steps):
        g = grad(zs[-1], c); zs.append([v - eta * d for v, d in zip(zs[-1], g)])
    return zs
def mse(p, y): return sum((a - b) ** 2 for a, b in zip(p, y))
def fmt(v, d=2):
    s = f'{v:.{d}f}'
    return s.replace('-', '−') if not s.startswith('-0.' + '0' * d) else s[1:]
def sig(v):  # a signed number for a push label
    return ('+' if v >= 0.005 else '−' if v <= -0.005 else '') + f'{abs(v):.2f}'

def seg(f, x1, y1, x2, y2, col=MUTED, width=1.3, dash=None, extra=''):
    f.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"' + (f' stroke-dasharray="{dash}"' if dash else '') + extra + '/>')
def rect(f, x, y, w, h, fill='none', stroke=None, opacity=1, dash=None, width=1.3):
    f.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{max(h, 0):.1f}" fill="{fill}" fill-opacity="{opacity}"' + (f' stroke="{stroke}" stroke-width="{width}"' if stroke else '') + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def arrow(f, x, y0, y1, col, width=2.4):
    """a vertical arrow from y0 to y1"""
    if abs(y1 - y0) < 8: return  # too short to read as an arrow; the label still gives the number
    seg(f, x, y0, x, y1, col, width, extra=' stroke-linecap="round"')
    d = 1 if y1 > y0 else -1
    f.o.append(f'<path d="M{x - 5:.1f} {y1 - 6 * d:.1f}L{x:.1f} {y1:.1f}L{x + 5:.1f} {y1 - 6 * d:.1f}" fill="none" stroke="{col}" stroke-width="{width * 0.75:.2f}" stroke-linecap="round" stroke-linejoin="round"/>')

# ---- softmax.svg: the same frame as softmax.js -------------------------------------
SM = dict(zx=(44, 86, 128), px=(222, 264, 306), bar=26, zr=(-4, 4), ztop=56, zbot=200, pbase=200, ptop=60)
def softmax_svg(out, z=(2.0, 1.0, 0.1), T=1.0):
    p = softmax(z, T)
    zero = (SM['ztop'] + SM['zbot']) / 2
    Yz = lambda v: zero - v * (SM['zbot'] - SM['ztop']) / (SM['zr'][1] - SM['zr'][0])
    Yp = lambda v: SM['pbase'] - v * (SM['pbase'] - SM['ptop'])
    alt = (f'Three scores, cat {z[0]:g}, dog {z[1]:g} and fox {z[2]:g}, drawn as bars from zero, become three probabilities, '
           f'{p[0]:.2f}, {p[1]:.2f} and {p[2]:.2f}: each score is exponentiated, then divided by the sum. '
           'The largest score gets the largest probability, and the probabilities add up to 1.')
    f = Figure(340, 250, alt)
    seg(f, 20, SM['ztop'], 20, SM['zbot'], width=1)
    for t in (-4, 0, 4):
        seg(f, 16, Yz(t), 20, Yz(t), width=1); f.text(13, Yz(t) + 4, fmt(t, 0), anchor='end', halo=False)
    seg(f, 24, zero, 150, zero, col=RULE, width=1)
    w = SM['bar']
    for j, x in enumerate(SM['zx']):
        top, bot = sorted((Yz(z[j]), zero))
        rect(f, x - w / 2, top, w, bot - top, fill=GOAL, stroke=GOAL, opacity=0.22)
        ly = Yz(z[j]) - 6 if z[j] >= 0 else Yz(z[j]) + 15
        f.text(x, ly, fmt(z[j], 1), anchor='middle', fill=INK, weight=600)
        f.text(x, 218, NAMES[j], anchor='middle')
    # the move in the middle
    arrow_y = 118
    f.o.append(f'<path d="M156 {arrow_y}L196 {arrow_y}M190 {arrow_y - 5}L196 {arrow_y}L190 {arrow_y + 5}" fill="none" stroke="{MUTED}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>')
    f.text(176, arrow_y - 10, 'exp', anchor='middle', fill=INK)
    f.text(176, arrow_y + 20, '÷ sum', anchor='middle', fill=INK)
    seg(f, 202, SM['pbase'], 328, SM['pbase'], width=1)
    seg(f, 202, SM['ptop'], 328, SM['ptop'], col=RULE, width=1, dash='3 4')
    f.text(330, SM['ptop'] - 4, '1', anchor='end', halo=False)
    for j, x in enumerate(SM['px']):
        rect(f, x - w / 2, Yp(p[j]), w, SM['pbase'] - Yp(p[j]), fill=GOAL, stroke=GOAL, opacity=0.55)
        f.text(x, Yp(p[j]) - 6, f'{p[j]:.2f}', anchor='middle', fill=INK, weight=600)
        f.text(x, 218, NAMES[j], anchor='middle')
    f.text(86, 238, 'scores z', anchor='middle', fill=INK, halo=False)
    f.text(264, 238, 'probabilities p', anchor='middle', fill=INK, halo=False)
    f.title(f'Scores to probabilities, T = {T:g}')
    f.save(out + '/softmax.svg')
    return p

# ---- surprise.svg --------------------------------------------------------------------
def surprise_svg(out):
    alt = ('The cross-entropy loss minus log p against p, the probability the model gives the true class. '
           'It is 0 at p = 1, 0.11 at p = 0.9, 0.69 at p = 0.5, 2.30 at p = 0.1 and 4.61 at p = 0.01, '
           'and it grows without bound as p goes to 0.')
    f = Figure(340, 236, alt)
    p_ = Plot(f, (40, 36, 324, 196), (0, 1), (0, 5.2))
    p_.axis(at=0, xticks=(0, 0.25, 0.5, 0.75, 1), yticks=(0, 1, 2, 3, 4, 5), yaxis=0)
    lo = math.exp(-5.2)
    pts = [(lo * (1 / lo) ** (i / 400), 0) for i in range(401)]
    p_.curve([(x, -math.log(x)) for x, _ in pts], GOAL, width=2.2)
    for x, dx, anchor in ((0.9, 0, 'middle'), (0.5, 0, 'middle'), (0.1, 8, 'start'), (0.01, 8, 'start')):
        y = -math.log(x)
        p_.dot(x, y, r=4)
        p_.label(x, y, f'p = {x:g}: {y:.2f}', dx=dx if dx else 0, dy=-10 if dx == 0 else 4, anchor=anchor, fill=INK, weight=600)
    f.text(182, 228, 'p, the probability of the true class', anchor='middle', halo=False)
    f.title('Cross-entropy, the surprise −log p')
    f.save(out + '/surprise.svg')

# ---- push.svg: the same frame as push.js ------------------------------------------------
PU = dict(x=(80, 175, 270), zr=(-5, 5), ztop=50, zbot=140, unit=40, pbase=244, ptop=174, bar=34,
          plot=(40, 288, 324, 352), steps=30)
START = (-2.0, 3.0, 0.0)
def push_svg(out, z=START, c=0):
    p = softmax(z); g = grad_ce(z, c)
    runs = {k: run(z, c, gr, PU['steps']) for k, gr in (('ce', grad_ce), ('mse', grad_mse))}
    track = {k: [softmax(v)[c] for v in zs] for k, zs in runs.items()}
    zero = (PU['ztop'] + PU['zbot']) / 2
    Yz = lambda v: zero - v * (PU['zbot'] - PU['ztop']) / (PU['zr'][1] - PU['zr'][0])
    Yp = lambda v: PU['pbase'] - v * (PU['pbase'] - PU['ptop'])
    ce_at = next(i for i, v in enumerate(track['ce']) if v >= 0.9)
    mse_at = next(i for i, v in enumerate(track['mse']) if v >= 0.9) if max(track['mse']) >= 0.9 else None
    alt = (f'A confidently wrong start: the scores of cat, dog and fox are {z[0]:g}, {z[1]:g} and {z[2]:g}, and the true class is cat. '
           f'The probabilities are {p[0]:.2f}, {p[1]:.2f} and {p[2]:.2f}, against the target 1, 0, 0. '
           f'An arrow on each score shows the push minus (p − y): cat up by {-g[0]:.2f}, dog down by {g[1]:.2f}, fox down by {g[2]:.2f}. '
           f'Below, the probability of cat over 30 gradient steps: with cross-entropy it passes 0.9 at step {ce_at}; '
           f'with squared error it stays under 0.1 until step {next(i for i, v in enumerate(track["mse"]) if v >= 0.1)}.')
    f = Figure(340, 372, alt)
    # scores
    seg(f, 34, PU['ztop'], 34, PU['zbot'], width=1)
    for t in (-4, 0, 4):
        seg(f, 30, Yz(t), 34, Yz(t), width=1); f.text(27, Yz(t) + 4, fmt(t, 0), anchor='end', halo=False)
    seg(f, 38, zero, 324, zero, col=RULE, width=1)
    for j, x in enumerate(PU['x']):
        col = GOAL if j == c else LINE
        y0 = Yz(z[j]); push = -g[j]
        arrow(f, x, y0 - 9 * (1 if push > 0 else -1), y0 - 9 * (1 if push > 0 else -1) - push * PU['unit'], col)
        f.o.append(f'<circle cx="{x}" cy="{y0:.1f}" r="7" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
        f.text(x + 12, y0 - push * PU['unit'] / 2 - (6 if push > 0 else -10), sig(push), fill=col, weight=600)
    # probabilities against the target
    w = PU['bar']
    seg(f, 38, PU['pbase'], 324, PU['pbase'], width=1)
    for j, x in enumerate(PU['x']):
        col = GOAL if j == c else LINE
        if j == c: rect(f, x - w / 2 - 3, PU['ptop'], w + 6, PU['pbase'] - PU['ptop'], stroke=GOAL, dash='4 3', width=1.3)
        rect(f, x - w / 2, Yp(p[j]), w, PU['pbase'] - Yp(p[j]), fill=col, stroke=col, opacity=0.5)
        f.text(x, Yp(p[j]) - 6, f'{p[j]:.2f}', anchor='middle', fill=INK, weight=600)
        f.text(x, 262, NAMES[j] + (' · true' if j == c else ''), anchor='middle', fill=GOAL if j == c else MUTED, weight=600 if j == c else None)
    f.text(30, PU['ptop'] + 4, '1', anchor='end', halo=False)
    # p(true) by step
    x0, y0_, x1, y1 = PU['plot']
    pl = Plot(f, PU['plot'], (0, PU['steps']), (0, 1))
    pl.axis(at=0, xticks=(0, 10, 20, 30), yticks=(0, 1), yaxis=0)
    pl.hline(1, col=RULE, dash='3 4', width=1)
    pl.curve([(i, v) for i, v in enumerate(track['mse'])], LINE, width=1.8, dash='5 4')
    pl.curve([(i, v) for i, v in enumerate(track['ce'])], GOAL, width=2.2)
    pl.dot(0, track['ce'][0], r=4)
    f.text(x0 + 6, y0_ - 6, f'p({NAMES[c]})', fill=INK, weight=600)
    f.text(x0 + 60, y0_ - 6, 'cross-entropy', fill=GOAL, weight=600)
    f.text(x0 + 156, y0_ - 6, 'squared error', fill=LINE, weight=600)
    f.text((pl.X(20) + pl.X(30)) / 2, y1 + 16, 'step', anchor='middle', halo=False)
    f.title('Cross-entropy: push each score by y − p')
    f.save(out + '/push.svg')
    return track, runs, ce_at, mse_at

# ---- compare.svg ----------------------------------------------------------------------------
def compare_svg(out):
    alt = ('The pull on the true score, minus the gradient of the loss, against p, the probability of the true class. '
           'For cross-entropy it is 1 − p: largest, nearly 1, when the model is confidently wrong. '
           'For squared error it is 4p(1 − p)²: it peaks at 0.59 at p = 1/3 and falls to 0 as p goes to 0. '
           'At p = 0.01 the two pulls are 0.99 and 0.04.')
    f = Figure(340, 244, alt)
    pl = Plot(f, (40, 40, 324, 200), (0, 1), (0, 1.08))
    f.o.append(f'<rect x="{pl.X(0):.1f}" y="40" width="{pl.X(0.1) - pl.X(0):.1f}" height="160" fill="{LINE}" fill-opacity="0.08"/>')
    pl.axis(at=0, xticks=(0, 0.25, 0.5, 0.75, 1), yticks=(0, 0.5, 1), yaxis=0)
    xs = grid(0, 1, 300)
    pl.curve([(x, 1 - x) for x in xs], GOAL, width=2.2)
    pl.curve([(x, 4 * x * (1 - x) ** 2) for x in xs], LINE, width=2.2)
    pl.dot(0.01, 0.99, r=4); pl.dot(0.01, 4 * 0.01 * 0.99 ** 2, col=LINE, r=4)
    pl.label(0.62, 0.62, 'cross-entropy', fill=GOAL, weight=600)
    pl.label(0.62, 0.62, '1 − p', dy=15, fill=GOAL, weight=600)
    pl.label(0.22, 0.28, 'squared error', fill=LINE, weight=600)
    pl.label(0.22, 0.28, '4p(1 − p)²', dy=15, fill=LINE, weight=600)
    pl.label(0.01, 0.99, '0.99', dx=10, dy=4, fill=INK, weight=600)
    pl.label(0.01, 0.04, '0.04', dx=10, dy=-4, fill=INK, weight=600)
    pl.label(0.015, 0.62, 'confidently', fill=LINE)
    pl.label(0.015, 0.62, 'wrong', dy=14, fill=LINE)
    f.text(182, 236, 'p, the probability of the true class', anchor='middle', halo=False)
    f.title('The pull on the true score, −∂L/∂z')
    f.save(out + '/compare.svg')

# ---- tables -------------------------------------------------------------------------------
def tables(z=(2.0, 1.0, 0.1)):
    print('\nTemperature, scores', z)
    print('| $T$ | $p_\\text{cat}$ | $p_\\text{dog}$ | $p_\\text{fox}$ |')
    print('| --- | --- | --- | --- |')
    for T in (0.25, 0.5, 1, 2, 5):
        p = softmax(z, T); print(f'| {T:g} | {p[0]:.3f} | {p[1]:.3f} | {p[2]:.3f} |')
    print('\nCross-entropy vs squared error, scores (0, s, 0), true class first')
    print('| $s$ | $p_\\text{true}$ | CE | CE pull | SE | SE pull |')
    print('| --- | --- | --- | --- | --- | --- |')
    for s in (0, 2, 4, 6, 8):
        zz = (0.0, float(s), 0.0); p = softmax(zz); y = onehot(0)
        print(f'| {s} | {p[0]:.4f} | {-math.log(p[0]):.2f} | {-grad_ce(zz, 0)[0]:.3f} | {mse(p, y):.2f} | {-grad_mse(zz, 0)[0]:.4f} |')
    p = softmax(z)
    print('\nJacobian diag(p) - p p^T at', [round(v, 3) for v in p])
    print('|  | $z_\\text{cat}$ | $z_\\text{dog}$ | $z_\\text{fox}$ |')
    print('| --- | --- | --- | --- |')
    for i in range(3):
        row = [p[i] * ((1 if i == j else 0) - p[j]) for j in range(3)]
        print(f'| $p_\\text{{{NAMES[i]}}}$ | ' + ' | '.join(fmt(v, 3) for v in row) + ' |')

if __name__ == '__main__':
    out = sys.argv[1]
    p = softmax_svg(out)
    print('softmax(2, 1, 0.1) =', [round(v, 4) for v in p], ' sum e^z =', round(sum(math.exp(v) for v in (2, 1, 0.1)), 3))
    surprise_svg(out)
    track, runs, ce_at, mse_at = push_svg(out)
    print('push start p =', [round(v, 4) for v in softmax(START)], ' CE loss', round(-math.log(softmax(START)[0]), 3),
          ' grad CE', [round(v, 4) for v in grad_ce(START, 0)], ' grad MSE', [round(v, 4) for v in grad_mse(START, 0)])
    for k in ('ce', 'mse'):
        print(k, 'p(cat) by step:', ' '.join(f'{v:.2f}' for v in track[k]))
    print('CE passes 0.9 at step', ce_at, '; MSE passes 0.1 at step', next(i for i, v in enumerate(track['mse']) if v >= 0.1), 'and 0.9 at', mse_at)
    print('CE scores after 30 steps', [round(v, 2) for v in runs['ce'][-1]])
    compare_svg(out)
    tables()
