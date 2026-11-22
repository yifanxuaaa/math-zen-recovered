// The movable version of page.svg: finding the cells on page 2.
// Replays minisql (tag minisql-02) running `.rows 2` on pets.db with MINISQL_TRACE=1: it reads the
// 100-byte header, then page 2 in one read of 4,096 bytes. On the page it looks at byte 0 (the
// page type, 0x0d for a page of rows), bytes 3-4 (the number of cells) and the cell pointers from
// byte 8, two bytes each, which give the offset of each cell; it skips the other header bytes.
// The cells sit at the end of the page. Nothing moves until Play or Step; without JavaScript the
// plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-02-varints-and-records.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 318\" width=\"400\" height=\"318\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Page 2 of pets.db: the page header, the cell pointers and the cells</title>\n<desc>Page 2 of pets.db, 4,096 bytes. Its first 14 bytes are the page header and 3 cell pointers; the cells sit at the end of the page, from offset 4,040, each pointed to by one pointer.</desc>\n<defs><pattern id=\"page-hatch\" width=\"4\" height=\"4\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"4\" stroke=\"#9aa59b\" stroke-width=\"2\"/></pattern></defs>\n<text x=\"20.0\" y=\"18.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">Page 2 of pets.db: 4,096 bytes, read in one piece</text>\n<rect x=\"20.0\" y=\"34.0\" width=\"360.0\" height=\"14.0\" fill=\"#f2f4ee\" id=\"page-bar\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"2\"/>\n<rect x=\"20.0\" y=\"34.0\" width=\"360.0\" height=\"14.0\" fill=\"#2d6a4f\" id=\"page-bar-hit\" stroke=\"none\" rx=\"2\" opacity=\"0.04\"/>\n<rect x=\"20.0\" y=\"34.0\" width=\"3.0\" height=\"14.0\" fill=\"#e2e8f3\" stroke=\"#26392f\" stroke-width=\"0.6\"/>\n<rect x=\"375.1\" y=\"34.0\" width=\"3.9\" height=\"14.0\" fill=\"#efe2ec\" stroke=\"#26392f\" stroke-width=\"0.6\"/>\n<text x=\"20.0\" y=\"60.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"9.5\">↑ header</text>\n<text x=\"380.0\" y=\"60.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"9.5\">cells ↑</text>\n<text x=\"200.0\" y=\"60.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9.5\">free space: 4,026 bytes</text>\n<text x=\"20.0\" y=\"78.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"10\">bytes 0–13: the page header, then the cell pointers</text>\n<rect x=\"20.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#e5efe6\" id=\"page-b0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"31.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0d</text>\n<rect x=\"45.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#f2f4ee\" id=\"page-b1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"56.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"70.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#f2f4ee\" id=\"page-b2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"81.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"95.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#f3e6d4\" id=\"page-b3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"106.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"120.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#f3e6d4\" id=\"page-b4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"131.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">03</text>\n<rect x=\"145.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#f2f4ee\" id=\"page-b5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0f</text>\n<rect x=\"170.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#f2f4ee\" id=\"page-b6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"181.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">c8</text>\n<rect x=\"195.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#f2f4ee\" id=\"page-b7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"206.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"220.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"page-b8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"231.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0f</text>\n<rect x=\"245.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"page-b9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"256.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">e7</text>\n<rect x=\"270.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"page-b10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"281.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0f</text>\n<rect x=\"295.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"page-b11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"306.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">db</text>\n<rect x=\"320.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"page-b12\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"331.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0f</text>\n<rect x=\"345.0\" y=\"84.0\" width=\"23.0\" height=\"24.0\" fill=\"#e2e8f3\" id=\"page-b13\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"356.5\" y=\"100.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">c8</text>\n<text x=\"31.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.6\">type</text>\n<text x=\"31.5\" y=\"132.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"7.8\">0</text>\n<text x=\"69.0\" y=\"122.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"8.6\">freeblock</text>\n<text x=\"69.0\" y=\"132.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"7.8\">1–2</text>\n<text x=\"119.0\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.6\">cells</text>\n<text x=\"119.0\" y=\"132.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"7.8\">3–4</text>\n<text x=\"169.0\" y=\"122.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"8.6\">content</text>\n<text x=\"169.0\" y=\"132.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"7.8\">5–6</text>\n<text x=\"206.5\" y=\"122.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"8.6\">frag.</text>\n<text x=\"206.5\" y=\"132.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"7.8\">7</text>\n<text x=\"244.0\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.6\">cell 0</text>\n<text x=\"244.0\" y=\"132.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"7.8\">8–9</text>\n<text x=\"294.0\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.6\">cell 1</text>\n<text x=\"294.0\" y=\"132.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"7.8\">10–11</text>\n<text x=\"344.0\" y=\"122.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.6\">cell 2</text>\n<text x=\"344.0\" y=\"132.0\" text-anchor=\"middle\" fill=\"#9aa59b\" font-size=\"7.8\">12–13</text>\n<text x=\"20.0\" y=\"158.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"10\">bytes 4,040–4,095: the cells, packed from the end</text>\n<rect x=\"20.0\" y=\"162.0\" width=\"120.6\" height=\"34.0\" fill=\"#f1edd2\" id=\"page-cell-2\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"81.1\" y=\"177.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\" font-weight=\"600\">rowid 3</text>\n<text x=\"81.1\" y=\"189.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">19 B</text>\n<text x=\"21.0\" y=\"208.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,040</text>\n<rect x=\"142.1\" y=\"162.0\" width=\"75.6\" height=\"34.0\" fill=\"#dcecec\" id=\"page-cell-1\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"180.7\" y=\"177.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\" font-weight=\"600\">rowid 2</text>\n<text x=\"180.7\" y=\"189.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">12 B</text>\n<text x=\"143.1\" y=\"208.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,059</text>\n<rect x=\"219.3\" y=\"162.0\" width=\"82.1\" height=\"34.0\" fill=\"#efe2ec\" id=\"page-cell-0\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"261.1\" y=\"177.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\" font-weight=\"600\">rowid 1</text>\n<text x=\"261.1\" y=\"189.0\" text-anchor=\"middle\" fill=\"#5d6b60\" font-size=\"9\">13 B</text>\n<text x=\"220.3\" y=\"208.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,071</text>\n<rect x=\"302.9\" y=\"162.0\" width=\"77.1\" height=\"34.0\" fill=\"url(#page-hatch)\" stroke=\"#5d6b60\" stroke-width=\"0.8\" rx=\"3\"/>\n<text x=\"341.4\" y=\"183.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.6\">reserved</text>\n<text x=\"303.9\" y=\"208.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,084</text>\n<path id=\"page-arrow-0\" d=\"M244.0 136 C244.0 152 261.1 132 261.1 160\" fill=\"none\" stroke=\"#2d6a4f\" stroke-width=\"1.8\" opacity=\"0\"/>\n<path id=\"page-arrow-1\" d=\"M294.0 136 C294.0 152 180.7 132 180.7 160\" fill=\"none\" stroke=\"#2d6a4f\" stroke-width=\"1.8\" opacity=\"0\"/>\n<path id=\"page-arrow-2\" d=\"M344.0 136 C344.0 152 81.1 132 81.1 160\" fill=\"none\" stroke=\"#2d6a4f\" stroke-width=\"1.8\" opacity=\"0\"/>\n<text x=\"20.0\" y=\"238.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">minisql prints, one line per cell:</text>\n<text x=\"20.0\" y=\"256.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"page-out-0\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" opacity=\"0.25\">1,'Rex','dog',3</text>\n<text x=\"20.0\" y=\"272.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"page-out-1\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" opacity=\"0.25\">2,'Tom','cat',NULL</text>\n<text x=\"20.0\" y=\"288.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"page-out-2\" font-size=\"11\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" opacity=\"0.25\">3,'Pip, Jr.','bird',2</text>\n<text x=\"20.0\" y=\"310.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"page-reads\" font-size=\"10.5\">reads: the 100-byte header, then page 2 (4,096 bytes at offset 4,096)</text>\n</svg>\n";
const HEAD = [13, 0, 0, 0, 3, 15, 200, 0, 15, 231, 15, 219, 15, 200];
const POINTERS = [4071, 4059, 4040];
const SIZES = [13, 12, 19];
const LINES = ["1,'Rex','dog',3", "2,'Tom','cat',NULL", "3,'Pip, Jr.','bird',2"];
const P = 4096;
const ROWIDS = [1, 2, 3];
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
  const figure = html('figure', 'live page-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Page 2 of pets.db: its header, its cell pointers and the cells they point to.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const n = POINTERS.length;
  const arrows = POINTERS.map((_, i) => q(`page-arrow-${i}`));
  const lengths = arrows.map((a) => a.getTotalLength?.() ?? 200);
  const hex = (b) => b.toString(16).padStart(2, '0');

  // Steps: 0 before, 1 the page read, 2 byte 0, 3 bytes 3-4, 4.. one per cell pointer, then the end.
  const count = 4 + n + 1;
  function render(at, t) {
    const hot = new Set();
    if (at === 2) hot.add(0);
    if (at === 3) { hot.add(3); hot.add(4); }
    const cellAt = at - 4;
    if (cellAt >= 0 && cellAt < n) { hot.add(8 + 2 * cellAt); hot.add(9 + 2 * cellAt); }
    HEAD.forEach((_, i) => {
      const box = q(`page-b${i}`);
      const used = i === 0 || i === 3 || i === 4 || i >= 8;
      const seen = at >= 2 && (i === 0 || (at >= 3 && (i === 3 || i === 4)) || (i >= 8 && Math.floor((i - 8) / 2) < at - 4));
      box.setAttribute('stroke', hot.has(i) ? '#2d6a4f' : '#d3d9c6');
      box.setAttribute('stroke-width', hot.has(i) ? 2.4 : 1);
      box.setAttribute('opacity', at >= 1 && (seen || !used) ? 1 : at >= 1 ? 0.75 : 0.45);
    });
    q('page-bar-hit').setAttribute('opacity', at >= 1 ? (at === 1 ? 0.04 + 0.16 * (t < 1 ? t : 1) : 0.2) : 0.04);
    POINTERS.forEach((_, i) => {
      const shown = at - 4 >= i;
      const a = arrows[i];
      const k = at - 4 === i ? ease(t) : shown ? 1 : 0;
      a.setAttribute('opacity', shown ? 1 : 0);
      a.setAttribute('stroke-dasharray', `${lengths[i]}`);
      a.setAttribute('stroke-dashoffset', `${lengths[i] * (1 - k)}`);
      a.setAttribute('stroke-width', at - 4 === i ? 2.4 : 1.4);
      const block = q(`page-cell-${i}`);
      block.setAttribute('stroke', at - 4 === i ? '#2d6a4f' : '#5d6b60');
      block.setAttribute('stroke-width', at - 4 === i ? 2.4 : 1);
      q(`page-out-${i}`).setAttribute('opacity', at - 4 >= i ? 1 : 0.25);
    });
    q('page-reads').textContent = at === 0 ? 'reads: the 100-byte header so far' : `reads: the 100-byte header, then page 2 (${num(P)} bytes at offset ${num(P)})`;
    let text;
    if (at === 0) text = `minisql has opened pets.db: one read of the 100-byte file header gave the page size, ${num(P)}. Page 2 starts at (2 − 1) · ${num(P)} = ${num(P)}. Press Play or Step.`;
    else if (at === 1) text = `One read brings the whole page into memory: ${num(P)} bytes at offset ${num(P)}. Everything below is read from that copy, with no further disk access.`;
    else if (at === 2) text = `Byte 0 is the page type: 0x${hex(HEAD[0])}, a page that holds rows. minisql refuses any other type for now; Lesson 3 reads the others.`;
    else if (at === 3) text = `Bytes 3–4 are the number of cells, ${hex(HEAD[3])} ${hex(HEAD[4])} = ${n}: one cell per row. The grey bytes are not needed to read the rows; Lesson 3 uses them.`;
    else if (cellAt < n) {
      const off = POINTERS[cellAt];
      text = `Cell pointer ${cellAt}, bytes ${8 + 2 * cellAt}–${9 + 2 * cellAt}: ${hex(HEAD[8 + 2 * cellAt])} ${hex(HEAD[9 + 2 * cellAt])} = ${num(off)}, where the cell of rowid ${ROWIDS[cellAt]} starts, ${SIZES[cellAt]} bytes long. It becomes the line ${LINES[cellAt]}.`;
      if (cellAt === 0) text += ' The cells were written from the end of the page backwards.';
    } else text = `${n} cells, ${n} lines, and the file was read twice: 100 bytes, then one page. The free space in the middle was never looked at.`;
    if (say.textContent !== text) say.textContent = text;
  }
  stepper({ count, render, dur: (at) => (at >= 4 && at < 4 + n ? 700 : at === 1 ? 500 : 0), gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="page"]')) mount(img);
