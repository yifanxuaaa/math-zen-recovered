# Numbers for the content-defined chunking note: chunk sizes against the
# geometric law, and how many chunks survive five kinds of edit, for fixed-size
# chunks and for content-defined chunks.
#
#   python3 tools/figures/content-defined-chunking-stats.py
#
# The corpus is real data: every Markdown and PDF file in the wiki's
# archive/ai-study-note/ folder, in sorted path order, joined into one stream
# (as a tar of the folder would be), except the single 34.5 MB PDF Beta-VAE.pdf,
# which is left out to keep the run short. The output is the Markdown of the
# note's tables (the edit table keeps the two insertions and the append; the
# delete and paragraph rewrite are still built by edits()). The figure script
# imports this file for the chunk lengths.
import bisect, hashlib, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'find-peace-in-math', 'archive', 'ai-study-note'))
LEFT_OUT = {'papers/generative/Beta-VAE.pdf'}

K = 12                      # mask bits: a cut with probability 2^-12, chunks of 4 KiB on average
MASK = ((1 << K) - 1) << (64 - K)   # the top 12 bits of the 64-bit Gear hash
WINDOW = 64                 # a 64-bit Gear hash forgets a byte after 64 more
MIN, MAX = 2048, 16384      # the bounded variant: no cut before 2 KiB, a forced cut at 16 KiB
FIXED = 4096                # fixed-size chunks of the same mean size
# The Gear table: 256 random-looking 64-bit numbers, one per byte value.
GEAR = np.array([int.from_bytes(hashlib.sha256(b'math-zen gear %d' % b).digest()[:8], 'big') for b in range(256)], dtype=np.uint64)


def corpus():
    paths = []
    for folder, _, files in os.walk(ROOT):
        for name in files:
            rel = os.path.relpath(os.path.join(folder, name), ROOT)
            if name.endswith(('.md', '.pdf')) and rel not in LEFT_OUT:
                paths.append(rel)
    paths.sort()
    return paths, b''.join(open(os.path.join(ROOT, p), 'rb').read() for p in paths)


def candidates(data):
    """Every position b (a cut between data[b-1] and data[b]) where the Gear hash
    of the 64 bytes before b has its top K bits zero. The hash is
    h_i = sum_j GEAR[x_{i-j}] << j mod 2^64, the same as (h << 1) + GEAR[x_i]."""
    x = np.frombuffer(data, dtype=np.uint8)
    out = []
    block = 1 << 22
    for start in range(0, len(x), block):
        lo = max(0, start - WINDOW + 1)
        g = GEAR[x[lo:start + block]]
        h = np.zeros(len(g), dtype=np.uint64)
        for j in range(WINDOW):
            h[j:] += g[:len(g) - j] << np.uint64(j)
        hit = np.nonzero((h & np.uint64(MASK)) == 0)[0] + lo
        out.append(hit[hit >= start] + 1)
    return np.concatenate(out).tolist()


def cuts(n, cand, lo=1, hi=None):
    """Chunk ends: from each cut c, the first candidate b with b - c >= lo, or a
    forced cut at c + hi. lo = 1 and hi = None is the plain rule."""
    ends, c = [], 0
    while c < n:
        i = bisect.bisect_left(cand, c + lo)
        b = cand[i] if i < len(cand) else n
        if hi is not None and b - c > hi:
            b = c + hi
        b = min(b, n)
        ends.append(b)
        c = b
    return ends


def fixed(n):
    return list(range(FIXED, n, FIXED)) + [n]


def pieces(data, ends):
    out, c = [], 0
    for e in ends:
        out.append(data[c:e])
        c = e
    return out


def lengths(ends):
    """Chunk lengths, without the last chunk, which the end of the stream cuts."""
    return np.diff([0] + ends)[:-1]


# The law of chunk lengths when each position is a candidate with probability p,
# independently: P(L = l) = (1-p)^(l-lo) p for lo <= l < hi, P(L = hi) = (1-p)^(hi-lo).
def law(lo=1, hi=None):
    p = 2.0 ** -K
    if hi is None:
        mean = 1 / p
        sd = math.sqrt(1 - p) / p
        q = lambda f: lo - 1 + math.ceil(math.log(1 - f) / math.log(1 - p))
        return dict(mean=mean, sd=sd, min=lo, max=math.inf, p10=q(.1), p50=q(.5), p90=q(.9), p99=q(.99), forced=0.0)
    ls = np.arange(lo, hi + 1, dtype=float)
    pr = (1 - p) ** (ls - lo) * p
    pr[-1] = (1 - p) ** (hi - lo)
    mean = float((ls * pr).sum())
    sd = math.sqrt(float(((ls - mean) ** 2 * pr).sum()))
    cdf = np.cumsum(pr)
    q = lambda f: int(ls[np.searchsorted(cdf, f - 1e-12)])
    return dict(mean=mean, sd=sd, min=lo, max=hi, p10=q(.1), p50=q(.5), p90=q(.9), p99=q(.99), forced=float(pr[-1]))


def measured(ls, hi=None):
    s = np.sort(ls)
    q = lambda f: int(s[math.ceil(f * len(s)) - 1])
    return dict(n=len(s), mean=float(s.mean()), sd=float(s.std()), min=int(s[0]), max=int(s[-1]),
                p10=q(.1), p50=q(.5), p90=q(.9), p99=q(.99), forced=float((s == hi).mean()) if hi else 0.0)


def edits(data, paths):
    n = len(data)
    mid = n // 2
    # The paragraph to rewrite: the longest paragraph of generative-paper.md.
    start = 0
    for p in paths:
        size = os.path.getsize(os.path.join(ROOT, p))
        if p == 'papers/generative/generative-paper.md':
            text = data[start:start + size]
            paras, at = [], 0
            for block in text.split(b'\n\n'):
                paras.append((len(block), at))
                at += len(block) + 2
            length, offset = max(paras)
            para = text[offset:offset + length]
            rewritten = b' '.join(reversed(para.split(b' ')))
            pa = start + offset
            break
        start += size
    line = b'An inserted sentence of exactly sixty-four bytes, for the test.\n'
    assert len(line) == 64 and len(rewritten) == len(para)
    return [
        ('Insert 1 byte at the start', b'\n' + data),
        ('Insert 64 bytes in the middle', data[:mid] + line + data[mid:]),
        ('Delete 64 bytes in the middle', data[:mid] + data[mid + 64:]),
        ('Append 1 KiB at the end', data + line * 16),
        (f'Rewrite a paragraph ({len(para):,} bytes)', data[:pa] + rewritten + data[pa + len(para):]),
    ], pa


def reuse(old, new):
    have = {hashlib.sha256(c).digest() for c in old}
    ids = [hashlib.sha256(c).digest() for c in new]
    kept = sum(i in have for i in ids)
    fresh = {}
    for i, c in zip(ids, new):
        if i not in have:
            fresh[i] = len(c)
    return kept, len(new), sum(fresh.values())


def fmt(v):
    if v == math.inf:
        return '∞'
    if isinstance(v, float) and v != int(v):
        return f'{v:,.1f}'
    return f'{int(v):,}'


def main():
    paths, data = corpus()
    n = len(data)
    cand = candidates(data)
    plain = cuts(n, cand)
    bounded = cuts(n, cand, MIN, MAX)
    print(f'Corpus: {len(paths)} files ({sum(p.endswith(".md") for p in paths)} Markdown, {sum(p.endswith(".pdf") for p in paths)} PDF), {n:,} bytes.')
    print(f'Gear hash, 64-byte window, top {K} bits of the mask; {len(cand):,} candidate positions = 1 in {n / len(cand):,.1f} (theory 1 in {2 ** K:,}).')
    print()
    a = measured(lengths(plain))
    c, d = measured(lengths(bounded), MAX), law(MIN, MAX)
    tail = a['n'] * (1 - 2.0 ** -K) ** (a['max'] - 1)
    print(f'Plain rule: {a["n"]:,} chunks, mean {fmt(a["mean"])}, longest {a["max"]:,} bytes; '
          f'the geometric law expects {tail:.4f} chunks at least that long among {a["n"]:,}.')
    print()
    print('| 2–16 KiB chunks | Measured | Law |')
    print('| --- | ---: | ---: |')
    print(f'| Mean | {fmt(c["mean"])} | {fmt(d["mean"])} |')
    print(f'| Median | {fmt(c["p50"])} | {fmt(d["p50"])} |')
    print(f'| Cut forced at 16 KiB | {100 * c["forced"]:.1f} % | {100 * d["forced"]:.1f} % |')
    print()
    versions, pa = edits(data, paths)
    old_f = pieces(data, fixed(n))
    old_c = pieces(data, bounded)
    print(f'Before the edit: {len(old_f):,} fixed-size chunks, {len(old_c):,} content-defined chunks; the middle is byte {n // 2:,}.')
    print()
    print('| Edit | Fixed: reused | Fixed: new | CDC: reused | CDC: new |')
    print('| --- | ---: | ---: | ---: | ---: |')
    for name, new in versions:
        if not name.startswith(('Insert', 'Append')):
            continue
        kf, tf, bf = reuse(old_f, pieces(new, fixed(len(new))))
        kc, tc, bc = reuse(old_c, pieces(new, cuts(len(new), candidates(new), MIN, MAX)))
        print(f'| {name} | {100 * kf / tf:.2f} % | {bf / 1024:,.1f} KiB | {100 * kc / tc:.2f} % | {bc / 1024:,.1f} KiB |')
        print(f'<!-- {name}: fixed {kf}/{tf}, content-defined {kc}/{tc} -->', file=sys.stderr)

if __name__ == '__main__':
    main()
