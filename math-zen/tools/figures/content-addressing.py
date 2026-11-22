# Figures for the content addressing note.
#
#   python3 tools/figures/content-addressing.py ../find-peace-in-math/notes/content-addressing/assets
#
# merkle.svg     two snapshots of a small tree as one graph of objects, each named by a real
#                SHA-256 of a toy canonical encoding; the second snapshot edits one file.
# birthday.svg   the birthday bound for a toy 16-bit ID: the exact collision probability
#                between its lower bound 1 - e^(-x) and its upper bound x = n(n-1)/2N.
# avalanche.svg  the plain version of the movable picture (avalanche.js): one bit of
#                "hello, world" flipped, the bits of its SHA-256 that changed, and the store.
import hashlib, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, Plot, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'   # the goal green, light: a new object
BLUSH = '#f1d9d0'  # the rule rust, light: a changed 0 bit


def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


# ---------- objects of a toy store ----------

def file_id(data): return hashlib.sha256(b'file\0' + data).hexdigest()
def dir_id(entries): return hashlib.sha256(b'dir\0' + b''.join(f'{n}\0{i}\n'.encode() for n, i in sorted(entries))).hexdigest()


def merkle(fname):
    readme = file_id(b'# notes\n')
    main = file_id(b'int main(void) { return run(); }\n')
    util1 = file_id(b'int run(void) { return 0; }\n')
    util2 = file_id(b'int run(void) { return 1; }\n')
    src1 = dir_id([('main.c', main), ('util.c', util1)])
    src2 = dir_id([('main.c', main), ('util.c', util2)])
    root1 = dir_id([('README.md', readme), ('src', src1)])
    root2 = dir_id([('README.md', readme), ('src', src2)])

    W, H = 460, 318
    fig = Figure(W, H, 'Two snapshots as one graph of content-addressed objects')
    o = fig.o
    o.append(f'<defs><marker id="m-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{MUTED}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>'
             f'<marker id="m-new" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{GOAL}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')
    fig.title('Editing one file: a new path to a new root')
    BW, BH = 118, 38
    # name, label, id, centre x, centre y, kind: old (only in snapshot 1), new (only in 2), shared
    nodes = {
        'root1': ('/', root1, 125, 72, 'old'), 'root2': ('/', root2, 335, 72, 'new'),
        'src1': ('src/', src1, 80, 160, 'old'), 'readme': ('README.md', readme, 230, 160, 'shared'), 'src2': ('src/', src2, 380, 160, 'new'),
        'util1': ('util.c', util1, 70, 248, 'old'), 'main': ('main.c', main, 230, 248, 'shared'), 'util2': ('util.c', util2, 390, 248, 'new'),
    }
    edges = [('root1', 'src1'), ('root1', 'readme'), ('root2', 'readme'), ('root2', 'src2'),
             ('src1', 'util1'), ('src1', 'main'), ('src2', 'main'), ('src2', 'util2')]
    for a, b in edges:
        _, _, ax, ay, ka = nodes[a]
        _, _, bx, by, _ = nodes[b]
        y0, y1 = ay + BH / 2, by - BH / 2 - 2
        new = ka == 'new'
        o.append(f'<line x1="{ax:.1f}" y1="{y0:.1f}" x2="{bx:.1f}" y2="{y1:.1f}" stroke="{GOAL if new else MUTED}" stroke-width="{1.6 if new else 1.2}" marker-end="url(#{"m-new" if new else "m-arrow"})"/>')
    for name, (label, oid, x, y, kind) in nodes.items():
        fill = SOFT if kind == 'new' else PAPER
        stroke = GOAL if kind == 'new' else (INK if kind == 'shared' else RULE)
        dash = ' stroke-dasharray="4 3"' if kind == 'old' else ''
        o.append(f'<rect x="{x - BW / 2:.1f}" y="{y - BH / 2:.1f}" width="{BW}" height="{BH}" rx="6" fill="{fill}" stroke="{stroke}" stroke-width="{1.6 if kind != "old" else 1.2}"{dash}/>')
        o.append(f'<text x="{x:.1f}" y="{y - 3:.1f}" text-anchor="middle" fill="{INK}" font-weight="600">{esc(label)}</text>')
        o.append(f'<text x="{x:.1f}" y="{y + 12:.1f}" text-anchor="middle" fill="{MUTED}" font-family="{MONO}" font-size="11">{oid[:12]}…</text>')
    fig.text(125, 44, 'snapshot 1', anchor='middle', halo=False)
    fig.text(335, 44, 'snapshot 2', anchor='middle', fill=GOAL, weight=600, halo=False)
    # key
    y = H - 16
    o.append(f'<rect x="12" y="{y - 10}" width="18" height="12" rx="3" fill="{SOFT}" stroke="{GOAL}" stroke-width="1.4"/>')
    fig.text(36, y, 'new in snapshot 2', halo=False)
    o.append(f'<rect x="160" y="{y - 10}" width="18" height="12" rx="3" fill="{PAPER}" stroke="{INK}" stroke-width="1.4"/>')
    fig.text(184, y, 'shared, stored once', halo=False)
    o.append(f'<rect x="318" y="{y - 10}" width="18" height="12" rx="3" fill="{PAPER}" stroke="{RULE}" stroke-width="1.2" stroke-dasharray="4 3"/>')
    fig.text(342, y, 'only in snapshot 1', halo=False)
    fig.save(fname)
    return {'readme': readme, 'main': main, 'util1': util1, 'util2': util2, 'src1': src1, 'src2': src2, 'root1': root1, 'root2': root2}


# ---------- the birthday bound for a toy 16-bit ID ----------

def birthday(fname):
    b = 16; N = 2 ** b; top = 800
    exact, lower, upper = [], [], []
    keep = 1.0
    for n in range(0, top + 1):
        if n >= 2: keep *= 1 - (n - 1) / N          # P(no collision among n) = prod_{i<n} (1 - i/N)
        x = n * (n - 1) / (2 * N)
        exact.append((n, 1 - keep)); lower.append((n, -math.expm1(-x))); upper.append((n, min(1.0, x)))
    fig = Figure(440, 290, 'The birthday bound for 16-bit IDs')
    fig.title('16-bit IDs: P(collision) among n objects')
    p = Plot(fig, (52, 40, 420, 240), (0, top), (0, 1))
    for t in (0.25, 0.5, 0.75, 1.0):
        fig.o.append(f'<line x1="{p.x0}" y1="{p.Y(t):.1f}" x2="{p.x1}" y2="{p.Y(t):.1f}" stroke="{RULE}" stroke-width="1"/>')
    p.axis(0, xticks=(0, 200, 400, 600, 800), yticks=(0, 0.25, 0.5, 0.75, 1), yaxis=0)
    p.curve(upper, LINE, 2)
    p.curve(exact, GOAL, 3.2)
    p.curve(lower, INK, 1.3, dash='4 4')
    half = next(n for n, v in exact if v >= 0.5)
    p.vline(256, 0, exact[256][1], col=MUTED)
    p.dot(256, exact[256][1], col=PAPER, r=4)
    p.label(256, exact[256][1], f'n = 2⁸ = 256: P = {exact[256][1]:.2f}', dx=8, dy=16)
    p.dot(half, 0.5, col=GOAL, r=4)
    p.label(half, 0.5, f'P = 1/2 at n = {half}', dx=-10, dy=-8, anchor='end')
    p.label(372, 1, 'upper bound n(n−1)/2N', dx=0, dy=-8, fill=LINE)
    p.label(470, exact[470][1], 'exact, 1 − ∏(1 − i/N)', dx=6, dy=26, fill=GOAL)
    p.label(470, exact[470][1], 'lower bound 1 − exp(−n(n−1)/2N), dashed', dx=6, dy=42, fill=INK)
    fig.text(236, 272, 'objects n', anchor='middle', halo=False)
    fig.save(fname)
    return half, exact[256][1]


# ---------- the plain version of the movable picture ----------

def bits(hexid): return [(int(hexid, 16) >> (255 - i)) & 1 for i in range(256)]


def avalanche(fname):
    before, after = 'hello, world', 'iello, world'   # 'h' is 0x68, 'i' is 0x69: one bit apart
    h0 = hashlib.sha256(before.encode()).hexdigest()
    h1 = hashlib.sha256(after.encode()).hexdigest()
    b0, b1 = bits(h0), bits(h1)
    changed = sum(x != y for x, y in zip(b0, b1))
    W, H = 440, 470
    fig = Figure(W, H, 'One flipped bit changes about half the bits of the SHA-256 ID')
    o = fig.o
    o.append(f'<rect x="0.5" y="0.5" width="{W - 1}" height="{H - 1}" rx="8" fill="{PAPER}" stroke="{RULE}"/>')
    # the object's bytes, as the text field shows them
    fig.text(20, 28, 'Object bytes', halo=False, size=12)
    o.append(f'<rect x="20" y="36" width="{W - 40}" height="32" rx="8" fill="#f7f6ee" stroke="{RULE}"/>')
    o.append(f'<text x="32" y="57" fill="{INK}" font-family="{MONO}" font-size="14"><tspan fill="{LINE}" font-weight="700">i</tspan>ello, world</text>')
    fig.text(W - 32, 57, 'was “hello, world”', anchor='end', halo=False, size=12)
    # the grid of the ID, and its hex
    top = 84; x0 = 20
    fig.text(x0, top + 12, 'The 256 bits of the ID', fill=INK, weight=600, size=13, halo=False)
    for i, (u, v) in enumerate(zip(b0, b1)):
        r, c = divmod(i, 16)
        x = x0 + c * 14; y = top + 24 + r * 14
        if u != v: fill, stroke = (LINE, LINE) if v else (BLUSH, LINE)
        else: fill, stroke = (INK, INK) if v else (PAPER, RULE)
        o.append(f'<rect x="{x}" y="{y}" width="12" height="12" rx="2" fill="{fill}" stroke="{stroke}" stroke-width="1"/>')
    hx = 262
    fig.text(hx, top + 36, 'SHA-256, in hex', halo=False, size=12)
    for line in range(4):
        spans = ''.join(f'<tspan fill="{LINE if h1[k] != h0[k] else INK}">{h1[k]}</tspan>' for k in range(line * 16, line * 16 + 16))
        o.append(f'<text x="{hx}" y="{top + 58 + 18 * line}" font-family="{MONO}" font-size="12.5">{spans}</text>')
    ky = top + 150
    for j, (fill, stroke, label) in enumerate([(LINE, LINE, 'changed, now 1'), (BLUSH, LINE, 'changed, now 0'), (INK, INK, 'unchanged 1'), (PAPER, RULE, 'unchanged 0')]):
        o.append(f'<rect x="{hx}" y="{ky + 18 * j - 10}" width="12" height="12" rx="2" fill="{fill}" stroke="{stroke}"/>')
        fig.text(hx + 20, ky + 18 * j, label, halo=False, size=12)
    # the counts
    sy = top + 260
    for j, (name, value) in enumerate([('bits changed', f'{changed} of 256'), ('objects stored', '1'), ('inserts', '1')]):
        x = 20 + j * 136
        o.append(f'<rect x="{x}" y="{sy}" width="128" height="50" rx="6" fill="#f7f6ee"/>')
        fig.text(x + 12, sy + 18, name, halo=False, size=11)
        o.append(f'<text x="{x + 12}" y="{sy + 40}" fill="{INK}" font-family="Fraunces, Georgia, serif" font-size="19">{value}</text>')
    # the store
    ty = sy + 78
    fig.text(20, ty, 'The store: ID → bytes', fill=INK, weight=600, size=13, halo=False)
    o.append(f'<line x1="20" y1="{ty + 10}" x2="{W - 20}" y2="{ty + 10}" stroke="{MUTED}"/>')
    fig.text(20, ty + 28, h0[:16] + '…', fill=INK, halo=False)
    o[-1] = o[-1].replace('<text ', f'<text font-family="{MONO}" ', 1)
    fig.text(190, ty + 28, '“hello, world”', halo=False)
    fig.text(W - 20, ty + 28, '1 insert', anchor='end', halo=False)
    o.append(f'<line x1="20" y1="{ty + 38}" x2="{W - 20}" y2="{ty + 38}" stroke="{RULE}"/>')
    fig.save(fname)
    return h0, h1, changed


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    ids = merkle(os.path.join(out, 'merkle.svg'))
    half, at256 = birthday(os.path.join(out, 'birthday.svg'))
    h0, h1, changed = avalanche(os.path.join(out, 'avalanche.svg'))
    print('merkle ids:', {k: v[:12] for k, v in ids.items()})
    print(f'birthday, b = 16: P(n = 256) = {at256:.3f}, P >= 1/2 from n = {half}')
    print(f'avalanche: sha256("hello, world") = {h0}\n           sha256("iello, world") = {h1}\n           {changed} of 256 bits differ')
