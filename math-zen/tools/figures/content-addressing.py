# Figures for the content addressing note.
#
#   python3 tools/figures/content-addressing.py ../find-peace-in-math/notes/content-addressing/assets
#
# Both are the plain versions of movable pictures with the same name; the
# scripts (avalanche.js, merkle.js) use the same layout and the same toy encoding.
#
# avalanche.svg  one bit of "hello, world" flipped: the bits of its SHA-256 ID that
#                changed, the ID in hex, and the store holding the first version.
# merkle.svg     two snapshots of a small tree as one graph of objects, each named by
#                a real SHA-256 of a toy canonical encoding; the second edits util.c.
import hashlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'   # the goal green, light: a new object
TILE = '#f7f6ee'   # the paper tone of a stats tile


def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


# ---------- the toy store of merkle.svg (merkle.js encodes the same way) ----------

FILES = {
    'README.md': b'# notes\n',
    'main.c': b'int main(void) { return run(); }\n',
    'util.c': b'int run(void) { return 0; }\n',
    'util.c v2': b'int run(void) { return 1; }\n',
}
def file_id(data): return hashlib.sha256(b'file\0' + data).hexdigest()
def dir_id(entries): return hashlib.sha256(b'dir\0' + b''.join(f'{n}\0{i}\n'.encode() for n, i in sorted(entries))).hexdigest()

# Geometry shared with merkle.js.
W, H = 400, 336
BW, BH = 116, 46
POS = {'root1': (135, 72), 'root2': (265, 72), 'src1': (68, 168), 'readme': (200, 168), 'src2': (332, 168),
       'util1': (68, 264), 'main': (200, 264), 'util2': (332, 264)}
EDGES = [('root1', 'src1'), ('root1', 'readme'), ('root2', 'readme'), ('root2', 'src2'),
         ('src1', 'util1'), ('src1', 'main'), ('src2', 'main'), ('src2', 'util2')]


def merkle(fname):
    readme, main = file_id(FILES['README.md']), file_id(FILES['main.c'])
    util1, util2 = file_id(FILES['util.c']), file_id(FILES['util.c v2'])
    src1, src2 = dir_id([('main.c', main), ('util.c', util1)]), dir_id([('main.c', main), ('util.c', util2)])
    root1, root2 = dir_id([('README.md', readme), ('src', src1)]), dir_id([('README.md', readme), ('src', src2)])
    nodes = {'root1': ('/', root1, 'old'), 'root2': ('/', root2, 'new'), 'src1': ('src/', src1, 'old'),
             'readme': ('README.md', readme, 'shared'), 'src2': ('src/', src2, 'new'),
             'util1': ('util.c', util1, 'old'), 'main': ('main.c', main, 'shared'), 'util2': ('util.c', util2, 'new')}
    fig = Figure(W, H, 'Two snapshots as one graph of content-addressed objects')
    o = fig.o
    o.append(f'<defs><marker id="m-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{MUTED}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>'
             f'<marker id="m-new" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{GOAL}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')
    for a, b in EDGES:
        (ax, ay), (bx, by) = POS[a], POS[b]
        new = nodes[a][2] == 'new'
        o.append(f'<line x1="{ax}" y1="{ay + BH / 2:.1f}" x2="{bx}" y2="{by - BH / 2 - 2:.1f}" stroke="{GOAL if new else MUTED}" stroke-width="{1.8 if new else 1.3}" marker-end="url(#{"m-new" if new else "m-arrow"})"/>')
    for key, (label, oid, kind) in nodes.items():
        x, y = POS[key]
        fill = SOFT if kind == 'new' else PAPER
        stroke = GOAL if kind == 'new' else (INK if kind == 'shared' else MUTED)
        dash = ' stroke-dasharray="5 4"' if kind == 'old' else ''
        o.append(f'<rect x="{x - BW / 2:.1f}" y="{y - BH / 2:.1f}" width="{BW}" height="{BH}" rx="7" fill="{fill}" stroke="{stroke}" stroke-width="1.6"{dash}/>')
        o.append(f'<text x="{x}" y="{y - 4}" text-anchor="middle" fill="{INK}" font-weight="600" font-size="15">{esc(label)}</text>')
        o.append(f'<text x="{x}" y="{y + 15}" text-anchor="middle" fill="{MUTED}" font-family="{MONO}" font-size="13">{oid[:8]}…</text>')
    fig.text(135, 32, 'snapshot 1', anchor='middle', halo=False, size=14)
    fig.text(265, 32, 'snapshot 2', anchor='middle', fill=GOAL, weight=600, halo=False, size=14)
    y = H - 12
    for x, fill, stroke, dash, label in [(10, SOFT, GOAL, '', 'new in snapshot 2'), (160, PAPER, INK, '', 'shared'),
                                          (248, PAPER, MUTED, ' stroke-dasharray="4 3"', 'snapshot 1 only')]:
        o.append(f'<rect x="{x}" y="{y - 11}" width="18" height="13" rx="3" fill="{fill}" stroke="{stroke}" stroke-width="1.4"{dash}/>')
        fig.text(x + 24, y, label, halo=False, size=13)
    fig.save(fname)
    return {'readme': readme, 'main': main, 'util1': util1, 'util2': util2, 'src1': src1, 'src2': src2, 'root1': root1, 'root2': root2}


# ---------- the plain version of avalanche.js ----------

def bits(hexid): return [(int(hexid, 16) >> (255 - i)) & 1 for i in range(256)]


def avalanche(fname):
    before, after = 'hello, world', 'iello, world'   # 'h' is 0x68, 'i' is 0x69: one bit apart
    h0 = hashlib.sha256(before.encode()).hexdigest()
    h1 = hashlib.sha256(after.encode()).hexdigest()
    b0, b1 = bits(h0), bits(h1)
    changed = sum(x != y for x, y in zip(b0, b1))
    W, H = 440, 600
    fig = Figure(W, H, 'One flipped bit changes about half the bits of the SHA-256 ID')
    o = fig.o
    o.append(f'<rect x="0.5" y="0.5" width="{W - 1}" height="{H - 1}" rx="8" fill="{PAPER}" stroke="{RULE}"/>')
    fig.text(16, 26, 'Object bytes', halo=False, size=13)
    o.append(f'<rect x="16" y="34" width="{W - 32}" height="36" rx="8" fill="{TILE}" stroke="{RULE}"/>')
    o.append(f'<text x="28" y="58" fill="{INK}" font-family="{MONO}" font-size="15"><tspan fill="{LINE}" font-weight="700">i</tspan>ello, world</text>')
    fig.text(W - 28, 58, 'was “hello, world”', anchor='end', halo=False, size=13)
    fig.text(16, 98, 'The 256 bits of the ID', fill=INK, weight=600, size=14, halo=False)
    gx, gy = (W - 238) / 2, 110
    for i, (u, v) in enumerate(zip(b0, b1)):
        r, c = divmod(i, 16)
        x, y = gx + c * 15, gy + r * 15
        fill, stroke = (LINE, LINE) if u != v else ((INK, INK) if v else (PAPER, RULE))
        o.append(f'<rect x="{x:.1f}" y="{y}" width="13" height="13" rx="2" fill="{fill}" stroke="{stroke}"/>')
    for line in range(2):
        spans = ''.join(f'<tspan fill="{LINE if h1[k] != h0[k] else INK}">{h1[k]}</tspan>' for k in range(line * 32, line * 32 + 32))
        o.append(f'<text x="{W / 2}" y="{gy + 262 + 20 * line}" text-anchor="middle" font-family="{MONO}" font-size="13">{spans}</text>')
    ky = gy + 322
    o.append(f'<rect x="16" y="{ky - 11}" width="13" height="13" rx="2" fill="{LINE}"/>')
    fig.text(36, ky, 'changed at the last edit', halo=False, size=13)
    o.append(f'<rect x="210" y="{ky - 11}" width="13" height="13" rx="2" fill="{INK}"/>')
    fig.text(230, ky, 'unchanged 1 (empty: 0)', halo=False, size=13)
    sy = ky + 18
    for j, (name, value) in enumerate([('bits changed', f'{changed} of 256'), ('objects stored', '1'), ('inserts', '1')]):
        x = 16 + j * 138
        o.append(f'<rect x="{x}" y="{sy}" width="132" height="52" rx="6" fill="{TILE}"/>')
        fig.text(x + 12, sy + 19, name, halo=False, size=12)
        o.append(f'<text x="{x + 12}" y="{sy + 42}" fill="{INK}" font-family="Fraunces, Georgia, serif" font-size="19">{value}</text>')
    ty = sy + 82
    fig.text(16, ty, 'The store: ID → bytes', fill=INK, weight=600, size=14, halo=False)
    o.append(f'<line x1="16" y1="{ty + 10}" x2="{W - 16}" y2="{ty + 10}" stroke="{MUTED}"/>')
    o.append(f'<text x="16" y="{ty + 30}" fill="{INK}" font-family="{MONO}" font-size="13">{h0[:16]}…</text>')
    fig.text(200, ty + 30, '“hello, world”', halo=False, size=13)
    fig.text(W - 16, ty + 30, '1 insert', anchor='end', halo=False, size=13)
    o.append(f'<line x1="16" y1="{ty + 42}" x2="{W - 16}" y2="{ty + 42}" stroke="{RULE}"/>')
    fig.save(fname)
    return h0, h1, changed


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    ids = merkle(os.path.join(out, 'merkle.svg'))
    h0, h1, changed = avalanche(os.path.join(out, 'avalanche.svg'))
    print('merkle ids:', {k: v[:8] for k, v in ids.items()})
    print(f'avalanche: sha256("hello, world") = {h0}\n           sha256("iello, world") = {h1}\n           {changed} of 256 bits differ')
