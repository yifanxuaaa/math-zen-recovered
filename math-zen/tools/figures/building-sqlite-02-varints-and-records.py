"""Pictures for Building a SQLite, lesson 2: varints and the record format.

Every byte and number shown is real. values.db and kinds.db are made by minisql's own
tests/fixtures/make.sh (with the system's sqlite3), wide.db is made here by sqlite3, and the
cells, rowids and printed lines come from runs of the minisql binary built from tag
minisql-02 (`.rows 2` with MINISQL_TRACE=1). Each movable picture is a plain SVG (its first
frame, the version without JavaScript) and a script with the same name:

  page.svg    + page.js     Finding the rows: page 2 of values.db, its header and cell pointers
  varint.svg  + varint.js   A varint, built: 7-bit groups and the "more follows" bit
  cell.svg    + cell.js     Decode a row: one cell of values.db, byte by byte
  signext.svg + signext.js  Sign extension: a few stored bytes widened to 64 bits
  column.svg  + column.js   Getting column j: the header walk adds up j sizes

The scripts never start by themselves: each has Play, Step and Reset, and with reduced motion
every step appears at once.
Usage: python3 building-sqlite-02-varints-and-records.py OUT_DIR
"""
import json, os, struct, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
MINISQL_DIR = os.path.join(REPO, 'minisql')
TAG = 'minisql-02'
out = sys.argv[1]
os.makedirs(out, exist_ok=True)

INK, MUTED, RULE, GOAL, RUST, PAPER = '#26392f', '#5d6b60', '#d3d9c6', '#2d6a4f', '#b2573f', '#ffffff'
MONO = "ui-monospace, 'SF Mono', Menlo, monospace"
SOFT = {'green': '#e5efe6', 'tan': '#f3e6d4', 'blue': '#e2e8f3', 'plum': '#efe2ec', 'straw': '#f1edd2', 'teal': '#dcecec', 'stone': '#ece7e0'}
GREY = '#f2f4ee'


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def sqlite(path, sql, *opts):
    r = sh(['sqlite3', *opts, path, sql])
    assert r.returncode == 0, r.stderr
    return r.stdout


# ---------------------------------------------------------------- the minisql binary at the tag
same = subprocess.run(['git', 'diff', '--quiet', TAG, '--', 'src', 'Makefile'], cwd=MINISQL_DIR).returncode == 0
assert same, f'minisql/src differs from {TAG}: the pictures must replay the tagged code'
subprocess.run(['make', '-C', MINISQL_DIR, 'minisql'], check=True, stdout=subprocess.DEVNULL)
MINISQL = os.path.join(MINISQL_DIR, 'minisql')
VERSION = sh(['sqlite3', '-version']).stdout.split()[0]

tmp = tempfile.TemporaryDirectory()
T = tmp.name
subprocess.run(['sh', os.path.join(MINISQL_DIR, 'tests', 'fixtures', 'make.sh')], check=True,
               env={**os.environ, 'TMPDIR': T}, stdout=subprocess.DEVNULL)
FX = os.path.join(T, 'minisql', 'fixtures')
VALUES_DB = os.path.join(FX, 'values.db')
KINDS_DB = os.path.join(FX, 'kinds.db')
WIDE_SQL = "CREATE TABLE t(a, b, c, d, e, f, g, h); INSERT INTO t VALUES (7, 'apple', NULL, 3.5, -300, x'beef', 'kiwi', 1);"
WIDE_DB = os.path.join(T, 'wide.db')
sqlite(WIDE_DB, WIDE_SQL)


def run_rows(path):
    """minisql .rows 2 with the trace on: its lines, its events, and sqlite3's lines to compare."""
    r = sh([MINISQL, path, '.rows', '2'], env={**os.environ, 'MINISQL_TRACE': '1'})
    assert r.returncode == 0, r.stderr
    events = [json.loads(line) for line in r.stderr.splitlines() if line.startswith('{')]
    lines = r.stdout.rstrip('\n').split('\n')
    theirs = sqlite(path, 'SELECT rowid, * FROM t', '-cmd', '.mode quote').rstrip('\n').split('\n')
    assert lines == theirs, (path, lines, theirs)
    return lines, events


# ---------------------------------------------------------------- reading cells, as minisql does
def varint(d, i):
    v = 0
    for k in range(8):
        b = d[i + k]
        v = (v << 7) | (b & 0x7f)
        if b < 0x80:
            return v, k + 1
    return (v << 8) | d[i + 8], 9


def signed(v):
    return v - (1 << 64) if v >= 1 << 63 else v


def ssize(t):
    return [0, 1, 2, 3, 4, 6, 8, 8, 0, 0, 0, 0][t] if t < 12 else (t - 12) // 2


def sval(t, b):
    if t == 0:
        return None
    if t <= 6:
        return int.from_bytes(b, 'big', signed=True)
    if t == 7:
        return struct.unpack('>d', b)[0]
    if t <= 9:
        return t - 8
    return bytes(b) if t % 2 == 0 else b.decode('utf-8')


def quote(v):
    if v is None:
        return 'NULL'
    if isinstance(v, float):
        s = '%.20g' % v
        cut = len(s) if 'e' not in s else s.index('e')
        return s if '.' in s else s[:cut] + '.0' + s[cut:]
    if isinstance(v, int):
        return str(v)
    if isinstance(v, bytes):
        return "X'" + v.hex() + "'"
    return "'" + v.replace("'", "''") + "'"


def kind(t):
    n = ssize(t)
    if t == 0:
        return 'NULL, no bytes'
    if t <= 6:
        return f'a {n}-byte integer'
    if t == 7:
        return 'a double, 8 bytes'
    if t <= 9:
        return f'the integer {t - 8}, no bytes'
    if t % 2 == 0:
        return f'a blob of ({t} − 12)/2 = {n} bytes'
    return f'text of ({t} − 13)/2 = {n} bytes'


def hexes(b):
    return ' '.join(f'{x:02x}' for x in b)


def cell(d, base, ev):
    """The parts of one cell, from the offset the trace gives; offsets are from the cell's start."""
    at = base + ev['offset']
    size, n1 = varint(d, at)
    rowid, n2 = varint(d, at + n1)
    assert size == ev['payload'] and signed(rowid) == ev['rowid']
    rec = at + n1 + n2
    hs, n3 = varint(d, rec)
    cols = []
    i, j = rec + n3, rec + hs
    while i < rec + hs:
        t, n = varint(d, i)
        sz = ssize(t)
        cols.append({'type': t, 'tfrom': i - at, 'tto': i + n - at, 'vfrom': j - at, 'vto': j + sz - at,
                     'value': sval(t, d[j:j + sz])})
        i, j = i + n, j + sz
    assert j == rec + size
    return {'offset': ev['offset'], 'bytes': list(d[at:rec + size]), 'payload': [0, n1, size], 'rowid': [n1, n1 + n2, signed(rowid)],
            'header': [n1 + n2, n1 + n2 + n3, hs], 'cols': cols}


def line_of(c):
    return ','.join([str(c['rowid'][2])] + [quote(x['value']) for x in c['cols']])


VALUES = open(VALUES_DB, 'rb').read()
P = int.from_bytes(VALUES[16:18], 'big')
R = VALUES[20]
U = P - R
BASE = P  # page 2 starts at (2 - 1) P
VALUES_LINES, VALUES_EVENTS = run_rows(VALUES_DB)
reads = [e for e in VALUES_EVENTS if e['op'] == 'read']
assert reads == [{'op': 'read', 'offset': 0, 'bytes': 100}, {'op': 'read', 'offset': P, 'bytes': P}], reads
CELLS = [cell(VALUES, BASE, e) for e in VALUES_EVENTS if e['op'] == 'cell']
assert [line_of(c) for c in CELLS] == VALUES_LINES
PAGE_HEAD = list(VALUES[BASE:BASE + 8 + 2 * len(CELLS)])
assert PAGE_HEAD[0] == 0x0d and int.from_bytes(bytes(PAGE_HEAD[3:5]), 'big') == len(CELLS)
POINTERS = [int.from_bytes(bytes(PAGE_HEAD[8 + 2 * i:10 + 2 * i]), 'big') for i in range(len(CELLS))]
assert POINTERS == [c['offset'] for c in CELLS]
CONTENT = int.from_bytes(bytes(PAGE_HEAD[5:7]), 'big')
assert CONTENT == min(POINTERS)
SIZES = [len(c['bytes']) for c in CELLS]
assert all(POINTERS[i] + SIZES[i] <= U for i in range(len(CELLS)))

KINDS = open(KINDS_DB, 'rb').read()
KINDS_LINES, KINDS_EVENTS = run_rows(KINDS_DB)
KCELLS = {e['rowid']: cell(KINDS, BASE, e) for e in KINDS_EVENTS if e['op'] == 'cell'}


def rowid_bytes(c):
    a, b, _ = c['rowid']
    return c['bytes'][a:b]


# Varints found in the files: rowids of kinds.db and values.db, as stored.
FOUND = {}
for rid in (1, 127, 300, 34359738368, -1, 9223372036854775807):
    if rid in KCELLS:
        FOUND[str(rid)] = {'bytes': rowid_bytes(KCELLS[rid]), 'where': 'kinds.db'}
assert FOUND['300']['bytes'] == [0x82, 0x2c] and FOUND['-1']['bytes'] == [0xff] * 9 and len(FOUND['34359738368']['bytes']) == 6


def encode(u):
    """SQLite's varint: 7 bits a byte, high group first, top bit set on every byte but the last;
    a number of more than 56 bits takes 9 bytes and the 9th carries 8 bits."""
    u &= (1 << 64) - 1
    if u >= 1 << 56:
        return [0x80 | ((u >> (8 + 7 * k)) & 0x7f) for k in range(7, -1, -1)] + [u & 0xff]
    groups = []
    while True:
        groups.insert(0, u & 0x7f)
        u >>= 7
        if not u:
            break
    return [0x80 | g for g in groups[:-1]] + groups[-1:]


for k, v in FOUND.items():
    assert encode(int(k)) == v['bytes'], (k, v)

# Sign extension: integers as stored, from values.db and kinds.db.
def int_value(c, i=0):
    x = c['cols'][i]
    return {'type': x['type'], 'bytes': c['bytes'][x['vfrom']:x['vto']], 'value': x['value']}


SIGNED = [
    dict(int_value(CELLS[1]), where='values.db, row 2, column a'),
    dict(int_value(KCELLS[6]), where='kinds.db, row 6'),
    dict(int_value(KCELLS[14]), where='kinds.db, row 14'),
    dict(int_value(KCELLS[23]), where='kinds.db, row 23'),
]
assert [s['value'] for s in SIGNED] == [-32769, -1, 8388607, -140737488355328]
assert [s['type'] for s in SIGNED] == [3, 1, 3, 5]

# Getting column j: wide.db's one row.
WIDE = open(WIDE_DB, 'rb').read()
WIDE_LINES, WIDE_EVENTS = run_rows(WIDE_DB)
WCELL = cell(WIDE, int.from_bytes(WIDE[16:18], 'big'), next(e for e in WIDE_EVENTS if e['op'] == 'cell'))
assert line_of(WCELL) == WIDE_LINES[0]
WREC = WCELL['header'][0]  # where the record starts in the cell
WHS = WCELL['header'][2]
WCOLS = [{'name': 'abcdefgh'[i], 'type': x['type'], 'size': ssize(x['type']), 'text': quote(x['value']), 'kind': kind(x['type']),
          'at': x['vfrom'] - WREC, 'hex': hexes(WCELL['bytes'][x['vfrom']:x['vto']])} for i, x in enumerate(WCELL['cols'])]
assert all(x['tto'] - x['tfrom'] == 1 for x in WCELL['cols']) and WHS == 1 + len(WCOLS)


# ================================================================= SVG helpers
class Svg:
    def __init__(self, w, h, title, desc=''):
        self.w, self.h = w, h
        self.o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
                  f'font-family="\'DM Sans\', system-ui, sans-serif" font-size="12" fill="{MUTED}">', f'<title>{title}</title>']
        if desc:
            self.o.append(f'<desc>{desc}</desc>')

    def add(self, s):
        self.o.append(s)

    def text(self, x, y, t, anchor='start', fill=MUTED, size=None, weight=None, mono=False, id=None, extra=''):
        a = f' id="{id}"' if id else ''
        a += f' font-size="{size}"' if size else ''
        a += f' font-weight="{weight}"' if weight else ''
        a += f' font-family="{MONO}"' if mono else ''
        t = str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" fill="{fill}"{a}{extra}>{t}</text>')

    def rect(self, x, y, w, h, fill='none', stroke=None, sw=1, rx=0, id=None, extra=''):
        a = f' id="{id}"' if id else ''
        a += f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
        a += f' rx="{rx}"' if rx else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}"{a}{extra}/>')

    def markup(self):
        return '\n'.join(self.o + ['</svg>']) + '\n'

    def save(self, name):
        open(os.path.join(out, name), 'w').write(self.markup())


HATCH = '<pattern id="{id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="#9aa59b" stroke-width="2"/></pattern>'
CELL_FILLS = [SOFT['plum'], SOFT['teal'], SOFT['straw']]

# ================================================================= 1. page: finding the rows on page 2
BAR_X, BAR_W, BAR_Y = 20, 360, 34
BOX_X, BOX_W, BOX_Y = 20, 25, 82
HEAD_N = len(PAGE_HEAD)
TAIL_FROM = CONTENT
TAIL_N = P - TAIL_FROM
BLK_Y, BLK_H = 162, 34
BLK_SCALE = 360 / TAIL_N
HEAD_FIELDS = [(0, 1, 'type', SOFT['green'], True), (1, 3, 'freeblock', GREY, False), (3, 5, 'cells', SOFT['tan'], True),
               (5, 7, 'content', GREY, False), (7, 8, 'frag.', GREY, False)] + \
              [(8 + 2 * i, 10 + 2 * i, f'cell {i}', SOFT['blue'], True) for i in range(len(CELLS))]


def blk_x(offset):
    return 20 + (offset - TAIL_FROM) * BLK_SCALE


def page_svg():
    s = Svg(400, 318, 'Page 2 of values.db: the page header, the cell pointers and the cells',
            f'Page 2 of values.db, {P:,} bytes. Its first {HEAD_N} bytes are the page header and {len(CELLS)} cell pointers; '
            f'the cells sit at the end of the page, from offset {CONTENT:,}, each pointed to by one pointer.')
    s.add('<defs>' + HATCH.format(id='page-hatch') + '</defs>')
    s.text(20, 18, f'Page 2 of values.db: {P:,} bytes, read in one piece', fill=INK, size=13, weight=600)
    s.rect(BAR_X, BAR_Y, BAR_W, 14, fill=GREY, stroke=MUTED, sw=0.8, rx=2, id='page-bar')
    s.rect(BAR_X, BAR_Y, BAR_W, 14, fill=GOAL, rx=2, id='page-bar-hit', extra=' opacity="0.04"')
    s.rect(BAR_X, BAR_Y, 3, 14, fill=SOFT['blue'], stroke=INK, sw=0.6)
    s.rect(BAR_X + BAR_W * TAIL_FROM / P, BAR_Y, BAR_W * (U - TAIL_FROM) / P, 14, fill=SOFT['plum'], stroke=INK, sw=0.6)
    s.text(BAR_X, BAR_Y + 26, '↑ header', size=9.5)
    s.text(BAR_X + BAR_W, BAR_Y + 26, 'cells ↑', anchor='end', size=9.5)
    s.text(200, BAR_Y + 26, f'free space: {CONTENT - HEAD_N:,} bytes', anchor='middle', size=9.5)
    s.text(BOX_X, BOX_Y - 4, f'bytes 0–{HEAD_N - 1}: the page header, then the cell pointers', size=10, fill=INK)
    for i, b in enumerate(PAGE_HEAD):
        f = next(f for f in HEAD_FIELDS if f[0] <= i < f[1])
        x = BOX_X + i * BOX_W
        s.rect(x, BOX_Y + 2, BOX_W - 2, 24, fill=f[3], stroke=RULE, rx=3, id=f'page-b{i}')
        s.text(x + (BOX_W - 2) / 2, BOX_Y + 18, f'{b:02x}', anchor='middle', size=11, mono=True, fill=INK if f[4] else '#9aa59b')
    for a, b, label, _, used in HEAD_FIELDS:
        x = BOX_X + (a + b) / 2 * BOX_W - 1
        s.text(x, BOX_Y + 40, label, anchor='middle', size=8.6, fill=INK if used else '#9aa59b')
        s.text(x, BOX_Y + 50, str(a) if b - a == 1 else f'{a}–{b - 1}', anchor='middle', size=7.8, fill='#9aa59b')
    s.text(20, BLK_Y - 4, f'bytes {TAIL_FROM:,}–{P - 1:,}: the cells, packed from the end', size=10, fill=INK)
    order = sorted(range(len(CELLS)), key=lambda i: POINTERS[i])
    for i in order:
        c = CELLS[i]
        x, w = blk_x(POINTERS[i]), SIZES[i] * BLK_SCALE
        s.rect(x, BLK_Y, w - 1.5, BLK_H, fill=CELL_FILLS[i % 3], stroke=MUTED, sw=1, rx=3, id=f'page-cell-{i}')
        s.text(x + w / 2, BLK_Y + 15, f'rowid {c["rowid"][2]}', anchor='middle', size=9.5, fill=INK, weight=600)
        s.text(x + w / 2, BLK_Y + 27, f'{SIZES[i]} B', anchor='middle', size=9)
        s.text(x + 1, BLK_Y + BLK_H + 12, f'{POINTERS[i]:,}', size=8.6, mono=True)
    s.rect(blk_x(U), BLK_Y, R * BLK_SCALE, BLK_H, fill='url(#page-hatch)', stroke=MUTED, sw=0.8, rx=3)
    if R:
        s.text(blk_x(U) + R * BLK_SCALE / 2, BLK_Y + 21, 'reserved', anchor='middle', size=8.6, fill=INK)
        s.text(blk_x(U) + 1, BLK_Y + BLK_H + 12, f'{U:,}', size=8.6, mono=True)
    for i in range(len(CELLS)):
        x0 = BOX_X + (9 + 2 * i) * BOX_W - 1
        x1 = blk_x(POINTERS[i]) + SIZES[i] * BLK_SCALE / 2
        s.add(f'<path id="page-arrow-{i}" d="M{x0:.1f} {BOX_Y + 54} C{x0:.1f} {BOX_Y + 70} {x1:.1f} {BLK_Y - 30} {x1:.1f} {BLK_Y - 2}" '
              f'fill="none" stroke="{GOAL}" stroke-width="1.8" opacity="0"/>')
    s.text(20, 238, 'minisql prints, one line per cell:', size=10.5, fill=INK, weight=600)
    for i in range(len(CELLS)):
        s.text(20, 256 + 16 * i, VALUES_LINES[i], size=11, mono=True, fill=INK, id=f'page-out-{i}', extra=' opacity="0.25"')
    s.text(20, 310, f'reads: the 100-byte header, then page 2 ({P:,} bytes at offset {P:,})', size=10.5, fill=INK, id='page-reads')
    return s


page = page_svg()
page.save('page.svg')

# ================================================================= 2. varint: the static first frame (300)
VX_W, VX_GAP, VTOP, VROW = 70, 6, 66, 98


def varint_layout(n):
    """Column k of n: its x and the y of its row (five to a row)."""
    out_ = []
    for k in range(n):
        row, col = divmod(k, 5)
        in_row = min(5, n - row * 5)
        x0 = 200 - (in_row * (VX_W + VX_GAP) - VX_GAP) / 2
        out_.append((x0 + col * (VX_W + VX_GAP), VTOP + row * VROW))
    return out_


def bits(v, w):
    return format(v, f'0{w}b')


def varint_svg(n=300):
    s = Svg(400, 290, f'The varint for {n:,}: 7-bit groups and the bytes they become',
            f'{n:,} in binary, cut into groups of 7 bits from the right; each group becomes one byte whose top bit says whether another byte follows.')
    by = encode(n)
    s.text(20, 22, f'n = {n:,}', size=16, fill=INK, weight=600, id='varint-n')
    s.text(20, 42, f'in binary: {n:b} · {n.bit_length()} bits → {len(by)} bytes', size=10.5, mono=True, fill=INK, id='varint-bin')
    for k, ((x, y), b) in enumerate(zip(varint_layout(len(by)), by)):
        g = b & 0x7f
        s.rect(x, y, VX_W, 18, fill=SOFT['green'] if k % 2 == 0 else SOFT['tan'], rx=3)
        s.text(x + VX_W / 2, y + 13, bits(g, 7), anchor='middle', size=10.5, mono=True, fill=INK)
        s.text(x + VX_W / 2, y + 30, '↓', anchor='middle', size=10)
        s.rect(x, y + 36, VX_W, 26, fill=PAPER, stroke=GOAL if b & 0x80 else MUTED, sw=1.4, rx=3)
        s.add(f'<text x="{x + VX_W / 2:.1f}" y="{y + 53:.1f}" text-anchor="middle" font-size="11" font-family="{MONO}" fill="{INK}">'
              f'<tspan fill="{GOAL if b & 0x80 else MUTED}" font-weight="700">{b >> 7}</tspan>{bits(g, 7)}</text>')
        s.text(x + VX_W / 2, y + 76, f'{b:02x}', anchor='middle', size=12, mono=True, fill=INK, weight=600)
    s.text(20, 270, f'stored: {hexes(by)} · {len(by)} bytes; an 8-byte integer would always take 8', size=11, fill=INK, id='varint-out')
    s.text(20, 285, 'green top bit: another byte follows', size=9.5, fill=GOAL)
    return s


varint_svg().save('varint.svg')

# ================================================================= 3. cell: decode one row of values.db
CB_X, CB_W, CB_Y, CB_ROW, PER_ROW = 46, 32, 34, 34, 11
COL_FILLS = [SOFT['green'], SOFT['tan'], SOFT['plum'], SOFT['teal']]
PART_FILLS = {'payload': SOFT['stone'], 'rowid': SOFT['blue'], 'header': SOFT['straw']}
LINE_Y = 128


def cell_parts(c):
    """The steps of the decode: (label, [byte ranges], fill, line, say)."""
    b = c['bytes']
    parts = []
    a, z, size = c['payload']
    parts.append(('payload size', [[a, z]], PART_FILLS['payload'], f'payload size   {hexes(b[a:z])}  →  {size} bytes follow after the rowid',
                  f'The cell starts with a varint: the payload size. {hexes(b[a:z])} has its top bit clear, so it is one byte: the record after the rowid is {size} bytes long.'))
    a, z, rid = c['rowid']
    more = f'{hexes(b[a:z])} is two bytes: the first has its top bit set, so (0x{b[a] & 0x7f:02x} << 7) | 0x{b[a + 1]:02x} = {rid}.' if z - a == 2 else f'{hexes(b[a:z])}: one byte, the value itself.'
    parts.append(('rowid', [[a, z]], PART_FILLS['rowid'], f'rowid          {hexes(b[a:z])}  →  {rid}', f'Then the rowid, another varint. {more}'))
    a, z, hs = c['header']
    parts.append(('header size', [[a, z]], PART_FILLS['header'], f'header size    {hexes(b[a:z])}  →  {hs} bytes, this one included',
                  f'The record begins. Its first varint is the size of its header, {hs} bytes counting itself: so {hs - (z - a)} bytes of serial types follow, and the values start right after them.'))
    for i, x in enumerate(c['cols']):
        name = 'abc'[i]
        vb = b[x['vfrom']:x['vto']]
        val = quote(x['value'])
        if x['vto'] > x['vfrom']:
            bytes_ = f'the next {len(vb)} byte{"s" if len(vb) > 1 else ""}, {hexes(vb)}, {"are" if len(vb) > 1 else "is"} {val}.'
        else:
            bytes_ = f'no bytes are read: the value is {val}.'
        say = f'Column {name}: serial type {x["type"]} is {kind(x["type"])}; {bytes_}'
        if x['type'] == 3 and x['value'] < 0:
            say += ' Its first byte has the top bit set, so it is negative (see sign extension below).'
        if x['type'] == 7:
            say += ' The 8 bytes are an IEEE 754 double, most significant byte first.'
        if isinstance(x['value'], str) and "'" in x['value']:
            say += ' The quote inside is doubled when printed, as SQL writes it.'
        parts.append((f'column {name}', [[x['tfrom'], x['tto']], [x['vfrom'], x['vto']]], COL_FILLS[i % 4],
                      f'{name}: type {x["type"]} = {kind(x["type"])}  →  {val}', say))
    return parts


CELL_DATA = []
for c in CELLS:
    parts = cell_parts(c)
    CELL_DATA.append({'rowid': c['rowid'][2], 'offset': c['offset'], 'bytes': c['bytes'], 'line': line_of(c),
                      'parts': [{'label': p[0], 'ranges': p[1], 'fill': p[2], 'line': p[3], 'say': p[4]} for p in parts]})
MAX_BYTES = max(len(c['bytes']) for c in CELLS)
CELL_ROWS = (MAX_BYTES + PER_ROW - 1) // PER_ROW
CELL_H = LINE_Y + 16 * 6 + 42


def cell_svg():
    s = Svg(400, CELL_H, 'One cell of values.db, decoded byte by byte',
            'The bytes of one cell on page 2 of values.db, coloured by what they are: the payload size, the rowid, the record header size, '
            'and each column’s serial type with its value; below, what each part means and the line minisql prints.')
    s.text(20, 18, '', fill=INK, size=13, weight=600, id='cell-title')
    for r, c in enumerate(CELL_DATA):
        s.add(f'<g id="cell-row-{r}"{"" if r == 0 else " display=\"none\""}>')
        fill = {}
        for p in c['parts']:
            for a, z in p['ranges']:
                for i in range(a, z):
                    fill[i] = p['fill']
        for i, b in enumerate(c['bytes']):
            row, col = divmod(i, PER_ROW)
            x, y = CB_X + col * CB_W, CB_Y + row * CB_ROW
            if col == 0:
                s.text(CB_X - 6, y + 18, f'{c["offset"] + i:,}', anchor='end', size=8.6, mono=True)
            s.rect(x, y, CB_W - 3, 26, fill=fill.get(i, PAPER), stroke=RULE, rx=3, id=f'cell-{r}-b{i}')
            s.text(x + (CB_W - 3) / 2, y + 17.5, f'{b:02x}', anchor='middle', size=12, mono=True, fill=INK)
        s.add('</g>')
    first = CELL_DATA[0]
    for k in range(6):
        p = first['parts'][k] if k < len(first['parts']) else None
        s.rect(20, LINE_Y + 16 * k - 9, 10, 10, fill=p['fill'] if p else 'none', stroke=RULE if p else None, rx=2, id=f'cell-sw-{k}')
        s.text(36, LINE_Y + 16 * k, p['line'] if p else '', size=10, mono=True, fill=INK, id=f'cell-line-{k}', extra=' xml:space="preserve"')
    s.text(20, CELL_H - 16, f'./minisql values.db .rows 2  →  {first["line"]}', size=11, mono=True, fill=GOAL, weight=600, id='cell-out')
    return s


cell_svg().save('cell.svg')
CELL_TITLE = 'Cell {i} of page 2: rowid {rowid}, {n} bytes at offset {offset}'

# ================================================================= 4. signext: the static first frame
SX_SLOT, SX_GAP = 42, 4


def signext_svg():
    first = SIGNED[0]
    n = len(first['bytes'])
    s = Svg(400, 226, 'A 3-byte integer widened to 64 bits',
            f'The {n} bytes {hexes(first["bytes"])} from values.db, read as a {8 * n}-bit two’s-complement integer and widened to 64 bits by filling the high bytes with ones.')
    s.text(20, 18, f'{first["where"]}: serial type {first["type"]}, {n} bytes', fill=INK, size=13, weight=600)
    s.text(20, 40, 'in the file, most significant byte first', size=10)
    x0 = 200 - (n * 46 - 6) / 2
    for i, b in enumerate(first['bytes']):
        s.rect(x0 + i * 46, 46, 40, 28, fill=SOFT['green'], stroke=MUTED, rx=3)
        s.text(x0 + i * 46 + 20, 65, f'{b:02x}', anchor='middle', size=13, mono=True, fill=INK)
    s.text(20, 98, 'int64_t: 8 bytes', size=10)
    reg = [0xff] * (8 - n) + first['bytes']
    for i, b in enumerate(reg):
        x = 200 - (8 * (SX_SLOT + SX_GAP) - SX_GAP) / 2 + i * (SX_SLOT + SX_GAP)
        s.rect(x, 104, SX_SLOT, 30, fill=SOFT['straw'] if i < 8 - n else SOFT['green'], stroke=MUTED, rx=3)
        s.text(x + SX_SLOT / 2, 124, f'{b:02x}', anchor='middle', size=13, mono=True, fill=INK)
    s.text(200, 160, 'x = 0x' + ''.join(f'{b:02x}' for b in reg), anchor='middle', size=12, mono=True, fill=INK)
    s.text(200, 188, f'= {first["value"]:,}'.replace('-', '−'), anchor='middle', size=16, fill=GOAL, weight=600)
    s.text(200, 212, f'read without sign extension: {int.from_bytes(bytes(first["bytes"]), "big"):,}', anchor='middle', size=10.5, fill=RUST)
    return s


signext_svg().save('signext.svg')

# ================================================================= 5. column: getting column j
WH_X, WH_W, WH_Y = 20, 40, 44
WB_X, WB_Y, WB_H = 20, 112, 30
COL_J = 4


def wb_w(size):
    return 20 + 8 * size


WB_POS = []
_x = WB_X
for x in WCOLS:
    WB_POS.append(_x)
    _x += wb_w(x['size']) + 3
WB_END = _x - 3
assert WB_END <= 380


def column_svg(j=COL_J):
    s = Svg(400, 252, f'Getting column {WCOLS[j]["name"]} of a record: walking its header',
            f'The record of wide.db’s one row: a header of {WHS} bytes (its size, then one serial type per column) and the values after it. '
            f'To find column {WCOLS[j]["name"]}, the serial types before it are read and their sizes added.')
    s.add('<defs>' + HATCH.format(id='column-hatch') + '</defs>')
    s.text(20, 18, 'wide.db, row 1: a record of 8 columns', fill=INK, size=13, weight=600)
    s.text(WH_X, WH_Y - 6, 'header: its size, then one serial type per column', size=10)
    s.rect(WH_X, WH_Y, WH_W - 4, 26, fill=SOFT['straw'], stroke=MUTED, rx=3, id='column-h')
    s.text(WH_X + (WH_W - 4) / 2, WH_Y + 17, f'{WHS:02x}', anchor='middle', size=12, mono=True, fill=INK)
    s.text(WH_X + (WH_W - 4) / 2, WH_Y + 40, 'size', anchor='middle', size=9)
    for i, x in enumerate(WCOLS):
        hx = WH_X + (i + 1) * WH_W
        lit = i <= j
        s.rect(hx, WH_Y, WH_W - 4, 26, fill=SOFT['green'] if i == j else (SOFT['blue'] if lit else PAPER), stroke=GOAL if i == j else MUTED,
               sw=1.6 if i == j else 1, rx=3, id=f'column-t{i}')
        s.text(hx + (WH_W - 4) / 2, WH_Y + 17, f'{x["type"]:02x}', anchor='middle', size=12, mono=True, fill=INK)
        s.text(hx + (WH_W - 4) / 2, WH_Y + 40, x['name'], anchor='middle', size=10, fill=INK, weight=600)
    s.text(WB_X, WB_Y - 6, 'values, back to back: each as wide as its size', size=10)
    for i, x in enumerate(WCOLS):
        fill = SOFT['green'] if i == j else ('url(#column-hatch)' if i < j else PAPER)
        s.rect(WB_POS[i], WB_Y, wb_w(x['size']), WB_H, fill=fill, stroke=GOAL if i == j else MUTED, sw=1.6 if i == j else 1, rx=3, id=f'column-v{i}')
        s.text(WB_POS[i] + wb_w(x['size']) / 2, WB_Y + WB_H + 13, x['text'], anchor='middle', size=9, mono=True, fill=INK, id=f'column-vt{i}')
        s.text(WB_POS[i] + wb_w(x['size']) / 2, WB_Y + 19, str(x['size']) if x['size'] else '0', anchor='middle', size=9, fill=MUTED)
    px = WB_POS[j]
    s.add(f'<g id="column-ptr" transform="translate({px:.1f} {WB_Y - 2})"><path d="M0 0 L-5 -8 L5 -8 Z" fill="{GOAL}"/></g>')
    sizes = ' + '.join(str(WCOLS[i]['size']) for i in range(j))
    s.text(20, 190, f'offset of {WCOLS[j]["name"]} = {WHS} + {sizes} = {WHS + sum(WCOLS[i]["size"] for i in range(j))}', size=11.5, mono=True, fill=INK, id='column-sum')
    s.text(20, 210, f'serial types read: {j + 1} · sizes added: {j}', size=11, fill=INK, id='column-count')
    s.text(20, 232, f'column {WCOLS[j]["name"]} = {WCOLS[j]["text"]}', size=12, fill=GOAL, weight=600, id='column-value')
    s.text(20, 248, 'Hatched: values skipped over. The number in a value is its size in bytes.', size=9.5)
    return s


column = column_svg()
column.save('column.svg')
for i, x in enumerate(WCOLS):
    assert x['at'] == WHS + sum(WCOLS[k]['size'] for k in range(i))

# ================================================================= the scripts
PRELUDE = r'''const NS = 'http://www.w3.org/2000/svg';
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const svgEl = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value); };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const num = (n) => n.toLocaleString('en-US');
const ease = (t) => 1 - (1 - t) ** 3;
function addStyle(id, css) {
  if (document.getElementById(id)) return;
  const style = html('style');
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}
// The same drawing as the plain picture, inline so it can move. The site's .live styles
// colour every text muted; the drawing's own colours are kept as inline styles.
function inline(markup) {
  const box = document.createElement('template');
  box.innerHTML = markup;
  const view = box.content.querySelector('svg');
  view.removeAttribute('width');
  view.removeAttribute('height');
  for (const t of view.querySelectorAll('text')) t.style.fill = t.getAttribute('fill');
  return view;
}
function controls(extra = []) {
  const bar = html('div', 'live-controls');
  const make = (text) => { const b = html('button', null, text); b.type = 'button'; bar.append(b); return b; };
  const out = { bar, play: make('Play'), step: make('Step'), reset: make('Reset') };
  for (const node of extra) bar.append(node);
  return out;
}
// Shows step `at` of `count`. Moving into a step takes dur(at) ms, drawn by render(at, t)
// with t from 0 to 1; with reduced motion every step appears at once. Play runs the steps
// with a pause between them, Step shows the next one, Reset goes back to the start.
function stepper({ count, render, dur = () => 600, gap = () => 1300, ui }) {
  let at = 0;
  let t = 1;
  let playing = false;
  let raf = 0;
  let timer = 0;
  let began = 0;
  const last = () => (typeof count === 'function' ? count() : count) - 1;
  const draw = () => {
    render(at, t);
    ui.step.disabled = at >= last() && t >= 1;
  };
  function halt() {
    playing = false;
    clearTimeout(timer);
    ui.play.textContent = 'Play';
  }
  function settle() {
    cancelAnimationFrame(raf);
    t = 1;
  }
  function frame(now) {
    t = Math.min(1, (now - began) / dur(at));
    draw();
    if (t < 1) raf = requestAnimationFrame(frame);
    else if (playing) timer = setTimeout(next, gap(at));
  }
  function go(i) {
    settle();
    clearTimeout(timer);
    at = i;
    if (still.matches || dur(at) <= 0) {
      t = 1;
      draw();
      if (playing) timer = setTimeout(next, gap(at));
    } else {
      t = 0;
      began = performance.now();
      draw();
      raf = requestAnimationFrame(frame);
    }
  }
  function next() {
    if (at >= last()) { halt(); draw(); return; }
    go(at + 1);
  }
  ui.play.addEventListener('click', () => {
    if (playing) { halt(); return; }
    playing = true;
    ui.play.textContent = 'Pause';
    if (at >= last()) go(0);
    else if (t < 1) { /* the move in progress carries on, then the next step */ } else next();
  });
  ui.step.addEventListener('click', () => {
    halt();
    if (t < 1) { settle(); draw(); } else next();
  });
  ui.reset.addEventListener('click', () => {
    halt();
    settle();
    at = 0;
    draw();
  });
  draw();
  return { jump(i) { halt(); go(i); }, get at() { return at; }, redraw: draw };
}
'''


def script(name, about, data, body):
    lines = [f'// {line}' if line else '//' for line in about.strip().split('\n')]
    head = '\n'.join(lines) + '\n// Written by math-zen/tools/figures/building-sqlite-02-varints-and-records.py; do not edit by hand.\n'
    consts = ''.join(f'const {k} = {json.dumps(v, ensure_ascii=False)};\n' for k, v in data.items())
    open(os.path.join(out, f'{name}.js'), 'w').write(head + consts + PRELUDE + body)


# ---------------------------------------------------------------- page.js
script('page', f'''
The movable version of page.svg: finding the rows on page 2.
Replays minisql (tag {TAG}) running `.rows 2` on values.db with MINISQL_TRACE=1: it reads the
100-byte header, then page 2 in one read of {P:,} bytes. On the page it looks at byte 0 (the
page type, 0x0d for a table leaf), bytes 3-4 (the number of cells) and the cell pointers from
byte 8, two bytes each, which give the offset of each cell; it skips the other header bytes.
The cells sit at the end of the page. Nothing moves until Play or Step; without JavaScript the
plain picture stays.''',
       {'SVG': page.markup(), 'HEAD': PAGE_HEAD, 'POINTERS': POINTERS, 'SIZES': SIZES, 'LINES': VALUES_LINES, 'P': P,
        'ROWIDS': [c['rowid'][2] for c in CELLS], 'PAYLOADS': [c['payload'][2] for c in CELLS],
        'FIELDS': [[a, b, fill] for a, b, _, fill, _ in HEAD_FIELDS]}, r'''
function mount(img) {
  const figure = html('figure', 'live page-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Page 2 of values.db: its header, its cell pointers and the cells they point to.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const n = POINTERS.length;
  const arrows = POINTERS.map((_, i) => q(`page-arrow-${i}`));
  const lengths = arrows.map((a) => a.getTotalLength?.() ?? 200);
  const hex = (b) => b.toString(16).padStart(2, '0');

  // Steps: 0 before, 1 the page read, 2 byte 0, 3 bytes 3-4, 4.. one per cell pointer, then the end.
  const count = 4 + n + 1;
  function render(at, t) {
    const hot = new Set();
    if (at === 2) hot.add(0);
    if (at === 3) { hot.add(3); hot.add(4); }
    const cellAt = at - 4;
    if (cellAt >= 0 && cellAt < n) { hot.add(8 + 2 * cellAt); hot.add(9 + 2 * cellAt); }
    HEAD.forEach((_, i) => {
      const box = q(`page-b${i}`);
      const used = i === 0 || i === 3 || i === 4 || i >= 8;
      const seen = at >= 2 && (i === 0 || (at >= 3 && (i === 3 || i === 4)) || (i >= 8 && Math.floor((i - 8) / 2) < at - 4));
      box.setAttribute('stroke', hot.has(i) ? '#2d6a4f' : '#d3d9c6');
      box.setAttribute('stroke-width', hot.has(i) ? 2.4 : 1);
      box.setAttribute('opacity', at >= 1 && (seen || !used) ? 1 : at >= 1 ? 0.75 : 0.45);
    });
    q('page-bar-hit').setAttribute('opacity', at >= 1 ? (at === 1 ? 0.04 + 0.16 * (t < 1 ? t : 1) : 0.2) : 0.04);
    POINTERS.forEach((_, i) => {
      const shown = at - 4 > i || (at - 4 === i);
      const a = arrows[i];
      const k = at - 4 === i ? ease(t) : shown ? 1 : 0;
      a.setAttribute('opacity', shown ? 1 : 0);
      a.setAttribute('stroke-dasharray', `${lengths[i]}`);
      a.setAttribute('stroke-dashoffset', `${lengths[i] * (1 - k)}`);
      a.setAttribute('stroke-width', at - 4 === i ? 2.4 : 1.4);
      const block = q(`page-cell-${i}`);
      block.setAttribute('stroke', at - 4 === i ? '#2d6a4f' : '#5d6b60');
      block.setAttribute('stroke-width', at - 4 === i ? 2.4 : 1);
      q(`page-out-${i}`).setAttribute('opacity', at - 4 >= i ? 1 : 0.25);
    });
    q('page-reads').textContent = at === 0 ? 'reads: the 100-byte header so far' : `reads: the 100-byte header, then page 2 (${num(P)} bytes at offset ${num(P)})`;
    let text;
    if (at === 0) text = `minisql has opened values.db: one read of the 100-byte header gave P = ${num(P)}. Page 2 starts at (2 − 1) · P = ${num(P)}. Press Play or Step.`;
    else if (at === 1) text = `One read brings the whole page into memory: ${num(P)} bytes at offset ${num(P)}. Everything below is read from that copy, with no further disk access.`;
    else if (at === 2) text = `Byte 0 is the page type: 0x${hex(HEAD[0])}, a table leaf page, one that holds rows. minisql refuses any other type: an interior page (0x05) only points to other pages (Lesson 3).`;
    else if (at === 3) text = `Bytes 3–4 are the number of cells, ${hex(HEAD[3])} ${hex(HEAD[4])} = ${n}. A cell holds one row. The grey bytes (a free-space list and the start of the cell area) are not needed to read the rows; Lesson 3 uses them.`;
    else if (cellAt < n) {
      const off = POINTERS[cellAt];
      text = `Cell pointer ${cellAt}, bytes ${8 + 2 * cellAt}–${9 + 2 * cellAt}: ${hex(HEAD[8 + 2 * cellAt])} ${hex(HEAD[9 + 2 * cellAt])} = ${num(off)}, where cell ${cellAt} starts. It holds rowid ${ROWIDS[cellAt]} in ${SIZES[cellAt]} bytes (a payload of ${PAYLOADS[cellAt]}), and becomes the line ${LINES[cellAt]}.`;
      if (cellAt === 0) text += ' The pointers are in rowid order; the cells were written from the end of the page backwards.';
    } else text = `${n} cells, ${n} lines, and the file was read twice: 100 bytes, then one page. The free space in the middle was never looked at. How a cell's bytes become a line is the subject of this lesson.`;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count, render, dur: (at) => (at >= 4 && at < 4 + n ? 700 : at === 1 ? 500 : 0), gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="page"]')) mount(img);
''')

# ---------------------------------------------------------------- varint.js
script('varint', '''
The movable version of varint.svg: a varint, built.
Type a whole number, or pick one; Step cuts it into groups of 7 bits from the right and turns
each group into a byte, the most significant group first. Every byte but the last has its top
bit set: "another byte follows". A number of more than 56 bits takes 9 bytes, and the 9th byte
carries 8 bits; a negative number is stored as its 64-bit two's complement, so it always takes
9. The encoder is SQLite's (sqlite3PutVarint); the presets 300, 2^35 and -1 are rowids as they
are stored in kinds.db. Nothing moves until Play or Step; without JavaScript the plain picture
stays.''',
       {'FOUND': FOUND, 'GEOM': {'w': VX_W, 'gap': VX_GAP, 'top': VTOP, 'row': VROW}}, r'''
addStyle('varint-style', `
.varint-live .varint-input { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2xs) var(--space-xs); }
.varint-live .varint-input input { width: 13em; max-width: 100%; min-height: 32px; padding: 0 var(--space-xs); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-sm); font: inherit; font-family: var(--font-mono); }
.varint-live .varint-input label { color: var(--color-muted); }
`);
const B = (x) => BigInt(x);
const MIN = -(1n << 63n);
const MAX = (1n << 64n) - 1n;
const fmt = (v) => (v < 0n ? '−' : '') + (v < 0n ? -v : v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const hex2 = (b) => b.toString(16).padStart(2, '0');

// SQLite's encoding: [{ bits: 7 or 8, v: group, byte }], most significant first.
function encode(n) {
  const u = BigInt.asUintN(64, n);
  const out = [];
  if (u >= 1n << 56n) {
    for (let k = 7; k >= 0; k -= 1) { const g = Number((u >> BigInt(8 + 7 * k)) & 0x7fn); out.push({ bits: 7, v: g, byte: 0x80 | g }); }
    const last = Number(u & 0xffn);
    out.push({ bits: 8, v: last, byte: last });
    return { u, out };
  }
  let v = u;
  do { const g = Number(v & 0x7fn); out.unshift({ bits: 7, v: g, byte: g }); v >>= 7n; } while (v > 0n);
  for (let k = 0; k < out.length - 1; k += 1) out[k].byte |= 0x80;
  return { u, out };
}

function mount(img) {
  const figure = html('figure', 'live varint-live');
  const view = svgEl('svg', { viewBox: '0 0 400 290', role: 'img', 'aria-label': 'A number cut into 7-bit groups, each becoming one byte of its varint.' });
  const mono = 'font-family: var(--font-mono)';
  const T = (attrs, text) => view.appendChild(svgEl('text', attrs, text));
  const nT = T({ x: 20, y: 22, style: 'font-size: 16px; font-weight: 600; fill: var(--color-ink)' });
  const binT = T({ x: 20, y: 42, style: `${mono}; font-size: 10.5px; fill: var(--color-ink)` });
  const grid = view.appendChild(svgEl('g'));
  const outT = T({ x: 20, y: 270, style: 'font-size: 11px; fill: var(--color-ink)' });
  const keyT = T({ x: 20, y: 285, style: 'font-size: 9.5px; fill: var(--color-plot-goal)' }, 'green top bit: another byte follows');

  const form = html('form', 'varint-input');
  const label = html('label', null, 'Number');
  const input = html('input');
  input.type = 'text';
  input.inputMode = 'numeric';
  input.value = '300';
  input.id = `varint-n-${Math.random().toString(36).slice(2, 7)}`;
  label.htmlFor = input.id;
  input.setAttribute('aria-describedby', '');
  const go = html('button', null, 'Encode');
  go.type = 'submit';
  form.append(label, input, go);
  const presets = html('div', 'live-choice');
  presets.append(html('span', null, 'Try'));
  const PRESETS = [['1', '1'], ['127', '127'], ['128', '128'], ['300', '300'], ['2^35', '34359738368'], ['−1', '-1']];
  const presetButtons = PRESETS.map(([label_, value]) => {
    const b = html('button', null, label_);
    b.type = 'button';
    presets.append(b);
    return [value, b];
  });
  const options = html('div', 'live-options');
  options.append(form, presets);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);
  form.querySelector('button').classList.add('varint-go');
  // The form's button takes the bar's look.
  go.style.cssText = 'min-height: 32px; padding: 0 var(--space-sm); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-pill); background: var(--color-surface); color: var(--color-accent); font: inherit; font-weight: 500; cursor: pointer;';

  let n = 300n;
  let enc = encode(n);
  let error = '';

  function layout(count) {
    const spots = [];
    for (let k = 0; k < count; k += 1) {
      const row = Math.floor(k / 5);
      const col = k % 5;
      const inRow = Math.min(5, count - row * 5);
      const x0 = 200 - (inRow * (GEOM.w + GEOM.gap) - GEOM.gap) / 2;
      spots.push([x0 + col * (GEOM.w + GEOM.gap), GEOM.top + row * GEOM.row]);
    }
    return spots;
  }

  function render(at, t) {
    for (const [value, b] of presetButtons) b.setAttribute('aria-pressed', String(!error && B(value) === n));
    grid.replaceChildren();
    if (error) {
      nT.textContent = 'Not a number minisql can store';
      binT.textContent = '';
      outT.textContent = '';
      if (say.textContent !== error) say.textContent = error;
      return;
    }
    const groups = enc.out;
    const g = groups.length;
    const nine = g === 9;
    const bitsOf = (v, w) => v.toString(2).padStart(w, '0');
    const width = enc.u === 0n ? 1 : enc.u.toString(2).length;
    nT.textContent = `n = ${fmt(n)}`;
    binT.textContent = n < 0n
      ? `negative: stored as its 64-bit two’s complement, 0x${enc.u.toString(16)}`
      : `in binary: ${enc.u.toString(2)} · ${width} bit${width > 1 ? 's' : ''} → ${g} byte${g > 1 ? 's' : ''}`;
    const spots = layout(g);
    groups.forEach((grp, k) => {
      const [x, y] = spots[k];
      const cut = at >= 1;
      const fresh = at === 1 && t < 1 ? ease(t) : 1;
      if (cut) {
        grid.append(svgEl('rect', { x, y, width: GEOM.w, height: 18, rx: 3, opacity: fresh, style: `fill: ${k % 2 ? '#f3e6d4' : '#e5efe6'}` }));
        grid.append(svgEl('text', { x: x + GEOM.w / 2, y: y + 13, 'text-anchor': 'middle', opacity: fresh, style: `${mono}; font-size: ${grp.bits === 8 ? 10 : 10.5}px; fill: var(--color-ink)` }, bitsOf(grp.v, grp.bits)));
      }
      const made = at >= 2 + k;
      if (!made) return;
      const k2 = at === 2 + k && t < 1 ? ease(t) : 1;
      grid.append(svgEl('text', { x: x + GEOM.w / 2, y: y + 30, 'text-anchor': 'middle', opacity: k2, style: 'font-size: 10px' }, '↓'));
      const more = grp.bits === 7 && (grp.byte & 0x80) !== 0;
      grid.append(svgEl('rect', { x, y: y + 36 - 8 * (1 - k2), width: GEOM.w, height: 26, rx: 3, opacity: k2, style: `fill: var(--color-figure); stroke: ${more ? '#2d6a4f' : '#5d6b60'}; stroke-width: ${at === 2 + k ? 2.2 : 1.4}` }));
      const text = svgEl('text', { x: x + GEOM.w / 2, y: y + 53 - 8 * (1 - k2), 'text-anchor': 'middle', opacity: k2, style: `${mono}; font-size: ${grp.bits === 8 ? 10 : 11}px; fill: var(--color-ink)` });
      if (grp.bits === 7) text.append(svgEl('tspan', { style: `fill: ${more ? '#2d6a4f' : '#5d6b60'}; font-weight: 700` }, more ? '1' : '0'));
      text.append(svgEl('tspan', {}, bitsOf(grp.v, grp.bits)));
      grid.append(text);
      grid.append(svgEl('text', { x: x + GEOM.w / 2, y: y + 76, 'text-anchor': 'middle', opacity: k2, style: `${mono}; font-size: 12px; font-weight: 600; fill: var(--color-ink)` }, hex2(grp.byte)));
    });
    const bytes = groups.map((x) => hex2(x.byte)).join(' ');
    const found = FOUND[n.toString()];
    outT.textContent = at >= g + 2 ? `stored: ${bytes} · ${g} byte${g > 1 ? 's' : ''}${found ? `, as in ${found.where}` : ''}` : '';
    keyT.setAttribute('opacity', at >= 2 ? 1 : 0);
    let text;
    if (at === 0) text = n < 0n
      ? `${fmt(n)} is negative. A varint holds an unsigned 64-bit number, so a negative rowid is stored as its two’s complement: the top bit is 1, and the number is 64 bits long. Press Play or Step.`
      : `${fmt(n)} needs ${width} bit${width > 1 ? 's' : ''}. A fixed-size integer would spend 8 bytes on it whatever its size; a varint spends one byte per 7 bits. Press Play or Step.`;
    else if (at === 1) text = nine
      ? 'More than 56 bits: the last byte takes 8 bits, and the 56 bits above it become eight groups of 7. Nine bytes is the most a varint ever needs.'
      : `Cut the bits into groups of 7, from the right. The leftmost group is padded with zeros: ${g} group${g > 1 ? 's' : ''}, so ${g} byte${g > 1 ? 's' : ''}.`;
    else if (at < g + 2) {
      const k = at - 2;
      const grp = groups[k];
      if (grp.bits === 8) text = `The 9th byte holds all 8 bits, ${hex2(grp.byte)}. A reader that has seen eight bytes with the top bit set knows this one is the last, so it needs no flag.`;
      else if (grp.byte & 0x80) text = `Group ${k + 1}, ${bitsOf(grp.v, 7)}, with a 1 in front: “another byte follows”. Byte ${k + 1} is ${hex2(grp.byte)}.`;
      else text = `The last group gets a 0 in front: “this is the end”. Byte ${k + 1} is ${hex2(grp.byte)}. The groups go most significant first, so the bytes read in the same order as the number.`;
    } else {
      const back = groups.reduce((acc, x) => (acc << BigInt(x.bits)) | BigInt(x.v), 0n);
      text = `${fmt(n)} is stored in ${g} byte${g > 1 ? 's' : ''}: ${bytes}. Reading it back, get_varint takes 7 bits from each byte until one has its top bit clear${nine ? ', and all 8 bits of a 9th byte' : ''}, which gives ${fmt(BigInt.asIntN(64, back))}${n < 0n ? ' as a signed rowid' : ''}.${found ? ` These are the bytes of rowid ${fmt(n)} in ${found.where}.` : ''}`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  const count = () => (error ? 1 : enc.out.length + 3);
  const run = stepper({ count, render, dur: (at) => (at === 0 ? 0 : 450), gap: () => 1100, ui });
  function choose(text) {
    const clean = text.trim().replace(/[,_\s]/g, '').replace(/^[−–]/, '-');
    let v = null;
    if (/^-?\d+$/.test(clean)) v = BigInt(clean);
    else if (/^2\^\d+$/.test(clean)) v = 1n << BigInt(clean.slice(2));
    if (v === null || v < MIN || v > MAX) {
      error = 'Type a whole number from −9,223,372,036,854,775,808 to 18,446,744,073,709,551,615 (or 2^k): a varint holds 64 bits.';
    } else {
      error = '';
      n = v;
      enc = encode(n);
    }
    run.jump(0);
  }
  form.addEventListener('submit', (event) => { event.preventDefault(); choose(input.value); });
  for (const [value, b] of presetButtons) b.addEventListener('click', () => { input.value = value; choose(value); });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="varint"]')) mount(img);
''')

# ---------------------------------------------------------------- cell.js
script('cell', f'''
The movable version of cell.svg: decode a row.
The bytes of each cell on page 2 of values.db, where minisql's trace says the cell starts
(tag {TAG}, `.rows 2`). Step goes through them as record_print does: the payload size and the
rowid (two varints), the record's header size, then each serial type with the value it points
to, ending with the line minisql printed. The row buttons pick another cell. Nothing moves
until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': cell_svg().markup(), 'CELLS': CELL_DATA, 'PER_ROW': PER_ROW, 'TITLE': CELL_TITLE}, r'''
function mount(img) {
  const figure = html('figure', 'live cell-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The bytes of one cell, coloured part by part as they are decoded.');
  const q = (id) => view.getElementById(id);
  const rows = html('div', 'live-choice');
  rows.append(html('span', null, 'Row'));
  const rowButtons = CELLS.map((c, r) => {
    const b = html('button', null, `rowid ${c.rowid}`);
    b.type = 'button';
    rows.append(b);
    return b;
  });
  const options = html('div', 'live-options');
  options.append(rows);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);
  let row = 0;

  function render(at, t) {
    const c = CELLS[row];
    rowButtons.forEach((b, r) => b.setAttribute('aria-pressed', String(r === row)));
    CELLS.forEach((_, r) => q(`cell-row-${r}`).setAttribute('display', r === row ? 'inline' : 'none'));
    q('cell-title').textContent = TITLE.replace('{i}', row).replace('{rowid}', c.rowid).replace('{n}', c.bytes.length).replace('{offset}', num(c.offset));
    const fill = new Array(c.bytes.length).fill(null);
    const hot = new Set();
    c.parts.forEach((p, k) => {
      if (k >= at) return;
      for (const [a, z] of p.ranges) for (let i = a; i < z; i += 1) { fill[i] = p.fill; if (k === at - 1) hot.add(i); }
    });
    c.bytes.forEach((_, i) => {
      const box = q(`cell-${row}-b${i}`);
      box.setAttribute('fill', fill[i] ?? '#ffffff');
      const pulse = hot.has(i) && t < 1 ? 1 + 1.2 * Math.sin(Math.PI * t) : 0;
      box.setAttribute('stroke', hot.has(i) ? '#2d6a4f' : '#d3d9c6');
      box.setAttribute('stroke-width', hot.has(i) ? 2 + pulse : 1);
    });
    for (let k = 0; k < 6; k += 1) {
      const p = c.parts[k];
      const shown = p && k < at;
      q(`cell-line-${k}`).textContent = shown ? p.line : '';
      q(`cell-line-${k}`).style.whiteSpace = 'pre';
      q(`cell-line-${k}`).style.fontWeight = shown && k === at - 1 ? 700 : 400;
      const sw = q(`cell-sw-${k}`);
      sw.setAttribute('fill', shown ? p.fill : 'none');
      sw.setAttribute('stroke', shown ? '#d3d9c6' : 'none');
    }
    const done = at > c.parts.length;
    q('cell-out').textContent = done ? `./minisql values.db .rows 2  →  ${c.line}` : '';
    let text;
    if (at === 0) text = `Cell ${row} of page 2, as the cell pointer found it: ${c.bytes.length} bytes, and nothing yet says where one value ends and the next begins. Press Play or Step to read them in order.`;
    else if (!done) text = c.parts[at - 1].say;
    else text = `Every byte of the cell is used, and in one pass from left to right. minisql prints the rowid, then each value in SQL’s quote style: ${c.line}`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => CELLS[row].parts.length + 2, render, dur: (at) => (at === 0 ? 0 : 600), gap: () => 1700, ui });
  rowButtons.forEach((b, r) => b.addEventListener('click', () => { row = r; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cell"]')) mount(img);
''')

# ---------------------------------------------------------------- signext.js
script('signext', '''
The movable version of signext.svg: sign extension.
An integer of 1, 2, 3, 4 or 6 bytes is a two's-complement number of that width; to use it as
a 64-bit int64_t, the bytes it does not have must be copies of its sign bit. get_int in
record.c starts from all ones when the first byte's top bit is set (all zeros otherwise), then
shifts each stored byte in from the right. The four integers are real values as stored in
values.db and kinds.db. Nothing moves until Play or Step; without JavaScript the plain picture
stays.''',
       {'SIGNED': SIGNED, 'SLOT': SX_SLOT, 'GAP': SX_GAP}, r'''
const hex2 = (b) => b.toString(16).padStart(2, '0');
const fmt = (v) => (v < 0 ? '−' : '') + num(Math.abs(v));

function mount(img) {
  const figure = html('figure', 'live signext-live');
  const view = svgEl('svg', { viewBox: '0 0 400 226', role: 'img', 'aria-label': 'Stored bytes shifted into a 64-bit integer that starts as all ones or all zeros.' });
  const mono = 'font-family: var(--font-mono)';
  const T = (attrs, text) => view.appendChild(svgEl('text', attrs, text));
  const title = T({ x: 20, y: 18, style: 'font-size: 13px; font-weight: 600; fill: var(--color-ink)' });
  T({ x: 20, y: 40, style: 'font-size: 10px' }, 'in the file, most significant byte first');
  T({ x: 20, y: 98, style: 'font-size: 10px' }, 'int64_t: 8 bytes');
  const fileG = view.appendChild(svgEl('g'));
  const regG = view.appendChild(svgEl('g'));
  const xT = T({ x: 200, y: 160, 'text-anchor': 'middle', style: `${mono}; font-size: 12px; fill: var(--color-ink)` });
  const vT = T({ x: 200, y: 188, 'text-anchor': 'middle', style: 'font-size: 16px; font-weight: 600; fill: var(--color-plot-goal)' });
  const wrongT = T({ x: 200, y: 212, 'text-anchor': 'middle', style: 'font-size: 10.5px; fill: var(--color-plot-rule)' });

  const pick = html('div', 'live-choice');
  pick.append(html('span', null, 'Value'));
  const buttons = SIGNED.map((s) => {
    const b = html('button', null, fmt(s.value));
    b.type = 'button';
    pick.append(b);
    return b;
  });
  const options = html('div', 'live-options');
  options.append(pick);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);
  let which = 0;

  const fileX = (n, i) => 200 - (n * 46 - 6) / 2 + i * 46;
  const slotX = (i) => 200 - (8 * (SLOT + GAP) - GAP) / 2 + i * (SLOT + GAP);
  const box = (g, x, y, w, text, fill, stroke = 'var(--color-muted)', opacity = 1) => {
    g.append(svgEl('rect', { x, y, width: w, height: y > 90 ? 30 : 28, rx: 3, opacity, style: `fill: ${fill}; stroke: ${stroke}` }));
    g.append(svgEl('text', { x: x + w / 2, y: y + (y > 90 ? 20 : 19), 'text-anchor': 'middle', opacity, style: `${mono}; font-size: 13px; fill: var(--color-ink)` }, text));
  };

  function render(at, t) {
    const s = SIGNED[which];
    const n = s.bytes.length;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === which)));
    title.textContent = `${s.where}: serial type ${s.type}, ${n} byte${n > 1 ? 's' : ''}`;
    const negative = s.bytes[0] >= 0x80;
    const fillByte = negative ? 0xff : 0x00;
    // The register after `at` steps: step 1 fills it, step 1 + i shifts byte i in.
    const regAfter = (k) => {
      if (k < 1) return null;
      const r = new Array(8).fill(fillByte);
      const placed = Math.min(n, k - 1);
      return [...r.slice(placed), ...s.bytes.slice(0, placed)];
    };
    const k = Math.min(at, n + 1);
    const moving = at >= 2 && at <= n + 1 && t < 1;
    fileG.replaceChildren();
    s.bytes.forEach((b, i) => {
      const hot = at >= 2 && at - 2 === i;
      box(fileG, fileX(n, i), 46, 40, hex2(b), hot ? '#f1edd2' : '#e5efe6', hot ? 'var(--color-plot-goal)' : 'var(--color-muted)');
    });
    regG.replaceChildren();
    const reg = regAfter(k);
    const before = regAfter(k - 1);
    if (!reg) {
      for (let i = 0; i < 8; i += 1) box(regG, slotX(i), 104, SLOT, '', 'var(--color-figure)');
    } else if (moving && before) {
      const e = ease(t);
      for (let i = 0; i < 8; i += 1) box(regG, slotX(i), 104, SLOT, '', 'var(--color-figure)', 'var(--color-rule)');
      before.forEach((b, i) => {
        const x = slotX(i) - (SLOT + GAP) * e;
        box(regG, x, 104, SLOT, hex2(b), i < 8 - Math.min(n, k - 2) ? '#f1edd2' : '#e5efe6', 'var(--color-muted)', i === 0 ? 1 - e : 1);
      });
      const i = at - 2;
      const fx = fileX(n, i) + (slotX(7) - fileX(n, i)) * e;
      const fy = 46 + (104 - 46) * e;
      box(regG, fx, fy, 40, hex2(s.bytes[i]), '#e5efe6', 'var(--color-plot-goal)');
    } else {
      const placed = Math.min(n, k - 1);
      reg.forEach((b, i) => {
        const fresh = at === 1 && t < 1 ? ease(t) : 1;
        const isFill = i < 8 - placed;
        box(regG, slotX(i), 104, SLOT, hex2(b), isFill ? '#f1edd2' : '#e5efe6', isFill && at === 1 ? 'var(--color-plot-goal)' : 'var(--color-muted)', isFill ? fresh : 1);
      });
    }
    xT.textContent = reg ? `x = 0x${reg.map(hex2).join('')}` : 'x = ?';
    const done = at >= n + 2;
    vT.textContent = done ? `= ${fmt(s.value)}` : '';
    const unsigned = s.bytes.reduce((a, b) => a * 256 + b, 0);
    wrongT.textContent = done && negative ? `read without sign extension: ${num(unsigned)}` : '';
    let text;
    if (at === 0) text = `${n} byte${n > 1 ? 's' : ''} in the file, ${s.bytes.map(hex2).join(' ')}: a ${8 * n}-bit two’s-complement integer. minisql keeps every integer in an int64_t, 8 bytes, so ${8 - n} byte${8 - n > 1 ? 's are' : ' is'} missing. Press Play or Step.`;
    else if (at === 1) text = negative
      ? `The first byte, ${hex2(s.bytes[0])}, has its top bit set: the number is negative. In two’s complement a negative number extended to more bits gets ones in front, so x starts as all ones: x = UINT64_MAX.`
      : `The first byte, ${hex2(s.bytes[0])}, has its top bit clear: the number is positive or zero, and the missing bytes are zeros. x starts at 0.`;
    else if (!done) text = `x = x << 8 | p[${at - 2}]: the bytes in x move one place left, the one on the far left falls off, and ${hex2(s.bytes[at - 2])} comes in on the right.`;
    else text = negative
      ? `Read as an int64_t, 0x${reg.map(hex2).join('')} is ${fmt(s.value)}, the value sqlite3 prints. Without the ones in front the same bytes would be ${num(unsigned)}: a large positive number, and wrong.`
      : `0x${reg.map(hex2).join('')} = ${fmt(s.value)}. Zeros in front change nothing, so a positive number needs no special care.`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => SIGNED[which].bytes.length + 3, render, dur: (at) => (at === 0 ? 0 : 550), gap: () => 1200, ui });
  buttons.forEach((b, i) => b.addEventListener('click', () => { which = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="signext"]')) mount(img);
''')

# ---------------------------------------------------------------- column.js
script('column', f'''
The movable version of column.svg: getting column j.
wide.db's one row, made by sqlite3 ({WIDE_SQL}) and printed by minisql's .rows 2 as
{WIDE_LINES[0]}. Its header holds one serial type per column, and a value's place in the body
is the header size plus the sizes of all values before it. So to reach column j, the serial
types of columns 0 to j are read, in order, and j sizes are added: work that grows with j.
Choose a column, then Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': column.markup(), 'COLS': WCOLS, 'HS': WHS, 'POS': WB_POS, 'START': COL_J}, r'''
function mount(img) {
  const figure = html('figure', 'live column-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'A record header walked from the left, adding sizes, to find one column.');
  const q = (id) => view.getElementById(id);
  const pick = html('div', 'live-choice');
  pick.append(html('span', null, 'Column'));
  const buttons = COLS.map((c) => {
    const b = html('button', null, c.name);
    b.type = 'button';
    pick.append(b);
    return b;
  });
  const options = html('div', 'live-options');
  options.append(pick);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);
  let j = START;

  // Steps for column j: 0 the header size, then one per serial type read (columns 0 to j).
  function render(at, t) {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === j)));
    const read = at;                      // serial types read so far
    const found = at === j + 1;
    COLS.forEach((c, i) => {
      const tBox = q(`column-t${i}`);
      const vBox = q(`column-v${i}`);
      const isRead = i < read;
      const now = i === read - 1;
      tBox.setAttribute('fill', found && i === j ? '#e5efe6' : isRead ? '#e2e8f3' : '#ffffff');
      tBox.setAttribute('stroke', now ? '#2d6a4f' : '#5d6b60');
      tBox.setAttribute('stroke-width', now ? 2.2 : 1);
      const skipped = isRead && i < j;
      vBox.setAttribute('fill', found && i === j ? '#e5efe6' : skipped ? 'url(#column-hatch)' : '#ffffff');
      vBox.setAttribute('stroke', found && i === j ? '#2d6a4f' : '#5d6b60');
      vBox.setAttribute('stroke-width', found && i === j ? 2 : 1);
      q(`column-vt${i}`).style.fontWeight = found && i === j ? 700 : 400;
    });
    q('column-h').setAttribute('stroke', at === 0 ? '#2d6a4f' : '#5d6b60');
    q('column-h').setAttribute('stroke-width', at === 0 ? 2.2 : 1);
    // The pointer sits where the next value starts.
    const target = Math.min(read, j);
    const from = Math.max(0, Math.min(read - 1, j));
    const k = at >= 1 && at <= j && t < 1 ? ease(t) : 1;
    const x = at === 0 ? POS[0] : POS[from] + (POS[target] - POS[from]) * k;
    q('column-ptr').setAttribute('transform', `translate(${x.toFixed(1)} ${110})`);
    const added = COLS.slice(0, Math.min(read, j)).map((c) => c.size);
    const offset = HS + added.reduce((a, b) => a + b, 0);
    q('column-sum').textContent = `offset = ${HS}${added.length ? ' + ' + added.join(' + ') : ''} = ${offset}`;
    q('column-count').textContent = `serial types read: ${read} · sizes added: ${added.length}`;
    q('column-value').textContent = found ? `column ${COLS[j].name} = ${COLS[j].text}` : `looking for column ${COLS[j].name}`;
    let text;
    const c = COLS[read - 1];
    if (at === 0) text = `To read column ${COLS[j].name}, start with the header size, ${HS}: the values begin ${HS} bytes into the record. Press Play or Step.`;
    else if (!found) text = `Serial type ${c.type} (column ${c.name}): ${c.kind}. Its value is not wanted, but its size is: skip ${c.size} byte${c.size === 1 ? '' : 's'}.`;
    else text = `Serial type ${COLS[j].type}: ${COLS[j].kind}. Column ${COLS[j].name} starts at byte ${offset} of the record${COLS[j].size ? `: ${COLS[j].hex}` : ''}, which is ${COLS[j].text}. That took ${j + 1} serial types and ${j} additions: column h would take ${COLS.length} and ${COLS.length - 1}. The work grows with j.`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => j + 2, render, dur: (at) => (at === 0 ? 0 : 500), gap: () => 1000, ui });
  buttons.forEach((b, i) => b.addEventListener('click', () => { j = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="column"]')) mount(img);
''')

tmp.cleanup()
print(f'values.db: P = {P}, R = {R}, cells at {POINTERS}; lines {VALUES_LINES}; wide.db: {WIDE_LINES[0]}; sqlite3 {VERSION}')
print('wrote page, varint, cell, signext, column (.svg and .js)')
