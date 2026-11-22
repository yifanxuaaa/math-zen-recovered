// The movable version of walk.svg: the walk of `.rows 2` on pets.db.
// Replays minisql (tag minisql-03) with MINISQL_TRACE=1: one step per page read, in the order of the
// trace. The cursor's stack comes from the trace's "page" events (page and depth), the rows
// printed from its "cell" events, the printed lines from minisql's output, checked against
// sqlite3. Overflow pages are read into a spare buffer, not onto the stack. Nothing moves until
// Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-03-b-tree-pages.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 284\" width=\"400\" height=\"284\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>The table pets as a tree: the root, page 2, above 8 leaves; the photo of row 700 on pages 7 and 8</title>\n<desc>Page 2 holds 8 child page numbers, 3, 4, 5, 6, 9, 10, 11, 12. Below it, the 8 leaves in two rows of four, with their rowids, and beside page 6 the overflow pages 7 and 8, which hold the rest of the photo of row 700.</desc>\n<defs><marker id=\"walk-arrow\" viewBox=\"0 0 8 8\" refX=\"7\" refY=\"4\" markerWidth=\"6\" markerHeight=\"6\" orient=\"auto\"><path d=\"M0 0 L8 4 L0 8 z\" fill=\"#5d6b60\"/></marker></defs>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">Table pets: a root, 8 leaves</text>\n<text x=\"392.0\" y=\"20.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"walk-reads\" font-size=\"13\" font-weight=\"600\">page reads: 0</text>\n<path id=\"walk-edge\" d=\"\" stroke=\"#2d6a4f\" stroke-width=\"2.2\" fill=\"none\" opacity=\"0\"/>\n<rect x=\"120.0\" y=\"36.0\" width=\"272.0\" height=\"28.0\" fill=\"#e5efe6\" id=\"walk-p2\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"114.0\" y=\"55.0\" text-anchor=\"end\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 2</text>\n<rect x=\"122.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"walk-slot0\" stroke=\"none\" rx=\"2\"/>\n<text x=\"137.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">3</text>\n<line x1=\"154.0\" y1=\"40.0\" x2=\"154.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"156.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"walk-slot1\" stroke=\"none\" rx=\"2\"/>\n<text x=\"171.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4</text>\n<line x1=\"188.0\" y1=\"40.0\" x2=\"188.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"190.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"walk-slot2\" stroke=\"none\" rx=\"2\"/>\n<text x=\"205.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">5</text>\n<line x1=\"222.0\" y1=\"40.0\" x2=\"222.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"224.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"walk-slot3\" stroke=\"none\" rx=\"2\"/>\n<text x=\"239.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6</text>\n<line x1=\"256.0\" y1=\"40.0\" x2=\"256.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"258.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"walk-slot4\" stroke=\"none\" rx=\"2\"/>\n<text x=\"273.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">9</text>\n<line x1=\"290.0\" y1=\"40.0\" x2=\"290.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"292.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"walk-slot5\" stroke=\"none\" rx=\"2\"/>\n<text x=\"307.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">10</text>\n<line x1=\"324.0\" y1=\"40.0\" x2=\"324.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"326.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"walk-slot6\" stroke=\"none\" rx=\"2\"/>\n<text x=\"341.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">11</text>\n<line x1=\"358.0\" y1=\"40.0\" x2=\"358.0\" y2=\"60.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<rect x=\"360.0\" y=\"39.0\" width=\"30.0\" height=\"22.0\" fill=\"none\" id=\"walk-slot7\" stroke=\"none\" rx=\"2\"/>\n<text x=\"375.0\" y=\"55.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">12</text>\n<rect x=\"6.0\" y=\"84.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"walk-p3\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"42.5\" y=\"102.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 3</text>\n<text x=\"42.5\" y=\"120.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">1–222</text>\n<rect x=\"82.0\" y=\"84.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"walk-p4\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"118.5\" y=\"102.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 4</text>\n<text x=\"118.5\" y=\"120.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">223–437</text>\n<rect x=\"158.0\" y=\"84.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"walk-p5\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"194.5\" y=\"102.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 5</text>\n<text x=\"194.5\" y=\"120.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">438–653</text>\n<rect x=\"234.0\" y=\"84.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"walk-p6\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"270.5\" y=\"102.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 6</text>\n<text x=\"270.5\" y=\"120.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">654–771</text>\n<rect x=\"6.0\" y=\"136.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"walk-p9\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"42.5\" y=\"154.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 9</text>\n<text x=\"42.5\" y=\"172.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">772–986</text>\n<rect x=\"82.0\" y=\"136.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"walk-p10\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"118.5\" y=\"154.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 10</text>\n<text x=\"118.5\" y=\"172.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">987–1201</text>\n<rect x=\"158.0\" y=\"136.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"walk-p11\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"194.5\" y=\"154.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 11</text>\n<text x=\"194.5\" y=\"172.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">1202–1416</text>\n<rect x=\"234.0\" y=\"136.0\" width=\"73.0\" height=\"44.0\" fill=\"#e2e8f3\" id=\"walk-p12\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"270.5\" y=\"154.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 12</text>\n<text x=\"270.5\" y=\"172.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">1417–1600</text>\n<rect x=\"318.0\" y=\"84.0\" width=\"74.0\" height=\"44.0\" fill=\"#f3e6d4\" id=\"walk-p7\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" stroke-dasharray=\"3 2\"/>\n<text x=\"355.0\" y=\"102.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 7</text>\n<text x=\"355.0\" y=\"120.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">overflow</text>\n<rect x=\"318.0\" y=\"136.0\" width=\"74.0\" height=\"44.0\" fill=\"#f3e6d4\" id=\"walk-p8\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\" stroke-dasharray=\"3 2\"/>\n<text x=\"355.0\" y=\"154.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 8</text>\n<text x=\"355.0\" y=\"172.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">overflow</text>\n<path d=\"M307.0 106.0 L316.0 106.0\" stroke=\"#5d6b60\" stroke-width=\"1.2\" stroke-dasharray=\"3 2\" marker-end=\"url(#walk-arrow)\"/>\n<path d=\"M355.0 128.0 L355.0 134.0\" stroke=\"#5d6b60\" stroke-width=\"1.2\" stroke-dasharray=\"3 2\" marker-end=\"url(#walk-arrow)\"/>\n<text x=\"8.0\" y=\"210.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">the cursor's stack</text>\n<rect x=\"8.0\" y=\"248.0\" width=\"194.0\" height=\"24.0\" fill=\"#ffffff\" id=\"walk-f0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\" opacity=\"0.35\"/>\n<text x=\"14.0\" y=\"265.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"walk-ft0\" font-size=\"13\"></text>\n<rect x=\"8.0\" y=\"220.0\" width=\"194.0\" height=\"24.0\" fill=\"#ffffff\" id=\"walk-f1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\" opacity=\"0.35\"/>\n<text x=\"14.0\" y=\"237.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"walk-ft1\" font-size=\"13\"></text>\n<text x=\"212.0\" y=\"210.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">printed by .rows</text>\n<text x=\"212.0\" y=\"234.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"walk-rows\" font-size=\"13\">rows: 0</text>\n<text x=\"212.0\" y=\"254.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"walk-line\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"212.0\" y=\"274.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"walk-note\" font-size=\"13\"></text>\n</svg>\n";
const WALK = [{"page": 2, "kind": "root", "stack": [2], "printed": 0, "line": null}, {"page": 3, "kind": "leaf", "stack": [2, 3], "printed": 222, "line": "222,'Bella','bird',1,NULL"}, {"page": 4, "kind": "leaf", "stack": [2, 4], "printed": 437, "line": "437,'Nemo','bird',12,NULL"}, {"page": 5, "kind": "leaf", "stack": [2, 5], "printed": 653, "line": "653,'Coco','fish',7,NULL"}, {"page": 6, "kind": "leaf", "stack": [2, 6], "printed": 699, "line": "699,'Rex','rabbit',2,NULL"}, {"page": 7, "kind": "overflow", "stack": [2, 6], "printed": 699, "line": "699,'Rex','rabbit',2,NULL"}, {"page": 8, "kind": "overflow", "stack": [2, 6], "printed": 771, "line": "771,'Milo','cat',6,NULL"}, {"page": 9, "kind": "leaf", "stack": [2, 9], "printed": 986, "line": "986,'Tom','cat',0,NULL"}, {"page": 10, "kind": "leaf", "stack": [2, 10], "printed": 1201, "line": "1201,'Kiki','cat',11,NULL"}, {"page": 11, "kind": "leaf", "stack": [2, 11], "printed": 1416, "line": "1416,'Pip','cat',5,NULL"}, {"page": 12, "kind": "leaf", "stack": [2, 12], "printed": 1600, "line": "1600,'Bella','dog',2,NULL"}];
const CHILDREN = [3, 4, 5, 6, 9, 10, 11, 12];
const RANGES = {"3": [1, 222], "4": [223, 437], "5": [438, 653], "6": [654, 771], "9": [772, 986], "10": [987, 1201], "11": [1202, 1416], "12": [1417, 1600]};
const CELLS = {"3": 222, "4": 215, "5": 216, "6": 118, "9": 215, "10": 215, "11": 215, "12": 184};
const PHOTO = {"rowid": 700, "page": 6, "payload": 10014, "local": 1854, "index": 46};
const OVERFLOW = [7, 8];
const ROOM = 4080;
const N = 1600;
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

function mount(img) {
  const figure = html('figure', 'live walk-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The tree of table pets, walked page by page with a stack, as minisql .rows does.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const pages = [2, ...CHILDREN, ...OVERFLOW];
  const last = WALK.length + 1;

  function render(at, t) {
    const done = WALK.slice(0, Math.min(at, WALK.length));
    const now = at >= 1 && at <= WALK.length ? WALK[at - 1] : null;
    const read = new Set(done.map((w) => w.page));
    for (const n of pages) {
      const box = q(`walk-p${n}`);
      const current = now && now.page === n;
      box.setAttribute('stroke', current ? '#2d6a4f' : read.has(n) ? '#26392f' : '#5d6b60');
      box.setAttribute('stroke-width', current ? 2.6 : 1);
      box.setAttribute('opacity', at === 0 || read.has(n) ? 1 : 0.5);
    }
    const stack = at > WALK.length ? [] : now ? now.stack : [];
    const child = stack.length > 1 ? CHILDREN.indexOf(stack[1]) : -1;
    CHILDREN.forEach((c, i) => {
      q(`walk-slot${i}`).setAttribute('stroke', i === child ? '#2d6a4f' : 'none');
      q(`walk-slot${i}`).setAttribute('stroke-width', 2);
    });
    // One line from the root's slot to the leaf the cursor went down to.
    const edge = q('walk-edge');
    if (child >= 0) {
      const [lx, ly] = LEAF_XY[child];
      edge.setAttribute('d', `M${GEO.x + (child + 0.5) * GEO.slot} ${GEO.y + GEO.h} L${lx + GEO.w / 2} ${ly}`);
    }
    edge.setAttribute('opacity', child >= 0 ? 1 : 0);
    for (let d = 0; d < 2; d++) {
      const on = d < stack.length;
      const k = on && now && d === stack.length - 1 && now.kind !== 'overflow' && t < 1 ? ease(t) : 1;
      q(`walk-f${d}`).setAttribute('opacity', on ? 0.35 + 0.65 * k : 0.35);
      q(`walk-f${d}`).setAttribute('stroke', on ? '#2d6a4f' : '#d3d9c6');
      let label = '';
      if (on && d === 0) label = child >= 0 ? `page 2 · took child ${child + 1} of ${CHILDREN.length}` : `page 2 · next: child 1 of ${CHILDREN.length}`;
      if (on && d === 1) label = now.kind === 'overflow' ? `page ${stack[1]} · leaf, at cell ${PHOTO.index + 1}` : `page ${stack[1]} · leaf, ${CELLS[stack[1]]} cells`;
      q(`walk-ft${d}`).textContent = label;
    }
    const rows = at === 0 ? 0 : at > WALK.length ? N : now.printed;
    const pageReads = Math.min(at, WALK.length);
    q('walk-reads').textContent = `page reads: ${pageReads}`;
    q('walk-rows').textContent = `rows: ${num(rows)}`;
    const line = at === 0 ? '' : at > WALK.length ? WALK[WALK.length - 1].line : now.line;
    q('walk-line').textContent = line && line.length > 22 ? line.slice(0, 21) + '…' : line ?? '';
    q('walk-note').textContent = now && now.page === PHOTO.page ? `row ${PHOTO.rowid} waits for its photo` : '';
    let text;
    if (at === 0) text = 'minisql has read the 100-byte file header; the stack is empty. .rows 2 starts at page 2, the root of table pets. Press Play or Step.';
    else if (at > WALK.length) text = `Page ${CHILDREN[CHILDREN.length - 1]} was the root's last child, so the leaf pops, then the root: the stack is empty and the walk is over. ${WALK.length} page reads: the ${pages.length - OVERFLOW.length} pages of the tree, each once, and the ${OVERFLOW.length} overflow pages. Leaves were visited left to right, so the rows came out in rowid order, 1 to ${num(N)}.`;
    else if (now.kind === 'root') text = `Read page 2 and push it: the stack has one frame, depth 0. It is an interior page with ${CHILDREN.length} children and no rows. The cursor goes down its first child, page ${CHILDREN[0]}.`;
    else if (now.kind === 'overflow') {
      const k = OVERFLOW.indexOf(now.page);
      text = k < OVERFLOW.length - 1
        ? `Read page ${now.page} into a spare buffer, not onto the stack: ${num(ROOM)} more bytes of the photo, and the number of the next overflow page, ${OVERFLOW[k + 1]}.`
        : `Read page ${now.page}: the last ${num(ROOM)} bytes; its next-page number is 0. Row ${PHOTO.rowid} is complete (${num(PHOTO.payload)} bytes) and printed, and the rest of page ${PHOTO.page} follows.`;
    } else {
      const [lo, hi] = RANGES[now.page];
      const i = CHILDREN.indexOf(now.page);
      text = `${i ? `Pop page ${CHILDREN[i - 1]}: back at page 2, whose next child is page ${now.page}. ` : ''}Read page ${now.page} and push it: depth 1. A leaf: .rows decodes its ${CELLS[now.page]} cells in pointer order and prints `;
      text += now.page === PHOTO.page
        ? `rows ${lo} to ${PHOTO.rowid - 1}. Cell ${PHOTO.index + 1}, row ${PHOTO.rowid}, keeps only ${num(PHOTO.local)} of its ${num(PHOTO.payload)} bytes here; the rest is on overflow pages.`
        : `rows ${lo} to ${hi}.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count: last + 1, render, dur: () => 500, gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="walk"]')) mount(img);
