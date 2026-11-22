# Figures and numbers for "Canonical Identity and Physical Representation in LayerFS".
#
#   python3 tools/figures/canonical-identity-in-layerfs.py ../find-peace-in-math/notes/canonical-identity-in-layerfs/assets
#
# label.svg       what the Namer hashes: LayerFS's frozen 23-byte fixture as coloured
#                 fields, its label, and the same bytes filed as a chunk.
# stations.svg    the plain version of stations.js (its last step): Namer, Index, Packs
#                 and Reader passing one name; a 2,144-byte toy file kept as changes
#                 against an older version is read back and checked.
# same-bytes.svg  two labels over the same bytes, and the comparison that skips shared pieces.
# chain.svg       LayerFS #89's measured chain reads as two bars under the 512 KiB cap.
#
# Colours, shared by the three LayerFS storage pages: green = shared / already stored,
# blue = stored as changes, orange = new and stored on its own, amber = the active part,
# a dark outline = read.
#
# The layout is LayerFS 2.0's (origin/layerfs_v2_0_0 @ 04e55a7f4c; unchanged since 8cfb6e2734):
#   envelope   "LFSO" | kind 1 | payload_len u32 BE | value_len u32 BE | value   (object/codec.rs)
#   whole file value  "LFS5SML\0" | version u16 BE = 1 | payload               (file/construction/bytes.rs)
#   chunk value       "LFS4CHK\0" | payload                                    (file/mapping/codec.rs)
#   ObjectId   BLAKE3("layerfs/object/v2\0" || canonical bytes)               (object/id.rs)
#   records    whole-file lane: tag | [base id 32] | frame; chunk lane adds raw_len u32 LE
#              tag 0 FULL (zstd level 3 frame, checksum), 2 STORED (raw), 1 PREFIX (frame
#              compressed with the base's raw payload as a zstd prefix)   (physical-storage/encoding.md)
#
# BLAKE3 is a plain Python transcription of the reference implementation; the script
# first checks it against the official empty-input vector and three IDs frozen in
# LayerFS's tests/object_identity.rs. zstd comes from Python's compression.zstd, so
# the frame sizes are this library's (LayerFS links its own zstd build and may differ
# by a few bytes). The toy file, and the pack and record numbers, are made up.
import os, resource, sys, time
from compression import zstd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

# ---------- BLAKE3 (hash mode only, 32-byte output) ----------

IV = [0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x9B05688C, 0x1F83D9AB, 0x5BE0CD19]
PERM = [2, 6, 3, 10, 7, 0, 4, 13, 1, 11, 12, 5, 9, 14, 15, 8]
CHUNK_START, CHUNK_END, PARENT, ROOT = 1, 2, 4, 8
M32 = 0xFFFFFFFF


def _g(s, a, b, c, d, x, y):
    s[a] = (s[a] + s[b] + x) & M32; s[d] ^= s[a]; s[d] = ((s[d] >> 16) | (s[d] << 16)) & M32
    s[c] = (s[c] + s[d]) & M32; s[b] ^= s[c]; s[b] = ((s[b] >> 12) | (s[b] << 20)) & M32
    s[a] = (s[a] + s[b] + y) & M32; s[d] ^= s[a]; s[d] = ((s[d] >> 8) | (s[d] << 24)) & M32
    s[c] = (s[c] + s[d]) & M32; s[b] ^= s[c]; s[b] = ((s[b] >> 7) | (s[b] << 25)) & M32


def _compress(cv, block, counter, block_len, flags):
    m = [int.from_bytes(block[4 * i:4 * i + 4], 'little') for i in range(16)]
    s = list(cv) + IV[:4] + [counter & M32, (counter >> 32) & M32, block_len, flags]
    for r in range(7):
        _g(s, 0, 4, 8, 12, m[0], m[1]); _g(s, 1, 5, 9, 13, m[2], m[3])
        _g(s, 2, 6, 10, 14, m[4], m[5]); _g(s, 3, 7, 11, 15, m[6], m[7])
        _g(s, 0, 5, 10, 15, m[8], m[9]); _g(s, 1, 6, 11, 12, m[10], m[11])
        _g(s, 2, 7, 8, 13, m[12], m[13]); _g(s, 3, 4, 9, 14, m[14], m[15])
        if r < 6: m = [m[p] for p in PERM]
    return [s[i] ^ s[i + 8] for i in range(8)] + [s[i + 8] ^ cv[i] for i in range(8)]


def _chunk_output(data, counter):
    """(cv, block, counter, len, flags) of a chunk's last block, before ROOT is known."""
    blocks = [data[i:i + 64] for i in range(0, len(data), 64)] or [b'']
    cv = IV
    for i, b in enumerate(blocks):
        flags = (CHUNK_START if i == 0 else 0) | (CHUNK_END if i == len(blocks) - 1 else 0)
        if i == len(blocks) - 1:
            return (cv, b.ljust(64, b'\0'), counter, len(b), flags)
        cv = _compress(cv, b, counter, 64, flags)[:8]


def _words(cv): return b''.join(w.to_bytes(4, 'little') for w in cv)


def blake3(data):
    chunks = [data[i:i + 1024] for i in range(0, len(data), 1024)] or [b'']
    stack = []
    for n, chunk in enumerate(chunks):
        out = _chunk_output(chunk, n)
        if n == len(chunks) - 1:
            break
        cv = _compress(*out)[:8]
        total = n + 1
        while total & 1 == 0:
            cv = _compress(IV, _words(stack.pop()) + _words(cv), 0, 64, PARENT)[:8]
            total >>= 1
        stack.append(cv)
    while stack:
        cv = _compress(*out)[:8]
        out = (IV, _words(stack.pop()) + _words(cv), 0, 64, PARENT)
    cv, block, counter, blen, flags = out
    return _words(_compress(cv, block, 0, blen, flags | ROOT)[:8]).hex()


# ---------- the LayerFS envelope ----------

DOMAIN = b'layerfs/object/v2\0'
def object_id(canonical): return blake3(DOMAIN + canonical)
def envelope(value): return b'LFSO' + b'\x01' + (len(value) + 4).to_bytes(4, 'big') + len(value).to_bytes(4, 'big') + value
def whole_file(payload): return envelope(b'LFS5SML\0' + (1).to_bytes(2, 'big') + payload)
def chunk(payload): return envelope(b'LFS4CHK\0' + payload)
ENCODE = {'whole': whole_file, 'chunk': chunk}


def strict_decode(canonical):
    """decode_bytes_object's checks, in its order; returns the value or the error name."""
    if len(canonical) < 13: return 'UnexpectedEof'
    if canonical[:4] != b'LFSO': return 'UnsupportedFraming'
    if canonical[4] != 1: return 'WrongLogicalRole'
    payload_len = int.from_bytes(canonical[5:9], 'big'); value_len = int.from_bytes(canonical[9:13], 'big')
    if value_len + 4 > payload_len or len(canonical) < 9 + payload_len: return 'UnexpectedEof'
    if value_len + 4 != payload_len or len(canonical) != 9 + payload_len: return 'TrailingBytes'
    return canonical[13:]


def check_blake3():
    assert blake3(b'') == 'af1349b9f5f9a1a6a0404dea36dcc9499bcb25c9adc112b7cc9a93cae41f3262'
    # Frozen in LayerFS core/crates/layerfs-content/tests/object_identity.rs @ 8cfb6e2734.
    assert object_id(b'layerfs-v2-object-domain-probe') == '2465a95cc821c538feddb27829458e640c9d7114cf4ffce6ee43000030006606'
    small = whole_file(b'layerfs-stage02-fixture')
    assert small.hex() == '4c46534f0100000025000000214c465335534d4c0000016c6179657266732d737461676530322d66697874757265'
    assert object_id(small) == '81bb74372b166542e1547b1a03c6637b72dc8dacb08f63489de0fe0fab1dcfa3'
    big = chunk(b'\x5a' * 8192)
    assert len(big) == 8213 and object_id(big) == '101494d51a92fa6117e54858d6776e8e8e7a1b920e2448f2a2be28b48c3302d7'
    return small


# ---------- the toy file and its three records ----------

TOPICS = ['hashing', 'Merkle trees', 'chunking', 'deltas', 'B-trees', 'packs', 'tries', 'ropes']
def plan(changed=None):
    lines = ['# Study plan\n', '\n']
    for week in range(1, 41):
        topic = TOPICS[(week * 3) % len(TOPICS)]
        task = 'rest and reread' if week == changed else f'read one note on {topic}, try its picture'
        lines.append(f'- week {week:02d}: {task}.\n')
    return ''.join(lines).encode()

BASE, FILE = plan(), plan(changed=17)   # version 1, and version 2 with week 17 changed


def frame(raw, prefix=None):
    options = {zstd.CompressionParameter.compression_level: 3, zstd.CompressionParameter.window_log: 18,
               zstd.CompressionParameter.checksum_flag: 1, zstd.CompressionParameter.content_size_flag: 1}
    d = zstd.ZstdDict(prefix, is_raw=True).as_prefix if prefix is not None else None
    return zstd.compress(raw, options=options, zstd_dict=d)


def unframe(data, prefix=None):
    d = zstd.ZstdDict(prefix, is_raw=True).as_prefix if prefix is not None else None
    return zstd.decompress(data, zstd_dict=d)


def records(role):
    """The three records of FILE under a role, each with the bytes a reader rebuilds."""
    enc = ENCODE[role]
    canonical, base = enc(FILE), enc(BASE)
    fid, bid = object_id(canonical), object_id(base)
    lead = (len(FILE).to_bytes(4, 'little') if role == 'chunk' else b'')   # chunk lane keeps raw_len
    full, pre = frame(FILE), frame(FILE, prefix=BASE)
    recs = {'STORED': b'\x02' + lead + FILE, 'FULL': b'\x00' + lead + full,
            'PREFIX': b'\x01' + lead + bytes.fromhex(bid) + pre}
    # Read each back: undo the record, rebuild the envelope from the role, hash, compare.
    skip = 1 + len(lead)
    back = {'STORED': recs['STORED'][skip:], 'FULL': unframe(recs['FULL'][skip:]),
            'PREFIX': unframe(recs['PREFIX'][skip + 32:], prefix=BASE)}
    for name, raw in back.items():
        rebuilt = enc(raw)
        assert rebuilt == canonical and object_id(rebuilt) == fid, name
        assert strict_decode(rebuilt) == canonical[13:]
    assert object_id(enc(BASE)) == bid
    # Damage one stored byte in the middle of each record and read again.
    damaged = {}
    for name in recs:
        rec = bytearray(recs[name]); rec[len(rec) // 2] ^= 1; rec = bytes(rec)
        try:
            raw = {'STORED': lambda: rec[skip:], 'FULL': lambda: unframe(rec[skip:]),
                   'PREFIX': lambda: unframe(rec[skip + 32:], prefix=BASE)}[name]()
            got = object_id(enc(raw))
            assert got != fid
            damaged[name] = 'hash ' + got[:8]
        except zstd.ZstdError as e:
            damaged[name] = 'unpack refused: ' + str(e).split(': ')[-1]
    return {'canonical': len(canonical), 'value': len(canonical) - 13, 'id': fid, 'base': bid,
            'sizes': {k: len(v) for k, v in recs.items()}, 'frame': len(full), 'prefix_frame': len(pre),
            'damaged': damaged}


# ---------- drawing helpers ----------

# One palette across the three LayerFS storage pages (and the shared map):
GREEN = GOAL                                  # reused / already stored / shared, 0 B
GREEN_SOFT = '#dcebe2'
BLUE = '#3275b4'                              # stored as changes
ORANGE = '#c4872f'                            # new, stored on its own
AMBER_SOFT = '#faeed0'; AMBER_INK = '#61481b' # --color-generative-soft / -ink: the active part
SAND = '#f7f6ee'   # the paper tone of a stats tile
def kb(n): return f'{n:,}'
def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def wrap(text, width):
    lines = ['']
    for word in text.split(' '):
        if lines[-1] and len(lines[-1] + ' ' + word) > width: lines.append(word)
        else: lines[-1] = (lines[-1] + ' ' + word).strip()
    return lines


class Canvas(Figure):
    def box(self, x, y, w, h, fill=PAPER, stroke=INK, dash=False, rx=4, width=1.3):
        d = ' stroke-dasharray="4 3"' if dash else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"{d}/>')
    def t(self, x, y, s, size=11, fill=MUTED, anchor='start', mono=False, weight=None):
        fam = f' font-family="{MONO}"' if mono else ''
        wt = f' font-weight="{weight}"' if weight else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" fill="{fill}" font-size="{size}"{fam}{wt}>{esc(s)}</text>')
    def line(self, x1, y1, x2, y2, stroke=MUTED, width=1.2, head=False, dash=None):
        m = ' marker-end="url(#head)"' if head else ''
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{width}"{d}{m}/>')
    def heads(self, colour=INK):
        self.o.append(f'<defs><marker id="head" viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="{colour}"/></marker></defs>')


# ---------- label.svg: what goes into the label (LayerFS's frozen fixture) ----------

def label_figure(fname, small, small_id, as_chunk, chunk_id):
    W, H = 340, 262
    f = Canvas(W, H, 'The bytes a label is computed from')
    f.heads(INK)
    f.t(0, 12, 'what the Namer hashes', size=12, fill=INK, weight=600)
    f.t(W, 12, '18 + 46 bytes', size=11, anchor='end')
    # the domain tag
    f.box(0, 20, W, 24, fill=SAND, stroke=MUTED)
    f.t(10, 36, 'layerfs/object/v2\\0', size=11, fill=INK, mono=True)
    f.t(W - 10, 36, 'fixed tag, 18 B', size=11, anchor='end')
    # the header: magic, kind, then two lengths written as plain numbers
    payload_len = int.from_bytes(small[5:9], 'big'); value_len = int.from_bytes(small[9:13], 'big')
    x = 0
    for s, w, lab in [('LFSO', 62, 'magic'), ('01', 34, 'kind'), (str(payload_len), 84, 'bytes after it'), (str(value_len), 84, 'marker + file')]:
        f.box(x, 56, w - 3, 24)
        f.t(x + (w - 3) / 2, 72, s, size=11, fill=INK, anchor='middle', mono=True)
        f.t(x + (w - 3) / 2, 94, lab, size=11, anchor='middle')
        x += w
    f.t(W, 72, 'header,', size=11, anchor='end')
    f.t(W, 86, '13 B', size=11, anchor='end')
    # the value
    x = 0
    for s, w, lab, marker in [('LFS5SML\\0', 84, 'kind: whole file', True), ('0001', 44, 'v1', True), ('layerfs-stage02-fixture', 212, 'the file itself, 23 B', False)]:
        f.box(x, 106, w - 3, 24, fill=AMBER_SOFT if marker else PAPER, stroke=AMBER_INK if marker else INK)
        f.t(x + (w - 3) / 2, 122, s, size=11, fill=INK, anchor='middle', mono=True)
        f.t(x + (w - 3) / 2, 144, lab, size=11, fill=AMBER_INK if marker else MUTED, anchor='middle')
        x += w
    f.line(170, 152, 170, 171, stroke=INK, head=True)
    f.t(178, 165, 'BLAKE3 of all of it', size=11)
    f.box(0, 174, W, 26, stroke=INK, width=1.6)
    f.t(10, 191, 'label', size=11)
    f.t(W - 10, 191, small_id[:16] + '…', size=12, fill=INK, anchor='end', mono=True, weight=600)
    # the same file filed as a chunk
    f.t(0, 222, 'Same 23 bytes filed as a chunk:', size=11, fill=INK)
    f.box(0, 230, 84 - 3, 24, fill=AMBER_SOFT, stroke=AMBER_INK)
    f.t(40.5, 246, 'LFS4CHK\\0', size=11, fill=INK, anchor='middle', mono=True)
    f.t(92, 246, '+ the file →', size=11)
    f.t(W, 246, 'label ' + chunk_id[:8] + '…', size=12, fill=INK, anchor='end', mono=True, weight=600)
    f.save(fname)


# ---------- stations.svg: the last step of stations.js ----------
# Geometry shared with stations.js: four rows, a station box on the left, notes or the
# speaking station's bubble on the right. Shown: kept as changes, whole file, intact.
SW, SH = 340, 322
TOP, RH, BX, BW, BH, TX = 26, 74, 14, 74, 44, 100
STATIONS = ['Namer', 'Index', 'Packs', 'Reader']


def stations_figure(fname, r):
    f = Canvas(SW, SH, 'Namer, Index, Packs and Reader passing one name; the Reader rebuilds the file and checks its label')
    k, base = r['id'][:8], r['base'][:8]
    f.t(0, 14, 'plan.md, 2,144 B · whole file · kept as changes', size=12, fill=INK, weight=600)
    tag = len(DOMAIN)   # 18: the fixed tag is hashed in front of the canonical bytes
    notes = {0: [(f'label {k}', None), (f'({tag} + {kb(r["canonical"])} = {kb(tag + r["canonical"])} B hashed)', None)],
             1: [(f'{k} → pack 3, record 7', None)],
             2: [(f'record 7 in pack 3, {r["sizes"]["PREFIX"]} B,', BLUE), (f'changes against {base}', BLUE)]}
    result = f'Base: rebuilt, hash {base} ✓. Apply the changes, put header and marker back: {kb(r["canonical"])} B, hash {k} ✓ matches.'
    mid = lambda i: TOP + i * RH + RH / 2
    for i, name in enumerate(STATIONS):
        y = TOP + i * RH + (RH - BH) / 2
        speaking = i == 3
        f.box(BX, y, BW, BH, fill=AMBER_SOFT if speaking else PAPER, stroke=AMBER_INK if speaking else RULE, rx=7, width=1.8 if speaking else 1.2)
        f.t(BX + BW / 2, y + BH / 2 + 4, name, size=12, fill=AMBER_INK if speaking else INK, anchor='middle', weight=600)
        lines = notes.get(i, [])
        y0 = mid(i) - (len(lines) - 1) * 7.5 + 4
        for j, (line, colour) in enumerate(lines):
            if colour and j == 0:
                f.o.append(f'<rect x="{TX + 4}" y="{y0 + 15 * j - 9:.1f}" width="10" height="10" rx="2" fill="{colour}"/>')
            f.t(TX + (20 if colour else 4), y0 + 15 * j, line, size=12)
    lines = wrap(result, 34)
    h = 8 + 15 * len(lines)
    m = mid(3)
    y = max(TOP + 3 * RH + 2, min(m - h / 2, TOP + 4 * RH - h - 2))
    f.o.append(f'<path d="M{TX} {m - 5:.1f}L{BX + BW + 2} {m:.1f}L{TX} {m + 5:.1f}" fill="{PAPER}" stroke="{AMBER_INK}" stroke-width="1.2"/>')
    f.box(TX, y, SW - TX - 1, h, stroke=AMBER_INK, rx=7, width=1.2)
    f.line(TX, m - 4.2, TX, m + 4.2, stroke=PAPER, width=2.4)
    for j, line in enumerate(lines):
        f.t(TX + 8, y + 17 + 15 * j, line, size=12, fill=INK)
    f.save(fname)


# ---------- chain.svg: what the chain cap costs a read (LayerFS #89) ----------

def chain_figure(fname):
    before, after, largest, cap = 212_662, 260_555, 520_575, 524_288
    W, H = 340, 132
    f = Canvas(W, H, 'Bytes a read rebuilds through a chain, on average, in LayerFS #89\'s measurements: 212,662 before, 260,555 after; the largest read, 520,575, stays under the 524,288-byte cap')
    x0, x1, top = 4, 330, 560_000
    X = lambda v: x0 + (x1 - x0) * v / top
    f.t(0, 13, 'bytes one read rebuilds, average', size=12, fill=INK, weight=600)
    f.t(0, 33, 'chain full → store the piece alone', size=11)
    f.box(x0, 38, X(before) - x0, 16, fill=RULE, stroke=MUTED, rx=2, width=1)
    f.t(X(before) + 6, 50, f'{kb(before)} B', size=11, fill=INK)
    f.t(0, 74, 'chain full → changes against its oldest piece', size=11)
    f.box(x0, 79, X(after) - x0, 16, fill=PAPER, stroke=INK, rx=2, width=1.6)
    f.t(X(after) + 6, 91, f'{kb(after)} B (+22.5 %)', size=11, fill=INK, weight=600)
    f.line(X(largest), 77, X(largest), 97, stroke=INK, width=2)
    f.line(X(cap), 22, X(cap), 104, stroke=INK, width=1.2, dash='4 3')
    f.t(X(largest) - 4, 112, f'largest read {kb(largest)} B', size=11, fill=INK, anchor='end')
    f.t(W, 127, f'cap {kb(cap)} B (512 KiB)', size=11, anchor='end')
    f.save(fname)


# ---------- same-bytes.svg: equal bytes under two labels ----------

def same_bytes_figure(fname):
    W, H = 340, 262
    f = Canvas(W, H, 'Two labels over the same bytes')
    X0, X1 = 20, 320
    def pos(p): return X0 + (X1 - X0) * p
    trees = [('ee055170', 18, [('a', 0, .25), ('b', .25, .5), ('c', .5, .75), ('d', .75, 1)]),
             ('40ba3671', 108, [('a', 0, .25), ('b', .25, .5), ('c₁', .5, .6), ('c₂', .6, .75), ('d', .75, 1)])]
    for label, y, leaves in trees:
        f.box(95, y, 150, 24, stroke=INK, width=1.6)
        f.t(170, y + 16, f'label {label}…', size=11, fill=INK, anchor='middle', mono=True)
        for name, a, b in leaves:
            mid = (pos(a) + pos(b)) / 2
            shared = name in ('a', 'b', 'd')
            f.line(170, y + 24, mid, y + 44, stroke=MUTED, width=1)
            f.box(pos(a) + 1, y + 44, pos(b) - pos(a) - 2, 22, fill=GREEN_SOFT if shared else PAPER, stroke=GREEN if shared else INK, width=1.2 if shared else 2.2)
            f.t(mid, y + 59, name, size=11, fill=INK, anchor='middle')
    f.t(0, 12, 'version 1', size=11, fill=INK, weight=600)
    f.t(0, 102, 'version 2: edited, then put back', size=11, fill=INK, weight=600)
    # the walk
    y = 196
    f.line(X0, y - 10, X1, y - 10, stroke=MUTED, width=1)
    for name, a, b in [('a', 0, .25), ('b', .25, .5), ('c', .5, .75), ('d', .75, 1)]:
        mid = (pos(a) + pos(b)) / 2
        f.line(pos(a), y - 14, pos(a), y - 6, stroke=MUTED, width=1)
        if name == 'c':
            f.t(mid, y + 6, 'compare', size=11, fill=INK, anchor='middle', weight=600)
            f.t(mid, y + 20, 'bytes: equal', size=11, fill=INK, anchor='middle')
        else:
            f.t(mid, y + 6, 'skip', size=11, fill=GREEN, anchor='middle', weight=600)
            f.t(mid, y + 20, 'same piece', size=11, anchor='middle')
    f.line(X1, y - 14, X1, y - 6, stroke=MUTED, width=1)
    f.box(0, 226, 12, 10, fill=GREEN_SOFT, stroke=GREEN, rx=2, width=1.2)
    f.t(17, 235, 'shared: same stored piece', size=11)
    f.box(176, 226, 12, 10, stroke=INK, rx=2, width=2.2)
    f.t(193, 235, 'read and compared', size=11)
    f.t(0, H - 4, 'Different labels, same bytes: no change to report.', size=11, fill=INK)
    f.save(fname)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    start = time.process_time()
    small = check_blake3()
    small_id = object_id(small)
    as_chunk = chunk(b'layerfs-stage02-fixture')
    chunk_id = object_id(as_chunk)
    print('fixture', len(small), small_id, '| as chunk', len(as_chunk), chunk_id)
    for bad, what in [(small + b'\0', 'one trailing byte'), (small[:4] + b'\x02' + small[5:], 'kind 2'),
                      (b'LFSX' + small[4:], 'magic LFSX'), (small[:-1], 'one byte short')]:
        print('strict decode,', what, '->', strict_decode(bad))
    data = {role: records(role) for role in ('whole', 'chunk')}
    for role, r in data.items():
        print(role, r)
    print('file bytes', len(FILE), 'base bytes', len(BASE))
    label_figure(os.path.join(out, 'label.svg'), small, small_id, as_chunk, chunk_id)
    stations_figure(os.path.join(out, 'stations.svg'), data['whole'])
    same_bytes_figure(os.path.join(out, 'same-bytes.svg'))
    chain_figure(os.path.join(out, 'chain.svg'))
    cpu = time.process_time() - start
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1e6   # bytes on macOS
    print(f'CPU {cpu:.3f} s, peak RSS {rss:.1f} MB (Python {sys.version.split()[0]}, zstd {zstd.zstd_version})')


if __name__ == '__main__':
    main()
