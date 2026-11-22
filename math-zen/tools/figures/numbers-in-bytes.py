# The static pictures of the note "Numbers in Bytes: Binary, Two's Complement
# and Byte Order". Usage:
#   python3 tools/figures/numbers-in-bytes.py ../find-peace-in-math/notes/numbers-in-bytes/assets
# Writes byte.svg, range.svg, wheel.svg, extend.svg, order.svg, shifts.svg and
# pow2.svg. The last four are the versions without JavaScript of the movable
# pictures extend.js, order.js, shifts.js and pow2.js beside them, drawn with
# the same layout as the last step of each. Every number printed is computed
# here, and checked with assert, so the pictures cannot drift from the text.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
SOFT = '#dfeadf'      # a 1 bit: plot-goal mixed into white
RUST_SOFT = '#f4e1d9'  # a cell that matters: plot-rule mixed into white
# Tints for the four bytes of 3,051,000, most significant first: the same
# shades order.js and shifts.js use (plot-goal at 55, 38, 22 and 10 %).
TINTS = ['#93b3a2', '#b3c9bc', '#d2dfd6', '#ebf1ec']

def grouped(n): return f'{n:,}'.replace('-', '−')

class Pic(Figure):
    def rect(self, x, y, w, h, fill=PAPER, stroke=RULE, width=1, dash=None, rx=3):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"{d}/>')
    def mono(self, x, y, t, size=14, fill=INK, anchor='middle', weight=None):
        wt = f' font-weight="{weight}"' if weight else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{MONO}" font-size="{size}" fill="{fill}"{wt}>{t}</text>')
    def small(self, x, y, t, anchor='middle', fill=MUTED, size=10):
        self.text(x, y, t, anchor=anchor, fill=fill, halo=False, size=size)
    def line(self, x1, y1, x2, y2, col=MUTED, width=1.2, dash=None, arrow=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        a = f' marker-end="url(#{arrow})"' if arrow else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"{d}{a}/>')
    def path(self, d, col=MUTED, width=1.4, arrow=None, dash=None):
        a = f' marker-end="url(#{arrow})"' if arrow else ''
        ds = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{width}"{a}{ds}/>')
    def markers(self, *pairs):
        self.o.append('<defs>' + ''.join(
            f'<marker id="{i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">'
            f'<path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>'
            for i, c in pairs) + '</defs>')
    def bits(self, x0, y, bits, w, h, gap_every=8, gap=6, size=10, rings=()):
        """a row of bit cells, most significant first; 1 bits are shaded"""
        xs = []
        for i, b in enumerate(bits):
            x = x0 + i * w + (i // gap_every) * gap
            xs.append(x)
            ring = i in rings
            self.rect(x, y, w, h, fill=SOFT if b == '1' else PAPER, stroke=LINE if ring else RULE, width=1.8 if ring else 0.8, rx=1.5)
            self.mono(x + w / 2, y + h / 2 + size * 0.36, b, size=size, fill=INK if b == '1' else MUTED)
        return xs


def byte(out):
    v = 0x2e
    assert v == 46 and f'{v:08b}' == '00101110'
    f = Pic(340, 178, 'One byte, 0x2e: eight bits with their weights, two hexadecimal digits, and the number 46')
    f.title('One byte: 0010 1110 = 0x2e = 46')
    W, X0 = 34, 44
    for i, (b, wgt) in enumerate(zip(f'{v:08b}', [128, 64, 32, 16, 8, 4, 2, 1])):
        x = X0 + i * W + (i // 4) * 4
        f.small(x + W / 2, 46, str(wgt))
        f.rect(x + 2, 52, W - 4, 32, fill=SOFT if b == '1' else PAPER, stroke=RULE, rx=2)
        f.mono(x + W / 2, 73, b, size=16, fill=INK if b == '1' else MUTED)
    f.small(X0 - 8, 46, 'weight', anchor='end')
    # The two nibbles, each one hexadecimal digit.
    for k, (digit, value) in enumerate([('2', 2), ('e', 14)]):
        left = X0 + k * (4 * W + 4) + 2
        right = left + 4 * W - 4
        mid = (left + right) / 2
        f.path(f'M{left} 92 V98 H{right} V92 M{mid} 98 V104', col=MUTED, width=1)
        f.mono(mid, 126, digit, size=22, fill=GOAL, weight=600)
        f.small(mid, 142, f'{"0010" if k == 0 else "1110"} = {value}')
    f.small(170, 166, '32 + 8 + 4 + 2 = 46 = 2 × 16 + 14', fill=INK, size=12)
    f.save(os.path.join(out, 'byte.svg'))


def range_(out):
    f = Pic(340, 252, 'All bits set in fields of 1 to 4 bytes, with the largest value each can hold, 2 to the power 8n, minus 1; then 65,536, which needs a third byte')
    f.title('The largest value of n bytes: 2<tspan dy="-5" font-size="9">8n</tspan><tspan dy="5"> − 1</tspan>')
    W, H = 34, 24
    for row, n in enumerate([1, 2, 3, 4]):
        y = 38 + row * 34
        top = 2 ** (8 * n) - 1
        f.small(12, y + 16, f'{n} byte{"s" if n > 1 else ""}', anchor='start', fill=INK, size=11)
        for i in range(n):
            f.rect(62 + i * (W + 3), y, W, H, fill=SOFT)
            f.mono(62 + i * (W + 3) + W / 2, y + 16, 'ff', size=12)
        f.small(328, y + 16, grouped(top), anchor='end', fill=INK, size=12)
    assert 2 ** 16 - 1 == 65535 and (2 ** 16).to_bytes(3, 'big') == bytes([1, 0, 0])
    y = 186
    f.line(12, y - 16, 328, y - 16, col=RULE, width=1)
    f.small(12, y + 16, '65,536', anchor='start', fill=LINE, size=11)
    for i, (hx, extra) in enumerate([('01', True), ('00', False), ('00', False)]):
        f.rect(62 + i * (W + 3), y, W, H, fill=RUST_SOFT if extra else PAPER, stroke=LINE if extra else RULE)
        f.mono(62 + i * (W + 3) + W / 2, y + 16, hx, size=12)
    f.small(170, y + 44, 'One more than ff ff needs a third byte, so the', size=11)
    f.small(170, y + 59, '2-byte page-size field stores 65,536 as 1.', size=11)
    f.save(os.path.join(out, 'range.svg'))


def wheel(out):
    f = Pic(340, 300, 'Four bits on a wheel of 16 stops. Outside, each bit pattern; inside, what it means as a signed number: 0 to 7 on the right half, then -8 to -1. Adding 1 to 0111 gives 1000, which is -8; adding 1 to 1111 gives 0000.')
    f.title('Four bits on a wheel')
    cx, cy, r = 170, 165, 96
    f.o.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{RULE}" stroke-width="10"/>')
    # Clockwise from the top: 0000 at twelve o'clock.
    for k in range(16):
        a = 2 * math.pi * k / 16
        sx, sy = math.sin(a), -math.cos(a)
        signed = k - 16 if k >= 8 else k
        neg = signed < 0
        f.o.append(f'<circle cx="{cx + r * sx:.1f}" cy="{cy + r * sy:.1f}" r="4" fill="{LINE if neg else GOAL}" stroke="{PAPER}" stroke-width="1.5"/>')
        f.mono(cx + (r + 26) * sx, cy + (r + 26) * sy + 4, f'{k:04b}', size=11, fill=INK)
        f.mono(cx + (r - 22) * sx, cy + (r - 22) * sy + 5, grouped(signed), size=13, fill=LINE if neg else GOAL, weight=600)
    # The two seams, where the top bit changes, each with its sum inside the ring.
    for k, note in [(7.5, '7 + 1 = −8'), (15.5, '−1 + 1 = 0')]:
        a = 2 * math.pi * k / 16
        sx, sy = math.sin(a), -math.cos(a)
        f.line(cx + (r - 10) * sx, cy + (r - 10) * sy, cx + (r + 10) * sx, cy + (r + 10) * sy, col=INK, width=1.6)
        f.small(cx + 46 * sx, cy + 46 * sy + 4, note, fill=INK, size=10)
    f.small(cx, cy - 2, 'top bit 0', fill=GOAL, size=11)
    f.small(cx, cy + 12, 'top bit 1', fill=LINE, size=11)
    f.save(os.path.join(out, 'wheel.svg'))


# extend.svg: the layout of extend.js at its last step.
EX_W, EX_GAP, EX_X0 = 9, 6, 17
def ex_group_x(g): return EX_X0 + g * (8 * EX_W + EX_GAP)
def extend(out):
    raw = [0xfe, 0x79, 0x60]
    u = raw[0] << 16 | raw[1] << 8 | raw[2]
    v = u - (1 << 24) if u & 0x800000 else u
    assert u == 16_677_216 and v == -100_000
    full = (v & 0xffffffff)
    assert full == 0xfffe7960
    f = Pic(340, 222, 'Sign-extending the three bytes fe 79 60 to 32 bits. Read into the low three bytes, they give 16,677,216. Bit 23, the top bit of the three bytes, is 1, so it is copied into bits 24 to 31, which makes the top byte ff. The 32-bit value ff fe 79 60 is -100,000.')
    f.markers(('ex-a', LINE))
    f.title('Sign-extending fe 79 60 to 32 bits')
    f.small(ex_group_x(1), 36, 'three bytes from a record', anchor='start')
    for g, b in enumerate(raw, start=1):
        x = ex_group_x(g)
        f.rect(x + 6, 42, 8 * EX_W - 12, 24, fill=PAPER, stroke=MUTED)
        f.mono(x + 4 * EX_W, 59, f'{b:02x}', size=13)
    for g in range(4):
        f.mono(ex_group_x(g) + 4 * EX_W, 92, f'{(full >> (24 - 8 * g)) & 0xff:02x}', size=14, fill=LINE if g == 0 else INK, weight=600 if g == 0 else None)
    bits = f'{full:032b}'
    f.bits(EX_X0, 100, bits, EX_W, 20, gap=EX_GAP, size=9, rings=(8,))
    for i, lab in [(0, '31'), (7, '24'), (8, '23'), (31, '0')]:
        f.small(EX_X0 + i * EX_W + (i // 8) * EX_GAP + EX_W / 2, 131, lab, size=9)
    # Bit 23 is copied up into bits 24 to 31.
    b23 = EX_X0 + 8 * EX_W + EX_GAP + EX_W / 2
    f.path(f'M{b23} 136 C{b23} 158 {ex_group_x(0) + 4 * EX_W} 160 {ex_group_x(0) + 4 * EX_W} 138', col=LINE, arrow='ex-a')
    f.small(12, 168, 'copy bit 23 into bits 24–31', fill=LINE, anchor='start')
    f.text(170, 192, f'as int32_t: {grouped(v)}', anchor='middle', fill=INK, weight=600, size=15, halo=False)
    f.mono(170, 212, 'in 8 bytes: ff ff ff ff ff fe 79 60', size=11, fill=MUTED)
    assert (v & (2 ** 64 - 1)) == 0xfffffffffffe7960
    f.save(os.path.join(out, 'extend.svg'))


# order.svg and shifts.svg share the four bytes of the SQLite version number.
VERSION = [0x00, 0x2e, 0x8d, 0xf8]
TILE_W, TILE_H = 56, 30
TILE_X = [37 + i * (TILE_W + 14) for i in range(4)]

def order(out):
    big = int.from_bytes(bytes(VERSION), 'big')
    little = int.from_bytes(bytes(VERSION), 'little')
    assert big == 3_051_000 and little == 4_170_001_920
    f = Pic(340, 280, 'The number 3,051,000 is 00 2e 8d f8 in hexadecimal, most significant byte first. Big-endian, as SQLite writes it, puts 00 at offset 96 and f8 at offset 99. Little-endian, as an x86 or Apple silicon processor keeps it in memory, puts f8 first and 00 last.')
    f.title('3,051,000 = 0x002e8df8 in four bytes')
    f.small(TILE_X[0], 42, 'most significant', anchor='start')
    f.small(TILE_X[3] + TILE_W, 42, 'least significant', anchor='end')
    for i, b in enumerate(VERSION):
        f.rect(TILE_X[i], 48, TILE_W, TILE_H, fill=TINTS[i], stroke=MUTED)
        f.mono(TILE_X[i] + TILE_W / 2, 68, f'{b:02x}', size=15)
        f.small(TILE_X[i] + TILE_W / 2, 94, ['× 2<tspan dy="-4" font-size="8">24</tspan>', '× 2<tspan dy="-4" font-size="8">16</tspan>', '× 2<tspan dy="-4" font-size="8">8</tspan>', '× 1'][i])
    for row, (name, seq) in enumerate([
        ('Big-endian, as in a SQLite file', VERSION),
        ('Little-endian, as in the memory of a Mac or PC', VERSION[::-1]),
    ]):
        y = 132 + row * 78
        f.small(12, y - 8, name, anchor='start', fill=INK, size=11)
        for i, b in enumerate(seq):
            tint = TINTS[VERSION.index(b)]
            f.rect(TILE_X[i], y, TILE_W, TILE_H, fill=tint, stroke=MUTED)
            f.mono(TILE_X[i] + TILE_W / 2, y + 20, f'{b:02x}', size=15)
            f.small(TILE_X[i] + TILE_W / 2, y + 44, f'offset {96 + i}', size=9)
    f.save(os.path.join(out, 'order.svg'))


def shifts(out):
    v = 0
    for i, b in enumerate(VERSION): v |= b << (24 - 8 * i)
    assert v == 3_051_000
    f = Pic(340, 240, 'The four bytes p[0] to p[3], 00 2e 8d f8, each shifted left by 24, 16, 8 and 0 bits into its own byte of a 32-bit number v. Together they make 0x002e8df8 = 3,051,000.')
    f.markers(('sh-a', MUTED))
    f.title('Reading p[0..3] with shifts')
    for i, b in enumerate(VERSION):
        x = TILE_X[i]
        f.small(x + TILE_W / 2, 44, f'p[{i}]', fill=INK, size=11)
        f.rect(x, 50, TILE_W, TILE_H, fill=TINTS[i], stroke=MUTED)
        f.mono(x + TILE_W / 2, 70, f'{b:02x}', size=15)
        f.line(x + TILE_W / 2, 84, x + TILE_W / 2, 144, arrow='sh-a')
        f.mono(x + TILE_W / 2 + 5, 118, f'&lt;&lt; {24 - 8 * i}', size=11, fill=GOAL, anchor='start')
        f.small(x + TILE_W / 2, 162, ['bits 31–24', '23–16', '15–8', '7–0'][i], size=9)
        f.rect(x, 168, TILE_W, TILE_H, fill=TINTS[i], stroke=MUTED)
        f.mono(x + TILE_W / 2, 188, f'{b:02x}', size=15)
    f.mono(170, 226, f'v = 0x{v:08x} = {grouped(v)}', size=13, fill=INK, weight=600)
    f.save(os.path.join(out, 'shifts.svg'))


# pow2.svg: the layout of pow2.js at its last step, for two values.
P_W, P_H, P_X0 = 14, 24, 92
def pow2(out):
    f = Pic(340, 380, 'The power-of-two test on 16 bits. For x = 4,096 the only 1 is bit 12; x - 1 = 4,095 has bits 0 to 11 set; their AND is 0, so 4,096 is a power of two. For x = 6,144, bits 12 and 11 are set; x - 1 = 6,143 keeps bit 12; the AND is 4,096, not 0, so 6,144 is not a power of two.')
    for block, x in enumerate([4096, 6144]):
        top = block * 192
        a = x & (x - 1)
        yes = x != 0 and a == 0
        f.title(f'Is {grouped(x)} a power of two?', y=top + 20)
        low = (x & -x).bit_length() - 1
        for row, (name, val) in enumerate([('x', x), ('x − 1', x - 1), ('x &amp; (x − 1)', a)]):
            y = top + 36 + row * 40
            f.mono(12, y + 11, name, size=11, anchor='start')
            f.small(12, y + 25, grouped(val), anchor='start', size=10)
            f.bits(P_X0, y, f'{val:016b}', P_W, P_H, size=11, rings=(15 - low,) if row < 2 else ())
        f.line(P_X0, top + 108, P_X0 + 16 * P_W + 6, top + 108, col=INK, width=1)
        f.small(P_X0 + (15 - low) * P_W + (0 if low >= 8 else 6) + P_W / 2, top + 33, f'bit {low}', fill=LINE, size=9)
        f.text(170, top + 172, ('x ≠ 0 and the AND is 0: a power of two' if yes else f'the AND is {grouped(a)}, not 0: not a power of two'), anchor='middle', fill=GOAL if yes else LINE, weight=600, size=12, halo=False)
        assert yes == (x & (x - 1) == 0 and x != 0) and (x == 4096) == yes
    f.save(os.path.join(out, 'pow2.svg'))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for draw in (byte, range_, wheel, extend, order, shifts, pow2): draw(out)
    print('wrote 7 pictures to', out)
