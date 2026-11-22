// The movable version of overflow.svg: where the bytes of a payload of L bytes go.
// U = 4084 is the usable size of a page of pets.db. The rule is the file format's ("Cell Payload
// Overflow Pages") and minisql's local_size (tag minisql-03): X = U - 35; if L <= X all of it stays in
// the cell; else M = (U - 12)*32/255 - 23 and K = M + (L - M) mod (U - 4), and the cell keeps K
// bytes if K <= X, M if not. The rest goes to overflow pages of U - 4 bytes each. For the photo of
// row 700 the page numbers and next-page numbers are read from pets.db. Choose L
// with the slider or a preset, then Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-03-b-tree-pages.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 336\" width=\"400\" height=\"336\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>A payload of 10,014 bytes on pages of 4,096 bytes: 1,854 on the leaf, the rest on 2 overflow pages</title>\n<desc>Row 700 of pets.db, the pet with a photo: its payload is 10,014 bytes. X = U − 35 = 4,049, M = 487, K = M + (L − M) mod (U − 4) = 1,854. So 1,854 bytes stay in the cell on page 6, followed by the number of the first overflow page, 7; page 7 holds 4,080 bytes and points to page 8, which holds the last 4,080 and points to 0.</desc>\n<defs><marker id=\"ovf-arrow\" viewBox=\"0 0 8 8\" refX=\"7\" refY=\"4\" markerWidth=\"6\" markerHeight=\"6\" orient=\"auto\"><path d=\"M0 0 L8 4 L0 8 z\" fill=\"#5d6b60\"/></marker></defs>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"ovf-title\" font-size=\"15\" font-weight=\"600\">A payload of L bytes, U = 4,084</text>\n<text x=\"8.0\" y=\"44.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"ovf-l0\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"63.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"ovf-l1\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"82.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"ovf-l2\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"101.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"ovf-l3\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"120.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"ovf-l4\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"139.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"ovf-l5\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"158.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"ovf-l6\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"184.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">the payload, to scale:</text>\n<rect x=\"8.0\" y=\"192.0\" width=\"384.0\" height=\"20.0\" fill=\"#f2f4ee\" id=\"ovf-bar\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<g id=\"ovf-parts\"></g>\n<g id=\"ovf-chain\"></g>\n<text x=\"8.0\" y=\"328.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"ovf-foot\" font-size=\"13\"></text>\n</svg>\n";
const U = 4084;
const X = 4049;
const M = 487;
const PHOTO = {"payload": 10014, "rowid": 700, "page": 6, "chain": [7, 8], "next": [8, 0]};
const PRESETS = [[4049, "X"], [4050, "X + 1"], [10014, "the photo"]];
const MAX = 20000;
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
  const figure = html('figure', 'live overflow-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'A payload split into the part kept in the cell and a chain of overflow pages.');
  const q = (id) => view.getElementById(id);
  const presets = choices('L =', PRESETS.map(([v, name]) => `${num(v)} (${name})`));
  const slider = html('input');
  slider.type = 'range';
  slider.min = '1';
  slider.max = String(MAX);
  slider.value = String(PHOTO.payload);
  slider.setAttribute('aria-label', 'Payload size L in bytes');
  const label = html('label', null, 'L');
  const ui = controls([label, slider]);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, presets.options, ui.bar, say);
  let L = PHOTO.payload;
  const parts = q('ovf-parts');
  const chain = q('ovf-chain');
  const ROOM = U - 4;
  // The site's styles colour every SVG text muted; a text drawn here keeps its own colour inline.
  const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };
  const split = () => {
    if (L <= X) return { spills: false, local: L, K: null, pages: 0 };
    const K = M + ((L - M) % ROOM);
    const local = K <= X ? K : M;
    return { spills: true, local, K, pages: Math.ceil((L - local) / ROOM) };
  };
  const steps = () => (split().spills ? 6 : 3);
  const hex4 = (v) => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].map((b) => b.toString(16).padStart(2, '0')).join(' ');

  function render(at, t) {
    const s = split();
    const real = L === PHOTO.payload;
    presets.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(PRESETS[i][0] === L)));
    if (slider.value !== String(L)) slider.value = String(L);
    // The lines of arithmetic, and the step at which each appears.
    const lines = s.spills ? [
      [0, `L = ${num(L)} bytes${real ? `: row ${PHOTO.rowid}, the photo` : ''}`],
      [1, `X = U − 35 = ${num(X)}. L > X: it spills`],
      [2, `M = (U − 12)·32/255 − 23 = ${M}`],
      [3, 'K = M + (L − M) mod (U − 4)'],
      [3, `   = ${M} + ${num(L - M)} mod ${num(ROOM)} = ${num(s.K)}`],
      [4, s.K <= X ? `K ≤ X: the cell keeps K = ${num(s.local)} B` : `K > X: the cell keeps only M = ${M} B`],
      [5, `${num(L - s.local)} B on ${s.pages} overflow page${s.pages === 1 ? '' : 's'}`],
    ] : [
      [0, `L = ${num(L)} bytes`],
      [1, `X = U − 35 = ${num(X)}. L ≤ X: it all fits`],
      [2, `the cell keeps all ${num(L)} bytes`],
    ];
    for (let i = 0; i < 7; i++) {
      const node = q(`ovf-l${i}`);
      const [k, text] = lines[i] ?? [99, ''];
      node.textContent = text;
      node.setAttribute('opacity', at >= k ? (at === k && k > 0 && t < 1 ? ease(t) : 1) : 0);
    }
    // The payload bar, to scale: the local part, then one piece per overflow page.
    parts.replaceChildren();
    chain.replaceChildren();
    const barOn = s.spills ? at >= 4 : at >= 2;
    const scale = 384 / L;
    if (barOn) {
      parts.append(svgEl('rect', { x: 8, y: 192, width: Math.max(1.5, s.local * scale), height: 20, fill: '#cfe3d4', stroke: '#2d6a4f', 'stroke-width': 1 }));
      for (let k = 0; k < s.pages; k++) {
        const from = s.local + k * ROOM;
        const w = Math.min(ROOM, L - from) * scale;
        parts.append(svgEl('rect', { x: 8 + from * scale, y: 192, width: Math.max(1, w), height: 20, fill: '#f3e6d4', stroke: '#5d6b60', 'stroke-width': 0.8 }));
      }
      parts.append(svgText({ x: 8, y: 230, 'font-size': 13, fill: '#2d6a4f' }, `${num(s.local)} B in the cell`));
      if (s.pages) parts.append(svgText({ x: 392, y: 230, 'font-size': 13, fill: '#5d6b60', 'text-anchor': 'end' }, `${num(L - s.local)} B overflow`));
    }
    // The chain, at the last step: the leaf and at most two overflow pages.
    let foot = '';
    if (s.spills && at >= 5) {
      const k = at === 5 && t < 1 ? ease(t) : 1;
      const boxes = [{ title: real ? `leaf page ${PHOTO.page}` : 'the leaf', body: `${num(s.local)} B + next`, ptr: real ? hex4(PHOTO.chain[0]) : 'page a' }];
      const shown = Math.min(s.pages, 2);
      for (let j = 0; j < shown; j++) {
        const lastOne = j === s.pages - 1;
        const fill = lastOne ? L - s.local - j * ROOM : ROOM;
        boxes.push({ title: real ? `page ${PHOTO.chain[j]}` : `overflow ${j + 1}`, body: `next + ${num(fill)} B`, ptr: real ? hex4(PHOTO.next[j]) : lastOne ? '00 00 00 00' : 'page b' });
      }
      const w = 116;
      const gap = boxes.length > 1 ? (384 - boxes.length * w) / (boxes.length - 1) : 0;
      boxes.forEach((b, j) => {
        const x = 8 + j * (w + gap);
        const g = svgEl('g', { opacity: j === 0 ? 1 : k });
        g.append(svgEl('rect', { x, y: 244, width: w, height: 66, rx: 3, fill: j ? '#f3e6d4' : '#e2e8f3', stroke: '#5d6b60', 'stroke-width': 1 }));
        g.append(svgText({ x: x + w / 2, y: 262, 'font-size': 13, fill: '#26392f', 'font-weight': 600, 'text-anchor': 'middle' }, b.title));
        g.append(svgText({ x: x + w / 2, y: 281, 'font-size': 13, fill: '#5d6b60', 'text-anchor': 'middle' }, b.body));
        g.append(svgText({ x: x + w / 2, y: 300, 'font-size': 13, fill: '#b2573f', 'text-anchor': 'middle', 'font-family': "ui-monospace, 'SF Mono', Menlo, monospace" }, b.ptr));
        if (j) g.append(svgEl('path', { d: `M${x - gap + 2} 277 L${x - 3} 277`, stroke: '#5d6b60', 'stroke-width': 1.2, fill: 'none', 'marker-end': 'url(#ovf-arrow)' }));
        chain.append(g);
      });
      foot = s.pages > shown ? `… and ${s.pages - shown} more overflow pages` : 'each page holds the next page’s number';
    }
    q('ovf-foot').textContent = foot;
    let text;
    const kept = L - s.K;
    if (at === 0) text = `A payload of ${num(L)} bytes is going into a leaf of pets.db, where a page has U = ${num(U)} usable bytes. How much stays in the cell? Press Play or Step, or change L.`;
    else if (!s.spills) text = at === 1 ? `${num(L)} ≤ X = ${num(X)}: the whole payload stays in the cell. X is nearly the whole usable page, less a few bytes for the page header, the cell pointer and the cell's own numbers.` : `Nothing spills: the cell is the payload size, the rowid and all ${num(L)} bytes. Try ${num(X + 1)}, one byte more.`;
    else if (at === 1) text = `${num(L)} is more than X = ${num(X)}, so part of it goes to overflow pages. Each overflow page starts with the number of the next one (4 bytes), so it holds U − 4 = ${num(ROOM)} payload bytes.`;
    else if (at === 2) text = `M = ${M} is the least a spilling cell keeps on its leaf, about an eighth of the page.`;
    else if (at === 3) text = `K is what the cell would keep so that the rest, L − K = ${num(kept)}, is a whole number of overflow pages: ${kept === 0 ? 'none at all' : `${num(kept / ROOM)} × ${num(ROOM)}`}. Whether the cell can keep that much is the next step.`;
    else if (at === 4) text = s.K <= X ? `K fits in a cell (K ≤ X), so the cell keeps K = ${num(s.local)} bytes, and every overflow page is full.` : `K = ${num(s.K)} would not fit in a cell (K > X), so the cell keeps only M = ${M} bytes, and the last overflow page is part empty.`;
    else {
      const more = s.pages === 1 ? 'Reading the row costs 1 more page read.' : `Reading the row costs ${s.pages} more page reads, one after another: a page's number is known only once the page before it has been read.`;
      text = real ? `In pets.db: the cell on page ${PHOTO.page} ends with ${hex4(PHOTO.chain[0])}, page ${PHOTO.chain[0]}; page ${PHOTO.chain[0]} starts with ${hex4(PHOTO.next[0])}, page ${PHOTO.chain[1]}; page ${PHOTO.chain[1]} starts with 00 00 00 00: the end. ${more}` : more;
    }
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: steps, render, dur: () => 450, gap: () => 1700, ui });
  const choose = (v) => { L = Math.max(1, Math.min(MAX, v)); run.jump(0); };
  slider.addEventListener('input', () => choose(Number(slider.value)));
  presets.buttons.forEach((b, i) => b.addEventListener('click', () => choose(PRESETS[i][0])));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="overflow"]')) mount(img);
