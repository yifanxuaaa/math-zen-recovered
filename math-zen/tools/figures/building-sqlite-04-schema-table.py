"""Pictures for Building a SQLite, lesson 4: the schema table.

One example runs through the whole page: vet.db, made by the tagged tests/fixtures/make.sh
(pets.db of Lesson 3 and a small vet clinic around it: owners, visits, an index, a view and
a trigger). This script takes the tag minisql-04 with `git archive` into a temporary folder,
builds minisql there, runs the tag's make.sh there to make the databases with the system's
sqlite3 (/usr/bin/sqlite3), and runs minisql with MINISQL_TRACE=1. Every byte shown is read
from those files, every page read, schema row and lookup comes from those runs, and each is
checked against sqlite3. The facts the page quotes are asserted below, so a change in
sqlite3 or in the tag stops the script. The lookup counts at E = 10 to 10,000 tables are
copied from minisql/bench/results.csv, rows of the tag minisql-04.

  where.svg  + where.js    Where is pets? Read every page, look in the header, or read page 1
  page1.svg  + page1.js    Page 1: the file header, the page header at 100, one schema row decoded
  roots.svg  + roots.js    Each schema row's root page, an arrow to its tree; views have none
  lookup.svg + lookup.js   Find a name: a linear search or the hash table; k from 10 to 10,000
  grow.svg   + grow.js     The schema of many.db as tables are added: page 1 becomes interior

The scripts never start by themselves: each has Play, Step and Reset, and with reduced motion
every step appears at once.
Usage: python3 building-sqlite-04-schema-table.py OUT_DIR
"""
import csv, json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
MINISQL_DIR = os.path.join(REPO, 'minisql')
TAG = 'minisql-04'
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
VET_DB = os.path.join(FIX, 'vet.db')
MANY_DB = os.path.join(FIX, 'many.db')
VERSION = sh([SQLITE3, '-version']).stdout.split()[0]


def run(path, *args, ok=True):
    """minisql with the trace on: its output lines and its events."""
    r = sh([MINISQL, path, *args], env={**os.environ, 'MINISQL_TRACE': '1'})
    assert (r.returncode == 0) == ok, (args, r.stderr[-300:])
    events = [json.loads(line) for line in r.stderr.splitlines() if line.startswith('{')]
    errors = [line for line in r.stderr.splitlines() if line.startswith('error:')]
    return r.stdout.rstrip('\n').split('\n') if r.stdout else [], events, errors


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


def serial(t):
    """(kind, size) of a serial type."""
    if t == 0:
        return 'NULL', 0
    if 1 <= t <= 6:
        return 'integer', [0, 1, 2, 3, 4, 6, 8][t]
    if t in (8, 9):
        return 'integer', 0
    if t >= 13 and t % 2:
        return 'text', (t - 13) // 2
    return 'blob', (t - 12) // 2


# ---------------------------------------------------------------- vet.db: the schema on page 1
D = open(VET_DB, 'rb').read()
P = int.from_bytes(D[16:18], 'big')
R = D[20]
U = P - R
M_PAGES = len(D) // P
assert (P, R, U, M_PAGES) == (4096, 12, 4084, 16)


def page(n):
    return D[(n - 1) * P:n * P]


SCHEMA = [line.split('|', 4) for line in sqlite(VET_DB, "SELECT rowid, type, name, rootpage, tbl_name FROM sqlite_schema ORDER BY rowid").strip().split('\n')]
SCHEMA = [{'rowid': int(r), 'type': t, 'name': n, 'root': int(p), 'tbl': tb} for r, t, n, p, tb in SCHEMA]
SQL = {r['name']: sqlite(VET_DB, f"SELECT sql FROM sqlite_schema WHERE rowid = {r['rowid']}").rstrip('\n') for r in SCHEMA}
assert [(r['type'], r['name'], r['root']) for r in SCHEMA] == [
    ('table', 'pets', 2), ('table', 'owners', 13), ('table', 'visits', 14), ('table', 'sqlite_sequence', 15),
    ('index', 'visits_pet', 16), ('view', 'checkups', 0), ('trigger', 'forget_pet', 0)]

# Page 1 after the 100-byte file header: a table leaf, its cell pointers and its cells.
P1 = page(1)
HDR = P1[100:108]
assert HDR[0] == 0x0d
NCELL = int.from_bytes(HDR[3:5], 'big')
CONTENT = int.from_bytes(HDR[5:7], 'big')
PTRS = [int.from_bytes(P1[108 + 2 * i:110 + 2 * i], 'big') for i in range(NCELL)]
PTR_END = 108 + 2 * NCELL
assert NCELL == 7 and CONTENT == min(PTRS) == 3409 and PTR_END == 122


def decode_cell(at):
    """A schema row's cell, part by part: (start, end, label, value) in page offsets."""
    L, a = varint(P1, at)
    rowid, b = varint(P1, at + a)
    rec = at + a + b
    hsize, c = varint(P1, rec)
    types, i = [], rec + c
    while i < rec + hsize:
        t, k = varint(P1, i)
        types.append((i, i + k, t))
        i += k
    vals, v = [], rec + hsize
    for (_, _, t) in types:
        kind, size = serial(t)
        raw = P1[v:v + size]
        if kind == 'text':
            value = raw.decode()
        elif kind == 'integer':
            value = t - 8 if t in (8, 9) else int.from_bytes(raw, 'big', signed=True)
        else:
            value = None
        vals.append((v, v + size, t, kind, value))
        v += size
    assert v == at + a + b + L, 'the payload is all on page 1'
    return {'at': at, 'L': L, 'Llen': a, 'rowid': rowid, 'rowlen': b, 'hsize': hsize, 'hlen': c, 'types': types, 'vals': vals, 'end': v}


CELLS = [decode_cell(p) for p in PTRS]
COLS = ['type', 'name', 'tbl_name', 'rootpage', 'sql']
for cell, row in zip(CELLS, SCHEMA):
    got = [x[4] for x in cell['vals']]
    assert got == [row['type'], row['name'], row['tbl'], row['root'], SQL[row['name']]], got
    assert cell['rowid'] == row['rowid']
PETS_CELL = CELLS[0]
assert hexes(P1[PETS_CELL['at']:PETS_CELL['at'] + 9]) == '3d 01 06 17 15 15 01 5f 74'

# The run of .count pets: the header, page 1 (7 schema rows), one lookup, then pets' 9 pages.
COUNT_OUT, COUNT_EV, _ = run(VET_DB, '.count', 'pets')
assert COUNT_OUT == ['1600'] == [sqlite(VET_DB, 'SELECT count(*) FROM pets').strip()]
COUNT_READS = [e['offset'] // P + 1 if e['bytes'] == P else 0 for e in COUNT_EV if e['op'] == 'read']
assert COUNT_READS == [0, 1, 2, 3, 4, 5, 6, 9, 10, 11, 12], COUNT_READS
ENTRIES = [(e['rowid'], e['rootpage']) for e in COUNT_EV if e['op'] == 'entry']
assert ENTRIES == [(r['rowid'], r['root']) for r in SCHEMA]
CELL_EV = [(e['offset'], e['payload'], e['rowid']) for e in COUNT_EV if e['op'] == 'cell']
assert CELL_EV == [(c['at'], c['L'], c['rowid']) for c in CELLS]
FIND_EV = [e for e in COUNT_EV if e['op'] == 'find']
assert len(FIND_EV) == 1 and FIND_EV[0]['row'] == 0
ops = [e['op'] for e in COUNT_EV]
assert ops.index('find') > max(i for i, o in enumerate(ops) if o == 'entry') and ops.index('find') < [i for i, o in enumerate(ops) if o == 'read'][2]

# What each page of vet.db is, from its bytes and from dbstat, and what a reader would see.
OWNER = {}
for line in sqlite(VET_DB, "SELECT name, pageno, pagetype FROM dbstat ORDER BY pageno").strip().split('\n'):
    name, pg, kind = line.split('|')
    OWNER[int(pg)] = (name, kind)
assert len(OWNER) == M_PAGES


def first_row(n):
    """The first row minisql prints for the table leaf page n, or None."""
    lines, _, _ = run(VET_DB, '.rows', str(n), ok=True) if page(n)[0] == 0x0d else ([], [], [])
    return lines[0] if lines else None


PAGES = []
for n in range(1, M_PAGES + 1):
    b = page(n)
    name, kind = OWNER[n]
    t = b[100 if n == 1 else 0]
    cells = int.from_bytes(b[(100 if n == 1 else 0) + 3:(100 if n == 1 else 0) + 5], 'big')
    info = {'page': n, 'table': name, 'kind': kind, 'type': t, 'cells': cells}
    if n == 1:
        info['shows'] = 'the schema: 7 rows, each a name and a root page'
    elif kind == 'overflow':
        info['shows'] = 'overflow: part of a photo, no header'
    elif t == 0x05:
        info['shows'] = f'interior: {cells + 1} page numbers, no rows'
    elif t == 0x0a:
        info['shows'] = f'index leaf: {cells} entries (number, rowid)'
    else:
        row = first_row(n)
        info['row'] = row
        info['shows'] = f'leaf: {cells} row{"s" if cells != 1 else ""}, first {row if len(row) <= 26 else row[:25] + "…"}'
    PAGES.append(info)
KIND_OF = {1: 'schema'}
for p_ in PAGES[1:]:
    KIND_OF[p_['page']] = {'pets': 'pets', 'owners': 'other', 'visits': 'other', 'sqlite_sequence': 'other', 'visits_pet': 'index'}[p_['table']]
assert [p_['page'] for p_ in PAGES if p_['kind'] == 'overflow'] == [7, 8]

# ---------------------------------------------------------------- lookups: the hash table, in Python, checked against the trace
K_HASH = 0x9e3779b1


def str_hash(name):
    h = 0
    for c in name.encode():
        h = ((h + (c & 0xdf)) * K_HASH) & 0xffffffff
    return h


def fold(s):
    return ''.join(chr(ord(c) + 32) if 'A' <= c <= 'Z' else c for c in s)


NAMED = [r for r in SCHEMA if r['type'] in ('table', 'view')]
NSLOTS = 16
SLOTS = [None] * NSLOTS
for r in NAMED:
    i = str_hash(r['name']) % NSLOTS
    while SLOTS[i] is not None:
        i = (i + 1) % NSLOTS
    SLOTS[i] = r['name']
assert 2 * len(NAMED) <= NSLOTS


def py_find(name):
    i = start = str_hash(name) % NSLOTS
    compared = 0
    while SLOTS[i] is not None:
        compared += 1
        if fold(SLOTS[i]) == fold(name):
            return start, compared, i
        i = (i + 1) % NSLOTS
    return start, compared, None


ASK = ['pets', 'PETS', 'Visits', 'checkups', 'vaccines', 'forget_pet']
LOOK = {}
for name in ASK:
    lines, ev, err = run(VET_DB, '.count', name, ok=name not in ('checkups', 'forget_pet', 'vaccines'))
    f = [e for e in ev if e['op'] == 'find']
    assert len(f) == 1
    start, compared, at = py_find(name)
    assert (f[0]['slot'], f[0]['compared']) == (start, compared), (name, f[0], start, compared)
    found = next((r for r in SCHEMA if fold(r['name']) == fold(name) and r['type'] in ('table', 'view')), None)
    assert (f[0]['row'] >= 0) == (found is not None)
    # The linear search: every row in rowid order, comparing names, until one matches.
    lin = next((i + 1 for i, r in enumerate(SCHEMA) if fold(r['name']) == fold(name) and r['type'] in ('table', 'view')), len(SCHEMA))
    LOOK[name] = {'slot': start, 'compared': compared, 'at': at, 'linear': lin, 'hash': f'{str_hash(name):08x}',
                  'folded': hexes(bytes(c & 0xdf for c in name.encode())), 'bytes': hexes(name.encode()),
                  'found': found['name'] if found else None, 'root': found['root'] if found else None,
                  'type': found['type'] if found else None, 'out': lines[0] if lines else (err[0] if err else '')}
assert LOOK['pets']['slot'] == LOOK['PETS']['slot'] == FIND_EV[0]['slot'] == 12
assert LOOK['checkups']['out'] == 'error: checkups is a view: it has no b-tree in this file (its root page is 0)'
assert LOOK['vaccines']['out'] == 'error: no such table: vaccines' and LOOK['vaccines']['slot'] == 12 and LOOK['vaccines']['compared'] == 1
assert LOOK['forget_pet']['out'] == 'error: no such table: forget_pet' and LOOK['Visits']['out'] == '60'
assert fold('CAFÉ') != fold('café')

# The measured lookups at E = 10 to 10,000 tables, from bench/results.csv at the tag.
BENCH = {}
with open(os.path.join(MINISQL_DIR, 'bench', 'results.csv'), newline='') as f:
    for row in csv.DictReader(f):
        if row['tag'] == TAG and row['workload'].startswith('10,000 lookups by name'):
            w = row['workload']
            k = int(w.split('k = ')[1].split(':')[0].replace(',', ''))
            how = 'linear' if 'linear search' in w else 'hash'
            compared = float(w.split(', ')[-1].split(' names compared')[0])
            BENCH.setdefault(k, {})[how] = {'ms': float(row['median_ms']), 'compared': compared}
assert sorted(BENCH) == [10, 100, 1000, 10000] and all(len(v) == 2 for v in BENCH.values()), BENCH
SLIDE = [{'k': k, **{f'{h}_{x}': BENCH[k][h][x] for h in ('linear', 'hash') for x in ('ms', 'compared')}} for k in sorted(BENCH)]

# ---------------------------------------------------------------- many.db: the schema as tables are added
MANY_SQL = json.loads(sqlite(MANY_DB, "SELECT json_group_array(sql) FROM (SELECT sql FROM sqlite_schema WHERE type = 'table' ORDER BY rowid)"))
assert len(MANY_SQL) == 502
# Add the tables one at a time: the first count at which page 1 is an interior page (with no
# cells: its one child holds every row), and the first at which it has a cell (two children).
_db = os.path.join(T, 'first.db')
FIRST_INTERIOR = FIRST_SPLIT = None
for n in range(1, len(MANY_SQL) + 1):
    subprocess.run([SQLITE3, _db, MANY_SQL[n - 1]], check=True, capture_output=True)
    head = open(_db, 'rb').read(105)
    if head[100] == 0x05 and FIRST_INTERIOR is None:
        FIRST_INTERIOR = n
    if head[100] == 0x05 and int.from_bytes(head[103:105], 'big') > 0:
        FIRST_SPLIT = n
        break
GROW_AT = [1, 10, FIRST_INTERIOR - 1, FIRST_INTERIOR, FIRST_SPLIT, 250, 500, 501]


def schema_tree(path):
    rows = sqlite(path, "SELECT pageno, pagetype, ncell, path, unused FROM dbstat WHERE name = 'sqlite_schema' ORDER BY path").strip().split('\n')
    pages = [dict(zip(('page', 'kind', 'cells', 'path', 'unused'), (int(a), b, int(c), d, int(e)))) for a, b, c, d, e in (r.split('|') for r in rows)]
    return pages


GROW = []
for n in GROW_AT:
    db = os.path.join(T, f'grow{n}.db')
    subprocess.run([SQLITE3, db], input='\n'.join(s + ';' for s in MANY_SQL[:n]), text=True, check=True, capture_output=True)
    pages = schema_tree(db)
    tree, ev, _ = run(db, '.tree', '1')
    # minisql's .tree 1 lists the same tree pages as dbstat, in the same order.
    assert [int(line.split()[1].rstrip(':')) for line in tree] == [p_['page'] for p_ in pages if p_['kind'] != 'overflow']
    _, tev, _ = run(db, '.tables')
    reads = [e for e in tev if e['op'] == 'read'][1:]
    assert sorted(e['offset'] // P + 1 for e in reads) == sorted(p_['page'] for p_ in pages)
    root = pages[0]
    leaves = [p_ for p_ in pages if p_['kind'] == 'leaf']
    spill = [p_['path'].split('+')[0].rsplit('/', 1)[0] + '/' for p_ in pages if p_['kind'] == 'overflow']  # '/01e/000+000000': leaf '/01e/', cell 0
    GROW.append({'n': n, 'root': root['kind'], 'rootcells': root['cells'], 'leaves': [p_['cells'] for p_ in leaves],
                 'leafpages': [p_['page'] for p_ in leaves], 'free': root['unused'],
                 'spillat': [i for i, p_ in enumerate(leaves) if p_['path'] in spill],
                 'overflow': sum(1 for p_ in pages if p_['kind'] == 'overflow'), 'pages': len(pages), 'bytes': os.path.getsize(db),
                 'sql': int(sqlite(db, "SELECT sum(length(sql)) FROM sqlite_schema"))})
assert GROW[0]['root'] == 'leaf' and GROW[-1]['root'] == 'internal' and GROW[-1]['overflow'] == 1 and GROW[-2]['overflow'] == 0
assert GROW[-1]['spillat'] and not GROW[-2]['spillat']
assert GROW[3]['rootcells'] == 0 and len(GROW[3]['leaves']) == 1 and GROW[4]['rootcells'] == 1 and len(GROW[4]['leaves']) == 2
assert next(g['n'] for g in GROW if g['root'] == 'internal') == FIRST_INTERIOR
MANY = schema_tree(MANY_DB)
MANY_S = len(MANY)
assert MANY_S == 33 and MANY[0]['kind'] == 'internal' and MANY[0]['cells'] == 30
assert GROW[-1]['leaves'][:-1] == [p_['cells'] for p_ in MANY if p_['kind'] == 'leaf'][:-1]  # ledger is the last row
# shrunk.db: sqlite3 left page 1 an interior page with no cells, above one leaf.
SHRUNK = schema_tree(os.path.join(FIX, 'shrunk.db'))
assert SHRUNK[0]['kind'] == 'internal' and SHRUNK[0]['cells'] == 0 and len(SHRUNK) == 2
print('vet.db pages', [(p_['page'], p_['table'], p_['kind']) for p_ in PAGES])
print('slots', SLOTS)
print('grow', [(g['n'], g['root'], g['rootcells'], len(g['leaves']), g['overflow']) for g in GROW])


# ================================================================= SVG helpers
class Svg:
    def __init__(self, w, h, title, desc=''):
        self.w, self.h = w, h
        self.o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
                  f'font-family="\'DM Sans\', system-ui, sans-serif" font-size="12" fill="{MUTED}">', f'<title>{esc(title)}</title>']
        if desc:
            self.o.append(f'<desc>{esc(desc)}</desc>')

    def add(self, s):
        self.o.append(s)

    def text(self, x, y, t, anchor='start', fill=MUTED, size=None, weight=None, mono=False, id=None, extra=''):
        a = f' id="{id}"' if id else ''
        a += f' font-size="{size}"' if size else ''
        a += f' font-weight="{weight}"' if weight else ''
        a += f' font-family="{MONO}"' if mono else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" fill="{fill}"{a}{extra}>{esc(t)}</text>')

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


def esc(t):
    return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


LABEL, TITLE = 13, 15  # font sizes in viewBox units: 13 is about 10 px on a 375 px phone
HATCH = '<pattern id="{id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="#9aa59b" stroke-width="2"/></pattern>'
ARROW = '<marker id="{id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="{fill}"/></marker>'
KIND_FILL = {'schema': SOFT['straw'], 'pets': SOFT['blue'], 'other': SOFT['teal'], 'index': SOFT['plum']}

SCHEMA_BYTES = {'vet': int(sqlite(VET_DB, "SELECT sum(payload) FROM dbstat WHERE name = 'sqlite_schema'")),
                'many': int(sqlite(MANY_DB, "SELECT sum(payload) FROM dbstat WHERE name = 'sqlite_schema'")),
                'many_rows': int(sqlite(MANY_DB, "SELECT count(*) FROM sqlite_schema"))}
assert SCHEMA_BYTES['vet'] == 660 and SCHEMA_BYTES['many_rows'] == 502


# ================================================================= 1. where: where does pets start?
WG_X, WG_W, WG_DX, WG_Y, WG_H, WG_DY = 8, 92, 97, 56, 50, 56


def short_kind(p_):
    if p_['page'] == 1:
        return 'schema'
    if p_['kind'] == 'overflow':
        return 'overflow'
    if p_['type'] == 0x05:
        return 'interior'
    if p_['type'] == 0x0a:
        return f'index · {p_["cells"]}'
    return f'leaf · {p_["cells"]}'


def where_steps(method):
    steps = []
    pets_pages = [n for n in range(1, M_PAGES + 1) if OWNER[n][0] == 'pets' and OWNER[n][1] != 'overflow']
    if method == 'scan':
        for p_ in PAGES[1:]:
            n = p_['page']
            if p_['kind'] == 'overflow':
                text = f'Page {n}: no page header at all, just bytes: part of a photo, the rest of a row that did not fit its leaf (Lesson 3). Whose? It does not say.'
            elif p_['type'] == 0x05:
                text = f'Page {n}: an interior page. It holds {p_["cells"] + 1} page numbers and no rows. It is the top of some table’s tree, but which table? Nothing on the page says.'
            elif p_['type'] == 0x0a:
                text = f'Page {n}: a page of type 0x0a, an index, {p_["cells"]} entries of two numbers each. An index on which table? It does not say.'
            else:
                text = f'Page {n}: a leaf with {p_["cells"]} row{"s" if p_["cells"] != 1 else ""}. The first is {p_["row"]}. '
                text += {'pets': 'They look like pets, but the page never says so.', 'owners': 'People and phone numbers: owners? The page does not name its table.',
                         'visits': 'Numbers, days and reasons. Which table is this?', 'sqlite_sequence': 'One row, a name and a number. Which table is this?'}[p_['table']]
            steps.append({'read': n, 'text': text})
        steps.append({'read': None, 'text': f'{M_PAGES - 1} page reads, every page but page 1, and not one page names its table. Rows that look like pets are no proof, and the top of a tree does not say whose tree it is. On a big file this costs a read of every page, and still guesses.'})
    elif method == 'header':
        steps.append({'read': 0, 'header': 1, 'text': 'Read the 100-byte file header at the start of page 1 (Lesson 1). Every byte has a job: the page size, the page count, the encoding… Bytes 72 to 91 are reserved for future use: 20 bytes, all zero.'})
        steps.append({'read': 0, 'header': 2, 'text': f'Could a list of tables fit there? vet.db’s schema is {SCHEMA_BYTES["vet"]} bytes of names and CREATE statements; many.db’s, with {SCHEMA_BYTES["many_rows"]} tables, is {num(SCHEMA_BYTES["many"])} bytes. A fixed place cannot hold a list that grows.'})
        steps.append({'read': 0, 'header': 3, 'text': 'Two header fields do concern the schema: the schema cookie at byte 40, a counter that goes up whenever the schema changes, so a program can tell that its copy is out of date, and the schema format at byte 44. The list itself must be somewhere it can grow: in pages.'})
    else:
        rows = ', '.join(f'{r["name"]} → {r["root"]}' for r in SCHEMA)
        steps.append({'read': 1, 'list': 1, 'text': f'Read page 1, after its 100-byte header. It is a leaf of a table, sqlite_schema, with one row per table, index, view and trigger: {rows}.'})
        steps.append({'read': 2, 'list': 1, 'pick': 0, 'text': f'The row for pets says its root page is 2. Read page 2: an interior page whose {PAGES[1]["cells"] + 1} children are pages {", ".join(str(n) for n in pets_pages[1:])}.'})
        steps.append({'read': 'leaves', 'list': 1, 'pick': 0, 'text': f'Read the 8 leaves, and .count pets has its answer, 1,600. Page reads: page 1, then the 9 pages of the tree, exactly what minisql’s trace shows. One read found where pets starts. A bigger schema takes more pages: many.db’s takes {MANY_S}, each read once.'})
    return steps


WHERE = {m: where_steps(m) for m in ('scan', 'header', 'page1')}
assert len(WHERE['scan']) == M_PAGES


def where_svg():
    s = Svg(400, 384, 'vet.db, page by page: where does table pets start?',
            f'The {M_PAGES} pages of vet.db in file order, not yet read. Page 1 starts with the 100-byte file header. Below, a panel for what the page just read holds.')
    s.add('<defs>' + HATCH.format(id='where-hatch') + '</defs>')
    s.text(8, 20, f'vet.db: {M_PAGES} pages of {num(P)} bytes', fill=INK, size=TITLE, weight=600)
    s.text(8, 44, 'Where does table pets start?', size=LABEL, fill=INK)
    s.text(392, 44, 'page reads: 0', anchor='end', size=LABEL, fill=INK, weight=600, id='where-reads')
    for n in range(1, M_PAGES + 1):
        x = WG_X + (n - 1) % 4 * WG_DX
        y = WG_Y + (n - 1) // 4 * WG_DY
        s.rect(x, y, WG_W, WG_H, fill=GREY, stroke=MUTED, sw=1, rx=3, id=f'where-p{n}')
        s.text(x + WG_W / 2, y + 19, f'page {n}', anchor='middle', size=LABEL, fill=INK, weight=600)
        s.text(x + WG_W / 2, y + 39, short_kind(PAGES[n - 1]), anchor='middle', size=LABEL, fill=INK, id=f'where-k{n}', extra=' opacity="0"')
    s.add('<g id="where-panel"></g>')
    s.text(8, 300, 'Pick a way to look, then Play or Step.', size=LABEL, id='where-foot')
    return s


where = where_svg()
where.save('where.svg')

# ================================================================= 2. page1: the schema table on page 1
ST_X, ST_W, ST_Y, ST_ROW, ST_GAP, ST_PER = 20, 360, 32, 14, 5, 512
PAGE1_ROWS = [0, 2, 4, 5]  # pets, visits, visits_pet, checkups


def strip_rects(a, b):
    rects = []
    while a < b:
        row, col = divmod(a, ST_PER)
        end = min(b, (row + 1) * ST_PER)
        rects.append((ST_X + col * ST_W / ST_PER, ST_Y + row * (ST_ROW + ST_GAP), (end - a) * ST_W / ST_PER, ST_ROW))
        a = end
    return rects


def cell_parts(i):
    """The steps that decode schema row i: byte ranges in page 1, the bytes, and what they say."""
    c = CELLS[i]
    at = c['at']
    parts = [{'lo': 108 + 2 * i, 'hi': 110 + 2 * i, 'what': f'cell pointer {i}', 'line': f'= {num(at)}: the cell starts at byte {num(at)}'}]
    parts.append({'lo': at, 'hi': at + c['Llen'] + c['rowlen'], 'what': 'payload size, rowid',
                  'line': f'payload {c["L"]} bytes, rowid {c["rowid"]}'})
    types = [t for (_, _, t) in c['types']]
    parts.append({'lo': at + c['Llen'] + c['rowlen'], 'hi': at + c['Llen'] + c['rowlen'] + c['hsize'], 'what': 'record header',
                  'line': f'header {c["hsize"]} bytes; serial types {" ".join(str(t) for t in types)}'})
    for k, (lo, hi, t, kind, value) in enumerate(c['vals']):
        shown = repr(value) if isinstance(value, str) else str(value)
        shown = "'" + value + "'" if isinstance(value, str) else str(value)
        parts.append({'lo': lo, 'hi': hi, 'what': COLS[k], 'col': k, 'value': shown,
                      'type': t, 'kind': kind, 'size': hi - lo})
    for p_ in parts:
        p_['bytes'] = hexes(P1[p_['lo']:p_['hi']]) if p_['hi'] - p_['lo'] <= 12 else hexes(P1[p_['lo']:p_['lo'] + 11]) + ' …'
    return parts


PAGE1 = [{'row': SCHEMA[i]['name'], 'rowid': SCHEMA[i]['rowid'], 'type': SCHEMA[i]['type'], 'root': SCHEMA[i]['root'],
          'parts': cell_parts(i), 'at': CELLS[i]['at'], 'end': CELLS[i]['end']} for i in PAGE1_ROWS]
assert PAGE1[0]['parts'][3]['bytes'] == '74 61 62 6c 65' and PAGE1[0]['parts'][6]['value'] == '2'


def page1_svg():
    s = Svg(400, 404, 'Page 1 of vet.db: the file header, then a b-tree page that holds the schema',
            f'Page 1 of vet.db drawn as 8 rows of 512 bytes: the 100-byte file header, the 8-byte page header at byte 100, '
            f'{NCELL} cell pointers ({2 * NCELL} bytes), {num(CONTENT - PTR_END)} free bytes, then {NCELL} cells from byte {num(CONTENT)} '
            f'to the end of the usable space, one per schema row, and {R} reserved bytes.')
    s.add('<defs>' + HATCH.format(id='p1-hatch') + '</defs>')
    s.text(20, 20, f'Page 1 of vet.db: {num(P)} bytes, 512 per row', fill=INK, size=TITLE, weight=600)
    for row in range(P // ST_PER):
        s.rect(ST_X, ST_Y + row * (ST_ROW + ST_GAP), ST_W, ST_ROW, fill=PAPER, stroke=RULE, sw=0.8)
    for x, y, w, h in strip_rects(0, 100):
        s.rect(x, y, w, h, fill='#e6dca2')
    for x, y, w, h in strip_rects(100, 108):
        s.rect(x, y, w, h, fill=GOAL)
    for x, y, w, h in strip_rects(108, PTR_END):
        s.rect(x, y, w, h, fill='#8fa8d6')
    for i, c in enumerate(sorted(CELLS, key=lambda c: c['at'])):
        for x, y, w, h in strip_rects(c['at'], c['end']):
            s.rect(x, y, w, h, fill=SOFT['plum'] if i % 2 else '#d9bfd2')
    for x, y, w, h in strip_rects(U, P):
        s.rect(x, y, w, h, fill='url(#p1-hatch)')
    s.add(f'<g id="p1-mark" fill="none" stroke="{INK}" stroke-width="1.6" opacity="0"></g>')
    s.add(f'<path id="p1-arrow" d="" fill="none" stroke="{RUST}" stroke-width="1.6" opacity="0"/>')
    keys = [('#e6dca2', 'file header 100 B'), (GOAL, 'page header 8 B'), ('#8fa8d6', f'pointers {2 * NCELL} B'),
            ('#d9bfd2', f'{NCELL} cells {num(U - CONTENT)} B'), (PAPER, f'free {num(CONTENT - PTR_END)} B'), ('url(#p1-hatch)', f'reserved {R} B')]
    for i, (fill, label) in enumerate(keys):
        x, y = [20, 150, 270, 20, 150, 270][i], [200, 200, 200, 220, 220, 220][i]
        s.rect(x, y - 10, 11, 11, fill=fill, stroke=MUTED, sw=0.6)
        s.text(x + 15, y, label, size=LABEL, fill=INK)
    s.text(20, 246, 'Step reads page 1 from the top, then one row.', size=LABEL, fill=INK, id='p1-what')
    for i in range(12):
        x = 20 + i * 30
        s.rect(x, 254, 28, 22, fill='none', rx=3, id=f'p1-b{i}')
        s.text(x + 14, 270, '', anchor='middle', size=LABEL, mono=True, fill=INK, id=f'p1-bt{i}')
    s.text(20, 296, '', size=LABEL, fill=INK, id='p1-line')
    for k, col in enumerate(COLS):
        y = 322 + k * 19
        s.text(20, y, col, size=LABEL, fill=INK, weight=600, id=f'p1-c{k}', extra=' opacity="0.35"')
        s.text(96, y, '', size=LABEL, mono=True, fill=GOAL, id=f'p1-v{k}')
    return s


page1 = page1_svg()
page1.save('page1.svg')

# ================================================================= 3. roots: each row's root page
RT_X, RT_W, RT_Y, RT_H, RT_DY = 8, 176, 44, 28, 34
TREE_X, TREE_W = 232, 160
PETS_LEAVES = [n for n in range(3, 13) if OWNER[n] == ('pets', 'leaf')]
assert PETS_LEAVES == [3, 4, 5, 6, 9, 10, 11, 12]
TREES = {}  # root page -> (x, y, w, h) of the box an arrow points at
y = RT_Y
for r in SCHEMA:
    if r['root'] == 0:
        continue
    TREES[r['root']] = (TREE_X, y, TREE_W, 24)
    y += 52 if r['name'] == 'pets' else 32
ROOT_INFO = {
    'pets': f'a table b-tree of 9 pages: page 2, an interior page, above 8 leaves (pages {", ".join(map(str, PETS_LEAVES))}) and the 2 overflow pages of the photo. Lesson 3 walked it as .count 2.',
    'owners': f'one leaf, page 13, with {PAGES[12]["cells"]} rows. A tree can be a single page.',
    'visits': f'one leaf, page 14, with {PAGES[13]["cells"]} rows.',
    'sqlite_sequence': 'a table SQLite made itself, because visits says AUTOINCREMENT: one row, (\'visits\', 60), the largest id handed out so far.',
    'visits_pet': f'an index b-tree (page type 0x0a): {PAGES[15]["cells"]} entries of (pet, rowid), kept in order of pet. Lesson 8 reads it.',
    'checkups': 'a view is a stored SELECT with no rows of its own, so it has no b-tree. Its sql column is all there is.',
    'forget_pet': 'a trigger is stored SQL that runs after a DELETE on pets (its tbl_name is pets). No b-tree either.',
}


def roots_svg():
    s = Svg(400, 296, 'The seven rows of vet.db\'s schema, and the trees their root pages point to',
            'Left, the rows of sqlite_schema on page 1, in rowid order: type, name and root page. Right, the b-trees of pets (page 2 above 8 leaves), '
            'owners (page 13), visits (page 14), sqlite_sequence (page 15) and the index visits_pet (page 16). The view and the trigger have root page 0.')
    s.add('<defs>' + ARROW.format(id='roots-arrow', fill=GOAL) + '</defs>')
    s.text(8, 20, 'sqlite_schema on page 1', fill=INK, size=TITLE, weight=600)
    s.text(TREE_X, 20, 'b-trees', fill=INK, size=TITLE, weight=600)
    for i, r in enumerate(SCHEMA):
        y = RT_Y + i * RT_DY
        s.rect(RT_X, y, RT_W, RT_H, fill=PAPER, stroke=RULE, rx=3, id=f'roots-r{i}')
        s.text(RT_X + 6, y + 19, f'{r["type"]} {r["name"]}', size=LABEL, fill=INK)
        s.text(RT_X + RT_W - 6, y + 19, str(r['root']), anchor='end', size=LABEL, fill=RUST if r['root'] == 0 else GOAL, mono=True, weight=600)
    for r in SCHEMA:
        if r['root'] == 0:
            continue
        x, y, w, h = TREES[r['root']]
        fill = SOFT['plum'] if r['type'] == 'index' else SOFT['blue']
        s.rect(x, y, w, h, fill=fill, stroke=MUTED, rx=3, id=f'roots-t{r["root"]}', extra=' opacity="0.45"')
        label = f'page {r["root"]} · {"interior" if r["name"] == "pets" else ("index leaf" if r["type"] == "index" else "leaf")}'
        s.text(x + w / 2, y + 17, label, anchor='middle', size=LABEL, fill=INK)
        if r['name'] == 'pets':
            for j, n in enumerate(PETS_LEAVES):
                s.rect(x + j * 20, y + 28, 17, 17, fill=SOFT['blue'], stroke=MUTED, sw=0.8, rx=2, id=f'roots-leaf{j}', extra=' opacity="0.45"')
    s.add(f'<g id="roots-arrows" fill="none" stroke="{GOAL}" stroke-width="1.8"></g>')
    s.text(8, 290, 'Step through the rows.', size=LABEL, id='roots-foot')
    return s


roots = roots_svg()
roots.save('roots.svg')

# ================================================================= 4. lookup: linear search or hash table
LK_ROW_Y, LK_ROW_H, LK_ROW_DY = 52, 24, 28
LK_SLOT_X, LK_SLOT_Y, LK_SLOT_H = 232, 40, 17


def lookup_svg():
    s = Svg(400, 504, 'Finding a table by name in vet.db: a linear search over the rows, or a hash table of 16 slots',
            'Left, the 7 schema rows in rowid order. Right, the hash table minisql builds from them: 16 slots, 5 of them holding a table or view '
            f'name ({", ".join(f"slot {i}: {n}" for i, n in enumerate(SLOTS) if n)}). Below, the names compared so far, and how the two ways grow with E tables and views.')
    s.text(8, 20, 'Find a name in the schema', fill=INK, size=TITLE, weight=600)
    s.text(8, 42, 'rows, in rowid order', size=LABEL, fill=INK)
    for i, r in enumerate(SCHEMA):
        y = LK_ROW_Y + i * LK_ROW_DY
        s.rect(8, y, 200, LK_ROW_H, fill=PAPER, stroke=RULE, rx=3, id=f'lk-r{i}')
        s.text(14, y + 17, f'{r["rowid"]} {r["type"]} {r["name"]}', size=LABEL, fill=INK)
    s.text(LK_SLOT_X, 34, 'hash table, 16 slots', size=LABEL, fill=INK)
    for i, n in enumerate(SLOTS):
        y = LK_SLOT_Y + i * LK_SLOT_H
        s.rect(LK_SLOT_X, y, 160, LK_SLOT_H - 1, fill=SOFT['green'] if n else PAPER, stroke=RULE, sw=0.8, id=f'lk-s{i}')
        s.text(LK_SLOT_X + 20, y + 12.5, str(i), anchor='end', size=LABEL, fill=MUTED)
        s.text(LK_SLOT_X + 28, y + 12.5, n or '', size=LABEL, fill=INK)
    s.text(8, 326, '', size=LABEL, fill=INK, mono=True, id='lk-calc1')
    s.text(8, 346, '', size=LABEL, fill=INK, mono=True, id='lk-calc2')
    s.text(8, 372, 'names compared: 0', size=LABEL, fill=INK, weight=600, id='lk-count')
    s.text(392, 372, '', anchor='end', size=LABEL, fill=GOAL, weight=600, id='lk-result')
    s.line(8, 388, 392, 388, stroke=RULE)
    s.text(8, 410, '', size=LABEL, fill=INK, weight=600, id='lk-k')
    for j, (label, fill) in enumerate([('linear', '#d9bfd2'), ('hash', GOAL)]):
        y = 422 + j * 40
        s.text(8, y + 14, label, size=LABEL, fill=INK)
        s.rect(64, y + 2, 0, 16, fill=fill, rx=2, id=f'lk-bar{j}')
        s.text(64, y + 32, '', size=LABEL, fill=INK, id=f'lk-bt{j}')
    return s


lookup = lookup_svg()
lookup.save('lookup.svg')

# ================================================================= 5. grow: the schema as tables are added
GW_LEAF, GW_GAP, GW_PER = 21, 3, 16


def grow_svg():
    g0 = GROW[0]
    s = Svg(400, 300, 'The schema of many.db as tables are added: page 1 alone, then page 1 above its leaves',
            f'Replays the CREATE TABLE statements of many.db with sqlite3, {GROW[0]["n"]} to {GROW[-1]["n"]} tables. Up to {FIRST_INTERIOR - 1} tables the schema fits on page 1. '
            f'At {FIRST_INTERIOR}, page 1 becomes an interior page with no cells and one child; at {FIRST_SPLIT}, two children; with all {GROW[-1]["n"]}, '
            f'{GROW[-1]["rootcells"] + 1} leaves and one overflow page.')
    s.add('<defs>' + ARROW.format(id='grow-arrow', fill=MUTED) + '</defs>')
    s.text(8, 20, 'many.db: the schema as tables are added', fill=INK, size=TITLE, weight=600)
    s.text(8, 44, f'tables: {g0["n"]}', size=LABEL, fill=INK, weight=600, id='grow-n')
    s.text(392, 44, f'schema pages: {g0["pages"]}', anchor='end', size=LABEL, fill=INK, weight=600, id='grow-s')
    s.add('<g id="grow-tree"></g>')
    s.text(8, 290, '', size=LABEL, id='grow-foot')
    return s


grow = grow_svg()
grow.save('grow.svg')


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


def script(name, about, data, body):
    lines = [f'// {line}' if line else '//' for line in about.strip().split('\n')]
    head = '\n'.join(lines) + '\n// Written by math-zen/tools/figures/building-sqlite-04-schema-table.py; do not edit by hand.\n'
    consts = ''.join(f'const {k} = {json.dumps(v, ensure_ascii=False)};\n' for k, v in data.items())
    open(os.path.join(out, f'{name}.js'), 'w').write(head + consts + PRELUDE + body)

EXTRA = r'''// The site's styles colour every SVG text muted; a text drawn here keeps its own colour inline.
const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };
'''

# ---------------------------------------------------------------- where.js
WHERE_PANEL = {'rows': [[r['name'], r['root']] for r in SCHEMA], 'pets': [n for n in range(2, 13) if OWNER[n] == ('pets', 'leaf') or n == 2]}
script('where', f'''
The movable version of where.svg: three ways to find where table pets starts in vet.db.
The pages, what each holds and the first row printed from each leaf come from vet.db (made by
the tagged make.sh) and from minisql at tag {TAG}; the last way replays the trace of
`.count pets`: page 1, then the 9 pages of the tree. Each step is one page read (the header
way reads only the 100-byte file header). Nothing moves until Play or Step; without
JavaScript the plain picture stays.''',
       {'SVG': where.markup(), 'WHERE': WHERE, 'PAGES': M_PAGES, 'PANEL': WHERE_PANEL,
        'GEO': {'x': WG_X, 'w': WG_W, 'dx': WG_DX, 'y': WG_Y, 'h': WG_H, 'dy': WG_DY}}, EXTRA + r'''
const METHODS = ['scan', 'header', 'page1'];
const INTRO = {
  scan: 'Read the pages that hold data, 2 to 16, one by one, and look for table pets. Press Play or Step.',
  header: 'Perhaps the file header, the first 100 bytes of page 1, lists the tables. Press Play or Step.',
  page1: 'Read page 1, after its 100-byte header. Press Play or Step.',
};
function mount(img) {
  const figure = html('figure', 'live where-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The pages of vet.db, and the pages read while looking for where table pets starts.');
  const q = (id) => view.getElementById(id);
  const how = choices('Look', ['Read every page', 'Look in the header', 'Read page 1']);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, how.options, ui.bar, say);
  let m = 0;
  const steps = () => WHERE[METHODS[m]];
  const panel = q('where-panel');

  function render(at, t) {
    how.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === m)));
    const method = METHODS[m];
    const list = steps();
    const now = at > 0 ? list[at - 1] : null;
    const read = new Set();
    for (const st of list.slice(0, at)) {
      if (st.read === 'leaves') PANEL.pets.forEach((n) => read.add(n));
      else if (st.read) read.add(st.read);
    }
    const pets = method === 'page1' && at >= 2;
    for (let n = 1; n <= PAGES; n++) {
      const box = q(`where-p${n}`);
      const current = now && (now.read === n || (now.read === 'leaves' && PANEL.pets.includes(n) && n !== 2));
      const header = method === 'header' && at > 0 && n === 1;
      box.setAttribute('fill', n === 1 && (read.has(1) || header) ? '#f1edd2' : pets && PANEL.pets.includes(n) && read.has(n) ? '#e2e8f3' : read.has(n) ? '#ffffff' : '#f2f4ee');
      box.setAttribute('stroke', current || header ? (method === 'scan' ? '#b2573f' : '#2d6a4f') : read.has(n) ? '#26392f' : '#5d6b60');
      box.setAttribute('stroke-width', current || header ? 2.6 : read.has(n) ? 1.4 : 1);
      box.setAttribute('opacity', at === 0 || read.has(n) || header ? 1 : 0.55);
      q(`where-k${n}`).setAttribute('opacity', read.has(n) ? (now && now.read === n ? ease(t) : 1) : 0);
    }
    const pageReads = list.slice(0, at).reduce((sum, st) => sum + (st.read === 'leaves' ? PANEL.pets.length - 1 : st.read ? 1 : 0), 0);
    q('where-reads').textContent = method === 'header' && at > 0 ? 'page reads: 0, header only' : `page reads: ${pageReads}`;
    panel.replaceChildren();
    let foot = '';
    if (method === 'header' && at > 0) {
      // The 100 header bytes, two rows of 50: bytes 72-91 are reserved; 40-47 hold the schema cookie and format.
      for (let i = 0; i < 100; i++) {
        const x = 8 + (i % 50) * 7.68;
        const y = 312 + Math.floor(i / 50) * 18;
        const reserved = i >= 72 && i < 92;
        const schema = now.header === 3 && i >= 40 && i < 48;
        panel.append(svgEl('rect', { x, y, width: 6.6, height: 14, rx: 1, fill: schema ? '#b2573f' : reserved ? 'url(#where-hatch)' : '#cfe3d4', stroke: reserved ? '#9aa59b' : 'none', 'stroke-width': 0.6 }));
      }
      panel.append(svgText({ x: 8, y: 366, 'font-size': 13, fill: '#26392f' }, now.header === 3 ? 'bytes 40–47: schema cookie, schema format' : 'bytes 72–91: reserved, all zero'));
      foot = 'the file header, 100 bytes, 50 to a row';
    } else if (method === 'page1' && at > 0) {
      PANEL.rows.forEach(([name, root], i) => {
        const x = i < 4 ? 8 : 204;
        const y = 318 + (i % 4) * 18;
        const picked = now.pick === i;
        panel.append(svgText({ x, y, 'font-size': 13, fill: picked ? '#2d6a4f' : '#26392f', 'font-weight': picked ? 600 : 400 }, `${name} → ${root}`));
      });
      foot = 'page 1 holds the schema: each name, and its root page';
    } else if (method === 'scan' && now && now.read) {
      foot = `page ${now.read}: ${q(`where-k${now.read}`).textContent}`;
    } else if (method === 'scan' && at > 0) {
      foot = 'no page says which table it belongs to';
    }
    q('where-foot').textContent = foot || (at === 0 ? 'Pick a way to look, then Play or Step.' : '');
    const text = at === 0 ? INTRO[method] : now.text;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => steps().length + 1, render, dur: () => 400, gap: () => 1500, ui });
  how.buttons.forEach((b, i) => b.addEventListener('click', () => { m = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="where"]')) mount(img);
''')


# ---------------------------------------------------------------- page1.js
def page1_says(r):
    parts = r['parts']
    c = CELLS[SCHEMA.index(next(x for x in SCHEMA if x['name'] == r['row']))]
    i = PTRS.index(r['at'])
    says = [f'Page 1 of vet.db, all {num(P)} bytes. It starts with the file header; the rest is an ordinary b-tree page, laid out as in Lesson 3. Choose a row, then Play or Step.',
            'Bytes 0–99 are the file header of Lesson 1: the magic string “SQLite format 3”, the page size, the page count… Only page 1 has one, so its page header starts at byte 100, not 0.',
            f'Bytes 100–107, the page header: type 0d, a leaf of a table b-tree; {NCELL} cells; cell content from byte {num(CONTENT)}. A leaf, so all of vet.db’s schema is on this one page: {NCELL} rows.',
            f'Cell pointer {i}, bytes {108 + 2 * i}–{109 + 2 * i}: {parts[0]["bytes"]} = {num(r["at"])}. The row for {r["row"]} starts at byte {num(r["at"])}. Pointers are in rowid order, and the cells were written from the end backwards.',
            f'Like any cell of a table leaf, it starts with the payload size, {c["L"]} bytes, and the rowid, {c["rowid"]}, as varints.',
            f'Then the record of Lesson 2. Its header is {c["hsize"]} bytes: its own size, then one serial type per column: ' +
            ', '.join(f'{t} ({serial(t)[0] if t not in (8, 9) else "the integer " + str(t - 8)}' + (f', {serial(t)[1]} byte{"s" if serial(t)[1] != 1 else ""})' if t not in (8, 9) else ', no bytes)') for (_, _, t) in c['types']) + '.']
    expl = {
        'type': lambda v: f'type: {v}. One of table, index, view and trigger.',
        'name': lambda v: f'name: {v}, the name SQL uses for it.',
        'tbl_name': lambda v: {'table': 'tbl_name: the table the row belongs to. For a table, itself.', 'index': f'tbl_name: {v}, the table this index is on.',
                               'view': 'tbl_name: for a view, itself.', 'trigger': f'tbl_name: {v}, the table whose changes fire the trigger.'}[r['type']],
        'rootpage': lambda v: (f'rootpage: {v}, the page where the b-tree of {r["row"]} starts. ' + ('A one-byte integer (serial type 1).' if v != '0' else '')) if v != '0'
                    else 'rootpage: 0, serial type 8, the integer 0 kept in the type itself, with no bytes: a view has no b-tree.',
        'sql': lambda v: 'sql: the CREATE statement as it was written. It is the only place the file keeps the columns; sqlite3 parses it when it opens the file, minisql keeps the text (Lesson 6 parses it).',
    }
    for p_ in parts[3:]:
        says.append(expl[p_['what']](p_['value']))
    return says


for r in PAGE1:
    r['says'] = page1_says(r)
    assert len(r['says']) == 3 + len(r['parts'])

script('page1', f'''
The movable version of page1.svg: page 1 of vet.db, byte by byte.
Page 1 (made by the tagged make.sh) drawn as 8 rows of 512 bytes: the file header, the page
header at byte 100, the cell pointers, the free space, the cells (one per schema row) and the
reserved bytes. Step reads the headers, then follows one cell pointer and decodes that row,
column by column; the offsets, payload sizes and rowids are those of minisql's trace (tag
{TAG}), and the values those of sqlite3's sqlite_schema. Nothing moves until Play or Step;
without JavaScript the plain picture stays.''',
       {'SVG': page1.markup(), 'ROWS': PAGE1, 'HDR': list(HDR), 'FILEHDR': list(P1[:12]), 'P': P,
        'GEOM': {'x': ST_X, 'w': ST_W, 'y': ST_Y, 'row': ST_ROW, 'gap': ST_GAP, 'per': ST_PER}}, EXTRA + r'''
function rects(a, b) {
  const out = [];
  while (a < b) {
    const row = Math.floor(a / GEOM.per);
    const end = Math.min(b, (row + 1) * GEOM.per);
    out.push([GEOM.x + (a % GEOM.per) * GEOM.w / GEOM.per, GEOM.y + row * (GEOM.row + GEOM.gap), (end - a) * GEOM.w / GEOM.per, GEOM.row]);
    a = end;
  }
  return out;
}
const hex2 = (b) => b.toString(16).padStart(2, '0');
const COLS = ['type', 'name', 'tbl_name', 'rootpage', 'sql'];
function mount(img) {
  const figure = html('figure', 'live page1-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Page 1 of vet.db byte by byte: the file header, the page header, and one schema row decoded column by column.');
  const q = (id) => view.getElementById(id);
  const pick = choices('Row', ROWS.map((r) => r.row));
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);
  let ri = 0;
  const mark = q('p1-mark');
  const arrow = q('p1-arrow');
  const centre = (a, b) => { const [x, y, w, h] = rects(a, b)[0]; return [x + w / 2, y + h / 2]; };

  function render(at, t) {
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === ri)));
    const r = ROWS[ri];
    mark.replaceChildren();
    let lo = 0, hi = 0, bytes = [], what = 'Step reads page 1 from the top, then one row.', line = '';
    if (at === 1) { lo = 0; hi = 100; bytes = FILEHDR.map(hex2).concat(['…']); what = 'bytes 0–99: the file header'; line = '“SQLite format 3”, page size, page count, …'; }
    else if (at === 2) { lo = 100; hi = 108; bytes = HDR.map(hex2); what = 'bytes 100–107: the page header'; line = `type 0d: table leaf · ${HDR[4]} cells · content at ${num(HDR[5] * 256 + HDR[6])}`; }
    else if (at >= 3) {
      const p = r.parts[at - 3];
      lo = p.lo; hi = p.hi; bytes = p.bytes.split(' ');
      what = `bytes ${num(p.lo)}–${num(p.hi - 1)}: ${p.what}`;
      line = p.line ?? (p.size ? `serial type ${p.type}: ${p.kind}, ${p.size} byte${p.size === 1 ? '' : 's'}` : `serial type ${p.type}: no bytes`);
    }
    if (at >= 1 && hi > lo) for (const x of rects(lo, hi)) mark.append(svgEl('rect', { x: x[0] - 1, y: x[1] - 1.5, width: x[2] + 2, height: x[3] + 3 }));
    mark.setAttribute('opacity', at >= 1 && hi > lo ? 1 : 0);
    // At the cell pointer, an arrow from the pointer to its cell.
    if (at === 3) {
      const p = r.parts[0];
      const [x1, y1] = centre(p.lo, p.hi);
      const [x2, y2] = centre(r.at, Math.min(r.end, (Math.floor(r.at / GEOM.per) + 1) * GEOM.per));
      const len = Math.hypot(x2 - x1, y2 - y1) + 1;
      arrow.setAttribute('d', `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`);
      arrow.setAttribute('stroke-dasharray', `${len}`);
      arrow.setAttribute('stroke-dashoffset', `${len * (1 - (t < 1 ? ease(t) : 1))}`);
    }
    arrow.setAttribute('opacity', at === 3 ? 1 : 0);
    for (let i = 0; i < 12; i++) {
      const b = bytes[i] ?? '';
      q(`p1-b${i}`).setAttribute('fill', b && b !== '…' ? '#e5efe6' : 'none');
      q(`p1-b${i}`).setAttribute('stroke', b && b !== '…' ? '#d3d9c6' : 'none');
      q(`p1-bt${i}`).textContent = b;
    }
    q('p1-what').textContent = what;
    q('p1-line').textContent = line;
    COLS.forEach((c, k) => {
      const p = r.parts[3 + k];
      const shown = at >= 6 + k;
      let v = shown ? p.value : '';
      if (v.length > 38) v = v.slice(0, 37) + '…';
      q(`p1-v${k}`).textContent = v;
      q(`p1-c${k}`).setAttribute('opacity', shown ? 1 : 0.35);
    });
    const text = r.says[at];
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => ROWS[ri].says.length, render, dur: (at) => (at === 3 ? 600 : 0), gap: () => 1700, ui });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { ri = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="page1"]')) mount(img);
''')

# ---------------------------------------------------------------- roots.js
ROOTS = [{'name': r['name'], 'type': r['type'], 'root': r['root'], 'tbl': r['tbl'],
          'text': f'Row {r["rowid"]}, {r["type"]} {r["name"]}, root page {r["root"]}: ' + ROOT_INFO[r['name']]} for r in SCHEMA]
script('roots', f'''
The movable version of roots.svg: the root page of each schema row of vet.db.
The rows (type, name, root page) are those minisql reads from page 1 (tag {TAG}, its trace's
"entry" events), checked against sqlite3; the pages of each tree come from dbstat. Each step
draws the arrow from one row to the page where its b-tree starts. Nothing moves until Play
or Step; without JavaScript the plain picture stays.''',
       {'SVG': roots.markup(), 'ROOTS': ROOTS, 'TREES': {str(k): v for k, v in TREES.items()},
        'GEO': {'x': RT_X, 'w': RT_W, 'y': RT_Y, 'h': RT_H, 'dy': RT_DY}, 'NLEAF': len(PETS_LEAVES)}, EXTRA + r'''
function mount(img) {
  const figure = html('figure', 'live roots-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The rows of the schema of vet.db, each with an arrow from its root page number to its b-tree.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const arrows = q('roots-arrows');
  const last = ROOTS.length + 1;

  function render(at, t) {
    arrows.replaceChildren();
    ROOTS.forEach((r, i) => {
      const box = q(`roots-r${i}`);
      const current = at === i + 1;
      box.setAttribute('stroke', current ? '#2d6a4f' : '#d3d9c6');
      box.setAttribute('stroke-width', current ? 2.2 : 1);
      const shown = at > i;
      if (r.root) {
        q(`roots-t${r.root}`).setAttribute('opacity', shown ? (current ? 0.45 + 0.55 * ease(t) : 1) : 0.45);
        if (r.name === 'pets') for (let j = 0; j < NLEAF; j++) q(`roots-leaf${j}`).setAttribute('opacity', shown ? 1 : 0.45);
        if (shown) {
          const [x, y, w, h] = TREES[String(r.root)];
          const y1 = GEO.y + i * GEO.dy + GEO.h / 2;
          const y2 = y + h / 2;
          const x1 = GEO.x + GEO.w + 2;
          const path = svgEl('path', { d: `M${x1} ${y1} C${x1 + 26} ${y1} ${x - 28} ${y2} ${x - 3} ${y2}`, 'marker-end': 'url(#roots-arrow)', opacity: current ? ease(t) : 1 });
          arrows.append(path);
        }
      } else if (shown) {
        const y = GEO.y + i * GEO.dy + GEO.h / 2 + 4;
        arrows.append(svgText({ x: GEO.x + GEO.w + 8, y, 'font-size': 13, fill: '#b2573f', stroke: 'none', opacity: current ? ease(t) : 1 }, 'no b-tree'));
      }
    });
    q('roots-foot').textContent = at === 0 ? 'Step through the rows.' : at === last ? 'page 1, the schema’s own root, is named in no row' : '';
    let text;
    if (at === 0) text = 'The 7 rows of vet.db’s schema, as minisql reads them from page 1. Each has a root page: where its b-tree starts. Press Play or Step.';
    else if (at === last) text = 'Five rows point to five b-trees. The view and the trigger have none. And the schema’s own tree is in no row: its root is page 1 because the file format says so, which is how a reader can start.';
    else text = ROOTS[at - 1].text;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count: last + 1, render, dur: () => 500, gap: () => 2200, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="roots"]')) mount(img);
''')

# ---------------------------------------------------------------- lookup.js
script('lookup', f'''
The movable version of lookup.svg: finding a table by name in vet.db.
The rows and the hash table are those minisql builds at tag {TAG}: SQLite's strHash (each byte
with bit 0x20 cleared, then a multiplication by 2654435761), 16 slots, linear probing. For each
name, the first slot and the number of names compared are those of minisql's trace ("find"
events of `.count NAME`), checked against this script's own copy of the hash. The linear
search compares the rows in rowid order. The slider shows minisql/bench/results.csv: 10,000
lookups among E table names inside one process, by each way. Nothing moves until Play or Step; without
JavaScript the plain picture stays.''',
       {'SVG': lookup.markup(), 'ROWS': [[r['type'], r['name']] for r in SCHEMA], 'SLOTS': SLOTS, 'ASK': ASK, 'LOOK': LOOK, 'SLIDE': SLIDE,
        'GEO': {'rowY': LK_ROW_Y, 'rowDY': LK_ROW_DY, 'slotY': LK_SLOT_Y, 'slotH': LK_SLOT_H}}, EXTRA + r'''
const fold = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
function mount(img) {
  const figure = html('figure', 'live lookup-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Looking up a table name in the schema of vet.db, row by row or with a hash table.');
  const q = (id) => view.getElementById(id);
  const names = choices('Name', ASK);
  const ways = choices('Way', ['Linear search', 'Hash table']);
  const slider = html('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(SLIDE.length - 1);
  slider.value = '0';
  slider.setAttribute('aria-label', 'Number of tables E: 10, 100, 1,000 or 10,000');
  const label = html('label', null, 'E');
  const ui = controls([label, slider]);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, names.options, ways.options, ui.bar, say);
  ways.options.firstChild.style.marginTop = '0';
  let ni = 0, wi = 0;
  const look = () => LOOK[ASK[ni]];
  // The slots a hash lookup visits: from the first slot, every taken one it compares, then the empty one or the match.
  const probes = () => { const l = look(); return Array.from({ length: l.compared }, (_, j) => (l.slot + j) % SLOTS.length); };
  const count = () => (wi === 0 ? look().linear + 2 : 3 + look().compared + 1);

  function drawSlide() {
    const s = SLIDE[Number(slider.value)];
    q('lk-k').textContent = `E = ${num(s.k)} tables, 10,000 lookups · bars: log scale`;
    const scale = (c) => 320 * Math.log10(1 + c) / Math.log10(1 + SLIDE[SLIDE.length - 1].linear_compared);
    [['linear', 0], ['hash', 1]].forEach(([h, j]) => {
      q(`lk-bar${j}`).setAttribute('width', Math.max(2, scale(s[`${h}_compared`])).toFixed(1));
      q(`lk-bt${j}`).textContent = `${s[`${h}_compared`].toLocaleString('en-US', { maximumFractionDigits: 2 })} names compared · ${s[`${h}_ms`]} ms in all`;
    });
  }

  function render(at, t) {
    names.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === ni)));
    ways.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === wi)));
    const l = look();
    const name = ASK[ni];
    const end = count() - 1;
    let compared = 0, row = -1, slot = -1, calc1 = '', calc2 = '', result = '', text = '';
    if (wi === 0) {
      compared = Math.min(at, l.linear);
      row = at >= 1 && at <= l.linear ? at - 1 : -1;
      if (at === 0) text = `Look for “${name}” row by row, in rowid order, comparing names without regard to the case of ASCII letters. Press Play or Step.`;
      else if (at <= l.linear) {
        const [type, rn] = ROWS[at - 1];
        const same = fold(rn) === fold(name);
        text = `Row ${at}: ${type} ${rn}. ` + (same && (type === 'table' || type === 'view') ? `The same name: found, after ${at} comparison${at === 1 ? '' : 's'}.` : same ? `The same name, but a ${type}, not a table: go on.` : 'Not it: the next row.');
      } else text = l.found ? '' : `No table or view is called “${name}”: all ${ROWS.length} rows compared, as many as the schema has. With E rows, a name that is missing costs E comparisons, and one that is there E/2 on average.`;
    } else {
      const ps = probes();
      if (at === 1) { calc1 = `“${name}”: ${l.bytes}`; calc2 = `& df: ${l.folded}`; }
      if (at >= 2) { calc1 = `h = 0x${l.hash}`; calc2 = `h mod 16 = ${l.slot}`; }
      const k = at - 2;
      compared = Math.max(0, Math.min(k, l.compared));
      slot = at === 2 ? l.slot : k >= 1 && k <= l.compared ? ps[k - 1] : -1;
      if (at === 0) text = `Look for “${name}” in the hash table: work out a slot from the name, and look only there. Press Play or Step.`;
      else if (at === 1) text = `Each byte of “${name}” loses bit 0x20 (AND with df), the only bit in which a lower-case ASCII letter differs from its capital, so “${fold(name)}” and “${name.toUpperCase()}” become the same bytes.`;
      else if (at === 2) text = `Hash those bytes as SQLite does: h = (h + byte) × 2654435761 for each byte, in 32 bits. The slot is h modulo the 16 slots: ${l.slot}. ` + (SLOTS[l.slot] ? `It holds ${SLOTS[l.slot]}.` : 'It is empty.');
      else if (k >= 1 && k <= l.compared) {
        const s = ps[k - 1];
        const same = fold(SLOTS[s]) === fold(name);
        text = `Compare “${name}” with ${SLOTS[s]}: ` + (same ? `the same name, whatever the case. Found, after ${k} comparison${k === 1 ? '' : 's'}.` : `another name that landed here. Try the next slot, ${(s + 1) % SLOTS.length}.`);
        if (!same && k === l.compared) text += ` It is empty: the name is not in the table.`;
      } else text = '';
    }
    if (at === end) {
      result = l.found ? `${l.found}: root page ${l.root}` : 'no such table';
      const out = l.out.replace('error: ', '');
      text = (text ? text + ' ' : '') + (l.found
        ? (l.type === 'view' ? `minisql: “${out}”.` : `.count ${name} then walks the tree from page ${l.root}: ${num(Number(out))} rows.`)
        : `minisql says “${out}”, as sqlite3 does.` + (name === 'forget_pet' ? ' forget_pet is a trigger: triggers are not in the table of names, as in SQLite.' : ''));
    }
    ROWS.forEach((_, i) => {
      q(`lk-r${i}`).setAttribute('stroke', i === row ? '#b2573f' : '#d3d9c6');
      q(`lk-r${i}`).setAttribute('stroke-width', i === row ? 2.2 : 1);
      q(`lk-r${i}`).setAttribute('fill', wi === 0 && i < compared && i !== row ? '#f2f4ee' : '#ffffff');
    });
    SLOTS.forEach((n, i) => {
      q(`lk-s${i}`).setAttribute('stroke', i === slot ? '#b2573f' : '#d3d9c6');
      q(`lk-s${i}`).setAttribute('stroke-width', i === slot ? 2.2 : 0.8);
    });
    q('lk-calc1').textContent = calc1;
    q('lk-calc2').textContent = calc2;
    q('lk-count').textContent = `names compared: ${compared}`;
    q('lk-result').textContent = result;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count, render, dur: () => 300, gap: () => 1500, ui });
  names.buttons.forEach((b, i) => b.addEventListener('click', () => { ni = i; run.jump(0); }));
  ways.buttons.forEach((b, i) => b.addEventListener('click', () => { wi = i; run.jump(0); }));
  slider.addEventListener('input', drawSlide);
  drawSlide();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="lookup"]')) mount(img);
''')


# ---------------------------------------------------------------- grow.js
def grow_says(g, prev):
    room = U - 100 - 8
    if g['root'] == 'leaf':
        used = room - g['free']
        t = f'{g["n"]} table{"s" if g["n"] != 1 else ""}: page 1 is a leaf holding {g["n"]} schema row{"s" if g["n"] != 1 else ""}, {num(used)} of its {num(room)} bytes after the headers.'
        if g['n'] == FIRST_INTERIOR - 1:
            t += f' It is nearly full: the next CREATE TABLE will not fit.'
        return t
    if g['rootcells'] == 0:
        return (f'{g["n"]} tables: the rows no longer fit page 1. SQLite moves them all to a new page, {g["leafpages"][0]}, and page 1 becomes an '
                f'interior page with no cells and one child, its right-most child. They are not moved back: page 1 has 100 bytes less room than '
                f'page {g["leafpages"][0]}. Only page 1 can be left like this, which is why minisql accepts an empty interior page there and nowhere else.')
    if g['rootcells'] == 1:
        return f'{g["n"]} tables: the child is full and splits in two, and page 1 gets its first cell: a divider between its two children, pages {g["leafpages"][0]} and {g["leafpages"][1]}.'
    if g['overflow']:
        return (f'{g["n"]} tables: the last, wide, has a CREATE statement of about 7 KB, more than a page. Its row spills onto an overflow page, as rows did in Lesson 3. '
                f'Reading the schema now takes {g["pages"]} pages: page 1, {len(g["leaves"])} leaves and the overflow page, each read once.')
    return f'{g["n"]} tables: page 1 has {g["rootcells"]} cells and {g["rootcells"] + 1} children, {len(g["leaves"])} leaves of about {sum(g["leaves"]) // len(g["leaves"])} rows each.'


GROW_DATA = [{**g, 'say': grow_says(g, GROW[i - 1] if i else None)} for i, g in enumerate(GROW)]
script('grow', f'''
The movable version of grow.svg: the schema of many.db as tables are added.
Replays the first n CREATE TABLE statements of many.db (made by the tagged make.sh) with
sqlite3, for n = {", ".join(str(g["n"]) for g in GROW)}, and draws the pages of sqlite_schema that dbstat
lists; minisql's `.tree 1` (tag {TAG}) prints the same pages, and its `.tables` reads exactly
them. Nothing moves until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': grow.markup(), 'GROW': GROW_DATA, 'ROOM': U - 108, 'G': {'leaf': GW_LEAF, 'gap': GW_GAP, 'per': GW_PER}}, EXTRA + r'''
function mount(img) {
  const figure = html('figure', 'live grow-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The pages of the schema of many.db, as more and more tables are created.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const tree = q('grow-tree');

  function render(at, t) {
    const g = GROW[at];
    tree.replaceChildren();
    q('grow-n').textContent = `tables: ${num(g.n)}`;
    q('grow-s').textContent = `schema pages: ${g.pages}`;
    const k = t < 1 ? ease(t) : 1;
    // Page 1, then its leaves in rows of 16 below it.
    const p1 = { x: 110, y: 60, w: 180, h: 30 };
    tree.append(svgEl('rect', { x: p1.x, y: p1.y, width: p1.w, height: p1.h, rx: 3, fill: '#f1edd2', stroke: '#26392f', 'stroke-width': 1.2 }));
    const label = g.root === 'leaf' ? `page 1 · leaf · ${g.rootcells} row${g.rootcells === 1 ? '' : 's'}` : `page 1 · interior · ${g.rootcells} cell${g.rootcells === 1 ? '' : 's'}`;
    tree.append(svgText({ x: 200, y: 80, 'font-size': 13, fill: '#26392f', 'text-anchor': 'middle', 'font-weight': 600 }, label));
    if (g.root === 'leaf') {
      const used = ROOM - g.free;
      tree.append(svgEl('rect', { x: 60, y: 112, width: 280, height: 16, rx: 2, fill: '#f2f4ee', stroke: '#d3d9c6' }));
      tree.append(svgEl('rect', { x: 60, y: 112, width: 280 * used / ROOM * k, height: 16, rx: 2, fill: '#d9bfd2' }));
      tree.append(svgText({ x: 200, y: 148, 'font-size': 13, fill: '#26392f', 'text-anchor': 'middle' }, `${num(used)} of ${num(ROOM)} bytes used`));
    } else {
      const n = g.leaves.length;
      const per = Math.min(n, G.per);
      const rows = Math.ceil(n / G.per);
      const at = (i) => {
        const col = i % G.per;
        const row = Math.floor(i / G.per);
        const inRow = row < rows - 1 ? per : n - row * G.per;
        const width = inRow * (G.leaf + G.gap) - G.gap;
        return [200 - width / 2 + col * (G.leaf + G.gap), 140 + row * 52];
      };
      g.leaves.forEach((_, i) => {
        const [x, y] = at(i);
        tree.append(svgEl('line', { x1: 200, y1: p1.y + p1.h, x2: x + G.leaf / 2, y2: y, stroke: '#c3cbbd', 'stroke-width': 0.8, opacity: k }));
      });
      g.leaves.forEach((cells, i) => {
        const [x, y] = at(i);
        tree.append(svgEl('rect', { x, y, width: G.leaf, height: G.leaf, rx: 2, fill: '#e2e8f3', stroke: '#5d6b60', 'stroke-width': 0.8, opacity: k }));
        tree.append(svgText({ x: x + G.leaf / 2, y: y + 15, 'font-size': 13, fill: '#26392f', 'text-anchor': 'middle', opacity: k }, String(cells)));
        if (g.spillat.includes(i)) {
          tree.append(svgEl('rect', { x, y: y + 28, width: G.leaf, height: 14, rx: 2, fill: '#f3e6d4', stroke: '#5d6b60', 'stroke-width': 0.8, 'stroke-dasharray': '3 2', opacity: k }));
          tree.append(svgEl('line', { x1: x + G.leaf / 2, y1: y + G.leaf, x2: x + G.leaf / 2, y2: y + 28, stroke: '#5d6b60', 'stroke-width': 0.8, opacity: k }));
        }
      });
      tree.append(svgText({ x: 200, y: 140 + rows * 52 + 8, 'font-size': 13, fill: '#26392f', 'text-anchor': 'middle' }, `${n} lea${n === 1 ? 'f' : 'ves'}, rows in each${g.overflow ? ' · dashed: an overflow page' : ''}`));
    }
    q('grow-foot').textContent = at === 0 ? 'Press Play or Step to add tables.' : '';
    const text = at === 0 ? `${g.say} Press Play or Step to add tables.` : g.say;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count: GROW.length, render, dur: () => 500, gap: () => 2600, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="grow"]')) mount(img);
''')

tmp.cleanup()
print(f'vet.db: P = {P}, U = {U}; page 1: {NCELL} cells from {CONTENT}; pets slot {LOOK["pets"]["slot"]}; first interior at {FIRST_INTERIOR}, first split at {FIRST_SPLIT}; many.db S = {MANY_S}; sqlite3 {VERSION}')
print('wrote where, page1, roots, lookup, grow (.svg and .js)')
