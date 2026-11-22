// The movable version of header.svg, written by tools/figures/building-sqlite-01-file-and-pages.py
// from a database made by sqlite3. Choose a byte to see its field and how it decodes.
// Nothing moves by itself; without JavaScript the plain picture stays.
const BYTES = [83, 81, 76, 105, 116, 101, 32, 102, 111, 114, 109, 97, 116, 32, 51, 0, 16, 0, 1, 1, 12, 64, 32, 32, 0, 0, 0, 2, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 46, 141, 248];
const FIELDS = [
 {
  "from": 0,
  "to": 16,
  "name": "Magic string",
  "colour": "#e5efe6",
  "decode": "\"SQLite format 3\" and a zero byte",
  "means": "Every SQLite database starts with these 16 bytes; anything else is not a database."
 },
 {
  "from": 16,
  "to": 18,
  "name": "Page size",
  "colour": "#f3e6d4",
  "decode": "10 00 = 16 × 256 + 0 = 4,096",
  "means": "P = 4,096 bytes. A power of two from 512 to 65,536; 65,536 does not fit in two bytes, so it is stored as 1."
 },
 {
  "from": 18,
  "to": 19,
  "name": "Write format",
  "colour": "#e2e8f3",
  "decode": "1",
  "means": "1 for a rollback journal, 2 for write-ahead logging (Lessons 14 and 16)."
 },
 {
  "from": 19,
  "to": 20,
  "name": "Read format",
  "colour": "#e2e8f3",
  "decode": "1",
  "means": "The same choice; a reader that does not know a value above 2 must refuse the file."
 },
 {
  "from": 20,
  "to": 21,
  "name": "Reserved bytes",
  "colour": "#efe2ec",
  "decode": "12",
  "means": "Unused bytes at the end of every page. Here 12, so each page can use U = 4,096 − 12 = 4,084 bytes."
 },
 {
  "from": 21,
  "to": 24,
  "name": "Payload fractions",
  "colour": "#f1edd2",
  "decode": "40 20 20 = 64, 32, 32",
  "means": "Must be 64, 32 and 32. They once let a file choose how full a page may get; now they are fixed."
 },
 {
  "from": 24,
  "to": 28,
  "name": "File change counter",
  "colour": "#dcecec",
  "decode": "00 00 00 02 = 2",
  "means": "Goes up each time a program changes the file."
 },
 {
  "from": 28,
  "to": 32,
  "name": "Page count",
  "colour": "#ece7e0",
  "decode": "00 00 00 06 = 6",
  "means": "N = 6 pages. Trusted only when the counter at 92 equals the one at 24; otherwise N = file size / P."
 },
 {
  "from": 32,
  "to": 40,
  "name": "Freelist",
  "colour": "#e5efe6",
  "decode": "trunk page 0, 0 free pages",
  "means": "Pages the file owns but does not use (Lesson 10)."
 },
 {
  "from": 40,
  "to": 44,
  "name": "Schema cookie",
  "colour": "#f3e6d4",
  "decode": "00 00 00 01 = 1",
  "means": "Goes up each time the schema changes, so readers know to read it again (Lesson 13)."
 },
 {
  "from": 44,
  "to": 48,
  "name": "Schema format",
  "colour": "#f3e6d4",
  "decode": "00 00 00 04 = 4",
  "means": "Which features of the schema the file may use; 4 for any file written since 2006."
 },
 {
  "from": 48,
  "to": 52,
  "name": "Default cache size",
  "colour": "#e2e8f3",
  "decode": "00 00 00 00 = 0",
  "means": "A suggested number of pages to cache (Lesson 9)."
 },
 {
  "from": 52,
  "to": 56,
  "name": "Autovacuum top root",
  "colour": "#efe2ec",
  "decode": "00 00 00 00 = 0",
  "means": "0 when the file does not shrink itself."
 },
 {
  "from": 56,
  "to": 60,
  "name": "Text encoding",
  "colour": "#f1edd2",
  "decode": "00 00 00 01 = 1",
  "means": "UTF-8: 1 is UTF-8, 2 UTF-16le, 3 UTF-16be."
 },
 {
  "from": 60,
  "to": 64,
  "name": "User version",
  "colour": "#dcecec",
  "decode": "00 00 00 00 = 0",
  "means": "Free for the program that uses the file."
 },
 {
  "from": 64,
  "to": 68,
  "name": "Incremental vacuum",
  "colour": "#efe2ec",
  "decode": "00 00 00 00 = 0",
  "means": "0 unless the file shrinks itself on request."
 },
 {
  "from": 68,
  "to": 72,
  "name": "Application id",
  "colour": "#dcecec",
  "decode": "00 00 00 00 = 0",
  "means": "A number a program may set to mark files as its own."
 },
 {
  "from": 72,
  "to": 92,
  "name": "Reserved for expansion",
  "colour": "#ece7e0",
  "decode": "all zero",
  "means": "Kept zero for future versions."
 },
 {
  "from": 92,
  "to": 96,
  "name": "Version-valid-for",
  "colour": "#ece7e0",
  "decode": "00 00 00 02 = 2",
  "means": "The change counter when the page count was last written. Equal to the counter at 24 here, so the page count can be trusted."
 },
 {
  "from": 96,
  "to": 100,
  "name": "SQLite version",
  "colour": "#e5efe6",
  "decode": "00 2e 8d f8 = 3,051,000",
  "means": "The version that last wrote the file: 3.51.0."
 }
];

function mount(img) {
  const figure = document.createElement('figure');
  figure.className = 'live live-wide bytes-live';
  const grid = document.createElement('div');
  grid.className = 'bytes';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'The 100 bytes of the header');
  const say = document.createElement('div');
  say.className = 'bytes-say';
  say.setAttribute('aria-live', 'polite');
  const buttons = BYTES.map((value, at) => {
    const field = FIELDS.findIndex((f) => at >= f.from && at < f.to);
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = value.toString(16).padStart(2, '0');
    b.style.setProperty('--field', FIELDS[field].colour);
    b.setAttribute('aria-label', `byte ${at}: ${FIELDS[field].name}`);
    b.addEventListener('click', () => choose(field));
    grid.append(b);
    return [b, field];
  });
  function choose(i) {
    const f = FIELDS[i];
    for (const [b, field] of buttons) b.classList.toggle('is-on', field === i);
    const span = f.to - f.from === 1 ? `byte ${f.from}` : `bytes ${f.from}–${f.to - 1}`;
    say.innerHTML = '';
    const head = document.createElement('p');
    head.className = 'bytes-name';
    head.textContent = `${f.name} · ${span}`;
    const decode = document.createElement('p');
    decode.className = 'bytes-decode';
    decode.textContent = f.decode;
    const means = document.createElement('p');
    means.textContent = f.means;
    say.append(head, decode, means);
  }
  figure.append(grid, say);
  choose(1);
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="header"]')) mount(img);
