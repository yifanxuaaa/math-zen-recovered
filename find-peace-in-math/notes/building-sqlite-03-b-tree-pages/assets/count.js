// The movable version of count.svg: .count and .rows walk the same pages of pets.db.
// From two runs of minisql (tag minisql-03) with MINISQL_TRACE=1: `.count 2` reads the same 9
// tree pages as `.rows 2` but no overflow page, and decodes no cell; it adds up bytes 3-4 of each
// leaf, the cell count (the trace's "page" events). `.rows 2` decodes one cell per row (its
// "cell" events). Nothing moves until Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-03-b-tree-pages.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 364\" width=\"400\" height=\"364\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>.count and .rows on the 8 leaves of pets.db</title>\n<desc>For each leaf, .count reads the 2 bytes of its cell count, bytes 3 and 4 of the page, and adds them up; .rows decodes every cell. Both read the same 9 tree pages; .rows also reads the 2 overflow pages.</desc>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">Same walk, different work per leaf</text>\n<text x=\"8.0\" y=\"46.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page</text>\n<text x=\"50.0\" y=\"46.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">.count: bytes 3–4</text>\n<text x=\"190.0\" y=\"46.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">.rows: cells</text>\n<rect x=\"2.0\" y=\"56.0\" width=\"396.0\" height=\"24.0\" fill=\"#ffffff\" id=\"count-row0\" stroke=\"none\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"74.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">3</text>\n<rect x=\"50.0\" y=\"58.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b0a\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"78.0\" y=\"58.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b0b\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"63.0\" y=\"73.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"91.0\" y=\"73.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">de</text>\n<text x=\"110.0\" y=\"74.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"count-add0\" font-size=\"13\" font-weight=\"600\" opacity=\"0\">+222</text>\n<rect x=\"190.0\" y=\"61.0\" width=\"150.0\" height=\"14.0\" fill=\"#f2f4ee\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"190.0\" y=\"61.0\" width=\"0.0\" height=\"14.0\" fill=\"#d9bfd2\" id=\"count-bar0\" stroke=\"none\" rx=\"2\"/>\n<text x=\"345.0\" y=\"74.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"count-n0\" font-size=\"13\" opacity=\"0\">222</text>\n<rect x=\"2.0\" y=\"82.0\" width=\"396.0\" height=\"24.0\" fill=\"#ffffff\" id=\"count-row1\" stroke=\"none\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"100.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">4</text>\n<rect x=\"50.0\" y=\"84.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b1a\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"78.0\" y=\"84.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b1b\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"63.0\" y=\"99.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"91.0\" y=\"99.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">d7</text>\n<text x=\"110.0\" y=\"100.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"count-add1\" font-size=\"13\" font-weight=\"600\" opacity=\"0\">+215</text>\n<rect x=\"190.0\" y=\"87.0\" width=\"145.3\" height=\"14.0\" fill=\"#f2f4ee\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"190.0\" y=\"87.0\" width=\"0.0\" height=\"14.0\" fill=\"#d9bfd2\" id=\"count-bar1\" stroke=\"none\" rx=\"2\"/>\n<text x=\"340.3\" y=\"100.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"count-n1\" font-size=\"13\" opacity=\"0\">215</text>\n<rect x=\"2.0\" y=\"108.0\" width=\"396.0\" height=\"24.0\" fill=\"#ffffff\" id=\"count-row2\" stroke=\"none\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"126.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">5</text>\n<rect x=\"50.0\" y=\"110.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b2a\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"78.0\" y=\"110.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b2b\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"63.0\" y=\"125.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"91.0\" y=\"125.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">d8</text>\n<text x=\"110.0\" y=\"126.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"count-add2\" font-size=\"13\" font-weight=\"600\" opacity=\"0\">+216</text>\n<rect x=\"190.0\" y=\"113.0\" width=\"145.9\" height=\"14.0\" fill=\"#f2f4ee\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"190.0\" y=\"113.0\" width=\"0.0\" height=\"14.0\" fill=\"#d9bfd2\" id=\"count-bar2\" stroke=\"none\" rx=\"2\"/>\n<text x=\"340.9\" y=\"126.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"count-n2\" font-size=\"13\" opacity=\"0\">216</text>\n<rect x=\"2.0\" y=\"134.0\" width=\"396.0\" height=\"24.0\" fill=\"#ffffff\" id=\"count-row3\" stroke=\"none\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"152.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">6</text>\n<rect x=\"50.0\" y=\"136.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b3a\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"78.0\" y=\"136.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b3b\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"63.0\" y=\"151.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"91.0\" y=\"151.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">76</text>\n<text x=\"110.0\" y=\"152.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"count-add3\" font-size=\"13\" font-weight=\"600\" opacity=\"0\">+118</text>\n<rect x=\"190.0\" y=\"139.0\" width=\"79.7\" height=\"14.0\" fill=\"#f2f4ee\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"190.0\" y=\"139.0\" width=\"0.0\" height=\"14.0\" fill=\"#d9bfd2\" id=\"count-bar3\" stroke=\"none\" rx=\"2\"/>\n<text x=\"274.7\" y=\"152.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"count-n3\" font-size=\"13\" opacity=\"0\">118</text>\n<rect x=\"2.0\" y=\"160.0\" width=\"396.0\" height=\"24.0\" fill=\"#ffffff\" id=\"count-row4\" stroke=\"none\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"178.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">9</text>\n<rect x=\"50.0\" y=\"162.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b4a\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"78.0\" y=\"162.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b4b\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"63.0\" y=\"177.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"91.0\" y=\"177.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">d7</text>\n<text x=\"110.0\" y=\"178.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"count-add4\" font-size=\"13\" font-weight=\"600\" opacity=\"0\">+215</text>\n<rect x=\"190.0\" y=\"165.0\" width=\"145.3\" height=\"14.0\" fill=\"#f2f4ee\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"190.0\" y=\"165.0\" width=\"0.0\" height=\"14.0\" fill=\"#d9bfd2\" id=\"count-bar4\" stroke=\"none\" rx=\"2\"/>\n<text x=\"340.3\" y=\"178.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"count-n4\" font-size=\"13\" opacity=\"0\">215</text>\n<rect x=\"2.0\" y=\"186.0\" width=\"396.0\" height=\"24.0\" fill=\"#ffffff\" id=\"count-row5\" stroke=\"none\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"204.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">10</text>\n<rect x=\"50.0\" y=\"188.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b5a\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"78.0\" y=\"188.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b5b\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"63.0\" y=\"203.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"91.0\" y=\"203.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">d7</text>\n<text x=\"110.0\" y=\"204.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"count-add5\" font-size=\"13\" font-weight=\"600\" opacity=\"0\">+215</text>\n<rect x=\"190.0\" y=\"191.0\" width=\"145.3\" height=\"14.0\" fill=\"#f2f4ee\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"190.0\" y=\"191.0\" width=\"0.0\" height=\"14.0\" fill=\"#d9bfd2\" id=\"count-bar5\" stroke=\"none\" rx=\"2\"/>\n<text x=\"340.3\" y=\"204.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"count-n5\" font-size=\"13\" opacity=\"0\">215</text>\n<rect x=\"2.0\" y=\"212.0\" width=\"396.0\" height=\"24.0\" fill=\"#ffffff\" id=\"count-row6\" stroke=\"none\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"230.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">11</text>\n<rect x=\"50.0\" y=\"214.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b6a\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"78.0\" y=\"214.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b6b\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"63.0\" y=\"229.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"91.0\" y=\"229.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">d7</text>\n<text x=\"110.0\" y=\"230.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"count-add6\" font-size=\"13\" font-weight=\"600\" opacity=\"0\">+215</text>\n<rect x=\"190.0\" y=\"217.0\" width=\"145.3\" height=\"14.0\" fill=\"#f2f4ee\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"190.0\" y=\"217.0\" width=\"0.0\" height=\"14.0\" fill=\"#d9bfd2\" id=\"count-bar6\" stroke=\"none\" rx=\"2\"/>\n<text x=\"340.3\" y=\"230.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"count-n6\" font-size=\"13\" opacity=\"0\">215</text>\n<rect x=\"2.0\" y=\"238.0\" width=\"396.0\" height=\"24.0\" fill=\"#ffffff\" id=\"count-row7\" stroke=\"none\" rx=\"3\" opacity=\"0\"/>\n<text x=\"8.0\" y=\"256.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">12</text>\n<rect x=\"50.0\" y=\"240.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b7a\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"78.0\" y=\"240.0\" width=\"26.0\" height=\"20.0\" fill=\"#f3e6d4\" id=\"count-b7b\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"63.0\" y=\"255.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<text x=\"91.0\" y=\"255.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">b8</text>\n<text x=\"110.0\" y=\"256.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"count-add7\" font-size=\"13\" font-weight=\"600\" opacity=\"0\">+184</text>\n<rect x=\"190.0\" y=\"243.0\" width=\"124.3\" height=\"14.0\" fill=\"#f2f4ee\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"190.0\" y=\"243.0\" width=\"0.0\" height=\"14.0\" fill=\"#d9bfd2\" id=\"count-bar7\" stroke=\"none\" rx=\"2\"/>\n<text x=\"319.3\" y=\"256.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"count-n7\" font-size=\"13\" opacity=\"0\">184</text>\n<line x1=\"8.0\" y1=\"274.0\" x2=\"392.0\" y2=\"274.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<text x=\"200.0\" y=\"294.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">.count</text>\n<text x=\"320.0\" y=\"294.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">.rows</text>\n<text x=\"8.0\" y=\"316.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">page reads</text>\n<text x=\"200.0\" y=\"316.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"count-r1\" font-size=\"13\">0</text>\n<text x=\"320.0\" y=\"316.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"count-r2\" font-size=\"13\">0</text>\n<text x=\"8.0\" y=\"336.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">cells decoded</text>\n<text x=\"200.0\" y=\"336.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"count-c1\" font-size=\"13\">0</text>\n<text x=\"320.0\" y=\"336.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"count-c2\" font-size=\"13\">0</text>\n<text x=\"8.0\" y=\"356.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">rows</text>\n<text x=\"200.0\" y=\"356.0\" text-anchor=\"middle\" fill=\"#2d6a4f\" id=\"count-sum\" font-size=\"13\" font-weight=\"600\">0</text>\n<text x=\"320.0\" y=\"356.0\" text-anchor=\"middle\" fill=\"#2d6a4f\" id=\"count-dec\" font-size=\"13\" font-weight=\"600\">0</text>\n</svg>\n";
const CHILDREN = [3, 4, 5, 6, 9, 10, 11, 12];
const CELLS = [222, 215, 216, 118, 215, 215, 215, 184];
const HEADS = [[0, 222], [0, 215], [0, 216], [0, 118], [0, 215], [0, 215], [0, 215], [0, 184]];
const PHOTO_AT = 3;
const OVF = 2;
const MAXC = 222;
const BAR_W = 150;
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
  const figure = html('figure', 'live count-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'For each leaf, .count reads two header bytes while .rows decodes every cell.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const n = CHILDREN.length;
  const hex2 = (b) => b.toString(16).padStart(2, '0');
  // Steps: 0 before, 1 the root, 2..n+1 one leaf each, then the totals.
  function render(at, t) {
    const leaves = Math.max(0, Math.min(at - 1, n));
    const cur = at - 2;
    let sum = 0;
    let decoded = 0;
    CHILDREN.forEach((p, i) => {
      const on = i < leaves;
      const now = i === cur;
      const k = now && t < 1 ? ease(t) : 1;
      q(`count-row${i}`).setAttribute('opacity', now ? 1 : 0);
      for (const s of ['a', 'b']) {
        q(`count-b${i}${s}`).setAttribute('stroke', now ? '#2d6a4f' : '#d3d9c6');
        q(`count-b${i}${s}`).setAttribute('stroke-width', now ? 2 : 1);
      }
      q(`count-add${i}`).setAttribute('opacity', on ? k : 0);
      q(`count-n${i}`).setAttribute('opacity', on ? k : 0);
      q(`count-bar${i}`).setAttribute('width', on ? BAR_W * CELLS[i] / MAXC * k : 0);
      if (on) { sum += CELLS[i]; decoded += Math.round(CELLS[i] * k); }
    });
    const reads = at === 0 ? 0 : 1 + leaves;
    const ovf = leaves > PHOTO_AT ? OVF : 0;
    q('count-r1').textContent = String(reads);
    q('count-r2').textContent = ovf ? `${reads + ovf} (${reads} + ${ovf} overflow)` : String(reads);
    q('count-c1').textContent = '0';
    q('count-c2').textContent = num(decoded);
    q('count-sum').textContent = num(sum);
    q('count-dec').textContent = num(decoded);
    let text;
    if (at === 0) text = 'Both commands walk the same tree in the same order. The difference is what they do on each leaf. Press Play or Step.';
    else if (at === 1) text = 'Both read page 2, the root, and go down its children. Its cells are page numbers, not rows: neither command counts them.';
    else if (cur < n) {
      const p = CHILDREN[cur];
      text = `Page ${p}: .count reads bytes 3–4 of the header, ${hex2(HEADS[cur][0])} ${hex2(HEADS[cur][1])} = ${CELLS[cur]}, and adds it: one cell per row. .rows finds and decodes all ${CELLS[cur]} cells to print them.`;
      if (cur === PHOTO_AT) text += ` One of them is the photo, so .rows also reads its ${OVF} overflow pages; .count never looks at a cell, so it never learns there is a photo.`;
    } else text = `Both say ${num(sum)}, as sqlite3's count(*) does. .count read ${reads} pages and decoded nothing; .rows read ${reads + OVF} pages and decoded ${num(sum)} cells. Neither can skip a leaf: the only place a leaf's count is written is the leaf itself.`;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count: n + 3, render, dur: (at) => (at >= 2 && at <= n + 1 ? 700 : 0), gap: () => 1400, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="count"]')) mount(img);
