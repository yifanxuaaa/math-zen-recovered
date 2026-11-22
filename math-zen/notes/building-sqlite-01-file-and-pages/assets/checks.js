// The movable version of checks.svg: is this a database?
// Six of minisql's test files (tests/fixtures/make.sh) go through the checks of db_open in
// src/file.c at tag minisql-01, in order. A file stops at the first check it fails, and the
// picture shows the message sqlite3 really printed for it and the one minisql printed. Play sends
// all six through; Step moves one check; the file buttons start one file. Nothing moves until a
// button is pressed; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-01-file-and-pages.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 356\" width=\"400\" height=\"356\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Six files through the checks of db_open</title>\n<desc>The nine checks db_open makes, in order, with a test file passing through them; the file stops at the first check it fails, with the message sqlite3 gives.</desc>\n<text x=\"20.0\" y=\"18.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-name\" font-size=\"13\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">basic.db</text>\n<text x=\"20.0\" y=\"34.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"checks-recipe\" font-size=\"10.5\">sqlite3: a table and two rows · 8,192 bytes</text>\n<text x=\"20.0\" y=\"52.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"checks-bytes\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">first bytes: 53 51 4c 69 74 65 20 66 6f 72 6d 61</text>\n<text x=\"20.0\" y=\"72.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">db_open’s checks, in order</text>\n<text x=\"380.0\" y=\"72.0\" text-anchor=\"end\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">seen</text>\n<circle id=\"checks-dot-0\" cx=\"30\" cy=\"84\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"87.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-0\" font-size=\"10\" font-weight=\"600\">1</text>\n<text x=\"46.0\" y=\"88.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-0\" font-size=\"11\">The file opens</text>\n<text x=\"380.0\" y=\"88.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-0\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<circle id=\"checks-dot-1\" cx=\"30\" cy=\"108\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"111.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-1\" font-size=\"10\" font-weight=\"600\">2</text>\n<text x=\"46.0\" y=\"112.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-1\" font-size=\"11\">It is not empty</text>\n<text x=\"380.0\" y=\"112.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-1\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<circle id=\"checks-dot-2\" cx=\"30\" cy=\"132\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"135.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-2\" font-size=\"10\" font-weight=\"600\">3</text>\n<text x=\"46.0\" y=\"136.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-2\" font-size=\"11\">Read up to 100 bytes at offset 0</text>\n<text x=\"380.0\" y=\"136.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-2\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<circle id=\"checks-dot-3\" cx=\"30\" cy=\"156\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"159.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-3\" font-size=\"10\" font-weight=\"600\">4</text>\n<text x=\"46.0\" y=\"160.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-3\" font-size=\"11\">Bytes 0–15 are “SQLite format 3” and 00</text>\n<text x=\"380.0\" y=\"160.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-3\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<circle id=\"checks-dot-4\" cx=\"30\" cy=\"180\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"183.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-4\" font-size=\"10\" font-weight=\"600\">5</text>\n<text x=\"46.0\" y=\"184.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-4\" font-size=\"11\">All 100 header bytes are there</text>\n<text x=\"380.0\" y=\"184.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-4\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<circle id=\"checks-dot-5\" cx=\"30\" cy=\"204\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"207.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-5\" font-size=\"10\" font-weight=\"600\">6</text>\n<text x=\"46.0\" y=\"208.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-5\" font-size=\"11\">Read format (byte 19) is at most 2</text>\n<text x=\"380.0\" y=\"208.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-5\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<circle id=\"checks-dot-6\" cx=\"30\" cy=\"228\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"231.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-6\" font-size=\"10\" font-weight=\"600\">7</text>\n<text x=\"46.0\" y=\"232.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-6\" font-size=\"11\">Bytes 21–23 are 64, 32, 32</text>\n<text x=\"380.0\" y=\"232.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-6\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<circle id=\"checks-dot-7\" cx=\"30\" cy=\"252\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"255.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-7\" font-size=\"10\" font-weight=\"600\">8</text>\n<text x=\"46.0\" y=\"256.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-7\" font-size=\"11\">P is a power of two, at least 512</text>\n<text x=\"380.0\" y=\"256.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-7\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<circle id=\"checks-dot-8\" cx=\"30\" cy=\"276\" r=\"9\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"1.2\"/>\n<text x=\"30.0\" y=\"279.5\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"checks-mark-8\" font-size=\"10\" font-weight=\"600\">9</text>\n<text x=\"46.0\" y=\"280.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-label-8\" font-size=\"11\">U = P − R is at least 480</text>\n<text x=\"380.0\" y=\"280.0\" text-anchor=\"end\" fill=\"#5d6b60\" id=\"checks-seen-8\" font-size=\"9.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"14.0\" y=\"292.0\" width=\"372.0\" height=\"54.0\" fill=\"#f7f8f3\" id=\"checks-box\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"4\"/>\n<text x=\"24.0\" y=\"310.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-out-1\" font-size=\"11\">Press Play or Step to send the file through.</text>\n<text x=\"24.0\" y=\"328.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"checks-out-2\" font-size=\"11\"></text>\n</svg>\n";
const CHECKS = [{"name": "basic.db", "recipe": "sqlite3: a table and two rows", "size": 8192, "first": "53 51 4c 69 74 65 20 66 6f 72 6d 61", "gates": [{"seen": "8,192 bytes", "ok": true}, {"seen": "8,192 bytes", "ok": true}, {"seen": "100 bytes read", "ok": true}, {"seen": "53 51 4c … 33 00", "ok": true}, {"seen": "100 of 100", "ok": true}, {"seen": "1", "ok": true}, {"seen": "64, 32, 32", "ok": true}, {"seen": "10 00 → 4,096", "ok": true}, {"seen": "4,096 − 12 = 4,084", "ok": true}], "P": 4096, "U": 4084, "M": 2, "trusted": true}, {"name": "p65536.db", "recipe": "sqlite3, with PRAGMA page_size = 65536", "size": 131072, "first": "53 51 4c 69 74 65 20 66 6f 72 6d 61", "gates": [{"seen": "131,072 bytes", "ok": true}, {"seen": "131,072 bytes", "ok": true}, {"seen": "100 bytes read", "ok": true}, {"seen": "53 51 4c … 33 00", "ok": true}, {"seen": "100 of 100", "ok": true}, {"seen": "1", "ok": true}, {"seen": "64, 32, 32", "ok": true}, {"seen": "00 01 → 65,536", "ok": true}, {"seen": "65,536 − 12 = 65,524", "ok": true}], "P": 65536, "U": 65524, "M": 2, "trusted": true}, {"name": "text.db", "recipe": "the six bytes \"hello\" and a newline", "size": 6, "first": "68 65 6c 6c 6f 0a", "gates": [{"seen": "6 bytes", "ok": true}, {"seen": "6 bytes", "ok": true}, {"seen": "6 bytes read", "ok": true}, {"seen": "68 65 6c 6c 6f 0a …", "ok": false}], "sqlite3": "error: file is not a database", "minisql": "error: file is not a database", "line": 51}, {"name": "short.db", "recipe": "the first 50 bytes of basic.db", "size": 50, "first": "53 51 4c 69 74 65 20 66 6f 72 6d 61", "gates": [{"seen": "50 bytes", "ok": true}, {"seen": "50 bytes", "ok": true}, {"seen": "50 bytes read", "ok": true}, {"seen": "53 51 4c … 33 00", "ok": true}, {"seen": "50 of 100", "ok": false}], "sqlite3": "error: database disk image is malformed", "minisql": "error: database disk image is malformed", "line": 52}, {"name": "badpage.db", "recipe": "basic.db with bytes 16–17 set to 03 e8", "size": 8192, "first": "53 51 4c 69 74 65 20 66 6f 72 6d 61", "gates": [{"seen": "8,192 bytes", "ok": true}, {"seen": "8,192 bytes", "ok": true}, {"seen": "100 bytes read", "ok": true}, {"seen": "53 51 4c … 33 00", "ok": true}, {"seen": "100 of 100", "ok": true}, {"seen": "1", "ok": true}, {"seen": "64, 32, 32", "ok": true}, {"seen": "03 e8 → 1,000", "ok": false}], "sqlite3": "error: file is not a database", "minisql": "error: file is not a database", "line": 59}, {"name": "empty.db", "recipe": "a file of zero bytes", "size": 0, "first": "(nothing)", "gates": [{"seen": "0 bytes", "ok": true}, {"seen": "0 bytes", "ok": false}], "sqlite3": "unable to read database header", "minisql": "error: unable to read database header", "line": 46}];
const GATES = [[44, "The file opens"], [46, "It is not empty"], [50, "Read up to 100 bytes at offset 0"], [51, "Bytes 0–15 are “SQLite format 3” and 00"], [52, "All 100 header bytes are there"], [57, "Read format (byte 19) is at most 2"], [58, "Bytes 21–23 are 64, 32, 32"], [59, "P is a power of two, at least 512"], [61, "U = P − R is at least 480"]];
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
