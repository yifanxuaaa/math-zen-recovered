"""Pictures for Building a SQLite, lesson 1: the file as pages, and the 100-byte header.

Every byte and number shown is real: the databases are made here by the system's sqlite3,
the test files by minisql's own tests/fixtures/make.sh, and the traces come from runs of the
minisql binary built from tag minisql-01. Each movable picture is a plain SVG (its first
frame, the version without JavaScript) and a script with the same name:

  pages.svg   + pages.js    Jump, don't scan: rows end to end against pages of P bytes
  trust.svg   + trust.js    When can the page count be trusted? Offsets 24, 28 and 92 over writes
  header.svg  + header.js   Decode the header: decode() line by line, building the .dbinfo lines
  endian.svg  + endian.js   Big-endian, byte by byte: shifts into a 32-bit number
  checks.svg  + checks.js   Is this a database? Six test files through db_open's checks
  oneread.svg + oneread.js  One read, whatever the size: the traces of an 8 KB and a 45 MB file

The scripts never start by themselves: each has Play, Step and Reset, and with reduced motion
every step appears at once.
Usage: python3 building-sqlite-01-file-and-pages.py OUT_DIR
"""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
MINISQL_DIR = os.path.join(REPO, 'minisql')
TAG = 'minisql-01'
out = sys.argv[1]
os.makedirs(out, exist_ok=True)

INK, MUTED, RULE, GOAL, RUST, PAPER = '#26392f', '#5d6b60', '#d3d9c6', '#2d6a4f', '#b2573f', '#ffffff'
MONO = "ui-monospace, 'SF Mono', Menlo, monospace"
SOFT = {'green': '#e5efe6', 'tan': '#f3e6d4', 'blue': '#e2e8f3', 'plum': '#efe2ec', 'straw': '#f1edd2', 'teal': '#dcecec', 'stone': '#ece7e0'}


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def sqlite(path, sql):
    r = sh(['sqlite3', path, sql])
    assert r.returncode == 0, r.stderr
    return r.stdout


# ---------------------------------------------------------------- the minisql binary at the tag
same = subprocess.run(['git', 'diff', '--quiet', TAG, '--', 'src', 'Makefile'], cwd=MINISQL_DIR).returncode == 0
assert same, f'minisql/src differs from {TAG}: the pictures must replay the tagged code'
if not os.path.exists(os.path.join(MINISQL_DIR, 'minisql')):
    subprocess.run(['make', '-C', MINISQL_DIR, 'minisql'], check=True)
MINISQL = os.path.join(MINISQL_DIR, 'minisql')
C_SOURCE = sh(['git', 'show', f'{TAG}:minisql/src/file.c'], cwd=REPO).stdout.split('\n')


def minisql(path, trace=False):
    env = {**os.environ, 'MINISQL_TRACE': '1'} if trace else os.environ
    r = subprocess.run([MINISQL, path, '.dbinfo'], capture_output=True, text=True, env=env)
    events = [json.loads(line) for line in r.stderr.splitlines() if line.startswith('{')]
    errors = [line for line in r.stderr.splitlines() if not line.startswith('{')]
    return r.returncode, r.stdout, events, (errors[0] if errors else '')


be = lambda d, a, n: int.from_bytes(d[a:a + n], 'big')
VERSION = sh(['sqlite3', '-version']).stdout.split()[0]

tmp = tempfile.TemporaryDirectory()
T = tmp.name

# ---------------------------------------------------------------- test.db, the Goal's database
TEST_SQL = "create table t(a,b); insert into t values(1,'hello')"
test_db = os.path.join(T, 'test.db')
sqlite(test_db, TEST_SQL)
TEST = open(test_db, 'rb').read()
assert len(TEST) == 8192, len(TEST)
H = TEST[:100]
DBINFO = sqlite(test_db, '.dbinfo').rstrip('\n').split('\n')
code, mine, _, _ = minisql(test_db)
assert code == 0 and mine.rstrip('\n').split('\n') == DBINFO[:16], 'minisql and sqlite3 differ on test.db'

# ---------------------------------------------------------------- rows.db: 40 rows of different lengths
ROWS_SQL = ('CREATE TABLE t(a, b); WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 40) '
            'INSERT INTO t SELECT x, zeroblob(100 + (x * 73) % 400) FROM c;')
MORE_SQL = ('WITH RECURSIVE c(x) AS (SELECT 41 UNION ALL SELECT x + 1 FROM c WHERE x < 60) '
            'INSERT INTO t SELECT x, zeroblob(100 + (x * 73) % 400) FROM c;')
rows_db = os.path.join(T, 'rows.db')
sqlite(rows_db, ROWS_SQL)
ROWS_FILE = open(rows_db, 'rb').read()
P = be(ROWS_FILE, 16, 2)
R = ROWS_FILE[20]
U = P - R
M = len(ROWS_FILE) // P


def varint(d, i):
    v = 0
    for k in range(9):
        b = d[i + k]
        if k == 8:
            return (v << 8) | b, i + 9
        v = (v << 7) | (b & 0x7f)
        if b < 0x80:
            return v, i + k + 1


DBSTAT = [line.split('|') for line in sh(['sqlite3', rows_db, 'select name, pageno, pagetype, ncell from dbstat order by pageno']).stdout.split()]
ROWS, PAGES = [], []
for name, pageno, pagetype, ncell in DBSTAT:
    p = int(pageno)
    base = (p - 1) * P
    h0 = base + (100 if p == 1 else 0)
    kind = ROWS_FILE[h0]
    page = {'p': p, 'table': 'sqlite_schema' if name == 'sqlite_schema' else name, 'type': pagetype, 'cells': int(ncell)}
    if kind == 0x0d and name == 't':
        ids = []
        for c in range(be(ROWS_FILE, h0 + 3, 2)):
            at = base + be(ROWS_FILE, h0 + 8 + 2 * c, 2)
            size, at = varint(ROWS_FILE, at)
            rowid, at = varint(ROWS_FILE, at)
            ROWS.append({'id': rowid, 'bytes': size, 'page': p})
            ids.append(rowid)
        page['rows'] = [min(ids), max(ids)]
    PAGES.append(page)
assert [r['id'] for r in ROWS] == list(range(1, 41)) and len(PAGES) == M
TARGET = 37
TARGET_PAGE = next(r['page'] for r in ROWS if r['id'] == TARGET)


def role(page):
    if page['table'] == 'sqlite_schema':
        return ['schema', 'leaf']
    if page['type'] == 'internal':
        return ['t', 'interior']
    a, b = page['rows']
    return ['t leaf', f'rows {a}–{b}' if a != b else f'row {a}']


# ---------------------------------------------------------------- the write timeline for trust.js
trust_db = os.path.join(T, 'trust.db')
WRITES = [('create table', 'create table t(a, b)', 'CREATE TABLE t(a, b);'),
          ('insert 40 rows', 'the 40 rows of rows.db', ROWS_SQL.split(';', 1)[1]),
          ('update 1 row', 'update t set b = zeroblob(10) where a = 1', 'update t set b = zeroblob(10) where a = 1;'),
          ('insert 20 rows', 'rows 41 to 60', MORE_SQL)]
STATES = []


def state(path, label, what, old=False):
    d = open(path, 'rb').read()
    _, out_, events, _ = minisql(path, trace=True)
    opened = next(e for e in events if e['op'] == 'open')
    shown = next(int(line.split()[-1]) for line in sqlite(path, '.dbinfo').split('\n') if line.startswith('database page count:'))
    real = int(sqlite(path, 'pragma page_count').strip())
    return {'label': label, 'what': what, 'old': old, 'b24': list(d[24:28]), 'b28': list(d[28:32]), 'b92': list(d[92:96]),
            'c24': be(d, 24, 4), 'c28': be(d, 28, 4), 'c92': be(d, 92, 4), 'size': len(d), 'filePages': len(d) // P,
            'minisql': opened['page_count'], 'dbinfo': shown, 'sqlite3': real}


before_last = None
for label, what, sql in WRITES:
    if label == 'insert 20 rows':
        before_last = open(trust_db, 'rb').read()
    sqlite(trust_db, sql)
    STATES.append(state(trust_db, label, what))
# The same last write as a writer older than SQLite 3.7.0 would leave it: it bumps the change
# counter at 24 but knows nothing of 28 and 92. Shown by copying 28 and 92 back by hand.
d = bytearray(open(trust_db, 'rb').read())
d[28:32] = before_last[28:32]
d[92:96] = before_last[92:96]
open(trust_db, 'wb').write(d)
STATES.append(state(trust_db, 'insert 20 rows, old writer', 'rows 41 to 60, by an old writer (hand-patched bytes)', old=True))
assert sqlite(trust_db, 'pragma integrity_check').strip() == 'ok'
last = STATES[-1]
assert last['c24'] != last['c92'] and last['minisql'] == last['filePages'] != last['c28'] == last['dbinfo']
for s in STATES[:-1]:
    assert s['c24'] == s['c92'] and s['minisql'] == s['c28'] == s['filePages']
assert STATES[1]['size'] == len(ROWS_FILE)

# ---------------------------------------------------------------- the test files of tests/fixtures/make.sh
fixtures_root = os.path.join(T, 'fx')
os.makedirs(fixtures_root)
subprocess.run(['sh', os.path.join(MINISQL_DIR, 'tests', 'fixtures', 'make.sh')], check=True, env={**os.environ, 'TMPDIR': fixtures_root}, stdout=subprocess.DEVNULL)
FX = os.path.join(fixtures_root, 'minisql', 'fixtures')
RECIPES = {
    'basic': 'sqlite3: a table and two rows',
    'p65536': 'sqlite3, with PRAGMA page_size = 65536',
    'text': 'the six bytes "hello" and a newline',
    'short': 'the first 50 bytes of basic.db',
    'badpage': 'basic.db with bytes 16–17 set to 03 e8',
    'empty': 'a file of zero bytes',
}
GATES = [
    (44, 'The file opens'),
    (46, 'It is not empty'),
    (50, 'Read up to 100 bytes at offset 0'),
    (51, 'Bytes 0–15 are “SQLite format 3” and 00'),
    (52, 'All 100 header bytes are there'),
    (57, 'Read format (byte 19) is at most 2'),
    (58, 'Bytes 21–23 are 64, 32, 32'),
    (59, 'P is a power of two, at least 512'),
    (61, 'U = P − R is at least 480'),
]
MESSAGES = {44: 'unable to open database file', 46: 'unable to read database header', 50: 'unable to read database header',
            51: 'file is not a database', 52: 'database disk image is malformed', 57: 'file is not a database',
            58: 'file is not a database', 59: 'file is not a database', 61: 'file is not a database'}


def hexes(b):
    return ' '.join(f'{x:02x}' for x in b)


def walk(d):
    """db_open's checks, in its order: (what was seen, passed) for each gate reached."""
    seen = []
    seen.append((f'{len(d):,} bytes', True))
    if len(d) == 0:
        return seen + [('0 bytes', False)]
    seen.append((f'{len(d):,} bytes', True))
    h = d[:100]
    seen.append((f'{len(h)} bytes read', True))
    magic = h[:16] == b'SQLite format 3\0'
    seen.append((hexes(h[:6]) + ' …' if not magic else '53 51 4c … 33 00', magic))
    if not magic:
        return seen
    seen.append((f'{len(h)} of 100', len(h) == 100))
    if len(h) < 100:
        return seen
    seen.append((str(h[19]), h[19] <= 2))
    if h[19] > 2:
        return seen
    seen.append((f'{h[21]}, {h[22]}, {h[23]}', list(h[21:24]) == [64, 32, 32]))
    if list(h[21:24]) != [64, 32, 32]:
        return seen
    raw = be(h, 16, 2)
    p = 65536 if raw == 1 else raw
    ok = p >= 512 and p & (p - 1) == 0
    seen.append((f'{hexes(h[16:18])} → {p:,}', ok))
    if not ok:
        return seen
    seen.append((f'{p:,} − {h[20]} = {p - h[20]:,}', p - h[20] >= 480))
    return seen


CHECKS = []
for name in ['basic', 'p65536', 'text', 'short', 'badpage', 'empty']:
    path = os.path.join(FX, f'{name}.db')
    d = open(path, 'rb').read()
    gates = walk(d)
    theirs = sh(['sqlite3', path, '.dbinfo'])
    code, _, events, ours = minisql(path, trace=True)
    entry = {'name': f'{name}.db', 'recipe': RECIPES[name], 'size': len(d), 'first': hexes(d[:12]) or '(nothing)',
             'gates': [{'seen': s, 'ok': ok} for s, ok in gates]}
    failed = not gates[-1][1]
    if failed:
        line = GATES[len(gates) - 1][0]
        message = theirs.stderr.strip()
        assert theirs.returncode != 0 and code != 0
        assert message.removeprefix('error: ') == ours.removeprefix('error: ') == MESSAGES[line], (name, message, ours)
        entry.update(sqlite3=message, minisql=ours, line=line)
    else:
        assert theirs.returncode == 0 and code == 0
        opened = next(e for e in events if e['op'] == 'open')
        entry.update(P=opened['page_size'], U=opened['usable_size'], M=opened['page_count'],
                     trusted=be(d, 28, 4) != 0 and be(d, 24, 4) == be(d, 92, 4))
    CHECKS.append(entry)

# ---------------------------------------------------------------- traces for one read
TRACES = []
for name in ['basic', 'big']:
    path = os.path.join(FX, f'{name}.db')
    r = subprocess.run([MINISQL, path, '.dbinfo'], capture_output=True, text=True, env={**os.environ, 'MINISQL_TRACE': '1'})
    lines = [line for line in r.stderr.splitlines() if line.startswith('{')]
    events = [json.loads(line) for line in lines]
    assert [e['op'] for e in events] == ['read', 'open'] and events[0] == {'op': 'read', 'offset': 0, 'bytes': 100}
    TRACES.append({'name': f'{name}.db', 'size': os.path.getsize(path), 'lines': lines, 'open': events[1]})

# ---------------------------------------------------------------- p65536.db's page size bytes
P65536_BYTES = list(open(os.path.join(FX, 'p65536.db'), 'rb').read()[16:18])
assert P65536_BYTES == [0, 1]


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

# ================================================================= 1. pages: jump, don't scan
LANE_X, LANE_W, LANE_Y, LANE_DY, LANE_H = 20, 360, 46, 30, 18
total = sum(r['bytes'] for r in ROWS)
LINES = 4
per_px = total / (LINES * LANE_W - 6)
PAGE_X, PAGE_Y, PAGE_H, PAGE_GAP = 20, 222, 72, 6
PAGE_W = (360 - (M - 1) * PAGE_GAP) / M


def page_x(p):
    return PAGE_X + (p - 1) * (PAGE_W + PAGE_GAP)


def pages_svg():
    s = Svg(400, 418, f'Rows end to end against a file of {M} pages',
            f'Top: the 40 rows of table t laid end to end, row {TARGET} marked. Bottom: rows.db as {M} pages of {P:,} bytes, '
            f'with what each page holds: page 1 the schema leaf, page 2 the interior page of t, pages 3 to {M} the leaves of t.')
    s.add('<defs>' + HATCH.format(id='pages-hatch') + '</defs>')
    s.text(20, 18, 'Without pages: the 40 rows of t, end to end', fill=INK, size=13, weight=600)
    s.text(20, 34, f'a hypothetical file: {total:,} bytes, one row after another', size=10.5)
    # The lane: each row one or two pieces, wrapping at the end of a line.
    pos = 0.0
    for r in ROWS:
        width = r['bytes'] / per_px
        pieces = []
        left = width
        while left > 0.01:
            line = int(pos // LANE_W)
            x0 = pos - line * LANE_W
            take = min(left, LANE_W - x0)
            pieces.append((LANE_X + x0, LANE_Y + line * LANE_DY, take))
            pos += take
            left -= take
        r['pieces'] = pieces
        fill = '#f6efe4' if r['id'] == TARGET else ('#eef2ea' if r['id'] % 2 else '#ffffff')
        stroke = RUST if r['id'] == TARGET else MUTED
        s.add(f'<g id="pages-row-{r["id"]}">')
        for x, y, w in pieces:
            s.rect(x, y, w, LANE_H, fill=fill, stroke=stroke, sw=1.6 if r['id'] == TARGET else 0.8, extra=' class="pages-row"')
        x, y, w = max(pieces, key=lambda q: q[2])
        if w >= 13:
            s.text(x + w / 2, y + 12.5, str(r['id']), anchor='middle', size=8.5, fill=RUST if r['id'] == TARGET else INK, weight=700 if r['id'] == TARGET else None)
        s.add('</g>')
    first = ROWS[0]['pieces'][0]
    s.add(f'<g id="pages-scan" transform="translate({first[0]:.1f} {first[1]:.1f})"><path d="M0 -9 L5 -2 L-5 -2 Z" fill="{INK}"/></g>')
    s.text(20, LANE_Y + LINES * LANE_DY + 6, 'rows read: 0', id='pages-scan-count', size=11.5, fill=INK, weight=600)
    s.text(380, LANE_Y + LINES * LANE_DY + 6, f'looking for row {TARGET}', anchor='end', size=11.5, fill=RUST)

    s.text(20, 194, f'With pages: rows.db, {M} pages of P = {P:,} bytes', fill=INK, size=13, weight=600)
    s.text(20, 210, 'what each page holds, from SQLite’s dbstat', size=10.5)
    fills = {'schema': SOFT['blue'], 't': SOFT['plum'], 't leaf': SOFT['green']}
    for page in PAGES:
        p = page['p']
        x = page_x(p)
        lines = role(page)
        s.rect(x, PAGE_Y, PAGE_W, PAGE_H, fill=fills[lines[0]], stroke=MUTED, sw=1.1, rx=3, id=f'pages-page-{p}')
        s.text(x + PAGE_W / 2, PAGE_Y + 15, f'page {p}', anchor='middle', size=10.5, fill=INK, weight=600)
        for k, t in enumerate(lines):
            s.text(x + PAGE_W / 2, PAGE_Y + 31 + 12 * k, t, anchor='middle', size=9.5, fill=INK)
        s.text(x + (8 if p == 1 else 3), PAGE_Y + PAGE_H - 6, f'{(p - 1) * P:,}', size=8.5, mono=True)
        s.rect(x + PAGE_W - 5, PAGE_Y + 1, 4, PAGE_H - 2, fill='url(#pages-hatch)', id=f'pages-res-{p}', extra=' opacity="0"')
    s.rect(page_x(1) + 1, PAGE_Y + 1, 4, PAGE_H - 2, fill='#e9c99c', stroke='#c08a4a', sw=0.8)
    s.add(f'<path id="pages-arc" d="M{PAGE_X} {PAGE_Y + PAGE_H}" fill="none" stroke="{GOAL}" stroke-width="1.8" stroke-dasharray="4 3" opacity="0"/>')
    s.add(f'<circle id="pages-hop" cx="{PAGE_X}" cy="{PAGE_Y + PAGE_H}" r="5" fill="{GOAL}" stroke="{INK}" stroke-width="1.2" opacity="0"/>')
    s.text(20, 342, 'start(p) = (p − 1) · P', id='pages-formula', size=12.5, fill=INK, mono=True)
    s.text(20, 360, 'page reads: 0', id='pages-reads', size=11.5, fill=INK, weight=600)
    s.text(20, 380, 'Each page also ends in R reserved bytes (Step on).', id='pages-u', size=11.5, fill=MUTED)
    s.text(20, 400, 'Not to scale: the header strip on page 1 is 100 of 4,096 bytes,', size=9.5)
    s.text(20, 412, 'and each hatched reserved strip 12 bytes.', size=9.5)
    return s


pages = pages_svg()
pages.save('pages.svg')

# ================================================================= 2. trust: the page count over writes
TL_X = [44, 120, 196, 272, 352]


def trust_svg():
    s = Svg(400, 322, 'Offsets 24, 28 and 92 over five writes',
            'A timeline of writes to a database, and the three header numbers at offsets 24 (change counter), 28 (page count) and 92 (version-valid-for) after each.')
    s.text(20, 18, 'Offsets 24, 28 and 92 after each write', fill=INK, size=13, weight=600)
    s.add(f'<line x1="{TL_X[0]}" y1="40" x2="{TL_X[3]}" y2="40" stroke="{MUTED}" stroke-width="1.2"/>')
    s.add(f'<line x1="{TL_X[3]}" y1="40" x2="{TL_X[4]}" y2="40" stroke="{RUST}" stroke-width="1.2" stroke-dasharray="4 3"/>')
    labels = [('create', 'table'), ('insert', '40 rows'), ('update', '1 row'), ('insert', '20 rows'), ('write 4 by an', 'old writer')]
    for i, x in enumerate(TL_X):
        s.add(f'<circle id="trust-dot-{i + 1}" cx="{x}" cy="40" r="9" fill="{PAPER}" stroke="{RUST if i == 4 else MUTED}" stroke-width="1.4"/>')
        s.text(x, 44, '4′' if i == 4 else str(i + 1), anchor='middle', size=10, fill=INK, weight=600, id=f'trust-num-{i + 1}')
        for k, t in enumerate(labels[i]):
            s.text(x, 62 + 11 * k, t, anchor='middle', size=9.5, fill=RUST if i == 4 else MUTED)
    names = [('24', 'change counter'), ('28', 'page count'), ('92', 'version-valid-for')]
    for i, (off, what) in enumerate(names):
        x = 20 + i * 124
        s.rect(x, 96, 112, 74, fill=PAPER, stroke=MUTED, sw=1.2, rx=4, id=f'trust-box-{off}')
        s.text(x + 8, 112, f'offset {off}', size=11, fill=INK, weight=600)
        s.text(x + 8, 125, what, size=9.5)
        s.text(x + 8, 143, '·· ·· ·· ··', size=10.5, mono=True, id=f'trust-hex-{off}')
        s.text(x + 104, 163, '—', anchor='end', size=20, fill=INK, weight=600, id=f'trust-val-{off}')
    s.text(200, 188, 'before the first write: no file yet', anchor='middle', size=11.5, fill=MUTED, id='trust-rule', weight=600)
    s.text(20, 210, 'the file:', size=10.5, id='trust-file')
    for i in range(max(st['filePages'] for st in STATES)):
        s.rect(20 + i * 42, 218, 36, 24, fill=SOFT['green'], stroke=MUTED, sw=0.8, rx=2, id=f'trust-page-{i + 1}', extra=' opacity="0"')
        s.text(20 + i * 42 + 18, 234, str(i + 1), anchor='middle', size=10, fill=INK, id=f'trust-pn-{i + 1}', extra=' opacity="0"')
    s.text(20, 266, 'minisql’s M:', size=12, fill=INK, weight=600, id='trust-m')
    s.text(20, 284, '', size=11, id='trust-why')
    s.text(20, 304, '', size=11, id='trust-dbinfo')
    return s


trust_svg().save('trust.svg')

# ================================================================= 3. header: decode() line by line
DECODE = [(n, C_SOURCE[n - 1]) for n in range(18, 39)]
assert DECODE[0][1].startswith('static void decode') and DECODE[-1][1] == '}'
FIELDS = [
    (0, 16, 'Magic string', SOFT['green'], 'how', '15 characters “SQLite format 3” and a zero byte: the answer to “is this SQLite at all?”.'),
    (16, 18, 'Page size', SOFT['tan'], 'how', 'P, the size of every page. A power of two from 512 to 65,536; 65,536 does not fit in two bytes, so it is stored as 00 01.'),
    (18, 19, 'Write format', SOFT['blue'], 'how', 'How changes are saved: 1 with a rollback journal (Lesson 14), 2 with a write-ahead log (Lesson 16). A program that does not know the write format may still read the file.'),
    (19, 20, 'Read format', SOFT['blue'], 'how', 'The same two choices. A program that does not know the read format must refuse the file.'),
    (20, 21, 'Reserved bytes', SOFT['plum'], 'how', 'R, bytes at the end of every page that SQLite leaves alone, for builds that keep their own data there (a checksum, encryption). Apple’s sqlite3 reserves 12 and does not say why.'),
    (21, 24, 'Payload fractions', SOFT['straw'], 'how', 'How much of one row may stay on its page before the rest spills onto overflow pages (Lesson 3). Fixed at 64, 32 and 32.'),
    (24, 28, 'File change counter', SOFT['teal'], 'size', 'Goes up by one each time a program commits a change to the file.'),
    (28, 32, 'Page count', SOFT['stone'], 'size', 'The number of pages in the file, as the last writer saw it. Trusted only when it is not zero and offset 92 equals offset 24.'),
    (32, 36, 'First freelist page', SOFT['green'], 'later', 'Free pages are pages the file owns but no longer uses, kept for reuse (Lesson 10). This is the first page of their list; 0 means none. .dbinfo does not print it.'),
    (36, 40, 'Freelist page count', SOFT['green'], 'later', 'How many free pages there are.'),
    (40, 44, 'Schema cookie', SOFT['tan'], 'later', 'The schema is the list of tables and indexes (Lesson 4). This number goes up each time it changes, so a program knows to read it again (Lesson 13).'),
    (44, 48, 'Schema format', SOFT['tan'], 'later', 'Which schema features the file may use, 1 to 4. Format 4 exists since SQLite 3.3.0 (2006); new files were made with 1 until 3.7.10 (2012).'),
    (48, 52, 'Default cache size', SOFT['blue'], 'later', 'A suggested number of pages to keep in memory. 0 means “use the default”. The pager (Lesson 9) has its own.'),
    (52, 56, 'Autovacuum top root', SOFT['plum'], 'later', 'Not zero when the file shrinks itself after deletes (autovacuum). minisql never does.'),
    (56, 60, 'Text encoding', SOFT['straw'], 'how', 'How text is stored: 1 UTF-8, 2 UTF-16 little-endian, 3 UTF-16 big-endian.'),
    (60, 64, 'User version', SOFT['teal'], 'free', 'Free for the application that uses the file, for example to number its own versions.'),
    (64, 68, 'Incremental vacuum', SOFT['plum'], 'later', 'Not zero when that shrinking happens only on request.'),
    (68, 72, 'Application id', SOFT['teal'], 'free', 'Free for the application, to mark files as its own.'),
    (72, 92, 'Reserved for expansion', SOFT['stone'], 'free', 'Twenty bytes kept zero for future versions. Nobody reads them.'),
    (92, 96, 'Version-valid-for', SOFT['stone'], 'size', 'The change counter at the moment the page count (and the version below) was written. Equal to offset 24 here, so the page count can be trusted.'),
    (96, 100, 'SQLite version', SOFT['green'], 'size', 'The SQLite that last wrote the file, as one number: 3051000 is 3.51.0.'),
]
owner = {}
for i, f in enumerate(FIELDS):
    for b in range(f[0], f[1]):
        owner[b] = i
assert len(owner) == 100
DBINFO_KEY = ['page_size', 'write_format', 'read_format', 'reserved', 'change_counter', 'page_count', 'freelist_count', 'schema_cookie',
              'schema_format', 'cache_size', 'autovacuum_root', 'incremental_vacuum', 'text_encoding', 'user_version', 'application_id', 'sqlite_version']
STEPS = []
import re
for n, src in DECODE[1:-1]:
    m = re.search(r'x->(\w+) = (?:get([24])\(h \+ (\d+)\)|h\[(\d+)\])', src)
    if n == 19:
        STEPS.append({'line': n, 'from': 16, 'to': 18, 'how': 'get2', 'value': be(H, 16, 2), 'name': 'size', 'dbinfo': None})
        continue
    if n == 20:
        raw = be(H, 16, 2)
        STEPS.append({'line': n, 'from': 16, 'to': 18, 'how': 'cond', 'value': 65536 if raw == 1 else raw, 'name': 'page_size', 'dbinfo': 0})
        continue
    key, width, at, single = m.group(1), m.group(2), m.group(3), m.group(4)
    a = int(at or single)
    w = int(width) if width else 1
    STEPS.append({'line': n, 'from': a, 'to': a + w, 'how': f'get{w}' if width else 'byte', 'value': be(H, a, w), 'name': key,
                  'dbinfo': DBINFO_KEY.index(key) if key in DBINFO_KEY else None})
assert len(STEPS) == 19 and sorted(s['dbinfo'] for s in STEPS if s['dbinfo'] is not None) == list(range(16))
for st in STEPS:
    if st['dbinfo'] is not None:
        assert DBINFO[st['dbinfo']].split()[-1 if st['name'] != 'text_encoding' else -2] == str(st['value']), st
    st['field'] = owner[st['from']]

CW, CH, GX, GY = 34, 30, 52, 44


def header_svg():
    s = Svg(GX + 16 * CW + 20, GY + 7 * CH + 24, 'The 100 bytes of test.db’s header, coloured by field',
            'The first 100 bytes of test.db, 16 to a row as xxd shows them, each coloured by the header field it belongs to.')
    s.text(12, 22, 'The first 100 bytes of test.db, 16 to a row', fill=INK, weight=600, size=13)
    for b in range(100):
        r, c = divmod(b, 16)
        x, y = GX + c * CW, GY + r * CH
        s.rect(x, y, CW - 2, CH - 2, fill=FIELDS[owner[b]][3], stroke=RULE, rx=3)
        s.text(x + (CW - 2) / 2, y + 19, f'{H[b]:02x}', anchor='middle', fill=INK, size=13, mono=True)
    for r in range(7):
        s.text(GX - 8, GY + r * CH + 19, str(r * 16), anchor='end', size=11)
    return s


header_svg().save('header.svg')

# ================================================================= 4. endian: a static first frame
def endian_svg():
    s = Svg(400, 262, 'Four bytes read as one big-endian number',
            'Bytes 96 to 99 of test.db, 00 2e 8d f8, above an empty 32-bit number they are shifted into.')
    s.text(20, 18, 'Bytes 96–99 of test.db: the software version', fill=INK, size=13, weight=600)
    for i, b in enumerate(H[96:100]):
        x = 112 + i * 46
        s.text(x + 20, 42, str(96 + i), anchor='middle', size=10)
        s.rect(x, 48, 40, 30, fill=SOFT['green'], stroke=MUTED, rx=3)
        s.text(x + 20, 68, f'{b:02x}', anchor='middle', size=14, fill=INK, mono=True)
        s.text(x + 20, 92, f'p[{i}]', anchor='middle', size=10, mono=True)
    s.text(20, 124, 'uint32_t', size=11, mono=True, fill=INK)
    labels = ['bits 31–24', '23–16', '15–8', '7–0']
    for i in range(4):
        x = 84 + i * 76
        s.text(x + 35, 124, labels[i], anchor='middle', size=9.5)
        s.rect(x, 130, 70, 34, fill=PAPER, stroke=MUTED, rx=3)
    s.text(200, 202, '(uint32_t)p[0] &lt;&lt; 24 | (uint32_t)p[1] &lt;&lt; 16', anchor='middle', size=11, mono=True, fill=INK)
    s.text(200, 218, '| (uint32_t)p[2] &lt;&lt; 8 | p[3]', anchor='middle', size=11, mono=True, fill=INK)
    s.text(200, 248, '= ?', anchor='middle', size=16, fill=INK, weight=600)
    return s


endian_svg().save('endian.svg')

# ================================================================= 5. checks: is this a database?
GATE_Y0, GATE_DY = 84, 24


def checks_svg():
    s = Svg(400, 356, 'Six files through the checks of db_open',
            'The nine checks db_open makes, in order, with a test file passing through them; the file stops at the first check it fails, with the message sqlite3 gives.')
    first = CHECKS[0]
    s.text(20, 18, first['name'], id='checks-name', fill=INK, size=13, weight=600, mono=True)
    s.text(20, 34, f'{first["recipe"]} · {first["size"]:,} bytes', id='checks-recipe', size=10.5)
    s.text(20, 52, f'first bytes: {first["first"]}', id='checks-bytes', size=10, mono=True)
    s.text(20, 72, 'db_open’s checks, in order', size=10.5, fill=INK, weight=600)
    s.text(380, 72, 'seen', anchor='end', size=10.5, fill=INK, weight=600)
    for i, (line, label) in enumerate(GATES):
        y = GATE_Y0 + i * GATE_DY
        s.add(f'<circle id="checks-dot-{i}" cx="30" cy="{y}" r="9" fill="{PAPER}" stroke="{MUTED}" stroke-width="1.2"/>')
        s.text(30, y + 3.5, str(i + 1), id=f'checks-mark-{i}', anchor='middle', size=10, fill=MUTED, weight=600)
        s.text(46, y + 4, label, id=f'checks-label-{i}', size=11, fill=INK)
        s.text(380, y + 4, '', id=f'checks-seen-{i}', anchor='end', size=9.5, mono=True)
    y = GATE_Y0 + len(GATES) * GATE_DY + 2
    s.rect(14, y - 10, 372, 54, fill='#f7f8f3', stroke=RULE, rx=4, id='checks-box')
    s.text(24, y + 8, 'Press Play or Step to send the file through.', id='checks-out-1', size=11, fill=INK)
    s.text(24, y + 26, '', id='checks-out-2', size=11, fill=INK)
    return s


checks_svg().save('checks.svg')

# ================================================================= 6. oneread: two traces
BAR_X, BAR_W = 20, 360


def oneread_svg():
    s = Svg(400, 262, 'One read of 100 bytes, for a small file and a large one',
            'Two files drawn as bars of the same width: an 8 KB file and a 45 MB file. Opening either reads only its first 100 bytes.')
    s.text(20, 18, 'MINISQL_TRACE=1 ./minisql FILE .dbinfo', size=11.5, fill=INK, mono=True)
    for k, tr in enumerate(TRACES):
        y = 44 + k * 98
        pages_ = tr['size'] // tr['open']['page_size']
        s.text(20, y, f'{tr["name"]} · {tr["size"]:,} bytes · {pages_:,} pages', size=11.5, fill=INK, weight=600)
        s.rect(BAR_X, y + 8, BAR_W, 24, fill='#f2f4ee', stroke=MUTED, sw=1, rx=2)
        if pages_ <= 64:
            for p in range(1, pages_):
                x = BAR_X + BAR_W * p / pages_
                s.add(f'<line x1="{x:.1f}" y1="{y + 8}" x2="{x:.1f}" y2="{y + 32}" stroke="{MUTED}" stroke-width="0.8"/>')
        w = max(3, BAR_W * 100 / tr['size'])
        s.rect(BAR_X, y + 8, w, 24, fill=GOAL, id=f'oneread-hit-{k}', extra=' opacity="0"')
        s.text(20, y + 48, '', id=f'oneread-t{k}-0', size=8.6, mono=True, fill=INK)
        s.text(20, y + 60, '', id=f'oneread-t{k}-1', size=8.6, mono=True, fill=INK)
        s.text(20, y + 72, '', id=f'oneread-t{k}-2', size=8.6, mono=True, fill=INK)
    s.text(20, 236, 'reads: 0', id='oneread-count', size=12, fill=INK, weight=600)
    s.text(20, 254, 'Each bar is its whole file; the green strip, the 100 bytes read, is drawn at least 3 px wide.', size=9.5)
    return s


oneread = oneread_svg()
oneread.save('oneread.svg')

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
    head = '\n'.join(lines) + '\n// Written by math-zen/tools/figures/building-sqlite-01-file-and-pages.py; do not edit by hand.\n'
    consts = ''.join(f'const {k} = {json.dumps(v, ensure_ascii=False)};\n' for k, v in data.items())
    open(os.path.join(out, f'{name}.js'), 'w').write(head + consts + PRELUDE + body)


# ---------------------------------------------------------------- pages.js
arc_rows = [{'id': r['id'], 'pieces': [[round(x, 1), round(y, 1), round(w, 1)] for x, y, w in r['pieces']]} for r in ROWS]
script('pages', f'''
The movable version of pages.svg: jump, don't scan.
Top: the 40 rows of table t in rows.db laid end to end, as a file without pages would hold them
(their real record sizes). To reach row {TARGET} a reader must read every row before it, to learn
where the next one starts. Bottom: the real rows.db, {M} pages of {P:,} bytes, with each page's
role from SQLite's dbstat. Step 1 scans the lane, step 2 jumps to page {TARGET_PAGE} (row {TARGET}'s
leaf) in one move, step 3 slides in the {R} reserved bytes of each page, so P becomes U.
The slider picks any page p to jump to. Without JavaScript the plain picture stays.''',
       {'SVG': pages.markup(), 'ROWS': arc_rows, 'PAGES': [{'p': p['p'], 'role': role(p)} for p in PAGES], 'P': P, 'R': R, 'U': U,
        'TARGET': TARGET, 'TARGET_PAGE': TARGET_PAGE, 'GEOM': {'x0': PAGE_X, 'w': PAGE_W, 'gap': PAGE_GAP, 'y': PAGE_Y, 'h': PAGE_H}},
       r'''
const pageX = (p) => GEOM.x0 + (p - 1) * (GEOM.w + GEOM.gap);
const roleText = (p) => {
  const r = PAGES[p - 1].role;
  if (r[0] === 'schema') return 'page 1 starts with the 100-byte header, then holds the schema: the list of tables (Lesson 4)';
  if (r[1] === 'interior') return `page ${p} is table t’s interior page: it says which leaf holds which rows (Lesson 3)`;
  return `page ${p} is a leaf of table t and holds ${r[1]}`;
};

function mount(img) {
  const figure = html('figure', 'live pages-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', `Rows end to end, against rows.db as ${PAGES.length} pages of ${num(P)} bytes.`);
  const q = (id) => view.getElementById(id);
  const scan = q('pages-scan');
  const scanCount = q('pages-scan-count');
  const arc = q('pages-arc');
  const hop = q('pages-hop');
  const formula = q('pages-formula');
  const reads = q('pages-reads');
  const usable = q('pages-u');

  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '1', max: String(PAGES.length), step: '1', value: String(TARGET_PAGE) });
  slider.setAttribute('aria-label', 'Page p to jump to');
  const label = html('label', null, `p = ${TARGET_PAGE}`);
  const ui = controls([label, slider]);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);

  let p = TARGET_PAGE;
  const HOPS = TARGET;

  function rowsRead(n) {
    ROWS.forEach((row, i) => {
      const g = q(`pages-row-${row.id}`);
      for (const r of g.querySelectorAll('rect')) {
        if (row.id === TARGET) continue;
        r.setAttribute('fill', i < n ? '#d9e6d6' : (row.id % 2 ? '#eef2ea' : '#ffffff'));
      }
    });
    const at = Math.min(Math.max(n, 1), ROWS.length) - 1;
    const [x, y] = ROWS[at].pieces[0];
    set(scan, { transform: `translate(${x} ${y})` });
    scanCount.textContent = `rows read: ${n}`;
  }

  function jump(t) {
    const x1 = GEOM.x0;
    const x2 = pageX(p);
    const y = GEOM.y + GEOM.h;
    const depth = 8 + Math.min(26, (x2 - x1) / 9);
    set(arc, { d: `M${x1} ${y} Q ${(x1 + x2) / 2} ${y + 2 * depth} ${x2} ${y}`, opacity: t > 0 ? 1 : 0 });
    const k = ease(t);
    const mx = (x1 + x2) / 2;
    const bx = (1 - k) ** 2 * x1 + 2 * (1 - k) * k * mx + k * k * x2;
    const by = (1 - k) ** 2 * y + 2 * (1 - k) * k * (y + 2 * depth) + k * k * y;
    set(hop, { cx: bx.toFixed(1), cy: by.toFixed(1), opacity: 1 });
    for (const page of PAGES) {
      const r = q(`pages-page-${page.p}`);
      const on = page.p === p && t >= 1;
      r.setAttribute('stroke', on ? '#2d6a4f' : '#5d6b60');
      r.setAttribute('stroke-width', on ? 2.4 : 1.1);
    }
    formula.textContent = `start(${p}) = (${p} − 1) · ${num(P)} = ${num((p - 1) * P)}`;
    reads.textContent = `page reads: ${t >= 1 ? 1 : 0}`;
  }

  function reserved(t) {
    for (const page of PAGES) {
      const r = q(`pages-res-${page.p}`);
      set(r, { opacity: t, transform: `translate(${(1 - ease(t)) * 14} 0)` });
    }
    usable.textContent = t > 0 ? `U = P − R = ${num(P)} − ${R} = ${num(U)} usable bytes in every page` : 'Each page also ends in R reserved bytes (Step on).';
    usable.style.fill = t > 0 ? '#26392f' : '#5d6b60';
  }

  function render(at, t) {
    rowsRead(at === 0 ? 0 : at === 1 ? Math.round(t * HOPS) : HOPS);
    if (at < 2) {
      set(arc, { opacity: 0 });
      set(hop, { opacity: 0 });
      for (const page of PAGES) set(q(`pages-page-${page.p}`), { stroke: '#5d6b60', 'stroke-width': 1.1 });
      formula.textContent = 'start(p) = (p − 1) · P';
      reads.textContent = 'page reads: 0';
    } else jump(at === 2 ? t : 1);
    reserved(at === 3 ? t : at > 3 ? 1 : 0);
    let text;
    if (at === 0) text = `Where is row ${TARGET}? Without pages (top), nothing says where a row starts: you read row 1 to learn where row 2 begins, and so on. With pages (bottom), where a page starts is arithmetic. Press Play or Step.`;
    else if (at === 1 && t < 1) text = `Reading row ${Math.max(1, Math.round(t * HOPS))} to learn where the next row starts…`;
    else if (at === 1) text = `${HOPS} reads to reach row ${TARGET}. The cost grows with how far into the file the row is: in the 45 MB test file, 400,000 rows, a row near the end would take hundreds of thousands of reads.`;
    else if (at === 2) text = p === TARGET_PAGE
      ? `Row ${TARGET} is on page ${p}; page 2, the table’s interior page, says which leaf holds which rows (Lesson 3). Getting there is arithmetic: (${p} − 1) · ${num(P)} = ${num((p - 1) * P)}, then one read of ${num(P)} bytes. Move the slider to jump to any page.`
      : `Page ${p}: start(${p}) = ${num((p - 1) * P)}, one read, whichever page it is. ${roleText(p)[0].toUpperCase()}${roleText(p).slice(1)}.`;
    else text = `${p === TARGET_PAGE ? '' : `Page ${p} starts at ${num((p - 1) * P)}. `}Every page ends in R = ${R} reserved bytes that SQLite leaves alone (this sqlite3, Apple’s, reserves them). So a page has U = ${num(P)} − ${R} = ${num(U)} usable bytes, and from now on the space in a page is U, never P. Pages still start at (p − 1) · P.`;
    if (say.textContent !== text) say.textContent = text;
  }

  const run = stepper({ count: 4, render, dur: (at) => (at === 1 ? HOPS * 110 : at === 2 ? 900 : 700), ui });
  slider.addEventListener('input', () => {
    p = Number(slider.value);
    label.textContent = `p = ${p}`;
    if (run.at >= 3) run.redraw(); // the reserved strips stay; the jump is drawn at once
    else run.jump(2);
  });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="pages"]')) mount(img);
''')

# ---------------------------------------------------------------- trust.js
script('trust', '''
The movable version of trust.svg: when can the page count be trusted?
A database is written five times by the system's sqlite3, and after each write the bytes at
offsets 24 (change counter), 28 (page count) and 92 (version-valid-for) are read from the file.
Writes 1 to 4 are real; 4' is write 4 as a writer older than SQLite 3.7.0 would leave it: the
change counter goes up, but 28 and 92 keep their old values (copied back by hand). For each
state the picture shows minisql's M (from its trace) and the page count sqlite3's .dbinfo prints.
Nothing moves until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': trust_svg().markup(), 'STATES': STATES, 'P': P}, r'''
function mount(img) {
  const figure = html('figure', 'live trust-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The change counter, page count and version-valid-for after each of five writes.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const hex = (bytes) => bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const pagesMax = Math.max(...STATES.map((s) => s.filePages));

  function render(at, t) {
    const s = at > 0 ? STATES[at - 1] : null;
    const before = at > 1 ? STATES[at === 5 ? 2 : at - 2] : null;
    STATES.forEach((_, i) => {
      const dot = q(`trust-dot-${i + 1}`);
      const on = i + 1 === at;
      const done = i + 1 < at && !(at === 5 && i === 3);
      dot.setAttribute('fill', on ? (i === 4 ? '#b2573f' : '#2d6a4f') : done ? '#d9e6d6' : '#ffffff');
      q(`trust-num-${i + 1}`).style.fill = on ? '#ffffff' : '#26392f';
    });
    for (const off of ['24', '28', '92']) {
      const box = q(`trust-box-${off}`);
      const changed = s && (!before || s[`c${off}`] !== before[`c${off}`]);
      const pulse = changed && t < 1 ? 1 + 2 * Math.sin(Math.PI * t) : 1;
      const bad = s && s.c24 !== s.c92 && off !== '28';
      box.setAttribute('stroke', bad ? '#b2573f' : changed ? '#2d6a4f' : '#5d6b60');
      box.setAttribute('stroke-width', (bad ? 2 : changed ? 1.8 : 1.2) * pulse);
      q(`trust-hex-${off}`).textContent = s ? hex(s[`b${off}`]) : '·· ·· ·· ··';
      q(`trust-val-${off}`).textContent = s ? num(s[`c${off}`]) : '—';
      q(`trust-val-${off}`).style.fill = bad ? '#b2573f' : '#26392f';
    }
    const rule = q('trust-rule');
    if (!s) {
      rule.textContent = 'before the first write: no file yet';
      rule.style.fill = '#5d6b60';
    } else if (s.c24 === s.c92 && s.c28 !== 0) {
      rule.textContent = `24 = 92 (${s.c24} = ${s.c92}) and 28 ≠ 0: the page count is current`;
      rule.style.fill = '#2d6a4f';
    } else {
      rule.textContent = `24 ≠ 92 (${s.c24} ≠ ${s.c92}): the page count at 28 is stale`;
      rule.style.fill = '#b2573f';
    }
    const shown = s ? s.filePages : 0;
    for (let i = 1; i <= pagesMax; i += 1) {
      const grow = s && i <= shown && before && i > before.filePages ? ease(t) : 1;
      const on = s && i <= shown;
      set(q(`trust-page-${i}`), { opacity: on ? grow : 0 });
      set(q(`trust-pn-${i}`), { opacity: on ? grow : 0 });
      const lost = s && s.old && i > s.c28 && i <= shown;
      q(`trust-page-${i}`).setAttribute('fill', lost ? '#f6dcd2' : '#e5efe6');
      q(`trust-page-${i}`).setAttribute('stroke', lost ? '#b2573f' : '#5d6b60');
    }
    q('trust-file').textContent = s ? `the file: ${num(s.size)} bytes = ${s.filePages} pages of ${num(P)}` : 'the file:';
    const m = q('trust-m');
    const why = q('trust-why');
    const dbinfo = q('trust-dbinfo');
    if (!s) {
      m.textContent = 'minisql’s M:';
      why.textContent = '';
      dbinfo.textContent = '';
    } else if (s.c24 === s.c92 && s.c28 !== 0) {
      m.textContent = `minisql’s M = ${s.minisql}, read from offset 28`;
      why.textContent = 'trusted: the writer that bumped 24 also updated 28 and 92';
      dbinfo.textContent = `sqlite3 .dbinfo prints “database page count: ${s.dbinfo}”`;
    } else {
      m.textContent = `minisql’s M = ${num(s.size)} / ${num(P)} = ${s.minisql}, from the file size`;
      why.textContent = `offset 28 says ${s.c28}: trusting it would lose page ${s.c28 + 1}`;
      dbinfo.textContent = `sqlite3 .dbinfo prints the raw ${s.dbinfo}; sqlite3 itself uses ${s.sqlite3}`;
    }
    m.style.fill = s && s.old ? '#b2573f' : '#26392f';
    dbinfo.style.fill = s && s.old ? '#b2573f' : '#5d6b60';
    const texts = [
      'Three numbers in the header move together when a modern program writes the file: the change counter (24), the page count (28) and a copy of the counter (92). Press Play or Step to write.',
      'Write 1 makes the file: page 1 (the header and the schema) and page 2 (table t). The counter is 1, and 92 copies it.',
      'Write 2 adds 40 rows: the file grows to 6 pages, and the writer updates 28 and copies the counter to 92 again.',
      'Write 3 changes one row in place. The counter goes up, the size does not: 28 stays at 6, 92 follows 24.',
      'Write 4 adds 20 rows and a page. All three numbers move: 24 = 92, so offset 28 can be trusted.',
      'Now the same write 4 as SQLite before 3.7.0 (2010) would do it (here by copying back the old bytes at 28 and 92 by hand): it bumps the counter at 24 but knows nothing of 28 or 92. 24 ≠ 92 tells a reader that 28 may be stale, so minisql takes the file size divided by P instead.',
    ];
    const text = texts[at];
    if (say.textContent !== text) say.textContent = text;
  }

  stepper({ count: STATES.length + 1, render, dur: () => 700, gap: () => 1800, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="trust"]')) mount(img);
''')

# ---------------------------------------------------------------- header.js
info = [{'from': a, 'to': b, 'name': n, 'colour': col, 'group': g, 'means': mean} for a, b, n, col, g, mean in FIELDS]
script('header', '''
The movable version of header.svg: decode the header.
The 100 bytes are the first 100 of test.db, made by sqlite3. Each Step runs one line of
decode() in src/file.c at tag minisql-01: the line is marked, its bytes light up in the grid, the
value is built one byte at a time, and the .dbinfo line it fills appears. At the end the 16 lines
are those sqlite3 prints. Choosing a byte jumps to the line that reads it (or, for bytes decode()
does not read, shows what they are). Nothing moves until Play or Step; without JavaScript the
plain picture stays.''',
       {'BYTES': list(H), 'FIELDS': info, 'CODE': DECODE, 'STEPS': STEPS, 'DBINFO': DBINFO, 'TAG': TAG}, r'''
addStyle('header-style', `
.header-live .header-panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--space-sm); margin-top: var(--space-sm); }
.header-live .code { margin: 0; }
.header-live .code pre { font-size: var(--text-xs); line-height: 1.55; }
.header-live .code-line.header-on { border-left-color: var(--color-plot-goal); background: color-mix(in oklch, var(--color-plot-goal) 13%, transparent); }
.header-live .code-line.header-dim .code-text { color: var(--color-muted); opacity: 0.55; }
.header-live .code-line.header-new .code-text { font-weight: 700; }
.header-live .header-build { margin: var(--space-sm) 0 0; min-height: 1.6em; font-family: var(--font-mono); font-size: var(--text-sm); color: var(--color-ink); overflow-wrap: anywhere; }
.header-live .bytes-say { min-height: 6em; }
`);

const hex2 = (b) => b.toString(16).padStart(2, '0');
const fieldAt = (b) => FIELDS.findIndex((f) => b >= f.from && b < f.to);

function codeBlock(caption, rows) {
  const fig = html('figure', 'code');
  const cap = html('figcaption');
  for (const [cls, text] of caption) cap.append(html('span', cls, text));
  const pre = html('pre');
  const code = html('code');
  const lines = rows.map(([n, text]) => {
    const line = html('span', 'code-line');
    if (n != null) line.append(html('span', 'code-n', String(n)));
    line.append(html('span', 'code-text', text));
    code.append(line);
    return line;
  });
  pre.append(code);
  fig.append(cap, pre);
  return { fig, lines };
}

function mount(img) {
  const figure = html('figure', 'live live-wide bytes-live header-live');
  const grid = html('div', 'bytes');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'The first 100 bytes of test.db; choose one to see its field');
  const cells = BYTES.map((value, at) => {
    const b = html('button', null, hex2(value));
    b.type = 'button';
    b.style.setProperty('--field', FIELDS[fieldAt(at)].colour);
    b.setAttribute('aria-label', `byte ${at}: ${FIELDS[fieldAt(at)].name}`);
    grid.append(b);
    return b;
  });
  const source = codeBlock([['code-file', 'src/file.c'], ['code-tag', TAG], ['code-range', 'decode()']], CODE);
  const shown = codeBlock([['code-file', 'sqlite3 test.db .dbinfo'], ['code-range', 'the first 16 of 22 lines']], DBINFO.slice(0, 16).map((l) => [null, l]));
  const panels = html('div', 'header-panels');
  panels.append(source.fig, shown.fig);
  const build = html('p', 'header-build');
  const say = html('div', 'bytes-say');
  say.setAttribute('aria-live', 'polite');
  const ui = controls();
  figure.append(grid, ui.bar, build, panels, say);

  let picked = null; // a field chosen in the grid that decode() does not read

  function tell(f, extra) {
    const span = f.to - f.from === 1 ? `byte ${f.from}` : `bytes ${f.from}–${f.to - 1}`;
    const head = html('p', 'bytes-name', `${f.name} · ${span}`);
    const parts = [head];
    if (extra) parts.push(html('p', 'bytes-decode', extra));
    parts.push(html('p', null, f.means));
    say.replaceChildren(...parts);
  }

  function building(s, t) {
    const n = s.to - s.from;
    const bytes = BYTES.slice(s.from, s.to);
    const k = Math.max(1, Math.min(n, Math.ceil(t * n + 1e-9)));
    if (s.how === 'byte') return `h[${s.from}] = ${hex2(bytes[0])} = ${num(s.value)}`;
    if (s.how === 'cond') return `size == 1 ? 65536 : size → ${num(s.value)}`;
    let v = 0;
    const steps = [];
    for (let i = 0; i < k; i += 1) {
      v = v * 256 + bytes[i];
      steps.push(bytes.slice(0, i + 1).map(hex2).join(' '));
    }
    const tail = k === n ? ` = 0x${bytes.map(hex2).join('')} = ${num(s.value)}` : ' …';
    return `${s.how}(h + ${s.from}): ${steps.join(' → ')}${tail}`;
  }

  function render(at, t) {
    const done = at - 1; // index of the last step run, -1 before any
    const s = done >= 0 && done < STEPS.length ? STEPS[done] : null;
    const lit = picked != null ? FIELDS[picked] : s ? { from: s.from, to: s.to } : null;
    const shownBytes = s && picked == null ? Math.max(1, Math.min(s.to - s.from, Math.ceil(t * (s.to - s.from) + 1e-9))) : 0;
    cells.forEach((b, i) => {
      const inField = lit && i >= lit.from && i < lit.to;
      const on = inField && (picked != null || i < lit.from + shownBytes || s.how === 'cond' || s.how === 'byte');
      b.classList.toggle('is-on', Boolean(on));
    });
    source.lines.forEach((line, i) => {
      const n = CODE[i][0];
      line.classList.toggle('header-on', Boolean(s && picked == null && n === s.line));
    });
    const ran = Math.max(0, Math.min(t >= 1 ? done + 1 : done, STEPS.length));
    const filled = new Set(STEPS.slice(0, ran).map((x) => x.dbinfo).filter((x) => x != null));
    shown.lines.forEach((line, i) => {
      line.classList.toggle('header-dim', !filled.has(i));
      line.classList.toggle('header-on', Boolean(s && picked == null && s.dbinfo === i && t >= 1));
      line.querySelector('.code-text').textContent = filled.has(i) ? DBINFO[i] : DBINFO[i].replace(/\S+(\s\(\w+\))?$/, '');
    });
    if (picked != null) {
      const f = FIELDS[picked];
      build.textContent = `${f.from}–${f.to - 1}: ${BYTES.slice(f.from, f.to).map(hex2).join(' ')}`;
      tell(f, f.name === 'Magic string' ? 'checked by db_open (line 51) before decode() runs' : f.name === 'Payload fractions' ? 'checked by db_open (line 58): 40 20 20 = 64, 32, 32' : 'not read by minisql');
    } else if (!s && at === 0) {
      build.textContent = '';
      say.replaceChildren(html('p', 'bytes-name', 'decode(x, h)'), html('p', null, 'db_open has read the first 100 bytes of test.db into h and checked the magic string. decode() now reads one field per line, at its offset. Press Step to run a line, or choose a byte.'));
    } else if (!s) {
      build.textContent = '';
      say.replaceChildren(html('p', 'bytes-name', 'All 16 lines'), html('p', null, `These are the first 16 lines sqlite3 prints for test.db, character for character. Its other ${DBINFO.length - 16} lines count tables, indexes, triggers and views and give the schema’s size and a data version; they need the schema (Lesson 4).`));
    } else {
      build.textContent = building(s, t);
      const f = FIELDS[s.field];
      const extra = s.dbinfo != null && t >= 1 ? `.dbinfo: ${DBINFO[s.dbinfo].replace(/\s+/g, ' ')}` : s.name === 'size' ? 'kept in a local: 1 would mean 65,536' : s.name === 'freelist_trunk' ? 'not printed by .dbinfo' : s.name === 'version_valid_for' ? 'not printed: used to decide whether to trust the page count' : '';
      tell(f, extra);
    }
  }

  const run = stepper({
    count: STEPS.length + 2,
    render: (at, t) => render(at, t),
    dur: (at) => (at >= 1 && at <= STEPS.length && STEPS[at - 1].how.startsWith('get') ? 220 * (STEPS[at - 1].to - STEPS[at - 1].from) : 0),
    gap: () => 900,
    ui,
  });
  const clear = () => { picked = null; };
  for (const b of [ui.play, ui.step, ui.reset]) b.addEventListener('click', clear, { capture: true });
  cells.forEach((b, i) => b.addEventListener('click', () => {
    const k = STEPS.findIndex((s) => i >= s.from && i < s.to);
    if (k >= 0) { picked = null; run.jump(k + 1); } else { picked = fieldAt(i); run.redraw(); }
  }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="header"]')) mount(img);
''')

# ---------------------------------------------------------------- endian.js
script('endian', '''
The movable version of endian.svg: big-endian, byte by byte.
Three views on real bytes. The software version at offsets 96-99 of test.db (00 2e 8d f8): each
Step shifts one byte into its place in a 32-bit number, as get4 does, and the order switch reads
the same bytes little-endian, which is what memcpy into a uint32_t gives on a little-endian Mac.
The page size 4,096 (10 00, two bytes). And 65,536, which needs a third byte and is stored as
00 01 (bytes 16-17 of a database made with page_size 65536), decoded by minisql's special case
and by SQLite's own (page1[16]<<8) | (page1[17]<<16). Nothing moves until Play or Step;
without JavaScript the plain picture stays.''',
       {'VERSION_BYTES': list(H[96:100]), 'SIZE_BYTES': list(H[16:18]), 'BIG_BYTES': P65536_BYTES}, r'''
addStyle('endian-style', `
.endian-live .live-options { justify-content: space-between; }
`);
const hex2 = (b) => b.toString(16).padStart(2, '0');
const hexN = (v, digits) => `0x${v.toString(16).padStart(digits, '0')}`;

// A view is a title, the bytes in file order, the slots of the number (high first) and steps.
// Each step places one byte: [byte index, slot index, the C term that does it].
function views(order) {
  const le = order === 'little';
  const four = {
    title: 'Bytes 96–99 of test.db: the software version',
    offsets: [96, 97, 98, 99], bytes: VERSION_BYTES, slots: ['bits 31–24', '23–16', '15–8', '7–0'], type: 'uint32_t',
    expr: le ? ['p[0]', 'p[1] << 8', 'p[2] << 16', 'p[3] << 24'] : ['(uint32_t)p[0] << 24', '(uint32_t)p[1] << 16', '(uint32_t)p[2] << 8', 'p[3]'],
    place: le ? [[0, 3], [1, 2], [2, 1], [3, 0]] : [[0, 0], [1, 1], [2, 2], [3, 3]],
  };
  const two = {
    title: 'Bytes 16–17 of test.db: the page size',
    offsets: [16, 17], bytes: SIZE_BYTES, slots: ['bits 15–8', '7–0'], type: 'uint16_t',
    expr: le ? ['p[0]', 'p[1] << 8'] : ['p[0] << 8', 'p[1]'],
    place: le ? [[0, 1], [1, 0]] : [[0, 0], [1, 1]],
  };
  return { version: four, size: two };
}

function value(view, placed) {
  let v = 0;
  const n = view.slots.length;
  for (const [b, slot] of placed) v += view.bytes[b] * 256 ** (n - 1 - slot);
  return v;
}

function mount(img) {
  const figure = html('figure', 'live endian-live');
  const view = svgEl('svg', { viewBox: '0 0 400 262', role: 'img', 'aria-label': 'Bytes from the file shifted one at a time into a number.' });
  const T = (attrs, text) => view.appendChild(svgEl('text', attrs, text));
  const title = T({ x: 20, y: 18, style: 'fill: var(--color-ink); font-size: 13px; font-weight: 600' });
  const mono = 'font-family: var(--font-mono)';
  const fileG = view.appendChild(svgEl('g'));
  const regG = view.appendChild(svgEl('g'));
  const flyG = view.appendChild(svgEl('g'));
  const exprT = T({ x: 200, y: 202, 'text-anchor': 'middle', style: `${mono}; font-size: 11px; fill: var(--color-ink)` });
  const exprT2 = T({ x: 200, y: 218, 'text-anchor': 'middle', style: `${mono}; font-size: 11px; fill: var(--color-ink)` });
  const resultT = T({ x: 200, y: 248, 'text-anchor': 'middle', style: 'font-size: 16px; font-weight: 600; fill: var(--color-ink)' });

  const order = html('div', 'live-choice');
  order.append(html('span', null, 'Read as'));
  const orderButtons = ['big', 'little'].map((o) => {
    const b = html('button', null, `${o}-endian`);
    b.type = 'button';
    order.append(b);
    return [o, b];
  });
  const which = html('div', 'live-choice');
  which.append(html('span', null, 'Bytes'));
  const whichButtons = [['version', '00 2e 8d f8'], ['size', '10 00'], ['big', '65,536']].map(([k, label]) => {
    const b = html('button', null, label);
    b.type = 'button';
    which.append(b);
    return [k, b];
  });
  const options = html('div', 'live-options');
  options.append(which, order);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);

  let kind = 'version';
  let endian = 'big';

  // Geometry of the current view.
  const fileX = (n, i) => 200 - (n * 46 - 6) / 2 + i * 46;
  const slotW = (n) => (n === 4 ? 70 : 84);
  const slotX = (n, i) => 200 - (n * (slotW(n) + 6) - 6) / 2 + i * (slotW(n) + 6);
  const FILE_Y = 46;
  const REG_Y = 140;

  function drawFile(offsets, bytes, hot) {
    fileG.replaceChildren();
    bytes.forEach((b, i) => {
      const x = fileX(bytes.length, i);
      fileG.append(svgEl('text', { x: x + 20, y: FILE_Y - 6, 'text-anchor': 'middle', style: 'font-size: 10px' }, String(offsets[i])));
      fileG.append(svgEl('rect', { x, y: FILE_Y, width: 40, height: 30, rx: 3, style: `fill: ${hot === i ? 'color-mix(in oklab, var(--color-plot-goal) 22%, var(--color-figure))' : '#e5efe6'}; stroke: var(--color-${hot === i ? 'plot-goal' : 'muted'}); stroke-width: ${hot === i ? 2 : 1}` }));
      fileG.append(svgEl('text', { x: x + 20, y: FILE_Y + 20, 'text-anchor': 'middle', style: `${mono}; font-size: 14px; fill: var(--color-ink)` }, hex2(b)));
      fileG.append(svgEl('text', { x: x + 20, y: FILE_Y + 44, 'text-anchor': 'middle', style: `${mono}; font-size: 10px` }, `p[${i}]`));
    });
  }

  function drawRegister(type, slots, filled, warn) {
    regG.replaceChildren();
    const n = slots.length;
    regG.append(svgEl('text', { x: slotX(n, 0) - 6, y: REG_Y + 22, 'text-anchor': 'end', style: `${mono}; font-size: 10.5px; fill: var(--color-ink)` }, type));
    slots.forEach((label, i) => {
      const x = slotX(n, i);
      regG.append(svgEl('text', { x: x + slotW(n) / 2, y: REG_Y - 6, 'text-anchor': 'middle', style: 'font-size: 9.5px' }, label));
      const has = filled[i];
      const bad = warn && warn.includes(i);
      regG.append(svgEl('rect', { x, y: REG_Y, width: slotW(n), height: 34, rx: 3, style: `fill: ${has != null ? '#f1edd2' : 'var(--color-figure)'}; stroke: var(--color-${bad ? 'plot-rule' : 'muted'}); stroke-width: ${bad ? 2 : 1}; ${bad ? 'stroke-dasharray: 4 3' : ''}` }));
      if (has != null) regG.append(svgEl('text', { x: x + slotW(n) / 2, y: REG_Y + 22, 'text-anchor': 'middle', style: `${mono}; font-size: 14px; fill: var(--color-ink)` }, has));
    });
  }

  function fly(fromI, nFile, toI, nSlots, text, t, label) {
    flyG.replaceChildren();
    if (t >= 1) return;
    const k = ease(t);
    const x = fileX(nFile, fromI) + 20 + (slotX(nSlots, toI) + slotW(nSlots) / 2 - fileX(nFile, fromI) - 20) * k;
    const y = FILE_Y + 15 + (REG_Y + 17 - FILE_Y - 15) * k;
    flyG.append(svgEl('rect', { x: x - 20, y: y - 15, width: 40, height: 30, rx: 3, style: 'fill: color-mix(in oklab, var(--color-plot-goal) 22%, var(--color-figure)); stroke: var(--color-plot-goal); stroke-width: 1.6' }));
    flyG.append(svgEl('text', { x, y: y + 5, 'text-anchor': 'middle', style: `${mono}; font-size: 14px; font-weight: 700; fill: var(--color-ink)` }, text));
    if (label) flyG.append(svgEl('text', { x: x + 26, y: y + 4, style: `${mono}; font-size: 11px; fill: var(--color-plot-goal); font-weight: 600` }, label));
  }

  // The C expression, on two lines when it has four terms.
  function expr(parts, current, done) {
    exprT.replaceChildren();
    exprT2.replaceChildren();
    const half = parts.length > 2 ? parts.length / 2 : parts.length;
    parts.forEach((p, i) => {
      const line = i < half ? exprT : exprT2;
      if (i) line.append(svgEl('tspan', { style: 'fill: var(--color-muted)' }, i === half ? '| ' : ' | '));
      const on = i === current;
      line.append(svgEl('tspan', { style: `fill: var(--color-${on ? 'plot-goal' : i < done ? 'ink' : 'muted'}); font-weight: ${on ? 700 : 400}` }, p));
    });
  }

  // The steps of the 65,536 view.
  const bigSteps = [
    { text: '65,536 is 0x10000: a 1 followed by sixteen zero bits. That takes three bytes, 01 00 00, and the field at offsets 16–17 has two.', file: null },
    { text: 'So 65,536 is stored as 00 01: these are bytes 16–17 of a database made with PRAGMA page_size = 65536. minisql reads them with get2, gets 1, and line 20 of file.c turns 1 into 65,536.', file: true },
    { text: 'SQLite does it without a special case: (page1[16] << 8) | (page1[17] << 16). The byte at 16 goes up 8 bits, as usual…', file: true, place: [0, 1, 'page1[16] << 8'] },
    { text: '…and the byte at 17 goes up 16 bits, not 0. For a stored 00 01 that is 1 << 16.', file: true, place: [1, 0, 'page1[17] << 16'] },
    { text: 'OR them: 0x010000 = 65,536. For a stored 10 00 the same expression gives 0x10 << 8 = 4,096, because the byte at 17 is then 0.', file: true, result: true },
  ];

  function render(at, t) {
    for (const [k, b] of whichButtons) b.setAttribute('aria-pressed', String(k === kind));
    for (const [o, b] of orderButtons) {
      b.setAttribute('aria-pressed', String(o === (kind === 'big' ? 'big' : endian)));
      b.disabled = kind === 'big';
    }
    if (kind === 'big') return renderBig(at, t);
    const v = views(endian)[kind];
    const n = v.bytes.length;
    title.textContent = v.title;
    const steps = v.place.length;
    const placed = v.place.slice(0, Math.min(at, steps));
    const moving = at >= 1 && at <= steps && t < 1 ? v.place[at - 1] : null;
    const filled = [];
    for (const [b, slot] of placed) if (!moving || moving[0] !== b) filled[slot] = hex2(v.bytes[b]);
    drawFile(v.offsets, v.bytes, at >= 1 && at <= steps ? v.place[at - 1][0] : null);
    const highSlot = v.place.find(([, slot]) => slot === 0)[0];
    const warn = endian === 'little' && kind === 'version' && at >= 1 && at <= steps && v.place[at - 1][1] === 0 && v.bytes[highSlot] >= 0x80 ? [0] : null;
    drawRegister(v.type, v.slots, filled, warn);
    if (moving) fly(moving[0], n, moving[1], n, hex2(v.bytes[moving[0]]), t, v.expr[at - 1].replace('(uint32_t)', ''));
    else flyG.replaceChildren();
    expr(v.expr, at >= 1 && at <= steps ? at - 1 : -1, Math.min(at, steps));
    const total = value(v, placed);
    resultT.textContent = at === 0 ? '= ?' : `= ${hexN(total, n * 2)} = ${num(total)}`;
    resultT.style.fill = endian === 'little' && at > steps ? 'var(--color-plot-rule)' : at > steps ? 'var(--color-plot-goal)' : 'var(--color-ink)';
    let text;
    if (at === 0) text = endian === 'big'
      ? `Big-endian: the first byte in the file is the most significant. Step moves each byte into its place in a ${v.type}.`
      : `Little-endian reads the same bytes the other way round: the first byte is the least significant. This Mac stores its own numbers that way, so memcpy of these ${n} bytes into a ${v.type} gives this reading.`;
    else if (at <= steps) {
      const [b, slot] = v.place[at - 1];
      const shift = 8 * (n - 1 - slot);
      text = `p[${b}] = 0x${hex2(v.bytes[b])} goes to bits ${shift + 7}–${shift}${shift ? `: shifted left by ${shift}` : ', no shift'}.`;
      if (warn) text += ` This byte is ${hex2(v.bytes[b])}, at least 0x80. In C, p[${b}] is promoted to int before the shift, and ${hex2(v.bytes[b])} << 24 does not fit in an int: undefined behaviour. That is why get4 writes (uint32_t)p[0] << 24.`;
      else if (kind === 'version' && endian === 'big' && b === 0) text += ' get4 casts it to uint32_t first; the little-endian reading shows why.';
    } else if (kind === 'version') text = endian === 'big'
      ? `OR the four pieces: 0x002e8df8 = 3,051,000, the version 3.51.0 that .dbinfo prints. get4 in bytes.h is exactly this expression.`
      : `0xf88d2e00 = 4,170,001,920: the wrong number, and what memcpy into a uint32_t gives on this Mac. Reading bytes one at a time with shifts gives the right answer on any machine.`;
    else text = endian === 'big' ? '0x1000 = 4,096. get2 is p[0] << 8 | p[1].' : 'Read little-endian, 10 00 would be 0x0010 = 16: not a valid page size.';
    if (say.textContent !== text) say.textContent = text;
  }

  function renderBig(at, t) {
    title.textContent = 'Page size 65,536: three bytes’ worth in two';
    const s = bigSteps[at];
    drawFile([16, 17], s.file ? BIG_BYTES : [0x01, 0x00].slice(0, 0), at >= 2 && at <= 3 ? at - 2 : null);
    if (!s.file) {
      fileG.append(svgEl('text', { x: 200, y: FILE_Y + 20, 'text-anchor': 'middle', style: 'font-size: 12px' }, 'bytes 16–17: two bytes'));
    }
    const filled = [];
    if (at === 0) { filled[0] = '01'; filled[1] = '00'; filled[2] = '00'; }
    if (at >= 2) { filled[1] = hex2(BIG_BYTES[0]); filled[2] = '00'; }
    if (at >= 3) filled[0] = hex2(BIG_BYTES[1]);
    if (at === 2 && t < 1) filled[1] = undefined;
    if (at === 3 && t < 1) filled[0] = undefined;
    drawRegister('int', ['bits 23–16', '15–8', '7–0'], filled, at === 0 ? [0] : null);
    if (at >= 2 && at <= 3 && t < 1) fly(s.place[0], 2, s.place[1], 3, hex2(BIG_BYTES[s.place[0]]), t, at === 2 ? '<< 8' : '<< 16');
    else flyG.replaceChildren();
    if (at === 1) {
      exprT.replaceChildren(svgEl('tspan', { style: 'fill: var(--color-ink)' }, 'get2(h + 16) → 0x0001 = 1'));
      exprT2.replaceChildren(svgEl('tspan', { style: 'fill: var(--color-ink)' }, 'size == 1 ? 65536 : size'));
    } else if (at >= 2) expr(['(page1[16] << 8)', '(page1[17] << 16)'], at === 2 ? 0 : at === 3 ? 1 : -1, at >= 4 ? 2 : at - 2);
    else { exprT.replaceChildren(); exprT2.replaceChildren(); }
    resultT.textContent = at === 0 ? '65,536 = 0x010000' : at === 1 ? '= 65,536' : at >= 4 ? '= 0x010000 = 65,536' : '= ?';
    resultT.style.fill = at >= 4 || at === 1 ? 'var(--color-plot-goal)' : 'var(--color-ink)';
    if (say.textContent !== s.text) say.textContent = s.text;
  }

  const count = () => (kind === 'big' ? bigSteps.length : views(endian)[kind].place.length + 2);
  const run = stepper({ count, render, dur: (at) => (at === 0 ? 0 : 650), gap: () => 1100, ui });
  // Another set of bytes or another order starts that view from its first step.
  for (const [k, b] of whichButtons) b.addEventListener('click', () => { kind = k; run.jump(0); });
  for (const [o, b] of orderButtons) b.addEventListener('click', () => { endian = o; run.jump(0); });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="endian"]')) mount(img);
''')

# ---------------------------------------------------------------- checks.js
script('checks', '''
The movable version of checks.svg: is this a database?
Six of minisql's test files (tests/fixtures/make.sh) go through the checks of db_open in
src/file.c at tag minisql-01, in order. A file stops at the first check it fails, and the
picture shows the message sqlite3 really printed for it and the one minisql printed. Play sends
all six through; Step moves one check; the file buttons start one file. Nothing moves until a
button is pressed; without JavaScript the plain picture stays.''',
       {'SVG': checks_svg().markup(), 'CHECKS': CHECKS, 'GATES': GATES}, r'''
function mount(img) {
  const figure = html('figure', 'live checks-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The checks db_open makes, with a test file passing through them.');
  const q = (id) => view.getElementById(id);
  // Every step: [file, gate reached] (-1 before the first check, gates.length for the outcome).
  const steps = [];
  CHECKS.forEach((c, f) => {
    steps.push([f, -1]);
    c.gates.forEach((_, g) => steps.push([f, g]));
    steps.push([f, c.gates.length]);
  });
  const files = html('div', 'live-choice');
  files.append(html('span', null, 'File'));
  const fileButtons = CHECKS.map((c, f) => {
    const b = html('button', null, c.name.replace('.db', ''));
    b.type = 'button';
    files.append(b);
    return b;
  });
  const options = html('div', 'live-options');
  options.append(files);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);

  function render(at, t) {
    const [f, g] = steps[at];
    const c = CHECKS[f];
    fileButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === f)));
    q('checks-name').textContent = c.name;
    q('checks-recipe').textContent = `${c.recipe} · ${num(c.size)} bytes`;
    q('checks-bytes').textContent = `first bytes: ${c.first}`;
    GATES.forEach(([line, label], i) => {
      const dot = q(`checks-dot-${i}`);
      const mark = q(`checks-mark-${i}`);
      const seen = q(`checks-seen-${i}`);
      const reached = i <= g && i < c.gates.length;
      const ok = reached && c.gates[i].ok;
      const fresh = i === g && t < 1;
      dot.setAttribute('fill', !reached ? '#ffffff' : ok ? '#2d6a4f' : '#b2573f');
      dot.setAttribute('stroke', !reached ? '#5d6b60' : ok ? '#2d6a4f' : '#b2573f');
      dot.setAttribute('r', fresh ? 9 + 3 * Math.sin(Math.PI * t) : 9);
      mark.textContent = !reached ? String(i + 1) : ok ? '✓' : '✗';
      mark.style.fill = reached ? '#ffffff' : '#5d6b60';
      seen.textContent = reached ? c.gates[i].seen : '';
      seen.style.fill = reached && !ok ? '#b2573f' : '#5d6b60';
      q(`checks-label-${i}`).style.fill = i >= c.gates.length && g >= c.gates.length && c.sqlite3 ? '#a3ab9f' : '#26392f';
    });
    const out1 = q('checks-out-1');
    const out2 = q('checks-out-2');
    const box = q('checks-box');
    const end = g >= c.gates.length;
    if (!end) {
      out1.textContent = g < 0 ? `Press Play or Step to send ${c.name} through.` : `line ${GATES[g][0]} of file.c`;
      out2.textContent = '';
      box.setAttribute('stroke', '#d3d9c6');
    } else if (c.sqlite3) {
      out1.textContent = `sqlite3 ${c.name} .dbinfo → ${c.sqlite3}`;
      out2.textContent = `./minisql ${c.name} .dbinfo → ${c.minisql}`;
      box.setAttribute('stroke', '#b2573f');
    } else {
      out1.textContent = `Opens: P = ${num(c.P)}, U = ${num(c.U)}, M = ${num(c.M)} pages`;
      out2.textContent = c.trusted ? 'M from offset 28: it is not zero and 24 = 92' : 'M from the file size: 28 is stale';
      box.setAttribute('stroke', '#2d6a4f');
    }
    for (const node of [out1, out2]) node.style.fill = end && c.sqlite3 ? '#b2573f' : end ? '#2d6a4f' : '#26392f';
    let text;
    if (g < 0) text = `${c.name}: ${c.recipe}. db_open checks it in the order of src/file.c; the first check it fails decides the message.`;
    else if (!end) text = `Check ${g + 1}, ${GATES[g][1].replace(/^./, (x) => x.toLowerCase())}: ${c.gates[g].ok ? 'passes' : 'fails'} (${c.gates[g].seen}).`;
    else if (c.sqlite3 && c.sqlite3.startsWith('error: ')) text = `Stops at check ${c.gates.length}. Both programs refuse ${c.name} with the same message, and nothing after this check runs.`;
    else if (c.sqlite3) text = `Stops at check ${c.gates.length}. sqlite3 prints this message without “error: ” in front and minisql with it; the test removes a leading “error: ” from each and compares the rest.`;
    else text = `${c.name} passes every check, so minisql trusts its header and prints the same 16 lines as sqlite3.`;
    if (say.textContent !== text) say.textContent = text;
  }

  const run = stepper({ count: steps.length, render, dur: (at) => (steps[at][1] >= 0 ? 380 : 0), gap: (at) => (steps[at][1] >= CHECKS[steps[at][0]].gates.length ? 2200 : 450), ui });
  fileButtons.forEach((b, f) => b.addEventListener('click', () => run.jump(steps.findIndex(([x]) => x === f))));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="checks"]')) mount(img);
''')

# ---------------------------------------------------------------- oneread.js
script('oneread', '''
The movable version of oneread.svg: one read, whatever the size.
Replays the real MINISQL_TRACE output of minisql (tag minisql-01) opening an 8 KB file and a
45 MB one, line by line: each opens with one read of 100 bytes at offset 0, then knows P, U and M.
Nothing moves until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': oneread.markup(), 'TRACES': TRACES}, r'''
function mount(img) {
  const figure = html('figure', 'live oneread-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Two files, 8 KB and 45 MB, each opened with one read of its first 100 bytes.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const split = (line) => {
    if (line.length <= 64) return [line, ''];
    const cut = line.indexOf(',"usable_size"');
    return [line.slice(0, cut + 1), line.slice(cut + 1)];
  };

  function render(at, t) {
    const counts = [];
    TRACES.forEach((tr, k) => {
      const seen = Math.max(0, Math.min(2, at - 2 * k));
      const hit = q(`oneread-hit-${k}`);
      const fresh = seen === 1 && at === 2 * k + 1 && t < 1;
      hit.setAttribute('opacity', seen ? (fresh ? 0.3 + 0.7 * t : 1) : 0);
      const lines = [];
      if (seen >= 1) lines.push(tr.lines[0]);
      if (seen >= 2) lines.push(...split(tr.lines[1]));
      for (let i = 0; i < 3; i += 1) q(`oneread-t${k}-${i}`).textContent = lines[i] ?? '';
      if (seen >= 1) counts.push(`${tr.name}: 1 read, 100 bytes`);
    });
    q('oneread-count').textContent = at === 0 ? 'reads: 0' : counts.join(' · ');
    const [a, b] = TRACES;
    const texts = [
      'MINISQL_TRACE=1 makes minisql print one line for each read of the file. Press Play or Step to replay the traces of opening two files.',
      `${a.name}: one read, 100 bytes at offset 0. That is the whole header.`,
      `From those 100 bytes minisql knows P = ${num(a.open.page_size)}, U = ${num(a.open.usable_size)} and M = ${a.open.page_count}. It reads nothing else to print .dbinfo.`,
      `${b.name}, ${num(b.size)} bytes: the same single read of 100 bytes at offset 0.`,
      `P = ${num(b.open.page_size)}, U = ${num(b.open.usable_size)}, M = ${num(b.open.page_count)}: the file is ${Math.round(b.size / a.size).toLocaleString('en-US')} times larger and the work is the same. Opening costs one read, whatever the size.`,
    ];
    if (say.textContent !== texts[at]) say.textContent = texts[at];
  }

  stepper({ count: 5, render, dur: (at) => (at % 2 ? 500 : 0), gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="oneread"]')) mount(img);
''')

tmp.cleanup()
print(f'test.db: 8,192 bytes; rows.db: {M} pages of {P} bytes, R = {R}, row {TARGET} on page {TARGET_PAGE}; '
      f'trust states {[(s["c24"], s["c28"], s["c92"], s["minisql"]) for s in STATES]}; sqlite3 {VERSION}')
print('wrote pages, trust, header, endian, checks, oneread (.svg and .js)')
