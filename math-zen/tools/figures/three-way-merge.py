# Figures for the Three-Way Merge note.
#
#   python3 tools/figures/three-way-merge.py ../find-peace-in-math/notes/three-way-merge/assets
#
# diff3.svg            the worked example: A, O and B side by side, cut into stable
#                      and unstable chunks, with the matchings drawn in grey between
#                      the columns, and the merged file under them. assets/diff3.js is
#                      its movable version and holds the data printed below.
# locality-conflict.svg  Khanna, Kunal and Pierce's counterexample to locality (n = 3)
#                      with the matching that git and diff3 choose: a conflict
# locality-clean.svg   the same three lists with another maximum matching: no conflict
#
# The merge is the diff3 of the note: maximum matchings of O with A and of O with B,
# the sync points (indices of O matched in both), stable chunks (maximal runs of
# consecutive sync points) and unstable chunks (the gaps between them). The script
# enumerates every maximum matching, so it can say when a matching is unique, and it
# checks the parse against the algorithm of the paper's Figure 2 on random inputs.
import functools, html, json, random, sys
from plot import *

BLUE = '#3275b4'
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

def all_max_matchings(O, X):
    """every maximum non-crossing matching between O and X, as tuples of (o, x), 1-based"""
    n, m = len(O), len(X)
    L = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            L[i][j] = L[i + 1][j + 1] + 1 if O[i] == X[j] else max(L[i + 1][j], L[i][j + 1])
    @functools.lru_cache(None)
    def go(i, j):
        if L[i][j] == 0: return [()]
        out = set()
        for ii in range(i, n):
            for jj in range(j, m):
                if O[ii] == X[jj] and L[ii + 1][jj + 1] + 1 == L[i][j]:
                    for rest in go(ii + 1, jj + 1): out.add(((ii + 1, jj + 1),) + rest)
        return sorted(out)
    return go(0, 0)

def parse(A, O, B, MA, MB):
    """chunks as (kind, (a0, a1), (o0, o1), (b0, b1)), 0-based half-open spans"""
    ma, mb = dict(MA), dict(MB)
    sync = [(0, 0, 0)] + [(o, ma[o], mb[o]) for o in range(1, len(O) + 1) if o in ma and o in mb] + [(len(O) + 1, len(A) + 1, len(B) + 1)]
    chunks, run = [], []
    def flush():
        if run: chunks.append(('stable', (run[0][1] - 1, run[-1][1]), (run[0][0] - 1, run[-1][0]), (run[0][2] - 1, run[-1][2])))
        run.clear()
    for s, t in zip(sync, sync[1:]):
        if s != sync[0]: run.append(s)
        if (t[0] - s[0], t[1] - s[1], t[2] - s[2]) != (1, 1, 1):
            flush()
            sa, so, sb = (s[1], t[1] - 1), (s[0], t[0] - 1), (s[2], t[2] - 1)
            a, o, b = A[sa[0]:sa[1]], O[so[0]:so[1]], B[sb[0]:sb[1]]
            assert not (a == o == b), 'an unstable chunk is never unchanged'
            kind = 'A' if o == b else 'B' if o == a else 'false' if a == b else 'conflict'
            chunks.append((kind, sa, so, sb))
    flush()
    return chunks

def merged(A, O, B, chunks):
    """the merged file, as (line, kind) pairs, with conflict markers in the diff3 style"""
    out = []
    for kind, sa, so, sb in chunks:
        a, o, b = A[sa[0]:sa[1]], O[so[0]:so[1]], B[sb[0]:sb[1]]
        if kind == 'stable': out += [(x, kind) for x in o]
        elif kind == 'A': out += [(x, kind) for x in a]
        elif kind == 'B': out += [(x, kind) for x in b]
        else: out += [('<<<<<<< A', 'mark')] + [(x, kind) for x in a] + [('||||||| O', 'mark')] + [(x, kind) for x in o] + [('=======', 'mark')] + [(x, kind) for x in b] + [('>>>>>>> B', 'mark')]
    return out

def fig2(A, O, B, MA, MB):
    """the algorithm of the paper's Figure 2, step by step, for the check below"""
    ma, mb = set(MA), set(MB)
    lO = lA = lB = 0; ch = []
    while True:
        i = 1
        while (lO + i, lA + i) in ma and (lO + i, lB + i) in mb: i += 1
        if i == 1:
            both = [o for o in range(lO + 1, len(O) + 1) if any(p[0] == o for p in ma) and any(p[0] == o for p in mb)]
            if not both: break
            o = both[0]; a = next(p[1] for p in ma if p[0] == o); b = next(p[1] for p in mb if p[0] == o)
            ch.append((False, (lA, a - 1), (lO, o - 1), (lB, b - 1))); lO, lA, lB = o - 1, a - 1, b - 1
        else:
            ch.append((True, (lA, lA + i - 1), (lO, lO + i - 1), (lB, lB + i - 1))); lO += i - 1; lA += i - 1; lB += i - 1
    if lO < len(O) or lA < len(A) or lB < len(B): ch.append((False, (lA, len(A)), (lO, len(O)), (lB, len(B))))
    return ch

rng = random.Random(3)
for _ in range(3000):
    O, A, B = ([rng.choice('abc') for _ in range(rng.randint(0, 6))] for _ in range(3))
    for MA in all_max_matchings(O, A):
        for MB in all_max_matchings(O, B):
            p = [(c[0] == 'stable',) + c[1:] for c in parse(A, O, B, MA, MB)]
            assert p == fig2(A, O, B, MA, MB)
print('parse agrees with the paper\'s Figure 2 on 3,000 random triples, every pair of maximum matchings')

# --- the two examples of the movable picture ---------------------------------------

def example(name, A, O, B, pick=None):
    mas, mbs = all_max_matchings(O, A), all_max_matchings(O, B)
    MA = pick(mas) if pick else mas[0]
    MB = mbs[0]
    if not pick: assert len(mas) == 1, name
    assert len(mbs) == 1, name
    ch = parse(A, O, B, MA, MB)
    return {'name': name, 'A': A, 'O': O, 'B': B, 'MA': [list(p) for p in MA], 'MB': [list(p) for p in MB],
            'chunks': [[k, list(a), list(o), list(b)] for k, a, o, b in ch], 'unique': len(mas) == 1}

RECIPE = example('Recipe',
                 ['eggs 2', 'flour 250', 'milk 300', 'salt', 'bake 25'],
                 ['eggs 2', 'flour 200', 'milk 300', 'salt', 'bake 20'],
                 ['eggs 2', 'flour 200', 'milk 300', 'sugar 50', 'salt', 'bake 30'])
# The paper's warm-up example: two maximum matchings of O with A; the paper (and GNU
# diff3) match 1, 2, 3, 6.
WARMUP = example('Khanna et al., Fig. 1', ['1', '4', '5', '2', '3', '6'], ['1', '2', '3', '4', '5', '6'], ['1', '2', '4', '5', '3', '6'],
                 pick=lambda ms: next(m for m in ms if [o for o, _ in m] == [1, 2, 3, 6]))
print('diff3.js data:', json.dumps([RECIPE, WARMUP], ensure_ascii=False))
for ex in (RECIPE, WARMUP):
    print(ex['name'], [c[0] for c in ex['chunks']])
    for line, kind in merged(ex['A'], ex['O'], ex['B'], parse(ex['A'], ex['O'], ex['B'], [tuple(p) for p in ex['MA']], [tuple(p) for p in ex['MB']])): print('   ', line)

# --- the idempotence counterexample, checked: unique matchings at both runs -----------

A, O, B = [1, 2, 4, 6, 8], [1, 2, 3, 4, 5, 5, 5, 6, 7, 8], [1, 4, 5, 5, 5, 6, 2, 3, 4, 8]
for run in (1, 2):
    mas, mbs = all_max_matchings(O, A), all_max_matchings(O, B)
    ch = parse(A, O, B, mas[0], mbs[0])
    out = [[], [], []]
    for kind, sa, so, sb in ch:
        a, o, b = A[sa[0]:sa[1]], O[so[0]:so[1]], B[sb[0]:sb[1]]
        if kind == 'A': o = b = a
        if kind == 'B': a = o = b
        out[0] += a; out[1] += o; out[2] += b
    print(f'idempotence run {run}: matchings {len(mas)} x {len(mbs)}, chunks {[c[0] for c in ch]}, output A\' = {out[0]}, O\' = {out[1]}, B\' = {out[2]}')
    A, O, B = out

if len(sys.argv) < 2: sys.exit()
out = sys.argv[1]
KIND = {'stable': (MUTED, 'stable'), 'A': (GOAL, 'changed in A'), 'B': (BLUE, 'changed in B'), 'conflict': (LINE, 'conflict'), 'false': (LINE, 'false conflict'), 'mark': (LINE, '')}

# --- diff3.svg ------------------------------------------------------------------

def diff3_svg(ex, fname):
    A, O, B = ex['A'], ex['O'], ex['B']
    W = 400
    KX, CX = 10, (100, 198, 296)  # kind labels, left edges of the A, O and B columns
    CW, LH, PAD = 96, 18, 6
    Y0 = 58
    rows, y = [], Y0
    for k, a, o, b in ex['chunks']:
        h = max(a[1] - a[0], o[1] - o[0], b[1] - b[0], 1) * LH + 2 * PAD
        rows.append((k, a, o, b, y, h)); y += h + 4
    out_lines = merged(A, O, B, parse(A, O, B, [tuple(p) for p in ex['MA']], [tuple(p) for p in ex['MB']]))
    OY = y + 34
    H = OY + len(out_lines) * 17 + 14
    fig = Figure(W, H, f'diff3 on the recipe: chunks {", ".join(KIND[r[0]][1] for r in rows)}; the merged file takes flour 250 from A and sugar 50 from B, and marks a conflict at bake')
    o_ = fig.o
    fig.title('diff3: matchings, chunks, merge')
    for c, name in zip(CX, ('A', 'O (base)', 'B')): fig.text(c, Y0 - 10, name, fill=INK, weight=600, halo=False, size=13)
    pos = {'A': {}, 'O': {}, 'B': {}}
    for k, a, o, b, y, h in rows:
        col, label = KIND[k]
        o_.append(f'<rect x="{KX - 4}" y="{y}" width="{W - KX - 4}" height="{h}" rx="4" fill="{col}" fill-opacity="{0.05 if k == "stable" else 0.12}" stroke="{col}" stroke-opacity="0.5" stroke-width="1"/>')
        fig.text(KX + 2, y + PAD + 13, label, fill=col if k != 'stable' else MUTED, weight=600 if k != 'stable' else None, halo=False, size=13)
        for side, span, cx in (('A', a, CX[0]), ('O', o, CX[1]), ('B', b, CX[2])):
            lst = {'A': A, 'O': O, 'B': B}[side]
            for j, idx in enumerate(range(*span)):
                ty = y + PAD + j * LH
                pos[side][idx + 1] = (cx, ty + LH / 2)
                o_.append(f'<rect x="{cx}" y="{ty + 1}" width="{CW - 8}" height="{LH - 2}" rx="2" fill="{PAPER}" stroke="{RULE}" stroke-width="1"/>')
                fig.text(cx + 5, ty + 13, lst[idx], fill=INK, halo=False, size=13.5)
    for (oi, ai) in ex['MA']:
        (x1, y1), (x2, y2) = pos['A'][ai], pos['O'][oi]
        o_.append(f'<line x1="{x1 + CW - 8}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{MUTED}" stroke-width="1.4"/>')
    for (oi, bi) in ex['MB']:
        (x1, y1), (x2, y2) = pos['O'][oi], pos['B'][bi]
        o_.append(f'<line x1="{x1 + CW - 8}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{MUTED}" stroke-width="1.4"/>')
    fig.text(KX, OY - 12, 'merged file', fill=INK, weight=600, halo=False)
    for j, (line, kind) in enumerate(out_lines):
        col = KIND[kind][0]
        ty = OY + j * 17
        if kind != 'stable': o_.append(f'<rect x="{KX}" y="{ty}" width="3" height="15" fill="{col}"/>')
        fig.text(KX + 12, ty + 12, html.escape(line), fill=col if kind == 'mark' else INK, halo=False, size=13.5)
    fig.save(fname)

diff3_svg(RECIPE, out + '/diff3.svg')

# --- the locality counterexample ------------------------------------------------------

def locality(fname, MA, title, desc, note):
    n = 3
    O = [1, 2] * (n + 1); A = [1, 2] * (n + 2); B = [1, 2] * n + [3]
    # O with B also has several maximum matchings; git and diff3 match B's 1 2 1 2 1 2
    # to the front of O, which is the one drawn.
    MB = next(m for m in all_max_matchings(O, B) if [o for o, _ in m] == list(range(1, 2 * n + 1)))
    ch = parse(A, O, B, MA, MB)
    W, H = 340, 236
    X0, CELL = 44, 26
    YA, YO, YB = 66, 122, 178
    fig = Figure(W, H, desc)
    o_ = fig.o
    # chunk bands, in O's coordinates for stable chunks and as brackets on each row otherwise
    for kind, sa, so, sb in ch:
        col, label = KIND[kind]
        for y, span in ((YA, sa), (YO, so), (YB, sb)):
            if span[1] > span[0]:
                o_.append(f'<rect x="{X0 + CELL * span[0] - 2}" y="{y - 3}" width="{CELL * (span[1] - span[0]) + 4}" height="{CELL}" rx="3" fill="{col}" fill-opacity="{0.06 if kind == "stable" else 0.16}" stroke="{col}" stroke-opacity="0.6" stroke-width="1"/>')
    for (oi, ai) in MA:
        o_.append(f'<line x1="{X0 + CELL * (ai - 1) + CELL / 2 - 1}" y1="{YA + 18}" x2="{X0 + CELL * (oi - 1) + CELL / 2 - 1}" y2="{YO}" stroke="{MUTED}" stroke-width="1.3"/>')
    for (oi, bi) in MB:
        o_.append(f'<line x1="{X0 + CELL * (oi - 1) + CELL / 2 - 1}" y1="{YO + 18}" x2="{X0 + CELL * (bi - 1) + CELL / 2 - 1}" y2="{YB}" stroke="{MUTED}" stroke-width="1.3"/>')
    for y, lst, name in ((YA, A, 'A'), (YO, O, 'O'), (YB, B, 'B')):
        fig.text(14, y + 14, name, fill=INK, weight=600, halo=False)
        for i, v in enumerate(lst):
            o_.append(f'<rect x="{X0 + CELL * i}" y="{y}" width="{CELL - 2}" height="18" rx="2" fill="{PAPER}" stroke="{RULE}" stroke-width="1"/>')
            fig.text(X0 + CELL * i + CELL / 2 - 1, y + 13, str(v), anchor='middle', fill=INK, halo=False, size=12)
    fig.title(title)
    fig.text(12, 40, ' · '.join(KIND[c[0]][1] for c in ch), halo=False, size=12)
    fig.text(12, 222, note, halo=False, size=12)
    fig.save(fname)
    return ch

mas = all_max_matchings([1, 2] * 4, [1, 2] * 5)
first = next(m for m in mas if [a for _, a in m] == list(range(1, 9)))  # O against the first 8 of A
last = next(m for m in mas if [a for _, a in m] == list(range(3, 11)))  # O against the last 8 of A
print('maximum matchings in the locality example: O with A', len(mas), ', O with B', len(all_max_matchings([1, 2] * 4, [1, 2] * 3 + [3])))
locality(out + '/locality-conflict.svg', first, 'A matched from the front: a conflict',
         'Khanna, Kunal and Pierce’s locality counterexample with n = 3: A is 1 2 repeated five times, O four times, B three times followed by 3. Matching O with the first eight elements of A, as git and diff3 do, leaves one stable chunk and then a conflict that holds both edits.',
         'the matching git merge-file and diff3 choose')
locality(out + '/locality-clean.svg', last, 'A matched from the back: no conflict',
         'The same lists with another maximum matching, O against the last eight elements of A: a chunk changed in A at the front, a stable chunk, and a chunk changed in B at the end, so the merge succeeds.',
         'another maximum matching, just as long')
