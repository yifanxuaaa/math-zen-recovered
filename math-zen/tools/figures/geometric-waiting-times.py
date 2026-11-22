# Figures and the simulation table for the geometric waiting times note.
#
#   python3 tools/figures/geometric-waiting-times.py ../find-peace-in-math/notes/geometric-waiting-times/assets
#   python3 tools/figures/geometric-waiting-times.py --table   # print the formula-vs-simulation table
#
# law.svg: the geometric law for p = 1/8, with its mean and one standard deviation.
# truncated.svg: the law of the chunk length with minimum 4 and maximum 16.
# memoryless.svg: the tail P(T > t) on a log scale, and the tail after s failures.
# waiting.svg: the plain version of waiting.js, the same generator and rule run
#   for 300 chunks under the bounded rule.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, Plot, INK, MUTED, RULE, GOAL, LINE, PAPER

P = 1 / 8
M32 = 0xffffffff


def law(p, m, M, l):
    """P(L = l) for the chunk length with minimum m and maximum M (M = None: no maximum)."""
    if l < m or (M is not None and l > M):
        return 0.0
    if M is not None and l == M:
        return (1 - p) ** (M - m)
    return (1 - p) ** (l - m) * p


def law_mean(p, m, M):
    return m + (1 - p) / p * (1 - ((1 - p) ** (M - m) if M is not None else 0.0))


def law_sd(p, m, M):
    """The standard deviation, summed from the law itself (closed form for M = None)."""
    if M is None:
        return math.sqrt(1 - p) / p
    mu = law_mean(p, m, M)
    return math.sqrt(sum((l - mu) ** 2 * law(p, m, M, l) for l in range(m, M + 1)))


# ---------------------------------------------------------------------------
# Figures


def bars(fname, title, m, M, note):
    W, H = 340, 230
    fig = Figure(W, H, title)
    top = 32
    pl = Plot(fig, (40, 40, 326, 196), (0.5, top + 0.5), (0, 0.4 if M else 0.18))
    for l in range(1, top + 1):
        v = law(P, m, M, l)
        if v <= 0:
            continue
        x0, x1 = pl.X(l - 0.42), pl.X(l + 0.42)
        col = LINE if (M is not None and l == M) else GOAL
        fig.o.append(f'<rect x="{x0:.1f}" y="{pl.Y(v):.1f}" width="{x1 - x0:.1f}" height="{pl.Y(0) - pl.Y(v):.1f}" fill="{col}" fill-opacity="0.28" stroke="{col}" stroke-width="0.8"/>')
    mu = law_mean(P, m, M)
    sd = law_sd(P, m, M)
    ytop = 0.4 if M else 0.18
    pl.vline(mu, 0, ytop * 0.86, col=INK, dash='5 4', width=1.3)
    pl.label(mu, ytop * 0.86, f'mean {mu:.2f}', dx=4, dy=-4, fill=INK)
    y = ytop * 0.74
    fig.o.append(f'<line x1="{pl.X(mu - sd):.1f}" y1="{pl.Y(y):.1f}" x2="{pl.X(mu + sd):.1f}" y2="{pl.Y(y):.1f}" stroke="{MUTED}" stroke-width="1.3"/>')
    for e in (mu - sd, mu + sd):
        fig.o.append(f'<line x1="{pl.X(e):.1f}" y1="{pl.Y(y) - 4:.1f}" x2="{pl.X(e):.1f}" y2="{pl.Y(y) + 4:.1f}" stroke="{MUTED}" stroke-width="1.3"/>')
    pl.label(mu + sd, y, f'± sd {sd:.2f}', dx=4, dy=4)
    ticks = [1, 4, 8, 12, 16, 20, 24, 28, 32]
    yt = [0, 0.1, 0.2, 0.3, 0.4] if M else [0, 0.05, 0.1, 0.15]
    pl.axis(0, xticks=ticks, yticks=yt, yaxis=0.5)
    if M is not None:
        pl.label(M, law(P, m, M, M), f'P(L = {M}) = {law(P, m, M, M):.3f}', dx=-6, dy=-6, anchor='end', fill=LINE)
    fig.title(title)
    fig.text(326, 222, 'length', anchor='end', halo=False)
    fig.text(326, 20, note, anchor='end', halo=False)
    fig.save(os.path.join(OUT, fname))


def memoryless(fname):
    W, H = 340, 230
    fig = Figure(W, H, 'After s failures the wait starts again')
    pl = Plot(fig, (44, 40, 326, 196), (0, 32), (-3, 0))  # log10 of the tail
    s = 8
    pts = [(t, math.log10((1 - P) ** t)) for t in range(0, 33)]
    pl.curve(pts, GOAL, width=2.2)
    shifted = [(t, math.log10((1 - P) ** (t - s))) for t in range(s, 33)]
    pl.curve(shifted, LINE, width=2, dash='6 4')
    pl.dot(s, math.log10((1 - P) ** s), col=PAPER, r=4)
    pl.vline(s, -3, 0, col=MUTED, dash='3 3', width=1)
    pl.label(s, -2.9, 's = 8', dx=4)
    pl.axis(-3, xticks=[0, 4, 8, 12, 16, 20, 24, 28, 32], yticks=[-3, -2, -1, 0], fmt='{:g}', yaxis=0)
    # write the y ticks as powers of ten
    fig.title('After s failures the wait starts again')
    pl.label(12, math.log10((1 - P) ** 12), 'P(T > t)', dx=0, dy=22, fill=GOAL)
    pl.label(16, math.log10((1 - P) ** 8), 'P(T > t | T > s)', dx=4, dy=-8, fill=LINE)
    fig.text(326, 222, 't', anchor='end', halo=False)
    fig.text(326, 20, 'log scale', anchor='end', halo=False)
    fig.save(os.path.join(OUT, fname))
    path = os.path.join(OUT, fname)
    text = open(path).read()
    for k in range(-3, 1):
        text = text.replace(f'text-anchor="end" fill="{MUTED}">{k}</text>', f'text-anchor="end" fill="{MUTED}">{"1" if k == 0 else f"10<tspan dy=\"-5\" font-size=\"9\">{k}</tspan>"}</text>')
    open(path, 'w').write(text)


# The generator and the rule of waiting.js.
def generator(seed):
    state = [seed & M32]

    def nxt():
        state[0] = (state[0] + 0x6d2b79f5) & M32
        t = state[0]
        t = ((t ^ (t >> 15)) * (1 | t)) & M32
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & M32)) & M32) ^ t
        return ((t ^ (t >> 14)) & M32) / 4294967296
    return nxt


def run(m, M, chunks, seed=7):
    rand = generator(seed)
    trials, lengths, pos = [], [], 1
    while len(lengths) < chunks:
        win = rand() < P
        counted = pos >= m
        cut = 'content' if counted and win else ('forced' if pos == M else '')
        trials.append((win, counted, cut))
        if cut:
            lengths.append(pos)
            pos = 1
        else:
            pos += 1
    return trials, lengths


def waiting(fname):
    m, M, n = 4, 16, 300
    trials, lengths = run(m, M, n)
    W, H = 340, 250
    fig = Figure(W, H, 'Trials with p = 1/8 cut into chunks, minimum 4, maximum 16')
    o = fig.o
    COLS, PAGE, CW, CH, X0, TOPS = 20, 40, 15.5, 20, 15, (32, 60)
    first = (len(trials) - 1) // PAGE * PAGE
    for k in range(PAGE):
        x, y = X0 + (k % COLS) * CW, TOPS[k // COLS]
        t = trials[first + k] if first + k < len(trials) else None
        if t is None:
            fill, op = PAPER, 1
        elif t[0] and t[1]:
            fill, op = GOAL, 0.6
        elif not t[1]:
            fill, op = INK, 0.22 if t[0] else 0.1
        else:
            fill, op = PAPER, 1
        o.append(f'<rect x="{x:.1f}" y="{y}" width="{CW}" height="{CH}" fill="{fill}" fill-opacity="{op}" stroke="{RULE}" stroke-width="0.8"/>')
        if t:
            col = PAPER if (t[0] and t[1]) else MUTED
            o.append(f'<text x="{x + CW / 2:.1f}" y="{y + 14}" text-anchor="middle" fill="{col}" font-size="11">{1 if t[0] else 0}</text>')
            if t[2]:
                bx = x + CW
                o.append(f'<line x1="{bx:.1f}" y1="{y - 3}" x2="{bx:.1f}" y2="{y + CH + 3}" stroke="{LINE if t[2] == "forced" else INK}" stroke-width="2.4" stroke-linecap="round"/>')
    TOP = 32
    counts = [0] * (TOP + 1)
    for l in lengths:
        counts[min(l, TOP)] += 1
    expect = [n * law(P, m, M, l) for l in range(TOP + 1)]
    ymax = max(max(counts), max(expect)) * 1.08
    PX0, PX1, PY0, PY1 = 40, 328, 112, 222
    bw = (PX1 - PX0) / TOP
    X = lambda l: PX0 + (l - 1) * bw
    Y = lambda c: PY1 - c / ymax * (PY1 - PY0)
    for l in range(1, TOP + 1):
        if counts[l]:
            col = LINE if l == M else GOAL
            o.append(f'<rect x="{X(l) + 0.8:.1f}" y="{Y(counts[l]):.1f}" width="{bw - 1.6:.1f}" height="{PY1 - Y(counts[l]):.1f}" fill="{col}" fill-opacity="{0.45 if l == M else 0.25}" stroke="{col}" stroke-width="0.8"/>')
    pts = [(X(l) + bw / 2, Y(expect[l])) for l in range(m, M + 1)]
    o.append('<path d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'" fill="none" stroke="{LINE}" stroke-width="1.3"/>')
    for l in range(m, M + 1):
        o.append(f'<circle cx="{X(l) + bw / 2:.1f}" cy="{Y(expect[l]):.1f}" r="1.8" fill="{LINE}"/>')
    o.append(f'<line x1="{PX0}" y1="{PY1}" x2="{PX1}" y2="{PY1}" stroke="{MUTED}" stroke-width="1.2"/>')
    for l in (1, 4, 8, 12, 16, 20, 24, 28, 32):
        fig.text(X(l) + bw / 2, PY1 + 14, '32+' if l == TOP else str(l), anchor='middle', halo=False)
    fig.text(PX1, PY1 + 27, 'chunk length', anchor='end', halo=False)
    fig.text(PX0 - 6, PY0 + 4, str(round(ymax)), anchor='end', halo=False)
    fig.text(PX0 - 6, PY1 + 4, '0', anchor='end', halo=False)
    fig.text(PX0, PY0 - 8, f'{n} chunks, mean {sum(lengths) / n:.2f} (law {law_mean(P, m, M):.2f})', halo=False)
    fig.title('Trials with p = 1/8, cut into chunks')
    fig.save(os.path.join(OUT, fname))


# ---------------------------------------------------------------------------
# The table: chunk lengths of a stream of independent trials, cut by the rule.

def simulate(k, m, M, chunks, seed):
    """Cut a stream of independent trials with p = 2^-k into `chunks` chunks.

    The trials are drawn in blocks as uniform k-bit integers (success when 0),
    so every trial is a real draw, not a draw from the geometric law."""
    import numpy as np
    rng = np.random.default_rng(seed)
    block = 1 << 24
    lengths = []
    c = 0  # the last cut, as a stream position
    offset = 0  # stream position of the start of the current block
    succ = np.empty(0, dtype=np.int64)
    while len(lengths) < chunks:
        draws = rng.integers(0, 1 << k, size=block, dtype=np.uint32) if k <= 32 else None
        new = np.flatnonzero(draws == 0).astype(np.int64) + offset + 1  # positions are 1-based
        succ = np.concatenate([succ[succ > c], new])
        offset += block
        # cut while the next cut is decided by trials already drawn
        i = 0
        while len(lengths) < chunks:
            lo = c + m
            j = np.searchsorted(succ, lo, side='left')
            s = int(succ[j]) if j < len(succ) else None
            if M is not None and (c + M) <= offset and (s is None or s > c + M):
                lengths.append(M)
                c += M
            elif s is not None and (M is None or s <= c + M):
                lengths.append(s - c)
                c = s
            else:
                break
    return lengths


def table():
    import numpy as np
    rows = [
        (3, 1, None, 'p = 1/8, plain'),
        (3, 4, 16, 'p = 1/8, minimum 4, maximum 16'),
        (12, 1, None, 'p = 2⁻¹², plain'),
        (12, 2048, 16384, 'p = 2⁻¹², minimum 2 KiB, maximum 16 KiB'),
        (12, 2048, 8192, 'p = 2⁻¹², minimum 2 KiB, maximum 8 KiB'),
        (13, 2048, 65536, 'p = 2⁻¹³, minimum 2 KiB, maximum 64 KiB'),
    ]
    N = 400_000
    print('| Trials | Mean: law | Mean: simulated | sd: law | sd: simulated | At the maximum: law | At the maximum: simulated |')
    print('| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
    for i, (k, m, M, name) in enumerate(rows):
        p = 2.0 ** -k
        ls = np.array(simulate(k, m, M, N, seed=20261123 + i), dtype=np.float64)
        mu, sd = law_mean(p, m, M), law_sd(p, m, M)
        if M is None:
            at, atsim = '', ''
        else:
            at = f'{100 * (1 - p) ** (M - m):.2f} %'
            atsim = f'{100 * float(np.mean(ls == M)):.2f} %'
        print(f'| {name} | {mu:,.2f} | {ls.mean():,.2f} | {sd:,.2f} | {ls.std():,.2f} | {at} | {atsim} |')


if __name__ == '__main__':
    if '--table' in sys.argv:
        table()
        sys.exit()
    OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
    bars('law.svg', 'Geometric law, p = 1/8', 1, None, 'P(T = t) = (1 − p)ᵗ⁻¹ p')
    bars('truncated.svg', 'Minimum 4, maximum 16, p = 1/8', 4, 16, '')
    memoryless('memoryless.svg')
    waiting('waiting.svg')
