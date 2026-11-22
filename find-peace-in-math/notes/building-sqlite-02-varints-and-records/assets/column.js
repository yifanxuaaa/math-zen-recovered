// The movable version of column.svg: getting column j.
// wide.db's one row, made by sqlite3 (CREATE TABLE t(a, b, c, d, e, f, g, h); INSERT INTO t VALUES (7, 'apple', NULL, 3.5, -300, x'beef', 'kiwi', 1);) and printed by minisql's .rows 2 as
// 1,7,'apple',NULL,3.5,-300,X'beef','kiwi',1. Its header holds one serial type per column, and a value's place in the body
// is the header size plus the sizes of all values before it. So to reach column j, the serial
// types of columns 0 to j are read, in order, and j sizes are added: work that grows with j.
// Choose a column, then Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-02-varints-and-records.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 252\" width=\"400\" height=\"252\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Getting column e of a record: walking its header</title>\n<desc>The record of wide.db’s one row: a header of 9 bytes (its size, then one serial type per column) and the values after it. To find column e, the serial types before it are read and their sizes added.</desc>\n<defs><pattern id=\"column-hatch\" width=\"4\" height=\"4\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"4\" stroke=\"#9aa59b\" stroke-width=\"2\"/></pattern></defs>\n<text x=\"20.0\" y=\"18.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">wide.db, row 1: a record of 8 columns</text>\n<text x=\"20.0\" y=\"38.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"10\">header: its size, then one serial type per column</text>\n<rect x=\"20.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#f1edd2\" id=\"column-h\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"38.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">09</text>\n<text x=\"38.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">size</text>\n<rect x=\"60.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"column-t0\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"78.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">01</text>\n<text x=\"78.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10\" font-weight=\"600\">a</text>\n<rect x=\"100.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"column-t1\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"118.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">17</text>\n<text x=\"118.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10\" font-weight=\"600\">b</text>\n<rect x=\"140.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"column-t2\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"158.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"158.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10\" font-weight=\"600\">c</text>\n<rect x=\"180.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"column-t3\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"198.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">07</text>\n<text x=\"198.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10\" font-weight=\"600\">d</text>\n<rect x=\"220.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"column-t4\" stroke=\"#2d6a4f\" stroke-width=\"1.6\" rx=\"3\"/>\n<text x=\"238.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">02</text>\n<text x=\"238.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10\" font-weight=\"600\">e</text>\n<rect x=\"260.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#ffffff\" id=\"column-t5\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"278.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">10</text>\n<text x=\"278.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10\" font-weight=\"600\">f</text>\n<rect x=\"300.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#ffffff\" id=\"column-t6\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"318.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">15</text>\n<text x=\"318.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10\" font-weight=\"600\">g</text>\n<rect x=\"340.0\" y=\"44.0\" width=\"36.0\" height=\"26.0\" fill=\"#ffffff\" id=\"column-t7\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"358.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">09</text>\n<text x=\"358.0\" y=\"84.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10\" font-weight=\"600\">h</text>\n<text x=\"20.0\" y=\"106.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"10\">values, back to back: each as wide as its size</text>\n<rect x=\"20.0\" y=\"112.0\" width=\"28.0\" height=\"30.0\" fill=\"url(#column-hatch)\" id=\"column-v0\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"34.0\" y=\"155.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"column-vt0\" font-size=\"9\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">7</text>\n<text x=\"34.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">1</text>\n<rect x=\"51.0\" y=\"112.0\" width=\"60.0\" height=\"30.0\" fill=\"url(#column-hatch)\" id=\"column-v1\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"81.0\" y=\"155.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"column-vt1\" font-size=\"9\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">'apple'</text>\n<text x=\"81.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">5</text>\n<rect x=\"114.0\" y=\"112.0\" width=\"20.0\" height=\"30.0\" fill=\"url(#column-hatch)\" id=\"column-v2\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.0\" y=\"155.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"column-vt2\" font-size=\"9\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">NULL</text>\n<text x=\"124.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">0</text>\n<rect x=\"137.0\" y=\"112.0\" width=\"84.0\" height=\"30.0\" fill=\"url(#column-hatch)\" id=\"column-v3\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"179.0\" y=\"155.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"column-vt3\" font-size=\"9\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">3.5</text>\n<text x=\"179.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">8</text>\n<rect x=\"224.0\" y=\"112.0\" width=\"36.0\" height=\"30.0\" fill=\"#e5efe6\" id=\"column-v4\" stroke=\"#2d6a4f\" stroke-width=\"1.6\" rx=\"3\"/>\n<text x=\"242.0\" y=\"155.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"column-vt4\" font-size=\"9\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">-300</text>\n<text x=\"242.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">2</text>\n<rect x=\"263.0\" y=\"112.0\" width=\"36.0\" height=\"30.0\" fill=\"#ffffff\" id=\"column-v5\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"281.0\" y=\"155.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"column-vt5\" font-size=\"9\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">X'beef'</text>\n<text x=\"281.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">2</text>\n<rect x=\"302.0\" y=\"112.0\" width=\"52.0\" height=\"30.0\" fill=\"#ffffff\" id=\"column-v6\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"328.0\" y=\"155.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"column-vt6\" font-size=\"9\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">'kiwi'</text>\n<text x=\"328.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">4</text>\n<rect x=\"357.0\" y=\"112.0\" width=\"20.0\" height=\"30.0\" fill=\"#ffffff\" id=\"column-v7\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"367.0\" y=\"155.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"column-vt7\" font-size=\"9\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">1</text>\n<text x=\"367.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">0</text>\n<g id=\"column-ptr\" transform=\"translate(224.0 110)\"><path d=\"M0 0 L-5 -8 L5 -8 Z\" fill=\"#2d6a4f\"/></g>\n<text x=\"20.0\" y=\"190.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"column-sum\" font-size=\"11.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">offset of e = 9 + 1 + 5 + 0 + 8 = 23</text>\n<text x=\"20.0\" y=\"210.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"column-count\" font-size=\"11\">serial types read: 5 · sizes added: 4</text>\n<text x=\"20.0\" y=\"232.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"column-value\" font-size=\"12\" font-weight=\"600\">column e = -300</text>\n<text x=\"20.0\" y=\"248.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"9.5\">Hatched: values skipped over. The number in a value is its size in bytes.</text>\n</svg>\n";
const COLS = [{"name": "a", "type": 1, "size": 1, "text": "7", "kind": "a 1-byte integer", "at": 9, "hex": "07"}, {"name": "b", "type": 23, "size": 5, "text": "'apple'", "kind": "text of (23 − 13)/2 = 5 bytes", "at": 10, "hex": "61 70 70 6c 65"}, {"name": "c", "type": 0, "size": 0, "text": "NULL", "kind": "NULL, no bytes", "at": 15, "hex": ""}, {"name": "d", "type": 7, "size": 8, "text": "3.5", "kind": "a double, 8 bytes", "at": 15, "hex": "40 0c 00 00 00 00 00 00"}, {"name": "e", "type": 2, "size": 2, "text": "-300", "kind": "a 2-byte integer", "at": 23, "hex": "fe d4"}, {"name": "f", "type": 16, "size": 2, "text": "X'beef'", "kind": "a blob of (16 − 12)/2 = 2 bytes", "at": 25, "hex": "be ef"}, {"name": "g", "type": 21, "size": 4, "text": "'kiwi'", "kind": "text of (21 − 13)/2 = 4 bytes", "at": 27, "hex": "6b 69 77 69"}, {"name": "h", "type": 9, "size": 0, "text": "1", "kind": "the integer 1, no bytes", "at": 31, "hex": ""}];
const HS = 9;
const POS = [20, 51, 114, 137, 224, 263, 302, 357];
const START = 4;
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
  const figure = html('figure', 'live column-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'A record header walked from the left, adding sizes, to find one column.');
  const q = (id) => view.getElementById(id);
  const pick = html('div', 'live-choice');
  pick.append(html('span', null, 'Column'));
  const buttons = COLS.map((c) => {
    const b = html('button', null, c.name);
    b.type = 'button';
    pick.append(b);
    return b;
  });
  const options = html('div', 'live-options');
  options.append(pick);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);
  let j = START;

  // Steps for column j: 0 the header size, then one per serial type read (columns 0 to j).
  function render(at, t) {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === j)));
    const read = at;                      // serial types read so far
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
    q('column-ptr').setAttribute('transform', `translate(${x.toFixed(1)} ${110})`);
    const added = COLS.slice(0, Math.min(read, j)).map((c) => c.size);
    const offset = HS + added.reduce((a, b) => a + b, 0);
    q('column-sum').textContent = `offset = ${HS}${added.length ? ' + ' + added.join(' + ') : ''} = ${offset}`;
    q('column-count').textContent = `serial types read: ${read} · sizes added: ${added.length}`;
    q('column-value').textContent = found ? `column ${COLS[j].name} = ${COLS[j].text}` : `looking for column ${COLS[j].name}`;
    let text;
    const c = COLS[read - 1];
    if (at === 0) text = `To read column ${COLS[j].name}, start with the header size, ${HS}: the values begin ${HS} bytes into the record. Press Play or Step.`;
    else if (!found) text = `Serial type ${c.type} (column ${c.name}): ${c.kind}. Its value is not wanted, but its size is: skip ${c.size} byte${c.size === 1 ? '' : 's'}.`;
    else text = `Serial type ${COLS[j].type}: ${COLS[j].kind}. Column ${COLS[j].name} starts at byte ${offset} of the record${COLS[j].size ? `: ${COLS[j].hex}` : ''}, which is ${COLS[j].text}. That took ${j + 1} serial types and ${j} additions: column h would take ${COLS.length} and ${COLS.length - 1}. The work grows with j.`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => j + 2, render, dur: (at) => (at === 0 ? 0 : 500), gap: () => 1000, ui });
  buttons.forEach((b, i) => b.addEventListener('click', () => { j = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="column"]')) mount(img);
