// The movable version of grow.svg: the schema of many.db as tables are added.
// Replays the first n CREATE TABLE statements of many.db (made by the tagged make.sh) with
// sqlite3, for n = 1, 10, 42, 43, 44, 250, 500, 501, and draws the pages of sqlite_schema that dbstat
// lists; minisql's `.tree 1` (tag minisql-04) prints the same pages, and its `.tables` reads exactly
// them. Nothing moves until Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-04-schema-table.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 300\" width=\"400\" height=\"300\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>The schema of many.db as tables are added: page 1 alone, then page 1 above its leaves</title>\n<desc>Replays the CREATE TABLE statements of many.db with sqlite3, 1 to 501 tables. Up to 42 tables the schema fits on page 1. At 43, page 1 becomes an interior page with no cells and one child; at 44, two children; with all 501, 31 leaves and one overflow page.</desc>\n<defs><marker id=\"grow-arrow\" viewBox=\"0 0 8 8\" refX=\"7\" refY=\"4\" markerWidth=\"6\" markerHeight=\"6\" orient=\"auto\"><path d=\"M0 0 L8 4 L0 8 z\" fill=\"#5d6b60\"/></marker></defs>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">many.db: the schema as tables are added</text>\n<text x=\"8.0\" y=\"44.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"grow-n\" font-size=\"13\" font-weight=\"600\">tables: 1</text>\n<text x=\"392.0\" y=\"44.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"grow-s\" font-size=\"13\" font-weight=\"600\">schema pages: 1</text>\n<g id=\"grow-tree\"></g>\n<text x=\"8.0\" y=\"290.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"grow-foot\" font-size=\"13\"></text>\n</svg>\n";
const GROW = [{"n": 1, "root": "leaf", "rootcells": 1, "leaves": [1], "leafpages": [1], "free": 3881, "spillat": [], "overflow": 0, "pages": 1, "bytes": 8192, "sql": 58, "say": "1 table: page 1 is a leaf holding 1 schema row, 95 of its 3,976 bytes after the headers."}, {"n": 10, "root": "leaf", "rootcells": 10, "leaves": [10], "leafpages": [1], "free": 3065, "spillat": [], "overflow": 0, "pages": 1, "bytes": 45056, "sql": 569, "say": "10 tables: page 1 is a leaf holding 10 schema rows, 911 of its 3,976 bytes after the headers."}, {"n": 42, "root": "leaf", "rootcells": 42, "leaves": [42], "leafpages": [1], "free": 62, "spillat": [], "overflow": 0, "pages": 1, "bytes": 176128, "sql": 2418, "say": "42 tables: page 1 is a leaf holding 42 schema rows, 3,914 of its 3,976 bytes after the headers. It is nearly full: the next CREATE TABLE will not fit."}, {"n": 43, "root": "internal", "rootcells": 0, "leaves": [43], "leafpages": [45], "free": 3972, "spillat": [], "overflow": 0, "pages": 2, "bytes": 184320, "sql": 2474, "say": "43 tables: the rows no longer fit page 1. SQLite moves them all to a new page, 45, and page 1 becomes an interior page with no cells and one child, its right-most child. They are not moved back: page 1 has 100 bytes less room than page 45. Only page 1 can be left like this, which is why minisql accepts an empty interior page there and nowhere else."}, {"n": 44, "root": "internal", "rootcells": 1, "leaves": [23, 21], "leafpages": [45, 47], "free": 3965, "spillat": [], "overflow": 0, "pages": 3, "bytes": 192512, "sql": 2530, "say": "44 tables: the child is full and splits in two, and page 1 gets its first cell: a divider between its two children, pages 45 and 47."}, {"n": 250, "root": "internal", "rootcells": 14, "leaves": [25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 26, 23, 1], "leafpages": [45, 47, 54, 59, 103, 107, 111, 153, 160, 164, 206, 213, 217, 259, 266], "free": 3867, "spillat": [], "overflow": 0, "pages": 16, "bytes": 1089536, "sql": 33092, "say": "250 tables: page 1 has 14 cells and 15 children, 15 leaves of about 16 rows each."}, {"n": 500, "root": "internal", "rootcells": 29, "leaves": [25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 26, 23, 1], "leafpages": [45, 47, 54, 59, 103, 107, 111, 153, 160, 164, 206, 213, 217, 259, 266, 270, 312, 319, 323, 365, 372, 376, 418, 425, 429, 471, 478, 482, 524, 531], "free": 3747, "spillat": [], "overflow": 0, "pages": 31, "bytes": 2174976, "sql": 66292, "say": "500 tables: page 1 has 29 cells and 30 children, 30 leaves of about 16 rows each."}, {"n": 501, "root": "internal", "rootcells": 30, "leaves": [25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 25, 24, 1, 1], "leafpages": [45, 47, 54, 59, 103, 107, 111, 153, 160, 164, 206, 213, 217, 259, 266, 270, 312, 319, 323, 365, 372, 376, 418, 425, 429, 471, 478, 482, 524, 531, 534], "free": 3739, "spillat": [30], "overflow": 1, "pages": 33, "bytes": 2187264, "sql": 73761, "say": "501 tables: the last, wide, has a CREATE statement of about 7 KB, more than a page. Its row spills onto an overflow page, as rows did in Lesson 3. Reading the schema now takes 33 pages: page 1, 31 leaves and the overflow page, each read once."}];
const ROOM = 3976;
const G = {"leaf": 21, "gap": 3, "per": 16};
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
// The site's styles colour every SVG text muted; a text drawn here keeps its own colour inline.
const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };

function mount(img) {
  const figure = html('figure', 'live grow-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The pages of the schema of many.db, as more and more tables are created.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const tree = q('grow-tree');

  function render(at, t) {
    const g = GROW[at];
    tree.replaceChildren();
    q('grow-n').textContent = `tables: ${num(g.n)}`;
    q('grow-s').textContent = `schema pages: ${g.pages}`;
    const k = t < 1 ? ease(t) : 1;
    // Page 1, then its leaves in rows of 16 below it.
    const p1 = { x: 110, y: 60, w: 180, h: 30 };
    tree.append(svgEl('rect', { x: p1.x, y: p1.y, width: p1.w, height: p1.h, rx: 3, fill: '#f1edd2', stroke: '#26392f', 'stroke-width': 1.2 }));
    const label = g.root === 'leaf' ? `page 1 · leaf · ${g.rootcells} row${g.rootcells === 1 ? '' : 's'}` : `page 1 · interior · ${g.rootcells} cell${g.rootcells === 1 ? '' : 's'}`;
    tree.append(svgText({ x: 200, y: 80, 'font-size': 13, fill: '#26392f', 'text-anchor': 'middle', 'font-weight': 600 }, label));
    if (g.root === 'leaf') {
      const used = ROOM - g.free;
      tree.append(svgEl('rect', { x: 60, y: 112, width: 280, height: 16, rx: 2, fill: '#f2f4ee', stroke: '#d3d9c6' }));
      tree.append(svgEl('rect', { x: 60, y: 112, width: 280 * used / ROOM * k, height: 16, rx: 2, fill: '#d9bfd2' }));
      tree.append(svgText({ x: 200, y: 148, 'font-size': 13, fill: '#26392f', 'text-anchor': 'middle' }, `${num(used)} of ${num(ROOM)} bytes used`));
    } else {
      const n = g.leaves.length;
      const per = Math.min(n, G.per);
      const rows = Math.ceil(n / G.per);
      const at = (i) => {
        const col = i % G.per;
        const row = Math.floor(i / G.per);
        const inRow = row < rows - 1 ? per : n - row * G.per;
        const width = inRow * (G.leaf + G.gap) - G.gap;
        return [200 - width / 2 + col * (G.leaf + G.gap), 140 + row * 52];
      };
      g.leaves.forEach((_, i) => {
        const [x, y] = at(i);
        tree.append(svgEl('line', { x1: 200, y1: p1.y + p1.h, x2: x + G.leaf / 2, y2: y, stroke: '#c3cbbd', 'stroke-width': 0.8, opacity: k }));
      });
      g.leaves.forEach((cells, i) => {
        const [x, y] = at(i);
        tree.append(svgEl('rect', { x, y, width: G.leaf, height: G.leaf, rx: 2, fill: '#e2e8f3', stroke: '#5d6b60', 'stroke-width': 0.8, opacity: k }));
        tree.append(svgText({ x: x + G.leaf / 2, y: y + 15, 'font-size': 13, fill: '#26392f', 'text-anchor': 'middle', opacity: k }, String(cells)));
        if (g.spillat.includes(i)) {
          tree.append(svgEl('rect', { x, y: y + 28, width: G.leaf, height: 14, rx: 2, fill: '#f3e6d4', stroke: '#5d6b60', 'stroke-width': 0.8, 'stroke-dasharray': '3 2', opacity: k }));
          tree.append(svgEl('line', { x1: x + G.leaf / 2, y1: y + G.leaf, x2: x + G.leaf / 2, y2: y + 28, stroke: '#5d6b60', 'stroke-width': 0.8, opacity: k }));
        }
      });
      tree.append(svgText({ x: 200, y: 140 + rows * 52 + 8, 'font-size': 13, fill: '#26392f', 'text-anchor': 'middle' }, `${n} lea${n === 1 ? 'f' : 'ves'}, rows in each${g.overflow ? ' · dashed: an overflow page' : ''}`));
    }
    q('grow-foot').textContent = at === 0 ? 'Press Play or Step to add tables.' : '';
    const text = at === 0 ? `${g.say} Press Play or Step to add tables.` : g.say;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count: GROW.length, render, dur: () => 500, gap: () => 2600, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="grow"]')) mount(img);
