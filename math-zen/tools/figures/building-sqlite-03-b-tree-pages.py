"""Pictures for Building a SQLite, lesson 3: b-tree pages.

One example runs through the whole page: pets.db, made by the tagged tests/fixtures/make.sh
(Lesson 2's three pets and 1,597 more; rowid 700 has a 10,000-byte photo). This script takes
the tag minisql-03 with `git archive` into a temporary folder, builds minisql there, runs the
tag's make.sh there to make the databases with the system's sqlite3 (/usr/bin/sqlite3), and
runs minisql with MINISQL_TRACE=1. Every byte shown is read from those files, every page read
and every printed line comes from those runs, and both are checked against sqlite3. The facts
the page quotes are asserted below, so a change in sqlite3 or in the tag stops the script.

  find.svg     + find.js      Find row 300: read every page, guess the page, or use a directory
  anatomy.svg  + anatomy.js   Inside a page: header, cell pointers from the front, cells from the back
  walk.svg     + walk.js      The walk: the cursor's stack, each page read once, rows in order
  count.svg    + count.js     .count reads two header bytes per leaf; .rows decodes every cell
  overflow.svg + overflow.js  A payload too big for its page: X, M, K and the overflow chain
  bigtree.svg                 big.db's three levels

The scripts never start by themselves: each has Play, Step and Reset, and with reduced motion
every step appears at once.
Usage: python3 building-sqlite-03-b-tree-pages.py OUT_DIR
"""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
MINISQL_DIR = os.path.join(REPO, 'minisql')
TAG = 'minisql-03'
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
PETS_DB = os.path.join(FIX, 'pets.db')
BIG_DB = os.path.join(FIX, 'big.db')
VERSION = sh([SQLITE3, '-version']).stdout.split()[0]


def run(path, *args):
    """minisql with the trace on: its output lines and its events."""
    r = sh([MINISQL, path, *args], env={**os.environ, 'MINISQL_TRACE': '1'})
    assert r.returncode == 0, r.stderr
    events = [json.loads(line) for line in r.stderr.splitlines() if line.startswith('{')]
    return r.stdout.rstrip('\n').split('\n'), events


LINES, ROW_EV = run(PETS_DB, '.rows', '2')
assert LINES == sqlite(PETS_DB, 'SELECT rowid, * FROM pets', '-cmd', '.mode quote').rstrip('\n').split('\n')
COUNT_OUT, COUNT_EV = run(PETS_DB, '.count', '2')
N = int(COUNT_OUT[0])
assert N == len(LINES) == int(sqlite(PETS_DB, 'SELECT count(*) FROM pets')) == 1600
TREE_OUT, _ = run(PETS_DB, '.tree', '2')

D = open(PETS_DB, 'rb').read()
P = int.from_bytes(D[16:18], 'big')
R = D[20]
U = P - R
M_PAGES = len(D) // P
X = U - 35
MIN_LOCAL = (U - 12) * 32 // 255 - 23
assert (P, R, U, M_PAGES, X, MIN_LOCAL) == (4096, 12, 4084, 12, 4049, 487)


def page(n):
    return D[(n - 1) * P:n * P]


def varint(d, i):
    v = 0
    for k in range(8):
        b = d[i + k]
        v = (v << 7) | (b & 0x7f)
        if b < 0x80:
            return v, k + 1
    return (v << 8) | d[i + 8], 9


def local_size(L):
    if L <= X:
        return L
    K = MIN_LOCAL + (L - MIN_LOCAL) % (U - 4)
    return K if K <= X else MIN_LOCAL


def hexes(b):
    return ' '.join(f'{x:02x}' for x in b)


def num(n):
    return f'{n:,}'


# ---------------------------------------------------------------- the tree of pets.db, from the file and the trace
def read_page(n):
    b = page(n)
    t = b[0]
    hs = 12 if t == 5 else 8
    cells = int.from_bytes(b[3:5], 'big')
    ptrs = [int.from_bytes(b[hs + 2 * i:hs + 2 * i + 2], 'big') for i in range(cells)]
    info = {'page': n, 'type': t, 'hs': hs, 'n': cells, 'ptrs': ptrs, 'content': int.from_bytes(b[5:7], 'big'),
            'head': list(b[:hs]), 'cells': []}
    for p in ptrs:
        if t == 5:
            child = int.from_bytes(b[p:p + 4], 'big')
            key, k = varint(b, p + 4)
            info['cells'].append({'at': p, 'size': 4 + k, 'child': child, 'key': key, 'bytes': list(b[p:p + 4 + k])})
        else:
            L, a = varint(b, p)
            rowid, c = varint(b, p + a)
            loc = local_size(L)
            size = a + c + loc + (4 if loc < L else 0)
            cell = {'at': p, 'size': size, 'payload': L, 'rowid': rowid, 'local': loc, 'bytes': list(b[p:p + min(size, 24)])}
            if loc < L:
                cell['first'] = int.from_bytes(b[p + a + c + loc:p + a + c + loc + 4], 'big')
            info['cells'].append(cell)
    if t == 5:
        info['right'] = int.from_bytes(b[8:12], 'big')
    return info


ROOT = read_page(2)
assert ROOT['type'] == 5
CHILDREN = [c['child'] for c in ROOT['cells']] + [ROOT['right']]
DIVIDERS = [c['key'] for c in ROOT['cells']]
assert CHILDREN == [3, 4, 5, 6, 9, 10, 11, 12] and DIVIDERS == [222, 437, 653, 771, 986, 1201, 1416]
assert TREE_OUT[0] == 'page 2: interior, 7 cells, children 3 4 5 6 9 10 11 12'
assert hexes(ROOT['cells'][0]['bytes']) == '00 00 00 03 81 5e'
LEAVES = {n: read_page(n) for n in CHILDREN}
BY_ROWID = {int(line.split(',', 1)[0]): line for line in LINES}

# The page reads of .rows and .count, from their traces: (page, offset) in order.
def reads(events):
    rs = [e for e in events if e['op'] == 'read']
    assert rs[0] == {'op': 'read', 'offset': 0, 'bytes': 100}
    assert all(e['bytes'] == P for e in rs[1:])
    return [e['offset'] // P + 1 for e in rs[1:]]


ROW_READS = reads(ROW_EV)
COUNT_READS = reads(COUNT_EV)
TREE_PAGES = [2] + CHILDREN
OVERFLOW = [p for p in ROW_READS if p not in TREE_PAGES]
assert COUNT_READS == TREE_PAGES and len(set(ROW_READS)) == len(ROW_READS) == 11 and OVERFLOW == [7, 8]

# Leaf ranges, and the photo: the one cell that spills.
RANGES = {}
for e in ROW_EV:
    if e['op'] == 'cell':
        lo, hi = RANGES.get(e['page'], (e['rowid'], e['rowid']))
        RANGES[e['page']] = (min(lo, e['rowid']), max(hi, e['rowid']))
PHOTO = next(c for n in CHILDREN for c in LEAVES[n]['cells'] if c['local'] < c['payload'])
PHOTO_PAGE = next(n for n in CHILDREN if PHOTO in LEAVES[n]['cells'])
PHOTO_NEXT = [int.from_bytes(page(p)[:4], 'big') for p in OVERFLOW]
assert (PHOTO['rowid'], PHOTO['payload'], PHOTO['local'], PHOTO_PAGE, PHOTO['first'], PHOTO_NEXT) == (700, 10014, 1854, 6, 7, [8, 0])
assert [LEAVES[n]['n'] for n in CHILDREN] == [222, 215, 216, 118, 215, 215, 215, 184]

# ---------------------------------------------------------------- big.db: three levels
BIG_TREE, _ = run(BIG_DB, '.tree', '2')
LEVELS = {}
for line in BIG_TREE:
    depth = (len(line) - len(line.lstrip(' '))) // 2
    cells = int(line.split(', ')[1].split()[0])
    pages, total = LEVELS.get(depth, (0, 0))
    LEVELS[depth] = (pages + 1, total + cells)
BIG_N = int(run(BIG_DB, '.count', '2')[0][0])
assert BIG_N == 400000 and [LEVELS[d][0] for d in range(3)] == [1, 28, 11111] and len(BIG_TREE) == 11140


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


LABEL, TITLE = 13, 15  # font sizes in viewBox units: 13 is about 10.5 px on a 375 px phone
HATCH = '<pattern id="{id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="#9aa59b" stroke-width="2"/></pattern>'
ARROW = '<marker id="{id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="{fill}"/></marker>'
KIND_FILL = {'schema': GREY, 'root': SOFT['green'], 'leaf': SOFT['blue'], 'overflow': SOFT['tan']}


def kind_of(n):
    return 'schema' if n == 1 else 'root' if n == 2 else 'overflow' if n in OVERFLOW else 'leaf'


def rng(n):
    lo, hi = RANGES[n]
    return f'{lo}–{hi}'


# ================================================================= 1. find: row 300 among the pages
FB_X, FB_W, FB_DX, FB_Y, FB_H, FB_DY = 8, 92, 97, 56, 50, 56
FIND_ROWS = [300, 1000, 1600]
PER_LEAF = 215  # what the first leaves hold; the guess assumes every leaf holds as many


def find_steps(method, r):
    """The reads of one way of looking for rowid r, each with what it says."""
    leaf = next(n for n in CHILDREN if RANGES[n][0] <= r <= RANGES[n][1])
    steps = []
    if method == 'scan':
        for n in range(2, M_PAGES + 1):
            k = kind_of(n)
            if k == 'root':
                text = 'Read page 2: an interior page. It holds no rows, so read on.'
            elif k == 'overflow':
                text = f'Read page {n}: an overflow page, part of the photo of row {PHOTO["rowid"]}. No rows here.'
            elif n != leaf:
                text = f'Read page {n}: rows {rng(n)}. Not here.'
            else:
                text = f'Read page {n}: rows {rng(n)}. Row {r} is here, after {n - 1} page reads. Reading pages until the row turns up can cost a read of every page of the table: on big.db, 11,140 of them.'
            steps.append({'read': n, 'found': n == leaf, 'text': text})
            if n == leaf:
                break
    elif method == 'guess':
        k = -(-r // PER_LEAF)
        n = 2 + k
        text = f'The first leaves hold about {PER_LEAF} rows, so row {r} should be on leaf ⌈{r} ÷ {PER_LEAF}⌉ = {k}. If the leaves followed the root in order, that is page 2 + {k} = {n}. Read it: '
        if n == leaf:
            text += f'rows {rng(n)}. Lucky: 1 read. It worked only because every leaf before it holds about {PER_LEAF} rows.'
        elif kind_of(n) == 'overflow':
            text += f'it is an overflow page, the photo of row {PHOTO["rowid"]}, not a leaf. Pages are not kept in order in the file, so a page number cannot be worked out.'
        else:
            text += f'rows {rng(n)}: the wrong page. Page {PHOTO_PAGE} holds only {LEAVES[PHOTO_PAGE]["n"]} rows (the photo takes room) and pages 7 and 8 hold the photo, so every guess after them is off, and nothing says where to look instead.'
        steps.append({'read': n, 'found': n == leaf, 'text': text})
    else:
        i = next((i for i, d in enumerate(DIVIDERS) if r <= d), len(DIVIDERS))
        steps.append({'read': 2, 'found': False, 'dir': True,
                      'text': 'Read page 2, the root. It is a directory: for each leaf, its page number and the largest rowid on it. (The last leaf takes everything larger.)'})
        why = f'{r} ≤ {DIVIDERS[i]}, the first entry at least {r}' if i < len(DIVIDERS) else f'{r} is larger than {DIVIDERS[-1]}, the last entry'
        steps.append({'read': leaf, 'found': True, 'dir': True, 'pick': i,
                      'text': f'{why}: go to page {leaf}. Read it: rows {rng(leaf)}, and row {r} is there. 2 page reads, for any row.'})
    return steps


FIND = {m: {str(r): find_steps(m, r) for r in FIND_ROWS} for m in ('scan', 'guess', 'directory')}
assert len(FIND['scan']['1600']) == 11 and FIND['guess']['300'][0]['found'] and not FIND['guess']['1000'][0]['found']


def find_svg():
    s = Svg(400, 336, 'pets.db, page by page: where is row 300?',
            f'The {M_PAGES} pages of pets.db in file order: page 1 holds the schema, page 2 the root of table pets, '
            f'pages 3 to 6 and 9 to 12 its leaves, and pages 7 and 8 the overflow pages of row {PHOTO["rowid"]}, which hold the rest of its photo. Nothing has been read yet.')
    s.text(8, 20, f'pets.db: {M_PAGES} pages of {num(P)} bytes', fill=INK, size=TITLE, weight=600)
    s.text(8, 44, 'Where is rowid 300?', size=LABEL, fill=INK, id='find-q')
    s.text(392, 44, 'page reads: 0', anchor='end', size=LABEL, fill=INK, weight=600, id='find-reads')
    names = {'schema': 'schema', 'root': 'root', 'leaf': 'leaf', 'overflow': 'overflow'}
    for n in range(1, M_PAGES + 1):
        x = FB_X + (n - 1) % 4 * FB_DX
        y = FB_Y + (n - 1) // 4 * FB_DY
        k = kind_of(n)
        s.rect(x, y, FB_W, FB_H, fill=KIND_FILL[k], stroke=MUTED, sw=1, rx=3, id=f'find-p{n}')
        s.text(x + FB_W / 2, y + 19, f'{n} · {names[k]}', anchor='middle', size=LABEL, fill=INK, weight=600)
        if k == 'leaf':
            s.text(x + FB_W / 2, y + 39, rng(n), anchor='middle', size=LABEL, fill=INK, id=f'find-r{n}', extra=' opacity="0"')
    s.add('<g id="find-dir" opacity="0">')
    s.text(8, 240, 'Page 2 as a directory: leaf ≤ largest rowid on it', size=LABEL, fill=INK)
    for i, child in enumerate(CHILDREN):
        x = FB_X + (i % 4) * FB_DX
        y = 252 + (i // 4) * 28
        label = f'p{child} ≤ {DIVIDERS[i]:,}' if i < len(DIVIDERS) else f'p{child}: the rest'
        s.rect(x, y, FB_W, 22, fill=PAPER, stroke=RULE, rx=3, id=f'find-d{i}')
        s.text(x + FB_W / 2, y + 16, label, anchor='middle', size=LABEL, fill=INK)
    s.add('</g>')
    s.text(8, 326, 'Pick a way to look, then Play or Step.', size=LABEL, id='find-foot')
    return s


find = find_svg()
find.save('find.svg')

# ================================================================= 2. anatomy: inside one page
ST_X, ST_W, ST_Y, ST_ROW, ST_GAP, ST_PER = 20, 360, 32, 14, 5, 512


def anat_page(n):
    info = read_page(n)
    cells = []
    for i, c in enumerate(info['cells']):
        if info['type'] == 5:
            say = f'child page {c["child"]}, divider rowid {c["key"]}: rows up to {c["key"]} are below page {c["child"]}'
            line = f'child {c["child"]}, rowid ≤ {c["key"]}'
        else:
            line = BY_ROWID[c['rowid']]
            if len(line) > 42:
                line = line[:41] + '…'
            say = f'rowid {c["rowid"]}, {c["size"]} bytes' + (f' (the photo: {num(c["local"])} of its {num(c["payload"])} payload bytes are here, then the number of its first overflow page)' if c['local'] < c['payload'] else '')
        cells.append({'at': c['at'], 'size': c['size'], 'hex': hexes(c['bytes'][:12]) + (' …' if c['size'] > 12 else ''), 'line': line, 'say': say})
    used = sum(c['size'] for c in info['cells'])
    return {'page': n, 'interior': info['type'] == 5, 'head': info['head'], 'n': info['n'], 'content': info['content'],
            'ptrEnd': info['hs'] + 2 * info['n'], 'cells': cells, 'used': used,
            'label': {2: 'page 2, the root', CHILDREN[0]: f'page {CHILDREN[0]}, a full leaf', CHILDREN[-1]: f'page {CHILDREN[-1]}, the last leaf'}[n]}


ANAT = [anat_page(n) for n in (CHILDREN[0], CHILDREN[-1], 2)]
A3 = ANAT[0]
assert (A3['n'], A3['content'], A3['ptrEnd'], A3['content'] - A3['ptrEnd']) == (222, 464, 452, 12)
assert ANAT[2]['content'] - ANAT[2]['ptrEnd'] == 4016 and ANAT[1]['content'] - ANAT[1]['ptrEnd'] == 601


def strip_rects(a, b):
    """The strip draws the page as 8 rows of 512 bytes; bytes a to b - 1 as rectangles."""
    rects = []
    while a < b:
        row, col = divmod(a, ST_PER)
        end = min(b, (row + 1) * ST_PER)
        rects.append((ST_X + col * ST_W / ST_PER, ST_Y + row * (ST_ROW + ST_GAP), (end - a) * ST_W / ST_PER, ST_ROW))
        a = end
    return rects


HEAD_LEAF = [(0, 1, 'type'), (1, 3, ''), (3, 5, 'cells'), (5, 7, 'content'), (7, 8, '')]  # the unlabelled bytes matter only after deletes
HEAD_INT = HEAD_LEAF + [(8, 12, 'right-most child')]
HB_X, HB_W, HB_Y = 20, 30, 248


def anatomy_svg(a):
    s = Svg(400, 384, f'Page {a["page"]} of pets.db: the header, the cell pointers from the front, the cells from the back',
            f'Page {a["page"]} of pets.db drawn as 8 rows of 512 bytes: an {len(a["head"])}-byte header, {a["n"]} cell pointers '
            f'({2 * a["n"]} bytes) right after it, {num(a["content"] - a["ptrEnd"])} free bytes, then the cells from byte {num(a["content"])} '
            f'to the end of the usable space, and {R} reserved bytes.')
    s.add('<defs>' + HATCH.format(id='anat-hatch') + '</defs>')
    s.text(20, 20, f'Page {a["page"]} of pets.db: {num(P)} bytes', fill=INK, size=TITLE, weight=600, id='anat-title')
    s.add('<g id="anat-strip">')
    for row in range(P // ST_PER):
        s.rect(ST_X, ST_Y + row * (ST_ROW + ST_GAP), ST_W, ST_ROW, fill=PAPER, stroke=RULE, sw=0.8)
    for x, y, w, h in strip_rects(0, len(a['head'])):
        s.rect(x, y, w, h, fill=GOAL)
    for x, y, w, h in strip_rects(len(a['head']), a['ptrEnd']):
        s.rect(x, y, w, h, fill='#8fa8d6')
    for i, c in enumerate(sorted(a['cells'], key=lambda c: c['at'])):
        for x, y, w, h in strip_rects(c['at'], c['at'] + c['size']):
            s.rect(x, y, w, h, fill=SOFT['plum'] if i % 2 else '#d9bfd2')
    for x, y, w, h in strip_rects(U, P):
        s.rect(x, y, w, h, fill='url(#anat-hatch)')
    s.add('</g>')
    s.add(f'<g id="anat-mark" fill="none" stroke="{INK}" stroke-width="1.6" opacity="0"></g>')
    s.add(f'<path id="anat-arrow" d="" fill="none" stroke="{RUST}" stroke-width="1.6" opacity="0"/>')
    keys = [(GOAL, f'header {len(a["head"])} B'), ('#8fa8d6', f'pointers {2 * a["n"]} B'), (PAPER, f'free {num(a["content"] - a["ptrEnd"])} B'),
            ('#d9bfd2', f'cells {num(a["used"])} B'), ('url(#anat-hatch)', f'reserved {R} B')]
    for i, (fill, label) in enumerate(keys):
        x, y = [20, 145, 270, 20, 145][i], [200, 200, 200, 220, 220][i]
        s.rect(x, y - 10, 11, 11, fill=fill, stroke=MUTED, sw=0.6)
        s.text(x + 15, y, label, size=LABEL, fill=INK, id=f'anat-key{i}')
    s.text(270, 220, '512 bytes a row', size=LABEL)
    s.text(20, HB_Y - 6, f'bytes 0–{len(a["head"]) - 1}: the page header', size=LABEL, fill=INK, id='anat-head-t')
    for i in range(12):
        x = HB_X + i * HB_W
        s.rect(x, HB_Y, HB_W - 2, 22, fill=SOFT['green'] if i < len(a['head']) else 'none', stroke=RULE if i < len(a['head']) else 'none', rx=3, id=f'anat-b{i}')
        s.text(x + (HB_W - 2) / 2, HB_Y + 16, f'{a["head"][i]:02x}' if i < len(a['head']) else '', anchor='middle', size=LABEL, mono=True, fill=INK, id=f'anat-bt{i}')
    for j, (lo, hi, label) in enumerate(HEAD_INT):
        xm = HB_X + (lo + hi) / 2 * HB_W - 1
        show = hi <= len(a['head'])
        s.text(xm, HB_Y + 38, label if show else '', anchor='middle', size=LABEL, fill=INK, id=f'anat-hl{j}')
    s.text(20, 314, 'Step reads the header, then each pointer.', size=LABEL, fill=INK, id='anat-ptr')
    s.text(20, 334, '', size=LABEL, mono=True, fill=INK, id='anat-hex')
    s.text(20, 354, '', size=LABEL, mono=True, fill=GOAL, id='anat-line')
    s.text(20, 374, '', size=LABEL, id='anat-where')
    return s


anatomy = anatomy_svg(A3)
anatomy.save('anatomy.svg')

# ================================================================= 3. walk: the cursor goes down and up
WR_X, WR_Y, WR_SLOT, WR_H = 120, 36, 34, 28
WL_X, WL_W, WL_DX, WL_Y, WL_H, WL_DY = 6, 73, 76, 84, 44, 52
OV_X = 318


def leaf_xy(i):
    return WL_X + (i % 4) * WL_DX, WL_Y + (i // 4) * WL_DY


# The steps of .rows, from its trace: one per page read, with the cursor's stack and the rows
# printed by the time of the next read.
WALK = []
stack, printed, last = [], 0, None
for e in ROW_EV:
    if e['op'] == 'read' and e['offset'] > 0:
        WALK.append({'page': e['offset'] // P + 1, 'kind': kind_of(e['offset'] // P + 1)})
    elif e['op'] == 'page':
        stack = stack[:e['depth']] + [e['page']]
    elif e['op'] == 'cell':
        printed += 1
        last = BY_ROWID[e['rowid']]
    if WALK:
        WALK[-1].update(stack=list(stack), printed=printed, line=last)
assert [w['page'] for w in WALK] == ROW_READS and WALK[-1]['printed'] == N
# The trace logs the photo's cell before its overflow pages are read; it is printed only once
# the last of them is in, so the steps before that show the rows up to the one before it.
for i in range(len(WALK) - 1):
    if WALK[i + 1]['kind'] == 'overflow':
        WALK[i].update(printed=WALK[i]['printed'] - 1, line=BY_ROWID[PHOTO['rowid'] - 1])


def walk_svg():
    s = Svg(400, 284, 'The table pets as a tree: the root, page 2, above 8 leaves; the photo of row 700 on pages 7 and 8',
            f'Page 2 holds 8 child page numbers, {", ".join(map(str, CHILDREN))}. Below it, the 8 leaves in two rows of four, '
            f'with their rowids, and beside page {PHOTO_PAGE} the overflow pages 7 and 8, which hold the rest of the photo of row {PHOTO["rowid"]}.')
    s.add('<defs>' + ARROW.format(id='walk-arrow', fill=MUTED) + '</defs>')
    s.text(8, 20, 'Table pets: a root, 8 leaves', fill=INK, size=TITLE, weight=600)
    s.text(392, 20, 'page reads: 0', anchor='end', size=LABEL, fill=INK, weight=600, id='walk-reads')
    s.add(f'<path id="walk-edge" d="" stroke="{GOAL}" stroke-width="2.2" fill="none" opacity="0"/>')
    s.rect(WR_X, WR_Y, WR_SLOT * 8, WR_H, fill=SOFT['green'], stroke=MUTED, rx=3, id='walk-p2')
    s.text(WR_X - 6, WR_Y + 19, 'page 2', anchor='end', size=LABEL, fill=INK, weight=600)
    for i, c in enumerate(CHILDREN):
        x = WR_X + i * WR_SLOT
        if i:
            s.line(x, WR_Y + 4, x, WR_Y + WR_H - 4, stroke=RULE)
        s.rect(x + 2, WR_Y + 3, WR_SLOT - 4, WR_H - 6, fill='none', rx=2, id=f'walk-slot{i}')
        s.text(x + WR_SLOT / 2, WR_Y + 19, c, anchor='middle', size=LABEL, mono=True, fill=INK)
    for i, n in enumerate(CHILDREN):
        x, y = leaf_xy(i)
        s.rect(x, y, WL_W, WL_H, fill=SOFT['blue'], stroke=MUTED, rx=3, id=f'walk-p{n}')
        s.text(x + WL_W / 2, y + 18, f'page {n}', anchor='middle', size=LABEL, fill=INK, weight=600)
        s.text(x + WL_W / 2, y + 36, rng(n), anchor='middle', size=LABEL, fill=INK)
    px, py = leaf_xy(CHILDREN.index(PHOTO_PAGE))
    for k, n in enumerate(OVERFLOW):
        y = WL_Y + k * WL_DY
        s.rect(OV_X, y, 74, WL_H, fill=SOFT['tan'], stroke=MUTED, rx=3, id=f'walk-p{n}', extra=' stroke-dasharray="3 2"')
        s.text(OV_X + 37, y + 18, f'page {n}', anchor='middle', size=LABEL, fill=INK, weight=600)
        s.text(OV_X + 37, y + 36, 'overflow', anchor='middle', size=LABEL, fill=INK)
    s.add(f'<path d="M{px + WL_W:.1f} {py + WL_H / 2:.1f} L{OV_X - 2:.1f} {py + WL_H / 2:.1f}" stroke="{MUTED}" stroke-width="1.2" stroke-dasharray="3 2" marker-end="url(#walk-arrow)"/>')
    s.add(f'<path d="M{OV_X + 37:.1f} {WL_Y + WL_H:.1f} L{OV_X + 37:.1f} {WL_Y + WL_DY - 2:.1f}" stroke="{MUTED}" stroke-width="1.2" stroke-dasharray="3 2" marker-end="url(#walk-arrow)"/>')
    # The cursor's stack, depth 0 at the bottom, and what has been printed.
    s.text(8, 210, "the cursor's stack", size=LABEL, fill=INK, weight=600)
    for d in range(2):
        y = 248 - d * 28
        s.rect(8, y, 194, 24, fill=PAPER, stroke=RULE, rx=3, id=f'walk-f{d}', extra=' opacity="0.35"')
        s.text(14, y + 17, '', size=LABEL, fill=INK, id=f'walk-ft{d}')
    s.text(212, 210, 'printed by .rows', size=LABEL, fill=INK, weight=600)
    s.text(212, 234, 'rows: 0', size=LABEL, fill=INK, id='walk-rows')
    s.text(212, 254, '', size=LABEL, mono=True, fill=GOAL, id='walk-line')
    s.text(212, 274, '', size=LABEL, id='walk-note')
    return s


walk = walk_svg()
walk.save('walk.svg')

# ================================================================= 4. count: headers only, or every cell
CROW_Y, CROW_H, BAR_X, BAR_W = 58, 26, 190, 150
CELLS_PER_LEAF = {n: sum(1 for e in ROW_EV if e['op'] == 'cell' and e['page'] == n) for n in CHILDREN}
COUNT_CELLS = {e['page']: e['cells'] for e in COUNT_EV if e['op'] == 'page'}
assert CELLS_PER_LEAF == {n: LEAVES[n]['n'] for n in CHILDREN} == {n: COUNT_CELLS[n] for n in CHILDREN}
assert not any(e['op'] == 'cell' for e in COUNT_EV)
MAXC = max(CELLS_PER_LEAF.values())


def count_svg():
    s = Svg(400, 364, '.count and .rows on the 8 leaves of pets.db',
            'For each leaf, .count reads the 2 bytes of its cell count, bytes 3 and 4 of the page, and adds them up; '
            f'.rows decodes every cell. Both read the same {len(TREE_PAGES)} tree pages; .rows also reads the 2 overflow pages.')
    s.text(8, 20, 'Same walk, different work per leaf', fill=INK, size=TITLE, weight=600)
    s.text(8, 46, 'page', size=LABEL, fill=INK, weight=600)
    s.text(50, 46, '.count: bytes 3–4', size=LABEL, fill=INK, weight=600)
    s.text(BAR_X, 46, '.rows: cells', size=LABEL, fill=INK, weight=600)
    for i, n in enumerate(CHILDREN):
        y = CROW_Y + i * CROW_H
        b = LEAVES[n]['head']
        s.rect(2, y - 2, 396, CROW_H - 2, fill=PAPER, rx=3, id=f'count-row{i}', extra=' opacity="0"')
        s.text(8, y + 16, n, size=LABEL, fill=INK, weight=600)
        s.rect(50, y, 26, 20, fill=SOFT['tan'], stroke=RULE, rx=2, id=f'count-b{i}a')
        s.rect(78, y, 26, 20, fill=SOFT['tan'], stroke=RULE, rx=2, id=f'count-b{i}b')
        s.text(63, y + 15, f'{b[3]:02x}', anchor='middle', size=LABEL, mono=True, fill=INK)
        s.text(91, y + 15, f'{b[4]:02x}', anchor='middle', size=LABEL, mono=True, fill=INK)
        s.text(110, y + 16, f'+{CELLS_PER_LEAF[n]}', size=LABEL, fill=GOAL, weight=600, id=f'count-add{i}', extra=' opacity="0"')
        w = BAR_W * CELLS_PER_LEAF[n] / MAXC
        s.rect(BAR_X, y + 3, w, 14, fill=GREY, stroke=RULE, rx=2)
        s.rect(BAR_X, y + 3, 0, 14, fill='#d9bfd2', rx=2, id=f'count-bar{i}')
        s.text(BAR_X + w + 5, y + 16, f'{CELLS_PER_LEAF[n]}', size=LABEL, fill=INK, id=f'count-n{i}', extra=' opacity="0"')
    y = CROW_Y + 8 * CROW_H + 8
    s.line(8, y, 392, y, stroke=RULE)
    s.text(200, y + 20, '.count', anchor='middle', size=LABEL, fill=INK, weight=600)
    s.text(320, y + 20, '.rows', anchor='middle', size=LABEL, fill=INK, weight=600)
    for k, (label, a, b) in enumerate([('page reads', 'count-r1', 'count-r2'), ('cells decoded', 'count-c1', 'count-c2'), ('rows', 'count-sum', 'count-dec')]):
        yy = y + 42 + k * 20
        s.text(8, yy, label, size=LABEL, fill=INK)
        s.text(200, yy, '0', anchor='middle', size=LABEL, fill=GOAL if k == 2 else INK, weight=600 if k == 2 else None, id=a)
        s.text(320, yy, '0', anchor='middle', size=LABEL, fill=GOAL if k == 2 else INK, weight=600 if k == 2 else None, id=b)
    return s


count = count_svg()
count.save('count.svg')

# ================================================================= 5. overflow: X, M, K and the chain
OV_PRESETS = [(X, 'X'), (X + 1, 'X + 1'), (PHOTO['payload'], 'the photo')]


def overflow_svg():
    L = PHOTO['payload']
    s = Svg(400, 336, f'A payload of {num(L)} bytes on pages of {num(P)} bytes: {num(PHOTO["local"])} on the leaf, the rest on 2 overflow pages',
            f'Row {PHOTO["rowid"]} of pets.db, the pet with a photo: its payload is {num(L)} bytes. X = U − 35 = {num(X)}, M = {MIN_LOCAL}, '
            f'K = M + (L − M) mod (U − 4) = {num(PHOTO["local"])}. So {num(PHOTO["local"])} bytes stay in the cell on page {PHOTO_PAGE}, '
            f'followed by the number of the first overflow page, 7; page 7 holds {num(U - 4)} bytes and points to page 8, which holds the last {num(U - 4)} and points to 0.')
    s.add('<defs>' + ARROW.format(id='ovf-arrow', fill=MUTED) + '</defs>')
    s.text(8, 20, f'A payload of L bytes, U = {num(U)}', fill=INK, size=TITLE, weight=600, id='ovf-title')
    for i in range(7):
        s.text(8, 44 + i * 19, '', size=LABEL, fill=INK, id=f'ovf-l{i}')
    s.text(8, 184, 'the payload, to scale:', size=LABEL)
    s.rect(8, 192, 384, 20, fill=GREY, stroke=RULE, rx=2, id='ovf-bar')
    s.add('<g id="ovf-parts"></g>')
    s.add('<g id="ovf-chain"></g>')
    s.text(8, 328, '', size=LABEL, id='ovf-foot')
    return s


overflow = overflow_svg()
overflow.save('overflow.svg')

# ================================================================= 6. bigtree: three levels on big.db (static)
def bigtree_svg():
    rows = [(d, *LEVELS[d]) for d in range(3)]
    s = Svg(400, 214, f'big.db: {num(BIG_N)} rows in a tree of 3 levels',
            f'Level 0 is the root, page 2, with {rows[0][2]} cells and so {rows[0][2] + 1} children. Level 1 is {rows[1][1]} interior pages '
            f'with {num(rows[1][2])} cells in all. Level 2 is {num(rows[2][1])} leaves with {num(rows[2][2])} rows, about '
            f'{rows[2][2] / rows[2][1]:.0f} per leaf. Every row is on a path of 3 pages, root included.')
    s.text(8, 20, f'big.db: {num(BIG_N)} rows, h = 3', fill=INK, size=TITLE, weight=600)
    widths = [26, 120, 384]
    labels = [f'depth 0, the root: {rows[0][2] + 1} children',
              f'depth 1: {rows[1][1]} pages, {num(rows[1][2] + rows[1][1])} children',
              f'depth 2: {num(rows[2][1])} leaves, ≈ {rows[2][2] / rows[2][1]:.0f} rows each']
    fills = [SOFT['green'], SOFT['green'], SOFT['blue']]
    for d in range(3):
        y = 44 + d * 54
        w = widths[d]
        s.text(200, y, labels[d], anchor='middle', size=LABEL, fill=INK)
        s.rect(200 - w / 2, y + 8, w, 22, fill=fills[d], stroke=MUTED, rx=3)
    s.text(200, 206, f'{num(len(BIG_TREE))} tree pages; a walk reads each once', anchor='middle', size=LABEL, fill=INK)
    return s


bigtree_svg().save('bigtree.svg')
BIG_FANOUT = (len(BIG_TREE) - 1) / (LEVELS[0][0] + LEVELS[1][0])
print(f'big.db levels {LEVELS}, fan-out {BIG_FANOUT:.0f}, rows per leaf {LEVELS[2][1] / LEVELS[2][0]:.1f}')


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
    head = '\n'.join(lines) + '\n// Written by math-zen/tools/figures/building-sqlite-03-b-tree-pages.py; do not edit by hand.\n'
    consts = ''.join(f'const {k} = {json.dumps(v, ensure_ascii=False)};\n' for k, v in data.items())
    open(os.path.join(out, f'{name}.js'), 'w').write(head + consts + PRELUDE + body)

# ---------------------------------------------------------------- find.js
script('find', f'''
The movable version of find.svg: three ways to find the row with rowid r in pets.db.
The pages, their kinds and the rowids on each leaf come from pets.db (made by the tagged
make.sh) and from minisql's `.rows 2` trace at tag {TAG}; the directory is page 2, the root,
with its real child page numbers and dividers. Each step is one page read. Nothing moves
until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': find.markup(), 'FIND': FIND, 'PAGES': M_PAGES, 'KINDS': {n: kind_of(n) for n in range(1, M_PAGES + 1)},
        'ROWS': FIND_ROWS, 'NDIR': len(CHILDREN)}, r'''
const METHODS = ['scan', 'guess', 'directory'];
const INTRO = {
  scan: (r) => `Read the pages one by one, from page 2, until one holds row ${num(r)}. Press Play or Step.`,
  guess: (r) => `Rows are stored in rowid order. Work out which page row ${num(r)} must be on, and read only that page. Press Play or Step.`,
  directory: (r) => `Keep one page that says where the rows are. Read it first, then the one page it names. Press Play or Step.`,
};
function mount(img) {
  const figure = html('figure', 'live find-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The pages of pets.db, and the pages read while looking for one row.');
  const q = (id) => view.getElementById(id);
  const how = choices('Look', ['Read every page', 'Guess the page', 'Use a directory']);
  const which = choices('Row', ROWS.map(num));
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, how.options, which.options, ui.bar, say);
  let m = 0;
  let r = 0;
  const steps = () => FIND[METHODS[m]][String(ROWS[r])];

  function render(at, t) {
    how.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === m)));
    which.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === r)));
    const list = steps();
    const done = list.slice(0, at);
    const now = at > 0 ? list[at - 1] : null;
    const read = new Set(done.map((s) => s.read));
    for (let n = 1; n <= PAGES; n++) {
      const box = q(`find-p${n}`);
      const current = now && now.read === n;
      box.setAttribute('stroke', current ? (now.found ? '#2d6a4f' : '#b2573f') : read.has(n) ? '#26392f' : '#5d6b60');
      box.setAttribute('stroke-width', current ? 2.6 : read.has(n) ? 1.4 : 1);
      box.setAttribute('opacity', at === 0 || read.has(n) ? 1 : 0.55);
      if (KINDS[n] === 'leaf') {
        const k = read.has(n) ? (current ? ease(t) : 1) : 0;
        q(`find-r${n}`).setAttribute('opacity', k);
      }
    }
    // The directory is drawn only for the way that uses it: faint until page 2 is read.
    const dir = METHODS[m] === 'directory' && at >= 1;
    q('find-dir').setAttribute('opacity', METHODS[m] !== 'directory' ? 0 : dir ? 1 : 0.4);
    for (let i = 0; i < NDIR; i++) {
      const picked = dir && now && now.pick === i;
      q(`find-d${i}`).setAttribute('stroke', picked ? '#2d6a4f' : '#d3d9c6');
      q(`find-d${i}`).setAttribute('stroke-width', picked ? 2.2 : 1);
    }
    q('find-q').textContent = `Where is the row with rowid ${num(ROWS[r])}?`;
    q('find-reads').textContent = `page reads: ${at}`;
    q('find-foot').textContent = now && now.found ? `Found row ${num(ROWS[r])} on page ${now.read}.` : at === list.length ? 'Not found where it was looked for.' : '';
    const text = at === 0 ? INTRO[METHODS[m]](ROWS[r]) : now.text;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => steps().length + 1, render, dur: () => 450, gap: () => 1500, ui });
  how.buttons.forEach((b, i) => b.addEventListener('click', () => { m = i; run.jump(0); }));
  which.buttons.forEach((b, i) => b.addEventListener('click', () => { r = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="find"]')) mount(img);
''')

# ---------------------------------------------------------------- anatomy.js
script('anatomy', f'''
The movable version of anatomy.svg: inside one page of pets.db.
Three real pages of pets.db (made by the tagged make.sh): a full leaf, the last leaf and the
root. Each is drawn as 8 rows of 512 bytes: the page header, the cell pointer array right after
it, the free space, the cells written from the end of the usable space backwards, and the
reserved bytes. Step reads the header, then follows each cell pointer to its cell; the printed
lines are minisql's own output (tag {TAG}). After the first three pointers Play speeds up.
Nothing moves until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': anatomy.markup(), 'PAGES_': ANAT, 'P': P, 'U': U, 'R': R, 'HEAD': HEAD_INT,
        'GEOM': {'x': ST_X, 'w': ST_W, 'y': ST_Y, 'row': ST_ROW, 'gap': ST_GAP, 'per': ST_PER}}, r'''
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
function mount(img) {
  const figure = html('figure', 'live anatomy-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'One page of pets.db byte by byte: its header, its cell pointers and the cells they point to.');
  const q = (id) => view.getElementById(id);
  const pick = choices('Page', PAGES_.map((p) => p.label));
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);
  let pi = 0;
  const strip = q('anat-strip');
  const mark = q('anat-mark');
  const arrow = q('anat-arrow');

  function draw() {
    const pg = PAGES_[pi];
    const hs = pg.head.length;
    strip.replaceChildren();
    const add = (x, y, w, h, fill, stroke) => strip.append(svgEl('rect', { x, y, width: w, height: h, fill, stroke: stroke ?? 'none', 'stroke-width': 0.8 }));
    for (let row = 0; row < P / GEOM.per; row++) add(GEOM.x, GEOM.y + row * (GEOM.row + GEOM.gap), GEOM.w, GEOM.row, '#ffffff', '#d3d9c6');
    for (const r of rects(0, hs)) add(...r, '#2d6a4f');
    for (const r of rects(hs, pg.ptrEnd)) add(...r, '#8fa8d6');
    [...pg.cells].sort((a, b) => a.at - b.at).forEach((c, i) => { for (const r of rects(c.at, c.at + c.size)) add(...r, i % 2 ? '#efe2ec' : '#d9bfd2'); });
    for (const r of rects(U, P)) add(...r, 'url(#anat-hatch)');
    q('anat-title').textContent = `Page ${pg.page} of pets.db: ${num(P)} bytes, 512 per row`;
    q('anat-head-t').textContent = `bytes 0–${hs - 1}: the page header`;
    for (let i = 0; i < 12; i++) {
      const box = q(`anat-b${i}`);
      box.setAttribute('fill', i < hs ? '#e5efe6' : 'none');
      box.setAttribute('stroke', i < hs ? '#d3d9c6' : 'none');
      q(`anat-bt${i}`).textContent = i < hs ? hex2(pg.head[i]) : '';
    }
    HEAD.forEach(([lo, hi, label], j) => { q(`anat-hl${j}`).textContent = hi <= hs ? label : ''; });
    const keys = [`header ${hs} B`, `pointers ${2 * pg.n} B`, `free ${num(pg.content - pg.ptrEnd)} B`, `cells ${num(pg.used)} B`, `reserved ${R} B`];
    keys.forEach((k, i) => { q(`anat-key${i}`).textContent = k; });
  }
  const centre = (a, b) => { const [x, y, w, h] = rects(a, b)[0]; return [x + w / 2, y + h / 2]; };

  function render(at, t) {
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === pi)));
    const pg = PAGES_[pi];
    const hs = pg.head.length;
    const used = (i) => i === 0 || i === 3 || i === 4 || i === 5 || i === 6 || i >= 8;
    for (let i = 0; i < 12; i++) {
      const box = q(`anat-b${i}`);
      if (i >= hs) continue;
      box.setAttribute('stroke', at === 1 && used(i) ? '#2d6a4f' : '#d3d9c6');
      box.setAttribute('stroke-width', at === 1 && used(i) ? 2 : 1);
    }
    mark.replaceChildren();
    const i = at - 2;
    let ptrText = 'Step reads the header, then each pointer.';
    let hexText = '';
    let lineText = '';
    let whereText = '';
    let text;
    const type = pg.interior ? 'an interior page of a table, 0x05' : 'a leaf of a table, 0x0d';
    if (at === 0) {
      text = `Page ${pg.page} as it sits in pets.db, ${num(P)} bytes. The cells sit at the back, the pointers to them at the front, and the space between is free. Press Play or Step.`;
    } else if (at === 1) {
      for (const r of rects(0, hs)) mark.append(svgEl('rect', { x: r[0] - 1, y: r[1] - 1, width: r[2] + 2, height: r[3] + 2 }));
      ptrText = `type ${hex2(pg.head[0])} · ${pg.n} cells · cells start at byte ${num(pg.content)}`;
      text = `The header. Byte 0 is the page type: ${type}. Bytes 3–4 count the cells: ${hex2(pg.head[3])} ${hex2(pg.head[4])} = ${pg.n}. Bytes 5–6 say where the cell content starts: ${hex2(pg.head[5])} ${hex2(pg.head[6])} = ${num(pg.content)}.`
        + (pg.interior ? ` An interior page has 4 more header bytes, 8–11: its right-most child, page ${(pg.head[8] << 24) + (pg.head[9] << 16) + (pg.head[10] << 8) + pg.head[11]}.` : '')
        + ` The pointer array ends at byte ${num(pg.ptrEnd)}, so ${num(pg.content - pg.ptrEnd)} bytes are free. The grey fields (free blocks, fragments) matter once rows are deleted.`;
    } else {
      const c = pg.cells[i];
      const pAt = hs + 2 * i;
      const [x1, y1] = centre(pAt, pAt + 2);
      const [x2, y2] = centre(c.at, c.at + Math.min(c.size, GEOM.per - (c.at % GEOM.per)));
      for (const r of rects(pAt, pAt + 2)) mark.append(svgEl('rect', { x: r[0] - 1.5, y: r[1] - 1.5, width: r[2] + 3, height: r[3] + 3 }));
      for (const r of rects(c.at, c.at + c.size)) mark.append(svgEl('rect', { x: r[0] - 0.5, y: r[1] - 1, width: r[2] + 1, height: r[3] + 2 }));
      const len = Math.hypot(x2 - x1, y2 - y1) + 1;
      const k = t < 1 ? ease(t) : 1;
      arrow.setAttribute('d', `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`);
      arrow.setAttribute('stroke-dasharray', `${len}`);
      arrow.setAttribute('stroke-dashoffset', `${len * (1 - k)}`);
      ptrText = `pointer ${i}, bytes ${pAt}–${pAt + 1}: ${hex2(c.at >> 8)} ${hex2(c.at & 255)} = ${num(c.at)}`;
      hexText = c.hex;
      lineText = c.line;
      whereText = `cell ${i + 1} of ${pg.n}: ${c.size} bytes at byte ${num(c.at)}`;
      text = `Cell pointer ${i} says the cell starts at byte ${num(c.at)}: ${c.say}.`;
      if (i === 0) text += pg.interior ? ' The pointers are in rowid order, so a reader can binary-search them.' : ' The pointers are in rowid order. The cells were written from the end of the usable space backwards, so the first row sits at the back.';
      if (i === pg.n - 1) text += ` The last cell written is the lowest one, at byte ${num(pg.content)}: exactly where the header says the content starts.`;
    }
    mark.setAttribute('opacity', at >= 1 ? 1 : 0);
    arrow.setAttribute('opacity', at >= 2 ? 1 : 0);
    q('anat-ptr').textContent = ptrText;
    q('anat-hex').textContent = hexText;
    q('anat-line').textContent = lineText;
    q('anat-where').textContent = whereText;
    if (say.textContent !== text) say.textContent = text;
  }
  const slow = (at) => at <= 4;
  const run = stepper({ count: () => PAGES_[pi].n + 2, render, dur: (at) => (at >= 2 && slow(at) ? 600 : 0), gap: (at) => (slow(at) ? 1600 : 90), ui });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { pi = i; draw(); run.jump(0); }));
  draw();
  run.redraw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="anatomy"]')) mount(img);
''')
# ---------------------------------------------------------------- walk.js
script('walk', f'''
The movable version of walk.svg: the walk of `.rows 2` on pets.db.
Replays minisql (tag {TAG}) with MINISQL_TRACE=1: one step per page read, in the order of the
trace. The cursor's stack comes from the trace's "page" events (page and depth), the rows
printed from its "cell" events, the printed lines from minisql's output, checked against
sqlite3. Overflow pages are read into a spare buffer, not onto the stack. Nothing moves until
Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': walk.markup(), 'WALK': WALK, 'CHILDREN': CHILDREN, 'RANGES': {n: RANGES[n] for n in CHILDREN},
        'CELLS': {n: LEAVES[n]['n'] for n in CHILDREN}, 'PHOTO': {'rowid': PHOTO['rowid'], 'page': PHOTO_PAGE, 'payload': PHOTO['payload'],
        'local': PHOTO['local'], 'index': LEAVES[PHOTO_PAGE]['cells'].index(PHOTO)}, 'OVERFLOW': OVERFLOW, 'ROOM': U - 4, 'N': N,
        'LEAF_XY': [leaf_xy(i) for i in range(len(CHILDREN))], 'GEO': {'x': WR_X, 'y': WR_Y, 'h': WR_H, 'slot': WR_SLOT, 'w': WL_W}}, r'''
function mount(img) {
  const figure = html('figure', 'live walk-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The tree of table pets, walked page by page with a stack, as minisql .rows does.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const pages = [2, ...CHILDREN, ...OVERFLOW];
  const last = WALK.length + 1;

  function render(at, t) {
    const done = WALK.slice(0, Math.min(at, WALK.length));
    const now = at >= 1 && at <= WALK.length ? WALK[at - 1] : null;
    const read = new Set(done.map((w) => w.page));
    for (const n of pages) {
      const box = q(`walk-p${n}`);
      const current = now && now.page === n;
      box.setAttribute('stroke', current ? '#2d6a4f' : read.has(n) ? '#26392f' : '#5d6b60');
      box.setAttribute('stroke-width', current ? 2.6 : 1);
      box.setAttribute('opacity', at === 0 || read.has(n) ? 1 : 0.5);
    }
    const stack = at > WALK.length ? [] : now ? now.stack : [];
    const child = stack.length > 1 ? CHILDREN.indexOf(stack[1]) : -1;
    CHILDREN.forEach((c, i) => {
      q(`walk-slot${i}`).setAttribute('stroke', i === child ? '#2d6a4f' : 'none');
      q(`walk-slot${i}`).setAttribute('stroke-width', 2);
    });
    // One line from the root's slot to the leaf the cursor went down to.
    const edge = q('walk-edge');
    if (child >= 0) {
      const [lx, ly] = LEAF_XY[child];
      edge.setAttribute('d', `M${GEO.x + (child + 0.5) * GEO.slot} ${GEO.y + GEO.h} L${lx + GEO.w / 2} ${ly}`);
    }
    edge.setAttribute('opacity', child >= 0 ? 1 : 0);
    for (let d = 0; d < 2; d++) {
      const on = d < stack.length;
      const k = on && now && d === stack.length - 1 && now.kind !== 'overflow' && t < 1 ? ease(t) : 1;
      q(`walk-f${d}`).setAttribute('opacity', on ? 0.35 + 0.65 * k : 0.35);
      q(`walk-f${d}`).setAttribute('stroke', on ? '#2d6a4f' : '#d3d9c6');
      let label = '';
      if (on && d === 0) label = child >= 0 ? `page 2 · took child ${child + 1} of ${CHILDREN.length}` : `page 2 · next: child 1 of ${CHILDREN.length}`;
      if (on && d === 1) label = now.kind === 'overflow' ? `page ${stack[1]} · leaf, at cell ${PHOTO.index + 1}` : `page ${stack[1]} · leaf, ${CELLS[stack[1]]} cells`;
      q(`walk-ft${d}`).textContent = label;
    }
    const rows = at === 0 ? 0 : at > WALK.length ? N : now.printed;
    const pageReads = Math.min(at, WALK.length);
    q('walk-reads').textContent = `page reads: ${pageReads}`;
    q('walk-rows').textContent = `rows: ${num(rows)}`;
    const line = at === 0 ? '' : at > WALK.length ? WALK[WALK.length - 1].line : now.line;
    q('walk-line').textContent = line && line.length > 22 ? line.slice(0, 21) + '…' : line ?? '';
    q('walk-note').textContent = now && now.page === PHOTO.page ? `row ${PHOTO.rowid} waits for its photo` : '';
    let text;
    if (at === 0) text = 'minisql has read the 100-byte file header; the stack is empty. .rows 2 starts at page 2, the root of table pets. Press Play or Step.';
    else if (at > WALK.length) text = `Page ${CHILDREN[CHILDREN.length - 1]} was the root's last child, so the leaf pops, then the root: the stack is empty and the walk is over. ${WALK.length} page reads: the ${pages.length - OVERFLOW.length} pages of the tree, each once, and the ${OVERFLOW.length} overflow pages. Leaves were visited left to right, so the rows came out in rowid order, 1 to ${num(N)}.`;
    else if (now.kind === 'root') text = `Read page 2 and push it: the stack has one frame, depth 0. It is an interior page with ${CHILDREN.length} children and no rows. The cursor goes down its first child, page ${CHILDREN[0]}.`;
    else if (now.kind === 'overflow') {
      const k = OVERFLOW.indexOf(now.page);
      text = k < OVERFLOW.length - 1
        ? `Read page ${now.page} into a spare buffer, not onto the stack: ${num(ROOM)} more bytes of the photo, and the number of the next overflow page, ${OVERFLOW[k + 1]}.`
        : `Read page ${now.page}: the last ${num(ROOM)} bytes; its next-page number is 0. Row ${PHOTO.rowid} is complete (${num(PHOTO.payload)} bytes) and printed, and the rest of page ${PHOTO.page} follows.`;
    } else {
      const [lo, hi] = RANGES[now.page];
      const i = CHILDREN.indexOf(now.page);
      text = `${i ? `Pop page ${CHILDREN[i - 1]}: back at page 2, whose next child is page ${now.page}. ` : ''}Read page ${now.page} and push it: depth 1. A leaf: .rows decodes its ${CELLS[now.page]} cells in pointer order and prints `;
      text += now.page === PHOTO.page
        ? `rows ${lo} to ${PHOTO.rowid - 1}. Cell ${PHOTO.index + 1}, row ${PHOTO.rowid}, keeps only ${num(PHOTO.local)} of its ${num(PHOTO.payload)} bytes here; the rest is on overflow pages.`
        : `rows ${lo} to ${hi}.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count: last + 1, render, dur: () => 500, gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="walk"]')) mount(img);
''')

# ---------------------------------------------------------------- count.js
script('count', f'''
The movable version of count.svg: .count and .rows walk the same pages of pets.db.
From two runs of minisql (tag {TAG}) with MINISQL_TRACE=1: `.count 2` reads the same {len(TREE_PAGES)}
tree pages as `.rows 2` but no overflow page, and decodes no cell; it adds up bytes 3-4 of each
leaf, the cell count (the trace's "page" events). `.rows 2` decodes one cell per row (its
"cell" events). Nothing moves until Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': count.markup(), 'CHILDREN': CHILDREN, 'CELLS': [CELLS_PER_LEAF[n] for n in CHILDREN],
        'HEADS': [[LEAVES[n]['head'][3], LEAVES[n]['head'][4]] for n in CHILDREN], 'PHOTO_AT': CHILDREN.index(PHOTO_PAGE),
        'OVF': len(OVERFLOW), 'MAXC': MAXC, 'BAR_W': BAR_W}, r'''
function mount(img) {
  const figure = html('figure', 'live count-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'For each leaf, .count reads two header bytes while .rows decodes every cell.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const n = CHILDREN.length;
  const hex2 = (b) => b.toString(16).padStart(2, '0');
  // Steps: 0 before, 1 the root, 2..n+1 one leaf each, then the totals.
  function render(at, t) {
    const leaves = Math.max(0, Math.min(at - 1, n));
    const cur = at - 2;
    let sum = 0;
    let decoded = 0;
    CHILDREN.forEach((p, i) => {
      const on = i < leaves;
      const now = i === cur;
      const k = now && t < 1 ? ease(t) : 1;
      q(`count-row${i}`).setAttribute('opacity', now ? 1 : 0);
      for (const s of ['a', 'b']) {
        q(`count-b${i}${s}`).setAttribute('stroke', now ? '#2d6a4f' : '#d3d9c6');
        q(`count-b${i}${s}`).setAttribute('stroke-width', now ? 2 : 1);
      }
      q(`count-add${i}`).setAttribute('opacity', on ? k : 0);
      q(`count-n${i}`).setAttribute('opacity', on ? k : 0);
      q(`count-bar${i}`).setAttribute('width', on ? BAR_W * CELLS[i] / MAXC * k : 0);
      if (on) { sum += CELLS[i]; decoded += Math.round(CELLS[i] * k); }
    });
    const reads = at === 0 ? 0 : 1 + leaves;
    const ovf = leaves > PHOTO_AT ? OVF : 0;
    q('count-r1').textContent = String(reads);
    q('count-r2').textContent = ovf ? `${reads + ovf} (${reads} + ${ovf} overflow)` : String(reads);
    q('count-c1').textContent = '0';
    q('count-c2').textContent = num(decoded);
    q('count-sum').textContent = num(sum);
    q('count-dec').textContent = num(decoded);
    let text;
    if (at === 0) text = 'Both commands walk the same tree in the same order. The difference is what they do on each leaf. Press Play or Step.';
    else if (at === 1) text = 'Both read page 2, the root, and go down its children. Its cells are page numbers, not rows: neither command counts them.';
    else if (cur < n) {
      const p = CHILDREN[cur];
      text = `Page ${p}: .count reads bytes 3–4 of the header, ${hex2(HEADS[cur][0])} ${hex2(HEADS[cur][1])} = ${CELLS[cur]}, and adds it: one cell per row. .rows finds and decodes all ${CELLS[cur]} cells to print them.`;
      if (cur === PHOTO_AT) text += ` One of them is the photo, so .rows also reads its ${OVF} overflow pages; .count never looks at a cell, so it never learns there is a photo.`;
    } else text = `Both say ${num(sum)}, as sqlite3's count(*) does. .count read ${reads} pages and decoded nothing; .rows read ${reads + OVF} pages and decoded ${num(sum)} cells. Neither can skip a leaf: the only place a leaf's count is written is the leaf itself.`;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count: n + 3, render, dur: (at) => (at >= 2 && at <= n + 1 ? 700 : 0), gap: () => 1400, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="count"]')) mount(img);
''')

# ---------------------------------------------------------------- overflow.js
script('overflow', f'''
The movable version of overflow.svg: where the bytes of a payload of L bytes go.
U = {U} is the usable size of a page of pets.db. The rule is the file format's ("Cell Payload
Overflow Pages") and minisql's local_size (tag {TAG}): X = U - 35; if L <= X all of it stays in
the cell; else M = (U - 12)*32/255 - 23 and K = M + (L - M) mod (U - 4), and the cell keeps K
bytes if K <= X, M if not. The rest goes to overflow pages of U - 4 bytes each. For the photo of
row {PHOTO["rowid"]} the page numbers and next-page numbers are read from pets.db. Choose L
with the slider or a preset, then Play or Step; without JavaScript the plain picture stays.''',
       {'SVG': overflow.markup(), 'U': U, 'X': X, 'M': MIN_LOCAL, 'PHOTO': {'payload': PHOTO['payload'], 'rowid': PHOTO['rowid'], 'page': PHOTO_PAGE,
        'chain': OVERFLOW, 'next': PHOTO_NEXT}, 'PRESETS': OV_PRESETS, 'MAX': 20000}, r'''
function mount(img) {
  const figure = html('figure', 'live overflow-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'A payload split into the part kept in the cell and a chain of overflow pages.');
  const q = (id) => view.getElementById(id);
  const presets = choices('L =', PRESETS.map(([v, name]) => `${num(v)} (${name})`));
  const slider = html('input');
  slider.type = 'range';
  slider.min = '1';
  slider.max = String(MAX);
  slider.value = String(PHOTO.payload);
  slider.setAttribute('aria-label', 'Payload size L in bytes');
  const label = html('label', null, 'L');
  const ui = controls([label, slider]);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, presets.options, ui.bar, say);
  let L = PHOTO.payload;
  const parts = q('ovf-parts');
  const chain = q('ovf-chain');
  const ROOM = U - 4;
  // The site's styles colour every SVG text muted; a text drawn here keeps its own colour inline.
  const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };
  const split = () => {
    if (L <= X) return { spills: false, local: L, K: null, pages: 0 };
    const K = M + ((L - M) % ROOM);
    const local = K <= X ? K : M;
    return { spills: true, local, K, pages: Math.ceil((L - local) / ROOM) };
  };
  const steps = () => (split().spills ? 6 : 3);
  const hex4 = (v) => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].map((b) => b.toString(16).padStart(2, '0')).join(' ');

  function render(at, t) {
    const s = split();
    const real = L === PHOTO.payload;
    presets.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(PRESETS[i][0] === L)));
    if (slider.value !== String(L)) slider.value = String(L);
    // The lines of arithmetic, and the step at which each appears.
    const lines = s.spills ? [
      [0, `L = ${num(L)} bytes${real ? `: row ${PHOTO.rowid}, the photo` : ''}`],
      [1, `X = U − 35 = ${num(X)}. L > X: it spills`],
      [2, `M = (U − 12)·32/255 − 23 = ${M}`],
      [3, 'K = M + (L − M) mod (U − 4)'],
      [3, `   = ${M} + ${num(L - M)} mod ${num(ROOM)} = ${num(s.K)}`],
      [4, s.K <= X ? `K ≤ X: the cell keeps K = ${num(s.local)} B` : `K > X: the cell keeps only M = ${M} B`],
      [5, `${num(L - s.local)} B on ${s.pages} overflow page${s.pages === 1 ? '' : 's'}`],
    ] : [
      [0, `L = ${num(L)} bytes`],
      [1, `X = U − 35 = ${num(X)}. L ≤ X: it all fits`],
      [2, `the cell keeps all ${num(L)} bytes`],
    ];
    for (let i = 0; i < 7; i++) {
      const node = q(`ovf-l${i}`);
      const [k, text] = lines[i] ?? [99, ''];
      node.textContent = text;
      node.setAttribute('opacity', at >= k ? (at === k && k > 0 && t < 1 ? ease(t) : 1) : 0);
    }
    // The payload bar, to scale: the local part, then one piece per overflow page.
    parts.replaceChildren();
    chain.replaceChildren();
    const barOn = s.spills ? at >= 4 : at >= 2;
    const scale = 384 / L;
    if (barOn) {
      parts.append(svgEl('rect', { x: 8, y: 192, width: Math.max(1.5, s.local * scale), height: 20, fill: '#cfe3d4', stroke: '#2d6a4f', 'stroke-width': 1 }));
      for (let k = 0; k < s.pages; k++) {
        const from = s.local + k * ROOM;
        const w = Math.min(ROOM, L - from) * scale;
        parts.append(svgEl('rect', { x: 8 + from * scale, y: 192, width: Math.max(1, w), height: 20, fill: '#f3e6d4', stroke: '#5d6b60', 'stroke-width': 0.8 }));
      }
      parts.append(svgText({ x: 8, y: 230, 'font-size': 13, fill: '#2d6a4f' }, `${num(s.local)} B in the cell`));
      if (s.pages) parts.append(svgText({ x: 392, y: 230, 'font-size': 13, fill: '#5d6b60', 'text-anchor': 'end' }, `${num(L - s.local)} B overflow`));
    }
    // The chain, at the last step: the leaf and at most two overflow pages.
    let foot = '';
    if (s.spills && at >= 5) {
      const k = at === 5 && t < 1 ? ease(t) : 1;
      const boxes = [{ title: real ? `leaf page ${PHOTO.page}` : 'the leaf', body: `${num(s.local)} B + next`, ptr: real ? hex4(PHOTO.chain[0]) : 'page a' }];
      const shown = Math.min(s.pages, 2);
      for (let j = 0; j < shown; j++) {
        const lastOne = j === s.pages - 1;
        const fill = lastOne ? L - s.local - j * ROOM : ROOM;
        boxes.push({ title: real ? `page ${PHOTO.chain[j]}` : `overflow ${j + 1}`, body: `next + ${num(fill)} B`, ptr: real ? hex4(PHOTO.next[j]) : lastOne ? '00 00 00 00' : 'page b' });
      }
      const w = 116;
      const gap = boxes.length > 1 ? (384 - boxes.length * w) / (boxes.length - 1) : 0;
      boxes.forEach((b, j) => {
        const x = 8 + j * (w + gap);
        const g = svgEl('g', { opacity: j === 0 ? 1 : k });
        g.append(svgEl('rect', { x, y: 244, width: w, height: 66, rx: 3, fill: j ? '#f3e6d4' : '#e2e8f3', stroke: '#5d6b60', 'stroke-width': 1 }));
        g.append(svgText({ x: x + w / 2, y: 262, 'font-size': 13, fill: '#26392f', 'font-weight': 600, 'text-anchor': 'middle' }, b.title));
        g.append(svgText({ x: x + w / 2, y: 281, 'font-size': 13, fill: '#5d6b60', 'text-anchor': 'middle' }, b.body));
        g.append(svgText({ x: x + w / 2, y: 300, 'font-size': 13, fill: '#b2573f', 'text-anchor': 'middle', 'font-family': "ui-monospace, 'SF Mono', Menlo, monospace" }, b.ptr));
        if (j) g.append(svgEl('path', { d: `M${x - gap + 2} 277 L${x - 3} 277`, stroke: '#5d6b60', 'stroke-width': 1.2, fill: 'none', 'marker-end': 'url(#ovf-arrow)' }));
        chain.append(g);
      });
      foot = s.pages > shown ? `… and ${s.pages - shown} more overflow pages` : 'each page holds the next page’s number';
    }
    q('ovf-foot').textContent = foot;
    let text;
    const kept = L - s.K;
    if (at === 0) text = `A payload of ${num(L)} bytes is going into a leaf of pets.db, where a page has U = ${num(U)} usable bytes. How much stays in the cell? Press Play or Step, or change L.`;
    else if (!s.spills) text = at === 1 ? `${num(L)} ≤ X = ${num(X)}: the whole payload stays in the cell. X is nearly the whole usable page, less a few bytes for the page header, the cell pointer and the cell's own numbers.` : `Nothing spills: the cell is the payload size, the rowid and all ${num(L)} bytes. Try ${num(X + 1)}, one byte more.`;
    else if (at === 1) text = `${num(L)} is more than X = ${num(X)}, so part of it goes to overflow pages. Each overflow page starts with the number of the next one (4 bytes), so it holds U − 4 = ${num(ROOM)} payload bytes.`;
    else if (at === 2) text = `M = ${M} is the least a spilling cell keeps on its leaf, about an eighth of the page.`;
    else if (at === 3) text = `K is what the cell would keep so that the rest, L − K = ${num(kept)}, is a whole number of overflow pages: ${kept === 0 ? 'none at all' : `${num(kept / ROOM)} × ${num(ROOM)}`}. Whether the cell can keep that much is the next step.`;
    else if (at === 4) text = s.K <= X ? `K fits in a cell (K ≤ X), so the cell keeps K = ${num(s.local)} bytes, and every overflow page is full.` : `K = ${num(s.K)} would not fit in a cell (K > X), so the cell keeps only M = ${M} bytes, and the last overflow page is part empty.`;
    else {
      const more = s.pages === 1 ? 'Reading the row costs 1 more page read.' : `Reading the row costs ${s.pages} more page reads, one after another: a page's number is known only once the page before it has been read.`;
      text = real ? `In pets.db: the cell on page ${PHOTO.page} ends with ${hex4(PHOTO.chain[0])}, page ${PHOTO.chain[0]}; page ${PHOTO.chain[0]} starts with ${hex4(PHOTO.next[0])}, page ${PHOTO.chain[1]}; page ${PHOTO.chain[1]} starts with 00 00 00 00: the end. ${more}` : more;
    }
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: steps, render, dur: () => 450, gap: () => 1700, ui });
  const choose = (v) => { L = Math.max(1, Math.min(MAX, v)); run.jump(0); };
  slider.addEventListener('input', () => choose(Number(slider.value)));
  presets.buttons.forEach((b, i) => b.addEventListener('click', () => choose(PRESETS[i][0])));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="overflow"]')) mount(img);
''')

tmp.cleanup()
print(f'pets.db: P = {P}, U = {U}, X = {X}, M = {MIN_LOCAL}; root {CHILDREN} / {DIVIDERS}; photo {PHOTO["payload"]} B, local {PHOTO["local"]}, chain {OVERFLOW}; sqlite3 {VERSION}')
print('wrote find, anatomy, walk, count, overflow (.svg and .js) and bigtree.svg')
