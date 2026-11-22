// The movable version of trust.svg: when can the page count be trusted?
// A database is written five times by the system's sqlite3, and after each write the bytes at
// offsets 24 (change counter), 28 (page count) and 92 (version-valid-for) are read from the file.
// Writes 1 to 4 are real; 4' is write 4 as a writer older than SQLite 3.7.0 would leave it: the
// change counter goes up, but 28 and 92 keep their old values (copied back by hand). For each
// state the picture shows minisql's M (from its trace) and the page count sqlite3's .dbinfo prints.
// Nothing moves until Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-01-file-and-pages.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 322\" width=\"400\" height=\"322\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Offsets 24, 28 and 92 over five writes</title>\n<desc>A timeline of writes to a database, and the three header numbers at offsets 24 (change counter), 28 (page count) and 92 (version-valid-for) after each.</desc>\n<text x=\"20.0\" y=\"18.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">Offsets 24, 28 and 92 after each write</text>\n<line x1=\"44\" y1=\"40\" x2=\"272\" y2=\"40\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<line x1=\"272\" y1=\"40\" x2=\"352\" y2=\"40\" stroke=\"#b2573f\" stroke-width=\"1.2\" stroke-dasharray=\"4 3\"/>\n<circle id=\"trust-dot-1\" cx=\"44\" cy=\"40\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.4\"/>\n<text x=\"44.0\" y=\"44.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-num-1\" font-size=\"10\" font-weight=\"600\">1</text>\n<text x=\"44.0\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">create</text>\n<text x=\"44.0\" y=\"73.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">table</text>\n<circle id=\"trust-dot-2\" cx=\"120\" cy=\"40\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.4\"/>\n<text x=\"120.0\" y=\"44.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-num-2\" font-size=\"10\" font-weight=\"600\">2</text>\n<text x=\"120.0\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">insert</text>\n<text x=\"120.0\" y=\"73.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">40 rows</text>\n<circle id=\"trust-dot-3\" cx=\"196\" cy=\"40\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.4\"/>\n<text x=\"196.0\" y=\"44.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-num-3\" font-size=\"10\" font-weight=\"600\">3</text>\n<text x=\"196.0\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">update</text>\n<text x=\"196.0\" y=\"73.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">1 row</text>\n<circle id=\"trust-dot-4\" cx=\"272\" cy=\"40\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.4\"/>\n<text x=\"272.0\" y=\"44.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-num-4\" font-size=\"10\" font-weight=\"600\">4</text>\n<text x=\"272.0\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">insert</text>\n<text x=\"272.0\" y=\"73.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">20 rows</text>\n<circle id=\"trust-dot-5\" cx=\"352\" cy=\"40\" r=\"9\" fill=\"#ffffff\" stroke=\"#b2573f\" stroke-width=\"1.4\"/>\n<text x=\"352.0\" y=\"44.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-num-5\" font-size=\"10\" font-weight=\"600\">4′</text>\n<text x=\"352.0\" y=\"62.0\" text-anchor=\"middle\" fill=\"#b2573f\" font-size=\"9.5\">write 4 by an</text>\n<text x=\"352.0\" y=\"73.0\" text-anchor=\"middle\" fill=\"#b2573f\" font-size=\"9.5\">old writer</text>\n<rect x=\"20.0\" y=\"96.0\" width=\"112.0\" height=\"74.0\" fill=\"#ffffff\" id=\"trust-box-24\" stroke=\"#5d6b60\" stroke-width=\"1.2\" rx=\"4\"/>\n<text x=\"28.0\" y=\"112.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"11\" font-weight=\"600\">offset 24</text>\n<text x=\"28.0\" y=\"125.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"9.5\">change counter</text>\n<text x=\"28.0\" y=\"143.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"trust-hex-24\" font-size=\"10.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">·· ·· ·· ··</text>\n<text x=\"124.0\" y=\"163.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"trust-val-24\" font-size=\"20\" font-weight=\"600\">—</text>\n<rect x=\"144.0\" y=\"96.0\" width=\"112.0\" height=\"74.0\" fill=\"#ffffff\" id=\"trust-box-28\" stroke=\"#5d6b60\" stroke-width=\"1.2\" rx=\"4\"/>\n<text x=\"152.0\" y=\"112.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"11\" font-weight=\"600\">offset 28</text>\n<text x=\"152.0\" y=\"125.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"9.5\">page count</text>\n<text x=\"152.0\" y=\"143.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"trust-hex-28\" font-size=\"10.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">·· ·· ·· ··</text>\n<text x=\"248.0\" y=\"163.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"trust-val-28\" font-size=\"20\" font-weight=\"600\">—</text>\n<rect x=\"268.0\" y=\"96.0\" width=\"112.0\" height=\"74.0\" fill=\"#ffffff\" id=\"trust-box-92\" stroke=\"#5d6b60\" stroke-width=\"1.2\" rx=\"4\"/>\n<text x=\"276.0\" y=\"112.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"11\" font-weight=\"600\">offset 92</text>\n<text x=\"276.0\" y=\"125.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"9.5\">version-valid-for</text>\n<text x=\"276.0\" y=\"143.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"trust-hex-92\" font-size=\"10.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">·· ·· ·· ··</text>\n<text x=\"372.0\" y=\"163.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"trust-val-92\" font-size=\"20\" font-weight=\"600\">—</text>\n<text x=\"200.0\" y=\"188.0\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"trust-rule\" font-size=\"11.5\" font-weight=\"600\">before the first write: no file yet</text>\n<text x=\"20.0\" y=\"210.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"trust-file\" font-size=\"10.5\">the file:</text>\n<rect x=\"20.0\" y=\"218.0\" width=\"36.0\" height=\"24.0\" fill=\"#e5efe6\" id=\"trust-page-1\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0\"/>\n<text x=\"38.0\" y=\"234.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-pn-1\" font-size=\"10\" opacity=\"0\">1</text>\n<rect x=\"62.0\" y=\"218.0\" width=\"36.0\" height=\"24.0\" fill=\"#e5efe6\" id=\"trust-page-2\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0\"/>\n<text x=\"80.0\" y=\"234.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-pn-2\" font-size=\"10\" opacity=\"0\">2</text>\n<rect x=\"104.0\" y=\"218.0\" width=\"36.0\" height=\"24.0\" fill=\"#e5efe6\" id=\"trust-page-3\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0\"/>\n<text x=\"122.0\" y=\"234.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-pn-3\" font-size=\"10\" opacity=\"0\">3</text>\n<rect x=\"146.0\" y=\"218.0\" width=\"36.0\" height=\"24.0\" fill=\"#e5efe6\" id=\"trust-page-4\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0\"/>\n<text x=\"164.0\" y=\"234.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-pn-4\" font-size=\"10\" opacity=\"0\">4</text>\n<rect x=\"188.0\" y=\"218.0\" width=\"36.0\" height=\"24.0\" fill=\"#e5efe6\" id=\"trust-page-5\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0\"/>\n<text x=\"206.0\" y=\"234.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-pn-5\" font-size=\"10\" opacity=\"0\">5</text>\n<rect x=\"230.0\" y=\"218.0\" width=\"36.0\" height=\"24.0\" fill=\"#e5efe6\" id=\"trust-page-6\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0\"/>\n<text x=\"248.0\" y=\"234.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-pn-6\" font-size=\"10\" opacity=\"0\">6</text>\n<rect x=\"272.0\" y=\"218.0\" width=\"36.0\" height=\"24.0\" fill=\"#e5efe6\" id=\"trust-page-7\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0\"/>\n<text x=\"290.0\" y=\"234.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"trust-pn-7\" font-size=\"10\" opacity=\"0\">7</text>\n<text x=\"20.0\" y=\"266.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"trust-m\" font-size=\"12\" font-weight=\"600\">minisql’s M:</text>\n<text x=\"20.0\" y=\"284.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"trust-why\" font-size=\"11\"></text>\n<text x=\"20.0\" y=\"304.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"trust-dbinfo\" font-size=\"11\"></text>\n</svg>\n";
const STATES = [{"label": "create table", "what": "create table t(a, b)", "old": false, "b24": [0, 0, 0, 1], "b28": [0, 0, 0, 2], "b92": [0, 0, 0, 1], "c24": 1, "c28": 2, "c92": 1, "size": 8192, "filePages": 2, "minisql": 2, "dbinfo": 2, "sqlite3": 2}, {"label": "insert 40 rows", "what": "the 40 rows of rows.db", "old": false, "b24": [0, 0, 0, 2], "b28": [0, 0, 0, 6], "b92": [0, 0, 0, 2], "c24": 2, "c28": 6, "c92": 2, "size": 24576, "filePages": 6, "minisql": 6, "dbinfo": 6, "sqlite3": 6}, {"label": "update 1 row", "what": "update t set b = zeroblob(10) where a = 1", "old": false, "b24": [0, 0, 0, 3], "b28": [0, 0, 0, 6], "b92": [0, 0, 0, 3], "c24": 3, "c28": 6, "c92": 3, "size": 24576, "filePages": 6, "minisql": 6, "dbinfo": 6, "sqlite3": 6}, {"label": "insert 20 rows", "what": "rows 41 to 60", "old": false, "b24": [0, 0, 0, 4], "b28": [0, 0, 0, 7], "b92": [0, 0, 0, 4], "c24": 4, "c28": 7, "c92": 4, "size": 28672, "filePages": 7, "minisql": 7, "dbinfo": 7, "sqlite3": 7}, {"label": "insert 20 rows, old writer", "what": "rows 41 to 60, by an old writer (hand-patched bytes)", "old": true, "b24": [0, 0, 0, 4], "b28": [0, 0, 0, 6], "b92": [0, 0, 0, 3], "c24": 4, "c28": 6, "c92": 3, "size": 28672, "filePages": 7, "minisql": 7, "dbinfo": 6, "sqlite3": 7}];
const P = 4096;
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
