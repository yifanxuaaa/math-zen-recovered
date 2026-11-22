# Figures and numbers for the rolling hashes note.
#
#   python3 tools/figures/rolling-hashes.py ../find-peace-in-math/notes/rolling-hashes/assets
#
# rolling.svg      the plain version of rolling.js: a window of 6 bytes slides over a sentence,
#                  hashed by the polynomial hash with base B = 34 mod p = 257; drawn at the
#                  false match "de the", whose hash equals that of the pattern "window".
#                  Same text, base and prime as rolling.js.
# gear-window.svg  which earlier bytes each bit of a Gear hash depends on, for an 8-bit toy.
# Printed: the rows of the collision table (exact, by going through every base or every
# irreducible polynomial).
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#e6efe3'
BLUSH = '#f1d9d0'

TEXT = 'hash the window, slide the window, hash again'
PATTERN = 'window'
P = 257
B = 34
W = len(PATTERN)
COLS, CW, X0, TOP, PITCH = 16, 20, 10, 72, 34


def phash(s, base=B, p=P):
    h = 0
    for c in s: h = (h * base + ord(c)) % p
    return h


def rolling(fname):
    i = 20                                  # the false match
    hp = phash(PATTERN)
    hits = [j for j in range(len(TEXT) - W + 1) if phash(TEXT[j:j + W]) == hp and j <= i]
    prev = phash(TEXT[i - 1:i - 1 + W])
    c = pow(B, W - 1, P)  # 34^5 mod 257 = 137
    out, inn = TEXT[i - 1], TEXT[i + W - 1]
    t1 = (prev - ord(out) * c) % P
    h = (t1 * B + ord(inn)) % P
    Wd, Hd = 340, 256
    fig = Figure(Wd, Hd, 'A rolling hash sliding over a sentence')
    o = fig.o
    fig.title(f'Window of {W} bytes, mod {P}, base {B}, c = {c}')
    fig.text(12, 40, f'drop “{out}”: ({prev} − {ord(out)}·{c}) mod {P} = {t1}', fill=INK, halo=False, size=11)
    fig.text(12, 56, f'add “{inn}”: ({t1}·{B} + {ord(inn)}) mod {P} = {h}', fill=INK, halo=False, size=11)
    for k, ch in enumerate(TEXT):
        r, col = divmod(k, COLS)
        x, y = X0 + col * CW, TOP + r * PITCH
        inwin = i <= k < i + W
        o.append(f'<rect x="{x}" y="{y}" width="{CW}" height="20" fill="{INK if inwin else PAPER}" fill-opacity="{0.1 if inwin else 1}" stroke="{INK if inwin else RULE}" stroke-width="{1.4 if inwin else 0.8}"/>')
        o.append(f'<text x="{x + CW / 2}" y="{y + 14}" text-anchor="middle" fill="{INK}" font-family="{MONO}" font-size="12">{"·" if ch == " " else ch}</text>')
    for j in hits:
        col = GOAL if TEXT[j:j + W] == PATTERN else LINE
        for k in range(j, j + W):
            r, cc = divmod(k, COLS)
            x, y = X0 + cc * CW, TOP + r * PITCH + (23 if col == GOAL else 28)
            o.append(f'<line x1="{x + 2}" y1="{y}" x2="{x + CW - 2}" y2="{y}" stroke="{col}" stroke-width="2.4"/>')
    sy = 182
    for j, (name, value) in enumerate([('window at', str(i)), ('hash H', f'{h}'), ('real / false', '1 / 1')]):
        x = 10 + j * 108
        o.append(f'<rect x="{x}" y="{sy}" width="102" height="48" rx="6" fill="#f7f6ee"/>')
        fig.text(x + 8, sy + 16, name, halo=False, size=10.5)
        o.append(f'<text x="{x + 8}" y="{sy + 38}" fill="{INK}" font-family="Fraunces, Georgia, serif" font-size="17">{value}</text>')
    fig.text(12, 248, f'“de the” ≠ “window”, but both hash to {hp}: a false match', fill=LINE, halo=False, size=11)
    fig.save(os.path.join(OUT, fname))
    return h, hp


def gear_window(fname):
    bits, nbytes = 8, 10
    Wd, Hd = 340, 290
    fig = Figure(Wd, Hd, 'Which bytes each bit of a Gear hash depends on')
    o = fig.o
    fig.title('Gear hash, 8-bit toy: bit b sees the last b + 1 bytes')
    cs, x0, y0 = 24, 70, 56
    for b in range(bits):
        y = y0 + (bits - 1 - b) * cs
        fig.text(x0 - 8, y + 16, f'bit {b}', anchor='end', halo=False, size=11)
        for j in range(nbytes):
            x = x0 + (nbytes - 1 - j) * cs
            dep = j <= b
            o.append(f'<rect x="{x + 1}" y="{y + 1}" width="{cs - 2}" height="{cs - 2}" rx="3" fill="{GOAL if dep else PAPER}" fill-opacity="{0.75 if dep else 1}" stroke="{GOAL if dep else RULE}"/>')
    yb = y0 + bits * cs + 14
    for j in range(nbytes):
        x = x0 + (nbytes - 1 - j) * cs + cs / 2
        fig.text(x, yb, '0' if j == 0 else f'−{j}', anchor='middle', halo=False, size=10.5, fill=INK if j == 0 else MUTED)
    fig.text(x0 + nbytes * cs / 2, yb + 16, 'byte, counted back from the newest', anchor='middle', halo=False, size=11)
    xr = x0 + (nbytes - 1 - bits) * cs
    o.append(f'<line x1="{xr + cs - 0.5}" y1="{y0 - 20}" x2="{xr + cs - 0.5}" y2="{y0 + bits * cs + 2}" stroke="{LINE}" stroke-width="1.6" stroke-dasharray="4 3"/>')
    fig.text(xr + cs + 4, y0 - 8, 'window: the last 8 bytes', fill=LINE, size=11)
    fig.save(os.path.join(OUT, fname))


# ---------- the collision table ----------

def roots_mod_p(D, p):
    w = len(D)
    return sum(1 for z in range(p) if sum(d * pow(z, w - 1 - j, p) for j, d in enumerate(D)) % p == 0)


def gf2_mod(a, m):
    dm = m.bit_length() - 1
    while a and a.bit_length() - 1 >= dm:
        a ^= m << (a.bit_length() - 1 - dm)
    return a


def irreducibles(k):
    out = []
    for m in range(1 << k, 1 << (k + 1)):
        if not m & 1: continue
        if all(gf2_mod(m, d) for d in range(2, 1 << (k // 2 + 1)) if d.bit_length() - 1 >= 1):
            out.append(m)
    return out


def gf2_mul(a, b):
    r = 0
    while b:
        if b & 1: r ^= a
        a <<= 1; b >>= 1
    return r


def table(seed=1, pairs=2000):
    rng = random.Random(seed)
    rows = []
    # polynomial hash, p = 257, w = 17 bytes, base uniform in {0, ..., 256}
    p, w = 257, 17
    worst = [1] + [0] * (w - 2) + [p - 1]          # a = (1, 0, ..., 0), b = (0, ..., 0, 1): D = z^16 - 1
    rnd = sum(roots_mod_p([(rng.randrange(256) - rng.randrange(256)) % p for _ in range(w)], p) for _ in range(pairs)) / pairs / p
    rows.append(('poly', p, w, roots_mod_p(worst, p) / p, rnd, (w - 1) / p))
    # Rabin, k = 8, windows of 4 bytes = 32 bits
    k, n = 8, 32
    irr = irreducibles(k)
    a, b, c = irr[0], irr[1], irr[2]
    worstD = gf2_mul(gf2_mul(a, b), c)                # degree 24 < 32: divisible by three of them
    frac = lambda D: sum(1 for m in irr if gf2_mod(D, m) == 0) / len(irr)
    tot = 0
    for _ in range(pairs):
        D = 0
        while D == 0: D = rng.getrandbits(n) ^ rng.getrandbits(n)
        tot += frac(D)
    rows.append(('rabin', k, len(irr), frac(worstD), tot / pairs, ((n - 1) // k) / len(irr), (n - 1) / (2 ** k - 2 ** (k / 2 + 1))))
    return rows


if __name__ == '__main__':
    h, hp = rolling('rolling.svg')
    gear_window('gear-window.svg')
    print(f'rolling.svg: H at 20 = {h}, pattern hash = {hp}')
    for r in table(): print(r)
