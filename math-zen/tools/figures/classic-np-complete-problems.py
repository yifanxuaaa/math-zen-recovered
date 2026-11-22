# Figures for the Classic NP-Complete Problems note: the Hamiltonian cycle gadget for a small
# formula, with the cycle of one satisfying assignment, and the tree of reductions.
# Usage: python3 tools/figures/classic-np-complete-problems.py ../find-peace-in-math/notes/classic-np-complete-problems/assets
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

def markers(fig):
    m = ''
    for name, col in (('ag', GOAL), ('al', LINE), ('am', MUTED), ('ai', INK)):
        m += (f'<marker id="{name}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">'
              f'<path d="M1.5 1L8.5 5L1.5 9" fill="none" stroke="{col}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></marker>')
    fig.o.append(f'<defs>{m}</defs>')

def shorten(a, b, ra, rb):
    """the segment from a to b, cut back by ra at a and rb at b"""
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy)
    return (a[0] + dx * ra / L, a[1] + dy * ra / L), (b[0] - dx * rb / L, b[1] - dy * rb / L)

# ---------------------------------------------------------------- the gadget
# phi = (x1 or not x2 or x3) and (not x1 or x2 or not x3); the cycle of x1 = 1, x2 = 1, x3 = 0,
# with c1 visited from row 1 (literal x1) and c2 from row 3 (literal not x3).
CLAUSES = [[(1, True), (2, False), (3, True)], [(1, False), (2, True), (3, False)]]
VALUE = {1: True, 2: True, 3: False}
CHOSEN = {1: 1, 2: 3}            # clause j -> the row whose literal it is visited from
SUB = '₀₁₂₃₄₅₆'

def gadget(fname):
    W, H = 700, 440
    rows = {1: 118, 2: 238, 3: 358}
    X = lambda k: 178 + 58 * k                     # x of w_{i,k}, k = 0..6
    hubx = X(3)
    hub = {1: (hubx, 62), 2: (hubx, 182), 3: (hubx, 302), 4: (hubx, 414)}
    clause = {1: (62, 238), 2: (X(6) + 118, 238)}
    w = lambda i, k: (X(k), rows[i])
    fig = Figure(W, H, 'The directed graph built from a formula with three variables and two clauses, with the Hamiltonian cycle of one satisfying assignment')
    markers(fig); o = fig.o
    RV, RH, RC = 5.5, 8, 10                         # radii: row vertex, hub, clause vertex

    def arc(a, b, used, ra, rb, col=MUTED, bend=None, dash=None):
        if bend is None:
            s, e = shorten(a, b, ra, rb); d = f'M{s[0]:.1f} {s[1]:.1f}L{e[0]:.1f} {e[1]:.1f}'
        else:
            # a quadratic curve through the control point `bend`, cut back at both ends
            s, _ = shorten(a, bend, ra, 0); _, e = shorten(bend, b, 0, rb)
            d = f'M{s[0]:.1f} {s[1]:.1f}Q{bend[0]:.1f} {bend[1]:.1f} {e[0]:.1f} {e[1]:.1f}'
        if used:
            o.append(f'<path d="{d}" fill="none" stroke="{GOAL}" stroke-width="2.4" marker-end="url(#ag)"/>')
        else:
            mk = {MUTED: 'am', LINE: 'al'}[col]
            o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="1.1" stroke-opacity="0.75"'
                     + (f' stroke-dasharray="{dash}"' if dash else '') + f' marker-end="url(#{mk})"/>')

    # which row arcs the cycle uses: row i in its direction, minus the arc a detour replaces
    detour = {(CHOSEN[j], j) for j in CHOSEN}
    used = set()
    for i in rows:
        for k in range(6):
            pair = (k % 3 == 1)                     # w_{i,k} -> w_{i,k+1} is p -> q of pair (k+2)/3
            if pair and (i, (k + 2) // 3) in detour: continue
            used.add((i, k, k + 1) if VALUE[i] else (i, k + 1, k))
    # rows: a plain line is a pair of arcs, one each way
    for i in rows:
        for k in range(6):
            a, b = w(i, k), w(i, k + 1)
            if (i, k, k + 1) in used: arc(a, b, True, RV, RV)
            elif (i, k + 1, k) in used: arc(b, a, True, RV, RV)
            else:
                s, e = shorten(a, b, RV, RV)
                o.append(f'<line x1="{s[0]:.1f}" y1="{s[1]:.1f}" x2="{e[0]:.1f}" y2="{e[1]:.1f}" stroke="{MUTED}" stroke-width="1.1" stroke-opacity="0.75"/>')
    # hub arcs
    for i in rows:
        first, last = (w(i, 0), w(i, 6)) if VALUE[i] else (w(i, 6), w(i, 0))
        arc(hub[i], first, True, RH, RV); arc(hub[i], last, False, RH, RV)
        arc(last, hub[i + 1], True, RV, RH); arc(first, hub[i + 1], False, RV, RH)
    # clause arcs: x_i in C_j gives p -> c -> q, not x_i gives q -> c -> p
    for j, lits in enumerate(CLAUSES, 1):
        c = clause[j]
        for i, positive in lits:
            p, q = w(i, 3 * j - 2), w(i, 3 * j - 1)
            into, outof = (p, q) if positive else (q, p)
            on = CHOSEN[j] == i
            y = rows[i]
            # bend on the side of the row that faces the clause vertex, near the pair
            side = 1 if c[1] > y else (-1 if c[1] < y else 1)
            lean = -1 if c[0] < p[0] else 1
            def ctrl(v):
                return (v[0] + lean * (36 if c[1] != y else 56), y + side * (52 if c[1] != y else 40))
            arc(into, c, on, RV, RC, LINE, bend=ctrl(into), dash=None if on else '4 3')
            arc(c, outof, on, RC, RV, LINE, bend=ctrl(outof), dash=None if on else '4 3')
    # vertices
    for i in rows:
        for k in range(7):
            x, y = w(i, k)
            sep = (k % 3 == 0)
            o.append(f'<circle cx="{x}" cy="{y}" r="{4 if sep else RV}" fill="{RULE if sep else PAPER}" stroke="{INK}" stroke-width="1.3"/>')
        fig.text(X(0) - 14, rows[i] + 4, f'x{SUB[i]} = {int(VALUE[i])} ' + ('→' if VALUE[i] else '←'), anchor='end', fill=GOAL)
    for i, (x, y) in hub.items():
        o.append(f'<circle cx="{x}" cy="{y}" r="{RH}" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
        name = 'a₁ again' if i == 4 else f'a{SUB[i]}'
        fig.text(x - 14, y + 4, name, anchor='end', fill=INK)
    for j, (x, y) in clause.items():
        o.append(f'<circle cx="{x}" cy="{y}" r="{RC}" fill="{PAPER}" stroke="{LINE}" stroke-width="2"/>')
        fig.text(x, y + 4, f'c{SUB[j]}', anchor='middle', fill=INK, halo=False, size=11)
    fig.text(clause[1][0] - 44, clause[1][1] + 32, 'c₁: x₁, ¬x₂, x₃', fill=LINE)
    fig.text(clause[2][0] + 44, clause[2][1] + 32, 'c₂: ¬x₁, x₂, ¬x₃', anchor='end', fill=LINE)
    # pair labels over row 1
    for j in (1, 2):
        x = (X(3 * j - 2) + X(3 * j - 1)) / 2
        fig.text(x, rows[1] - 14, f'pair {j}', anchor='middle', size=11)
    fig.title('The cycle for x₁ = 1, x₂ = 1, x₃ = 0')
    fig.save(fname)

# ---------------------------------------------------------------- the tree
def tree(fname):
    W, H = 720, 470
    fig = Figure(W, H, 'The tree of reductions: every problem in NP reduces to SAT, SAT to 3-SAT, and 3-SAT to the six problems of this chapter')
    markers(fig); o = fig.o
    box = {}
    def rect(x, y, wdt, hgt, kind):
        if kind == 'earlier':
            o.append(f'<rect x="{x - wdt/2:.1f}" y="{y - hgt/2:.1f}" width="{wdt:.1f}" height="{hgt}" rx="7" fill="{PAPER}" stroke="{MUTED}" stroke-width="1.3" stroke-dasharray="5 4"/>')
        elif kind == 'step':
            o.append(f'<rect x="{x - wdt/2:.1f}" y="{y - hgt/2:.1f}" width="{wdt:.1f}" height="{hgt}" rx="7" fill="{PAPER}" stroke="{INK}" stroke-width="1.3"/>')
        else:
            o.append(f'<rect x="{x - wdt/2:.1f}" y="{y - hgt/2:.1f}" width="{wdt:.1f}" height="{hgt}" rx="7" fill="{GOAL}" fill-opacity="0.12" stroke="{GOAL}" stroke-width="1.6"/>')
    def node(key, x, y, label, kind):
        wdt = 22 + (8.6 if kind == 'new' else 7.7) * len(label); hgt = 30
        box[key] = (x, y, wdt / 2, hgt / 2)
        rect(x, y, wdt, hgt, kind)
        fig.text(x, y + 4.5, label, anchor='middle', fill=MUTED if kind == 'earlier' else INK,
                 weight=600 if kind == 'new' else None, halo=False, size=12.5)
    def edge(a, b, label, at, anchor='start', earlier=False):
        ax, ay, aw, ah = box[a]; bx, by, bw, bh = box[b]
        s = (ax, ay + ah); e = (bx, by - bh - 2)
        col = MUTED if earlier else INK
        o.append(f'<line x1="{s[0]:.1f}" y1="{s[1]:.1f}" x2="{e[0]:.1f}" y2="{e[1]:.1f}" stroke="{col}" stroke-width="1.4" marker-end="url(#{"am" if earlier else "ai"})"/>')
        for n, line in enumerate(label.split('\n')):
            fig.text(at[0], at[1] + 15 * n, line, anchor=anchor, size=11.5)
    cx = 390
    node('np', cx, 50, 'every problem in NP', 'earlier')
    node('sat', cx, 120, 'SAT', 'earlier')
    node('3sat', cx, 190, '3-SAT', 'earlier')
    node('is', 150, 290, 'INDEPENDENT-SET', 'new')
    node('dhc', cx, 290, 'DIRECTED-HAMILTONIAN-CYCLE', 'step')
    node('ss', 618, 290, 'SUBSET-SUM', 'new')
    node('cl', 66, 382, 'CLIQUE', 'new')
    node('vc', 232, 382, 'VERTEX-COVER', 'new')
    node('hc', cx, 382, 'HAMILTONIAN-CYCLE', 'new')
    node('tsp', cx, 446, 'TSP', 'new')
    edge('np', 'sat', 'Cook–Levin', (cx + 12, 89), earlier=True)
    edge('sat', '3sat', 'SAT ≤ₚ 3-SAT', (cx + 12, 159), earlier=True)
    edge('3sat', 'is', 'a triangle\nper clause', (232, 222), anchor='end')
    edge('3sat', 'dhc', 'rows and\ndetours', (cx - 10, 238), anchor='end')
    edge('3sat', 'ss', 'a digit per variable\nand per clause', (548, 222))
    edge('is', 'cl', 'complement\ngraph', (92, 318), anchor='end')
    edge('is', 'vc', 'complement\nset', (212, 318))
    edge('dhc', 'hc', 'split each vertex in three', (cx + 12, 340))
    edge('hc', 'tsp', 'weights 1 and 2', (cx + 12, 418))
    # chapter 4 bracket
    bx = 560
    o.append(f'<path d="M{bx - 6} 38H{bx}V202H{bx - 6}" fill="none" stroke="{MUTED}" stroke-width="1.1"/>')
    fig.text(bx + 8, 124, 'chapter 4', size=11.5)
    # legend
    lx, ly = 520, 392
    rect(lx + 13, ly, 26, 16, 'new'); fig.text(lx + 34, ly + 4, 'NP-complete here', size=11.5)
    rect(lx + 13, ly + 22, 26, 16, 'step'); fig.text(lx + 34, ly + 26, 'a step on the way', size=11.5)
    o.append(f'<line x1="{lx}" y1="{ly + 44}" x2="{lx + 24}" y2="{ly + 44}" stroke="{INK}" stroke-width="1.4" marker-end="url(#ai)"/>')
    fig.text(lx + 34, ly + 48, 'A → B means A ≤ₚ B', size=11.5)
    fig.title('Where hardness spreads')
    fig.save(fname)

# ---------------------------------------------------------------- 3-SAT to INDEPENDENT-SET
# The plain version of three-sat-to-independent-set.js: G_phi for the same formula (CLAUSES
# above), a triangle per clause and an edge between every two complementary literals. The
# assignment x1 = 1, x2 = 1, x3 = 0 picks x1 in C1 and not x3 in C2 (the chapter's example),
# and that set reads back as x1 = 1, x2 = 0, x3 = 0. Every number drawn is counted here.
PICK = {1: 0, 2: 2}              # clause j -> index of the literal picked

def independent_set(fname):
    W, H = 460, 300
    lit = lambda l: ('¬' if not l[1] else '') + 'x' + SUB[l[0]]
    verts = [(j, a, l) for j, c in enumerate(CLAUSES, 1) for a, l in enumerate(c)]
    pos = {(1, 0): (44, 76), (1, 1): (122, 146), (1, 2): (44, 216),
           (2, 0): (254, 76), (2, 1): (176, 146), (2, 2): (254, 216)}
    tri = {((j, a), (j, b)) for j in (1, 2) for a in range(3) for b in range(a + 1, 3)}
    pairs = [(u, v) for k, u in enumerate(verts) for v in verts[k + 1:]]
    conflict = {((u[0], u[1]), (v[0], v[1])) for u, v in pairs
                if u[2][0] == v[2][0] and u[2][1] != v[2][1]} - tri
    edges = tri | conflict
    S = [(j, PICK[j]) for j in (1, 2)]
    label = {(j, a): l for j, a, l in verts}
    true = lambda l, val: val[l[0]] == l[1]
    assert all(true(label[s], VALUE) for s in S)
    assert not any((u in S and v in S) for u, v in edges)
    back = {i: any(label[s] == (i, True) for s in S) for i in (1, 2, 3)}
    assert all(any(true(l, back) for l in c) for c in CLAUSES)
    m = len(CLAUSES)
    fig = Figure(W, H, 'The graph built from a formula with two clauses: a triangle of literal vertices per clause and an edge between every two complementary literals, with an independent set of two vertices')
    o = fig.o
    for u, v in sorted(edges):
        (x1, y1), (x2, y2) = pos[u], pos[v]
        o.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{MUTED}" stroke-width="1.3"/>')
    for j in (1, 2):
        cx = sum(pos[(j, a)][0] for a in range(3)) / 3
        fig.text(cx, 150, f'C{SUB[j]}', anchor='middle', halo=False)
    for key, (x, y) in pos.items():
        picked = key in S
        fill = f'fill="{GOAL}" fill-opacity="0.16" stroke="{GOAL}" stroke-width="1.8"' if picked else f'fill="{PAPER}" stroke="{INK}" stroke-width="1.2"'
        if picked: o.append(f'<circle cx="{x}" cy="{y}" r="17" fill="{PAPER}"/>')
        o.append(f'<circle cx="{x}" cy="{y}" r="17" {fill}/>')
        fig.text(x, y + 4.5, lit(label[key]), anchor='middle', fill=GOAL if picked else INK, weight=600 if picked else None, halo=False, size=13)
    val = lambda d: '(' + ', '.join(str(int(d[i])) for i in (1, 2, 3)) + ')'
    sset = '{' + ', '.join(lit(label[s]) for s in S) + '}'
    lines = [
        (70, 'Build', INK, 600),
        (88, f'{len(verts)} = 3m vertices', None, None),
        (106, f'{len(edges)} edges: {len(tri)} in triangles,', None, None),
        (124, f'{len(conflict)} between complements', None, None),
        (142, f'{len(pairs)} pairs of labels compared', None, None),
        (176, f'α = {val(VALUE)} picks', INK, 600),
        (194, f'S = {sset}, size m = {m}', GOAL, None),
        (212, 'no edge inside S', None, None),
        (246, 'S reads back as', INK, 600),
        (264, f'α = {val(back)}, which', None, None),
        (282, 'also satisfies φ', None, None),
    ]
    for y, t, col, weight in lines:
        fig.text(296, y, t, fill=col or MUTED, weight=weight, halo=False)
    fig.text(12, 282, 'Green: the vertices of S.', halo=False)
    fig.title('The graph for φ = (x₁ ∨ ¬x₂ ∨ x₃) ∧ (¬x₁ ∨ x₂ ∨ ¬x₃)')
    fig.save(fname)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    gadget(os.path.join(out, 'hamiltonian-gadget.svg'))
    tree(os.path.join(out, 'reduction-tree.svg'))
    independent_set(os.path.join(out, 'three-sat-to-independent-set.svg'))
