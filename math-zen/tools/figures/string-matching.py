# Figures and tables for the String Matching note.
#
#   python3 tools/figures/string-matching.py ../find-peace-in-math/notes/string-matching/assets
#
# failure.svg   the failure function of P = ababcabab and the chain of borders of P[1..9]
# kmp.svg       one KMP jump: at shift 0 the fifth comparison fails, and the pattern moves
#               to shift 2 with its first pi(4) = 2 characters already known to match.
#               assets/kmp.js is its movable version and holds the same text and pattern.
# rolling.svg   the rolling hash: the window moves one character, one subtraction, one
#               multiplication and one addition modulo p
#
# It also prints the two tables of the note: comparisons made by the three matchers,
# and Rabin-Karp's false matches against the bound (n-m+1)(m-1)/p.
import random, sys
from plot import *

out = sys.argv[1] if len(sys.argv) > 1 else None
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

P = 'ababcabab'
T = 'abababcababababcabab'

# --- the three matchers, counting character comparisons --------------------------

def failure(p):
    """pi[q] for q = 0..m: the length of the longest proper border of p[:q]"""
    m = len(p)
    pi = [0] * (m + 1)
    q, comps = 0, 0
    for i in range(1, m):  # text p[1:], as in the note
        while True:
            comps += 1
            if p[q] == p[i]:
                q += 1
                break
            if q == 0:
                break
            q = pi[q]
        pi[i + 1] = q
    return pi, comps

def kmp(t, p):
    pi, _ = failure(p)
    m, q, comps, found = len(p), 0, 0, []
    for i, c in enumerate(t):
        while True:
            comps += 1
            if p[q] == c:
                q += 1
                break
            if q == 0:
                break
            q = pi[q]
        if q == m:
            found.append(i - m + 1)
            q = pi[m]
    return found, comps

def naive(t, p):
    n, m, comps, found = len(t), len(p), 0, []
    for s in range(n - m + 1):
        j = 0
        while j < m:
            comps += 1
            if t[s + j] != p[j]:
                break
            j += 1
        if j == m:
            found.append(s)
    return found, comps

def rabin_karp(t, p, prime, r):
    n, m = len(t), len(p)
    code = lambda c: ord(c)
    hp = ht = 0
    for j in range(m):
        hp = (hp * r + code(p[j])) % prime
        ht = (ht * r + code(t[j])) % prime
    top = pow(r, m - 1, prime)
    found, comps, false = [], 0, 0
    for s in range(n - m + 1):
        if ht == hp:
            j = 0
            while j < m:
                comps += 1
                if t[s + j] != p[j]:
                    break
                j += 1
            if j == m:
                found.append(s)
            else:
                false += 1
        if s + m < n:
            ht = ((ht - code(t[s]) * top) * r + code(t[s + m])) % prime
    return found, comps, false

pi, _ = failure(P)
print('pi of', P, '=', pi[1:])
print('kmp on the picture text:', kmp(T, P), 'naive:', naive(T, P))

# --- tables -----------------------------------------------------------------------

def tables():
    rng = random.Random(1977)
    n, m = 20000, 100
    prime = 2**31 - 1
    cases = []
    cases.append(('aⁿ, pattern aᵐ⁻¹b', 'a' * n, 'a' * (m - 1) + 'b'))
    cases.append(('aⁿ, pattern aᵐ', 'a' * n, 'a' * m))
    rt = ''.join(rng.choice('ab') for _ in range(n))
    cases.append(('random over {a, b}', rt, ''.join(rng.choice('ab') for _ in range(m))))
    cases.append(('random over {a, b}, pattern from the text', rt, rt[7000:7000 + m]))
    print('\n| Text and pattern | occurrences | naive | KMP | Rabin–Karp verify | Rabin–Karp false matches |')
    for name, t, p in cases:
        f1, c1 = naive(t, p)
        f2, c2 = kmp(t, p)
        f3, c3, fa = rabin_karp(t, p, prime, rng.randrange(1, prime))
        assert f1 == f2 == f3
        print(f'| {name} | {len(f1):,} | {c1:,} | {c2:,} | {c3:,} | {fa} |')
    # false matches against the bound, short pattern so that the bound says something
    n2, m2 = 20000, 8
    t = ''.join(rng.choice('ab') for _ in range(n2))
    p = 'abbabaab'
    print(f'\nfalse matches, n = {n2}, m = {m2}, 50 random bases each')
    print('| p | bound (n-m+1)(m-1)/p | mean false matches | most in one run |')
    for prime in (101, 1009, 10007, 100003, 2**31 - 1):
        runs = [rabin_karp(t, p, prime, rng.randrange(0, prime))[2] for _ in range(50)]
        bound = (n2 - m2 + 1) * (m2 - 1) / prime
        print(f'| {prime:,} | {bound:,.3g} | {sum(runs) / len(runs):.2f} | {max(runs)} |')

if out is None:
    tables()
    sys.exit()

X0, CELL, CH = 16, 22, 26

def cells(o, x0, y, text, fills=None, size=14):
    for i, ch in enumerate(text):
        fill, op = (fills[i] if fills else (PAPER, 1))
        o.append(f'<rect x="{x0 + CELL * i}" y="{y}" width="{CELL}" height="{CH}" fill="{fill}" fill-opacity="{op}" stroke="{RULE}" stroke-width="1"/>')
        o.append(f'<text x="{x0 + CELL * i + CELL / 2}" y="{y + 18}" text-anchor="middle" font-family="{MONO}" font-size="{size}" fill="{INK}">{ch}</text>')

def brace(o, x0, x1, y, col, up=False):
    d = -6 if up else 6
    o.append(f'<path d="M{x0 + 2} {y}L{x0 + 2} {y + d}L{x1 - 2} {y + d}L{x1 - 2} {y}" fill="none" stroke="{col}" stroke-width="1.6"/>')

# --- failure.svg ------------------------------------------------------------------

W, H = 500, 316
fig = Figure(W, H, 'The failure function of the pattern ababcabab, and the chain of borders of the whole pattern: abab, then ab, then the empty string')
o = fig.o
fig.title('The failure function of P = ababcabab')
y = 44
fig.text(X0, y + 4, 'q', fill=INK, halo=False)
for q in range(1, len(P) + 1):
    fig.text(110 + CELL * (q - 1) + CELL / 2, y + 4, str(q), anchor='middle', halo=False)
cells(o, 110, y + 12, P)
fig.text(X0, y + 30, 'P[q]', fill=INK, halo=False)
fig.text(X0, y + 62, 'π(q)', fill=INK, halo=False)
for q in range(1, len(P) + 1):
    fig.text(110 + CELL * (q - 1) + CELL / 2, y + 62, str(pi[q]), anchor='middle', fill=GOAL, weight=600, halo=False)

# the border chain of P[1..9]
y = 152
fig.text(X0, y - 12, 'Borders of P[1..9]: follow π from 9', fill=INK, halo=False)
rows = []
q = len(P)
while True:
    rows.append(q)
    if q == 0:
        break
    q = pi[q]
for r, q in enumerate(rows[:-1]):
    yy = y + 44 * r
    b = pi[q]
    fills = [(GOAL, 0.18) if (i < b or i >= q - b) else (PAPER, 1) for i in range(q)]
    cells(o, 110, yy, P[:q], fills)
    fig.text(X0, yy + 18, f'P[1..{q}]', fill=INK, halo=False)
    if b:
        brace(o, 110, 110 + CELL * b, yy + CH + 1, GOAL)
        brace(o, 110 + CELL * (q - b), 110 + CELL * q, yy + CH + 1, GOAL)
    fig.text(110 + CELL * q + 12, yy + 18, f'π({q}) = {b}' + (f': border “{P[:b]}”' if b else ': empty border'), halo=False)
fig.text(X0, 304, 'Every border of P[1..9] is in the chain 9 → 4 → 2 → 0: abab, ab and the empty string.', halo=False)
fig.save(out + '/failure.svg')

# --- kmp.svg ----------------------------------------------------------------------

W, H = 500, 250
fig = Figure(W, H, 'One jump of the Knuth-Morris-Pratt matcher: at shift 0 the pattern matches abab and fails on the fifth character; it moves to shift 2, where its first two characters ab are already known to match, and comparing resumes at the same text character')
o = fig.o
fig.title('KMP: on a mismatch, slide by q − π(q) and keep the text position')
TX = 40
y = 48
fig.text(TX - 10, y + 18, 'T', fill=INK, anchor='end', halo=False)
cells(o, TX, y, T)
for i in range(0, len(T), 5):
    fig.text(TX + CELL * i + CELL / 2, y - 6, str(i + 1), anchor='middle', size=10, halo=False)
# shift 0: four matches, mismatch at the fifth
y1 = 98
f1 = [(GOAL, 0.2)] * 4 + [(LINE, 0.28)] + [(PAPER, 1)] * 4
fig.text(TX - 10, y1 + 18, 's=0', anchor='end', halo=False)
cells(o, TX, y1, P, f1)
o.append(f'<line x1="{TX + CELL * 4.5}" y1="{y + CH}" x2="{TX + CELL * 4.5}" y2="{y1}" stroke="{LINE}" stroke-width="1.6" stroke-dasharray="3 3"/>')
fig.text(TX + CELL * 9 + 10, y1 + 12, 'q = 4 characters matched;', halo=False)
fig.text(TX + CELL * 9 + 10, y1 + 27, 'T[5] = a ≠ c = P[5]', fill=LINE, halo=False)
# shift 2
y2 = 160
f2 = [(GOAL, 0.12)] * 2 + [(GOAL, 0.3)] + [(PAPER, 1)] * 6
fig.text(TX - 10, y2 + 18, 's=2', anchor='end', halo=False)
cells(o, TX + CELL * 2, y2, P, f2)
brace(o, TX + CELL * 2, TX + CELL * 4, y2 + CH + 1, GOAL)
fig.text(TX + CELL * 3, y2 + CH + 20, 'known', anchor='middle', fill=GOAL, halo=False)
o.append(f'<line x1="{TX + CELL * 4.5}" y1="{y1 + CH}" x2="{TX + CELL * 4.5}" y2="{y2}" stroke="{GOAL}" stroke-width="1.6" stroke-dasharray="3 3"/>')
fig.text(TX + CELL * 11 + 10, y2 + 12, 'q ← π(4) = 2;', halo=False)
fig.text(TX + CELL * 11 + 10, y2 + 27, 'compare T[5] with P[3]: equal', fill=GOAL, halo=False)
fig.text(X0, 236, 'The border “ab” of “abab”: shift 1 is skipped, and P[1..2] is not compared again.', halo=False)
fig.save(out + '/kmp.svg')

# --- rolling.svg ------------------------------------------------------------------

W, H = 500, 228
def sub(t): return f'<tspan baseline-shift="sub" font-size="10">{t}</tspan>'
def sup(t): return f'<tspan baseline-shift="super" font-size="10">{t}</tspan>'
fig = Figure(W, H, 'The rolling hash: the window of m characters moves one place to the right; its hash loses the term of the character that leaves, is multiplied by r, and gains the character that enters')
o = fig.o
fig.title('Rolling the hash one place: O(1) operations modulo p')
txt = 'tworedfishes'
y, s, m, LX = 84, 2, 5, 80
fills = [(PAPER, 1)] * len(txt)
for i in range(s, s + m):
    fills[i] = (GOAL, 0.14)
fills[s] = (LINE, 0.28)
fills[s + m] = (GOAL, 0.34)
cells(o, LX, y, txt, fills)
for i in range(len(txt)):
    fig.text(LX + CELL * i + CELL / 2, y - 6, str(i + 1), anchor='middle', size=10, halo=False)
brace(o, LX + CELL * s, LX + CELL * (s + m), y - 18, MUTED, up=True)
fig.text(LX + CELL * (s + m / 2), y - 34, 'window at shift s: h' + sub('s'), anchor='middle', fill=INK, halo=False)
brace(o, LX + CELL * (s + 1), LX + CELL * (s + m + 1), y + CH + 2, GOAL)
fig.text(LX + CELL * (s + 1 + m / 2), y + CH + 24, 'window at shift s+1: h' + sub('s+1'), anchor='middle', fill=GOAL, halo=False)
fig.text(LX + CELL * s + CELL / 2, y + CH + 46, 'leaves: t' + sub('s+1'), anchor='middle', fill=LINE, halo=False)
fig.text(LX + CELL * (s + m) + CELL / 2 + 30, y + CH + 46, 'enters: t' + sub('s+m+1'), anchor='middle', fill=GOAL, halo=False)
fig.text(X0, 188, 'h' + sub('s+1') + ' = ( (h' + sub('s') + ' − t' + sub('s+1') + ' · r' + sup('m−1') + ') · r + t' + sub('s+m+1') + ' ) mod p', fill=INK, halo=False, size=14)
fig.text(X0, 216, 'The power r' + sup('m−1') + ' mod p is computed once; then each move is a few operations.', halo=False)
fig.save(out + '/rolling.svg')
