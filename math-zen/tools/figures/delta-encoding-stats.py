# The numbers in the tables of the Delta Encoding note.
#
#   python3 tools/figures/delta-encoding-stats.py
#
# prints three Markdown tables. Everything is deterministic: the files are read
# from fixed commits of this repository with `git show`, and the generated edits
# use a seeded random generator. The note quotes the output exactly.
#
# The delta encoder is the small COPY/INSERT encoder below, not xdelta3 (it was
# not installed when the note was written). Sizes are those of the uncompressed
# instruction stream: a COPY costs 1 + leb(offset) + leb(length) bytes, an
# INSERT costs 1 + leb(length) + length bytes, where leb(x) is the length of x
# as an unsigned LEB128 number. No secondary compression is applied.
import hashlib, random, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]  # the math-zen-recovered checkout
A, B5, C8, R7, D3 = ('a282b44ea3179f86db5db1b93e93b0a94a29d4cd', '5594b5c97596ae75330fafeb2c569f019efbdd83',
                     'c8d8100163db4e5284c63d2ffd1dbe9b2a92eaf3', '75d714dee40d78de37541d5a3f0e72b5b60ad11a',
                     '039e58a38f9671c49985021e7612e9cb81f33052')

def show(commit, path):
    return subprocess.run(['git', '-C', str(ROOT), 'show', f'{commit}:{path}'], check=True, capture_output=True).stdout

# --- the delta format -------------------------------------------------------

def leb(x):
    n = 1
    while x >= 128: x >>= 7; n += 1
    return n

def cost(op):
    return 1 + leb(op[1]) + leb(op[2]) if op[0] == 'C' else 1 + leb(len(op[1])) + len(op[1])

def size(program): return sum(cost(op) for op in program)

def apply(base, program):
    out = bytearray()
    for op in program:
        out += base[op[1]:op[1] + op[2]] if op[0] == 'C' else op[1]
    return bytes(out)

# --- the greedy encoder -----------------------------------------------------

def encode(base, target, b=16, tries=8):
    """Greedy COPY/INSERT encoder. The base's b-byte blocks at offsets 0, b, 2b, ...
    are indexed by their bytes. The target is scanned left to right; where its next
    b bytes equal an indexed block, the match is extended forwards and backwards
    (into bytes not yet emitted), the longest of up to `tries` candidates is taken,
    and pending new bytes are flushed as one INSERT. Every common substring of
    length >= 2b - 1 contains an indexed block, so it is found."""
    index = {}
    for p in range(0, len(base) - b + 1, b):
        index.setdefault(base[p:p + b], []).append(p)
    program, pending, i = [], 0, 0  # target[pending:i] waits to be inserted
    while i + b <= len(target):
        best = None
        for p in index.get(target[i:i + b], ())[:tries]:
            f = b
            while p + f < len(base) and i + f < len(target) and base[p + f] == target[i + f]: f += 1
            k = 0
            while p - k > 0 and i - k > pending and base[p - k - 1] == target[i - k - 1]: k += 1
            if best is None or f + k > best[2]: best = (p - k, i - k, f + k)
        if best is None:
            i += 1
            continue
        p, s, n = best
        if s > pending: program.append(('I', target[pending:s]))
        program.append(('C', p, n))
        i = pending = s + n
    if pending < len(target): program.append(('I', target[pending:]))
    assert apply(base, program) == target
    return program

def stats(program):
    copied = sum(op[2] for op in program if op[0] == 'C')
    inserted = sum(len(op[1]) for op in program if op[0] == 'I')
    return copied, inserted, sum(op[0] == 'C' for op in program), sum(op[0] == 'I' for op in program)

# --- content-defined chunking, for the comparison column ---------------------

_rng = random.Random(1)
GEAR = [_rng.getrandbits(64) for _ in range(256)]

def chunks(data, lo=256, bits=10, hi=4096):
    """Gear-hash chunking: a boundary where the top `bits` bits of the hash are zero,
    once the chunk is at least `lo` bytes; a forced boundary at `hi` bytes.
    Expected chunk length about lo + 2**bits."""
    out, start, h = [], 0, 0
    for i, byte in enumerate(data):
        h = ((h << 1) + GEAR[byte]) & 0xFFFFFFFFFFFFFFFF
        n = i + 1 - start
        if (n >= lo and h >> (64 - bits) == 0) or n >= hi:
            out.append(data[start:i + 1]); start, h = i + 1, 0
    if start < len(data): out.append(data[start:])
    return out

def cdc_new_bytes(have, data):
    """Bytes of `data`'s chunks not already in the set of chunk hashes `have`; adds them."""
    n = 0
    for c in chunks(data):
        d = hashlib.sha256(c).digest()
        if d not in have: have.add(d); n += len(c)
    return n

# --- the edit kinds -----------------------------------------------------------

def letters(rng, n): return bytes(rng.choice(b'abcdefghijklmnopqrstuvwxyz     ') for _ in range(n))

def line_cuts(data, parts):
    cuts = [0]
    for k in range(1, parts):
        cuts.append(data.index(b'\n', k * len(data) // parts) + 1)
    return cuts + [len(data)]

def edit_kinds():
    rng = random.Random(7)
    base = show(A, 'find-peace-in-math/archive/ai-study-note/math.md')
    mid = len(base) // 2
    cuts = line_cuts(base, 8)
    blocks = [base[cuts[k]:cuts[k + 1]] for k in range(8)]
    order = [3, 0, 6, 1, 7, 2, 5, 4]
    return base, [
        ('Small change in a big file', '16 bytes overwritten in the middle', base[:mid] + letters(rng, 16) + base[mid + 16:]),
        ('Insert in the middle', '1,000 new bytes at the middle', base[:mid] + letters(rng, 1000) + base[mid:]),
        ('Append', '2,000 new bytes at the end', base + letters(rng, 2000)),
        ('Reorder blocks', 'its 8 blocks of lines permuted', b''.join(blocks[k] for k in order)),
        ('Rewrite everything', 'a different file, note.md', show(A, 'find-peace-in-math/archive/ai-study-note/note.md')),
    ]

def comparison():
    base, kinds = edit_kinds()
    rows = []
    for name, what, target in kinds:
        have = set(); cdc_new_bytes(have, base)
        prog = encode(base, target)
        rows.append((name, what, len(target), len(target) if target != base else 0, cdc_new_bytes(have, target), size(prog), prog))
    # Many similar files: the 15 built note pages of commit a282b44.
    names = sorted(l.split('\t')[1] for l in subprocess.run(['git', '-C', str(ROOT), 'ls-tree', A, 'math-zen/notes/'], check=True, capture_output=True, text=True).stdout.splitlines())
    pages = [show(A, f'{n}/index.html') for n in names]
    have = set(); cdc = sum(cdc_new_bytes(have, p) for p in pages)
    progs = [encode(pages[0], p) for p in pages[1:]]
    total = sum(map(len, pages))
    rows.append(('Many similar files', f'{len(pages)} built note pages, each later one against the first', total, total, cdc, len(pages[0]) + sum(map(size, progs)), None))
    return base, rows

def history():
    cases = [
        ('Lagrange note (wiki)', 'find-peace-in-math/notes/lagrange-multipliers/index.md', C8, B5),
        ('AGENTS.md', 'math-zen/AGENTS.md', D3, A),
        ('tools/build.mjs', 'math-zen/tools/build.mjs', B5, A),
        ('styles.css', 'math-zen/styles.css', C8, B5),
        ('README.md', 'math-zen/README.md', R7, C8),
        ('tools/build.mjs', 'math-zen/tools/build.mjs', R7, C8),
    ]
    rows = []
    for name, path, old, new in cases:
        base, target = show(old, path), show(new, path)
        prog = encode(base, target)
        rows.append((name, f'{old[:7]} → {new[:7]}', len(base), len(target), size(prog), prog))
    return rows

# --- a chain of versions --------------------------------------------------------

def versions(n=16):
    """math.md and 16 later versions, each one random edit after the one before."""
    rng = random.Random(11)
    v = [show(A, 'find-peace-in-math/archive/ai-study-note/math.md')]
    for _ in range(n):
        cur = v[-1]
        at = rng.randrange(len(cur) - 400)
        kind = rng.choice(('change', 'insert', 'delete'))
        if kind == 'change': m = rng.randint(8, 64); nxt = cur[:at] + letters(rng, m) + cur[at + m:]
        elif kind == 'insert': nxt = cur[:at] + letters(rng, rng.randint(20, 200)) + cur[at:]
        else: nxt = cur[:at] + cur[at + rng.randint(20, 200):]
        v.append(nxt)
    return v

def chain(cap, v=None, deltas=None):
    """Store version i in full when i % (cap + 1) == 0, otherwise as a delta against
    version i - 1, so no chain is deeper than `cap`. Then read every version back by
    walking its chain, and count what each read touched."""
    v = v or versions()
    deltas = deltas or [None] + [encode(v[i - 1], v[i]) for i in range(1, len(v))]
    stored = [('F', v[i]) if i % (cap + 1) == 0 else ('D', deltas[i]) for i in range(len(v))]
    total = sum(len(x) if k == 'F' else size(x) for k, x in stored)
    reads = []
    for i in range(len(v)):
        j = i
        while stored[j][0] == 'D': j -= 1
        out, fetched, rebuilt = stored[j][1], len(stored[j][1]), len(stored[j][1])
        for k in range(j + 1, i + 1):
            out = apply(out, stored[k][1]); fetched += size(stored[k][1]); rebuilt += len(out)
        assert out == v[i]
        reads.append((i - j, fetched, rebuilt))
    return total, reads

def chain_rows(caps=(0, 1, 2, 4, 8, 16)):
    v = versions()
    deltas = [None] + [encode(v[i - 1], v[i]) for i in range(1, len(v))]
    rows = []
    for cap in caps:
        total, reads = chain(cap, v, deltas)
        rows.append((cap, total, max(r[0] for r in reads), max(r[1] for r in reads), max(r[2] for r in reads), sum(r[2] for r in reads) / len(reads)))
    return v, deltas, rows

# --- printing ---------------------------------------------------------------------

def pct(a, b): return f'{100 * a / b:.1f}%'
def num(x): return f'{x:,}'

if __name__ == '__main__':
    base, rows = comparison()
    print(f'Table 1. Base: find-peace-in-math/archive/ai-study-note/math.md at {A[:7]}, {num(len(base))} bytes.\n')
    print('| Edit | What changed | Target bytes | Whole-object CAS stores | CDC + CAS stores | Delta size | Delta / target |')
    print('| --- | --- | ---: | ---: | ---: | ---: | ---: |')
    for name, what, t, cas, cdc, d, prog in rows:
        print(f'| {name} | {what} | {num(t)} | {num(cas)} | {num(cdc)} | {num(d)} | {pct(d, t)} |')
    print('\nInstructions per edit:')
    for name, what, t, cas, cdc, d, prog in rows:
        if prog: c, i, nc, ni = stats(prog); print(f'  {name}: {nc} COPY ({num(c)} bytes), {ni} INSERT ({num(i)} bytes)')

    print('\nTable 2. Real consecutive versions from this repository.\n')
    print('| File | Commits | Base bytes | Target bytes | Delta size | Delta / target | COPY / INSERT | Bytes inserted |')
    print('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |')
    for name, commits, b, t, d, prog in history():
        c, i, nc, ni = stats(prog)
        print(f'| {name} | {commits} | {num(b)} | {num(t)} | {num(d)} | {pct(d, t)} | {nc} / {ni} | {num(i)} |')

    v, deltas, crows = chain_rows()
    sizes = [size(x) for x in deltas[1:]]
    print(f'\nTable 3. A chain of {len(v)} versions of math.md, each one random edit after the last.')
    print(f'Version sizes {num(min(map(len, v)))} to {num(max(map(len, v)))} bytes, all full: {num(sum(map(len, v)))} bytes; deltas {min(sizes)} to {max(sizes)} bytes, mean {sum(sizes) / len(sizes):.1f}.\n')
    print('| Depth cap d | Stored bytes | Of all-full | Worst read: deltas applied | Worst read: bytes fetched | Worst read: bytes rebuilt | Mean bytes rebuilt |')
    print('| ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
    for cap, total, depth, fetched, rebuilt, mean in crows:
        print(f'| {cap} | {num(total)} | {pct(total, sum(map(len, v)))} | {depth} | {num(fetched)} | {num(rebuilt)} | {num(round(mean))} |')
