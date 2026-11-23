// The movable version of short.svg: SELECT * FROM stock in scan.db. The number of values in
// each row's record is read from the file (made by the tagged make.sh), the DEFAULTs are
// sqlite3's own reading of the CREATE statement (PRAGMA table_info), and the printed lines are
// minisql's at tag minisql-05, checked against sqlite3. Nothing moves until Play or Step.
// Written by math-zen/tools/figures/building-sqlite-05-full-table-scan.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 252\" width=\"400\" height=\"252\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Rows written before ALTER TABLE ADD COLUMN, and the DEFAULTs that fill them in</title>\n<desc>Table stock has 9 columns: item, qty, price, note, code, flag, delta, ratio, later. Rows 1 and 2 were written when it had 2, so their records hold 2 values; the other 7 come from the DEFAULTs in the CREATE statement, or NULL. Row 3 holds all 9.</desc>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">Table stock: 9 columns, rows of 2 and of 9</text>\n<text x=\"27.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">item</text>\n<text x=\"27.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\"></text>\n<text x=\"70.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">qty</text>\n<text x=\"70.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\"></text>\n<text x=\"113.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">price</text>\n<text x=\"113.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\">2</text>\n<text x=\"156.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">note</text>\n<text x=\"156.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\">'none'</text>\n<text x=\"199.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">code</text>\n<text x=\"199.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\">x'4142</text>\n<text x=\"199.5\" y=\"76.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\">43'</text>\n<text x=\"242.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">flag</text>\n<text x=\"242.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\">TRUE</text>\n<text x=\"285.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">delta</text>\n<text x=\"285.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\">-7</text>\n<text x=\"328.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">ratio</text>\n<text x=\"328.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\">0.25</text>\n<text x=\"371.5\" y=\"46.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">later</text>\n<text x=\"371.5\" y=\"62.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"94.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">DEFAULT above each column; row by row below</text>\n<rect x=\"7.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"27.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-0\" font-size=\"13\"></text>\n<rect x=\"50.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"70.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-1\" font-size=\"13\"></text>\n<rect x=\"93.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"113.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-2\" font-size=\"13\"></text>\n<rect x=\"136.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"156.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-3\" font-size=\"13\"></text>\n<rect x=\"179.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"199.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-4\" font-size=\"13\"></text>\n<rect x=\"222.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"242.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-5\" font-size=\"13\"></text>\n<rect x=\"265.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"285.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-6\" font-size=\"13\"></text>\n<rect x=\"308.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"328.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-7\" font-size=\"13\"></text>\n<rect x=\"351.0\" y=\"104.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c0-8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"371.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t0-8\" font-size=\"13\"></text>\n<rect x=\"7.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"27.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-0\" font-size=\"13\"></text>\n<rect x=\"50.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"70.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-1\" font-size=\"13\"></text>\n<rect x=\"93.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"113.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-2\" font-size=\"13\"></text>\n<rect x=\"136.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"156.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-3\" font-size=\"13\"></text>\n<rect x=\"179.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"199.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-4\" font-size=\"13\"></text>\n<rect x=\"222.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"242.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-5\" font-size=\"13\"></text>\n<rect x=\"265.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"285.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-6\" font-size=\"13\"></text>\n<rect x=\"308.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"328.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-7\" font-size=\"13\"></text>\n<rect x=\"351.0\" y=\"138.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c1-8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"371.5\" y=\"156.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t1-8\" font-size=\"13\"></text>\n<rect x=\"7.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"27.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-0\" font-size=\"13\"></text>\n<rect x=\"50.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"70.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-1\" font-size=\"13\"></text>\n<rect x=\"93.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"113.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-2\" font-size=\"13\"></text>\n<rect x=\"136.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"156.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-3\" font-size=\"13\"></text>\n<rect x=\"179.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"199.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-4\" font-size=\"13\"></text>\n<rect x=\"222.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"242.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-5\" font-size=\"13\"></text>\n<rect x=\"265.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"285.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-6\" font-size=\"13\"></text>\n<rect x=\"308.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"328.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-7\" font-size=\"13\"></text>\n<rect x=\"351.0\" y=\"172.0\" width=\"41.0\" height=\"26.0\" fill=\"#ffffff\" id=\"sh-c2-8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" stroke-dasharray=\"3 2\"/>\n<text x=\"371.5\" y=\"190.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"sh-t2-8\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"220.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"sh-line\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"242.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"sh-note\" font-size=\"13\"></text>\n</svg>\n";
const COLS = [["item", ""], ["qty", ""], ["price", "2"], ["note", "'none'"], ["code", "x'414243'"], ["flag", "TRUE"], ["delta", "-7"], ["ratio", "0.25"], ["later", ""]];
const LINES = ["bone|3|2.0|none|ABC|1|-7|0.25|", "ball|1|2.0|none|ABC|1|-7|0.25|", "leash|2|9.5|red||0|1|0.5|set"];
const NVALS = [2, 2, 9];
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
const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };
const MONO = "ui-monospace, 'SF Mono', Menlo, monospace";
function caption(figure) {
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(say);
  return (text) => { if (say.textContent !== text) say.textContent = text; };
}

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
