// The movable version of cursor.svg: a full scan of table pets with the pull cursor.
// Replays minisql (tag minisql-05) running SELECT * FROM pets on vet.db with MINISQL_TRACE=1: the page
// reads and the "cell" event of each row, in order; the printed lines are minisql's, checked
// against sqlite3. Each step is one or more calls of cursor_next: the first rows one at a time,
// then a jump along each leaf. Nothing moves until Play or Step; without JavaScript the plain
// picture stays.
// Written by math-zen/tools/figures/building-sqlite-05-full-table-scan.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 300\" width=\"400\" height=\"300\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>The table pets as a tree, and the cursor that walks its rows</title>\n<desc>Page 2, the root, holds the numbers of 8 leaves, 3, 4, 5, 6, 9, 10, 11, 12; below it the 8 leaves with their rowids, and beside page 6 the overflow pages 7 and 8 of row 700's photo. Below, the cursor's stack, one (page, cell) frame per level, and the rows it has handed out.</desc>\n<defs><marker id=\"cur-arrow\" viewBox=\"0 0 8 8\" refX=\"7\" refY=\"4\" markerWidth=\"6\" markerHeight=\"6\" orient=\"auto\"><path d=\"M0 0 L8 4 L0 8 z\" fill=\"#5d6b60\"/></marker></defs>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">Table pets, and a cursor in it</text>\n<text x=\"392.0\" y=\"20.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"cur-reads\" font-size=\"13\" font-weight=\"600\">page reads: 0</text>\n<path id=\"cur-edge\" d=\"\" stroke=\"#2d6a4f\" stroke-width=\"2.2\" fill=\"none\" opacity=\"0\"/>\n<rect x=\"120.0\" y=\"36.0\" width=\"272.0\" height=\"28.0\" fill=\"#e5efe6\" id=\"cur-p2\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"114.0\" y=\"55.0\" text-anchor=\"end\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 2</text>\n<rect x=\"122.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"cur-slot0\" stroke=\"none\" rx=\"2\"/>\n<text x=\"137.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">3</text>\n<line x1=\"154.0\" y1=\"40.0\" x2=\"154.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"156.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"cur-slot1\" stroke=\"none\" rx=\"2\"/>\n<text x=\"171.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4</text>\n<line x1=\"188.0\" y1=\"40.0\" x2=\"188.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"190.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"cur-slot2\" stroke=\"none\" rx=\"2\"/>\n<text x=\"205.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">5</text>\n<line x1=\"222.0\" y1=\"40.0\" x2=\"222.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"224.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"cur-slot3\" stroke=\"none\" rx=\"2\"/>\n<text x=\"239.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6</text>\n<line x1=\"256.0\" y1=\"40.0\" x2=\"256.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"258.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"cur-slot4\" stroke=\"none\" rx=\"2\"/>\n<text x=\"273.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">9</text>\n<line x1=\"290.0\" y1=\"40.0\" x2=\"290.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"292.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"cur-slot5\" stroke=\"none\" rx=\"2\"/>\n<text x=\"307.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">10</text>\n<line x1=\"324.0\" y1=\"40.0\" x2=\"324.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"326.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"cur-slot6\" stroke=\"none\" rx=\"2\"/>\n<text x=\"341.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">11</text>\n<line x1=\"358.0\" y1=\"40.0\" x2=\"358.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"360.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"cur-slot7\" stroke=\"none\" rx=\"2\"/>\n<text x=\"375.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">12</text>\n<rect x=\"6.0\" y=\"84.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"cur-p3\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"42.5\" y=\"101.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 3</text>\n<text x=\"42.5\" y=\"117.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">1–222</text>\n<rect x=\"10.0\" y=\"122.0\" width=\"65.0\" height=\"3.0\" fill=\"#f2f4ee\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"10.0\" y=\"122.0\" width=\"0.0\" height=\"3.0\" fill=\"#2d6a4f\" id=\"cur-bar3\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"82.0\" y=\"84.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"cur-p4\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"118.5\" y=\"101.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 4</text>\n<text x=\"118.5\" y=\"117.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">223–437</text>\n<rect x=\"86.0\" y=\"122.0\" width=\"65.0\" height=\"3.0\" fill=\"#f2f4ee\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"86.0\" y=\"122.0\" width=\"0.0\" height=\"3.0\" fill=\"#2d6a4f\" id=\"cur-bar4\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"158.0\" y=\"84.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"cur-p5\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"194.5\" y=\"101.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 5</text>\n<text x=\"194.5\" y=\"117.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">438–653</text>\n<rect x=\"162.0\" y=\"122.0\" width=\"65.0\" height=\"3.0\" fill=\"#f2f4ee\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"162.0\" y=\"122.0\" width=\"0.0\" height=\"3.0\" fill=\"#2d6a4f\" id=\"cur-bar5\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"234.0\" y=\"84.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"cur-p6\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"270.5\" y=\"101.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 6</text>\n<text x=\"270.5\" y=\"117.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">654–771</text>\n<rect x=\"238.0\" y=\"122.0\" width=\"65.0\" height=\"3.0\" fill=\"#f2f4ee\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"238.0\" y=\"122.0\" width=\"0.0\" height=\"3.0\" fill=\"#2d6a4f\" id=\"cur-bar6\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"6.0\" y=\"136.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"cur-p9\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"42.5\" y=\"153.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 9</text>\n<text x=\"42.5\" y=\"169.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">772–986</text>\n<rect x=\"10.0\" y=\"174.0\" width=\"65.0\" height=\"3.0\" fill=\"#f2f4ee\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"10.0\" y=\"174.0\" width=\"0.0\" height=\"3.0\" fill=\"#2d6a4f\" id=\"cur-bar9\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"82.0\" y=\"136.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"cur-p10\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"118.5\" y=\"153.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 10</text>\n<text x=\"118.5\" y=\"169.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">987–1201</text>\n<rect x=\"86.0\" y=\"174.0\" width=\"65.0\" height=\"3.0\" fill=\"#f2f4ee\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"86.0\" y=\"174.0\" width=\"0.0\" height=\"3.0\" fill=\"#2d6a4f\" id=\"cur-bar10\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"158.0\" y=\"136.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"cur-p11\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"194.5\" y=\"153.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 11</text>\n<text x=\"194.5\" y=\"169.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">1202–1416</text>\n<rect x=\"162.0\" y=\"174.0\" width=\"65.0\" height=\"3.0\" fill=\"#f2f4ee\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"162.0\" y=\"174.0\" width=\"0.0\" height=\"3.0\" fill=\"#2d6a4f\" id=\"cur-bar11\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"234.0\" y=\"136.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"cur-p12\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"270.5\" y=\"153.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 12</text>\n<text x=\"270.5\" y=\"169.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">1417–1600</text>\n<rect x=\"238.0\" y=\"174.0\" width=\"65.0\" height=\"3.0\" fill=\"#f2f4ee\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"238.0\" y=\"174.0\" width=\"0.0\" height=\"3.0\" fill=\"#2d6a4f\" id=\"cur-bar12\" stroke=\"none\" rx=\"1\"/>\n<rect x=\"318.0\" y=\"84.0\" width=\"74.0\" height=\"44.0\" fill=\"#f3e6d4\" id=\"cur-p7\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" stroke-dasharray=\"3 2\"/>\n<text x=\"355.0\" y=\"101.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 7</text>\n<text x=\"355.0\" y=\"117.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">overflow</text>\n<rect x=\"318.0\" y=\"136.0\" width=\"74.0\" height=\"44.0\" fill=\"#f3e6d4\" id=\"cur-p8\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" stroke-dasharray=\"3 2\"/>\n<text x=\"355.0\" y=\"153.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 8</text>\n<text x=\"355.0\" y=\"169.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">overflow</text>\n<text x=\"8.0\" y=\"208.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">the cursor's stack</text>\n<rect x=\"8.0\" y=\"246.0\" width=\"196.0\" height=\"24.0\" fill=\"#ffffff\" id=\"cur-f0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\" opacity=\"0.35\"/>\n<text x=\"14.0\" y=\"263.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cur-ft0\" font-size=\"13\"></text>\n<rect x=\"8.0\" y=\"218.0\" width=\"196.0\" height=\"24.0\" fill=\"#ffffff\" id=\"cur-f1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\" opacity=\"0.35\"/>\n<text x=\"14.0\" y=\"235.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cur-ft1\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"290.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">one (page, cell) frame per level, from 0</text>\n<text x=\"214.0\" y=\"208.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">handed out</text>\n<text x=\"214.0\" y=\"232.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cur-rows\" font-size=\"13\">rows: 0</text>\n<text x=\"214.0\" y=\"252.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cur-per\" font-size=\"13\">tree reads per row: –</text>\n<text x=\"214.0\" y=\"272.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"cur-line\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n</svg>\n";
const STEPS = [{"kind": "start"}, {"kind": "first", "row": 1, "page": 3, "cell": 0, "child": 0, "new": [2, 3], "reads": 2, "over": 0, "skipped": 0, "line": "Rex|dog|3|"}, {"kind": "next", "row": 2, "page": 3, "cell": 1, "child": 0, "new": [], "reads": 2, "over": 0, "skipped": 0, "line": "Tom|cat||"}, {"kind": "next", "row": 3, "page": 3, "cell": 2, "child": 0, "new": [], "reads": 2, "over": 0, "skipped": 0, "line": "Pip, Jr.|bird|2|"}, {"kind": "skip", "row": 222, "page": 3, "cell": 221, "child": 0, "new": [], "reads": 2, "over": 0, "skipped": 219, "line": "Bella|bird|1|"}, {"kind": "leaf", "row": 223, "page": 4, "cell": 0, "child": 1, "new": [4], "reads": 3, "over": 0, "skipped": 0, "line": "Luna|fish|2|"}, {"kind": "skip", "row": 437, "page": 4, "cell": 214, "child": 1, "new": [], "reads": 3, "over": 0, "skipped": 214, "line": "Nemo|bird|12|"}, {"kind": "leaf", "row": 438, "page": 5, "cell": 0, "child": 2, "new": [5], "reads": 4, "over": 0, "skipped": 0, "line": "Ziggy|fish|13|"}, {"kind": "skip", "row": 653, "page": 5, "cell": 215, "child": 2, "new": [], "reads": 4, "over": 0, "skipped": 215, "line": "Coco|fish|7|"}, {"kind": "leaf", "row": 654, "page": 6, "cell": 0, "child": 3, "new": [6], "reads": 5, "over": 0, "skipped": 0, "line": "Milo|rabbit|8|"}, {"kind": "skip", "row": 699, "page": 6, "cell": 45, "child": 3, "new": [], "reads": 5, "over": 0, "skipped": 45, "line": "Rex|rabbit|2|"}, {"kind": "photo", "row": 700, "page": 6, "cell": 46, "child": 3, "new": [7, 8], "reads": 5, "over": 2, "skipped": 0, "line": "Tom|dog|3|"}, {"kind": "skip", "row": 771, "page": 6, "cell": 117, "child": 3, "new": [], "reads": 5, "over": 2, "skipped": 71, "line": "Milo|cat|6|"}, {"kind": "leaf", "row": 772, "page": 9, "cell": 0, "child": 4, "new": [9], "reads": 6, "over": 2, "skipped": 0, "line": "Kiki|bird|7|"}, {"kind": "skip", "row": 986, "page": 9, "cell": 214, "child": 4, "new": [], "reads": 6, "over": 2, "skipped": 214, "line": "Tom|cat|0|"}, {"kind": "leaf", "row": 987, "page": 10, "cell": 0, "child": 5, "new": [10], "reads": 7, "over": 2, "skipped": 0, "line": "Pip|bird|1|"}, {"kind": "skip", "row": 1201, "page": 10, "cell": 214, "child": 5, "new": [], "reads": 7, "over": 2, "skipped": 214, "line": "Kiki|cat|11|"}, {"kind": "leaf", "row": 1202, "page": 11, "cell": 0, "child": 6, "new": [11], "reads": 8, "over": 2, "skipped": 0, "line": "Oscar|bird|12|"}, {"kind": "skip", "row": 1416, "page": 11, "cell": 214, "child": 6, "new": [], "reads": 8, "over": 2, "skipped": 214, "line": "Pip|cat|5|"}, {"kind": "leaf", "row": 1417, "page": 12, "cell": 0, "child": 7, "new": [12], "reads": 9, "over": 2, "skipped": 0, "line": "Max|bird|6|"}, {"kind": "skip", "row": 1600, "page": 12, "cell": 183, "child": 7, "new": [], "reads": 9, "over": 2, "skipped": 183, "line": "Bella|dog|2|"}, {"kind": "end", "reads": 9, "over": 2, "row": 1600, "line": "Bella|dog|2|"}];
const CHILDREN = [3, 4, 5, 6, 9, 10, 11, 12];
const CELLS = {"3": 222, "4": 215, "5": 216, "6": 118, "9": 215, "10": 215, "11": 215, "12": 184};
const N = 1600;
const OVERFLOW = [7, 8];
const PHOTO = {"page": 6, "row": 700};
const LEAF_XY = [[6, 84], [82, 84], [158, 84], [234, 84], [6, 136], [82, 136], [158, 136], [234, 136]];
const GEO = {"x": 120, "y": 36, "h": 28, "slot": 34, "w": 73};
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
  const figure = html('figure', 'live cursor-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The tree of table pets, and the pull cursor moving through its rows.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  figure.append(view, ui.bar);
  const say = caption(figure);
  const pages = [2, ...CHILDREN, ...OVERFLOW];

  function render(at, t) {
    const s = STEPS[at];
    const read = new Set();
    for (const x of STEPS.slice(1, at + 1)) for (const p of x.new ?? []) read.add(p);
    if (s.kind === 'end') pages.forEach((p) => read.add(p));
    const now = new Set(s.new ?? []);
    for (const n of pages) {
      const box = q(`cur-p${n}`);
      const lit = now.has(n);
      box.setAttribute('stroke', lit ? '#2d6a4f' : read.has(n) ? '#26392f' : '#5d6b60');
      box.setAttribute('stroke-width', lit ? 2.6 : s.page === n ? 2 : 1);
      box.setAttribute('opacity', at === 0 || read.has(n) ? 1 : 0.5);
    }
    // How far along each leaf the cursor has come.
    const k = t < 1 ? ease(t) : 1;
    CHILDREN.forEach((n, i) => {
      let frac = 0;
      if (s.kind === 'end' || (s.child !== undefined && i < s.child)) frac = 1;
      else if (s.page === n) frac = (s.cell + 1) / CELLS[n];
      const prev = at > 0 && STEPS[at - 1].page === n ? (STEPS[at - 1].cell + 1) / CELLS[n] : 0;
      q(`cur-bar${n}`).setAttribute('width', (GEO.w - 8) * (prev + (frac - prev) * (s.page === n ? k : 1)));
    });
    const on = s.child !== undefined && s.kind !== 'end';
    CHILDREN.forEach((c, i) => {
      q(`cur-slot${i}`).setAttribute('stroke', on && i === s.child ? '#2d6a4f' : 'none');
      q(`cur-slot${i}`).setAttribute('stroke-width', 2);
    });
    const edge = q('cur-edge');
    if (on) {
      const [lx, ly] = LEAF_XY[s.child];
      edge.setAttribute('d', `M${GEO.x + (s.child + 0.5) * GEO.slot} ${GEO.y + GEO.h} L${lx + GEO.w / 2} ${ly}`);
    }
    edge.setAttribute('opacity', on ? 1 : 0);
    // The stack: depth 0 is the root with the child it went down; depth 1 the leaf and its cell.
    // Counted from 0, as in the code and the captions: (3, 2) is cell 2 of page 3, its third.
    const frames = on ? [`(2, ${s.child})  page 2, child ${s.child}`,
                         `(${s.page}, ${s.cell})  page ${s.page}, cell ${s.cell}`] : [];
    for (let d = 0; d < 2; d++) {
      q(`cur-f${d}`).setAttribute('opacity', d < frames.length ? 1 : 0.35);
      q(`cur-f${d}`).setAttribute('stroke', d < frames.length ? '#2d6a4f' : '#d3d9c6');
      q(`cur-ft${d}`).textContent = frames[d] ?? '';
    }
    const rows = at === 0 ? 0 : s.row;
    q('cur-reads').textContent = `page reads: ${at === 0 ? 0 : s.reads + s.over}`;
    q('cur-rows').textContent = `rows: ${num(rows)}`;
    q('cur-per').textContent = rows ? `tree reads per row: ${(s.reads / rows).toFixed(s.reads / rows < 0.1 ? 4 : 2)}` : 'tree reads per row: –';
    const line = at === 0 ? '' : s.line;
    q('cur-line').textContent = line.length > 22 ? line.slice(0, 21) + '…' : line;

    let text;
    const cells = s.page ? CELLS[s.page] : 0;
    if (s.kind === 'start') text = 'minisql has read page 1, the schema, and found pets: its root is page 2. The cursor has not moved yet. Cells and children are counted from 0, as in the code. Press Play or Step.';
    else if (s.kind === 'first') text = `Start at the first row: read the root, page 2, and push the frame (2, 0), child 0. Read that child, page ${s.page}, a leaf, and push (${s.page}, 0). The cursor stands on cell 0, row 1. 2 page reads.`;
    else if (s.kind === 'next') text = `Move to the next row: cell ${s.cell} of page ${s.page}, row ${s.row}. No page read: the leaf is already in the cursor's buffer. Only the top frame changed.`;
    else if (s.kind === 'skip') text = `${num(s.skipped)} more moves to the next row along page ${s.page}, none reading a page. Now on cell ${s.cell}, row ${num(s.row)}${s.cell === cells - 1 ? `, the last of its ${cells} cells` : ''}.`;
    else if (s.kind === 'leaf') text = `Next row, at the end of page ${CHILDREN[s.child - 1]}: pop it (climb). The root's frame moves to child ${s.child}, page ${s.page}: read it and push (${s.page}, 0) (descend). Row ${num(s.row)}. 1 tree page read; the leaf's other ${num(cells - 1)} rows need no tree read${s.page === PHOTO.page ? `, though row ${PHOTO.row} will read its photo's ${OVERFLOW.length} overflow pages` : ''}.`;
    else if (s.kind === 'photo') text = `Row ${s.row} is the pet with the photo. The cursor only moves to cell ${s.cell}, but reading the row follows its overflow chain: pages ${OVERFLOW.join(' and ')}, 2 reads into a spare buffer, not onto the stack.`;
    else text = `Next, after row ${num(N)}: page ${CHILDREN[CHILDREN.length - 1]} is done, pop it; the root has no child left, pop it too. The stack is empty: the end. ${s.reads} tree pages for ${num(N)} rows, each read once: ${(s.reads / N).toFixed(4)} reads a row, about 1/r for r ≈ ${Math.round(N / CHILDREN.length)} rows a leaf. With the photo's 2 pages, ${s.reads + s.over} reads.`;
    say(text);
  }
  stepper({ count: STEPS.length, render, dur: () => 500, gap: () => 1600, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cursor"]')) mount(img);
