# Figures and numbers for the Merkle Trees note.
#
#   python3 tools/figures/merkle-trees.py ../find-peace-in-math/notes/merkle-trees/assets
#
# proof.svg    a binary Merkle tree over 8 blocks with real SHA-256 labels (first six hex
#              digits shown): the inclusion proof of block 5, its three sibling hashes, and
#              the path the verifier recomputes up to the trusted root. assets/proof.js is
#              its movable version and holds the same labels (printed below as JSON).
# walk.svg     the proof that one root authenticates the tree: two different trees with the
#              same root, walked down from the root to the first node whose encodings differ.
# update.svg   a tree of fanout 4 over 16 leaves: changing leaf 6 rewrites the 3 labels on its
#              path and reads the 3 sibling labels at each of the 2 levels above the leaves.
#
# It also prints the table of proof sizes and update costs by fanout used in the note.
import hashlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'   # light goal green: computed by the verifier, or new
BLUSH = '#f1d9d0'  # light rule rust: a collision
BLUE = '#3f6aa6'   # the plot blue: sent in the proof
ICE = '#dde6f2'    # light plot blue
HASH_BYTES = 32


def leaf(data): return hashlib.sha256(b'\x00' + data).digest()
def node(children): return hashlib.sha256(b'\x01' + b''.join(children)).digest()


def build(blocks, k=2):
    """levels[0] are the leaf labels, levels[-1] = [root]"""
    levels = [[leaf(b) for b in blocks]]
    while len(levels[-1]) > 1:
        prev = levels[-1]
        levels.append([node(prev[i:i + k]) for i in range(0, len(prev), k)])
    return levels


def proof(levels, i, k=2):
    out = []
    for lvl in levels[:-1]:
        g = i - i % k
        out.append([lvl[j] for j in range(g, g + k) if j != i])
        i //= k
    return out


def verify(root, i, data, pi, k=2):
    a = leaf(data)
    trace = [a]
    for sib in pi:
        d = i % k
        a = node(sib[:d] + [a] + sib[d:])
        trace.append(a)
        i //= k
    return a == root, trace


BLOCKS = [f'block {i}'.encode() for i in range(8)]
def altered(i): return f'block {i}*'.encode()
def short(h): return h.hex()[:4]


def live_data():
    levels = build(BLOCKS)
    root = levels[-1][0]
    data = {'blocks': [b.decode() for b in BLOCKS], 'altered': [altered(i).decode() for i in range(8)],
            'labels': [[short(h) for h in lvl] for lvl in levels], 'forged': []}
    for i in range(8):
        ok, honest = verify(root, i, BLOCKS[i], proof(levels, i))
        bad, forged = verify(root, i, altered(i), proof(levels, i))
        assert ok and not bad
        assert [short(h) for h in honest] == [data['labels'][j][i >> j] for j in range(4)]
        data['forged'].append([short(h) for h in forged])
    return data


# ---------- proof.svg: the plain version of the movable picture ----------
# All three pictures are 340 units wide, so that they show at about their own size on a
# phone as well as on a desktop, with text of 11 units or more.

def short4(h): return h.hex()[:4]
X8 = lambda lvl, j: 20 + 40 * (j * 2 ** lvl + (2 ** lvl - 1) / 2)
Y8 = {3: 40, 2: 94, 1: 148, 0: 202}


def proof_svg(fname, i=5):
    levels = build(BLOCKS)
    W, H = 340, 290
    fig = Figure(W, H, f'The inclusion proof of block {i} in a Merkle tree over 8 blocks')
    o = fig.o
    BW, BH = 36, 22
    path = {lvl: i >> lvl for lvl in range(4)}
    sib = {lvl: (i >> lvl) ^ 1 for lvl in range(3)}
    for lvl in range(1, 4):
        for j in range(len(levels[lvl])):
            for c in (2 * j, 2 * j + 1):
                on = path.get(lvl) == j and path.get(lvl - 1) == c
                o.append(f'<line x1="{X8(lvl, j):.1f}" y1="{Y8[lvl] + BH / 2}" x2="{X8(lvl - 1, c):.1f}" y2="{Y8[lvl - 1] - BH / 2}" stroke="{GOAL if on else RULE}" stroke-width="{2 if on else 1.2}"/>')
    for j in range(8):
        on = j == i
        o.append(f'<line x1="{X8(0, j):.1f}" y1="{Y8[0] + BH / 2}" x2="{X8(0, j):.1f}" y2="{Y8[0] + 24}" stroke="{GOAL if on else RULE}" stroke-width="{2 if on else 1.2}"/>')
        o.append(f'<rect x="{X8(0, j) - 14:.1f}" y="{Y8[0] + 24}" width="28" height="20" rx="3" fill="{SOFT if on else PAPER}" stroke="{GOAL if on else RULE}" stroke-width="{1.6 if on else 1}"/>')
        fig.text(X8(0, j), Y8[0] + 38, str(j), anchor='middle', fill=INK if on else MUTED, halo=False, size=12)
    for lvl in range(4):
        for j, h in enumerate(levels[lvl]):
            kind = 'path' if path[lvl] == j else ('proof' if sib.get(lvl) == j else 'off')
            fill = {'path': SOFT, 'proof': ICE, 'off': PAPER}[kind]
            stroke = {'path': GOAL, 'proof': BLUE, 'off': RULE}[kind]
            o.append(f'<rect x="{X8(lvl, j) - BW / 2:.1f}" y="{Y8[lvl] - BH / 2}" width="{BW}" height="{BH}" rx="4" fill="{fill}" stroke="{stroke}" stroke-width="{1.6 if kind != "off" else 1}"/>')
            o.append(f'<text x="{X8(lvl, j):.1f}" y="{Y8[lvl] + 4}" text-anchor="middle" font-family="{MONO}" font-size="11" fill="{INK if kind != "off" else MUTED}">{short4(h)}</text>')
    fig.text(X8(3, 0) + 24, Y8[3] + 4, 'trusted root r', halo=False, fill=INK)
    fig.text(X8(0, 0) - 14, Y8[0] + 58, 'blocks', halo=False, size=11)
    y = H - 10
    o.append(f'<rect x="12" y="{y - 10}" width="16" height="12" rx="3" fill="{ICE}" stroke="{BLUE}" stroke-width="1.4"/>')
    fig.text(33, y, 'the proof', halo=False)
    o.append(f'<rect x="110" y="{y - 10}" width="16" height="12" rx="3" fill="{SOFT}" stroke="{GOAL}" stroke-width="1.4"/>')
    fig.text(131, y, 'recomputed, ends equal to r', halo=False)
    fig.save(fname)


# ---------- walk.svg: why one root authenticates the tree ----------

def walk_svg(fname):
    W, H = 340, 262
    fig = Figure(W, H, 'Two different trees with the same root hash: walking down from the root finds a collision of the hash')
    o = fig.o
    BW, BH = 36, 24

    def box(x, y, label, kind):
        fill = {'same': PAPER, 'path': SOFT, 'hit': BLUSH}[kind]
        stroke = {'same': RULE, 'path': GOAL, 'hit': LINE}[kind]
        o.append(f'<rect x="{x - BW / 2}" y="{y - BH / 2}" width="{BW}" height="{BH}" rx="5" fill="{fill}" stroke="{stroke}" stroke-width="{1.6 if kind != "same" else 1.1}"/>')
        o.append(f'<text x="{x}" y="{y + 4}" text-anchor="middle" font-family="{MONO}" font-size="12" fill="{INK}">{label}</text>')

    def edge(x1, y1, x2, y2, on):
        o.append(f'<line x1="{x1}" y1="{y1 + BH / 2}" x2="{x2}" y2="{y2 - BH / 2}" stroke="{GOAL if on else RULE}" stroke-width="{2 if on else 1.2}"/>')

    for cx, name in ((56, 'T'), (262, 'T′')):
        fig.text(cx, 30, f'tree {name}', anchor='middle', fill=INK, weight=600, halo=False)
        edge(cx, 56, cx - 30, 112, False); edge(cx, 56, cx + 30, 112, True)
        edge(cx + 30, 112, cx + 6, 168, False); edge(cx + 30, 112, cx + 54, 168, True)
        box(cx, 56, 'r', 'path')
        box(cx - 30, 112, 'a', 'same')
        box(cx + 30, 112, 'b', 'path')
        box(cx + 6, 168, 'c', 'same')
        box(cx + 54, 168, 'd', 'hit')
    for y, a, b, col in ((60, 'same bytes', None, MUTED), (116, 'same bytes', None, MUTED), (166, 'same hash d,', 'other bytes', LINE)):
        fig.text(171, y, a, anchor='middle', halo=False, size=11, fill=col)
        if b: fig.text(171, y + 14, b, anchor='middle', halo=False, size=11, fill=col)
    fig.text(170, 218, 'H(bytes of d in T) = H(bytes of d in T′):', anchor='middle', fill=INK, halo=False)
    fig.text(170, 236, 'two different inputs, one hash, a collision', anchor='middle', fill=INK, halo=False)
    fig.save(fname)


# ---------- update.svg: fanout 4, change one leaf ----------

def update_svg(fname, k=4, n=16, i=6):
    W, H = 340, 214
    fig = Figure(W, H, f'Changing leaf {i} in a Merkle tree of fanout {k} over {n} leaves rewrites the labels on its path')
    o = fig.o
    lx = lambda j: 20 + 20 * j
    Y = {2: 30, 1: 92, 0: 154}
    X = {0: lx, 1: lambda j: (lx(4 * j) + lx(4 * j + 3)) / 2, 2: lambda j: (lx(0) + lx(15)) / 2}
    path = {lvl: i // k ** lvl for lvl in range(3)}
    for lvl in (1, 2):
        for j in range(n // k ** lvl):
            for c in range(k * j, k * j + k):
                on = path[lvl] == j and path[lvl - 1] == c
                o.append(f'<line x1="{X[lvl](j):.1f}" y1="{Y[lvl] + 11}" x2="{X[lvl - 1](c):.1f}" y2="{Y[lvl - 1] - 11}" stroke="{GOAL if on else RULE}" stroke-width="{2 if on else 1.1}"/>')
    for lvl in range(3):
        for j in range(n // k ** lvl):
            w = 17 if lvl == 0 else (52 if lvl == 1 else 56)
            if path[lvl] == j: kind = 'new'
            elif lvl < 2 and j // k == path[lvl] // k: kind = 'read'
            else: kind = 'off'
            fill = SOFT if kind == 'new' else PAPER
            stroke = {'new': GOAL, 'read': INK, 'off': RULE}[kind]
            o.append(f'<rect x="{X[lvl](j) - w / 2:.1f}" y="{Y[lvl] - 11}" width="{w}" height="22" rx="4" fill="{fill}" stroke="{stroke}" stroke-width="{1.6 if kind != "off" else 1}"/>')
            if lvl == 0:
                fig.text(X[lvl](j), Y[lvl] + 4, str(j), anchor='middle', fill=INK if kind != 'off' else MUTED, halo=False, size=11)
    fig.text(X[2](0), Y[2] + 4, 'root', anchor='middle', fill=INK, halo=False)
    y = H - 30
    o.append(f'<rect x="12" y="{y - 10}" width="16" height="12" rx="3" fill="{SOFT}" stroke="{GOAL}" stroke-width="1.4"/>')
    fig.text(33, y, 'rewritten: the 3 labels on the path', halo=False)
    o.append(f'<rect x="12" y="{y + 8}" width="16" height="12" rx="3" fill="{PAPER}" stroke="{INK}" stroke-width="1.4"/>')
    fig.text(33, y + 18, 'read: k − 1 = 3 siblings at each level', halo=False)
    fig.save(fname)


# ---------- the table of the note ----------

def table():
    n = 2 ** 20
    rows = []
    for k in (2, 4, 16, 32):
        h = 0
        while k ** h < n: h += 1
        assert k ** h == n
        rows.append((k, h, (k - 1) * h, (k - 1) * h * HASH_BYTES, (n - 1) // (k - 1), h * (1 + k * HASH_BYTES)))
    print('| Fanout k | Height h | Proof, hashes | Proof, bytes | Internal nodes | Bytes hashed by an update |')
    for r in rows:
        print(f'| {r[0]} | {r[1]} | {r[2]} | {r[3]:,} | {r[4]:,} | {r[5]:,} |')
    # check the counts on a real tree of 4^5 leaves
    lv = build([str(j).encode() for j in range(4 ** 5)], k=4)
    pi = proof(lv, 777, k=4)
    assert sum(map(len, pi)) == 3 * 5 and verify(lv[-1][0], 777, b'777', pi, k=4)[0]


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    print('proof.js data:', json.dumps(live_data()))
    proof_svg(os.path.join(out, 'proof.svg'))
    walk_svg(os.path.join(out, 'walk.svg'))
    update_svg(os.path.join(out, 'update.svg'))
    table()
