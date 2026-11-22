# Figures and numbers for the cryptographic hash functions note.
#
#   python3 tools/figures/cryptographic-hash-functions.py ../find-peace-in-math/notes/cryptographic-hash-functions/assets
#
# birthday.svg  the plain version of birthday.js: the messages "file 1-1", "file 1-2", ...
#               hashed with SHA-256 and cut to their first byte, an 8-bit ID, until two IDs
#               are equal; beside the grid, the exact collision probability for N = 256 between
#               its two bounds. Same messages as birthday.js.
# md.svg        the Merkle–Damgård chain for a message of three blocks.
# Printed: the first collision of run 1, the expected number of messages until the first
# collision for N = 256, and the rows of the table of generic attack costs.
import hashlib, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, Plot, INK, MUTED, RULE, GOAL, LINE, PAPER

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'
BLUSH = '#f1d9d0'
N = 256
NMAX = 64


def exact(n):
    keep = 1.0
    for i in range(n): keep *= 1 - i / N
    return 1 - keep


def first_collision(run):
    seen, order = {}, []
    i = 0
    while True:
        i += 1
        msg = f'file {run}-{i}'
        d = hashlib.sha256(msg.encode()).hexdigest()
        v = int(d[:2], 16)
        order.append((msg, d, v))
        if v in seen:
            return order, seen[v], i
        seen[v] = i


def birthday(fname):
    order, j, n = first_collision(1)
    W, H = 340, 300
    fig = Figure(W, H, 'Hashing messages to 8-bit IDs until two are equal')
    o = fig.o
    fig.title('8-bit IDs: the first byte of SHA-256')
    msg, d, v = order[-1]
    o.append(f'<text x="12" y="40" fill="{INK}" font-family="{MONO}" font-size="11">SHA-256("{msg}") = <tspan font-weight="700" fill="{LINE}">{d[:2]}</tspan>{d[2:10]}…</text>')
    fig.text(12, 58, f'collision: “{order[j - 1][0]}” and “{msg}” both start with {d[:2]}', fill=LINE, halo=False, size=11)
    cs, x0, y0 = 12, 12, 72
    used = {}
    for k, (_, _, val) in enumerate(order): used.setdefault(val, []).append(k)
    for val in range(256):
        r, c = divmod(val, 16)
        x, y = x0 + c * cs, y0 + r * cs
        ks = used.get(val, [])
        if len(ks) > 1: fill, stroke = LINE, LINE
        elif ks: fill, stroke = GOAL, GOAL
        else: fill, stroke = PAPER, RULE
        o.append(f'<rect x="{x + 0.5}" y="{y + 0.5}" width="{cs - 1}" height="{cs - 1}" rx="1.5" fill="{fill}" fill-opacity="{0.85 if ks else 1}" stroke="{stroke}" stroke-width="0.8"/>')
    # the curve
    p = Plot(fig, (232, 72, 330, 264), (0, NMAX), (0, 1))
    o.append(f'<rect x="232" y="72" width="98" height="192" fill="{PAPER}" stroke="{RULE}"/>')
    up = [(k, min(1.0, k * (k - 1) / (2 * N))) for k in range(0, NMAX + 1)]
    lo = [(k, 1 - math.exp(-k * (k - 1) / (2 * N))) for k in range(0, NMAX + 1)]
    ex = [(k, exact(k)) for k in range(0, NMAX + 1)]
    o.append(f'<line x1="232" y1="{p.Y(0.5):.1f}" x2="330" y2="{p.Y(0.5):.1f}" stroke="{RULE}"/>')
    o.append(f'<line x1="{p.X(20):.1f}" y1="{p.Y(0):.1f}" x2="{p.X(20):.1f}" y2="{p.Y(0.5):.1f}" stroke="{RULE}" stroke-dasharray="3 3"/>')
    p.curve(up, LINE, 1.4)
    p.curve(ex, GOAL, 2.4)
    p.curve(lo, INK, 1.2, dash='3 3')
    p.dot(n, exact(n), col=LINE, r=3.5)
    for t, lab in ((0, '0'), (0.5, '½'), (1, '1')):
        fig.text(228, p.Y(t) + 4, lab, anchor='end', halo=False, size=10)
    for t in (0, 20, 64):
        fig.text(p.X(t), 278, str(t), anchor='middle', halo=False, size=10)
    fig.text(281, 291, 'messages n', anchor='middle', halo=False, size=10)
    # stats under the grid
    sy = 274
    fig.text(12, sy + 4, f'n = {n}', fill=INK, weight=600, halo=False)
    fig.text(70, sy + 4, f'P = {exact(n):.2f}', fill=GOAL, halo=False)
    fig.text(140, sy + 4, f'bound {n * (n - 1) / (2 * N):.2f}', fill=LINE, halo=False)
    fig.save(os.path.join(OUT, fname))
    return order, j, n


def md(fname):
    W, H = 340, 190
    fig = Figure(W, H, 'The Merkle–Damgård chain for a message of three blocks')
    o = fig.o
    o.append(f'<defs><marker id="md-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{MUTED}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')
    fig.title('Merkle–Damgård: one compression per block')
    # padded message on top
    top = 40
    blocks = [('m₁', 'M'), ('m₂', 'M'), ('m₃', 'pad')]
    bx = [70, 160, 250]
    for (name, kind), x in zip(blocks, bx):
        if kind == 'M':
            o.append(f'<rect x="{x - 40}" y="{top}" width="80" height="24" fill="{SOFT}" stroke="{GOAL}"/>')
        else:
            o.append(f'<rect x="{x - 40}" y="{top}" width="30" height="24" fill="{SOFT}" stroke="{GOAL}"/>')
            o.append(f'<rect x="{x - 10}" y="{top}" width="22" height="24" fill="{PAPER}" stroke="{MUTED}"/>')
            o.append(f'<rect x="{x + 12}" y="{top}" width="28" height="24" fill="{BLUSH}" stroke="{LINE}"/>')
            fig.text(x - 25, top + 16, 'M', anchor='middle', fill=GOAL, halo=False, size=11)
            fig.text(x + 1, top + 16, '10…0', anchor='middle', halo=False, size=9)
            fig.text(x + 26, top + 16, '|M|', anchor='middle', fill=LINE, halo=False, size=10)
        fig.text(x, top - 6, name, anchor='middle', fill=INK, weight=600, halo=False)
        if kind == 'M':
            fig.text(x, top + 16, 'M', anchor='middle', fill=GOAL, halo=False, size=11)
        o.append(f'<line x1="{x}" y1="{top + 25}" x2="{x}" y2="{top + 56}" stroke="{MUTED}" stroke-width="1.3" marker-end="url(#md-arrow)"/>')
    # chain
    cy = top + 80
    xs = [22] + bx + [326]
    labels = ['IV', 'h₁', 'h₂', 'H(M)']
    for x in bx:
        o.append(f'<rect x="{x - 18}" y="{cy - 18}" width="36" height="36" rx="6" fill="{PAPER}" stroke="{INK}" stroke-width="1.4"/>')
        fig.text(x, cy + 5, 'f', anchor='middle', fill=INK, weight=600, halo=False, size=15)
    pts = [12] + bx + [328]
    for k in range(4):
        a = (pts[k] + 6) if k == 0 else pts[k] + 19
        b = pts[k + 1] - 20 if k < 3 else 322
        o.append(f'<line x1="{a + 12 if k == 0 else a}" y1="{cy}" x2="{b}" y2="{cy}" stroke="{MUTED}" stroke-width="1.3" marker-end="url(#md-arrow)"/>')
    fig.text(14, cy + 4, 'IV', fill=INK, weight=600, halo=False)
    for k, x in enumerate([115, 205]):
        fig.text(x, cy - 7, labels[k + 1], anchor='middle', halo=False)
    fig.text(312, cy - 10, 'H(M)', anchor='middle', fill=GOAL, weight=600, halo=False)
    fig.text(12, cy + 46, 'The last block ends with the length |M|, so two messages', halo=False, size=11)
    fig.text(12, cy + 62, 'of different lengths differ in their last block.', halo=False, size=11)
    fig.save(os.path.join(OUT, fname))


if __name__ == '__main__':
    order, j, n = birthday('birthday.svg')
    md('md.svg')
    print(f'run 1: first collision at message {n}: "{order[j - 1][0]}" and "{order[-1][0]}" -> {order[-1][1][:2]}; exact P = {exact(n):.3f}, upper {n * (n - 1) / 512:.3f}, lower {1 - math.exp(-n * (n - 1) / 512):.3f}')
    e = 0.0
    keep = 1.0
    for k in range(0, N + 1):
        e += keep            # P(T > k): no collision among the first k
        keep *= 1 - k / N
    print(f'expected messages until the first collision, N = 256: {e:.2f}; sqrt(pi N / 2) = {math.sqrt(math.pi * N / 2):.2f}')
    half = next(k for k in range(N) if exact(k) >= 0.5)
    print(f'P >= 1/2 from n = {half} for N = 256')
    for b in (64, 128, 160, 256, 512):
        print(f'b = {b}: 2^(b/2) = 2^{b // 2}, n at p = 1/2 ~ {math.sqrt(2 * math.log(2)):.4f} * 2^{b // 2} = 2^{b / 2 + math.log2(math.sqrt(2 * math.log(2))):.2f}')
    for b in (64, 128, 256):
        for n_ in (10 ** 9, 10 ** 12):
            print(f'  b = {b}, n = {n_:.0e}: upper bound {n_ * (n_ - 1) / 2 ** (b + 1):.3g}')
