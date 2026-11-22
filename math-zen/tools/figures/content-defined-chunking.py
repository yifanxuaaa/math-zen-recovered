# Figures for the content-defined chunking note.
#
#   python3 tools/figures/content-defined-chunking.py ../find-peace-in-math/notes/content-defined-chunking/assets
#
# lengths.svg, lengths-bounded.svg: the chunk lengths of the real corpus of
#   content-defined-chunking-stats.py, against the geometric law and against the
#   law with a 2 KiB minimum and a 16 KiB maximum.
# resync.svg: the plain version of resync.js, a sentence cut two ways after
#   "calm " has been inserted. The toy hash below is the same as in resync.js.
import importlib.util, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, Plot, INK, MUTED, RULE, GOAL, LINE, PAPER

spec = importlib.util.spec_from_file_location('stats', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'content-defined-chunking-stats.py'))
stats = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stats)

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
BIN = 1024


def histogram(fname, title, ls, lo, hi, note):
    W, H = 340, 250
    fig = Figure(W, H, title)
    n = len(ls)
    top = 24 * BIN
    counts = [0] * (top // BIN)
    forced = 0
    for l in ls:
        if hi is not None and l == hi:
            forced += 1
        elif l < top:
            counts[l // BIN] += 1
    p = 2.0 ** -stats.K
    # The expected count in each bin under the law: n * P(bin start <= L < bin end).
    def mass(a, b):
        a, b = max(a, lo), b if hi is None else min(b, hi)
        if b <= a:
            return 0.0
        return (1 - p) ** (a - lo) - (1 - p) ** (b - lo)
    ymax = 2000
    pl = Plot(fig, (44, 36, 326, 210), (0, top), (0, ymax))
    for i, c in enumerate(counts):
        x0, x1 = pl.X(i * BIN) + 0.6, pl.X((i + 1) * BIN) - 0.6
        fig.o.append(f'<rect x="{x0:.1f}" y="{pl.Y(c):.1f}" width="{x1 - x0:.1f}" height="{pl.Y(0) - pl.Y(c):.1f}" fill="{GOAL}" fill-opacity="0.22" stroke="{GOAL}" stroke-width="0.8"/>')
    if forced:
        x = pl.X(hi)
        fig.o.append(f'<rect x="{x - 2:.1f}" y="{pl.Y(forced):.1f}" width="4" height="{pl.Y(0) - pl.Y(forced):.1f}" fill="{INK}"/>')
        pl.label(hi, forced, f'forced cuts: {forced}', dx=6, dy=-4)
    pts = [(i * BIN + BIN / 2, n * mass(i * BIN, (i + 1) * BIN)) for i in range(top // BIN)]
    pl.curve([pt for pt in pts if pt[1] > 0], LINE, width=2)
    pl.axis(0, xticks=[0, 4 * BIN, 8 * BIN, 12 * BIN, 16 * BIN, 20 * BIN, 24 * BIN], yticks=[0, 500, 1000, 1500, 2000], yaxis=0)
    fig.title(title)
    fig.text(326, 238, 'chunk length (KiB)', anchor='end', halo=False)
    fig.text(326, 50, note, anchor='end', fill=MUTED)
    fig.o.append(f'<line x1="200" y1="64" x2="218" y2="64" stroke="{LINE}" stroke-width="2"/>')
    fig.text(224, 68, 'law', halo=False)
    fig.o.append(f'<rect x="200" y="74" width="18" height="10" fill="{GOAL}" fill-opacity="0.22" stroke="{GOAL}" stroke-width="0.8"/>')
    fig.text(224, 84, 'measured', halo=False)
    fig.save(os.path.join(OUT, fname))


def kib_ticks(fname):
    """plot.py writes the x ticks in bytes; the note reads KiB."""
    path = os.path.join(OUT, fname)
    text = open(path).read()
    for t in range(0, 25, 4):
        text = text.replace(f'text-anchor="middle" fill="{MUTED}">{t * BIN}</text>', f'text-anchor="middle" fill="{MUTED}">{t}</text>')
    open(path, 'w').write(text)


# The toy of resync.js: a 3-byte window, a 32-bit Gear-style hash, a cut when
# its top 3 bits are zero (probability 1/8), and fixed-size chunks of 8.
M32 = 0xffffffff
TEXT = 'cut where the content says so, and the pieces stay put'
SEED = 3
W3, FIX, AT, INSERT = 3, 8, 14, 'calm '


def mix(x):
    x &= M32
    x ^= x >> 16
    x = (x * 0x7feb352d) & M32
    x ^= x >> 15
    x = (x * 0x846ca68b) & M32
    x ^= x >> 16
    return x


def toy_cuts(s):
    ends = []
    for i in range(W3 - 1, len(s)):
        h = 0
        for ch in s[i - W3 + 1:i + 1]:
            h = ((h << 1) + mix(ord(ch) * 0x9e3779b1 + SEED)) & M32
        if h >> 29 == 0:
            ends.append(i + 1)
    if not ends or ends[-1] != len(s):
        ends.append(len(s))
    return ends


def toy_fixed(s):
    return list(range(FIX, len(s), FIX)) + [len(s)]


def strip(o, y0, s, ends, old, zone):
    COLS, CW, CH, X0 = 20, 15.5, 20, 15
    pieces, c = [], 0
    for e in ends:
        pieces.append((c, e, s[c:e] in old))
        c = e
    for a, b, kept in pieces:
        for i in range(a, b):
            row, col = divmod(i, COLS)
            x, y = X0 + col * CW, y0 + row * 28
            o.append(f'<rect x="{x:.1f}" y="{y}" width="{CW:.1f}" height="{CH}" fill="{GOAL if kept else LINE}" fill-opacity="{0.16 if kept else 0.24}" stroke="{RULE}" stroke-width="0.8"/>')
            ch = s[i]
            bold = ' font-weight="700"' if zone[0] <= i < zone[0] + len(INSERT) else ''
            o.append(f'<text x="{x + CW / 2:.1f}" y="{y + 14}" text-anchor="middle" fill="{MUTED if ch == " " else INK}"{bold}>{"·" if ch == " " else ch}</text>')
    for a, b, _ in pieces[:-1]:
        row, col = divmod(b, COLS)
        if col == 0:
            row, col = row - 1, COLS
        x, y = X0 + col * CW, y0 + row * 28
        o.append(f'<line x1="{x:.1f}" y1="{y - 3}" x2="{x:.1f}" y2="{y + CH + 3}" stroke="{INK}" stroke-width="2.2" stroke-linecap="round"/>')
    for i in range(*zone):
        row, col = divmod(i, COLS)
        x, y = X0 + col * CW, y0 + row * 28 + CH + 3
        o.append(f'<line x1="{x + 1:.1f}" y1="{y}" x2="{x + CW - 1:.1f}" y2="{y}" stroke="{LINE}" stroke-width="1.6" stroke-dasharray="3 2"/>')
    return sum(k for _, _, k in pieces), len(pieces)


def resync(fname):
    W, H = 340, 262
    new = TEXT[:AT] + INSERT + TEXT[AT:]
    zone = (AT, AT + len(INSERT) + W3 - 1)
    fig = Figure(W, H, 'A sentence cut two ways after an insertion')
    o = fig.o
    old_f = {TEXT[a:b] for a, b in zip([0] + toy_fixed(TEXT), toy_fixed(TEXT))}
    old_c = {TEXT[a:b] for a, b in zip([0] + toy_cuts(TEXT), toy_cuts(TEXT))}
    kf, nf = strip(o, 32, new, toy_fixed(new), old_f, zone)
    kc, nc = strip(o, 150, new, toy_cuts(new), old_c, zone)
    fig.title('Fixed-size, every 8 bytes')
    fig.text(326, 20, f'{kf} of {nf} reused', anchor='end', halo=False)
    fig.title('Content-defined, 3-byte window', y=138)
    fig.text(326, 138, f'{kc} of {nc} reused', anchor='end', halo=False)
    fig.text(12, 252, '“calm ” inserted; green: chunk reused, rust: new chunk', halo=False)
    fig.save(os.path.join(OUT, fname))


if __name__ == '__main__':
    paths, data = stats.corpus()
    cand = stats.candidates(data)
    plain = stats.lengths(stats.cuts(len(data), cand)).tolist()
    bounded = stats.lengths(stats.cuts(len(data), cand, stats.MIN, stats.MAX)).tolist()
    histogram('lengths.svg', 'Plain rule: geometric', plain, 1, None, f'{len(plain):,} chunks, mean 2¹² = 4 KiB')
    histogram('lengths-bounded.svg', 'Minimum 2 KiB, maximum 16 KiB', bounded, stats.MIN, stats.MAX, f'{len(bounded):,} chunks')
    kib_ticks('lengths.svg')
    kib_ticks('lengths-bounded.svg')
    resync('resync.svg')
