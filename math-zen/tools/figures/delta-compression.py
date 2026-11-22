# Figures and tables for the Delta Compression and Block Moves note.
#
#   python3 tools/figures/delta-compression.py ../find-peace-in-math/notes/delta-compression/assets
#
# greedy.svg   the greedy cover of a 26-byte target by a 26-byte base: each piece
#              as a ribbon from the base, and under the target the greedy cuts
#              beside the cuts of the word-by-word cover. assets/greedy.js is its
#              movable version and holds the same strings (printed below).
# moves.svg    a target made of the base's four blocks in reverse order, rebuilt
#              with four block moves
# lcs.svg      the same pair through a longest common subsequence: one block kept,
#              three deleted and three inserted again
#
# It also prints the two Markdown tables of the note: block moves against a line
# diff on edits of a real file (lines as atoms), and the fewest COPYs against the
# block-hash encoder of the Delta Encoding note (bytes as atoms, b = 16). The file is
# math.md at commit a282b44, read with `git show`, as in delta-encoding-stats.py.
import importlib.util, json, random, sys
from pathlib import Path
from plot import *

spec = importlib.util.spec_from_file_location('stats', Path(__file__).with_name('delta-encoding-stats.py'))
stats = importlib.util.module_from_spec(spec); spec.loader.exec_module(stats)
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

# --- the index: a suffix automaton of the base --------------------------------
# Reading T[p:] from the start state until a symbol has no transition gives the
# longest prefix of T[p:] that occurs in B, in O(length + 1) steps. `first` is the
# end of the first occurrence of each state's strings, which gives an offset.

def automaton(base):
    nxt, link, length, first = [{}], [-1], [0], [-1]
    last = 0
    for i, c in enumerate(base):
        cur = len(nxt); nxt.append({}); link.append(-1); length.append(length[last] + 1); first.append(i)
        p = last
        while p != -1 and c not in nxt[p]:
            nxt[p][c] = cur; p = link[p]
        if p == -1: link[cur] = 0
        else:
            q = nxt[p][c]
            if length[p] + 1 == length[q]: link[cur] = q
            else:
                clone = len(nxt); nxt.append(dict(nxt[q])); link.append(link[q]); length.append(length[p] + 1); first.append(first[q])
                while p != -1 and nxt[p].get(c) == q:
                    nxt[p][c] = clone; p = link[p]
                link[q] = link[cur] = clone
        last = cur
    return nxt, first

def greedy(base, target):
    """The greedy cover: ('C', offset, length) for the longest prefix of the rest
    of the target that occurs in the base, ('I', atoms) for runs of atoms that do
    not occur in the base at all."""
    nxt, first = automaton(base)
    program, p = [], 0
    while p < len(target):
        s, n = 0, 0
        while p + n < len(target) and target[p + n] in nxt[s]:
            s = nxt[s][target[p + n]]; n += 1
        if n == 0:
            q = p
            while q < len(target) and target[q] not in nxt[0]: q += 1
            program.append(('I', target[p:q])); p = q
        else:
            program.append(('C', first[s] - n + 1, n)); p += n
    out = []
    for op in program: out += list(base[op[1]:op[1] + op[2]]) if op[0] == 'C' else list(op[1])
    assert out == list(target)
    return program

def lcs(x, y):
    """length of a longest common subsequence, by the row-by-row table"""
    prev = [0] * (len(y) + 1)
    for a in x:
        cur = [0]
        for j, b in enumerate(y):
            cur.append(prev[j] + 1 if a == b else max(prev[j + 1], cur[j]))
        prev = cur
    return prev[-1]

# --- the small example ----------------------------------------------------------

BASE = 'one fish two fish red fish'
TARGET = 'two fish red fish one fish'
WORDS = [8, 17, 18, 26]  # the cuts of the word-by-word cover: "two fish", " red fish", " ", "one fish"
prog = greedy(BASE, TARGET)
cuts, at = [0], 0
for op in prog: at += op[2]; cuts.append(at)
print('greedy.js data:', json.dumps({'base': BASE, 'target': TARGET, 'greedy': [[o[1], o[2]] for o in prog], 'words': WORDS}))

if len(sys.argv) > 1:
    out = sys.argv[1]
    W, H = 500, 310
    X0, CELL = 16, 18
    BY, TY, CH = 52, 160, 24
    def cx(i): return X0 + CELL * i
    fig = Figure(W, H, 'The greedy cover of the target two fish red fish one fish by the base one fish two fish red fish: three pieces, against four for the word-by-word cover')
    o = fig.o
    used = [False] * len(BASE)
    for n, op in enumerate(prog):
        for k in range(op[1], op[1] + op[2]): used[k] = True
        bx0, bx1, tx0, tx1 = cx(op[1]), cx(op[1] + op[2]), cx(cuts[n]), cx(cuts[n + 1])
        m = (BY + CH + TY) / 2
        o.append(f'<path d="M{bx0} {BY + CH}C{bx0} {m} {tx0} {m} {tx0} {TY}L{tx1} {TY}C{tx1} {m} {bx1} {m} {bx1} {BY + CH}Z" fill="{GOAL}" fill-opacity="0.13" stroke="{GOAL}" stroke-width="1"/>')
    def strip(y, text, fills):
        for i, c in enumerate(text):
            fill, op = fills[i]
            o.append(f'<rect x="{cx(i)}" y="{y}" width="{CELL}" height="{CH}" fill="{fill}" fill-opacity="{op}" stroke="{RULE}" stroke-width="1"/>')
            o.append(f'<text x="{cx(i) + CELL / 2}" y="{y + 16.5}" text-anchor="middle" font-family="{MONO}" font-size="13" fill="{MUTED if c == " " else INK}">{"·" if c == " " else c}</text>')
    strip(BY, BASE, [(GOAL, 0.16) if u else (PAPER, 1) for u in used])
    strip(TY, TARGET, [(GOAL, 0.2)] * len(TARGET))
    for t in range(0, len(BASE) + 1, 5): fig.text(cx(t), BY + CH + 13, str(t), anchor='middle', size=10)
    for n in range(len(prog)): fig.text((cx(cuts[n]) + cx(cuts[n + 1])) / 2, TY - 7, str(n + 1), anchor='middle', fill=GOAL, weight=600)
    fig.title('The greedy cover: the longest piece at each cut')
    fig.text(X0, BY - 8, f'base B · {len(BASE)} bytes', fill=INK, halo=False)
    # the two rows of cuts under the target
    rows = ((TY + CH + 30, cuts[1:], GOAL, 'g', f'greedy cuts · {len(prog)} pieces'), (TY + CH + 78, WORDS, LINE, 'c', f'word-by-word cuts · {len(WORDS)} pieces'))
    for y, cs, col, name, label in rows:
        fig.text(X0, y - 12, label, fill=col, weight=600, halo=False)
        o.append(f'<line x1="{cx(0)}" y1="{y}" x2="{cx(len(TARGET))}" y2="{y}" stroke="{RULE}" stroke-width="1"/>')
        for k, c in enumerate(cs, 1):
            o.append(f'<line x1="{cx(c)}" y1="{y - 6}" x2="{cx(c)}" y2="{y + 6}" stroke="{col}" stroke-width="2"/>')
            close = k > 1 and c - cs[k - 2] < 3  # a cut right after the last one: its label goes on the other side
            fig.text(cx(c) + (8 if close else 0), y + 19, f'{name}{k} = {c}', anchor='start' if close else ('end' if c > 22 else 'middle'), fill=col, size=11, halo=False)
    fig.save(out + '/greedy.svg')

    # --- block moves against a longest common subsequence --------------------------
    COLS = ['#2d6a4f', '#4f7f6a', '#6f8f5f', '#8a9a6a']
    BW, BH = 66, 26
    def blocks(fig, x0, y, order, styles):
        for k, (b, st) in enumerate(zip(order, styles)):
            x = x0 + k * BW
            fill, op, dash = st
            fig.o.append(f'<rect x="{x}" y="{y}" width="{BW - 4}" height="{BH}" rx="3" fill="{fill}" fill-opacity="{op}" stroke="{INK if fill != PAPER else MUTED}" stroke-width="1"' + (' stroke-dasharray="4 3"' if dash else '') + '/>')
            fig.text(x + (BW - 4) / 2, y + 17, f'b{b}', anchor='middle', fill=INK, weight=600, halo=False)
    X1, Y1, Y2 = 40, 52, 168
    fig = Figure(340, 236, 'Block moves: the target b4 b3 b2 b1 is rebuilt from the base b1 b2 b3 b4 with four COPY instructions and no new bytes')
    for k in range(4):
        src, dst = k, 3 - k
        bx0, bx1 = X1 + src * BW, X1 + src * BW + BW - 4
        tx0, tx1 = X1 + dst * BW, X1 + dst * BW + BW - 4
        m = (Y1 + BH + Y2) / 2
        fig.o.append(f'<path d="M{bx0} {Y1 + BH}C{bx0} {m} {tx0} {m} {tx0} {Y2}L{tx1} {Y2}C{tx1} {m} {bx1} {m} {bx1} {Y1 + BH}Z" fill="{GOAL}" fill-opacity="0.1" stroke="{GOAL}" stroke-width="1"/>')
    blocks(fig, X1, Y1, [1, 2, 3, 4], [(GOAL, 0.16, False)] * 4)
    blocks(fig, X1, Y2, [4, 3, 2, 1], [(GOAL, 0.2, False)] * 4)
    fig.text(12, Y1 + 17, 'B', fill=INK, weight=600, halo=False)
    fig.text(12, Y2 + 17, 'T', fill=INK, weight=600, halo=False)
    fig.title('Block moves: 4 COPY, no new lines')
    fig.text(12, 222, 'cost: m instructions, whatever the block length k', halo=False)
    fig.save(out + '/moves.svg')

    fig = Figure(340, 236, 'A line diff of the same pair: a longest common subsequence keeps one block, b4; the other three blocks are deleted from the base and inserted again, with all their lines')
    m = (Y1 + BH + Y2) / 2
    bx0, bx1, tx0, tx1 = X1 + 3 * BW, X1 + 3 * BW + BW - 4, X1, X1 + BW - 4
    fig.o.append(f'<path d="M{bx0} {Y1 + BH}C{bx0} {m} {tx0} {m} {tx0} {Y2}L{tx1} {Y2}C{tx1} {m} {bx1} {m} {bx1} {Y1 + BH}Z" fill="{GOAL}" fill-opacity="0.1" stroke="{GOAL}" stroke-width="1"/>')
    blocks(fig, X1, Y1, [1, 2, 3, 4], [(LINE, 0.12, True)] * 3 + [(GOAL, 0.16, False)])
    blocks(fig, X1, Y2, [4, 3, 2, 1], [(GOAL, 0.2, False)] + [(LINE, 0.24, False)] * 3)
    for k in range(3):
        x = X1 + k * BW
        fig.o.append(f'<line x1="{x + 6}" y1="{Y1 + 4}" x2="{x + BW - 10}" y2="{Y1 + BH - 4}" stroke="{LINE}" stroke-width="1.4"/>')
    fig.text(12, Y1 + 17, 'B', fill=INK, weight=600, halo=False)
    fig.text(12, Y2 + 17, 'T', fill=INK, weight=600, halo=False)
    fig.text(X1, Y1 - 8, 'deleted', fill=LINE, halo=False)
    fig.text(X1 + BW, Y2 + BH + 16, 'inserted again', fill=LINE, halo=False)
    fig.title('A line diff: keep 1 block, delete 3, insert 3')
    fig.text(12, 222, 'cost: 2(m − 1)k line operations, (m − 1)k lines carried', halo=False)
    fig.save(out + '/lcs.svg')

# --- table 1: block moves against a line diff, lines as atoms -------------------

base_bytes = stats.show(stats.A, 'find-peace-in-math/archive/ai-study-note/math.md')
base = base_bytes.decode().split('\n')[:-1]  # the file ends with a newline
nL = len(base)
rng = random.Random(11)
def cut(n, parts): return [n * k // parts for k in range(parts + 1)]
c8 = cut(nL, 8)
blk = [base[c8[k]:c8[k + 1]] for k in range(8)]
mid = nL // 2
edits = [
    ('One line changed', f'line {mid + 1} replaced', base[:mid] + ['a new line'] + base[mid + 1:]),
    ('Block moved', 'lines 101 to 140 moved to the end', base[:100] + base[140:] + base[100:140]),
    ('Halves swapped', 'second half first', base[mid:] + base[:mid]),
    ('Blocks reversed', f'8 blocks of about {nL // 8} lines, last first', sum(reversed(blk), [])),
    ('Block repeated', 'lines 101 to 140 copied to the end too', base + base[100:140]),
]
print()
print('| Edit | What changed | Line diff: lines deleted + inserted | Line diff: lines carried | Block moves: COPY | Block moves: lines carried |')
print('| --- | --- | ---: | ---: | ---: | ---: |')
for name, what, t in edits:
    L = lcs(base, t)
    p = greedy(base, t)
    nc = sum(op[0] == 'C' for op in p)
    ni = sum(len(op[1]) for op in p if op[0] == 'I')
    print(f'| {name} | {what} | {len(base) - L + len(t) - L:,} | {len(t) - L:,} | {nc} | {ni} |')

# --- table 2: the fewest COPYs against the block-hash encoder, bytes as atoms ------

base_b, kinds = stats.edit_kinds()
print()
print('| Edit | Target bytes | Greedy: COPY | Greedy: delta bytes | Block hash: COPY | Block hash: bytes inserted | Block hash: delta bytes |')
print('| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
for name, what, t in kinds:
    g = greedy(base_b, t)
    gc = sum(op[0] == 'C' for op in g); gi = sum(len(op[1]) for op in g if op[0] == 'I')
    h = stats.encode(base_b, t)
    hc, hi = sum(op[0] == 'C' for op in h), sum(len(op[1]) for op in h if op[0] == 'I')
    print(f'| {name} | {len(t):,} | {gc:,} | {stats.size(g):,} | {hc:,} | {hi:,} | {stats.size(h):,} |')
