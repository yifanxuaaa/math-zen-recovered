# Figures for the Delta Encoding note.
#
#   python3 tools/figures/delta-encoding.py ../find-peace-in-math/notes/delta-encoding/assets
#
# program.svg       a small delta drawn in full: base and target as strips of bytes,
#                   each COPY as a ribbon from a base range to a target range, each
#                   INSERT as new bytes. assets/program.js is its movable version and
#                   holds the same base, target and program (printed below).
# chain-stored.svg  stored bytes against the depth cap, for the chain of 17 versions
# chain-read.svg    the worst read against the depth cap: bytes rebuilt and fetched
#
# The encoder and the chain come from delta-encoding-stats.py, so the pictures show
# the same numbers as the note's tables.
import importlib.util, json, sys
from pathlib import Path
from plot import *

spec = importlib.util.spec_from_file_location('stats', Path(__file__).with_name('delta-encoding-stats.py'))
stats = importlib.util.module_from_spec(spec); spec.loader.exec_module(stats)
out = sys.argv[1]
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

# --- the small delta ------------------------------------------------------------

BASE = b'one fish two fish red fish'
TARGET = b'red fish one fish new fish'
PROGRAM = stats.encode(BASE, TARGET, b=4)
ops = [['C', o[1], o[2]] if o[0] == 'C' else ['I', o[1].decode()] for o in PROGRAM]
print('program.js data:', json.dumps({'base': BASE.decode(), 'target': TARGET.decode(), 'program': ops}))

W, H = 500, 280
X0, CELL = 16, 18
BY, TY, CH = 52, 170, 24  # top of the base strip, top of the target strip, cell height
def cx(i): return X0 + CELL * i

fig = Figure(W, H, 'A delta of a 26-byte target against a 26-byte base: three COPY instructions drawn as ribbons from base ranges to target ranges, and two INSERT instructions of new bytes')
o = fig.o
copied = [False] * len(BASE)
pos, spans = 0, []
for n, op in enumerate(ops, 1):
    if op[0] == 'C':
        for k in range(op[1], op[1] + op[2]): copied[k] = True
        spans.append((n, op, pos, pos + op[2])); pos += op[2]
    else:
        spans.append((n, op, pos, pos + len(op[1]))); pos += len(op[1])

# ribbons first, under the cells
for n, op, a, b in spans:
    if op[0] != 'C': continue
    bx0, bx1, tx0, tx1 = cx(op[1]), cx(op[1] + op[2]), cx(a), cx(b)
    m = (BY + CH + TY) / 2
    o.append(f'<path d="M{bx0} {BY + CH}C{bx0} {m} {tx0} {m} {tx0} {TY}L{tx1} {TY}C{tx1} {m} {bx1} {m} {bx1} {BY + CH}Z" fill="{GOAL}" fill-opacity="0.13" stroke="{GOAL}" stroke-width="1"/>')

def strip(y, text, fills):
    for i, ch in enumerate(text):
        fill, op = fills[i]
        o.append(f'<rect x="{cx(i)}" y="{y}" width="{CELL}" height="{CH}" fill="{fill}" fill-opacity="{op}" stroke="{RULE}" stroke-width="1"/>')
        c = chr(ch)
        o.append(f'<text x="{cx(i) + CELL / 2}" y="{y + 16.5}" text-anchor="middle" font-family="{MONO}" font-size="13" fill="{MUTED if c == " " else INK}">{"·" if c == " " else c}</text>')

strip(BY, BASE, [(GOAL, 0.16) if c else (PAPER, 1) for c in copied])
tf = []
for n, op, a, b in spans: tf += [(GOAL, 0.2) if op[0] == 'C' else (LINE, 0.24)] * (b - a)
strip(TY, TARGET, tf)
for n, op, a, b in spans:
    fig.text((cx(a) + cx(b)) / 2, TY - 7, str(n), anchor='middle', fill=GOAL if op[0] == 'C' else LINE, weight=600)
for t in range(0, len(BASE), 5):  # the offset of a byte, under its cell
    fig.text(cx(t) + CELL / 2, BY + CH + 13, str(t), anchor='middle', size=10)
fig.title('A delta: COPY from the base, INSERT new bytes')
fig.text(X0, BY - 8, f'base B · {len(BASE)} bytes', fill=INK, halo=False)
fig.text(X0, TY + CH + 18, f'target T · {len(TARGET)} bytes', fill=INK, halo=False)

words = []
for n, op in enumerate(ops, 1):
    words.append(f'{n} COPY {op[1]},{op[2]}' if op[0] == 'C' else f'{n} INSERT “{op[1].replace(' ', '·')}”')
o.append(f'<text x="{X0}" y="244" fill="{INK}">' + ''.join(f'<tspan dx="{0 if n == 0 else 14}">{w}</tspan>' for n, w in enumerate(words)) + '</text>')
cp, ins, nc, ni = stats.stats(PROGRAM)
fig.text(X0, 266, f'copied {cp} bytes, inserted {ins}; the delta is {stats.size(PROGRAM)} bytes for a {len(TARGET)}-byte target; · is a space', halo=False)
fig.save(out + '/program.svg')

# --- the chain ----------------------------------------------------------------------

v, deltas, rows = stats.chain_rows()
caps = [r[0] for r in rows]
full = sum(map(len, v))
S = full / len(v)
dbar = sum(stats.size(x) for x in deltas[1:]) / (len(v) - 1)
def model_stored(d): return len(v) * (dbar + (S - dbar) / (d + 1))  # the formula of the note, with mean sizes

fig = Figure(340, 260, 'Stored bytes of 17 versions against the depth cap d: from 380,136 bytes at d = 0 down to 23,641 bytes at d = 16')
p = Plot(fig, (58, 40, 324, 216), (0, 16), (0, 400))
p.axis(xticks=caps, yticks=(0, 100, 200, 300, 400), yaxis=0)
p.curve([(d / 10, model_stored(d / 10) / 1000) for d in range(0, 161)], LINE, width=1.3, dash='5 4')
p.curve([(r[0], r[1] / 1000) for r in rows], GOAL)
for r in rows: p.dot(r[0], r[1] / 1000, r=3.5)
fig.title('Stored, kB')
fig.text(191, 248, 'depth cap d', anchor='middle', halo=False)
p.label(1.6, 215, 'measured', fill=GOAL, weight=600)
p.label(6.5, 95, 'formula', fill=LINE)
fig.save(out + '/chain-stored.svg')

fig = Figure(340, 260, 'The worst read against the depth cap d: bytes rebuilt grow from 22,617 at d = 0 to 380,136 at d = 16, while bytes fetched stay near 23,000')
p = Plot(fig, (58, 40, 324, 216), (0, 16), (0, 400))
p.axis(xticks=caps, yticks=(0, 100, 200, 300, 400), yaxis=0)
p.curve([(d, (d + 1) * max(map(len, v)) / 1000) for d in range(0, 17)], LINE, width=1.3, dash='5 4')
p.curve([(r[0], r[4] / 1000) for r in rows], GOAL)
for r in rows: p.dot(r[0], r[4] / 1000, r=3.5)
p.curve([(r[0], r[3] / 1000) for r in rows], INK, width=1.6)
p.label(4.6, 215, 'rebuilt', fill=GOAL, weight=600)
p.label(11.5, 23, 'fetched', dy=-8, fill=INK)
p.label(9.0, 130, '(d + 1) · max |V|', fill=LINE)
fig.title('Worst read, kB')
fig.text(191, 248, 'depth cap d', anchor='middle', halo=False)
fig.save(out + '/chain-read.svg')
print('mean version', round(S), 'mean delta', round(dbar, 1))
