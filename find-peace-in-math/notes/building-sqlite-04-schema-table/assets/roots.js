// The movable version of roots.svg: the root page of each schema row of vet.db.
// The rows (type, name, root page) are those minisql reads from page 1 (tag minisql-04, its trace's
// "entry" events), checked against sqlite3; the pages of each tree come from dbstat. Each step
// draws the arrow from one row to the page where its b-tree starts. Nothing moves until Play
// or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-04-schema-table.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 296\" width=\"400\" height=\"296\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>The seven rows of vet.db's schema, and the trees their root pages point to</title>\n<desc>Left, the rows of sqlite_schema on page 1, in rowid order: type, name and root page. Right, the b-trees of pets (page 2 above 8 leaves), owners (page 13), visits (page 14), sqlite_sequence (page 15) and the index visits_pet (page 16). The view and the trigger have root page 0.</desc>\n<defs><marker id=\"roots-arrow\" viewBox=\"0 0 8 8\" refX=\"7\" refY=\"4\" markerWidth=\"6\" markerHeight=\"6\" orient=\"auto\"><path d=\"M0 0 L8 4 L0 8 z\" fill=\"#2d6a4f\"/></marker></defs>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">sqlite_schema on page 1</text>\n<text x=\"232.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">b-trees</text>\n<rect x=\"8.0\" y=\"44.0\" width=\"176.0\" height=\"28.0\" fill=\"#ffffff\" id=\"roots-r0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"63.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">table pets</text>\n<text x=\"178.0\" y=\"63.0\" text-anchor=\"end\" fill=\"#2d6a4f\" font-size=\"13\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">2</text>\n<rect x=\"8.0\" y=\"78.0\" width=\"176.0\" height=\"28.0\" fill=\"#ffffff\" id=\"roots-r1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"97.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">table owners</text>\n<text x=\"178.0\" y=\"97.0\" text-anchor=\"end\" fill=\"#2d6a4f\" font-size=\"13\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">13</text>\n<rect x=\"8.0\" y=\"112.0\" width=\"176.0\" height=\"28.0\" fill=\"#ffffff\" id=\"roots-r2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"131.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">table visits</text>\n<text x=\"178.0\" y=\"131.0\" text-anchor=\"end\" fill=\"#2d6a4f\" font-size=\"13\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">14</text>\n<rect x=\"8.0\" y=\"146.0\" width=\"176.0\" height=\"28.0\" fill=\"#ffffff\" id=\"roots-r3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"165.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">table sqlite_sequence</text>\n<text x=\"178.0\" y=\"165.0\" text-anchor=\"end\" fill=\"#2d6a4f\" font-size=\"13\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">15</text>\n<rect x=\"8.0\" y=\"180.0\" width=\"176.0\" height=\"28.0\" fill=\"#ffffff\" id=\"roots-r4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"199.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">index visits_pet</text>\n<text x=\"178.0\" y=\"199.0\" text-anchor=\"end\" fill=\"#2d6a4f\" font-size=\"13\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">16</text>\n<rect x=\"8.0\" y=\"214.0\" width=\"176.0\" height=\"28.0\" fill=\"#ffffff\" id=\"roots-r5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"233.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">view checkups</text>\n<text x=\"178.0\" y=\"233.0\" text-anchor=\"end\" fill=\"#b2573f\" font-size=\"13\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0</text>\n<rect x=\"8.0\" y=\"248.0\" width=\"176.0\" height=\"28.0\" fill=\"#ffffff\" id=\"roots-r6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"267.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">trigger forget_pet</text>\n<text x=\"178.0\" y=\"267.0\" text-anchor=\"end\" fill=\"#b2573f\" font-size=\"13\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0</text>\n<rect x=\"232.0\" y=\"44.0\" width=\"160.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"roots-t2\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" opacity=\"0.45\"/>\n<text x=\"312.0\" y=\"61.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">page 2 · interior</text>\n<rect x=\"232.0\" y=\"72.0\" width=\"17.0\" height=\"17.0\" fill=\"#e2e8f3\" id=\"roots-leaf0\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0.45\"/>\n<rect x=\"252.0\" y=\"72.0\" width=\"17.0\" height=\"17.0\" fill=\"#e2e8f3\" id=\"roots-leaf1\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0.45\"/>\n<rect x=\"272.0\" y=\"72.0\" width=\"17.0\" height=\"17.0\" fill=\"#e2e8f3\" id=\"roots-leaf2\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0.45\"/>\n<rect x=\"292.0\" y=\"72.0\" width=\"17.0\" height=\"17.0\" fill=\"#e2e8f3\" id=\"roots-leaf3\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0.45\"/>\n<rect x=\"312.0\" y=\"72.0\" width=\"17.0\" height=\"17.0\" fill=\"#e2e8f3\" id=\"roots-leaf4\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0.45\"/>\n<rect x=\"332.0\" y=\"72.0\" width=\"17.0\" height=\"17.0\" fill=\"#e2e8f3\" id=\"roots-leaf5\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0.45\"/>\n<rect x=\"352.0\" y=\"72.0\" width=\"17.0\" height=\"17.0\" fill=\"#e2e8f3\" id=\"roots-leaf6\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0.45\"/>\n<rect x=\"372.0\" y=\"72.0\" width=\"17.0\" height=\"17.0\" fill=\"#e2e8f3\" id=\"roots-leaf7\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\" opacity=\"0.45\"/>\n<rect x=\"232.0\" y=\"96.0\" width=\"160.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"roots-t13\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" opacity=\"0.45\"/>\n<text x=\"312.0\" y=\"113.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">page 13 · leaf</text>\n<rect x=\"232.0\" y=\"128.0\" width=\"160.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"roots-t14\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" opacity=\"0.45\"/>\n<text x=\"312.0\" y=\"145.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">page 14 · leaf</text>\n<rect x=\"232.0\" y=\"160.0\" width=\"160.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"roots-t15\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" opacity=\"0.45\"/>\n<text x=\"312.0\" y=\"177.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">page 15 · leaf</text>\n<rect x=\"232.0\" y=\"192.0\" width=\"160.0\" height=\"24.0\" fill=\"#efe2ec\" id=\"roots-t16\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" opacity=\"0.45\"/>\n<text x=\"312.0\" y=\"209.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">page 16 · index leaf</text>\n<g id=\"roots-arrows\" fill=\"none\" stroke=\"#2d6a4f\" stroke-width=\"1.8\"></g>\n<text x=\"8.0\" y=\"290.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"roots-foot\" font-size=\"13\">Step through the rows.</text>\n</svg>\n";
const ROOTS = [{"name": "pets", "type": "table", "root": 2, "tbl": "pets", "text": "Row 1, table pets, root page 2: a table b-tree of 9 pages: page 2, an interior page, above 8 leaves (pages 3, 4, 5, 6, 9, 10, 11, 12) and the 2 overflow pages of the photo. Lesson 3 walked it as .count 2."}, {"name": "owners", "type": "table", "root": 13, "tbl": "owners", "text": "Row 2, table owners, root page 13: one leaf, page 13, with 12 rows. A tree can be a single page."}, {"name": "visits", "type": "table", "root": 14, "tbl": "visits", "text": "Row 3, table visits, root page 14: one leaf, page 14, with 60 rows."}, {"name": "sqlite_sequence", "type": "table", "root": 15, "tbl": "sqlite_sequence", "text": "Row 4, table sqlite_sequence, root page 15: a table SQLite made itself, because visits says AUTOINCREMENT: one row, ('visits', 60), the largest id handed out so far."}, {"name": "visits_pet", "type": "index", "root": 16, "tbl": "visits", "text": "Row 5, index visits_pet, root page 16: an index b-tree (page type 0x0a): 60 entries of (pet, rowid), kept in order of pet. Lesson 8 reads it."}, {"name": "checkups", "type": "view", "root": 0, "tbl": "checkups", "text": "Row 6, view checkups, root page 0: a view is a stored SELECT with no rows of its own, so it has no b-tree. Its sql column is all there is."}, {"name": "forget_pet", "type": "trigger", "root": 0, "tbl": "pets", "text": "Row 7, trigger forget_pet, root page 0: a trigger is stored SQL that runs after a DELETE on pets (its tbl_name is pets). No b-tree either."}];
const TREES = {"2": [232, 44, 160, 24], "13": [232, 96, 160, 24], "14": [232, 128, 160, 24], "15": [232, 160, 160, 24], "16": [232, 192, 160, 24]};
const GEO = {"x": 8, "w": 176, "y": 44, "h": 28, "dy": 34};
const NLEAF = 8;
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
  const figure = html('figure', 'live roots-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The rows of the schema of vet.db, each with an arrow from its root page number to its b-tree.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const arrows = q('roots-arrows');
  const last = ROOTS.length + 1;

  function render(at, t) {
    arrows.replaceChildren();
    ROOTS.forEach((r, i) => {
      const box = q(`roots-r${i}`);
      const current = at === i + 1;
      box.setAttribute('stroke', current ? '#2d6a4f' : '#d3d9c6');
      box.setAttribute('stroke-width', current ? 2.2 : 1);
      const shown = at > i;
      if (r.root) {
        q(`roots-t${r.root}`).setAttribute('opacity', shown ? (current ? 0.45 + 0.55 * ease(t) : 1) : 0.45);
        if (r.name === 'pets') for (let j = 0; j < NLEAF; j++) q(`roots-leaf${j}`).setAttribute('opacity', shown ? 1 : 0.45);
        if (shown) {
          const [x, y, w, h] = TREES[String(r.root)];
          const y1 = GEO.y + i * GEO.dy + GEO.h / 2;
          const y2 = y + h / 2;
          const x1 = GEO.x + GEO.w + 2;
          const path = svgEl('path', { d: `M${x1} ${y1} C${x1 + 26} ${y1} ${x - 28} ${y2} ${x - 3} ${y2}`, 'marker-end': 'url(#roots-arrow)', opacity: current ? ease(t) : 1 });
          arrows.append(path);
        }
      } else if (shown) {
        const y = GEO.y + i * GEO.dy + GEO.h / 2 + 4;
        arrows.append(svgText({ x: GEO.x + GEO.w + 8, y, 'font-size': 13, fill: '#b2573f', stroke: 'none', opacity: current ? ease(t) : 1 }, 'no b-tree'));
      }
    });
    q('roots-foot').textContent = at === 0 ? 'Step through the rows.' : at === last ? 'page 1, the schema’s own root, is named in no row' : '';
    let text;
    if (at === 0) text = 'The 7 rows of vet.db’s schema, as minisql reads them from page 1. Each has a root page: where its b-tree starts. Press Play or Step.';
    else if (at === last) text = 'Five rows point to five b-trees. The view and the trigger have none. And the schema’s own tree is in no row: its root is page 1 because the file format says so, which is how a reader can start.';
    else text = ROOTS[at - 1].text;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count: last + 1, render, dur: () => 500, gap: () => 2200, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="roots"]')) mount(img);
