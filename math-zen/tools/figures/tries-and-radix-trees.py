# Figures and numbers for the Tries and Radix Trees note.
#
#   python3 tools/figures/tries-and-radix-trees.py ../find-peace-in-math/notes/tries-and-radix-trees/assets
#
# trie.svg    the trie of the five keys bad, bat, bed, bee, cab: one node per prefix.
# radix.svg   the radix tree of the same keys: chains of one-child nodes merged into
#             edges labelled with strings.
# paths.svg   the plain version of paths.js: the radix tree of seven file paths drawn as a
#             file listing, each node at the column of its prefix length, so that every
#             key reads left to right along its path; small dots are the trie nodes that
#             path compression removed.
#
# It also prints the node counts of the note's table, for the seven paths and for the
# word list /usr/share/dict/words (each word with an end marker, so no key is a prefix
# of another).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'
WORDS = ['bad', 'bat', 'bed', 'bee', 'cab']
PATHS = ['usr/bin/env', 'usr/bin/git', 'usr/lib/libz', 'var/log/syslog', 'usr/local/bin/node', 'var/lib/dpkg', 'etc/hosts']  # also in paths.js


# ---------- the structures ----------

def trie(keys):
    root = {}
    for k in keys:
        x = root
        for ch in k: x = x.setdefault(ch, {})
        x['$end'] = True
    return root


def radix(keys):
    """nodes: dict of prefix -> sorted list of (edge label, child prefix)"""
    keys = sorted(keys)
    branch = {''}
    for a, b in zip(keys, keys[1:]):
        n = 0
        while n < min(len(a), len(b)) and a[n] == b[n]: n += 1
        branch.add(a[:n])
    nodes = branch | set(keys)
    kids = {p: [] for p in nodes}
    for v in nodes:
        if v == '': continue
        parent = max((p for p in nodes if v.startswith(p) and p != v), key=len)
        kids[parent].append((v[len(parent):], v))
    for p in kids: kids[p].sort()
    return kids


def counts(keys):
    keys = sorted(set(keys))
    trie_nodes, branch, prev = 1, set(), ''
    for k in keys:
        n = 0
        while n < min(len(k), len(prev)) and k[n] == prev[n]: n += 1
        trie_nodes += len(k) - n
        if prev: branch.add(k[:n])
        prev = k
    branch.add('')  # the root, branching or not
    radix_nodes = len(branch | set(keys))
    return len(keys), sum(map(len, keys)), trie_nodes, radix_nodes, len(branch)


# ---------- trie.svg and radix.svg ----------

def draw_tree(fname, title, kids_of, label_of, leaf_of, W=250, H=250):
    fig = Figure(W, H, title)
    fig.title(title)
    o = fig.o
    leaves = []
    def collect(v, d):
        ks = kids_of(v)
        if not ks: leaves.append(v); return
        for c in ks: collect(c, d + 1)
    collect('', 0)
    pos = {}
    for j, v in enumerate(leaves): pos[v] = 30 + (W - 60) * j / max(1, len(leaves) - 1)
    depth = {}
    def place(v, d):
        depth[v] = d
        ks = kids_of(v)
        for c in ks: place(c, d + 1)
        if ks: pos[v] = sum(pos[c] for c in ks) / len(ks)
    place('', 0)
    dy = (H - 90) / max(depth.values())
    Y = lambda v: 50 + dy * depth[v]
    for v in pos:
        for c in kids_of(v):
            o.append(f'<line x1="{pos[v]:.1f}" y1="{Y(v):.1f}" x2="{pos[c]:.1f}" y2="{Y(c):.1f}" stroke="{MUTED}" stroke-width="1.2"/>')
            mx, my = (pos[v] + pos[c]) / 2, (Y(v) + Y(c)) / 2
            fig.text(mx + (7 if pos[c] >= pos[v] else -7), my + 4, label_of(v, c), anchor='start' if pos[c] >= pos[v] else 'end', fill=INK, size=13, weight=600)
    for v in pos:
        leaf = leaf_of(v)
        o.append(f'<circle cx="{pos[v]:.1f}" cy="{Y(v):.1f}" r="{6 if leaf else 4.5}" fill="{SOFT if leaf else PAPER}" stroke="{GOAL if leaf else INK}" stroke-width="1.5"/>')
        if leaf: fig.text(pos[v], Y(v) + 21, v, anchor='middle', size=11)
    return fig


def trie_svg(fname):
    t = trie(WORDS)
    nodes = {}
    def walk(x, p):
        nodes[p] = x
        for ch, y in x.items():
            if ch != '$end': walk(y, p + ch)
    walk(t, '')
    kids = lambda v: [v + ch for ch in sorted(nodes[v]) if ch != '$end']
    fig = draw_tree(fname, f'Trie: {len(nodes)} nodes', kids, lambda v, c: c[-1], lambda v: '$end' in nodes[v])
    fig.save(fname)
    return len(nodes)


def radix_svg(fname):
    k = radix(WORDS)
    fig = draw_tree(fname, f'Radix tree: {len(k)} nodes', lambda v: [c for _, c in k[v]], lambda v, c: c[len(v):], lambda v: v in WORDS)
    fig.save(fname)
    return len(k)


# ---------- paths.svg ----------

X0, CW, Y0, RH = 20, 13, 50, 27


def listing(kids, v='', rows=None, out=None):
    """file-listing layout: a node sits on the row of its first child"""
    if rows is None: rows, out = [0], {}
    if not kids[v]:
        out[v] = rows[0]; rows[0] += 1
    for j, (_, c) in enumerate(kids[v]):
        listing(kids, c, rows, out)
        if j == 0: out[v] = out[c]
    return out


def paths_svg(fname):
    kids = radix(PATHS)
    row = listing(kids)
    W, H = 500, 250
    fig = Figure(W, H, 'The radix tree of seven file paths drawn as a listing: each key reads left to right along its path')
    o = fig.o
    X = lambda n: X0 + CW * n
    Y = lambda v: Y0 + RH * row[v]
    R = lambda v: Y(v) + 8  # the rail under a row
    for v in kids:
        for lab, c in kids[v]:
            a, b = len(v), len(c)
            o.append(f'<path d="M{X(a):.1f} {R(v):.1f}V{R(c):.1f}H{X(b):.1f}" fill="none" stroke="{MUTED}" stroke-width="1.3"/>')
            for j, ch in enumerate(lab):
                n = a + j
                o.append(f'<text x="{X(n) + CW / 2:.1f}" y="{Y(c) + 2:.1f}" text-anchor="middle" font-family="{MONO}" font-size="14" fill="{INK}">{ch}</text>')
                if j: o.append(f'<circle cx="{X(n):.1f}" cy="{R(c):.1f}" r="1.7" fill="{MUTED}"/>')
    for v in kids:
        leaf = not kids[v]
        o.append(f'<circle cx="{X(len(v)):.1f}" cy="{R(v):.1f}" r="{4.5 if leaf else 4}" fill="{SOFT if leaf else PAPER}" stroke="{GOAL if leaf else INK}" stroke-width="1.5"/>')
    n, chars, tn, rn, br = counts(PATHS)
    fig.title('Seven paths in a radix tree')
    fig.text(318, 64, f'{n} keys', fill=INK, halo=False)
    fig.text(318, 84, f'{rn} radix tree nodes', fill=INK, halo=False)
    fig.text(318, 104, f'{br} branching, n − 1 = {n - 1}', halo=False)
    fig.text(318, 124, f'{tn} trie nodes, one per prefix', halo=False)
    o.append(f'<circle cx="322" cy="150" r="4" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
    fig.text(332, 154, 'branching node', halo=False, size=11)
    o.append(f'<circle cx="322" cy="168" r="4.5" fill="{SOFT}" stroke="{GOAL}" stroke-width="1.5"/>')
    fig.text(332, 172, 'end of a key', halo=False, size=11)
    o.append(f'<circle cx="322" cy="186" r="1.5" fill="{MUTED}"/>')
    fig.text(332, 190, 'trie node removed by', halo=False, size=11)
    fig.text(332, 204, 'path compression', halo=False, size=11)
    fig.save(fname)


def table():
    print('| Keys | n | Total length | Trie nodes | Radix tree nodes | Branching nodes |')
    for name, keys in (('seven paths', PATHS), ('/usr/share/dict/words, each with an end marker', [w.strip() + '$' for w in open('/usr/share/dict/words')])):
        n, chars, tn, rn, br = counts(keys)
        print(f'| {name} | {n:,} | {chars:,} | {tn:,} | {rn:,} | {br:,} |')


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    print('trie nodes', trie_svg(os.path.join(out, 'trie.svg')), 'radix nodes', radix_svg(os.path.join(out, 'radix.svg')))
    paths_svg(os.path.join(out, 'paths.svg'))
    table()
