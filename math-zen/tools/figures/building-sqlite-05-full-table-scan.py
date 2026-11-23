"""Pictures for Building a SQLite, lesson 5: a full table scan.

One example runs through the whole page: vet.db, made by the tagged tests/fixtures/make.sh
(pets.db of Lesson 3 inside a small vet clinic, Lesson 4), and scan.db, made by the same
script, for the reals and the short rows. This script takes the tag minisql-05 with
`git archive` into a temporary folder, builds minisql there, runs the tag's make.sh there to
make the databases with the system's sqlite3 (/usr/bin/sqlite3), and runs minisql with
MINISQL_TRACE=1. Every byte shown is read from those files, every page read and printed line
comes from those runs, and each printed line is checked against sqlite3. The facts the page
quotes are asserted below, so a change in sqlite3 or in the tag stops the script.

  cursor.svg   + cursor.js    The cursor: a bookmark in pets' tree, its stack, reads per row
  pushpull.svg + pushpull.js  The walk calls you; you move the cursor. Stop after 3 rows
  rowid.svg    + rowid.js     owners' row 1: NULL in the id column, the rowid fills it in
  real.svg     + real.js      A real's 8 bytes, its exact value, and %!.15g against %!.20g
  short.svg    + short.js     Rows older than ALTER TABLE ADD COLUMN: the DEFAULTs fill in

The scripts never start by themselves: each has Play, Step and Reset, and with reduced motion
every step appears at once.
Usage: python3 building-sqlite-05-full-table-scan.py OUT_DIR
"""
import decimal, json, os, struct, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
MINISQL_DIR = os.path.join(REPO, 'minisql')
TAG = 'minisql-05'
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


# ---------------------------------------------------------------- minisql and the databases at the tag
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
subprocess.run(['sh', os.path.join(BUILD, 'tests', 'fixtures', 'make.sh')], check=True, env={**os.environ, 'TMPDIR': T})
FIX = os.path.join(T, 'minisql', 'fixtures')
VET = os.path.join(FIX, 'vet.db')
SCAN = os.path.join(FIX, 'scan.db')
BIG = os.path.join(FIX, 'big.db')
VERSION = sh([SQLITE3, '-version']).stdout.split()[0]


def run(path, *args):
    """minisql with the trace on: its output lines and its events."""
    r = subprocess.run([MINISQL, path, *args], capture_output=True, env={**os.environ, 'MINISQL_TRACE': '1'})
    assert r.returncode == 0, r.stderr[-300:]
    events = [json.loads(line) for line in r.stderr.decode().splitlines() if line.startswith('{')]
    return r.stdout.decode('utf-8', 'replace').rstrip('\n').split('\n'), events


def select(path, table):
    """SELECT * through minisql, checked against sqlite3 byte for byte."""
    sql = f'SELECT * FROM {table}'
    lines, events = run(path, sql)
    assert lines == sqlite(path, sql).rstrip('\n').split('\n'), f'{table}: minisql and sqlite3 differ'
    return lines, events


def num(n):
    return f'{n:,}'


def hexes(b):
    return ' '.join(f'{x:02x}' for x in b)


def varint(d, i):
    v = 0
    for k in range(8):
        b = d[i + k]
        v = (v << 7) | (b & 0x7f)
        if b < 0x80:
            return v, k + 1
    return (v << 8) | d[i + 8], 9


class File:
    def __init__(self, path):
        self.d = open(path, 'rb').read()
        self.P = int.from_bytes(self.d[16:18], 'big')
        self.U = self.P - self.d[20]

    def page(self, n):
        return self.d[(n - 1) * self.P:n * self.P]

    def tree(self, n):
        """Page n of a table b-tree: its type, cells (child or rowid), and cell offsets."""
        b = self.page(n)
        h = 100 if n == 1 else 0
        t = b[h]
        cells = int.from_bytes(b[h + 3:h + 5], 'big')
        hs = 12 if t == 5 else 8
        ptrs = [int.from_bytes(b[h + hs + 2 * i:h + hs + 2 * i + 2], 'big') for i in range(cells)]
        out = {'page': n, 'type': t, 'cells': cells, 'ptrs': ptrs}
        if t == 5:
            out['children'] = [int.from_bytes(b[p:p + 4], 'big') for p in ptrs] + [int.from_bytes(b[h + 8:h + 12], 'big')]
        return out

    def cell(self, n, i):
        """Leaf cell i of page n: payload size, rowid, the record (local part), its bytes."""
        b = self.page(n)
        at = self.tree(n)['ptrs'][i]
        L, a = varint(b, at)
        rowid, c = varint(b, at + a)
        rec = b[at + a + c:at + a + c + min(L, self.U - 35)]
        return {'at': at, 'payload': L, 'rowid': rowid, 'head': list(b[at:at + a + c]), 'record': rec}


def record_types(rec):
    """The serial types of a record and the bytes of each value."""
    hsize, k = varint(rec, 0)
    types, i = [], k
    while i < hsize:
        t, k = varint(rec, i)
        types.append(t)
        i += k
    sizes = [[0, 1, 2, 3, 4, 6, 8, 8, 0, 0][t] if t < 10 else (t - 12) // 2 for t in types]
    vals, at = [], hsize
    for s in sizes:
        vals.append(rec[at:at + s])
        at += s
    return hsize, types, vals


# ================================================================= the scan of pets, from the trace
V = File(VET)
P = V.P
PETS_LINES, PETS_EV = select(VET, 'pets')
N = len(PETS_LINES)
ROOT = V.tree(2)
CHILDREN = ROOT['children']
LEAVES = {n: V.tree(n) for n in CHILDREN}
assert N == 1600 and CHILDREN == [3, 4, 5, 6, 9, 10, 11, 12] and all(LEAVES[n]['type'] == 13 for n in CHILDREN)
TREE = [2] + CHILDREN


def scan_rows(events, tree):
    """One entry per row, in order: its page, cell and rowid, the tree pages read to reach it,
    and the overflow pages read to put its payload together (after its cell event)."""
    rows, pending, schema_done = [], [], False
    for e in events:
        if e['op'] == 'find':
            schema_done = True
        elif e['op'] == 'read' and e['offset'] > 0 and schema_done:
            pg = e['offset'] // P + 1
            if pg in tree:
                pending.append(pg)
            else:
                rows[-1]['overflow'].append(pg)
        elif e['op'] == 'cell' and schema_done:
            rows.append({'page': e['page'], 'cell': e['cell'], 'rowid': e['rowid'], 'reads': pending, 'overflow': []})
            pending = []
    return rows


ROWS = scan_rows(PETS_EV, set(TREE))
assert len(ROWS) == N and [r['rowid'] for r in ROWS] == list(range(1, N + 1))
SCHEMA_READS = [e['offset'] // P + 1 for e in PETS_EV if e['op'] == 'read' and e['bytes'] == P][:1]
assert SCHEMA_READS == [1]
assert [p for r in ROWS for p in r['reads']] == TREE, 'each tree page once, in the order of the walk'
PHOTO = next(r for r in ROWS if r['overflow'])
assert PHOTO['rowid'] == 700 and PHOTO['overflow'] == [7, 8]
RANGES = {n: (min(r['rowid'] for r in ROWS if r['page'] == n), max(r['rowid'] for r in ROWS if r['page'] == n)) for n in CHILDREN}
CELLS = {n: LEAVES[n]['cells'] for n in CHILDREN}

# The steps of the cursor picture: the first rows one by one, then a jump along each leaf to
# its last row, the move to the next leaf, row 700 and its photo, and the end.
STEPS = [{'kind': 'start'}]
seen = 0
def step(kind, i, skipped=0):
    r = ROWS[i]
    reads = [p for x in ROWS[:i + 1] for p in x['reads']]
    over = [p for x in ROWS[:i + 1] for p in x['overflow']]
    child = CHILDREN.index(r['page'])
    STEPS.append({'kind': kind, 'row': r['rowid'], 'page': r['page'], 'cell': r['cell'], 'child': child,
                  'new': r['reads'] + r['overflow'], 'reads': len(reads), 'over': len(over), 'skipped': skipped,
                  'line': PETS_LINES[i]})
for li, n in enumerate(CHILDREN):
    idx = [i for i, r in enumerate(ROWS) if r['page'] == n]
    step('first' if li == 0 else 'leaf', idx[0])
    marks = [idx[0]]
    if li == 0:
        step('next', idx[1]); step('next', idx[2]); marks = [idx[2]]
    if n == PHOTO['page']:
        k = ROWS.index(PHOTO)
        step('skip', k - 1, k - 1 - marks[-1]); step('photo', k); marks = [k]
    step('skip', idx[-1], idx[-1] - marks[-1])
STEPS.append({'kind': 'end', 'reads': len(TREE), 'over': 2, 'row': N, 'line': PETS_LINES[-1]})

# ================================================================= push and pull: stop after 3 rows
_, COUNT_EV = run(VET, '.count', 'pets')
WALK_READS = [e['offset'] // P + 1 for e in COUNT_EV if e['op'] == 'read' and e['offset'] > 0]  # after page 1
assert WALK_READS == TREE
PULL_READS = [p for r in ROWS[:3] for p in r['reads']]
assert PULL_READS == [2, 3]
# big.db: the cursor's first 3 rows, against the walk's every page.
r = subprocess.run([MINISQL, BIG, 'SELECT * FROM t'], capture_output=True, env={**os.environ, 'MINISQL_TRACE': '1'})
BIG_EV = [json.loads(line) for line in r.stderr.decode().splitlines()]
BIG_P = File(BIG).P
BIG_TREE = set()
_, BIG_COUNT_EV = run(BIG, '.count', 't')
BIG_WALK = [e['offset'] // BIG_P + 1 for e in BIG_COUNT_EV if e['op'] == 'read' and e['offset'] > 0]
BIG_ROWS = scan_rows(BIG_EV, set(BIG_WALK))
BIG_PULL3 = sum(len(x['reads']) for x in BIG_ROWS[:3])
BIG_N = len(BIG_ROWS)
assert (len(BIG_WALK), BIG_PULL3, BIG_N) == (11140, 3, 400000)
del BIG_EV, BIG_ROWS

# ================================================================= the rowid alias: owners' row 1
OWNERS_LINES, _ = select(VET, 'owners')
OWNERS_ROWS, _ = run(VET, '.rows', 'owners')
OWNERS_SQL = sqlite(VET, "SELECT sql FROM sqlite_schema WHERE name = 'owners'").strip()
OWNERS_ROOT = int(sqlite(VET, "SELECT rootpage FROM sqlite_schema WHERE name = 'owners'"))
O1 = V.cell(OWNERS_ROOT, 0)
O_HSIZE, O_TYPES, O_VALS = record_types(O1['record'])
assert O1['rowid'] == 1 and O_TYPES[0] == 0 and OWNERS_LINES[0] == '1|Ana|555-0101' and OWNERS_ROWS[0] == "1,NULL,'Ana','555-0101'"
ROWID_CELL = O1['head'] + list(O1['record'])
assert len(ROWID_CELL) == 2 + O1['payload']

# ================================================================= printing a real
S5 = File(SCAN)
REALS_LIST, _ = select(SCAN, 'reals')
REALS_ROOT = int(sqlite(SCAN, "SELECT rootpage FROM sqlite_schema WHERE name = 'reals'"))
assert S5.tree(REALS_ROOT)['type'] == 13
def real_case(row, col, label):
    c = S5.cell(REALS_ROOT, row - 1)
    _, types, vals = record_types(c['record'])
    t, b = types[col], bytes(vals[col])
    value = struct.unpack('>d', b)[0] if t == 7 else float(int.from_bytes(b, 'big', signed=True))
    exact = decimal.Decimal(value)
    listed = REALS_LIST[row - 1].split('|')[col]
    return {'label': label, 'type': t, 'bytes': list(b), 'exact': format(exact, 'f') if abs(value) < 1e20 else f'{exact:.40E}',
            'c15': '%.15g' % value, 'quote': QUOTE20[row - 1][col], 'list': listed, 'col': ['x', 'r', 'f'][col]}
QUOTE20 = [line.split(',') for line in sqlite(SCAN, 'SELECT x, r FROM reals', '-cmd', '.mode quote').strip().split('\n')]
REALS = [real_case(1, 0, '0.1'), real_case(7, 0, '1.0 / 3'), real_case(2, 0, '1e100'),
         real_case(8, 0, '1234567890123445.0'), real_case(1, 1, '100 in a REAL column')]
assert [r['list'] for r in REALS] == ['0.1', '0.333333333333333', '1.0e+100', '1.23456789012345e+15', '100.0']
# The caption of the exact-value step, per value: only some decimals are doubles.
EXACT_NOTES = ['Its exact value. 0.1 is not a double: the file holds the nearest one, which has many more digits.',
               'Its exact value: the double nearest 1/3, whose digits stop after 54 decimals instead of repeating.',
               'Its exact value. 1e100 is not a double either: the nearest one is a whole number of 101 digits.',
               'Its exact value: this whole number is below 2^53, so it is a double exactly. Nothing is lost.',
               'As a real: 100, exactly.']
for r_, note in zip(REALS, EXACT_NOTES):
    r_['exactNote'] = note
assert decimal.Decimal(REALS[3]['exact']) == decimal.Decimal('1234567890123445') and decimal.Decimal(REALS[0]['exact']) != decimal.Decimal('0.1')
assert len(REALS[1]['exact'].split('.')[1]) == 54 and len(str(int(decimal.Decimal(1e100)))) == 101
assert max(len(q.split('e')[0].replace('.', '').replace('-', '').lstrip('0')) for q in [r_['quote'] for r_ in REALS]) == 19
assert REALS[3]['c15'] == '1.23456789012344e+15' and REALS[4]['type'] == 1
assert [r['quote'] for r in REALS] == ['0.1000000000000000055', '0.3333333333333333148', '1.000000000000000015e+100', '1234567890123445.0', '100.0']

# ================================================================= short rows: stock
STOCK_LINES, _ = select(SCAN, 'stock')
STOCK_SQL = sqlite(SCAN, "SELECT sql FROM sqlite_schema WHERE name = 'stock'").strip()
STOCK_ROOT = int(sqlite(SCAN, "SELECT rootpage FROM sqlite_schema WHERE name = 'stock'"))
STOCK_COLS = [r.split('|') for r in sqlite(SCAN, "SELECT name, coalesce(dflt_value, '') FROM pragma_table_info('stock')").strip().split('\n')]
STOCK_N = [len(record_types(S5.cell(STOCK_ROOT, i)['record'])[1]) for i in range(3)]
assert STOCK_N == [2, 2, 9] and len(STOCK_COLS) == 9



# ================================================================= SVG helpers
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

    def line(self, x1, y1, x2, y2, stroke=MUTED, sw=1, id=None, extra=''):
        a = f' id="{id}"' if id else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}"{a}{extra}/>')

    def markup(self):
        return '\n'.join(self.o + ['</svg>']) + '\n'

    def save(self, name):
        open(os.path.join(out, name), 'w').write(self.markup())


def save_filled(svg, name, texts, shown=(), solid=False):
    """The file without JavaScript shows the last step: the texts filled in by id, and the
    labels in shown at full strength. The scripts start from svg.markup(), the empty picture."""
    import re
    m = svg.markup()
    for id_, t in texts.items():
        t = str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
        m, n = re.subn(r'(<text [^>]*id="%s"[^>]*>)[^<]*(</text>)' % re.escape(id_), lambda g: g.group(1) + t + g.group(2), m)
        assert n == 1, id_
    for id_ in shown:
        m, n = re.subn(r'(id="%s"[^>]*?) opacity="0\.35"' % re.escape(id_), r'\1', m)
        assert n == 1, id_
    if solid:
        m = m.replace(' stroke-dasharray="3 2"', '')
    open(os.path.join(out, name), 'w').write(m)


LABEL, TITLE = 13, 15  # font sizes in viewBox units: 13 is about 10.5 px on a 375 px phone
HATCH = '<pattern id="{id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="#9aa59b" stroke-width="2"/></pattern>'
ARROW = '<marker id="{id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="{fill}"/></marker>'


# ================================================================= 1. cursor: a bookmark in the tree
WR_X, WR_Y, WR_SLOT, WR_H = 120, 36, 34, 28
WL_X, WL_W, WL_DX, WL_Y, WL_H, WL_DY = 6, 73, 76, 84, 44, 52
OV_X = 318


def leaf_xy(i):
    return WL_X + (i % 4) * WL_DX, WL_Y + (i // 4) * WL_DY


def cursor_svg():
    s = Svg(400, 300, 'The table pets as a tree, and the cursor that walks its rows',
            f'Page 2, the root, holds the numbers of 8 leaves, {", ".join(map(str, CHILDREN))}; below it the 8 leaves with their rowids, '
            f'and beside page {PHOTO["page"]} the overflow pages 7 and 8 of row 700\'s photo. Below, the cursor\'s stack, one (page, cell) '
            'frame per level, and the rows it has handed out.')
    s.add('<defs>' + ARROW.format(id='cur-arrow', fill=MUTED) + '</defs>')
    s.text(8, 20, 'Table pets, and a cursor in it', fill=INK, size=TITLE, weight=600)
    s.text(392, 20, 'page reads: 0', anchor='end', size=LABEL, fill=INK, weight=600, id='cur-reads')
    s.add(f'<path id="cur-edge" d="" stroke="{GOAL}" stroke-width="2.2" fill="none" opacity="0"/>')
    s.rect(WR_X, WR_Y, WR_SLOT * 8, WR_H, fill=SOFT['green'], stroke=MUTED, rx=3, id='cur-p2')
    s.text(WR_X - 6, WR_Y + 19, 'page 2', anchor='end', size=LABEL, fill=INK, weight=600)
    for i, c in enumerate(CHILDREN):
        x = WR_X + i * WR_SLOT
        if i:
            s.line(x, WR_Y + 4, x, WR_Y + WR_H - 4, stroke=RULE)
        s.rect(x + 2, WR_Y + 3, WR_SLOT - 4, WR_H - 6, fill='none', rx=2, id=f'cur-slot{i}')
        s.text(x + WR_SLOT / 2, WR_Y + 19, c, anchor='middle', size=LABEL, mono=True, fill=INK)
    for i, n in enumerate(CHILDREN):
        x, y = leaf_xy(i)
        lo, hi = RANGES[n]
        s.rect(x, y, WL_W, WL_H, fill=SOFT['blue'], stroke=MUTED, rx=3, id=f'cur-p{n}')
        s.text(x + WL_W / 2, y + 17, f'page {n}', anchor='middle', size=LABEL, fill=INK, weight=600)
        s.text(x + WL_W / 2, y + 33, f'{lo}–{hi}', anchor='middle', size=LABEL, fill=INK)
        s.rect(x + 4, y + WL_H - 6, WL_W - 8, 3, fill=GREY, rx=1)
        s.rect(x + 4, y + WL_H - 6, 0, 3, fill=GOAL, rx=1, id=f'cur-bar{n}')
    for k, n in enumerate(PHOTO['overflow']):
        y = WL_Y + k * WL_DY
        s.rect(OV_X, y, 74, WL_H, fill=SOFT['tan'], stroke=MUTED, rx=3, id=f'cur-p{n}', extra=' stroke-dasharray="3 2"')
        s.text(OV_X + 37, y + 17, f'page {n}', anchor='middle', size=LABEL, fill=INK, weight=600)
        s.text(OV_X + 37, y + 33, 'overflow', anchor='middle', size=LABEL, fill=INK)
    s.text(8, 208, "the cursor's stack", size=LABEL, fill=INK, weight=600)
    for d in range(2):
        y = 246 - d * 28
        s.rect(8, y, 196, 24, fill=PAPER, stroke=RULE, rx=3, id=f'cur-f{d}', extra=' opacity="0.35"')
        s.text(14, y + 17, '', size=LABEL, fill=INK, id=f'cur-ft{d}')
    s.text(8, 290, 'one (page, cell) frame per level, from 0', size=LABEL)
    s.text(214, 208, 'handed out', size=LABEL, fill=INK, weight=600)
    s.text(214, 232, 'rows: 0', size=LABEL, fill=INK, id='cur-rows')
    s.text(214, 252, 'tree reads per row: –', size=LABEL, fill=INK, id='cur-per')
    s.text(214, 272, '', size=LABEL, mono=True, fill=GOAL, id='cur-line')
    return s


cursor = cursor_svg()
cursor.save('cursor.svg')

# ================================================================= 2. push against pull
PP_W = 20


def pushpull_svg():
    s = Svg(400, 250, 'Stop after 3 rows: the walk against the cursor',
            f'Left, Lesson 3\'s walk: it reads the pages of pets, {", ".join(map(str, TREE))}, and calls your code with each one. '
            'Right, the cursor: your code asks for one row at a time and stops after 3. Below each, the page reads and the rows used.')
    s.text(8, 20, 'Wanted: the first 3 rows of pets', fill=INK, size=TITLE, weight=600)
    for side, x0, title, sub in (('push', 8, 'The walk calls you', 'push: its loop, your function'),
                                 ('pull', 208, 'You call the cursor', 'pull: your loop, its functions')):
        s.text(x0, 48, title, size=LABEL, fill=INK, weight=600)
        s.text(x0, 66, sub, size=LABEL)
        for i, n in enumerate(TREE):
            x = x0 + i * PP_W
            s.rect(x, 78, PP_W - 2, 26, fill=SOFT['green'] if n == 2 else SOFT['blue'], stroke=RULE, rx=2, id=f'pp-{side}{n}', extra=' opacity="0.4"')
            s.text(x + (PP_W - 2) / 2, 96, n, anchor='middle', size=LABEL, mono=True, fill=INK)
        s.text(x0, 128, 'page reads: 0', size=LABEL, fill=INK, weight=600, id=f'pp-{side}-reads')
        s.text(x0, 148, 'rows you used: 0', size=LABEL, fill=INK, id=f'pp-{side}-rows')
        s.text(x0, 168, '', size=LABEL, fill=GOAL, id=f'pp-{side}-now')
        s.text(x0, 186, '', size=LABEL, fill=GOAL, id=f'pp-{side}-now2')
    s.line(200, 40, 200, 192, stroke=RULE)
    s.text(8, 216, '', size=LABEL, fill=INK, id='pp-big')
    s.text(8, 236, '', size=LABEL, fill=INK, id='pp-big2')
    return s


pushpull = pushpull_svg()
pushpull.save('pushpull.svg')

# ================================================================= 3. the rowid alias
RB_X, RB_W, RB_Y = 8, 22, 96
O_PARTS = [('size', 0, 1), ('rowid', 1, 2), ('header', 2, 2 + O_HSIZE)]
_at = 2 + O_HSIZE
for _name, _v in zip(('id', 'name', 'phone'), O_VALS):
    O_PARTS.append((_name, _at, _at + len(_v)))
    _at += len(_v)
assert _at == len(ROWID_CELL)


def rowid_svg():
    s = Svg(400, 262, "Row 1 of owners: the id column holds NULL; the rowid fills it in",
            f'The CREATE statement says id INTEGER PRIMARY KEY. The cell of row 1 on page {OWNERS_ROOT}: '
            f'{hexes(ROWID_CELL)}. Payload size {O1["payload"]}, rowid 1, a record header of {O_HSIZE} bytes with serial types '
            f'{", ".join(map(str, O_TYPES))} (NULL, text of 3 bytes, text of 8), then Ana and 555-0101. SELECT * prints the rowid where '
            'the record has NULL: 1|Ana|555-0101.')
    s.add('<defs>' + ARROW.format(id='rid-arrow', fill=GOAL) + '</defs>')
    s.text(8, 20, 'owners, row 1', fill=INK, size=TITLE, weight=600)
    s.text(8, 44, 'CREATE TABLE owners(', size=LABEL, mono=True, fill=INK)
    s.text(8, 62, '  id INTEGER PRIMARY KEY, name TEXT, phone TEXT)', size=LABEL, mono=True, fill=INK)
    s.rect(30, 49, 182, 18, fill='none', stroke=GOAL, sw=1.5, rx=3, id='rid-ipk', extra=' opacity="0"')
    s.text(8, 88, f'its cell on page {OWNERS_ROOT}, {len(ROWID_CELL)} bytes', size=LABEL)
    for i, b in enumerate(ROWID_CELL):
        x = RB_X + i * RB_W
        s.rect(x, RB_Y, RB_W - 2, 22, fill=GREY, stroke=RULE, rx=2, id=f'rid-b{i}')
        s.text(x + (RB_W - 2) / 2, RB_Y + 16, f'{b:02x}', anchor='middle', size=LABEL, mono=True, fill=INK)
    for k, (name, a, b) in enumerate(O_PARTS):
        x1, x2 = RB_X + a * RB_W, RB_X + b * RB_W - 2
        y = RB_Y + 28 + (k % 2) * 16
        s.line(x1, RB_Y + 25, x2, RB_Y + 25, stroke=MUTED, id=f'rid-u{k}', extra=' opacity="0.35"')
        s.text((x1 + x2) / 2 if b - a > 1 else x1, y + 12, name, anchor='middle' if b - a > 1 else 'start', size=LABEL, id=f'rid-l{k}', extra=' opacity="0.35"')
    s.text(8, 186, 'printed', size=LABEL, fill=INK, weight=600)
    for k, (label, x) in enumerate((('id', 8), ('name', 140), ('phone', 272))):
        s.rect(x, 194, 120, 26, fill=PAPER, stroke=RULE, rx=3, id=f'rid-o{k}')
        s.text(x + 6, 212, f'{label}:', size=LABEL)
        s.text(x + 114, 212, '', anchor='end', size=LABEL, mono=True, fill=INK, id=f'rid-ov{k}')
    s.text(8, 244, '', size=LABEL, mono=True, fill=GOAL, id='rid-line')
    s.add(f'<path id="rid-arrow-path" d="M{RB_X + 1.5 * RB_W:.1f} {RB_Y + 24} C {RB_X + 1.5 * RB_W:.1f} 160, 60 170, 60 192" stroke="{GOAL}" stroke-width="1.6" fill="none" marker-end="url(#rid-arrow)" opacity="0"/>')
    return s


rowid = rowid_svg()
save_filled(rowid, 'rowid.svg', {'rid-ov0': O1['rowid'], 'rid-ov1': OWNERS_LINES[0].split('|')[1],
                                  'rid-ov2': OWNERS_LINES[0].split('|')[2], 'rid-line': f'SELECT *:  {OWNERS_LINES[0]}'},
            [f'rid-l{k}' for k in range(len(O_PARTS))])

# ================================================================= 4. printing a real
def real_svg():
    r = REALS[0]
    # 384 wide, not 400: inside a folded <details> the figure is narrower, and 13 units must stay 10 px at 375
    s = Svg(384, 252, 'A real in the file and on the screen',
            'For one stored value: its 8 bytes, its exact value, its first 15 significant digits, and what sqlite3 prints: '
            f'{r["list"]} in list mode (%!.15g), {r["quote"]} in quote mode (%!.20g). Four more values to choose from: 1.0/3, 1e100, '
            '1234567890123445.0 and 100 in a REAL column.')
    s.text(8, 20, 'stored as', fill=INK, size=TITLE, weight=600, id='real-title')
    rows = ['the bytes', 'exact value', '15 digits', 'list mode', 'quote mode', "C's %.15g"]
    for k, name in enumerate(rows):
        y = 50 + k * 34
        s.text(8, y, name, size=LABEL, fill=INK, weight=600, id=f'real-n{k}', extra=' opacity="0.35"')
        s.text(8, y + 16, '', size=LABEL, id=f'real-s{k}')
        s.text(108, y, '', size=LABEL, mono=True, fill=INK, id=f'real-v{k}')
    return s


real = real_svg()
def real_static(r):
    digits = ''.join(ch for ch in r['exact'].lstrip('-0.').split('E')[0] if ch.isdigit()) or '0'
    vals = [(' '.join(f'{b:02x}' for b in r['bytes']), 'serial type 7: 8 bytes, a double'),
            (r['exact'] if len(r['exact']) <= 34 else r['exact'][:33] + '…', 'what the 8 bytes mean, every digit'),
            (f'{digits[:15]} | {digits[15]}…', f'16th digit {digits[15]}: ' + ('round up' if digits[15] >= '5' else 'round down')),
            (r['list'], 'SELECT *: %!.15g, always a point'), (r['quote'], "sqlite3's quote mode: %!.20g"),
            (r['c15'], 'the same digits, no point')]
    texts = {'real-title': f"{r['label']}, column {r['col']}"}
    for k, (v, note) in enumerate(vals):
        texts[f'real-v{k}'], texts[f'real-s{k}'] = v, note
    return texts
assert REALS[0]['type'] == 7 and REALS[0]['c15'] == REALS[0]['list']
save_filled(real, 'real.svg', real_static(REALS[0]), [f'real-n{k}' for k in range(6)])

# ================================================================= 5. short rows
SH_X, SH_W = 6, 43


def short_svg():
    s = Svg(400, 252, 'Rows written before ALTER TABLE ADD COLUMN, and the DEFAULTs that fill them in',
            f'Table stock has 9 columns: {", ".join(c[0] for c in STOCK_COLS)}. Rows 1 and 2 were written when it had 2, so their '
            'records hold 2 values; the other 7 come from the DEFAULTs in the CREATE statement, or NULL. Row 3 holds all 9.')
    s.text(8, 20, 'Table stock: 9 columns, rows of 2 and of 9', fill=INK, size=TITLE, weight=600)
    for j, (name, dflt) in enumerate(STOCK_COLS):
        x = SH_X + j * SH_W
        s.text(x + SH_W / 2, 46, name, anchor='middle', size=LABEL, fill=INK, weight=600)
        # x'414243' is too wide for a column at 13 units: it goes on two lines, cut after 6 characters
        s.text(x + SH_W / 2, 62, dflt[:6], anchor='middle', size=LABEL, fill=MUTED, mono=False)
        if len(dflt) > 6:
            s.text(x + SH_W / 2, 76, dflt[6:], anchor='middle', size=LABEL, fill=MUTED, mono=False)
    s.text(8, 94, 'DEFAULT above each column; row by row below', size=LABEL)
    for i in range(3):
        y = 104 + i * 34
        for j in range(9):
            x = SH_X + j * SH_W
            s.rect(x + 1, y, SH_W - 2, 26, fill=PAPER, stroke=RULE, rx=2, id=f'sh-c{i}-{j}', extra=' stroke-dasharray="3 2"')
            s.text(x + SH_W / 2, y + 18, '', anchor='middle', size=LABEL, fill=INK, id=f'sh-t{i}-{j}')
    s.text(8, 220, '', size=LABEL, mono=True, fill=GOAL, id='sh-line')
    s.text(8, 242, '', size=LABEL, id='sh-note')
    return s


short = short_svg()
save_filled(short, 'short.svg', {f'sh-t{i}-{j}': (v if v else '·') for i, line in enumerate(STOCK_LINES[:3])
                                  for j, v in enumerate(line.split('|'))}, solid=True)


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
const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3; // a frame can come before the step began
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
PRELUDE += r'''const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };
const MONO = "ui-monospace, 'SF Mono', Menlo, monospace";
function caption(figure) {
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(say);
  return (text) => { if (say.textContent !== text) say.textContent = text; };
}
'''


def script(name, about, data, body):
    lines = [f'// {line}' if line else '//' for line in about.strip().split('\n')]
    head = '\n'.join(lines) + '\n// Written by math-zen/tools/figures/building-sqlite-05-full-table-scan.py; do not edit by hand.\n'
    consts = ''.join(f'const {k} = {json.dumps(v, ensure_ascii=False)};\n' for k, v in data.items())
    open(os.path.join(out, f'{name}.js'), 'w').write(head + consts + PRELUDE + body)


# ---------------------------------------------------------------- cursor.js
script('cursor', f'''
The movable version of cursor.svg: a full scan of table pets with the pull cursor.
Replays minisql (tag {TAG}) running SELECT * FROM pets on vet.db with MINISQL_TRACE=1: the page
reads and the "cell" event of each row, in order; the printed lines are minisql's, checked
against sqlite3. Each step is one or more calls of cursor_next: the first rows one at a time,
then a jump along each leaf. Nothing moves until Play or Step; without JavaScript the plain
picture stays.''',
       {'SVG': cursor.markup(), 'STEPS': STEPS, 'CHILDREN': CHILDREN, 'CELLS': CELLS, 'N': N, 'OVERFLOW': PHOTO['overflow'],
        'PHOTO': {'page': PHOTO['page'], 'row': PHOTO['rowid']},
        'LEAF_XY': [leaf_xy(i) for i in range(len(CHILDREN))], 'GEO': {'x': WR_X, 'y': WR_Y, 'h': WR_H, 'slot': WR_SLOT, 'w': WL_W}}, r'''
function mount(img) {
  const figure = html('figure', 'live cursor-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The tree of table pets, and the pull cursor moving through its rows.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  figure.append(view, ui.bar);
  const say = caption(figure);
  const pages = [2, ...CHILDREN, ...OVERFLOW];

  function render(at, t) {
    const s = STEPS[at];
    const read = new Set();
    for (const x of STEPS.slice(1, at + 1)) for (const p of x.new ?? []) read.add(p);
    if (s.kind === 'end') pages.forEach((p) => read.add(p));
    const now = new Set(s.new ?? []);
    for (const n of pages) {
      const box = q(`cur-p${n}`);
      const lit = now.has(n);
      box.setAttribute('stroke', lit ? '#2d6a4f' : read.has(n) ? '#26392f' : '#5d6b60');
      box.setAttribute('stroke-width', lit ? 2.6 : s.page === n ? 2 : 1);
      box.setAttribute('opacity', at === 0 || read.has(n) ? 1 : 0.5);
    }
    // How far along each leaf the cursor has come.
    const k = t < 1 ? ease(t) : 1;
    CHILDREN.forEach((n, i) => {
      let frac = 0;
      if (s.kind === 'end' || (s.child !== undefined && i < s.child)) frac = 1;
      else if (s.page === n) frac = (s.cell + 1) / CELLS[n];
      const prev = at > 0 && STEPS[at - 1].page === n ? (STEPS[at - 1].cell + 1) / CELLS[n] : 0;
      q(`cur-bar${n}`).setAttribute('width', (GEO.w - 8) * (prev + (frac - prev) * (s.page === n ? k : 1)));
    });
    const on = s.child !== undefined && s.kind !== 'end';
    CHILDREN.forEach((c, i) => {
      q(`cur-slot${i}`).setAttribute('stroke', on && i === s.child ? '#2d6a4f' : 'none');
      q(`cur-slot${i}`).setAttribute('stroke-width', 2);
    });
    const edge = q('cur-edge');
    if (on) {
      const [lx, ly] = LEAF_XY[s.child];
      edge.setAttribute('d', `M${GEO.x + (s.child + 0.5) * GEO.slot} ${GEO.y + GEO.h} L${lx + GEO.w / 2} ${ly}`);
    }
    edge.setAttribute('opacity', on ? 1 : 0);
    // The stack: depth 0 is the root with the child it went down; depth 1 the leaf and its cell.
    // Counted from 0, as in the code and the captions: (3, 2) is cell 2 of page 3, its third.
    const frames = on ? [`(2, ${s.child})  page 2, child ${s.child}`,
                         `(${s.page}, ${s.cell})  page ${s.page}, cell ${s.cell}`] : [];
    for (let d = 0; d < 2; d++) {
      q(`cur-f${d}`).setAttribute('opacity', d < frames.length ? 1 : 0.35);
      q(`cur-f${d}`).setAttribute('stroke', d < frames.length ? '#2d6a4f' : '#d3d9c6');
      q(`cur-ft${d}`).textContent = frames[d] ?? '';
    }
    const rows = at === 0 ? 0 : s.row;
    q('cur-reads').textContent = `page reads: ${at === 0 ? 0 : s.reads + s.over}`;
    q('cur-rows').textContent = `rows: ${num(rows)}`;
    q('cur-per').textContent = rows ? `tree reads per row: ${(s.reads / rows).toFixed(s.reads / rows < 0.1 ? 4 : 2)}` : 'tree reads per row: –';
    const line = at === 0 ? '' : s.line;
    q('cur-line').textContent = line.length > 22 ? line.slice(0, 21) + '…' : line;

    let text;
    const cells = s.page ? CELLS[s.page] : 0;
    if (s.kind === 'start') text = 'minisql has read page 1, the schema, and found pets: its root is page 2. The cursor has not moved yet. Cells and children are counted from 0, as in the code. Press Play or Step.';
    else if (s.kind === 'first') text = `Start at the first row: read the root, page 2, and push the frame (2, 0), child 0. Read that child, page ${s.page}, a leaf, and push (${s.page}, 0). The cursor stands on cell 0, row 1. 2 page reads.`;
    else if (s.kind === 'next') text = `Move to the next row: cell ${s.cell} of page ${s.page}, row ${s.row}. No page read: the leaf is already in the cursor's buffer. Only the top frame changed.`;
    else if (s.kind === 'skip') text = `${num(s.skipped)} more moves to the next row along page ${s.page}, none reading a page. Now on cell ${s.cell}, row ${num(s.row)}${s.cell === cells - 1 ? `, the last of its ${cells} cells` : ''}.`;
    else if (s.kind === 'leaf') text = `Next row, at the end of page ${CHILDREN[s.child - 1]}: pop it (climb). The root's frame moves to child ${s.child}, page ${s.page}: read it and push (${s.page}, 0) (descend). Row ${num(s.row)}. 1 tree page read; the leaf's other ${num(cells - 1)} rows need no tree read${s.page === PHOTO.page ? `, though row ${PHOTO.row} will read its photo's ${OVERFLOW.length} overflow pages` : ''}.`;
    else if (s.kind === 'photo') text = `Row ${s.row} is the pet with the photo. The cursor only moves to cell ${s.cell}, but reading the row follows its overflow chain: pages ${OVERFLOW.join(' and ')}, 2 reads into a spare buffer, not onto the stack.`;
    else text = `Next, after row ${num(N)}: page ${CHILDREN[CHILDREN.length - 1]} is done, pop it; the root has no child left, pop it too. The stack is empty: the end. ${s.reads} tree pages for ${num(N)} rows, each read once: ${(s.reads / N).toFixed(4)} reads a row, about 1/r for r ≈ ${Math.round(N / CHILDREN.length)} rows a leaf. With the photo's 2 pages, ${s.reads + s.over} reads.`;
    say(text);
  }
  stepper({ count: STEPS.length, render, dur: () => 500, gap: () => 1600, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cursor"]')) mount(img);
''')

# ---------------------------------------------------------------- pushpull.js
PP_STEPS = []
for k in range(len(TREE)):
    PP_STEPS.append({'push': k + 1, 'pull': min(k + 1, 2), 'pullRows': 0 if k == 0 else min(k, 3)})
script('pushpull', f'''
The movable version of pushpull.svg: take the first 3 rows of pets, by the walk and by the cursor.
The walk's page reads are those of minisql (tag {TAG}) running `.count pets` with
MINISQL_TRACE=1: the walk reads every page whatever the function it calls does with them. The
cursor's are the first reads of `SELECT * FROM pets`, up to its third row. big.db's numbers
come from the same two runs on big.db. Nothing moves until Play or Step.''',
       {'SVG': pushpull.markup(), 'TREE': TREE, 'STEPS': PP_STEPS, 'RANGES': {n: RANGES[n] for n in CHILDREN},
        'BIG': {'walk': len(BIG_WALK), 'pull': BIG_PULL3, 'rows': BIG_N}}, r'''
function mount(img) {
  const figure = html('figure', 'live pushpull-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The first 3 rows of pets, taken through the walk and through the cursor, with the pages each reads.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  figure.append(view, ui.bar);
  const say = caption(figure);
  const last = STEPS.length + 1;

  function render(at, t) {
    const s = at === 0 ? { push: 0, pull: 0, pullRows: 0 } : STEPS[Math.min(at, STEPS.length) - 1];
    TREE.forEach((n, i) => {
      for (const [side, count] of [['push', s.push], ['pull', s.pull]]) {
        const box = q(`pp-${side}${n}`);
        const fresh = i === count - 1 && at <= STEPS.length && (side === 'push' || count > (at > 1 ? STEPS[at - 2].pull : 0));
        box.setAttribute('opacity', i < count ? (fresh && t < 1 ? 0.4 + 0.6 * ease(t) : 1) : 0.4);
        box.setAttribute('stroke', fresh ? '#2d6a4f' : '#d3d9c6');
        box.setAttribute('stroke-width', fresh ? 2.2 : 1);
      }
    });
    q('pp-push-reads').textContent = `page reads: ${s.push}`;
    q('pp-pull-reads').textContent = `page reads: ${s.pull}`;
    q('pp-push-rows').textContent = `rows you used: ${s.push >= 2 ? 3 : 0}`;
    q('pp-pull-rows').textContent = `rows you used: ${s.pullRows}`;
    const page = TREE[s.push - 1];
    q('pp-push-now').textContent = at === 0 ? '' : s.push === 1 ? 'called with page 2: no rows' : s.push === 2 ? 'called with page 3: took 3 rows' : `called with page ${page}: ignored`;
    q('pp-push-now2').textContent = at === 0 ? '' : s.push === 2 ? `of its ${RANGES[3][1]}` : s.push > 2 ? "the walk can't be told to stop" : '';
    q('pp-pull-now').textContent = at === 0 ? '' : s.pullRows < 3 ? (s.pull === 1 ? 'start: reads page 2…' : `row ${s.pullRows}: next, please`) : 'row 3: you stop calling';
    q('pp-pull-now2').textContent = at === 0 ? '' : s.pullRows === 1 ? '…and page 3: row 1' : s.pullRows === 3 ? 'nothing more is read' : '';
    const done = at === last;
    q('pp-big').textContent = done ? `big.db, ${num(BIG.rows)} rows, 3 levels: the walk reads ${num(BIG.walk)} pages,` : '';
    q('pp-big2').textContent = done ? `the cursor ${BIG.pull} (a root, an interior page, a leaf).` : '';
    let text;
    if (at === 0) text = 'You want the first 3 rows of pets, say to show a preview. Lesson 3\'s walk and the cursor read the same tree. Press Play or Step.';
    else if (at === 1) text = 'Both start at the root. The walk reads page 2 and calls your function with it: an interior page, no rows. Starting, the cursor reads page 2 too, on its way down.';
    else if (at === 2) text = `Both read page 3, the first leaf. The walk calls your function with the whole page: you take rows 1 to 3 of its ${RANGES[3][1]}. The cursor stands on row 1, and hands it to your loop.`;
    else if (at === 3) text = 'Your loop asks the cursor for the next row: row 2, no page read. Meanwhile the walk, which has your 3 rows already, reads page 4 and calls your function again; it can only ignore the page.';
    else if (at === 4) text = 'Row 3: your loop stops calling, and the cursor stops reading. The walk goes on: its loop is in charge, and your function has no way to say "enough".';
    else if (at <= STEPS.length) text = `The walk reads page ${page}. 2 reads would have done.`;
    else text = `The walk read all ${TREE.length} pages of pets for 3 rows; the cursor read 2. Only the cursor can also pause, come back later, and take turns with a second scan: the caller holds the loop.`;
    say(text);
  }
  stepper({ count: last + 1, render, dur: () => 450, gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="pushpull"]')) mount(img);
''')

# ---------------------------------------------------------------- rowid.js
script('rowid', f'''
The movable version of rowid.svg: row 1 of owners in vet.db, byte by byte.
The bytes are the cell of rowid 1 on page {OWNERS_ROOT}, read from vet.db (made by the tagged
make.sh); `.rows owners` and `SELECT * FROM owners` are minisql's output at tag {TAG}, the
second checked against sqlite3. Nothing moves until Play or Step.''',
       {'SVG': rowid.markup(), 'CELL': ROWID_CELL, 'PARTS': O_PARTS, 'TYPES': O_TYPES, 'HSIZE': O_HSIZE, 'PAYLOAD': O1['payload'],
        'ROWS_LINE': OWNERS_ROWS[0], 'SELECT_LINE': OWNERS_LINES[0], 'VALS': [bytes(v).decode() for v in O_VALS[1:]]}, r'''
function mount(img) {
  const figure = html('figure', 'live rowid-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The bytes of row 1 of owners, and how SELECT * prints its id column.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  figure.append(view, ui.bar);
  const say = caption(figure);
  const parts = [[0, 1], [2], [3], [4], [5]]; // the parts shown at steps 1 to 5
  function render(at, t) {
    const shown = new Set(parts.slice(0, at).flat());
    const fresh = new Set(at ? parts[at - 1] ?? [] : []);
    PARTS.forEach(([, a, b], k) => {
      const on = shown.has(k);
      q(`rid-u${k}`).setAttribute('opacity', on ? 1 : 0.35);
      q(`rid-l${k}`).setAttribute('opacity', on ? 1 : 0.35);
      for (let i = a; i < b; i++) {
        q(`rid-b${i}`).setAttribute('fill', fresh.has(k) ? '#e5efe6' : on ? '#ffffff' : '#f2f4ee');
        q(`rid-b${i}`).setAttribute('stroke', fresh.has(k) ? '#2d6a4f' : '#d3d9c6');
      }
    });
    const k = t < 1 ? ease(t) : 1;
    q('rid-ipk').setAttribute('opacity', at >= 6 ? k : 0);
    q('rid-arrow-path').setAttribute('opacity', at >= 6 ? k : 0);
    const id = at >= 6 ? '1' : at >= 3 ? 'NULL' : '';
    q('rid-ov0').textContent = id;
    q('rid-ov0').style.fill = at >= 6 ? '#2d6a4f' : '#b2573f';
    q('rid-ov1').textContent = at >= 4 ? VALS[0] : '';
    q('rid-ov2').textContent = at >= 5 ? VALS[1] : '';
    q('rid-line').textContent = at >= 6 ? `SELECT *:  ${SELECT_LINE}` : at === 5 ? `.rows:  ${ROWS_LINE}` : '';
    const steps = [
      'Row 1 of owners, as Lesson 3 reads it: one cell on a leaf. Press Play or Step.',
      `The cell starts with two varints: the payload size, ${PAYLOAD} bytes, and the rowid, 1. The rowid is the row's key in the tree; it is not part of the record.`,
      `The record's header: ${HSIZE} bytes, its own size, then one serial type per column: ${TYPES.join(', ')}. Three columns.`,
      'Column 1, id, has serial type 0: NULL, with no bytes at all. So the record says the id is NULL.',
      `Column 2, name: serial type ${TYPES[1]}, text of ${(TYPES[1] - 13) / 2} bytes: ${VALS[0]}.`,
      `Column 3, phone: text of ${(TYPES[2] - 13) / 2} bytes. Lesson 3's .rows prints the rowid, then the record as it is: ${ROWS_LINE}. sqlite3 does not print NULL here.`,
      'The CREATE statement says id INTEGER PRIMARY KEY: that column is the rowid itself, kept once, as the key, and NULL in the record. So SELECT * prints the rowid in its place.',
    ];
    say(steps[at]);
  }
  stepper({ count: 7, render, dur: () => 450, gap: () => 1900, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="rowid"]')) mount(img);
''')

# ---------------------------------------------------------------- real.js
script('real', f'''
The movable version of real.svg: five values of scan.db's table reals, from the file to the
screen. The bytes are read from scan.db (made by the tagged make.sh); the exact value is the
double's own decimal expansion (Python's decimal module); list mode is minisql's SELECT * at
tag {TAG}, checked against sqlite3 {VERSION}; quote mode is sqlite3's; C's %.15g is Python's,
which rounds as C does. Nothing moves until Play or Step.''',
       {'SVG': real.markup(), 'REALS': REALS}, r'''
function mount(img) {
  const figure = html('figure', 'live real-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'A real value: its stored bytes, its exact value, and how sqlite3 prints it.');
  const q = (id) => view.getElementById(id);
  const pick = choices('Value', REALS.map((r) => r.label));
  const ui = controls();
  figure.append(view, pick.options, ui.bar);
  const say = caption(figure);
  let v = 0;
  const hex = (b) => b.map((x) => x.toString(16).padStart(2, '0')).join(' ');
  const sig = (s) => { const m = s.replace('-', '').match(/[1-9][0-9.]*/); return m ? m[0].replace('.', '').replace(/[^0-9]/g, '') : '0'; };
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  function render(at, t) {
    const r = REALS[v];
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === v)));
    q('real-title').textContent = `${r.label}, column ${r.col}`;
    const digits = sig(r.exact);
    const vals = [
      [r.type === 7 ? hex(r.bytes) : hex(r.bytes), r.type === 7 ? 'serial type 7: 8 bytes, a double' : `serial type ${r.type}: a 1-byte whole number`],
      [cut(r.exact, 34), r.type === 7 ? 'what the 8 bytes mean, every digit' : 'a whole number, but the column is REAL'],
      [digits.length > 15 ? `${digits.slice(0, 15)} | ${digits[15]}…` : digits, digits.length > 15 ? `16th digit ${digits[15]}: ${digits[15] >= '5' ? 'round up' : 'round down'}` : 'no more than 15: nothing to round'],
      [r.list, 'SELECT *: %!.15g, always a point'],
      [r.quote, "sqlite3's quote mode: %!.20g"],
      [r.c15, r.c15 === r.list.replace(/\.0(e|$)/, '$1') ? 'the same digits, no point' : 'differs: C rounds a tie to even'],
    ];
    vals.forEach(([value, note], k) => {
      const on = at > k;
      q(`real-n${k}`).setAttribute('opacity', on ? 1 : 0.35);
      q(`real-v${k}`).textContent = on ? value : '';
      q(`real-s${k}`).textContent = on ? note : '';
      q(`real-v${k}`).setAttribute('opacity', on && at === k + 1 && t < 1 ? ease(t) : 1);
      q(`real-v${k}`).style.fill = k === 3 ? '#2d6a4f' : '#26392f';
    });
    const texts = [
      `Pick a value of table reals in scan.db, and Step from its bytes to the screen. Press Play or Step.`,
      r.type === 7 ? 'A real is stored as 8 bytes, a double: sign, exponent and fraction, most significant byte first.' : 'The REAL column holds 100 as a 1-byte whole number: SQLite stores a whole real that way to save room, and turns it back into a real when it reads it. minisql does the same for a column whose type says REAL.',
      r.exactNote,
      'sqlite3 keeps 15 significant digits and looks at the 16th: 5 or more rounds up, a tie too. (SQLite computes these digits its own way, and minisql copies it.)',
      `List mode, sqlite3's default and SELECT *'s: ${r.list}. The ! in %!.15g keeps a point and a digit after it: 100.0, 1.0e+100.`,
      `sqlite3's quote mode asks for 20 digits (%!.20g), but SQLite computes at most 19: ${r.quote}.`,
      r.c15 === r.list.replace(/\.0(e|$)/, '$1') ? `C's printf gives the same digits without the point: ${r.c15}. So C alone is not enough, but close.` : `C's printf gives ${r.c15}: on an exact tie it rounds to the even digit, and sqlite3 rounds up. minisql follows sqlite3.`,
    ];
    say(texts[at]);
  }
  const run = stepper({ count: 7, render, dur: () => 400, gap: () => 1900, ui });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { v = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="real"]')) mount(img);
''')

# ---------------------------------------------------------------- short.js
script('short', f'''
The movable version of short.svg: SELECT * FROM stock in scan.db. The number of values in
each row's record is read from the file (made by the tagged make.sh), the DEFAULTs are
sqlite3's own reading of the CREATE statement (PRAGMA table_info), and the printed lines are
minisql's at tag {TAG}, checked against sqlite3. Nothing moves until Play or Step.''',
       {'SVG': short.markup(), 'COLS': STOCK_COLS, 'LINES': STOCK_LINES, 'NVALS': STOCK_N}, r'''
function mount(img) {
  const figure = html('figure', 'live short-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Rows of table stock: values from the record, and DEFAULTs for the columns added later.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  figure.append(view, ui.bar);
  const say = caption(figure);
  // Steps: 0; for each row, its record's values, then (for a short row) the defaults.
  const plan = [];
  LINES.forEach((line, i) => { plan.push([i, 'record']); if (NVALS[i] < COLS.length) plan.push([i, 'defaults']); });
  function render(at, t) {
    for (let i = 0; i < LINES.length; i++) {
      const vals = LINES[i].split('|');
      const doneRec = plan.findIndex(([r, w]) => r === i && w === 'record') < at;
      const doneDef = plan.findIndex(([r, w]) => r === i && w === 'defaults') < at && NVALS[i] < COLS.length;
      for (let j = 0; j < COLS.length; j++) {
        const fromRecord = j < NVALS[i];
        const on = fromRecord ? doneRec : doneDef;
        const cell = q(`sh-c${i}-${j}`);
        cell.setAttribute('fill', on ? (fromRecord ? '#e2e8f3' : '#e5efe6') : '#ffffff');
        cell.setAttribute('stroke-dasharray', on ? '' : '3 2');
        q(`sh-t${i}-${j}`).textContent = on ? (vals[j] === '' ? '·' : vals[j]) : '';
        q(`sh-t${i}-${j}`).style.fill = !fromRecord ? '#2d6a4f' : '#26392f';
      }
    }
    const step = at ? plan[at - 1] : null;
    q('sh-line').textContent = step ? LINES[step[0]] : '';
    q('sh-note').textContent = at ? 'blue: from the record; green: a DEFAULT; ·: NULL' : '';
    let text;
    if (at === 0) text = 'stock was made with 2 columns, item and qty; then ALTER TABLE ADD COLUMN added 7 more, with DEFAULTs. ALTER TABLE rewrites only the CREATE statement, never the rows. Press Play or Step.';
    else if (step[1] === 'record' && NVALS[step[0]] < COLS.length) text = `Row ${step[0] + 1}'s record holds ${NVALS[step[0]]} values: it was written when the table had ${NVALS[step[0]]} columns.`;
    else if (step[1] === 'defaults' && step[0] > 0 && NVALS[step[0] - 1] === NVALS[step[0]]) text = `Row ${step[0] + 1} gets the same ${COLS.length - NVALS[step[0]]} DEFAULTs: a DEFAULT belongs to the column, so every short row reads the same values there.`;
    else if (step[1] === 'defaults') text = `The ${COLS.length - NVALS[step[0]]} columns its record lacks get their DEFAULTs, read from the CREATE statement: 2 in a REAL column prints as 2.0, TRUE as 1, x'414243' as the bytes ABC, and later, with no DEFAULT, is NULL. sqlite3 fills them in the same way when it reads the row.`;
    else text = `Row ${step[0] + 1} was written after the ALTER TABLEs: its record holds all ${COLS.length} values, and no DEFAULT is used.`;
    say(text);
  }
  stepper({ count: plan.length + 1, render, dur: () => 400, gap: () => 1800, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="short"]')) mount(img);
''')

tmp.cleanup()
print(f'pets: {N} rows, tree {TREE}, photo row {PHOTO["rowid"]} on {PHOTO["page"]}, overflow {PHOTO["overflow"]}; '
      f'big.db: walk {len(BIG_WALK)} pages, pull {BIG_PULL3} for 3 rows; sqlite3 {VERSION}')
print('wrote cursor, pushpull, rowid, real, short (.svg and .js)')
