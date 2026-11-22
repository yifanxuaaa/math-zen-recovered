"""Pictures for Building a SQLite, lesson 2: varints and the record format.

One example runs through the whole page: pets.db, made here in a temporary folder by the
system's sqlite3 (/usr/bin/sqlite3) from PETS_SQL below. Every byte shown is read from that file,
and the cells, rowids and printed lines come from a run of the minisql binary built from tag
minisql-02 in a temporary folder (`.rows 2` with MINISQL_TRACE=1). The bytes the page quotes
are asserted below, so a change in sqlite3 or in the tag stops the script.

  layout.svg  + layout.js   Try a layout: glue, fixed width and commas, and why each fails
  lengths.svg               The header of Rex's row with 8-byte, 1-byte and varint lengths
  varint.svg  + varint.js   A varint, built: 7-bit groups and the "more follows" bit
  record.svg  + record.js   Build a record: values, serial types, then the header size
  cell.svg    + cell.js     Read a row back: one cell of pets.db, byte by byte
  page.svg    + page.js     Finding the cells: page 2 of pets.db, its header and cell pointers
  column.svg  + column.js   Getting one column: the header walk adds up sizes

The scripts never start by themselves: each has Play, Step and Reset, and with reduced motion
every step appears at once.
Usage: python3 building-sqlite-02-varints-and-records.py OUT_DIR
"""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
MINISQL_DIR = os.path.join(REPO, 'minisql')
TAG = 'minisql-02'
SQLITE3 = '/usr/bin/sqlite3'
out = sys.argv[1]
os.makedirs(out, exist_ok=True)

INK, MUTED, RULE, GOAL, RUST, PAPER = '#26392f', '#5d6b60', '#d3d9c6', '#2d6a4f', '#b2573f', '#ffffff'
MONO = "ui-monospace, 'SF Mono', Menlo, monospace"
SOFT = {'green': '#e5efe6', 'tan': '#f3e6d4', 'blue': '#e2e8f3', 'plum': '#efe2ec', 'straw': '#f1edd2', 'teal': '#dcecec', 'stone': '#ece7e0'}
GREY = '#f2f4ee'
FAINT = '#9aa59b'


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def sqlite(path, sql, *opts):
    r = sh([SQLITE3, *opts, path, sql])
    assert r.returncode == 0, r.stderr
    return r.stdout


# ---------------------------------------------------------------- the minisql binary at the tag
same = subprocess.run(['git', 'diff', '--quiet', TAG, '--', 'src', 'Makefile'], cwd=MINISQL_DIR).returncode == 0
assert same, f'minisql/src differs from {TAG}: the pictures must replay the tagged code'
tmp = tempfile.TemporaryDirectory()
T = tmp.name
BUILD = os.path.join(T, TAG)
os.makedirs(BUILD)
archive = subprocess.run(['git', 'archive', TAG, '.'], cwd=MINISQL_DIR, capture_output=True, check=True).stdout
subprocess.run(['tar', '-x', '-C', BUILD], input=archive, check=True)
subprocess.run(['make', '-C', BUILD, 'minisql'], check=True, stdout=subprocess.DEVNULL)
MINISQL = os.path.join(BUILD, 'minisql')
VERSION = sh([SQLITE3, '-version']).stdout.split()[0]

PETS_SQL = ("CREATE TABLE pets(name, kind, age); "
            "INSERT INTO pets VALUES ('Rex','dog',3), ('Tom','cat',NULL), ('Pip, Jr.','bird',2);")
PETS_DB = os.path.join(T, 'pets.db')
sqlite(PETS_DB, PETS_SQL)
NAMES = ['name', 'kind', 'age']


def run_rows(path, table):
    """minisql .rows 2 with the trace on: its lines and its events, checked against sqlite3."""
    r = sh([MINISQL, path, '.rows', '2'], env={**os.environ, 'MINISQL_TRACE': '1'})
    assert r.returncode == 0, r.stderr
    events = [json.loads(line) for line in r.stderr.splitlines() if line.startswith('{')]
    lines = r.stdout.rstrip('\n').split('\n')
    theirs = sqlite(path, f'SELECT rowid, * FROM {table}', '-cmd', '.mode quote').rstrip('\n').split('\n')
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


def ssize(t):
    return [0, 1, 2, 3, 4, 6, 8, 8, 0, 0, 0, 0][t] if t < 12 else (t - 12) // 2


def sval(t, b):
    if t == 0:
        return None
    if t <= 6:
        return int.from_bytes(b, 'big', signed=True)
    assert t >= 13 and t % 2 == 1, t  # pets.db holds only NULL, small integers and text
    return b.decode('utf-8')


def quote(v):
    if v is None:
        return 'NULL'
    if isinstance(v, int):
        return str(v)
    return "'" + v.replace("'", "''") + "'"


def kind(t):
    n = ssize(t)
    if t == 0:
        return 'NULL, no bytes'
    if t <= 6:
        return f'a {n}-byte integer'
    return f'text of ({t} − 13)/2 = {n} bytes'


def hexes(b):
    return ' '.join(f'{x:02x}' for x in b)


def cell(d, base, ev):
    """The parts of one cell, from the offset the trace gives; offsets are from the cell's start."""
    at = base + ev['offset']
    size, n1 = varint(d, at)
    rowid, n2 = varint(d, at + n1)
    assert size == ev['payload'] and rowid == ev['rowid']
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
    return {'offset': ev['offset'], 'bytes': list(d[at:rec + size]), 'payload': [0, n1, size], 'rowid': [n1, n1 + n2, rowid],
            'header': [n1 + n2, n1 + n2 + n3, hs], 'cols': cols}


def line_of(c):
    return ','.join([str(c['rowid'][2])] + [quote(x['value']) for x in c['cols']])


PETS = open(PETS_DB, 'rb').read()
P = int.from_bytes(PETS[16:18], 'big')
R = PETS[20]
U = P - R
BASE = P  # page 2 starts at (2 - 1) P
LINES, EVENTS = run_rows(PETS_DB, 'pets')
reads = [e for e in EVENTS if e['op'] == 'read']
assert reads == [{'op': 'read', 'offset': 0, 'bytes': 100}, {'op': 'read', 'offset': P, 'bytes': P}], reads
CELLS = [cell(PETS, BASE, e) for e in EVENTS if e['op'] == 'cell']
assert [line_of(c) for c in CELLS] == LINES
PAGE_HEAD = list(PETS[BASE:BASE + 8 + 2 * len(CELLS)])
assert PAGE_HEAD[0] == 0x0d and int.from_bytes(bytes(PAGE_HEAD[3:5]), 'big') == len(CELLS)
POINTERS = [int.from_bytes(bytes(PAGE_HEAD[8 + 2 * i:10 + 2 * i]), 'big') for i in range(len(CELLS))]
assert POINTERS == [c['offset'] for c in CELLS]
CONTENT = int.from_bytes(bytes(PAGE_HEAD[5:7]), 'big')
assert CONTENT == min(POINTERS)
SIZES = [len(c['bytes']) for c in CELLS]
assert all(POINTERS[i] + SIZES[i] <= U for i in range(len(CELLS)))

# What the page quotes, byte for byte.
assert (P, R, U) == (4096, 12, 4084), (P, R, U)
assert LINES == ["1,'Rex','dog',3", "2,'Tom','cat',NULL", "3,'Pip, Jr.','bird',2"], LINES
assert hexes(PAGE_HEAD) == '0d 00 00 00 03 0f c8 00 0f e7 0f db 0f c8', hexes(PAGE_HEAD)
assert POINTERS == [4071, 4059, 4040], POINTERS
assert hexes(CELLS[0]['bytes']) == '0b 01 04 13 13 01 52 65 78 64 6f 67 03'
assert hexes(CELLS[1]['bytes']) == '0a 02 04 13 13 00 54 6f 6d 63 61 74'
assert hexes(CELLS[2]['bytes']) == '11 03 04 1d 15 01 50 69 70 2c 20 4a 72 2e 62 69 72 64 02'
RECORDS = [c['bytes'][c['header'][0]:] for c in CELLS]
assert [len(r) for r in RECORDS] == [11, 10, 17] and sum(len(r) for r in RECORDS) == 38
assert [[x['type'] for x in c['cols']] for c in CELLS] == [[19, 19, 1], [19, 19, 0], [29, 21, 1]]
for c in CELLS:  # text of n bytes is 13 + 2n; a 1-byte integer is 1; NULL is 0
    for x in c['cols']:
        v = x['value']
        assert x['type'] == (0 if v is None else 1 if isinstance(v, int) else 13 + 2 * len(v.encode())), x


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


# A varint of two bytes, as sqlite3 writes it: a rowid of 300 in a table of its own.
R300_DB = os.path.join(T, 'r300.db')
sqlite(R300_DB, "CREATE TABLE t(a); INSERT INTO t(rowid, a) VALUES (300, 'x');")
R300 = open(R300_DB, 'rb').read()
at300 = P + int.from_bytes(R300[P + 8:P + 10], 'big')
_, n300 = varint(R300, at300)
ROWID300 = list(R300[at300 + n300:at300 + n300 + 2])
assert ROWID300 == [0x82, 0x2c] == encode(300), ROWID300
FOUND = {
    '3': {'bytes': CELLS[2]['bytes'][1:2], 'where': 'the rowid of Pip’s cell in pets.db'},
    '19': {'bytes': CELLS[0]['bytes'][3:4], 'where': 'the serial type of \'Rex\' in pets.db'},
    '300': {'bytes': ROWID300, 'where': 'a rowid of 300 in a table made by sqlite3'},
}
for k, v in FOUND.items():
    assert encode(int(k)) == v['bytes'], (k, v)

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
        a += f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ' stroke="none"'
        a += f' rx="{rx}"' if rx else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}"{a}{extra}/>')

    def markup(self):
        return '\n'.join(self.o + ['</svg>']) + '\n'

    def save(self, name):
        open(os.path.join(out, name), 'w').write(self.markup())


HATCH = '<pattern id="{id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="#9aa59b" stroke-width="2"/></pattern>'
CELL_FILLS = [SOFT['plum'], SOFT['teal'], SOFT['straw']]
COL_FILLS = [SOFT['green'], SOFT['tan'], SOFT['plum']]


def at_attr(k, only=False):
    """An element revealed from step k on (or only at step k): the scripts read these."""
    return f' data-at="{k}"' + (' data-only="1"' if only else '') + (' opacity="0"' if k > 0 else '')


# ================================================================= 1. layout: three naive tries
VALUES = [[x['value'] for x in c['cols']] for c in CELLS]
assert VALUES == [['Rex', 'dog', 3], ['Tom', 'cat', None], ['Pip, Jr.', 'bird', 2]]
DATA_BYTES = [sum(len(v.encode()) if isinstance(v, str) else 0 if v is None else 1 for v in row) for row in VALUES]
assert DATA_BYTES == [7, 6, 13]


def glue(row):
    """Values one after another: text as its bytes, a small integer as one byte, NULL as nothing."""
    out_ = []
    for i, v in enumerate(row):
        if isinstance(v, str):
            out_ += [(ch, i, 'text') for ch in v]
        elif v is not None:
            out_.append((f'{v:02x}', i, 'int'))
    return out_


def commas(row):
    out_ = []
    for i, v in enumerate(row):
        if i:
            out_.append((',', -1, 'sep'))
        out_ += [(ch, i, 'text') for ch in ('' if v is None else str(v))]
    return out_


GLUE = [glue(r) for r in VALUES]
COMMA = [commas(r) for r in VALUES]
assert [len(g) for g in GLUE] == DATA_BYTES
assert [len(c) for c in COMMA] == [9, 8, 15]
FIXED = [16, 16, 8]
ROW_FIXED = sum(FIXED)
LX, LB, LY, LROW = 56, 22, 44, 58
SHOW = {' ': '␣'}


def lay_row_y(r):
    return LY + r * LROW


def lay_boxes(s, pieces, r, fills):
    y = lay_row_y(r)
    for i, (ch, col, what) in enumerate(pieces):
        x = LX + i * LB
        fill = SOFT['stone'] if what == 'sep' else fills[col]
        s.rect(x, y, LB - 2, 26, fill=fill, stroke=RULE, rx=3)
        if what == 'int':
            s.text(x + (LB - 2) / 2, y + 17, ch, anchor='middle', size=10, mono=True, fill=INK, weight=700)
        else:
            s.text(x + (LB - 2) / 2, y + 18, SHOW.get(ch, ch), anchor='middle', size=13, mono=True, fill=INK)


def tick(s, x, y, color, k, label=None):
    s.add(f'<g{at_attr(k)}><path d="M{x:.1f} {y - 5} L{x:.1f} {y + 31}" stroke="{color}" stroke-width="2.2" stroke-linecap="round"/>'
          + (f'<text x="{x:.1f}" y="{y - 8}" text-anchor="middle" font-size="11" font-weight="700" fill="{color}">{label}</text>' if label else '') + '</g>')


def note(s, r, text, color, k):
    y = lay_row_y(r) + 42
    t = text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    s.add(f'<text x="{LX}" y="{y}" font-size="10.5" fill="{color}"{at_attr(k)}>{t}</text>')


def hot_row(s, r, k):
    y = lay_row_y(r)
    s.add(f'<rect x="14" y="{y - 14}" width="378" height="{LROW - 2}" rx="6" fill="{SOFT["straw"]}" stroke="none" opacity="0" data-at="{k}" data-only="1" data-glow="0.55"/>')


LAYOUT_SAYS = {
    'glue': [
        f'Glue: write the values one after another with nothing between them. That is {DATA_BYTES[0]} + {DATA_BYTES[1]} + {DATA_BYTES[2]} = {sum(DATA_BYTES)} bytes for the three rows: as small as it gets. Press Step to read them back.',
        'Row 1 is R e x d o g, then the byte 03. Where does the name end? Rex + dog, R + exdog and Rexdo + g are all possible: nothing in the bytes says.',
        'Row 2 has 6 bytes for 3 columns. Tom’s age is NULL, so it left no trace at all: a reader cannot even tell that a third value was there.',
        f'Row 3: is the last byte, 02, the number 2 or a character? Glue keeps neither the length nor the kind of a value. {sum(DATA_BYTES)} bytes, and no reader can split them.',
    ],
    'fixed': [
        f'Fixed width: give every name 16 bytes, every kind 16 and every age 8, and fill what is left with zeros. Every row is {ROW_FIXED} bytes, {3 * ROW_FIXED} for the three. Press Step.',
        'Reading is easy now: the kind always starts at byte 16 and the age at byte 32, whatever the name. This is how the 100-byte file header of Lesson 1 works.',
        f'But Rex uses {DATA_BYTES[0]} of his {ROW_FIXED} bytes, and the rest are zeros (hatched). And Tom has no age: which 8 bytes mean “none”? Eight zeros would read as the age 0.',
        f'And a name of 17 letters would not fit at all. {3 * ROW_FIXED} bytes for {sum(DATA_BYTES)} bytes of data, and still a limit on every value. SQLite stores these three rows in {sum(len(r) for r in RECORDS)}.',
    ],
    'commas': [
        f'Commas, as in a CSV file: a separator between values. {len(COMMA[0])} + {len(COMMA[1])} + {len(COMMA[2])} = {sum(len(c) for c in COMMA)} bytes. Press Step to split them.',
        'Row 1 splits at its two commas into Rex, dog and 3. So far so good.',
        'Row 3: the name Pip, Jr. has a comma of its own. Split at every comma and the row has four values for three columns: Pip, “ Jr.”, bird and 2.',
        'Row 2 ends with a comma and nothing after it: is the age NULL, or empty text? And is the 3 of row 1 the number 3 or the text “3”? A separator says where a value ends, but never what it is.',
    ],
}
LAYOUT_TABS = [('glue', 'Glue'), ('fixed', 'Fixed width'), ('commas', 'Commas')]
LAYOUT_SUM = {
    'glue': f'{sum(DATA_BYTES)} bytes, but the reader cannot split them',
    'fixed': f'{3 * ROW_FIXED} bytes, mostly zeros, and a 17-letter name does not fit',
    'commas': f'{sum(len(c) for c in COMMA)} bytes, until a value contains a comma',
}
LAYOUT_H = LY + 3 * LROW + 26


def layout_svg():
    s = Svg(400, LAYOUT_H, 'Three ways to store the pets, and where each one fails',
            'The three rows of pets.db stored three naive ways: glued together, in fixed-width fields, and separated by commas. '
            'Glue loses where each value ends; fixed width wastes most of its bytes; a comma inside the name Pip, Jr. breaks the commas.')
    s.add('<defs>' + HATCH.format(id='layout-hatch') + '</defs>')
    for ti, (tab, label) in enumerate(LAYOUT_TABS):
        s.add(f'<g id="layout-{tab}"{"" if ti == 0 else " display=\"none\""}>')
        s.text(20, 18, f'{label}: the three pets', fill=INK, size=13, weight=600)
        for r in range(3):
            hot_row(s, r, {'glue': [1, 2, 3], 'fixed': [1, 2, 3], 'commas': [1, 3, 2]}[tab][r])
        for r in range(3):
            y = lay_row_y(r)
            s.text(20, y + 18, f'row {r + 1}', size=10, fill=MUTED)
        if tab == 'glue':
            for r in range(3):
                lay_boxes(s, GLUE[r], r, COL_FILLS)
            for cut in (1, 3, 5):
                tick(s, LX + cut * LB - 1, lay_row_y(0), RUST, 1, '?')
            note(s, 0, 'Rex | dog?  R | exdog?  Rexdo | g?', RUST, 1)
            x = LX + len(GLUE[1]) * LB + 4
            s.add(f'<text x="{x:.1f}" y="{lay_row_y(1) + 18}" font-size="11" font-weight="700" fill="{RUST}"{at_attr(2)}>age: ?</text>')
            note(s, 1, 'three columns, but only two values left a trace', RUST, 2)
            x = LX + (len(GLUE[2]) - 1) * LB
            s.add(f'<rect x="{x - 1:.1f}" y="{lay_row_y(2) - 1}" width="{LB:.1f}" height="28" rx="4" fill="none" stroke="{RUST}" stroke-width="2.2"{at_attr(3)}/>')
            note(s, 2, '02: the number 2, or a character?', RUST, 3)
        elif tab == 'commas':
            for r in range(3):
                lay_boxes(s, COMMA[r], r, COL_FILLS)
            for r, color, k in ((0, GOAL, 1), (2, RUST, 2), (1, RUST, 3)):
                for i, (_, _, what) in enumerate(COMMA[r]):
                    if what == 'sep' or (r == 2 and COMMA[r][i][0] == ','):
                        tick(s, LX + i * LB + (LB - 2) / 2, lay_row_y(r), color, k)
            note(s, 0, 'Rex · dog · 3', GOAL, 1)
            note(s, 2, 'Pip · " Jr." · bird · 2: four values for three columns', RUST, 2)
            note(s, 1, 'Tom · cat · (nothing): NULL, or empty text?', RUST, 3)
        else:
            scale = 300 / ROW_FIXED
            for r in range(3):
                y = lay_row_y(r)
                x = LX
                for i, w in enumerate(FIXED):
                    v = VALUES[r][i]
                    used = len(v.encode()) if isinstance(v, str) else 1 if v is not None else 0
                    s.rect(x, y, w * scale - 2, 26, fill=PAPER, stroke=RULE, rx=3)
                    s.rect(x + used * scale, y + 1, (w - used) * scale - 3, 24, fill='url(#layout-hatch)', extra=' opacity="0.35" data-pad="1"')
                    if used:
                        s.rect(x, y, used * scale, 26, fill=COL_FILLS[i], stroke=RULE, rx=3)
                    shown = v if isinstance(v, str) else (f'{v:02x}' if v is not None else '')
                    s.text(x + 3, y + 17, shown, size=10 if isinstance(v, str) else 9.5, mono=True, fill=INK)
                    x += w * scale
            for k, label in ((0, '0'), (16, '16'), (32, '32')):
                s.text(LX + k * scale, LY - 6, label, size=8.6, mono=True, fill=FAINT)
            s.text(LX + ROW_FIXED * scale - 2, LY - 6, f'{ROW_FIXED} bytes', anchor='end', size=8.6, fill=FAINT)
            for r in range(3):
                tick(s, LX + 32 * scale - 1, lay_row_y(r), GOAL, 1)
            note(s, 0, 'the age always starts at byte 32', GOAL, 1)
            note(s, 1, f'{DATA_BYTES[1]} of {ROW_FIXED} bytes used; which 8 bytes mean “no age”?', RUST, 2)
            note(s, 2, 'Pip, Jr. fits; a 17-letter name would not', RUST, 3)
        s.text(20, LAYOUT_H - 8, LAYOUT_SUM[tab], size=11.5, fill=INK, weight=600, extra=at_attr(3))
        s.add('</g>')
    return s


layout = layout_svg()
layout.save('layout.svg')

# ================================================================= 2. lengths: the cost of storing lengths
REX = CELLS[0]
REX_HS = REX['header'][2]
REX_TYPES = [x['type'] for x in REX['cols']]
REX_TYPE_BYTES = REX['bytes'][REX['header'][1]:REX['header'][0] + REX_HS]
assert hexes(REX_TYPE_BYTES) == '13 13 01'


def lengths_svg():
    s = Svg(400, 240, 'The header of Rex’s row with three kinds of length',
            f'Rex’s row has {DATA_BYTES[0]} bytes of values. Its three kind-and-length numbers take 24 bytes as 8-byte fields, '
            f'3 bytes as single bytes (but then nothing can be longer than 255 bytes), and 3 bytes as varints, which is what pets.db holds: {hexes(REX_TYPE_BYTES)}.')
    s.text(20, 18, f'Rex’s row: three numbers in front of {DATA_BYTES[0]} bytes of values', fill=INK, size=13, weight=600)
    scale = 11
    rows = [('an 8-byte number each', 24, 'header: 24 bytes', RUST, 'the header is three times the size of the values'),
            ('one byte each', 3, '3 B', RUST, '3 bytes, but then no text could be longer than 255 bytes'),
            ('varints, as pets.db stores it', 3, '3 B', GOAL, f'3 bytes, {hexes(REX_TYPE_BYTES)}, and room for any length')]
    for i, (label, hb, htext, color, verdict) in enumerate(rows):
        y = 48 + i * 64
        s.text(20, y, label, size=10.5, fill=INK, weight=600)
        s.rect(20, y + 8, hb * scale - 2, 24, fill=SOFT['straw'], stroke=MUTED, sw=0.8, rx=3)
        s.text(20 + (hb * scale - 2) / 2, y + 24, htext, anchor='middle', size=10, fill=INK)
        x = 20 + hb * scale
        s.rect(x, y + 8, DATA_BYTES[0] * scale - 2, 24, fill=SOFT['green'], stroke=MUTED, sw=0.8, rx=3)
        s.text(x + (DATA_BYTES[0] * scale - 2) / 2, y + 24, f'values: {DATA_BYTES[0]} B', anchor='middle', size=10, fill=INK)
        s.text(20, y + 46, verdict, size=10.5, fill=color)
    return s


lengths_svg().save('lengths.svg')

# ================================================================= 3. varint: the static first frame (300)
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

# ================================================================= 4. record: build a record
RB_X, RB_W, RB_Y = 20, 21, 70
REC_LEG_Y = 132


def rec_parts(c):
    """For one cell: the record bytes and, per column, its type slot, value range and legend line."""
    base = c['header'][0]
    rec = RECORDS[CELLS.index(c)]
    hs = c['header'][2]
    cols = []
    for i, x in enumerate(c['cols']):
        v = x['value']
        t = x['type']
        if isinstance(v, str):
            n = len(v.encode())
            why = f'text of {n} bytes → 13 + 2·{n} = {t} = 0x{t:02x}'
        elif v is None:
            why = 'NULL → serial type 0, and no value bytes'
        else:
            why = f'an integer that fits in 1 byte → serial type {t}'
        cols.append({'slot': x['tfrom'] - base, 'from': x['vfrom'] - base, 'to': x['vto'] - base, 'type': t,
                     'line': f'{NAMES[i]} = {quote(v)}: {why}'})
    return rec, hs, cols


def record_svg():
    s = Svg(400, REC_LEG_Y + 18 * 4 + 34, 'Building the record of one pets row',
            'The values of a row laid out back to back, then one serial type per column written in front of them, then the size of that header, '
            'which gives the record exactly as pets.db stores it.')
    s.text(20, 18, '', fill=INK, size=13, weight=600, id='record-title')
    for r, c in enumerate(CELLS):
        rec, hs, cols = rec_parts(c)
        s.add(f'<g id="record-row-{r}"{"" if r == 0 else " display=\"none\""}>')
        s.text(RB_X, RB_Y - 22, 'header', size=10, fill=INK, weight=600, extra=at_attr(1))
        s.text(RB_X + hs * RB_W, RB_Y - 22, 'values, back to back', size=10, fill=INK, weight=600)
        for i, col in enumerate(cols):
            if col['to'] > col['from']:
                mid = RB_X + (col['from'] + col['to']) / 2 * RB_W - 1
                s.text(mid, RB_Y - 7, quote(VALUES[r][i]), anchor='middle', size=9.5, mono=True, fill=MUTED)
        for i, b in enumerate(rec):
            x = RB_X + i * RB_W
            if i < hs:
                s.rect(x, RB_Y, RB_W - 2, 24, fill=PAPER, stroke=FAINT, rx=3, extra=' stroke-dasharray="3 2"')
                k = len(cols) + 1 if i == 0 else 1 + next(j for j, col in enumerate(cols) if col['slot'] == i)
                fill = SOFT['straw'] if i == 0 else COL_FILLS[k - 1]
                s.add(f'<g{at_attr(k)}>')
                s.rect(x, RB_Y, RB_W - 2, 24, fill=fill, stroke=MUTED, rx=3)
                s.text(x + (RB_W - 2) / 2, RB_Y + 16, f'{b:02x}', anchor='middle', size=10.5, mono=True, fill=INK)
                s.add('</g>')
            else:
                j = next(j for j, col in enumerate(cols) if col['from'] <= i < col['to'])
                s.rect(x, RB_Y, RB_W - 2, 24, fill=COL_FILLS[j], stroke=RULE, rx=3)
                s.text(x + (RB_W - 2) / 2, RB_Y + 16, f'{b:02x}', anchor='middle', size=10.5, mono=True, fill=INK)
        for j, col in enumerate(cols):
            x0 = RB_X + col['slot'] * RB_W + (RB_W - 2) / 2
            if col['to'] > col['from']:
                x1 = RB_X + (col['from'] + col['to']) / 2 * RB_W - 1
                s.add(f'<path d="M{x0:.1f} {RB_Y + 26} C{x0:.1f} {RB_Y + 46} {x1:.1f} {RB_Y + 46} {x1:.1f} {RB_Y + 26}" fill="none" stroke="{GOAL}" stroke-width="1.6"{at_attr(j + 1)}/>')
            else:
                s.text(x0, RB_Y + 40, 'no bytes', anchor='middle', size=9, fill=RUST, extra=at_attr(j + 1))
            s.rect(16, REC_LEG_Y + 18 * j - 12, 368, 17, fill=SOFT['straw'], rx=3, extra=f' opacity="0" data-at="{j + 1}" data-only="1" data-glow="0.7"')
            s.rect(20, REC_LEG_Y + 18 * j - 9, 10, 10, fill=COL_FILLS[j], stroke=RULE, rx=2, extra=at_attr(j + 1))
            s.text(36, REC_LEG_Y + 18 * j, col['line'], size=10, fill=INK, extra=at_attr(j + 1))
        k = len(cols)
        y = REC_LEG_Y + 18 * k
        s.rect(16, y - 12, 368, 17, fill=SOFT['straw'], rx=3, extra=f' opacity="0" data-at="{k + 1}" data-only="1" data-glow="0.7"')
        s.rect(20, y - 9, 10, 10, fill=SOFT['straw'], stroke=MUTED, rx=2, extra=at_attr(k + 1))
        s.text(36, y, f'header size: 1 + {k} = {hs} bytes, counting itself → 0x{hs:02x}', size=10, fill=INK, extra=at_attr(k + 1))
        foot = REC_LEG_Y + 18 * 4 + 22
        s.text(20, foot, f'values only: {len(rec) - hs} bytes, and nothing says where one ends', size=11, fill=RUST, extra=' data-at="0" data-only="1"')
        s.text(20, foot, f'the record, {len(rec)} bytes, exactly as pets.db stores it', size=11, fill=GOAL, weight=600, extra=at_attr(k + 2))
        s.add('</g>')
    return s


record = record_svg()
record.save('record.svg')
RECORD_DATA = []
for r, c in enumerate(CELLS):
    rec, hs, cols = rec_parts(c)
    says = [f'Row {r + 1}: {", ".join(quote(v) for v in VALUES[r])}. Its values, back to back, are {len(rec) - hs} bytes. '
            'On their own they are the glue that failed above. Press Play or Step to write the header in front.']
    for i, col in enumerate(cols):
        v = VALUES[r][i]
        if isinstance(v, str):
            n = len(v.encode())
            says.append(f'Column {NAMES[i]} is text of {n} bytes. Its serial type says both at once: text of n bytes is 13 + 2n, so 13 + 2·{n} = {col["type"]}, '
                        f'written as the 1-byte varint {col["type"]:02x}. A reader gets n back as ({col["type"]} − 13)/2 = {n}.')
        elif v is None:
            says.append(f'Column {NAMES[i]} is NULL: serial type 0, and no value bytes at all. The header alone says “nothing here”.')
        else:
            says.append(f'Column {NAMES[i]} is the integer {v}, which fits in one byte: serial type {col["type"]}, and its value is the one byte {v:02x}.')
    says.append(f'Last, the reader must know where the header stops. So it starts with its own size: 1 byte for the size itself plus {len(cols)} serial types = {hs}, written {hs:02x}.')
    says.append(f'Done: {hexes(rec)}. {hs} bytes of header and {len(rec) - hs} of values, {len(rec)} in all, the bytes pets.db holds for this row. '
                'Every header number was below 128, so each took one byte.')
    RECORD_DATA.append({'title': f'Build the record of row {r + 1}: {", ".join(quote(v) for v in VALUES[r])}', 'says': says})

# ================================================================= 5. cell: read one row back
CB_X, CB_W, CB_Y, CB_ROW, PER_ROW = 46, 32, 34, 34, 11
PART_FILLS = {'payload': SOFT['stone'], 'rowid': SOFT['blue'], 'header': SOFT['straw']}
LINE_Y = 128


def cell_parts(c):
    """The steps of the decode: (label, [byte ranges], fill, line, say)."""
    b = c['bytes']
    parts = []
    a, z, size = c['payload']
    parts.append(('payload size', [[a, z]], PART_FILLS['payload'], f'record size    {hexes(b[a:z])}  →  {size} bytes after the rowid',
                  f'A cell starts with a varint: the size of the record (SQLite calls it the payload). {hexes(b[a:z])} has its top bit clear, so it is one byte: {size}.'))
    a, z, rid = c['rowid']
    parts.append(('rowid', [[a, z]], PART_FILLS['rowid'], f'rowid          {hexes(b[a:z])}  →  {rid}', f'Then the rowid, another varint: {hexes(b[a:z])}, one byte, the value itself.'))
    a, z, hs = c['header']
    parts.append(('header size', [[a, z]], PART_FILLS['header'], f'header size    {hexes(b[a:z])}  →  {hs} bytes, this one included',
                  f'The record begins. Its first varint is the size of its header, {hs} bytes counting itself: so {hs - (z - a)} serial types follow, and the values start right after them.'))
    for i, x in enumerate(c['cols']):
        name = NAMES[i]
        vb = b[x['vfrom']:x['vto']]
        val = quote(x['value'])
        if x['vto'] > x['vfrom']:
            bytes_ = f'the next {len(vb)} byte{"s" if len(vb) > 1 else ""}, {hexes(vb)}, {"are" if len(vb) > 1 else "is"} {val}.'
        else:
            bytes_ = f'no bytes are read: the value is {val}.'
        say = f'Column {name}: serial type {x["type"]} is {kind(x["type"])}; {bytes_}'
        parts.append((name, [[x['tfrom'], x['tto']], [x['vfrom'], x['vto']]], COL_FILLS[i % 3],
                      f'{name}: type {x["type"]} = {kind(x["type"])}  →  {val}', say))
    return parts


CELL_DATA = []
for c in CELLS:
    parts = cell_parts(c)
    CELL_DATA.append({'rowid': c['rowid'][2], 'offset': c['offset'], 'bytes': c['bytes'], 'line': line_of(c),
                      'parts': [{'label': p[0], 'ranges': p[1], 'fill': p[2], 'line': p[3], 'say': p[4]} for p in parts]})
CELL_H = LINE_Y + 16 * 6 + 42


def cell_svg():
    s = Svg(400, CELL_H, 'One cell of pets.db, decoded byte by byte',
            'The bytes of one cell on page 2 of pets.db, coloured by what they are: the record size, the rowid, the header size, '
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
    s.text(20, CELL_H - 16, f'./minisql pets.db .rows 2  →  {first["line"]}', size=11, mono=True, fill=GOAL, weight=600, id='cell-out')
    return s


cell_svg().save('cell.svg')
CELL_TITLE = 'Cell {i} of page 2: rowid {rowid}, {n} bytes at offset {offset}'

# ================================================================= 6. page: finding the cells on page 2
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
    s = Svg(400, 318, 'Page 2 of pets.db: the page header, the cell pointers and the cells',
            f'Page 2 of pets.db, {P:,} bytes. Its first {HEAD_N} bytes are the page header and {len(CELLS)} cell pointers; '
            f'the cells sit at the end of the page, from offset {CONTENT:,}, each pointed to by one pointer.')
    s.add('<defs>' + HATCH.format(id='page-hatch') + '</defs>')
    s.text(20, 18, f'Page 2 of pets.db: {P:,} bytes, read in one piece', fill=INK, size=13, weight=600)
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
        s.text(x + (BOX_W - 2) / 2, BOX_Y + 18, f'{b:02x}', anchor='middle', size=11, mono=True, fill=INK if f[4] else FAINT)
    for a, b, label, _, used in HEAD_FIELDS:
        x = BOX_X + (a + b) / 2 * BOX_W - 1
        s.text(x, BOX_Y + 40, label, anchor='middle', size=8.6, fill=INK if used else FAINT)
        s.text(x, BOX_Y + 50, str(a) if b - a == 1 else f'{a}–{b - 1}', anchor='middle', size=7.8, fill=FAINT)
    s.text(20, BLK_Y - 4, f'bytes {TAIL_FROM:,}–{P - 1:,}: the cells, packed from the end', size=10, fill=INK)
    for i in sorted(range(len(CELLS)), key=lambda i: POINTERS[i]):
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
        s.text(20, 256 + 16 * i, LINES[i], size=11, mono=True, fill=INK, id=f'page-out-{i}', extra=' opacity="0.25"')
    s.text(20, 310, f'reads: the 100-byte header, then page 2 ({P:,} bytes at offset {P:,})', size=10.5, fill=INK, id='page-reads')
    return s


page = page_svg()
page.save('page.svg')

# ================================================================= 7. column: getting one column of Pip's row
PIP = CELLS[2]
PREC = PIP['header'][0]
PHS = PIP['header'][2]
PCOLS = [{'name': NAMES[i], 'type': x['type'], 'size': ssize(x['type']), 'text': quote(x['value']), 'kind': kind(x['type']),
          'at': x['vfrom'] - PREC, 'hex': hexes(PIP['bytes'][x['vfrom']:x['vto']])} for i, x in enumerate(PIP['cols'])]
assert all(x['tto'] - x['tfrom'] == 1 for x in PIP['cols']) and PHS == 1 + len(PCOLS)
for i, x in enumerate(PCOLS):
    assert x['at'] == PHS + sum(PCOLS[k]['size'] for k in range(i))
assert PCOLS[2]['at'] == 16
WH_X, WH_W, WH_Y = 20, 40, 44
WB_X, WB_Y, WB_H = 20, 112, 30
COL_J = 2


def wb_w(size):
    return 20 + 8 * size


WB_POS = []
_x = WB_X
for x in PCOLS:
    WB_POS.append(_x)
    _x += wb_w(x['size']) + 3
assert _x - 3 <= 380


def column_svg(j=COL_J):
    s = Svg(400, 252, f'Getting column {PCOLS[j]["name"]} of Pip’s record: walking its header',
            f'The record of Pip’s row in pets.db: a header of {PHS} bytes (its size, then one serial type per column) and the values after it. '
            f'To find column {PCOLS[j]["name"]}, the serial types before it are read and their sizes added.')
    s.add('<defs>' + HATCH.format(id='column-hatch') + '</defs>')
    s.text(20, 18, 'pets.db, rowid 3: a record of 3 columns', fill=INK, size=13, weight=600)
    s.text(WH_X, WH_Y - 6, 'header: its size, then one serial type per column', size=10)
    s.rect(WH_X, WH_Y, WH_W - 4, 26, fill=SOFT['straw'], stroke=MUTED, rx=3, id='column-h')
    s.text(WH_X + (WH_W - 4) / 2, WH_Y + 17, f'{PHS:02x}', anchor='middle', size=12, mono=True, fill=INK)
    s.text(WH_X + (WH_W - 4) / 2, WH_Y + 40, 'size', anchor='middle', size=9)
    for i, x in enumerate(PCOLS):
        hx = WH_X + (i + 1) * WH_W
        lit = i <= j
        s.rect(hx, WH_Y, WH_W - 4, 26, fill=SOFT['green'] if i == j else (SOFT['blue'] if lit else PAPER), stroke=GOAL if i == j else MUTED,
               sw=1.6 if i == j else 1, rx=3, id=f'column-t{i}')
        s.text(hx + (WH_W - 4) / 2, WH_Y + 17, f'{x["type"]:02x}', anchor='middle', size=12, mono=True, fill=INK)
        s.text(hx + (WH_W - 4) / 2, WH_Y + 40, x['name'], anchor='middle', size=10, fill=INK, weight=600)
    s.text(WB_X, WB_Y - 6, 'values, back to back: each as wide as its size', size=10)
    for i, x in enumerate(PCOLS):
        fill = SOFT['green'] if i == j else ('url(#column-hatch)' if i < j else PAPER)
        s.rect(WB_POS[i], WB_Y, wb_w(x['size']), WB_H, fill=fill, stroke=GOAL if i == j else MUTED, sw=1.6 if i == j else 1, rx=3, id=f'column-v{i}')
        s.text(WB_POS[i] + wb_w(x['size']) / 2, WB_Y + WB_H + 13, x['text'], anchor='middle', size=9, mono=True, fill=INK, id=f'column-vt{i}')
        s.text(WB_POS[i] + wb_w(x['size']) / 2, WB_Y + 19, str(x['size']), anchor='middle', size=9, fill=MUTED)
    s.add(f'<g id="column-ptr" transform="translate({WB_POS[j]:.1f} {WB_Y - 2})"><path d="M0 0 L-5 -8 L5 -8 Z" fill="{GOAL}"/></g>')
    sizes = ' + '.join(str(PCOLS[i]['size']) for i in range(j))
    s.text(20, 190, f'offset of {PCOLS[j]["name"]} = {PHS} + {sizes} = {PCOLS[j]["at"]}', size=11.5, mono=True, fill=INK, id='column-sum')
    s.text(20, 210, f'serial types read: {j + 1} · sizes added: {j}', size=11, fill=INK, id='column-count')
    s.text(20, 232, f'column {PCOLS[j]["name"]} = {PCOLS[j]["text"]}', size=12, fill=GOAL, weight=600, id='column-value')
    s.text(20, 248, 'Hatched: values skipped over. The number in a value is its size in bytes.', size=9.5)
    return s


column = column_svg()
column.save('column.svg')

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
// A row of choice buttons (.live-choice): returns the box and the buttons.
function choices(label, names) {
  const box = html('div', 'live-choice');
  box.append(html('span', null, label));
  const buttons = names.map((name) => { const b = html('button', null, name); b.type = 'button'; box.append(b); return b; });
  const options = html('div', 'live-options');
  options.append(box);
  return { options, buttons };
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
// Elements drawn with data-at="k" appear at step k (fading in during that step) and stay;
// with data-only they show at step k alone, at the opacity in data-glow.
function reveal(group, at, t) {
  for (const node of group.querySelectorAll('[data-at]')) {
    const k = Number(node.dataset.at);
    const only = node.dataset.only === '1';
    const full = Number(node.dataset.glow ?? 1);
    const on = only ? at === k : at >= k;
    node.setAttribute('opacity', on ? (at === k && k > 0 ? ease(t) : 1) * full : 0);
  }
}
'''


def script(name, about, data, body):
    lines = [f'// {line}' if line else '//' for line in about.strip().split('\n')]
    head = '\n'.join(lines) + '\n// Written by math-zen/tools/figures/building-sqlite-02-varints-and-records.py; do not edit by hand.\n'
    consts = ''.join(f'const {k} = {json.dumps(v, ensure_ascii=False)};\n' for k, v in data.items())
    open(os.path.join(out, f'{name}.js'), 'w').write(head + consts + PRELUDE + body)


# ---------------------------------------------------------------- layout.js
script('layout', '''
The movable version of layout.svg: try a layout.
The three rows of pets.db (made by sqlite3, the values read back from its cells) stored three
naive ways: glued together, in fixed-width fields, and with commas between values. Pick a
layout, then Step through a reader trying to get the values back, until the try fails.
Nothing moves until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': layout.markup(), 'TABS': [t for t, _ in LAYOUT_TABS], 'NAMES': [n for _, n in LAYOUT_TABS], 'SAYS': LAYOUT_SAYS}, r'''
function mount(img) {
  const figure = html('figure', 'live layout-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The three pets rows stored three naive ways, and where a reader gets lost in each.');
  const pick = choices('Layout', NAMES);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);
  let tab = 0;
  function render(at, t) {
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === tab)));
    TABS.forEach((name, i) => view.getElementById(`layout-${name}`).setAttribute('display', i === tab ? 'inline' : 'none'));
    const group = view.getElementById(`layout-${TABS[tab]}`);
    reveal(group, at, t);
    for (const pad of group.querySelectorAll('[data-pad]')) pad.setAttribute('opacity', at >= 2 ? 0.9 : 0.35);
    const text = SAYS[TABS[tab]][at];
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => SAYS[TABS[tab]].length, render, dur: (at) => (at === 0 ? 0 : 500), gap: () => 2600, ui });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { tab = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="layout"]')) mount(img);
''')

# ---------------------------------------------------------------- record.js
script('record', '''
The movable version of record.svg: build a record.
For each row of pets.db: its values back to back, then one serial type per column written in
front (text of n bytes is 13 + 2n, a 1-byte integer is 1, NULL is 0 with no value bytes),
then the header's own size. The bytes are read from the cells of pets.db, made by sqlite3.
Nothing moves until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': record.markup(), 'ROWS': RECORD_DATA, 'NAMES': ['Rex', 'Tom', 'Pip']}, r'''
function mount(img) {
  const figure = html('figure', 'live record-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'A record built in steps: values, then serial types, then the header size.');
  const pick = choices('Row', NAMES);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);
  let row = 0;
  function render(at, t) {
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === row)));
    ROWS.forEach((_, i) => view.getElementById(`record-row-${i}`).setAttribute('display', i === row ? 'inline' : 'none'));
    view.getElementById('record-title').textContent = ROWS[row].title;
    reveal(view.getElementById(`record-row-${row}`), at, t);
    const text = ROWS[row].says[at];
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => ROWS[row].says.length, render, dur: (at) => (at === 0 ? 0 : 550), gap: () => 2200, ui });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { row = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="record"]')) mount(img);
''')

# ---------------------------------------------------------------- varint.js
script('varint', '''
The movable version of varint.svg: a varint, built.
Type a whole number, or pick one; Step cuts it into groups of 7 bits from the right and turns
each group into a byte, the most significant group first. Every byte but the last has its top
bit set: "another byte follows". A number of more than 56 bits takes 9 bytes, and the 9th byte
carries 8 bits; a negative number is stored as its 64-bit two's complement, so it always takes
9. The encoder is SQLite's (sqlite3PutVarint); the presets 3 and 19 are bytes of pets.db, and
300 is a rowid as sqlite3 stores it. Nothing moves until Play or Step; without JavaScript the
plain picture stays.''',
       {'FOUND': FOUND, 'GEOM': {'w': VX_W, 'gap': VX_GAP, 'top': VTOP, 'row': VROW}}, r'''
addStyle('varint-style', `
.varint-live .varint-input { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2xs) var(--space-xs); }
.varint-live .varint-input input { width: 13em; max-width: 100%; min-height: 32px; padding: 0 var(--space-xs); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-sm); font: inherit; font-family: var(--font-mono); }
.varint-live .varint-input label { color: var(--color-muted); }
.varint-live .varint-input button { min-height: 32px; padding: 0 var(--space-sm); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-pill); background: var(--color-surface); color: var(--color-accent); font: inherit; font-weight: 500; cursor: pointer; }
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
  const go = html('button', null, 'Encode');
  go.type = 'submit';
  form.append(label, input, go);
  const PRESETS = ['3', '19', '127', '128', '300'];
  const pick = choices('Try', PRESETS);
  pick.options.prepend(form);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);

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
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(!error && B(PRESETS[i]) === n)));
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
      const fresh = at === 1 && t < 1 ? ease(t) : 1;
      if (at >= 1) {
        grid.append(svgEl('rect', { x, y, width: GEOM.w, height: 18, rx: 3, opacity: fresh, style: `fill: ${k % 2 ? '#f3e6d4' : '#e5efe6'}` }));
        grid.append(svgEl('text', { x: x + GEOM.w / 2, y: y + 13, 'text-anchor': 'middle', opacity: fresh, style: `${mono}; font-size: ${grp.bits === 8 ? 10 : 10.5}px; fill: var(--color-ink)` }, bitsOf(grp.v, grp.bits)));
      }
      if (at < 2 + k) return;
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
    outT.textContent = at >= g + 2 ? `stored: ${bytes} · ${g} byte${g > 1 ? 's' : ''}; an 8-byte integer would always take 8` : '';
    keyT.setAttribute('opacity', at >= 2 ? 1 : 0);
    let text;
    if (at === 0) text = n < 0n
      ? `${fmt(n)} is negative. A varint holds an unsigned 64-bit number, so a negative number is stored as its two’s complement: the top bit is 1, and the number is 64 bits long. Press Play or Step.`
      : `${fmt(n)} needs ${width} bit${width > 1 ? 's' : ''}. A fixed-size integer would spend 8 bytes on it whatever its size; a varint spends one byte per 7 bits. Press Play or Step.`;
    else if (at === 1) text = nine
      ? 'More than 56 bits: the last byte takes 8 bits, and the 56 bits above it become eight groups of 7. Nine bytes is the most a varint ever needs.'
      : `Cut the bits into groups of 7, from the right. The leftmost group is padded with zeros: ${g} group${g > 1 ? 's' : ''}, so ${g} byte${g > 1 ? 's' : ''}.`;
    else if (at < g + 2) {
      const k = at - 2;
      const grp = groups[k];
      if (grp.bits === 8) text = `The 9th byte holds all 8 bits, ${hex2(grp.byte)}. A reader that has seen eight bytes with the top bit set knows this one is the last, so it needs no flag.`;
      else if (grp.byte & 0x80) text = `Group ${k + 1}, ${bitsOf(grp.v, 7)}, with a 1 in front: “another byte follows”. Byte ${k + 1} is ${hex2(grp.byte)}.`;
      else text = `The last group gets a 0 in front: “this is the end”. Byte ${k + 1} is ${hex2(grp.byte)}.${g > 1 ? ' The groups go most significant first, so the bytes read in the same order as the number.' : ''}`;
    } else {
      const back = groups.reduce((acc, x) => (acc << BigInt(x.bits)) | BigInt(x.v), 0n);
      text = `${fmt(n)} is stored in ${g} byte${g > 1 ? 's' : ''}: ${bytes}. A reader takes 7 bits from each byte until one has its top bit clear${nine ? ', and all 8 bits of a 9th byte' : ''}, which gives ${fmt(BigInt.asIntN(64, back))} back.${found ? ` These are the bytes of ${found.where}.` : ''}`;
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
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { input.value = PRESETS[i]; choose(PRESETS[i]); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="varint"]')) mount(img);
''')

# ---------------------------------------------------------------- cell.js
script('cell', f'''
The movable version of cell.svg: read a row back.
The bytes of each cell on page 2 of pets.db, where minisql's trace says the cell starts
(tag {TAG}, `.rows 2`). Step goes through them as minisql does: the record size and the rowid
(two varints), the record's header size, then each serial type with the value it points to,
ending with the line minisql printed. The row buttons pick another cell. Nothing moves until
Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': cell_svg().markup(), 'CELLS': CELL_DATA, 'TITLE': CELL_TITLE}, r'''
function mount(img) {
  const figure = html('figure', 'live cell-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The bytes of one cell, coloured part by part as they are decoded.');
  const q = (id) => view.getElementById(id);
  const pick = choices('Row', CELLS.map((c) => `rowid ${c.rowid}`));
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);
  let row = 0;

  function render(at, t) {
    const c = CELLS[row];
    pick.buttons.forEach((b, r) => b.setAttribute('aria-pressed', String(r === row)));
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
    q('cell-out').textContent = done ? `./minisql pets.db .rows 2  →  ${c.line}` : '';
    let text;
    if (at === 0) text = `Cell ${row} of page 2, as the page found it: ${c.bytes.length} bytes. Press Play or Step to read them the way minisql does, left to right.`;
    else if (!done) text = c.parts[at - 1].say;
    else text = `Every byte of the cell is used, in one pass from left to right. minisql prints the rowid, then each value: ${c.line}`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => CELLS[row].parts.length + 2, render, dur: (at) => (at === 0 ? 0 : 600), gap: () => 1700, ui });
  pick.buttons.forEach((b, r) => b.addEventListener('click', () => { row = r; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cell"]')) mount(img);
''')

# ---------------------------------------------------------------- page.js
script('page', f'''
The movable version of page.svg: finding the cells on page 2.
Replays minisql (tag {TAG}) running `.rows 2` on pets.db with MINISQL_TRACE=1: it reads the
100-byte header, then page 2 in one read of {P:,} bytes. On the page it looks at byte 0 (the
page type, 0x0d for a page of rows), bytes 3-4 (the number of cells) and the cell pointers from
byte 8, two bytes each, which give the offset of each cell; it skips the other header bytes.
The cells sit at the end of the page. Nothing moves until Play or Step; without JavaScript the
plain picture stays.''',
       {'SVG': page.markup(), 'HEAD': PAGE_HEAD, 'POINTERS': POINTERS, 'SIZES': SIZES, 'LINES': LINES, 'P': P,
        'ROWIDS': [c['rowid'][2] for c in CELLS]}, r'''
function mount(img) {
  const figure = html('figure', 'live page-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Page 2 of pets.db: its header, its cell pointers and the cells they point to.');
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
      const shown = at - 4 >= i;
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
    if (at === 0) text = `minisql has opened pets.db: one read of the 100-byte file header gave the page size, ${num(P)}. Page 2 starts at (2 − 1) · ${num(P)} = ${num(P)}. Press Play or Step.`;
    else if (at === 1) text = `One read brings the whole page into memory: ${num(P)} bytes at offset ${num(P)}. Everything below is read from that copy, with no further disk access.`;
    else if (at === 2) text = `Byte 0 is the page type: 0x${hex(HEAD[0])}, a page that holds rows. minisql refuses any other type for now; Lesson 3 reads the others.`;
    else if (at === 3) text = `Bytes 3–4 are the number of cells, ${hex(HEAD[3])} ${hex(HEAD[4])} = ${n}: one cell per row. The grey bytes are not needed to read the rows; Lesson 3 uses them.`;
    else if (cellAt < n) {
      const off = POINTERS[cellAt];
      text = `Cell pointer ${cellAt}, bytes ${8 + 2 * cellAt}–${9 + 2 * cellAt}: ${hex(HEAD[8 + 2 * cellAt])} ${hex(HEAD[9 + 2 * cellAt])} = ${num(off)}, where the cell of rowid ${ROWIDS[cellAt]} starts, ${SIZES[cellAt]} bytes long. It becomes the line ${LINES[cellAt]}.`;
      if (cellAt === 0) text += ' The cells were written from the end of the page backwards.';
    } else text = `${n} cells, ${n} lines, and the file was read twice: 100 bytes, then one page. The free space in the middle was never looked at.`;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count, render, dur: (at) => (at >= 4 && at < 4 + n ? 700 : at === 1 ? 500 : 0), gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="page"]')) mount(img);
''')

# ---------------------------------------------------------------- column.js
script('column', f'''
The movable version of column.svg: getting one column.
Pip's row in pets.db, printed by minisql's .rows 2 as {LINES[2]}. Its header holds one serial
type per column, and a value's place in the record is the header size plus the sizes of all
values before it. So to reach column j, the serial types of columns 0 to j are read, in order,
and j sizes are added: work that grows with j. Choose a column, then Play or Step; without
JavaScript the plain picture stays.''',
       {'SVG': column.markup(), 'COLS': PCOLS, 'HS': PHS, 'POS': WB_POS, 'START': COL_J}, r'''
function mount(img) {
  const figure = html('figure', 'live column-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'A record header walked from the left, adding sizes, to find one column.');
  const q = (id) => view.getElementById(id);
  const pick = choices('Column', COLS.map((c) => c.name));
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);
  let j = START;

  // Steps for column j: 0 the header size, then one per serial type read (columns 0 to j).
  function render(at, t) {
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === j)));
    const read = at;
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
    q('column-ptr').setAttribute('transform', `translate(${x.toFixed(1)} 110)`);
    const added = COLS.slice(0, Math.min(read, j)).map((c) => c.size);
    const offset = HS + added.reduce((a, b) => a + b, 0);
    q('column-sum').textContent = `offset = ${HS}${added.length ? ' + ' + added.join(' + ') : ''} = ${offset}`;
    q('column-count').textContent = `serial types read: ${read} · sizes added: ${added.length}`;
    q('column-value').textContent = found ? `column ${COLS[j].name} = ${COLS[j].text}` : `looking for column ${COLS[j].name}`;
    let text;
    const c = COLS[read - 1];
    if (at === 0) text = `To read column ${COLS[j].name}, start with the header size, ${HS}: the values begin ${HS} bytes into the record. Press Play or Step.`;
    else if (!found) text = `Serial type ${c.type} (column ${c.name}): ${c.kind}. Its value is not wanted, but its size is: skip ${c.size} byte${c.size === 1 ? '' : 's'}.`;
    else text = `Serial type ${COLS[j].type}: ${COLS[j].kind}. Column ${COLS[j].name} starts at byte ${offset} of the record: ${COLS[j].hex}, which is ${COLS[j].text}. That took ${j + 1} serial type${j ? 's' : ''} and ${j} addition${j === 1 ? '' : 's'}: in a row of k columns, the last one takes k. The work grows with j.`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => j + 2, render, dur: (at) => (at === 0 ? 0 : 500), gap: () => 1200, ui });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { j = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="column"]')) mount(img);
''')

for gone in ('signext.svg', 'signext.js'):
    if os.path.exists(os.path.join(out, gone)):
        os.remove(os.path.join(out, gone))

tmp.cleanup()
print(f'pets.db: P = {P}, R = {R}, cells at {POINTERS}; lines {LINES}; records {[hexes(r) for r in RECORDS]}; sqlite3 {VERSION}')
print('wrote layout, record, varint, cell, page, column (.svg and .js) and lengths.svg')
