# Geometry figures for the TRPO paper reading, the plain versions of trust.js
# and mm.js (which compute the same model in the browser).
#
# The model, exact (no sampling). Two squares, the path (s = 1) and the edge
# (s = 2); two actions, careful and bold; gamma = 0.9; every walk starts on the path.
#   path, careful: stay on the path, reward 0
#   path, bold:    step onto the edge, reward +1
#   edge, careful: step past it, back onto the path, reward +1
#   edge, bold:    fall, reward -2, and start again on the path
# V, Q, A, rho and eta come from the 2 x 2 solve V = (I - gamma P)^-1 r, with
# rho(s) = sum_t gamma^t P(s_t = s) unnormalized, as in the paper.
#
#   trust.svg  one TRPO update in parameter space. Policy pi(bold|s) = sigmoid(theta_s),
#              theta = (theta_1, theta_2), from theta_old = (-1.5, 2) with delta = 0.02:
#              contours of eta, the exact mean-KL region (weights (1-gamma)rho_old),
#              its quadratic ellipse 1/2 d^T F d = delta with F = diag((1-gamma)rho p(1-p)),
#              the plain gradient g as a step as long as beta s, the natural step
#              beta s (s = F^-1 g, beta = sqrt(2 delta / s^T F s)), the level line of
#              g^T d touching the ellipse, and the line search (factor 0.8) that keeps
#              the first step with exact KL <= delta and a positive surrogate gain.
#   mm.svg     minorize-maximize with one parameter: the walker is bold with the same
#              probability q on both squares. eta(q); the surrogate L at q_i, a straight
#              line in q (the tangent of eta); the bound M_i = L - C KL(q_i || q) with
#              C = (1/30) * 4 eps gamma / (1-gamma)^2, eps = max |A_i|; q_{i+1} = argmax M_i.
#              The first step shows eta(q_1) >= M_0(q_1) >= M_0(q_0) = eta(q_0); the
#              later bounds are faint.
# The numbers are printed when the script runs.
import math, sys
from plot import *

ORANGE = '#cf7b26'; BLUE = '#3275b4'; RED = '#c34f4b'
TRUST = '#6f4045'; TRUST_SOFT = '#fbe5e7'  # --color-reinforcement-ink and -soft
GAMMA = 0.9
REWARD = ((0.0, 1.0), (1.0, -2.0))
NEXT = ((0, 1), (0, 0))

def sig(x): return 1 / (1 + math.exp(-x))
def kl(p, q):
    if (q <= 0 and p > 0) or (q >= 1 and p < 1): return math.inf
    out = 0.0
    if p > 0: out += p * math.log(p / q)
    if p < 1: out += (1 - p) * math.log((1 - p) / (1 - q))
    return out

def solve(p):
    """eta, Q, A, rho of the policy with P(bold | s) = p[s]"""
    P = [[0.0, 0.0], [0.0, 0.0]]; r = [0.0, 0.0]
    for s in range(2):
        for a in range(2):
            w = p[s] if a else 1 - p[s]
            P[s][NEXT[s][a]] += w; r[s] += w * REWARD[s][a]
    m = [[1 - GAMMA * P[0][0], -GAMMA * P[0][1]], [-GAMMA * P[1][0], 1 - GAMMA * P[1][1]]]
    det = m[0][0] * m[1][1] - m[0][1] * m[1][0]
    inv = [[m[1][1] / det, -m[0][1] / det], [-m[1][0] / det, m[0][0] / det]]
    V = [inv[0][0] * r[0] + inv[0][1] * r[1], inv[1][0] * r[0] + inv[1][1] * r[1]]
    rho = [inv[0][0], inv[0][1]]
    Q = [[REWARD[s][a] + GAMMA * V[NEXT[s][a]] for a in range(2)] for s in range(2)]
    A = [[Q[s][a] - V[s] for a in range(2)] for s in range(2)]
    return V[0], Q, A, rho

def eta2(t): return solve([sig(t[0]), sig(t[1])])[0]

def markers(fig):
    fig.o.append('<defs>' + ''.join(f'<marker id="{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k, c in (('mg', MUTED), ('ms', GOAL))) + '</defs>')

def legend(fig, y, items):
    """one row of legend items, in two columns: (label, colour, dash, width)"""
    for n, (label, col, dash, width) in enumerate(items):
        x = 16 + 166 * n
        d = f' stroke-dasharray="{dash}"' if dash else ''
        fig.o.append(f'<line x1="{x}" y1="{y - 4}" x2="{x + 18}" y2="{y - 4}" stroke="{col}" stroke-width="{width}"{d}/>')
        fig.text(x + 24, y, label, halo=False, size=11)

# ---------------------------------------------------------------- trust.svg
def trust(out):
    old = (-1.5, 2.0); delta = 0.02; shrink = 0.8
    p = [sig(old[0]), sig(old[1])]
    e0, Q, A, rho = solve(p)
    rh = [(1 - GAMMA) * r for r in rho]
    g = [rho[s] * p[s] * (1 - p[s]) * (Q[s][1] - Q[s][0]) for s in range(2)]
    F = [rh[s] * p[s] * (1 - p[s]) for s in range(2)]
    sdir = [g[s] / F[s] for s in range(2)]
    beta = math.sqrt(2 * delta / sum(F[s] * sdir[s] ** 2 for s in range(2)))
    full = [beta * sdir[0], beta * sdir[1]]
    length = math.hypot(*full); gn = math.hypot(*g)
    plain = [length * g[0] / gn, length * g[1] / gn]
    at = lambda d: (old[0] + d[0], old[1] + d[1])
    mkl = lambda t: sum(rh[s] * kl(p[s], sig(t[s])) for s in range(2))
    surr = lambda t: e0 + sum(rho[s] * ((1 - sig(t[s])) * A[s][0] + sig(t[s]) * A[s][1]) for s in range(2))
    tries = []; f = 1.0
    for _ in range(30):
        t = at((f * full[0], f * full[1])); K = mkl(t); dl = surr(t) - e0
        tries.append((f, t, K, dl, eta2(t) - e0, K <= delta and dl > 0))
        if tries[-1][5]: break
        f *= shrink
    turn = math.degrees(math.acos((g[0] * sdir[0] + g[1] * sdir[1]) / gn / math.hypot(*sdir)))
    print(f'trust: theta_old = {old}, eta = {e0:.4f}, rho = ({rho[0]:.3f}, {rho[1]:.3f}), p = ({p[0]:.4f}, {p[1]:.4f})')
    print(f'  g = ({g[0]:.4f}, {g[1]:.4f})  F = diag({F[0]:.4f}, {F[1]:.4f})  s = F^-1 g = ({sdir[0]:.3f}, {sdir[1]:.3f})  angle(g, s) = {turn:.1f} deg')
    print(f'  delta = {delta}: beta = {beta:.4f}, beta s = ({full[0]:.3f}, {full[1]:.3f}), |beta s| = {length:.3f}, ellipse semi-axes {math.sqrt(2*delta/F[0]):.3f}, {math.sqrt(2*delta/F[1]):.3f}')
    print(f'  plain step of the same length: KL = {mkl(at(plain)):.4f} = {mkl(at(plain))/delta:.2f} delta; linear gain {g[0]*plain[0]+g[1]*plain[1]:.3f} vs {g[0]*full[0]+g[1]*full[1]:.3f}')
    for f, t, K, dl, de, ok in tries:
        print(f'  try {f:.3f} beta s: KL = {K:.4f}  surrogate gain = {dl:.4f}  true gain = {de:.4f}  {"accepted" if ok else "rejected"}')

    # The exact trust region: one bisection per ray (the region is convex).
    ring = []
    for i in range(180):
        u = (math.cos(2 * math.pi * i / 180), math.sin(2 * math.pi * i / 180))
        lo, hi = 0.0, 0.5
        while mkl(at((hi * u[0], hi * u[1]))) < delta and hi < 64: hi *= 2
        for _ in range(40):
            mid = (lo + hi) / 2
            if mkl(at((mid * u[0], mid * u[1]))) < delta: lo = mid
            else: hi = mid
        ring.append(at((lo * u[0], lo * u[1])))
    ax = (math.sqrt(2 * delta / F[0]), math.sqrt(2 * delta / F[1]))

    # The view, fitted as trust.js fits it: equal scales, and the region, the
    # ellipse, theta_old and both steps as large as they go between the strips
    # that hold the axis names, centred in the frame.
    box = (14, 30, 326, 382); PAD = 18; LABEL_W = 136; BAND = 28; LEVEL_PX = 72
    held = ring + [old, at(plain), at(full), at((-ax[0], 0)), at((ax[0], 0)), at((0, -ax[1])), at((0, ax[1]))]
    bb = (min(t[0] for t in held), max(t[0] for t in held), min(t[1] for t in held), max(t[1] for t in held))
    sc = min((box[2] - box[0] - 2 * PAD) / max(bb[1] - bb[0], 1e-6), (box[3] - box[1] - 2 * BAND) / max(bb[3] - bb[2], 1e-6))
    mx, my = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    c = ((bb[0] + bb[1]) / 2, (bb[2] + bb[3]) / 2)
    unX = lambda x: c[0] + (x - mx) / sc
    unY = lambda y: c[1] - (y - my) / sc
    T1 = (unX(box[0]), unX(box[2])); T2 = (unY(box[3]), unY(box[1]))
    print(f'  view: theta_1 {T1[0]:.3f} .. {T1[1]:.3f}, theta_2 {T2[0]:.3f} .. {T2[1]:.3f}, {sc:.2f} px per unit')

    fig = Figure(340, 452, 'One TRPO update in parameter space'); markers(fig)
    P = Plot(fig, box, T1, T2)
    pt = lambda t: f'{P.X(t[0]):.1f} {P.Y(t[1]):.1f}'
    fig.o.append(f'<clipPath id="tc"><rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}"/></clipPath>')
    fig.o.append(f'<rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}" fill="none" stroke="{RULE}"/>')
    fig.o.append('<g clip-path="url(#tc)">')
    # Contours of eta by marching squares (as in trust.js), 1 apart, or 0.5 or
    # 0.25 when fewer than five whole levels cross the view.
    N = 100; h1 = (T1[1] - T1[0]) / N; h2 = (T2[1] - T2[0]) / N
    v = [[eta2((T1[0] + i * h1, T2[0] + j * h2)) for j in range(N + 1)] for i in range(N + 1)]
    elo = min(min(row) for row in v); ehi = max(max(row) for row in v)
    step = 0.1
    for s in (1, 0.5, 0.25):
        if math.floor(ehi / s) - math.ceil(elo / s) + 1 >= 5: step = s; break
    levels = [k * step for k in range(math.ceil(elo / step), math.floor(ehi / step) + 1)]
    print(f'  contours: eta {elo:.3f} .. {ehi:.3f} in view, levels {levels[0]:g} .. {levels[-1]:g} step {step:g}')
    for level in levels:
        d = []
        for i in range(N):
            for j in range(N):
                cc = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)); cuts = []
                for k in range(4):
                    (ai, aj), (bi, bj) = cc[k], cc[(k + 1) % 4]
                    va = v[ai][aj] - level; vb = v[bi][bj] - level
                    if (va < 0) != (vb < 0):
                        u = va / (va - vb)
                        cuts.append((T1[0] + (ai + u * (bi - ai)) * h1, T2[0] + (aj + u * (bj - aj)) * h2))
                for k in range(0, len(cuts) - 1, 2): d.append(f'M{pt(cuts[k])}L{pt(cuts[k+1])}')
        fig.o.append(f'<path d="{"".join(d)}" fill="none" stroke="{RULE}" stroke-width="1"/>')
    fig.o.append(f'<path d="M{"L".join(pt(t) for t in ring)}Z" fill="{TRUST_SOFT}" fill-opacity="0.75" stroke="{TRUST}" stroke-width="1.3"/>')
    fig.o.append(f'<ellipse cx="{P.X(old[0]):.1f}" cy="{P.Y(old[1]):.1f}" rx="{ax[0]*sc:.1f}" ry="{ax[1]*sc:.1f}" fill="none" stroke="{TRUST}" stroke-width="1.6" stroke-dasharray="5 4"/>')
    tip = at(full); al = (-g[1] / gn, g[0] / gn); reach = LEVEL_PX / sc
    fig.o.append(f'<line x1="{P.X(tip[0]-reach*al[0]):.1f}" y1="{P.Y(tip[1]-reach*al[1]):.1f}" x2="{P.X(tip[0]+reach*al[0]):.1f}" y2="{P.Y(tip[1]+reach*al[1]):.1f}" stroke="{ORANGE}" stroke-width="1.3" stroke-dasharray="5 4"/>')
    pe = at(plain)
    fig.o.append(f'<line x1="{P.X(old[0]):.1f}" y1="{P.Y(old[1]):.1f}" x2="{P.X(pe[0]):.1f}" y2="{P.Y(pe[1]):.1f}" stroke="{MUTED}" stroke-width="2" stroke-opacity="0.6" marker-end="url(#mg)"/>')
    acc = tries[-1][1]
    fig.o.append(f'<line x1="{P.X(old[0]):.1f}" y1="{P.Y(old[1]):.1f}" x2="{P.X(acc[0]):.1f}" y2="{P.Y(acc[1]):.1f}" stroke="{GOAL}" stroke-width="2"/>')
    for f, t, K, dl, de, ok in tries[:-1]:
        cx, cy = P.X(t[0]), P.Y(t[1])
        fig.o.append(f'<path d="M{cx-4:.1f} {cy-4:.1f}L{cx+4:.1f} {cy+4:.1f}M{cx-4:.1f} {cy+4:.1f}L{cx+4:.1f} {cy-4:.1f}" stroke="{TRUST}" stroke-width="1.6" stroke-linecap="round"/>')
    fig.o.append(f'<circle cx="{P.X(acc[0]):.1f}" cy="{P.Y(acc[1]):.1f}" r="5" fill="{GOAL}" stroke="{INK}" stroke-width="1.5"/>')
    fig.o.append('</g>')
    # Two contour tags, chosen as trust.js chooses them: where the levels cross
    # four lines near the frame's edges, clear of the drawing, the axis names,
    # the level line and the frame; the two most different levels 60 px apart.
    drawing = (P.X(bb[0]) - 10, P.Y(bb[3]) - 10, P.X(bb[1]) + 10, P.Y(bb[2]) + 10)
    names = ((box[2] - 6 - LABEL_W, box[1] + 3, box[2] - 6, box[1] + 22), (box[2] - 6 - LABEL_W, box[3] - 22, box[2] - 6, box[3] - 3))
    overlaps = lambda p, q: p[0] < q[2] and q[0] < p[2] and p[1] < q[3] and q[1] < p[3]
    dashes = [(P.X(tip[0] + (k - 8) / 8 * reach * al[0]), P.Y(tip[1] + (k - 8) / 8 * reach * al[1])) for k in range(17)]
    lines = (((box[0] + 26, box[1] + 4), (box[0] + 26, box[3] - 4)), ((box[2] - 30, box[1] + 4), (box[2] - 30, box[3] - 4)),
             ((box[0] + 4, box[1] + 14), (box[2] - 4, box[1] + 14)), ((box[0] + 4, box[3] - 10), (box[2] - 4, box[3] - 10)))
    found = []
    for p0, q0 in lines:
        on = lambda u: (p0[0] + u * (q0[0] - p0[0]), p0[1] + u * (q0[1] - p0[1]))
        eta_on = lambda u: eta2((unX(on(u)[0]), unY(on(u)[1])))
        M = 120; vals = [eta_on(i / M) for i in range(M + 1)]
        for level in levels:
            for i in range(M):
                if (vals[i] < level) == (vals[i + 1] < level): continue
                lo, hi = i / M, (i + 1) / M; below = vals[i] < level
                for _ in range(30):
                    mid = (lo + hi) / 2
                    if (eta_on(mid) < level) == below: lo = mid
                    else: hi = mid
                x, y = on((lo + hi) / 2)
                text = 'η = ' + f'{0.0 if abs(level) < 0.005 else level:.2f}'.rstrip('0').rstrip('.').replace('-', '−')
                half = (5.6 * len(text) + 2) / 2; rect = (x - half, y - 7, x + half, y + 7)
                if rect[0] < box[0] + 3 or rect[2] > box[2] - 3 or rect[1] < box[1] + 3 or rect[3] > box[3] - 3: continue
                if overlaps(rect, drawing) or any(overlaps(rect, n) for n in names): continue
                if any(rect[0] - 4 < dx < rect[2] + 4 and rect[1] - 4 < dy < rect[3] + 4 for dx, dy in dashes): continue
                found.append((level, x, y, text))
    pair = found[:1]; most = -1
    for i in range(len(found)):
        for j in range(i + 1, len(found)):
            gap = abs(found[i][0] - found[j][0])
            if gap > 1e-9 and gap > most and math.hypot(found[i][1] - found[j][1], found[i][2] - found[j][2]) >= 60:
                most = gap; pair = [found[i], found[j]]
    for level, x, y, text in pair:
        fig.text(x, y + 4, text, anchor='middle', size=11)
    print('  contour tags: ' + ', '.join(f'{text} at ({x:.1f}, {y:.1f})' for level, x, y, text in pair))
    fig.o.append(f'<circle cx="{P.X(old[0]):.1f}" cy="{P.Y(old[1]):.1f}" r="5.5" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
    def name(t, d, text, col, weight=None, side=0):
        n = math.hypot(*d); u = (d[0] / n, -d[1] / n)
        x = min(box[2] - 8, max(box[0] + 8, P.X(t[0]) + 13 * u[0] + side * 11 * u[1]))
        y = min(box[3] - 6, max(box[1] + 14, P.Y(t[1]) + 13 * u[1] - side * 11 * u[0] + 4))
        fig.text(x, y, text, anchor='middle', fill=col, weight=weight, size=13)
    name(pe, plain, 'g', MUTED, side=-1 if math.radians(turn) < 0.35 else 0)  # as nameAt(nameG, …, -side) in trust.js
    # βs beside the middle of its arrow, on the side away from g (as in trust.js).
    ac = (math.sin(math.atan2(full[1], full[0])), math.cos(math.atan2(full[1], full[0])))
    side = -1 if ac[0] * plain[0] - ac[1] * plain[1] > 0 else 1
    mx2 = P.X(old[0]) + (P.X(acc[0]) - P.X(old[0])) * 0.55; my2 = P.Y(old[1]) + (P.Y(acc[1]) - P.Y(old[1])) * 0.55
    fig.text(mx2 + side * 15 * ac[0], my2 + side * 15 * ac[1] + 4, 'βs', anchor='middle', fill=GOAL, weight=600, size=13)
    away = [-(full[0] / length + plain[0] / length), -(full[1] / length + plain[1] / length)]; n = math.hypot(*away)
    ox = min(box[2] - 14, max(box[0] + 14, P.X(old[0]) + 20 * away[0] / n)); oy = min(box[3] - 6, max(box[1] + 16, P.Y(old[1]) - 20 * away[1] / n + 4))
    fig.text(ox, oy, 'θ<tspan dy="3" font-size="10">old</tspan>', anchor='middle', fill=INK, weight=600, size=13)
    fig.text(box[2] - 6, box[3] - 8, 'θ₁: bold on the path →', anchor='end', size=13)
    fig.text(box[2] - 6, box[1] + 16, '↑ θ₂: bold at the edge', anchor='end', size=13)  # top right; the fit keeps the drawing clear of both axis names
    fig.title('One update, in parameter space')
    legend(fig, 404, [('contours of η', RULE, None, 2), ('gradient g', MUTED, None, 2)])
    legend(fig, 424, [('exact KL = δ', TRUST, None, 2), ('natural step βs', GOAL, None, 2)])
    legend(fig, 444, [('½dᵀFd = δ', TRUST, '5 4', 2), ('level line of gᵀd', ORANGE, '5 4', 2)])
    fig.save(f'{out}/trust.svg')

# ---------------------------------------------------------------- mm.svg
def bound(qi, k):
    e, Q, A, rho = solve([qi, qi])
    slope = rho[0] * (A[0][1] - A[0][0]) + rho[1] * (A[1][1] - A[1][0])
    eps = max(abs(a) for row in A for a in row)
    theory = 4 * eps * GAMMA / (1 - GAMMA) ** 2; C = k * theory
    L = lambda q: e + slope * (q - qi)
    M = lambda q: L(q) if C == 0 else L(q) - C * kl(qi, q)
    if C == 0: nxt = 1.0 if slope > 0 else 0.0 if slope < 0 else qi
    else:
        lo, hi = 0.0, 1.0
        for _ in range(60):
            mid = (lo + hi) / 2
            if slope * mid * (1 - mid) - C * (mid - qi) > 0: lo = mid
            else: hi = mid
        nxt = (lo + hi) / 2
    return dict(qi=qi, e=e, slope=slope, eps=eps, theory=theory, C=C, L=L, M=M, next=nxt)

SAMPLE = sorted(set([i / 240 for i in range(241)] + [sig(-8 + 16 * i / 500) for i in range(501)]))

def run(q0, k, rounds=6):
    out = []; q = q0
    for _ in range(rounds):
        b = bound(q, k); out.append(b)
        if abs(b['next'] - q) < 1e-5: break
        q = b['next']
    return out

def mm(out):
    eta = lambda q: solve([q, q])[0]
    lo, hi = 0.0, 1.0
    for _ in range(80):
        a = lo + (hi - lo) / 3; b = hi - (hi - lo) / 3
        if eta(a) < eta(b): lo = a
        else: hi = b
    peak = (lo + hi) / 2
    print(f'mm: best blind policy q* = {peak:.4f}, eta* = {eta(peak):.4f}; eta(0) = {eta(0):.3f}, eta(1) = {eta(1):.3f}')
    def needed(qi):
        b = bound(qi, 0)
        return max((b['L'](q) - eta(q)) / kl(qi, q) for q in SAMPLE if 1e-12 < kl(qi, q) < math.inf)
    for qi in (0.05, 0.2, peak, 0.6):
        b = bound(qi, 1)
        print(f'  q_i = {qi:.3f}: eps = {b["eps"]:.3f}, C_theory = {b["theory"]:.1f}, smallest C with M_i <= eta = {needed(qi):.3f} ({needed(qi)/b["theory"]:.4f} of the theory)')
    for k, name in ((1, 'theory'), (1/3, '/3'), (1/10, '/10'), (1/30, '/30'), (1/100, '/100'), (1/300, '/300'), (0, '0')):
        rs = run(0.05, k)
        steps = ' '.join(f'{r["next"]:.4f}({eta(r["next"]):.3f}{"!" if any(r["M"](q) > eta(q) + 1e-9 for q in SAMPLE) else ""})' for r in rs)
        print(f'  C = {name:>6}: q, eta after each step (! = M above eta somewhere): {steps}')

    k = 1 / 30; rs = run(0.05, k)
    box = (40, 32, 328, 268); YR = (-4.6, 3.4)
    fig = Figure(340, 378, 'Minorize-maximize on a one-parameter policy')
    P = Plot(fig, box, (0, 1), YR)
    yc = lambda v: max(YR[0] - 1, min(YR[1] + 1, v))
    path = lambda f: 'M' + 'L'.join(f'{P.X(q):.1f} {P.Y(yc(f(q))):.1f}' for q in SAMPLE)
    fig.o.append(f'<clipPath id="mc"><rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}"/></clipPath>')
    fig.o.append(f'<rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}" fill="none" stroke="{RULE}"/>')
    for v in (-4, -2, 0, 2): fig.text(box[0] - 6, P.Y(v) + 4, f'{v}'.replace('-', '−'), anchor='end', halo=False, size=13)
    for q in (0, 0.5, 1): fig.text(P.X(q), box[3] + 16, f'{q:g}', anchor='middle', halo=False, size=13)
    fig.text((box[0] + box[2]) / 2, box[3] + 34, 'q = P(bold), the same on both squares', anchor='middle', halo=False, size=13)
    fig.o.append('<g clip-path="url(#mc)">')
    fig.o.append(f'<line x1="{box[0]}" y1="{P.Y(0):.1f}" x2="{box[2]}" y2="{P.Y(0):.1f}" stroke="{RULE}"/>')
    for r in rs[1:]: fig.o.append(f'<path d="{path(r["M"])}" fill="none" stroke="{BLUE}" stroke-width="1.2" stroke-opacity="0.28"/>')
    fig.o.append(f'<path d="{path(eta)}" fill="none" stroke="{INK}" stroke-width="2"/>')
    r = rs[0]
    fig.o.append(f'<line x1="{P.X(r["qi"]-1.2):.1f}" y1="{P.Y(r["L"](r["qi"]-1.2)):.1f}" x2="{P.X(r["qi"]+1.2):.1f}" y2="{P.Y(r["L"](r["qi"]+1.2)):.1f}" stroke="{ORANGE}" stroke-width="1.3"/>')
    fig.o.append(f'<path d="{path(r["M"])}" fill="none" stroke="{BLUE}" stroke-width="2"/>')
    q1 = r['next']; m1 = r['M'](q1)
    fig.o.append(f'<line x1="{P.X(r["qi"]):.1f}" y1="{P.Y(r["e"]):.1f}" x2="{P.X(q1):.1f}" y2="{P.Y(r["e"]):.1f}" stroke="{MUTED}" stroke-width="1.3" stroke-dasharray="5 4"/>')
    fig.o.append(f'<line x1="{P.X(q1):.1f}" y1="{P.Y(r["e"]):.1f}" x2="{P.X(q1):.1f}" y2="{P.Y(m1):.1f}" stroke="{BLUE}" stroke-width="3" stroke-linecap="round"/>')
    fig.o.append(f'<line x1="{P.X(q1):.1f}" y1="{P.Y(m1):.1f}" x2="{P.X(q1):.1f}" y2="{P.Y(eta(q1)):.1f}" stroke="{GOAL}" stroke-width="3" stroke-linecap="round"/>')
    fig.o.append('</g>')
    for rr in rs[1:]: fig.o.append(f'<circle cx="{P.X(rr["qi"]):.1f}" cy="{P.Y(eta(rr["qi"])):.1f}" r="2.5" fill="{INK}"/>')
    fin = rs[-1]['next']
    fig.o.append(f'<circle cx="{P.X(fin):.1f}" cy="{P.Y(eta(fin)):.1f}" r="2.5" fill="{INK}"/>')
    fig.o.append(f'<circle cx="{P.X(r["qi"]):.1f}" cy="{P.Y(r["e"]):.1f}" r="5.5" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
    fig.text(P.X(r['qi']), P.Y(r['e']) - 13, 'q₀', anchor='middle', fill=INK, weight=600, size=13)
    fig.text(P.X(q1) + 8, P.Y(eta(q1)) - 8, 'q₁', fill=INK, weight=600, size=13)
    fig.text(P.X(r['qi']) + 10, P.Y(m1) + 34, 'M₀', fill=BLUE, weight=600, size=13)
    fig.text(P.X(0.30), P.Y(r['L'](0.30)) - 6, 'L', fill=ORANGE, size=13)
    fig.text(P.X(0.86) + 8, P.Y(eta(0.86)) - 6, 'η', fill=INK, size=13)
    fig.title('Climb the lower bound')
    legend(fig, 326, [('true return η', INK, None, 2), ('surrogate L', ORANGE, None, 2)])
    legend(fig, 346, [('bound M = L − C·KL', BLUE, None, 2), ('guaranteed gain', BLUE, None, 3.5)])
    legend(fig, 366, [('gain beyond the bound', GOAL, None, 3.5)])
    fig.save(f'{out}/mm.svg')
    print(f'  static mm.svg: C = theory/30 = {r["C"]:.2f}; q0 = {r["qi"]}, eta(q0) = {r["e"]:.4f}, q1 = {q1:.4f}, M0(q1) = {m1:.4f}, eta(q1) = {eta(q1):.4f}')

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    trust(out); mm(out)
