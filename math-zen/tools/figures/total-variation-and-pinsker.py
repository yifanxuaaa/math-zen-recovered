# Figures for the Total Variation and Pinsker's Inequality note.
#   overlap.svg   a fair die P and a loaded die Q = (.05, .10, .15, .20, .20, .30), side by
#                 side on each face: the overlap min(P, Q) shaded, the part of each bar
#                 above the other in its own colour; the event A = {1, 2, 3} where P > Q
#   dice.svg      the plain version of assets/dice.js, same layout: the two dice, the two
#                 rulers of the maximal coupling (the overlap pieces at the same place on
#                 both, then each die's excess), the last of 500 seeded rolls, and the
#                 share of rolls where the dice differ, settling at D_TV = 0.20
#   pinsker.svg   the two-outcome step of the proof: for coins with heads probability
#                 p = 0.5 and q, the KL divergence kl(0.5, q) against 2 (0.5 - q)^2
#   loose-half.svg, loose-small.svg
#                 how loose Pinsker is: TV = |p - q| against sqrt(KL(P || Q) / 2) for coins,
#                 with Q's heads probability q = 0.5 and q = 0.05
# It also prints the numbers quoted in the note.
# KL is in nats throughout.
import math, random, sys
from plot import *

P_ = '#6f4045'   # --color-reinforcement-ink: P, the old policy pi in TRPO
Q_ = '#cf7b26'   # --color-plot-orange: Q, the new policy pi~ in TRPO
BLUE = '#3275b4' # --color-plot-blue

P = [1 / 6] * 6
Q = [0.05, 0.10, 0.15, 0.20, 0.20, 0.30]

def tv(p, q): return 0.5 * sum(abs(a - b) for a, b in zip(p, q))
def kl(p, q):
    s = 0.0
    for a, b in zip(p, q):
        if a == 0: continue
        if b == 0: return math.inf
        s += a * math.log(a / b)
    return s
def kl2(p, q): return kl([p, 1 - p], [q, 1 - q])
def fmt(v, d=2): return f'{v:.{d}f}'.replace('-', '−')
DTV = 'D<tspan baseline-shift="sub" font-size="9">TV</tspan>'

def seg(f, x1, y1, x2, y2, col=MUTED, width=1.3, dash=None, extra=''):
    f.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"' + (f' stroke-dasharray="{dash}"' if dash else '') + extra + '/>')
def rect(f, x, y, w, h, fill='none', stroke=None, opacity=1, width=1.3, extra=''):
    f.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(w, 0):.1f}" height="{max(h, 0):.1f}" fill="{fill}" fill-opacity="{opacity}"' + (f' stroke="{stroke}" stroke-width="{width}"' if stroke else '') + extra + '/>')

# ---- the bars: the same frame as dice.js ------------------------------------------
# Six faces; on each, P's bar on the left and Q's on the right. The part of both
# bars below the lower one is the overlap (green); the part of the higher bar
# above it is that die's excess, in its colour. Shared by overlap.svg and dice.svg.
BARS = dict(x0=40, slot=47, base=150, top=40, cap=0.45, w=18)
def bar_y(v): return BARS['base'] - v / BARS['cap'] * (BARS['base'] - BARS['top'])
def bars(f, p, q, ticks=True):
    b = BARS
    if ticks:
        for t in (0.2, 0.4):
            y = bar_y(t)
            seg(f, b['x0'] - 4, y, 322, y, RULE, 1)
            f.text(b['x0'] - 7, y + 4, f'{t:g}', anchor='end', halo=False)
    seg(f, b['x0'] - 4, b['base'], 322, b['base'], MUTED, 1)
    for i in range(6):
        cx = b['x0'] + b['slot'] * (i + 0.5)
        lo = min(p[i], q[i])
        for v, x, col in ((p[i], cx - b['w'] - 1, P_), (q[i], cx + 1, Q_)):
            rect(f, x, bar_y(lo), b['w'], b['base'] - bar_y(lo), GOAL, opacity=0.3)
            if v > lo: rect(f, x, bar_y(v), b['w'], bar_y(lo) - bar_y(v), col, opacity=0.35)
            rect(f, x, bar_y(v), b['w'], b['base'] - bar_y(v), 'none', col, width=1.5)
        f.text(cx, b['base'] + 15, str(i + 1), anchor='middle', fill=INK, halo=False)

def overlap_svg(out):
    t, over = tv(P, Q), sum(min(a, b) for a, b in zip(P, Q))
    A = [i for i in range(6) if P[i] > Q[i]]
    PA, QA = sum(P[i] for i in A), sum(Q[i] for i in A)
    alt = ('A fair die P, 1/6 on every face, and a loaded die Q with probabilities 0.05, 0.10, 0.15, 0.20, 0.20 and 0.30, '
           'drawn side by side on each face. The part of the two bars that both reach is shaded green: the overlap, 0.80 in all. '
           'Above it, the part of the higher bar is in that die\'s colour: P is higher on faces 1, 2 and 3 by 0.20 in all, '
           'Q is higher on faces 4, 5 and 6 by 0.20 in all. The total variation distance is this 0.20. '
           f'On the event A = 1, 2, 3, P(A) − Q(A) = {PA:.2f} − {QA:.2f} = {PA - QA:.2f}, the largest difference any event can show.')
    f = Figure(340, 240, alt)
    f.title('A fair die P and a loaded die Q')
    bars(f, P, Q)
    b = BARS
    xa, xb = b['x0'] + 2, b['x0'] + b['slot'] * 3 - 2
    y = b['base'] + 30
    seg(f, xa, y - 5, xa, y); seg(f, xa, y, xb, y); seg(f, xb, y - 5, xb, y)
    f.text((xa + xb) / 2, y + 16, f'A: P(A) − Q(A) = {PA:.2f} − {QA:.2f} = {PA - QA:.2f}', anchor='middle', fill=INK, weight=600)
    # key
    ky = 222
    for x, col, op, text in ((14, GOAL, 0.3, f'both: {over:.2f}'), (112, P_, 0.35, f'P above Q: {t:.2f}'), (226, Q_, 0.35, f'Q above P: {t:.2f}')):
        rect(f, x, ky - 9, 12, 10, col, opacity=op)
        f.text(x + 17, ky, text, halo=False)
    f.save(out + '/overlap.svg')
    print(f'overlap: TV = {t:.4f}, overlap = {over:.4f}, A = {[i + 1 for i in A]}, P(A) = {PA:.4f}, Q(A) = {QA:.4f}')
    print(f'  KL(P||Q) = {kl(P, Q):.4f}, sqrt(KL/2) = {math.sqrt(kl(P, Q) / 2):.4f}, KL(Q||P) = {kl(Q, P):.4f}')
    print(f'  independent rolls differ with probability 1 - sum p q = {1 - sum(a * b for a, b in zip(P, Q)):.4f}')
    print(f'  pooled coins: kl({PA:.2f}, {QA:.2f}) = {kl2(PA, QA):.4f}, 2 TV^2 = {2 * t * t:.4f}')

# ---- the rulers of the maximal coupling ----------------------------------------------
# Each ruler is [0, 1] laid out as pieces: first the overlap min(P, Q) of each face,
# at the same place on both rulers, then the die's own excess, face by face. One
# pointer U read on both rulers is a maximal coupling: inside the overlap the dice
# agree, past it (a stretch of length D_TV) they differ, because the faces where
# P has excess are not the faces where Q has.
RUL = dict(x0=76, x1=322, yx=200, yy=232, h=20)
def pieces(p, q):
    over = [(i, min(p[i], q[i])) for i in range(6)]
    return over + [(i, p[i] - q[i]) for i in range(6) if p[i] > q[i]], over + [(i, q[i] - p[i]) for i in range(6) if q[i] > p[i]]
def read(ps, u):
    s = 0.0
    for i, w in ps:
        s += w
        if u < s: return i
    return ps[-1][0]
def RX(u): return RUL['x0'] + u * (RUL['x1'] - RUL['x0'])

def dice_svg(out, rolls=500, seed=7):
    rng = random.Random(seed)
    px, qy = pieces(P, Q)
    t = tv(P, Q)
    diff, rate, us = 0, [], []
    for n in range(1, rolls + 1):
        u = rng.random(); us.append(u)
        diff += read(px, u) != read(qy, u)
        rate.append(diff / n)
    u = us[-1]
    x, y = read(px, u), read(qy, u)
    alt = ('The same two dice, P fair and Q loaded, and a way to roll them together so that they agree as often as possible. '
           'Two rulers from 0 to 1 hold the probabilities of the faces: first the overlap of each face, at the same place on both rulers, '
           f'then the excess of P on one ruler and the excess of Q on the other, the last stretch, {t:.2f} long. '
           'One random pointer is read on both rulers: inside the overlap the dice show the same face, in the last stretch they differ. '
           f'Below, over {rolls} rolls, the share of rolls where the two dice differ settles at {rate[-1]:.2f}, near the total variation distance {t:.2f}.')
    f = Figure(340, 420, alt)
    f.title('Two dice rolled together')
    bars(f, P, Q)
    rulers(f, px, qy, u, u, x, y)
    rate_plot(f, rate, t, rolls)
    f.save(out + '/dice.svg')
    print(f'dice: {rolls} rolls, seed {seed}: the dice differ in {diff} ({diff / rolls:.4f}); TV = {t:.4f}; last roll X = {x + 1}, Y = {y + 1}')

def rulers(f, px, qy, ux, uy, x, y):
    r = RUL
    f.text(12, 186, 'One pointer reads both rulers', fill=INK, weight=600, halo=False)
    for ps, top, col in ((px, r['yx'], P_), (qy, r['yy'], Q_)):
        s = 0.0
        for k, (i, w) in enumerate(ps):
            if w <= 0: continue
            fill, op = (GOAL, 0.3) if k < 6 else (col, 0.35)
            rect(f, RX(s), top, RX(s + w) - RX(s), r['h'], fill, opacity=op, extra=f' stroke="{PAPER}" stroke-width="1"')
            if RX(s + w) - RX(s) > 11: f.text((RX(s) + RX(s + w)) / 2, top + 14, str(i + 1), anchor='middle', fill=INK, halo=False, size=11)
            s += w
        rect(f, r['x0'], top, r['x1'] - r['x0'], r['h'], 'none', col, width=1.5)
    # the stretch where they differ
    over = sum(min(a, b) for a, b in zip(P, Q))
    yb = r['yy'] + r['h'] + 6
    seg(f, RX(over), yb, RX(over), yb + 5); seg(f, RX(over), yb + 5, RX(1), yb + 5); seg(f, RX(1), yb, RX(1), yb + 5)
    f.text((RX(over) + RX(1)) / 2, yb + 19, 'differ: ' + DTV, anchor='middle', fill=INK, weight=600)
    f.text((RX(0) + RX(over)) / 2, yb + 19, 'same face', anchor='middle', fill=GOAL, weight=600)
    # the dice and the pointer
    for top, col, face in ((r['yx'] - 2, P_, x), (r['yy'] - 2, Q_, y)):
        rect(f, 40, top, 24, 24, PAPER, col, width=2, extra=' rx="4"')
        f.text(52, top + 17, str(face + 1), anchor='middle', fill=INK, weight=600, halo=False, size=14)
    f.text(30, r['yx'] + 14, 'X', anchor='end', fill=P_, weight=600, halo=False)
    f.text(30, r['yy'] + 14, 'Y', anchor='end', fill=Q_, weight=600, halo=False)
    for u, ya, yb2 in ((ux, r['yx'] - 6, r['yx'] + r['h'] + 3), (uy, r['yy'] - 3, r['yy'] + r['h'] + 3)):
        seg(f, RX(u), ya, RX(u), yb2, INK, 2)
    f.o.append(f'<path d="M{RX(ux) - 5:.1f} {r["yx"] - 11:.1f}L{RX(ux) + 5:.1f} {r["yx"] - 11:.1f}L{RX(ux):.1f} {r["yx"] - 5:.1f}Z" fill="{INK}"/>')

RATE = (40, 306, 322, 386)
def rate_plot(f, rate, t, rolls):
    f.text(12, 294, 'Share of rolls where the dice differ', fill=INK, weight=600, halo=False)
    p = Plot(f, RATE, (0, rolls), (0, 1))
    p.axis(at=0, xticks=(0, 250, 500), fmt='{:g}')
    seg(f, RATE[0], RATE[1], RATE[0], RATE[3], MUTED, 1)
    for v in (0.5, 1):
        seg(f, RATE[0] - 4, p.Y(v), RATE[0], p.Y(v), MUTED, 1)
        f.text(RATE[0] - 7, p.Y(v) + 4, f'{v:g}', anchor='end', halo=False)
    p.hline(t, GOAL, dash='5 4', width=1.5)
    f.text(RATE[2], p.Y(t) - 9, DTV + f' = {t:.2f}', anchor='end', fill=GOAL, weight=600)
    p.curve([(n + 1, r) for n, r in enumerate(rate)], INK, width=1.6)
    f.text(RATE[2], RATE[3] + 28, 'rolls', anchor='end', halo=False)

# ---- pinsker.svg: the two-outcome inequality ------------------------------------------
def pinsker_svg(out, p=0.5, mark=0.3):
    alt = (f'For two coins, one with heads probability p = {p:g} and one with heads probability q, the KL divergence kl({p:g}, q) '
           f'and the parabola 2(p − q) squared, drawn against q. Both are 0 at q = {p:g}, with the same slope there, and the KL curve is above '
           f'the parabola everywhere else: at q = {mark:g} it is {kl2(p, mark):.3f} against {2 * (p - mark) ** 2:.3f}, and near q = 0 or 1 '
           'it grows without bound while the parabola stays below 0.5.')
    f = Figure(340, 260, alt)
    f.title(f'Two coins: kl({p:g}, q) is above 2(p − q)²')
    pl = Plot(f, (40, 40, 322, 220), (0, 1), (0, 0.8))
    pl.axis(at=0, xticks=(0, 0.25, 0.5, 0.75, 1), fmt='{:g}', yaxis=0, yticks=(0.2, 0.4, 0.6, 0.8))
    qs = grid(0.005, 0.995, 400)
    f.o.append(f'<defs><clipPath id="pinsker-clip"><rect x="40" y="40" width="282" height="180"/></clipPath></defs><g clip-path="url(#pinsker-clip)">')
    gap = [(q, min(kl2(p, q), 0.8)) for q in qs]
    d = pl.path(gap) + 'L' + 'L'.join(f'{pl.X(q):.1f} {pl.Y(2 * (p - q) ** 2):.1f}' for q in reversed(qs)) + 'Z'
    f.o.append(f'<path d="{d}" fill="{BLUE}" fill-opacity="0.12" stroke="none"/>')
    pl.curve([(q, min(kl2(p, q), 0.9)) for q in qs], BLUE, width=2.2)
    pl.curve([(q, 2 * (p - q) ** 2) for q in qs], GOAL, width=2.2)
    f.o.append('</g>')
    pl.vline(mark, 0, kl2(p, mark))
    pl.dot(mark, kl2(p, mark), BLUE, r=4); pl.dot(mark, 2 * (p - mark) ** 2, GOAL, r=4)
    pl.dot(p, 0, INK, r=3.5)
    pl.label(0.5, 0.62, f'at q = {mark:g}:', anchor='middle', fill=INK)
    pl.label(0.5, 0.52, f'{kl2(p, mark):.3f} ≥ {2 * (p - mark) ** 2:.3f}', anchor='middle', fill=INK, weight=600)
    pl.label(0.13, 0.66, f'kl({p:g}, q)', anchor='start', fill=BLUE, weight=600)
    pl.label(0.98, 0.08, '2(p − q)²', anchor='end', fill=GOAL, weight=600)
    f.text(322, 252, 'q', anchor='end', halo=False)
    f.save(out + '/pinsker.svg')
    print(f'pinsker: kl({p}, {mark}) = {kl2(p, mark):.4f}, 2 (p - q)^2 = {2 * (p - mark) ** 2:.4f}')

# ---- loose-*.svg: TV against sqrt(KL / 2) for coins --------------------------------------
def loose_svg(out, name, q):
    ps = grid(0.0, 1.0, 400)
    root = lambda p: math.sqrt(kl2(p, q) / 2)
    worst = max(ps, key=lambda p: root(p) - abs(p - q))
    alt = (f'Coins: Q has heads probability {q:g}, P has heads probability p, drawn across. The total variation distance |p − {q:g}| '
           f'is a V with its tip at p = {q:g}; the bound from Pinsker, the square root of half of KL(P‖Q), lies on or above it. '
           + (f'The two nearly agree everywhere: at p = 1 the distance is 0.50 and the bound {root(1.0):.2f}.' if q == 0.5 else
              f'Here the bound is loose: at p = 0.5 the distance is {abs(0.5 - q):.2f} and the bound {root(0.5):.2f}; '
              f'from p = {next(p for p in ps if p > q and root(p) >= 1):.2f} on, the bound is above 1 and says nothing, since no distance is above 1.'))
    f = Figure(340, 250, alt)
    f.title(f'Coins with q = {q:g}')
    pl = Plot(f, (40, 40, 322, 210), (0, 1), (0, 1.3))
    pl.axis(at=0, xticks=(0, 0.5, 1), fmt='{:g}', yaxis=0, yticks=(0.5, 1))
    pl.hline(1, MUTED, dash='2 3', width=1)
    f.o.append(f'<defs><clipPath id="{name}-clip"><rect x="40" y="40" width="282" height="170"/></clipPath></defs><g clip-path="url(#{name}-clip)">')
    d = pl.path([(p, min(root(p), 1.4)) for p in ps]) + 'L' + 'L'.join(f'{pl.X(p):.1f} {pl.Y(abs(p - q)):.1f}' for p in reversed(ps)) + 'Z'
    f.o.append(f'<path d="{d}" fill="{BLUE}" fill-opacity="0.12" stroke="none"/>')
    pl.curve([(p, min(root(p), 1.4)) for p in ps], BLUE, width=2.2)
    pl.curve([(p, abs(p - q)) for p in ps], GOAL, width=2.2)
    f.o.append('</g>')
    if q == 0.5:
        pl.label(0.03, 0.66, '√(KL/2)', fill=BLUE, weight=600)
        pl.label(0.85, 0.1, 'TV', anchor='middle', fill=GOAL, weight=600)
    else:
        pl.label(0.42, 1.12, '√(KL/2)', fill=BLUE, weight=600, anchor='end')
        pl.label(0.72, 0.5, 'TV', fill=GOAL, weight=600)
        pl.label(0.08, 1, 'no distance is above 1', dy=16, fill=MUTED)
    f.text(322, 242, 'p', anchor='end', halo=False)
    f.save(out + f'/{name}.svg')
    print(f'{name}: q = {q}; at p = 0.5: TV = {abs(0.5 - q):.4f}, sqrt(KL/2) = {root(0.5):.4f}; at p = 1: sqrt(KL/2) = {root(1.0):.4f}; '
          f'largest gap at p = {worst:.3f}')

if __name__ == '__main__':
    out = sys.argv[1]
    overlap_svg(out)
    dice_svg(out)
    pinsker_svg(out)
    loose_svg(out, 'loose-half', 0.5)
    loose_svg(out, 'loose-small', 0.05)
    # the tightness of the constant: near a fair coin kl(1/2 + d, 1/2) / (2 d^2) -> 1
    for d in (0.1, 0.01, 0.001):
        print(f'tight: d = {d}: kl(0.5 + d, 0.5) / (2 d^2) = {kl2(0.5 + d, 0.5) / (2 * d * d):.5f}')
