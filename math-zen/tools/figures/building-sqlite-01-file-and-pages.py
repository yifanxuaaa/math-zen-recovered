"""Pictures for Building a SQLite, lesson 1: the file as pages, and the 100-byte header.

The database is made here by the system's sqlite3, so every byte shown is real:
  pages.svg   the file as a row of pages, with the header and the reserved bytes
  header.svg  the 100 header bytes, 16 to a row, coloured by field
  header.js   the same bytes as buttons: choose a field to see how it decodes
Usage: python3 building-sqlite-01-file-and-pages.py OUT_DIR
"""
import json, os, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE

out = sys.argv[1]
os.makedirs(out, exist_ok=True)

with tempfile.TemporaryDirectory() as tmp:
    path = os.path.join(tmp, 'lesson.db')
    subprocess.run(['sqlite3', path, "CREATE TABLE t(a, b); WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 40) INSERT INTO t SELECT x, zeroblob(300) FROM c;"], check=True)
    data = open(path, 'rb').read()

H = data[:100]
be = lambda a, b: int.from_bytes(H[a:b], 'big')
page_size = be(16, 18) or 0
page_size = 65536 if page_size == 1 else page_size
reserved = H[20]
usable = page_size - reserved
pages = len(data) // page_size
assert H[:16] == b'SQLite format 3\0' and be(28, 32) == pages

hexs = lambda a, b: ' '.join(f'{x:02x}' for x in H[a:b])
version = be(96, 100)
enc = {1: 'UTF-8', 2: 'UTF-16le', 3: 'UTF-16be'}.get(be(56, 60), 'unknown')

# Each field: (first, last + 1, name, colour, how it decodes, what it means)
SOFT = ['#e5efe6', '#f3e6d4', '#e2e8f3', '#efe2ec', '#f1edd2', '#dcecec', '#ece7e0']
def four(a, name, meaning, colour):
    return (a, a + 4, name, colour, f'{hexs(a, a + 4)} = {be(a, a + 4):,}', meaning)
FIELDS = [
    (0, 16, 'Magic string', SOFT[0], f'"SQLite format 3" and a zero byte', 'Every SQLite database starts with these 16 bytes; anything else is not a database.'),
    (16, 18, 'Page size', SOFT[1], f'{hexs(16, 18)} = {H[16]} × 256 + {H[17]} = {be(16, 18):,}', f'P = {page_size:,} bytes. A power of two from 512 to 65,536; 65,536 does not fit in two bytes, so it is stored as 1.'),
    (18, 19, 'Write format', SOFT[2], f'{H[18]}', '1 for a rollback journal, 2 for write-ahead logging (Lessons 14 and 16).'),
    (19, 20, 'Read format', SOFT[2], f'{H[19]}', 'The same choice; a reader that does not know a value above 2 must refuse the file.'),
    (20, 21, 'Reserved bytes', SOFT[3], f'{H[20]}', f'Unused bytes at the end of every page. Here {reserved}, so each page can use U = {page_size:,} − {reserved} = {usable:,} bytes.'),
    (21, 24, 'Payload fractions', SOFT[4], f'{hexs(21, 24)} = {H[21]}, {H[22]}, {H[23]}', 'Must be 64, 32 and 32. They once let a file choose how full a page may get; now they are fixed.'),
    four(24, 'File change counter', 'Goes up each time a program changes the file.', SOFT[5]),
    four(28, 'Page count', f'N = {pages} pages. Trusted only when the counter at 92 equals the one at 24; otherwise N = file size / P.', SOFT[6]),
    (32, 40, 'Freelist', SOFT[0], f'trunk page {be(32, 36)}, {be(36, 40)} free pages', 'Pages the file owns but does not use (Lesson 10).'),
    four(40, 'Schema cookie', 'Goes up each time the schema changes, so readers know to read it again (Lesson 13).', SOFT[1]),
    four(44, 'Schema format', 'Which features of the schema the file may use; 4 for any file written since 2006.', SOFT[1]),
    four(48, 'Default cache size', 'A suggested number of pages to cache (Lesson 9).', SOFT[2]),
    four(52, 'Autovacuum top root', '0 when the file does not shrink itself.', SOFT[3]),
    (56, 60, 'Text encoding', SOFT[4], f'{hexs(56, 60)} = {be(56, 60)}', f'{enc}: 1 is UTF-8, 2 UTF-16le, 3 UTF-16be.'),
    four(60, 'User version', 'Free for the program that uses the file.', SOFT[5]),
    four(64, 'Incremental vacuum', '0 unless the file shrinks itself on request.', SOFT[3]),
    four(68, 'Application id', 'A number a program may set to mark files as its own.', SOFT[5]),
    (72, 92, 'Reserved for expansion', SOFT[6], 'all zero', 'Kept zero for future versions.'),
    four(92, 'Version-valid-for', 'The change counter when the page count was last written. Equal to the counter at 24 here, so the page count can be trusted.', SOFT[6]),
    (96, 100, 'SQLite version', SOFT[0], f'{hexs(96, 100)} = {version:,}', f'The version that last wrote the file: {version // 1000000}.{version // 1000 % 1000}.{version % 1000}.'),
]
owner = {}
for i, f in enumerate(FIELDS):
    for b in range(f[0], f[1]):
        owner[b] = i
assert len(owner) == 100

# pages.svg: the file as a row of pages.
W, PW, GAP, X0, Y0, PH = 720, 108, 8, 24, 92, 96
fig = Figure(W, 252, f'A database file of {pages} pages of {page_size:,} bytes')
o = fig.o
o.append('<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#9aa59b" stroke-width="2"/></pattern></defs>')
for p in range(1, pages + 1):
    x = X0 + (p - 1) * (PW + GAP)
    o.append(f'<rect x="{x}" y="{Y0}" width="{PW}" height="{PH}" rx="4" fill="#ffffff" stroke="{MUTED}" stroke-width="1.2"/>')
    o.append(f'<rect x="{x + PW - 7}" y="{Y0 + 1}" width="6" height="{PH - 2}" fill="url(#hatch)"/>')
    fig.text(x + PW / 2, Y0 - 10, f'page {p}', anchor='middle', fill=INK, weight=600, halo=False)
    fig.text(x + 2, Y0 + PH + 18, f'byte {(p - 1) * page_size:,}', halo=False, size=11)
    if p == 1:
        o.append(f'<rect x="{x + 1}" y="{Y0 + 1}" width="16" height="{PH - 2}" fill="{SOFT[1]}" stroke="#c08a4a" stroke-width="1"/>')
        fig.text(x + 26, Y0 + 34, 'B-tree', halo=False, size=11)
        fig.text(x + 26, Y0 + 50, 'page', halo=False, size=11)
        fig.text(x + 26, Y0 + 66, '(Lesson 3)', halo=False, size=11)
fig.text(X0, 30, 'Page p starts at byte (p − 1) · P', fill=INK, weight=600, halo=False, size=13)
fig.text(X0, 48, f'P = {page_size:,}   N = {pages}   file size = N · P = {len(data):,} bytes', halo=False)
fig.text(X0 + 8, Y0 + PH + 44, '▌ the 100-byte header, at the start of page 1', fill='#9a6a30', halo=False)
fig.text(X0 + 330, Y0 + PH + 44, f'▨ {reserved} reserved bytes at the end of every page: U = {usable:,}', halo=False)
fig.save(os.path.join(out, 'pages.svg'))

# header.svg: the 100 bytes, 16 to a row, like `xxd -l 100`.
CW, CH, GX, GY = 34, 30, 52, 44
rows = (100 + 15) // 16
fig = Figure(GX + 16 * CW + 20, GY + rows * CH + 24, 'The 100 bytes of a database header, coloured by field')
fig.text(12, 22, 'The header, 16 bytes to a row', fill=INK, weight=600, halo=False, size=13)
for b in range(100):
    r, c = divmod(b, 16)
    x, y = GX + c * CW, GY + r * CH
    f = FIELDS[owner[b]]
    fig.o.append(f'<rect x="{x}" y="{y}" width="{CW - 2}" height="{CH - 2}" rx="3" fill="{f[3]}" stroke="{RULE}"/>')
    fig.text(x + (CW - 2) / 2, y + 19, f'{H[b]:02x}', anchor='middle', fill=INK, halo=False, size=13)
for r in range(rows):
    fig.text(GX - 8, GY + r * CH + 19, str(r * 16), anchor='end', halo=False, size=11)
fig.save(os.path.join(out, 'header.svg'))

# header.js: the same bytes as buttons; choosing one shows its field and how it decodes.
info = [{'from': a, 'to': b, 'name': n, 'colour': col, 'decode': d, 'means': m} for a, b, n, col, d, m in FIELDS]
js = f'''// The movable version of header.svg, written by tools/figures/building-sqlite-01-file-and-pages.py
// from a database made by sqlite3. Choose a byte to see its field and how it decodes.
// Nothing moves by itself; without JavaScript the plain picture stays.
const BYTES = {json.dumps(list(H))};
const FIELDS = {json.dumps(info, ensure_ascii=False, indent=1)};

function mount(img) {{
  const figure = document.createElement('figure');
  figure.className = 'live live-wide bytes-live';
  const grid = document.createElement('div');
  grid.className = 'bytes';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'The 100 bytes of the header');
  const say = document.createElement('div');
  say.className = 'bytes-say';
  say.setAttribute('aria-live', 'polite');
  const buttons = BYTES.map((value, at) => {{
    const field = FIELDS.findIndex((f) => at >= f.from && at < f.to);
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = value.toString(16).padStart(2, '0');
    b.style.setProperty('--field', FIELDS[field].colour);
    b.setAttribute('aria-label', `byte ${{at}}: ${{FIELDS[field].name}}`);
    b.addEventListener('click', () => choose(field));
    grid.append(b);
    return [b, field];
  }});
  function choose(i) {{
    const f = FIELDS[i];
    for (const [b, field] of buttons) b.classList.toggle('is-on', field === i);
    const span = f.to - f.from === 1 ? `byte ${{f.from}}` : `bytes ${{f.from}}–${{f.to - 1}}`;
    say.innerHTML = '';
    const head = document.createElement('p');
    head.className = 'bytes-name';
    head.textContent = `${{f.name}} · ${{span}}`;
    const decode = document.createElement('p');
    decode.className = 'bytes-decode';
    decode.textContent = f.decode;
    const means = document.createElement('p');
    means.textContent = f.means;
    say.append(head, decode, means);
  }}
  figure.append(grid, say);
  choose(1);
  (img.closest('p') ?? img).replaceWith(figure);
}}

for (const img of document.querySelectorAll('img[data-live="header"]')) mount(img);
'''
open(os.path.join(out, 'header.js'), 'w').write(js)
print(f'{pages} pages of {page_size} bytes, {reserved} reserved; wrote pages.svg, header.svg, header.js')
