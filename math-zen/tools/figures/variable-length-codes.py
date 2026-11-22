# The static pictures of the note "Variable-Length Codes: Varints and UTF-8".
# Usage:
#   python3 tools/figures/variable-length-codes.py ../find-peace-in-math/notes/variable-length-codes/assets
# Writes sizes.svg, prefix.svg, varint.svg, stream.svg, utf8.svg, ranges.svg
# and sorting.svg. varint, stream, utf8 and sorting are the versions without
# JavaScript of the movable pictures varint.js, stream.js, utf8.js and
# sorting.js beside them, drawn with the same layout as the last step of each.
# Every byte printed is computed here by the encoders below, which are checked
# with assert against known values (SQLite's own source, Protocol Buffers'
# documented example, Python's UTF-8 codec), so the pictures cannot drift from
# the text.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#dfeadf'       # a 1 bit of the value: plot-goal mixed into white
RUST_SOFT = '#f4e1d9'  # "more follows" / a length marker: plot-rule mixed into white
BLUE_SOFT = '#dfe6f2'  # a continuation marker: plot-blue mixed into white
BLUE = '#3f6aa8'
M64 = (1 << 64) - 1

def grouped(n): return f'{n:,}'.replace('-', '−')
def hx(bs): return ' '.join(f'{b:02x}' for b in bs)


# ---------- the encoders ----------

def sqlite_put(v):
    """SQLite's varint: big-endian 7-bit groups, high bit = more follows;
    a value of more than 56 bits takes 9 bytes, the 9th holding 8 bits."""
    v &= M64
    if v >> 56:
        out = [v & 0xff]
        v >>= 8
        for _ in range(8):
            out.append((v & 0x7f) | 0x80)
            v >>= 7
        return out[::-1]
    groups = []
    while True:
        groups.append(v & 0x7f)
        v >>= 7
        if v == 0: break
    groups.reverse()
    return [g | 0x80 for g in groups[:-1]] + [groups[-1]]

def sqlite_get(bs, i=0):
    """(value, length) of the SQLite varint starting at bs[i]"""
    v = 0
    for k in range(8):
        b = bs[i + k]
        v = v << 7 | (b & 0x7f)
        if b < 0x80: return v, k + 1
    return (v << 8 | bs[i + 8]) & M64, 9

def leb_put(v):
    """unsigned LEB128, as Protocol Buffers writes int64 and uint64"""
    v &= M64
    out = []
    while True:
        g = v & 0x7f
        v >>= 7
        out.append(g | (0x80 if v else 0))
        if not v: return out

def signed(u): return u - (1 << 64) if u >> 63 else u

# Known values. SQLite: 300 is 82 2c (the cell found in a real file, see the
# note); the lengths are those of the table in util.c. Protocol Buffers: 150 is
# 96 01 in its encoding guide.
assert sqlite_put(300) == [0x82, 0x2c] and leb_put(300) == [0xac, 0x02]
assert leb_put(150) == [0x96, 0x01]
assert sqlite_put(-1) == [0xff] * 9 and len(leb_put(-1)) == 10
for k in range(1, 9):
    assert len(sqlite_put((1 << 7 * k) - 1)) == k and len(sqlite_put(1 << 7 * k)) == k + 1
assert len(sqlite_put(M64)) == 9
for v in [0, 1, 127, 128, 300, 16383, 16384, 10**6, (1 << 56) - 1, 1 << 56, -1, -100, (1 << 63) - 1, -(1 << 63)]:
    bs = sqlite_put(v)
    assert sqlite_get(bs) == (v & M64, len(bs))


class Pic(Figure):
    def rect(self, x, y, w, h, fill=PAPER, stroke=RULE, width=1, dash=None, rx=3):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"{d}/>')
    def mono(self, x, y, t, size=14, fill=INK, anchor='middle', weight=None):
        wt = f' font-weight="{weight}"' if weight else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{MONO}" font-size="{size}" fill="{fill}"{wt}>{t}</text>')
    def small(self, x, y, t, anchor='middle', fill=MUTED, size=10, weight=None):
        self.text(x, y, t, anchor=anchor, fill=fill, halo=False, size=size, weight=weight)
    def line(self, x1, y1, x2, y2, col=MUTED, width=1.2, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"{d}/>')
    def path(self, d, col=MUTED, width=1.2):
        self.o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{width}"/>')
    def bracket(self, x1, x2, y, down=True, col=MUTED):
        """a square bracket under (down) or over a run of cells"""
        t = 5 if down else -5
        self.path(f'M{x1:.1f} {y:.1f} V{y + t:.1f} H{x2:.1f} V{y:.1f}', col=col)
    def bit(self, x, y, w, h, b, fill=None, size=10):
        self.rect(x, y, w, h, fill=fill or (SOFT if b == '1' else PAPER), stroke=RULE, width=0.8, rx=1.5)
        self.mono(x + w / 2, y + h / 2 + size * 0.36, b, size=size, fill=INK if b == '1' or fill else MUTED)


# ---------- sizes.svg: fixed 8 bytes against a varint ----------

SIZES = [1, 42, 300, 70_000, 5_000_000]
def sizes(out):
    fixed_total = 8 * len(SIZES)
    var_total = sum(len(sqlite_put(v)) for v in SIZES)
    assert (fixed_total, var_total) == (40, 11)
    f = Pic(340, 236, f'Five numbers, 1, 42, 300, 70,000 and 5,000,000, stored in fixed 8-byte fields and as varints. The fixed fields are mostly 00 bytes: 40 bytes in all. The varints take 1, 1, 2, 3 and 4 bytes: 11 in all.')
    f.title('Five numbers: fixed 8 bytes or a varint')
    W, P = 16, 17
    f.small(80, 44, 'fixed 8 bytes', anchor='start')
    f.small(228, 44, 'varint', anchor='start')
    for r, v in enumerate(SIZES):
        y = 52 + r * 30
        f.small(12, y + 15, grouped(v), anchor='start', fill=INK, size=11)
        for i, b in enumerate(v.to_bytes(8, 'big')):
            f.rect(80 + i * P, y, W, 22, fill=PAPER if b == 0 else SOFT, stroke=RULE, width=0.8, rx=2)
            f.mono(80 + i * P + W / 2, y + 15, f'{b:02x}', size=9, fill=RULE if b == 0 else INK)
        bs = sqlite_put(v)
        for i, b in enumerate(bs):
            f.rect(228 + i * P, y, W, 22, fill=SOFT, stroke=MUTED, width=0.8, rx=2)
            f.mono(228 + i * P + W / 2, y + 15, f'{b:02x}', size=9)
        f.small(328, y + 15, f'{len(bs)} B', anchor='end', fill=INK, size=10)
    f.line(12, 206, 328, 206, col=RULE, width=1)
    f.small(80, 224, f'{fixed_total} bytes, mostly 00', anchor='start', fill=INK, size=11)
    f.small(228, 224, f'{var_total} bytes', anchor='start', fill=GOAL, size=11, weight=600)
    f.save(os.path.join(out, 'sizes.svg'))


# ---------- prefix.svg: why a prefix-free code reads one way only ----------

def prefix(out):
    f = Pic(340, 356, 'Top: a code that is not prefix-free, A = 0, B = 1, C = 01. The bits 0 1 can be read as A then B, or as C. Bottom: a prefix-free code, A = 0, B = 10, C = 110, D = 111, drawn as a tree whose leaves are the letters. The bits 110 0 10 111 can only be read as C A B D: each walk from the top stops at a leaf.')
    f.title('Where does a code word end?')
    # Not prefix-free.
    f.small(12, 42, 'A = 0,  B = 1,  C = 01', anchor='start', fill=INK, size=11)
    f.small(328, 42, 'C starts with A', anchor='end', fill=LINE, size=10)
    BW = 26
    x0 = 130
    for i, b in enumerate('01'):
        f.bit(x0 + i * BW, 62, BW - 2, 24, b, fill=PAPER, size=13)
    f.bracket(x0, x0 + BW - 2, 58, down=False, col=GOAL)
    f.bracket(x0 + BW, x0 + 2 * BW - 2, 58, down=False, col=GOAL)
    f.small(x0 + BW / 2 - 1, 48 + 2, 'A', fill=GOAL, size=11, weight=600)
    f.small(x0 + 1.5 * BW - 1, 48 + 2, 'B', fill=GOAL, size=11, weight=600)
    f.bracket(x0, x0 + 2 * BW - 2, 90, col=LINE)
    f.small(x0 + BW - 1, 110, 'C', fill=LINE, size=11, weight=600)
    f.small(x0 + 2 * BW + 12, 80, 'AB or C?', anchor='start', fill=LINE, size=11)
    f.line(12, 126, 328, 126, col=RULE, width=1)
    # Prefix-free, read left to right.
    code = {'A': '0', 'B': '10', 'C': '110', 'D': '111'}
    for a in code.values():
        for b in code.values():
            assert a == b or not b.startswith(a)
    f.small(12, 148, 'A = 0,  B = 10,  C = 110,  D = 111', anchor='start', fill=INK, size=11)
    f.small(328, 148, 'prefix-free', anchor='end', fill=GOAL, size=10)
    word = 'CABD'
    bits = ''.join(code[c] for c in word)
    assert bits == '110010111'
    BW = 24
    x0 = 170 - len(bits) * BW / 2
    for i, b in enumerate(bits):
        f.bit(x0 + i * BW, 160, BW - 2, 24, b, fill=PAPER, size=13)
    i = 0
    for c in word:
        n = len(code[c])
        f.bracket(x0 + i * BW, x0 + (i + n) * BW - 2, 188, col=GOAL)
        f.small(x0 + (i + n / 2) * BW - 1, 207, c, fill=GOAL, size=11, weight=600)
        i += n
    # The tree: 0 goes left, 1 goes right; a letter is a leaf.
    nodes = {'': (170, 236), '1': (226, 272), '11': (270, 308)}
    leaves = {'0': (114, 272, 'A'), '10': (182, 308, 'B'), '110': (240, 342, 'C'), '111': (300, 342, 'D')}
    for key, (x, y, *_) in list(leaves.items()) + [(k, (x, y)) for k, (x, y) in nodes.items() if k]:
        px, py = nodes[key[:-1]]
        f.line(px, py, x, y, col=MUTED, width=1)
        f.small((px + x) / 2 + (-7 if key[-1] == '0' else 7), (py + y) / 2 + 2, key[-1], fill=MUTED, size=9)
    for x, y in nodes.values():
        f.o.append(f'<circle cx="{x}" cy="{y}" r="4" fill="{PAPER}" stroke="{MUTED}" stroke-width="1.2"/>')
    for x, y, c in leaves.values():
        f.o.append(f'<circle cx="{x}" cy="{y}" r="9" fill="{SOFT}" stroke="{GOAL}" stroke-width="1.2"/>')
        f.small(x, y + 4, c, fill=INK, size=11, weight=600)
    f.small(12, 252, 'Follow the bits', anchor='start', size=10)
    f.small(12, 266, 'from the top;', anchor='start', size=10)
    f.small(12, 280, 'a letter is a leaf,', anchor='start', size=10)
    f.small(12, 294, 'so the word ends', anchor='start', size=10)
    f.small(12, 308, 'there and nowhere', anchor='start', size=10)
    f.small(12, 322, 'else.', anchor='start', size=10)
    f.save(os.path.join(out, 'prefix.svg'))


# ---------- varint.svg: the layout of varint.js at its last step ----------
# One row per byte: the high bit, then 7 bits of the number, then the hex.
V_TOP, V_ROW, V_FLAG, V_DATA, V_CELL, V_PITCH = 66, 26, 58, 80, 15, 16

def varint_rows(v, form):
    """for each byte: its value, the bits of the number it holds (hi, lo), and
    whether its high bit is a flag (False for SQLite's 9th byte)"""
    u = v & M64
    if form == 'sqlite':
        bs = sqlite_put(u)
        n = len(bs)
        rows = []
        for i, b in enumerate(bs):
            if n == 9:
                lo = 0 if i == 8 else 8 + 7 * (7 - i)
                hi = 7 if i == 8 else lo + 6
            else:
                lo = 7 * (n - 1 - i); hi = lo + 6
            rows.append((b, hi, lo, not (n == 9 and i == 8)))
        return rows
    bs = leb_put(u)
    return [(b, min(7 * i + 6, 63), 7 * i, True) for i, b in enumerate(bs)]

def varint(out):
    v = 300
    rows = varint_rows(v, 'sqlite')
    assert [b for b, *_ in rows] == [0x82, 0x2c]
    n = len(rows)
    H = V_TOP + n * V_ROW + 30
    f = Pic(340, H, '300 as a SQLite varint. 300 is 10 0101100 in binary, 9 bits, so it needs two groups of 7. The first byte holds bits 13 to 7, 0000010, with its high bit set to 1 because another byte follows: 82. The second byte holds bits 6 to 0, 0101100, with its high bit 0 because it is the last: 2c. Two bytes instead of eight.')
    f.title('300 as a SQLite varint')
    f.small(12, 38, '300 = 10 0101100 in binary: 9 bits, so 2 groups of 7', anchor='start', fill=INK, size=11)
    f.small(V_FLAG + V_CELL / 2, 58, 'more?', size=9)
    f.small(V_DATA + 3.5 * V_PITCH, 58, '7 bits of the number', size=9)
    f.small(214, 58, 'hex', size=9)
    f.small(240, 58, 'holds', anchor='start', size=9)
    for i, (b, hi, lo, flag) in enumerate(rows):
        y = V_TOP + i * V_ROW
        f.small(12, y + 14, f'byte {i + 1}', anchor='start', size=10)
        bits = f'{b:08b}'
        f.bit(V_FLAG, y, V_CELL, 20, bits[0], fill=RUST_SOFT if bits[0] == '1' else PAPER)
        for k in range(7):
            f.bit(V_DATA + k * V_PITCH, y, V_CELL, 20, bits[k + 1])
        f.mono(214, y + 15, f'{b:02x}', size=14, weight=600)
        f.small(240, y + 14, f'bits {hi}–{lo}', anchor='start', size=10)
    f.text(170, V_TOP + n * V_ROW + 16, '2 bytes instead of 8', anchor='middle', fill=GOAL, weight=600, size=13, halo=False)
    f.save(os.path.join(out, 'varint.svg'))


# ---------- stream.svg: the layout of stream.js at its last step ----------
# The varints at the start of a real table-leaf cell: 0f 82 2c 02 27.
CELL = [0x0f, 0x82, 0x2c, 0x02, 0x27]
S_W, S_PITCH, S_X0, S_TOP = 32, 35, 14, 52

def stream(out):
    vals, i = [], 0
    while i < len(CELL):
        v, n = sqlite_get(CELL, i)
        vals.append((i, n, v)); i += n
    assert [v for *_, v in vals] == [15, 300, 2, 39] and (39 - 13) // 2 == 13
    f = Pic(340, 168, 'The five bytes 0f 82 2c 02 27 at the start of a cell in a real SQLite file, read from left to right. 0f has its high bit 0, so it is a varint by itself: 15. 82 has its high bit 1, so the next byte belongs to it: 82 2c is 300. Then 02 is 2 and 27 is 39. Bytes whose high bit is 1 are marked "more"; the last byte of each varint is marked "end".')
    f.title('Reading 0f 82 2c 02 27 from left to right')
    for k, b in enumerate(CELL):
        x = S_X0 + k * S_PITCH
        more = b >= 0x80
        f.rect(x, S_TOP, S_W, 28, fill=RUST_SOFT if more else SOFT, stroke=MUTED, width=1)
        f.mono(x + S_W / 2, S_TOP + 19, f'{b:02x}', size=13)
        f.small(x + S_W / 2, S_TOP + 42, 'more' if more else 'end', fill=LINE if more else GOAL, size=9)
    for start, n, v in vals:
        x1 = S_X0 + start * S_PITCH
        x2 = S_X0 + (start + n - 1) * S_PITCH + S_W
        f.bracket(x1, x2, S_TOP + 50, col=INK)
        f.small((x1 + x2) / 2, S_TOP + 70, grouped(v), fill=INK, size=12, weight=600)
    x = S_X0 + 5 * S_PITCH + 4
    f.small(x, S_TOP + 19, 'then 13 bytes', anchor='start', size=10)
    f.small(x, S_TOP + 33, 'of text', anchor='start', size=10)
    f.small(12, 150, 'payload 15 bytes · row id 300 · header 2 bytes · type 39', anchor='start', fill=MUTED, size=10)
    f.save(os.path.join(out, 'stream.svg'))


# ---------- utf8.svg: the layout of utf8.js at its last step ----------
U_TOP, U_ROW, U_BITS, U_CELL, U_PITCH = 52, 20, 118, 14, 15
TEXT = 'Zoë ✓ 🙂'

def utf8_rows(s):
    """one row per byte: (character or None, code point or None, byte,
    number of marker bits, kind)"""
    rows = []
    for ch in s:
        bs = ch.encode('utf-8')
        n = len(bs)
        for k, b in enumerate(bs):
            if k == 0:
                marks = 1 if n == 1 else n + 1
                kind = 'ASCII' if n == 1 else f'lead, {n}'
                rows.append((ch, ord(ch), b, marks, kind))
            else:
                rows.append((None, None, b, 2, 'cont.'))
    return rows

def char_name(ch):
    return 'space' if ch == ' ' else ch

def utf8(out):
    rows = utf8_rows(TEXT)
    assert bytes(r[2] for r in rows) == bytes.fromhex('5a6fc3ab20e29c9320f09f9982')
    assert len(rows) == 13 and len(TEXT) == 7
    H = U_TOP + len(rows) * U_ROW + 40
    f = Pic(340, H, 'The text Zoë ✓ 🙂 in UTF-8: 7 characters, 13 bytes, one row per byte. Z, o and the spaces are one byte each, 0 then 7 bits. ë, U+00EB, is two bytes, c3 ab: a lead byte 110 then 5 bits, and a continuation byte 10 then 6 bits. ✓, U+2713, is three bytes, e2 9c 93, with lead 1110. 🙂, U+1F642, is four bytes, f0 9f 99 82, with lead 11110.')
    f.title('“Zoë ✓ 🙂” in UTF-8')
    f.small(24, 42, 'char', size=9)
    f.small(44, 42, 'code point', anchor='start', size=9)
    f.small(U_BITS + 4 * U_PITCH, 42, 'the byte’s bits', size=9)
    f.small(262, 42, 'hex', size=9)
    f.small(284, 42, 'kind', anchor='start', size=9)
    for i, (ch, cp, b, marks, kind) in enumerate(rows):
        y = U_TOP + i * U_ROW
        if ch is not None:
            if i: f.line(12, y - 2, 328, y - 2, col=RULE, width=0.8)
            f.text(24, y + 12, char_name(ch), anchor='middle', fill=INK, size=13 if ch != ' ' else 9, halo=False)
            f.mono(44, y + 12, f'U+{cp:04X}', size=10, fill=MUTED, anchor='start')
        bits = f'{b:08b}'
        for k in range(8):
            if k < marks:
                fill = BLUE_SOFT if kind == 'cont.' else RUST_SOFT
                f.bit(U_BITS + k * U_PITCH, y, U_CELL, 16, bits[k], fill=fill, size=9)
            else:
                f.bit(U_BITS + k * U_PITCH, y, U_CELL, 16, bits[k], size=9)
        f.mono(262, y + 12, f'{b:02x}', size=12, weight=600)
        f.small(284, y + 12, kind, anchor='start', fill=BLUE if kind == 'cont.' else (LINE if kind != 'ASCII' else MUTED), size=9)
    y = U_TOP + len(rows) * U_ROW + 10
    for x, fill, label in [(12, RUST_SOFT, 'length marker'), (114, BLUE_SOFT, 'continuation 10'), (230, SOFT, 'code-point bit 1')]:
        f.rect(x, y, 10, 10, fill=fill, stroke=RULE, width=0.8, rx=1.5)
        f.small(x + 14, y + 9, label, anchor='start', size=9)
    f.small(170, y + 28, '7 characters, 13 bytes', fill=INK, size=11, weight=600)
    f.save(os.path.join(out, 'utf8.svg'))


# ---------- ranges.svg: longer codes start with larger bytes ----------

RANGES = [
    (0x0000, 0x007F, 1, '0xxxxxxx', (0x00, 0x7f), 'Z'),
    (0x0080, 0x07FF, 2, '110xxxxx', (0xc2, 0xdf), 'ë'),
    (0x0800, 0xFFFF, 3, '1110xxxx', (0xe0, 0xef), '✓'),
    (0x10000, 0x10FFFF, 4, '11110xxx', (0xf0, 0xf4), '🙂'),
]
def ranges(out):
    for lo, hi, n, pat, (b0, b1), ex in RANGES:
        assert len(chr(lo).encode('utf-8')) == n == len(chr(hi).encode('utf-8')) == len(ex.encode('utf-8'))
        # surrogates (U+D800 to U+DFFF) cannot be encoded; skip past them
        firsts = [chr(c).encode('utf-8')[0] for c in range(lo, hi + 1) if not 0xd800 <= c <= 0xdfff]
        assert (min(firsts), max(firsts)) == (b0, b1)
    f = Pic(340, 276, 'The four lengths of UTF-8 in code-point order. U+0000 to U+007F: 1 byte, first byte 00 to 7f, such as Z = 5a. U+0080 to U+07FF: 2 bytes, first byte c2 to df, such as ë = c3 ab. U+0800 to U+FFFF: 3 bytes, first byte e0 to ef, such as ✓ = e2 9c 93. U+10000 to U+10FFFF: 4 bytes, first byte f0 to f4, such as 🙂 = f0 9f 99 82. Going down, both the code points and the first bytes grow.')
    f.title('Bigger code points, bigger first bytes')
    f.small(40, 42, 'code points', anchor='start', size=9)
    f.small(178, 42, 'first byte', anchor='start', size=9)
    f.small(250, 42, 'example', anchor='start', size=9)
    for r, (lo, hi, n, pat, (b0, b1), ex) in enumerate(RANGES):
        y = 52 + r * 50
        f.rect(36, y, 288, 40, fill=PAPER, stroke=RULE, width=1, rx=4)
        f.mono(42, y + 17, f'U+{lo:04X} – U+{hi:04X}', size=10, anchor='start')
        f.small(42, y + 32, f'{n} byte{"s" if n > 1 else ""}', anchor='start', fill=MUTED, size=10)
        f.mono(178, y + 17, f'{b0:02x} – {b1:02x}', size=11, anchor='start', fill=LINE if n > 1 else INK)
        f.mono(178, y + 32, pat, size=9, anchor='start', fill=MUTED)
        f.text(258, y + 17, ex, anchor='middle', fill=INK, size=13, halo=False)
        f.mono(274, y + 17, hx(ex.encode('utf-8')[:2]) + (' …' if n > 2 else ''), size=9, anchor='start', fill=MUTED)
    f.o.append(f'<defs><marker id="ranges-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{GOAL}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')
    f.o.append(f'<line x1="20" y1="56" x2="20" y2="242" stroke="{GOAL}" stroke-width="1.4" marker-end="url(#ranges-a)"/>')
    f.small(12, 266, 'Down the table the code point grows, and so does the first byte.', anchor='start', fill=INK, size=10)
    f.save(os.path.join(out, 'ranges.svg'))


# ---------- sorting.svg: the layout of sorting.js at its last step ----------
PAIRS = [('Zoë', 'Zo✓'), ('Zoé', 'Zoë'), ('Zoz', 'Zoë'), ('Zo✓', 'Zo🙂')]
C_X0, C_W, C_PITCH, C_A, C_B = 62, 30, 33, 50, 104

def first_difference(a, b):
    ab, bb = a.encode('utf-8'), b.encode('utf-8')
    for i in range(min(len(ab), len(bb))):
        if ab[i] != bb[i]: return i
    return min(len(ab), len(bb))

def spans(s):
    out, i = [], 0
    for ch in s:
        n = len(ch.encode('utf-8'))
        out.append((ch, i, n)); i += n
    return out

def sorting(out):
    for a, b in PAIRS:
        # Byte order and code-point order agree, and the first pair is "a < b".
        assert (a.encode('utf-8') < b.encode('utf-8')) == ([ord(c) for c in a] < [ord(c) for c in b]) == True
    a, b = PAIRS[0]
    ab, bb = a.encode('utf-8'), b.encode('utf-8')
    d = first_difference(a, b)
    assert (d, ab[d], bb[d]) == (2, 0xc3, 0xe2)
    f = Pic(340, 214, 'Comparing Zoë and Zo✓ byte by byte. Their bytes are 5a 6f c3 ab and 5a 6f e2 9c 93. The first two bytes are equal; the third differs, c3 against e2, so Zoë comes first. Comparing code points gives the same answer: ë is U+00EB and ✓ is U+2713.')
    f.title('Zoë against Zo✓, one byte at a time')
    for row, (s, bs, y, up) in enumerate([(a, ab, C_A, True), (b, bb, C_B, False)]):
        f.text(12, y + 18, s, fill=INK, size=13, halo=False)
        for i, byte in enumerate(bs):
            x = C_X0 + i * C_PITCH
            hit = i == d
            f.rect(x, y, C_W, 26, fill=(RUST_SOFT if hit else (SOFT if i < d else PAPER)), stroke=LINE if hit else MUTED, width=1.6 if hit else 1)
            f.mono(x + C_W / 2, y + 18, f'{byte:02x}', size=12, fill=INK if i <= d else MUTED)
        for ch, i, n in spans(s):
            x1 = C_X0 + i * C_PITCH; x2 = C_X0 + (i + n - 1) * C_PITCH + C_W
            if up:
                f.bracket(x1, x2, y - 4, down=False)
                f.text((x1 + x2) / 2, y - 12, ch, anchor='middle', fill=INK, size=11, halo=False)
            else:
                f.bracket(x1, x2, y + 30)
                f.text((x1 + x2) / 2, y + 50, ch, anchor='middle', fill=INK, size=11, halo=False)
    for i in range(d + 1):
        x = C_X0 + i * C_PITCH + C_W / 2
        f.text(x, 94, '=' if i < d else '&lt;', anchor='middle', fill=GOAL if i < d else LINE, size=13, weight=600, halo=False)
    f.text(170, 182, f'bytes: c3 &lt; e2, so Zoë &lt; Zo✓', anchor='middle', fill=INK, weight=600, size=12, halo=False)
    f.small(170, 200, 'code points: U+00EB &lt; U+2713, the same answer', fill=GOAL, size=11)
    f.save(os.path.join(out, 'sorting.svg'))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for draw in (sizes, prefix, varint, stream, utf8, ranges, sorting): draw(out)
    print('wrote 7 pictures to', out)
