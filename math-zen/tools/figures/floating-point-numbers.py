# The static pictures of the note "Floating-Point Numbers". Usage:
#   python3 tools/figures/floating-point-numbers.py ../find-peace-in-math/notes/floating-point-numbers/assets
# Writes layout.svg, numberline.svg, integers.svg, rounding.svg, printing.svg,
# roundtrip.svg, sqlite.svg, special.svg and compare.svg. The first three of
# them with a .js beside them (layout, numberline, printing) are the versions
# without JavaScript of the movable pictures, drawn like their last step.
# It also writes the table of printed digits into printing.js, between the
# DATA markers, so that the movable picture shows the same strings as C.
# Every number printed is computed here, with Python's correctly rounded
# formatting (the same digits as C's printf on macOS) and exact Decimal
# arithmetic, and checked with assert where the text quotes it.
import json, math, os, re, struct, sys
from decimal import Decimal, getcontext
getcontext().prec = 60
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, GOAL, LINE, PAPER

MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
BLUE = '#3275b4'                       # --color-plot-blue
SIGN, EXP, FRAC = LINE, BLUE, GOAL      # the three parts of a double
TINT = {SIGN: '#f4e1d9', EXP: '#dde8f4', FRAC: '#dfeadf'}
W = 360                                 # every picture: 12 units is at least 10 px at 375 px

def sup(n): return '^' + str(n).replace('-', '−')   # 2^52: no superscript glyphs, which draw too small
def grouped(n): return f'{n:,}'
def bits_of(x): return struct.unpack('>Q', struct.pack('>d', x))[0]
def be_bytes(x): return struct.pack('>d', x)

def exact_text(x, maxsig=26):
    """The exact decimal value of a double, cut (not rounded) after maxsig
    significant digits, with an ellipsis when digits were cut. layout.js
    has the same function."""
    if x == 0: return '0'
    d = Decimal(abs(x))
    sign = '-' if x < 0 else ''
    t = d.as_tuple()
    digits = ''.join(map(str, t.digits)).rstrip('0') or '0'
    e10 = d.adjusted()
    cut = len(digits) > maxsig
    ds = digits[:maxsig]
    dots = '…' if cut else ''
    if -5 <= e10 < 21:
        if e10 >= 0:
            ip = ds[:e10 + 1].ljust(e10 + 1, '0')
            fp = ds[e10 + 1:]
            return sign + ip + ('.' + fp if fp else '') + dots
        return sign + '0.' + '0' * (-e10 - 1) + ds + dots
    return sign + ds[0] + ('.' + ds[1:] if len(ds) > 1 else '') + dots + f'e{"+" if e10 >= 0 else "-"}{abs(e10)}'

def shortest(x):
    r = repr(x)
    return r[:-2] if r.endswith('.0') else r

class Pic(Figure):
    def __init__(self, h, title):
        super().__init__(W, h, title)
    def rect(self, x, y, w, h, fill=PAPER, stroke=RULE, width=1, dash=None, rx=3):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"{d}/>')
    def mono(self, x, y, t, size=12, fill=INK, anchor='middle', weight=None):
        wt = f' font-weight="{weight}"' if weight else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{MONO}" font-size="{size}" fill="{fill}"{wt}>{t}</text>')
    def say(self, x, y, t, anchor='start', fill=MUTED, size=12, weight=None):
        self.text(x, y, t, anchor=anchor, fill=fill, halo=False, size=size, weight=weight)
    def line(self, x1, y1, x2, y2, col=MUTED, width=1.2, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"{d}/>')
    def dot(self, x, y, r=4, fill=INK, stroke=INK, width=1.2):
        self.o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')
    def bracket(self, x1, x2, y, col=MUTED):
        self.o.append(f'<path d="M{x1:.1f} {y + 5:.1f}V{y:.1f}H{x2:.1f}V{y + 5:.1f}" fill="none" stroke="{col}" stroke-width="1.2"/>')


# 1. layout.svg: the last step of layout.js, for 0.1.
def parts(x):
    u = bits_of(x)
    return u >> 63, (u >> 52) & 0x7ff, u & ((1 << 52) - 1)

def layout(out, x=0.1):
    s, e, f = parts(x)
    assert be_bytes(0.1).hex() == '3fb999999999999a' and (s, e) == (0, 1019)
    m = Decimal((2 ** 52 + f) * 5 ** 52).scaleb(-52)   # exact: 1 + f/2^52
    p = Pic(318, 'The 8 bytes of 0.1, 3f b9 99 99 99 99 99 9a, as SQLite stores them; the 64 bits coloured by part: sign 0, exponent 01111111011 = 1019, fraction; and the value rebuilt: 1019 - 1023 = -4, 1 + f/2^52 = 1.6000000000000000888..., times 2^-4 = 0.1000000000000000055511151...')
    p.title('The 8 bytes of 0.1')
    p.say(16, 40, 'as SQLite stores them, most significant first')
    for i, b in enumerate(be_bytes(x)):
        bx = 16 + i * 42
        p.rect(bx, 47, 36, 26, fill=PAPER, stroke=MUTED)
        p.mono(bx + 18, 65, f'{b:02x}', size=14)
    lx = 16
    for col, name in [(SIGN, 'sign'), (EXP, 'exponent'), (FRAC, 'fraction')]:
        p.rect(lx, 88, 11, 11, fill=TINT[col], stroke=col, rx=2)
        p.say(lx + 16, 98, name, fill=col)
        lx += 16 + {'sign': 34, 'exponent': 64, 'fraction': 60}[name]
    bits = f'{bits_of(x):064b}'
    for i, b in enumerate(bits):
        row, c = divmod(i, 16)
        bx = 24 + c * 19 + (8 if c >= 8 else 0)
        by = 108 + row * 26
        col = SIGN if i == 0 else EXP if i < 12 else FRAC
        p.rect(bx, by, 18, 21, fill=TINT[col], stroke=col, width=0.8, rx=1.5)
        p.mono(bx + 9, by + 15, b, size=12, fill=INK if b == '1' else MUTED)
    y = 228
    p.say(16, y, f'sign {s}: the number is {"negative" if s else "positive"}', fill=SIGN)
    p.say(16, y + 19, f'exponent {e:011b} = {e}; {e} − 1023 = {e - 1023}'.replace('-', '−'), fill=EXP)
    p.say(16, y + 38, f'fraction: 1 + f / 2{sup(52)} = {exact_text_dec(m)}', fill=FRAC)
    p.say(16, y + 63, f'value = {"−" if s else "+"} {exact_text_dec(m, 20)} × 2{sup(e - 1023)}', fill=INK, weight=600, size=13)
    p.mono(16, y + 82, f'= {exact_text(x)}', size=12, anchor='start')
    assert exact_text(x) == '0.10000000000000000555111512…'
    p.save(os.path.join(out, 'layout.svg'))

def exact_text_dec(d, maxsig=26):
    """exact_text for a Decimal in [1, 2), the significand 1 + f/2^52."""
    digits = ''.join(map(str, d.as_tuple().digits)).rstrip('0')
    cut = len(digits) > maxsig
    ds = digits[:maxsig]
    return ds[0] + ('.' + ds[1:] if len(ds) > 1 else '') + ('…' if cut else '')


# 2. numberline.svg: numberline.js at its fourth step, R = 32. A toy format
# with 3 fraction bits: the values 2^i (1 + m/8), m = 0..7, i = -4..4, and 32.
NL_X0, NL_X1, NL_Y = 18, 342, 112
def numberline(out, R=32):
    vals = sorted({2.0 ** i * (1 + m / 8) for i in range(-4, 5) for m in range(8)} | {32.0})
    gaps = {i: 2.0 ** (i - 3) for i in range(-4, 5)}
    assert gaps[3] == 1 and gaps[4] == 2 and all(float(n) not in vals for n in range(17, 32, 2))
    assert [v for v in vals if 8 <= v < 16] == [float(n) for n in range(8, 16)]
    x = lambda v: NL_X0 + v / R * (NL_X1 - NL_X0)
    p = Pic(214, 'A toy floating-point format with 3 fraction bits, on a true number line from 0 to 32. It holds 8 values in each power of two: from 8 to 16 they are 1 apart, the integers 8 to 15; from 16 to 32 they are 2 apart, so the odd integers 17 to 31, drawn as open dots, have no value. Below 8 the values crowd towards 0, each power of two half as wide as the next.')
    p.title(f'A toy format with 3 fraction bits, 0 to {R}')
    p.line(NL_X0 - 6, NL_Y, NL_X1 + 6, NL_Y, col=MUTED, width=1.2)
    for (a, b, label) in [(R / 4, R / 2, 'gap 1'), (R / 2, R, 'gap 2')]:
        p.bracket(x(a) + 2, x(b) - 2, NL_Y - 26)
        p.say((x(a) + x(b)) / 2, NL_Y - 32, label, anchor='middle', fill=GOAL, size=13)
    for n in range(17, 32, 2):
        p.dot(x(n), NL_Y, r=3.2, fill=PAPER, stroke=LINE, width=1.4)
    for v in vals:
        p.dot(x(v), NL_Y, r=3.2, fill=GOAL, stroke=GOAL, width=1)
    for q in range(5):
        p.line(x(R * q / 4), NL_Y + 5, x(R * q / 4), NL_Y + 9, col=MUTED, width=1.2)
        p.say(x(R * q / 4), NL_Y + 25, f'{R * q // 4}', anchor='middle')
    p.say(180, NL_Y + 50, f'8 values from {R // 4} to {R // 2}, 8 from {R // 2} to {R}', anchor='middle')
    p.dot(28, NL_Y + 82, r=4, fill=GOAL, stroke=GOAL)
    p.say(38, NL_Y + 86, 'a value')
    p.dot(118, NL_Y + 82, r=3.5, fill=PAPER, stroke=LINE, width=1.4)
    p.say(128, NL_Y + 86, 'an integer with no value')
    p.save(os.path.join(out, 'numberline.svg'))
    # The real doubles behave the same at 2^53, which numberline.js shows last.
    assert math.ulp(2.0 ** 53) == 2 and math.ulp(2.0 ** 53 - 1) == 1


# 3. integers.svg: integers near 2^52, 2^53 and 2^54.
def integers(out):
    p = Pic(262, 'Integers from 4 below to 4 above 2^52, 2^53 and 2^54. Filled dots are doubles, open dots integers with no double. Near 2^52 every integer is a double. Near 2^53 every integer up to 2^53 is, and above it only the even ones. Near 2^54 only the even integers below 2^54 are doubles, and only the multiples of 4 above it.')
    p.title('Which integers are doubles?')
    X = lambda off: 40 + (off + 4) * 35
    for r, k in enumerate((52, 53, 54)):
        y = 70 + r * 66
        base = 2 ** k
        p.say(16, y - 24, f'near 2{sup(k)} = {grouped(base)}', fill=INK)
        p.line(X(-4) - 12, y, X(4) + 12, y, col=RULE, width=1.2)
        for off in range(-4, 5):
            n = base + off
            is_double = int(float(n)) == n
            if is_double: p.dot(X(off), y, r=4.5, fill=GOAL, stroke=GOAL)
            else: p.dot(X(off), y, r=4, fill=PAPER, stroke=LINE, width=1.4)
            p.say(X(off), y + 20, f'{off:+d}'.replace('+0', '0').replace('-', '−'), anchor='middle')
        assert all(int(float(base + o)) == base + o for o in range(-4, 5)) == (k == 52)
    assert int(float(2 ** 53 + 1)) == 2 ** 53
    p.say(16, 252, 'Filled: a double. Open: no double; the integer rounds.', fill=MUTED)
    p.save(os.path.join(out, 'integers.svg'))


# 4. rounding.svg: 0.1 between its two neighbours, and the tie in 0.1 + 0.2.
def rounding(out):
    from fractions import Fraction as F
    lo1 = math.nextafter(0.1, 0)
    hi2 = 0.1 + 0.2
    assert hi2 == math.nextafter(0.3, 1)
    s = F(0.1) + F(0.2)
    assert s - F(0.3) == F(hi2) - s == F(1, 2 ** 55)
    assert exact_text(lo1, 20) == '0.099999999999999991673…' and exact_text(0.1, 20) == '0.10000000000000000555…'
    p = Pic(298, 'Top: the decimal 0.1 lies between two neighbouring doubles, 0.099999999999999991673... and 0.10000000000000000555...; it is stored as the nearer one, the upper. Bottom: the exact sum of the stored 0.1 and 0.2, 0.30000000000000001665..., lies exactly halfway between the double that 0.3 becomes, 0.29999999999999998889..., and the next one, 0.30000000000000004440...; the tie goes to the upper one, whose last bit is 0.')
    p.title('Decimals fall between doubles')
    a, b = 40, 320
    for r in range(2):
        y = 78 + r * 132
        p.line(a - 14, y, b + 14, y, col=MUTED)
        p.dot(a, y, r=4.5, fill=GOAL, stroke=GOAL)
        p.dot(b, y, r=4.5, fill=GOAL, stroke=GOAL)
    # Row 1: 0.1 is 0.0555... of the way from the upper double, as a share of the gap.
    lo, hi = F(lo1), F(0.1)
    t = float((F(1, 10) - lo) / (hi - lo))
    y = 78
    xm = a + t * (b - a)
    p.line(xm, y - 14, xm, y + 14, col=LINE, width=2)
    p.say(xm, y - 20, 'the decimal 0.1', anchor='middle', fill=LINE)
    p.mono(a - 14, y + 24, exact_text(lo1, 20), anchor='start')
    p.mono(b + 14, y + 42, exact_text(0.1, 20), anchor='end', fill=GOAL, weight=600)
    p.say(b + 14, y + 60, 'stored: the nearer double', anchor='end', fill=GOAL)
    assert abs(t - 0.6) < 0.01
    # Row 2: the exact sum sits halfway.
    y = 210
    xm = (a + b) / 2
    p.line(xm, y - 14, xm, y + 14, col=LINE, width=2)
    p.say(xm, y - 36, 'exact sum of the stored 0.1 and 0.2:', anchor='middle', fill=LINE)
    total = Decimal(s.numerator) / Decimal(s.denominator)   # exact: the denominator is 2^55 and the context has 60 digits
    p.mono(xm, y - 20, ('%s…' % str(total)[:22]), anchor='middle', fill=LINE)
    assert str(total) == '0.3000000000000000166533453693773481063544750213623046875'
    p.mono(a - 14, y + 24, exact_text(0.3, 20), anchor='start')
    p.say(a - 14, y + 42, '0.3 is stored as this', anchor='start')
    p.mono(b + 14, y + 60, exact_text(hi2, 20), anchor='end', fill=GOAL, weight=600)
    p.say(b + 14, y + 76, '0.1 + 0.2 gives this', anchor='end', fill=GOAL)
    assert exact_text(0.3, 20) == '0.29999999999999998889…' and exact_text(hi2, 20) == '0.30000000000000004440…'
    p.save(os.path.join(out, 'rounding.svg'))


# 5. printing.svg and the table in printing.js.
PRESETS = [
    ('0.1', 0.1),
    ('0.1 + 0.2', 0.1 + 0.2),
    ('1.0 / 3', 1.0 / 3),
    ('2^53', 2.0 ** 53),
    ('123456789012345678.0', 123456789012345678.0),
    ('1e100', 1e100),
]
def printing_rows(x):
    rows = []
    for name, text in [('%.15g', '%.15g' % x), ('%.17g', '%.17g' % x), ('%.20g', '%.20g' % x), ('shortest', shortest(x))]:
        back = float(text)
        rows.append({'name': name, 'text': text, 'same': back == x, 'back': shortest(back)})
    return rows

def printing_data():
    return [{'label': lab, 'exact': exact_text(x, 30), 'rows': printing_rows(x)} for lab, x in PRESETS]

def printing(out):
    data = printing_data()
    # The strings the note quotes.
    one = {r['name']: r for r in data[1]['rows']}
    assert one['%.15g']['text'] == '0.3' and not one['%.15g']['same']
    assert one['%.17g']['text'] == '0.30000000000000004' and one['%.17g']['same']
    assert one['%.20g']['text'] == '0.30000000000000004441'
    big = {r['name']: r for r in data[3]['rows']}
    assert big['%.15g']['text'] == '9.00719925474099e+15' and big['%.15g']['back'] == '9007199254740990'
    js = os.path.join(out, 'printing.js')
    src = open(js).read()
    block = '// DATA:start\nconst DATA = ' + json.dumps(data, ensure_ascii=False) + ';\n// DATA:end'
    new = re.sub(r'// DATA:start\n.*?\n// DATA:end', lambda _: block, src, flags=re.S)
    if new != src: open(js, 'w').write(new)

    d = data[1]
    p = Pic(262, 'The double that 0.1 + 0.2 gives, whose exact value starts 0.300000000000000044408920985006..., printed four ways and read back. %.15g gives 0.3, which reads back as another double, 0.3. %.17g gives 0.30000000000000004, %.20g gives 0.30000000000000004441 and the shortest form is 0.30000000000000004; all three read back as the same double.')
    p.title('Printing the double 0.1 + 0.2')
    p.say(16, 42, 'stored, exactly:')
    p.mono(16, 60, d['exact'], anchor='start')
    for i, r in enumerate(d['rows']):
        y = 96 + i * 42
        p.mono(16, y, r['name'], anchor='start', fill=MUTED)
        p.mono(96, y, r['text'], anchor='start', fill=INK, weight=600)
        if r['same']:
            p.say(96, y + 18, 'reads back as the same double ✓', fill=GOAL)
        else:
            p.say(96, y + 18, f'reads back as another double, {r["back"]} ✗', fill=LINE)
    p.save(os.path.join(out, 'printing.svg'))


# 6. roundtrip.svg: the two directions.
def roundtrip(out):
    t16 = '9007199254740993'
    assert '%.16g' % float(t16) == '9007199254740992'
    d16 = '%.16g' % (0.1 + 0.2)
    assert d16 == '0.3' and float(d16) != 0.1 + 0.2
    p = Pic(274, 'Two round trips. Text, double, text: any decimal of 15 significant digits comes back the same; 16 digits can fail, as 9007199254740993 becomes the double 9007199254740992. Double, text, double: 17 significant digits always give the same double back; 16 can fail, as the double 0.1 + 0.2 printed with %.16g is 0.3, which reads back as another double.')
    p.title('Two round trips')
    for r, (head, ok, bad) in enumerate([
        ('text → double → text', '15 digits always come back', [('9007199254740993', 'text, 16 digits'), ('9007199254740992', 'the nearest double'), ('9007199254740992', 'printed with %.16g: changed')]),
        ('double → text → double', '17 digits always come back', [('0.30000000000000004', 'the double 0.1 + 0.2'), ('0.3', 'printed with %.16g'), ('0.29999999999999998…', 'read back: another double')]),
    ]):
        y0 = 46 + r * 116
        p.say(16, y0, head, fill=INK, weight=600, size=13)
        p.say(16, y0 + 19, ok, fill=GOAL)
        for i, (val, note) in enumerate(bad):
            y = y0 + 42 + i * 22
            p.mono(16, y, val, anchor='start', fill=LINE if i == 2 else INK)
            p.say(344, y, note, anchor='end')
    assert exact_text(0.3, 17) == '0.29999999999999998…'
    p.save(os.path.join(out, 'roundtrip.svg'))


# 7. sqlite.svg: C's %.15g against what sqlite3 prints in list mode, %!.15g.
SQLITE_LIST = [  # (SQL, C %.15g, sqlite3 3.51.0 list mode, measured)
    ('100.0', '100', '100.0'),
    ('1e14', '100000000000000', '100000000000000.0'),
    ('1e15', '1e+15', '1.0e+15'),
    ('1e100', '1e+100', '1.0e+100'),
    ('0.1', '0.1', '0.1'),
    ('-0.0', '-0', '0.0'),
    ('1e999', 'inf', 'Inf'),
]
def sqlite(out):
    for sql, c, _ in SQLITE_LIST:
        assert '%.15g' % float(sql) == c, sql
    p = Pic(232, 'The same doubles printed by C with %.15g and by sqlite3 in list mode, which uses SQLite\'s own %!.15g. 100.0: 100 and 100.0. 1e14: 100000000000000 and 100000000000000.0. 1e15: 1e+15 and 1.0e+15. 1e100: 1e+100 and 1.0e+100. 0.1: 0.1 both. -0.0: -0 and 0.0. 1e999, infinity: inf and Inf.')
    p.title('The same digits, two printers')
    p.say(16, 44, 'SQL', fill=MUTED)
    p.say(88, 44, 'C: %.15g', fill=MUTED)
    p.say(214, 44, 'sqlite3: %!.15g', fill=MUTED)
    p.line(16, 52, 344, 52, col=RULE, width=1)
    for i, (sql, c, s) in enumerate(SQLITE_LIST):
        y = 72 + i * 23
        p.mono(16, y, sql, anchor='start', fill=MUTED)
        p.mono(88, y, c, anchor='start')
        p.mono(214, y, s, anchor='start', fill=GOAL if s != c else INK, weight=600 if s != c else None)
    p.save(os.path.join(out, 'sqlite.svg'))


# 8. special.svg: the bit patterns of the special values.
def special(out):
    rows = [('+0', 0.0), ('−0', -0.0), ('+Inf', math.inf), ('−Inf', -math.inf), ('NaN', math.nan), ('smallest', 5e-324)]
    p = Pic(274, 'The special values by their bits. +0: all 64 bits 0. -0: only the sign bit 1. +Inf: exponent all ones, fraction 0; -Inf the same with sign 1. NaN: exponent all ones and a fraction that is not 0, here 1 followed by 51 zeros. The smallest subnormal: exponent all zeros, fraction 0...01, 2^-1074.')
    p.title('Special values')
    p.say(84, 42, 'sign', fill=SIGN, anchor='middle')
    p.say(152, 42, 'exponent', fill=EXP, anchor='middle')
    p.say(272, 42, 'fraction', fill=FRAC, anchor='middle')
    for i, (name, x) in enumerate(rows):
        y = 52 + i * 34
        s, e, f = parts(x)
        p.say(16, y + 16, name, fill=INK)
        p.rect(76, y, 16, 22, fill=TINT[SIGN], stroke=SIGN, width=0.8, rx=1.5)
        p.mono(84, y + 15.5, str(s))
        p.rect(98, y, 108, 22, fill=TINT[EXP], stroke=EXP, width=0.8, rx=1.5)
        p.mono(152, y + 15.5, f'{e:011b}', size=12)
        p.rect(212, y, 132, 22, fill=TINT[FRAC], stroke=FRAC, width=0.8, rx=1.5)
        fb = f'{f:052b}'
        p.mono(278, y + 15.5, fb[:3] + '…' + fb[-3:] if f else '000…000', size=12)
    assert bits_of(math.nan) == 0x7ff8000000000000 and bits_of(5e-324) == 1 and 5e-324 == 2.0 ** -1074
    p.say(16, 266, 'exponent 0…0: zero and the subnormals; 1…1: Inf and NaN', fill=MUTED)
    p.save(os.path.join(out, 'special.svg'))


# 9. compare.svg: comparing an integer with a double, two cases.
def compare(out):
    i1, r1 = 2 ** 63 - 1, 2.0 ** 63
    i2, r2 = 2 ** 53 + 1, 2.0 ** 53
    assert float(i1) == r1 and float(i2) == r2
    assert int(r2) == 2 ** 53 and i2 > int(r2)
    p = Pic(262, 'Two comparisons of an integer with a double. 9223372036854775807, the largest 64-bit integer, against 9223372036854775808.0, which is 2^63: converting the integer to a double rounds it up to 2^63, so a plain comparison says equal; SQLite sees that the double is at least 2^63, beyond every 64-bit integer, so the integer is smaller. 9007199254740993 against 9007199254740992.0: the conversion rounds the integer down, so a plain comparison says equal; SQLite truncates the double to the integer 9007199254740992 instead, and 9007199254740993 is larger.')
    p.title('An integer against a double')
    for r, (i, rr, plain, how, verdict) in enumerate([
        (i1, r1, '(double) i rounds up to 2^63: equal ✗', 'r ≥ 2^63, beyond every int64', 'i &lt; r ✓'),
        (i2, r2, '(double) i rounds down to 2^53: equal ✗', '(int64) r = 9007199254740992', 'i > r ✓'),
    ]):
        y = 48 + r * 120
        p.say(16, y, 'integer i', fill=MUTED)
        p.mono(110, y, str(i), anchor='start', weight=600)
        p.say(16, y + 20, 'double r', fill=MUTED)
        p.mono(110, y + 20, f'{int(rr)}.0', anchor='start', weight=600)
        p.say(16, y + 46, 'plain C: ' + plain, fill=LINE)
        p.say(16, y + 66, 'SQLite: ' + how, fill=GOAL)
        p.say(16, y + 84, '→ ' + verdict, fill=GOAL, weight=600)
    p.save(os.path.join(out, 'compare.svg'))

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for draw in (layout, numberline, integers, rounding, printing, roundtrip, sqlite, special, compare): draw(out)
    print('wrote 9 pictures to', out)
