// The movable version of header.svg: decode the header.
// The 100 bytes are the first 100 of test.db, made by sqlite3. Each Step runs one line of
// decode() in src/file.c at tag minisql-01: the line is marked, its bytes light up in the grid, the
// value is built one byte at a time, and the .dbinfo line it fills appears. At the end the 16 lines
// are those sqlite3 prints. Choosing a byte jumps to the line that reads it (or, for bytes decode()
// does not read, shows what they are). Nothing moves until Play or Step; without JavaScript the
// plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-01-file-and-pages.py; do not edit by hand.
const BYTES = [83, 81, 76, 105, 116, 101, 32, 102, 111, 114, 109, 97, 116, 32, 51, 0, 16, 0, 1, 1, 12, 64, 32, 32, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 46, 141, 248];
const FIELDS = [{"from": 0, "to": 16, "name": "Magic string", "colour": "#e5efe6", "group": "how", "means": "15 characters “SQLite format 3” and a zero byte: the answer to “is this SQLite at all?”."}, {"from": 16, "to": 18, "name": "Page size", "colour": "#f3e6d4", "group": "how", "means": "P, the size of every page. A power of two from 512 to 65,536; 65,536 does not fit in two bytes, so it is stored as 00 01."}, {"from": 18, "to": 19, "name": "Write format", "colour": "#e2e8f3", "group": "how", "means": "How changes are saved: 1 with a rollback journal (Lesson 14), 2 with a write-ahead log (Lesson 16). A program that does not know the write format may still read the file."}, {"from": 19, "to": 20, "name": "Read format", "colour": "#e2e8f3", "group": "how", "means": "The same two choices. A program that does not know the read format must refuse the file."}, {"from": 20, "to": 21, "name": "Reserved bytes", "colour": "#efe2ec", "group": "how", "means": "R, bytes at the end of every page that SQLite leaves alone, for builds that keep their own data there (a checksum, encryption). Apple’s sqlite3 reserves 12 and does not say why."}, {"from": 21, "to": 24, "name": "Payload fractions", "colour": "#f1edd2", "group": "how", "means": "How much of one row may stay on its page before the rest spills onto overflow pages (Lesson 3). Fixed at 64, 32 and 32."}, {"from": 24, "to": 28, "name": "File change counter", "colour": "#dcecec", "group": "size", "means": "Goes up by one each time a program commits a change to the file."}, {"from": 28, "to": 32, "name": "Page count", "colour": "#ece7e0", "group": "size", "means": "The number of pages in the file, as the last writer saw it. Trusted only when it is not zero and offset 92 equals offset 24."}, {"from": 32, "to": 36, "name": "First freelist page", "colour": "#e5efe6", "group": "later", "means": "Free pages are pages the file owns but no longer uses, kept for reuse (Lesson 10). This is the first page of their list; 0 means none. .dbinfo does not print it."}, {"from": 36, "to": 40, "name": "Freelist page count", "colour": "#e5efe6", "group": "later", "means": "How many free pages there are."}, {"from": 40, "to": 44, "name": "Schema cookie", "colour": "#f3e6d4", "group": "later", "means": "The schema is the list of tables and indexes (Lesson 4). This number goes up each time it changes, so a program knows to read it again (Lesson 13)."}, {"from": 44, "to": 48, "name": "Schema format", "colour": "#f3e6d4", "group": "later", "means": "Which schema features the file may use, 1 to 4. Format 4 exists since SQLite 3.3.0 (2006); new files were made with 1 until 3.7.10 (2012)."}, {"from": 48, "to": 52, "name": "Default cache size", "colour": "#e2e8f3", "group": "later", "means": "A suggested number of pages to keep in memory. 0 means “use the default”. The pager (Lesson 9) has its own."}, {"from": 52, "to": 56, "name": "Autovacuum top root", "colour": "#efe2ec", "group": "later", "means": "Not zero when the file shrinks itself after deletes (autovacuum). minisql never does."}, {"from": 56, "to": 60, "name": "Text encoding", "colour": "#f1edd2", "group": "how", "means": "How text is stored: 1 UTF-8, 2 UTF-16 little-endian, 3 UTF-16 big-endian."}, {"from": 60, "to": 64, "name": "User version", "colour": "#dcecec", "group": "free", "means": "Free for the application that uses the file, for example to number its own versions."}, {"from": 64, "to": 68, "name": "Incremental vacuum", "colour": "#efe2ec", "group": "later", "means": "Not zero when that shrinking happens only on request."}, {"from": 68, "to": 72, "name": "Application id", "colour": "#dcecec", "group": "free", "means": "Free for the application, to mark files as its own."}, {"from": 72, "to": 92, "name": "Reserved for expansion", "colour": "#ece7e0", "group": "free", "means": "Twenty bytes kept zero for future versions. Nobody reads them."}, {"from": 92, "to": 96, "name": "Version-valid-for", "colour": "#ece7e0", "group": "size", "means": "The change counter at the moment the page count (and the version below) was written. Equal to offset 24 here, so the page count can be trusted."}, {"from": 96, "to": 100, "name": "SQLite version", "colour": "#e5efe6", "group": "size", "means": "The SQLite that last wrote the file, as one number: 3051000 is 3.51.0."}];
const CODE = [[18, "static void decode(struct db_header *x, const uint8_t *h) {"], [19, "    uint32_t size = get2(h + 16);"], [20, "    x->page_size = size == 1 ? 65536 : size;"], [21, "    x->write_format = h[18];"], [22, "    x->read_format = h[19];"], [23, "    x->reserved = h[20];"], [24, "    x->change_counter = get4(h + 24);"], [25, "    x->page_count = get4(h + 28);"], [26, "    x->freelist_trunk = get4(h + 32);"], [27, "    x->freelist_count = get4(h + 36);"], [28, "    x->schema_cookie = get4(h + 40);"], [29, "    x->schema_format = get4(h + 44);"], [30, "    x->cache_size = get4(h + 48);"], [31, "    x->autovacuum_root = get4(h + 52);"], [32, "    x->text_encoding = get4(h + 56);"], [33, "    x->user_version = get4(h + 60);"], [34, "    x->incremental_vacuum = get4(h + 64);"], [35, "    x->application_id = get4(h + 68);"], [36, "    x->version_valid_for = get4(h + 92);"], [37, "    x->sqlite_version = get4(h + 96);"], [38, "}"]];
const STEPS = [{"line": 19, "from": 16, "to": 18, "how": "get2", "value": 4096, "name": "size", "dbinfo": null, "field": 1}, {"line": 20, "from": 16, "to": 18, "how": "cond", "value": 4096, "name": "page_size", "dbinfo": 0, "field": 1}, {"line": 21, "from": 18, "to": 19, "how": "byte", "value": 1, "name": "write_format", "dbinfo": 1, "field": 2}, {"line": 22, "from": 19, "to": 20, "how": "byte", "value": 1, "name": "read_format", "dbinfo": 2, "field": 3}, {"line": 23, "from": 20, "to": 21, "how": "byte", "value": 12, "name": "reserved", "dbinfo": 3, "field": 4}, {"line": 24, "from": 24, "to": 28, "how": "get4", "value": 2, "name": "change_counter", "dbinfo": 4, "field": 6}, {"line": 25, "from": 28, "to": 32, "how": "get4", "value": 2, "name": "page_count", "dbinfo": 5, "field": 7}, {"line": 26, "from": 32, "to": 36, "how": "get4", "value": 0, "name": "freelist_trunk", "dbinfo": null, "field": 8}, {"line": 27, "from": 36, "to": 40, "how": "get4", "value": 0, "name": "freelist_count", "dbinfo": 6, "field": 9}, {"line": 28, "from": 40, "to": 44, "how": "get4", "value": 1, "name": "schema_cookie", "dbinfo": 7, "field": 10}, {"line": 29, "from": 44, "to": 48, "how": "get4", "value": 4, "name": "schema_format", "dbinfo": 8, "field": 11}, {"line": 30, "from": 48, "to": 52, "how": "get4", "value": 0, "name": "cache_size", "dbinfo": 9, "field": 12}, {"line": 31, "from": 52, "to": 56, "how": "get4", "value": 0, "name": "autovacuum_root", "dbinfo": 10, "field": 13}, {"line": 32, "from": 56, "to": 60, "how": "get4", "value": 1, "name": "text_encoding", "dbinfo": 12, "field": 14}, {"line": 33, "from": 60, "to": 64, "how": "get4", "value": 0, "name": "user_version", "dbinfo": 13, "field": 15}, {"line": 34, "from": 64, "to": 68, "how": "get4", "value": 0, "name": "incremental_vacuum", "dbinfo": 11, "field": 16}, {"line": 35, "from": 68, "to": 72, "how": "get4", "value": 0, "name": "application_id", "dbinfo": 14, "field": 17}, {"line": 36, "from": 92, "to": 96, "how": "get4", "value": 2, "name": "version_valid_for", "dbinfo": null, "field": 19}, {"line": 37, "from": 96, "to": 100, "how": "get4", "value": 3051000, "name": "sqlite_version", "dbinfo": 15, "field": 20}];
const DBINFO = ["database page size:  4096", "write format:        1", "read format:         1", "reserved bytes:      12", "file change counter: 2", "database page count: 2", "freelist page count: 0", "schema cookie:       1", "schema format:       4", "default cache size:  0", "autovacuum top root: 0", "incremental vacuum:  0", "text encoding:       1 (utf8)", "user version:        0", "application id:      0", "software version:    3051000", "number of tables:    1", "number of indexes:   0", "number of triggers:  0", "number of views:     0", "schema size:         19", "data version         2"];
const TAG = "minisql-01";
const NS = 'http://www.w3.org/2000/svg';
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
