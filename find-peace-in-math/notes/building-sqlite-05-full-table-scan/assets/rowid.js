// The movable version of rowid.svg: row 1 of owners in vet.db, byte by byte.
// The bytes are the cell of rowid 1 on page 13, read from vet.db (made by the tagged
// make.sh); `.rows owners` and `SELECT * FROM owners` are minisql's output at tag minisql-05, the
// second checked against sqlite3. Nothing moves until Play or Step.
// Written by math-zen/tools/figures/building-sqlite-05-full-table-scan.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 262\" width=\"400\" height=\"262\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Row 1 of owners: the id column holds NULL; the rowid fills it in</title>\n<desc>The CREATE statement says id INTEGER PRIMARY KEY. The cell of row 1 on page 13: 0f 01 04 00 13 1d 41 6e 61 35 35 35 2d 30 31 30 31. Payload size 15, rowid 1, a record header of 4 bytes with serial types 0, 19, 29 (NULL, text of 3 bytes, text of 8), then Ana and 555-0101. SELECT * prints the rowid where the record has NULL: 1|Ana|555-0101.</desc>\n<defs><marker id=\"rid-arrow\" viewBox=\"0 0 8 8\" refX=\"7\" refY=\"4\" markerWidth=\"6\" markerHeight=\"6\" orient=\"auto\"><path d=\"M0 0 L8 4 L0 8 z\" fill=\"#2d6a4f\"/></marker></defs>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">owners, row 1</text>\n<text x=\"8.0\" y=\"44.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">CREATE TABLE owners(</text>\n<text x=\"8.0\" y=\"62.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">  id INTEGER PRIMARY KEY, name TEXT, phone TEXT)</text>\n<rect x=\"30.0\" y=\"49.0\" width=\"182.0\" height=\"18.0\" fill=\"none\" id=\"rid-ipk\" stroke=\"#2d6a4f\" stroke-width=\"1.5\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"88.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">its cell on page 13, 17 bytes</text>\n<rect x=\"8.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"18.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0f</text>\n<rect x=\"30.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"40.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">01</text>\n<rect x=\"52.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"62.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">04</text>\n<rect x=\"74.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"84.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"96.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"106.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">13</text>\n<rect x=\"118.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"128.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">1d</text>\n<rect x=\"140.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"150.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">41</text>\n<rect x=\"162.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"172.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6e</text>\n<rect x=\"184.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"194.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">61</text>\n<rect x=\"206.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"216.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">35</text>\n<rect x=\"228.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"238.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">35</text>\n<rect x=\"250.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"260.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">35</text>\n<rect x=\"272.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b12\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"282.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">2d</text>\n<rect x=\"294.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b13\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"304.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">30</text>\n<rect x=\"316.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b14\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"326.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">31</text>\n<rect x=\"338.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b15\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"348.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">30</text>\n<rect x=\"360.0\" y=\"96.0\" width=\"20.0\" height=\"22.0\" fill=\"#f2f4ee\" id=\"rid-b16\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"370.0\" y=\"112.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">31</text>\n<line x1=\"8.0\" y1=\"121.0\" x2=\"28.0\" y2=\"121.0\" stroke=\"#5d6b60\" stroke-width=\"1\" id=\"rid-u0\" opacity=\"0.35\"/>\n<text x=\"8.0\" y=\"136.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"rid-l0\" font-size=\"13\" opacity=\"0.35\">size</text>\n<line x1=\"30.0\" y1=\"121.0\" x2=\"50.0\" y2=\"121.0\" stroke=\"#5d6b60\" stroke-width=\"1\" id=\"rid-u1\" opacity=\"0.35\"/>\n<text x=\"30.0\" y=\"152.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"rid-l1\" font-size=\"13\" opacity=\"0.35\">rowid</text>\n<line x1=\"52.0\" y1=\"121.0\" x2=\"138.0\" y2=\"121.0\" stroke=\"#5d6b60\" stroke-width=\"1\" id=\"rid-u2\" opacity=\"0.35\"/>\n<text x=\"95.0\" y=\"136.0\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"rid-l2\" font-size=\"13\" opacity=\"0.35\">header</text>\n<line x1=\"140.0\" y1=\"121.0\" x2=\"138.0\" y2=\"121.0\" stroke=\"#5d6b60\" stroke-width=\"1\" id=\"rid-u3\" opacity=\"0.35\"/>\n<text x=\"140.0\" y=\"152.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"rid-l3\" font-size=\"13\" opacity=\"0.35\">id</text>\n<line x1=\"140.0\" y1=\"121.0\" x2=\"204.0\" y2=\"121.0\" stroke=\"#5d6b60\" stroke-width=\"1\" id=\"rid-u4\" opacity=\"0.35\"/>\n<text x=\"172.0\" y=\"136.0\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"rid-l4\" font-size=\"13\" opacity=\"0.35\">name</text>\n<line x1=\"206.0\" y1=\"121.0\" x2=\"380.0\" y2=\"121.0\" stroke=\"#5d6b60\" stroke-width=\"1\" id=\"rid-u5\" opacity=\"0.35\"/>\n<text x=\"293.0\" y=\"152.0\" text-anchor=\"middle\" fill=\"#5d6b60\" id=\"rid-l5\" font-size=\"13\" opacity=\"0.35\">phone</text>\n<text x=\"8.0\" y=\"186.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">printed</text>\n<rect x=\"8.0\" y=\"194.0\" width=\"120.0\" height=\"26.0\" fill=\"#ffffff\" id=\"rid-o0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"212.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">id:</text>\n<text x=\"122.0\" y=\"212.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"rid-ov0\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"140.0\" y=\"194.0\" width=\"120.0\" height=\"26.0\" fill=\"#ffffff\" id=\"rid-o1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"146.0\" y=\"212.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">name:</text>\n<text x=\"254.0\" y=\"212.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"rid-ov1\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"272.0\" y=\"194.0\" width=\"120.0\" height=\"26.0\" fill=\"#ffffff\" id=\"rid-o2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"278.0\" y=\"212.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">phone:</text>\n<text x=\"386.0\" y=\"212.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"rid-ov2\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"244.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"rid-line\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<path id=\"rid-arrow-path\" d=\"M41.0 120 C 41.0 160, 60 170, 60 192\" stroke=\"#2d6a4f\" stroke-width=\"1.6\" fill=\"none\" marker-end=\"url(#rid-arrow)\" opacity=\"0\"/>\n</svg>\n";
const CELL = [15, 1, 4, 0, 19, 29, 65, 110, 97, 53, 53, 53, 45, 48, 49, 48, 49];
const PARTS = [["size", 0, 1], ["rowid", 1, 2], ["header", 2, 6], ["id", 6, 6], ["name", 6, 9], ["phone", 9, 17]];
const TYPES = [0, 19, 29];
const HSIZE = 4;
const PAYLOAD = 15;
const ROWS_LINE = "1,NULL,'Ana','555-0101'";
const SELECT_LINE = "1|Ana|555-0101";
const VALS = ["Ana", "555-0101"];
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
  const figure = html('figure', 'live rowid-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The bytes of row 1 of owners, and how SELECT * prints its id column.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  figure.append(view, ui.bar);
  const say = caption(figure);
  const parts = [[0, 1], [2], [3], [4], [5]]; // the parts shown at steps 1 to 5
  function render(at, t) {
    const shown = new Set(parts.slice(0, at).flat());
    const fresh = new Set(at ? parts[at - 1] ?? [] : []);
    PARTS.forEach(([, a, b], k) => {
      const on = shown.has(k);
      q(`rid-u${k}`).setAttribute('opacity', on ? 1 : 0.35);
      q(`rid-l${k}`).setAttribute('opacity', on ? 1 : 0.35);
      for (let i = a; i < b; i++) {
        q(`rid-b${i}`).setAttribute('fill', fresh.has(k) ? '#e5efe6' : on ? '#ffffff' : '#f2f4ee');
        q(`rid-b${i}`).setAttribute('stroke', fresh.has(k) ? '#2d6a4f' : '#d3d9c6');
      }
    });
    const k = t < 1 ? ease(t) : 1;
    q('rid-ipk').setAttribute('opacity', at >= 6 ? k : 0);
    q('rid-arrow-path').setAttribute('opacity', at >= 6 ? k : 0);
    const id = at >= 6 ? '1' : at >= 3 ? 'NULL' : '';
    q('rid-ov0').textContent = id;
    q('rid-ov0').style.fill = at >= 6 ? '#2d6a4f' : '#b2573f';
    q('rid-ov1').textContent = at >= 4 ? VALS[0] : '';
    q('rid-ov2').textContent = at >= 5 ? VALS[1] : '';
    q('rid-line').textContent = at >= 6 ? `SELECT *:  ${SELECT_LINE}` : at === 5 ? `.rows:  ${ROWS_LINE}` : '';
    const steps = [
      'Row 1 of owners, as Lesson 3 reads it: one cell on a leaf. Press Play or Step.',
      `The cell starts with two varints: the payload size, ${PAYLOAD} bytes, and the rowid, 1. The rowid is the row's key in the tree; it is not part of the record.`,
      `The record's header: ${HSIZE} bytes, its own size, then one serial type per column: ${TYPES.join(', ')}. Three columns.`,
      'Column 1, id, has serial type 0: NULL, with no bytes at all. So the record says the id is NULL.',
      `Column 2, name: serial type ${TYPES[1]}, text of ${(TYPES[1] - 13) / 2} bytes: ${VALS[0]}.`,
      `Column 3, phone: text of ${(TYPES[2] - 13) / 2} bytes. Lesson 3's .rows prints the rowid, then the record as it is: ${ROWS_LINE}. sqlite3 does not print NULL here.`,
      'The CREATE statement says id INTEGER PRIMARY KEY: that column is the rowid itself, kept once, as the key, and NULL in the record. So SELECT * prints the rowid in its place.',
    ];
    say(steps[at]);
  }
  stepper({ count: 7, render, dur: () => 450, gap: () => 1900, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="rowid"]')) mount(img);
