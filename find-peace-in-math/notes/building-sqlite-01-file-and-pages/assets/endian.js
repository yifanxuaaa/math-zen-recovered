// The movable version of endian.svg: big-endian, byte by byte.
// Three views on real bytes. The software version at offsets 96-99 of test.db (00 2e 8d f8): each
// Step shifts one byte into its place in a 32-bit number, as get4 does, and the order switch reads
// the same bytes little-endian, which is what memcpy into a uint32_t gives on a little-endian Mac.
// The page size 4,096 (10 00, two bytes). And 65,536, which needs a third byte and is stored as
// 00 01 (bytes 16-17 of a database made with page_size 65536), decoded by minisql's special case
// and by SQLite's own (page1[16]<<8) | (page1[17]<<16). Nothing moves until Play or Step;
// without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-01-file-and-pages.py; do not edit by hand.
const VERSION_BYTES = [0, 46, 141, 248];
const SIZE_BYTES = [16, 0];
const BIG_BYTES = [0, 1];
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

addStyle('endian-style', `
.endian-live .live-options { justify-content: space-between; }
`);
const hex2 = (b) => b.toString(16).padStart(2, '0');
const hexN = (v, digits) => `0x${v.toString(16).padStart(digits, '0')}`;

// A view is a title, the bytes in file order, the slots of the number (high first) and steps.
// Each step places one byte: [byte index, slot index, the C term that does it].
function views(order) {
  const le = order === 'little';
  const four = {
    title: 'Bytes 96–99 of test.db: the software version',
    offsets: [96, 97, 98, 99], bytes: VERSION_BYTES, slots: ['bits 31–24', '23–16', '15–8', '7–0'], type: 'uint32_t',
    expr: le ? ['p[0]', 'p[1] << 8', 'p[2] << 16', 'p[3] << 24'] : ['(uint32_t)p[0] << 24', '(uint32_t)p[1] << 16', '(uint32_t)p[2] << 8', 'p[3]'],
    place: le ? [[0, 3], [1, 2], [2, 1], [3, 0]] : [[0, 0], [1, 1], [2, 2], [3, 3]],
  };
  const two = {
    title: 'Bytes 16–17 of test.db: the page size',
    offsets: [16, 17], bytes: SIZE_BYTES, slots: ['bits 15–8', '7–0'], type: 'uint16_t',
    expr: le ? ['p[0]', 'p[1] << 8'] : ['p[0] << 8', 'p[1]'],
    place: le ? [[0, 1], [1, 0]] : [[0, 0], [1, 1]],
  };
  return { version: four, size: two };
}

function value(view, placed) {
  let v = 0;
  const n = view.slots.length;
  for (const [b, slot] of placed) v += view.bytes[b] * 256 ** (n - 1 - slot);
  return v;
}

function mount(img) {
  const figure = html('figure', 'live endian-live');
  const view = svgEl('svg', { viewBox: '0 0 400 262', role: 'img', 'aria-label': 'Bytes from the file shifted one at a time into a number.' });
  const T = (attrs, text) => view.appendChild(svgEl('text', attrs, text));
  const title = T({ x: 20, y: 18, style: 'fill: var(--color-ink); font-size: 13px; font-weight: 600' });
  const mono = 'font-family: var(--font-mono)';
  const fileG = view.appendChild(svgEl('g'));
  const regG = view.appendChild(svgEl('g'));
  const flyG = view.appendChild(svgEl('g'));
  const exprT = T({ x: 200, y: 202, 'text-anchor': 'middle', style: `${mono}; font-size: 11px; fill: var(--color-ink)` });
  const exprT2 = T({ x: 200, y: 218, 'text-anchor': 'middle', style: `${mono}; font-size: 11px; fill: var(--color-ink)` });
  const resultT = T({ x: 200, y: 248, 'text-anchor': 'middle', style: 'font-size: 16px; font-weight: 600; fill: var(--color-ink)' });

  const order = html('div', 'live-choice');
  order.append(html('span', null, 'Read as'));
  const orderButtons = ['big', 'little'].map((o) => {
    const b = html('button', null, `${o}-endian`);
    b.type = 'button';
    order.append(b);
    return [o, b];
  });
  const which = html('div', 'live-choice');
  which.append(html('span', null, 'Bytes'));
  const whichButtons = [['version', '00 2e 8d f8'], ['size', '10 00'], ['big', '65,536']].map(([k, label]) => {
    const b = html('button', null, label);
    b.type = 'button';
    which.append(b);
    return [k, b];
  });
  const options = html('div', 'live-options');
  options.append(which, order);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);

  let kind = 'version';
  let endian = 'big';

  // Geometry of the current view.
  const fileX = (n, i) => 200 - (n * 46 - 6) / 2 + i * 46;
  const slotW = (n) => (n === 4 ? 70 : 84);
  const slotX = (n, i) => 200 - (n * (slotW(n) + 6) - 6) / 2 + i * (slotW(n) + 6);
  const FILE_Y = 46;
  const REG_Y = 140;

  function drawFile(offsets, bytes, hot) {
    fileG.replaceChildren();
    bytes.forEach((b, i) => {
      const x = fileX(bytes.length, i);
      fileG.append(svgEl('text', { x: x + 20, y: FILE_Y - 6, 'text-anchor': 'middle', style: 'font-size: 10px' }, String(offsets[i])));
      fileG.append(svgEl('rect', { x, y: FILE_Y, width: 40, height: 30, rx: 3, style: `fill: ${hot === i ? 'color-mix(in oklab, var(--color-plot-goal) 22%, var(--color-figure))' : '#e5efe6'}; stroke: var(--color-${hot === i ? 'plot-goal' : 'muted'}); stroke-width: ${hot === i ? 2 : 1}` }));
      fileG.append(svgEl('text', { x: x + 20, y: FILE_Y + 20, 'text-anchor': 'middle', style: `${mono}; font-size: 14px; fill: var(--color-ink)` }, hex2(b)));
      fileG.append(svgEl('text', { x: x + 20, y: FILE_Y + 44, 'text-anchor': 'middle', style: `${mono}; font-size: 10px` }, `p[${i}]`));
    });
  }

  function drawRegister(type, slots, filled, warn) {
    regG.replaceChildren();
    const n = slots.length;
    regG.append(svgEl('text', { x: slotX(n, 0) - 6, y: REG_Y + 22, 'text-anchor': 'end', style: `${mono}; font-size: 10.5px; fill: var(--color-ink)` }, type));
    slots.forEach((label, i) => {
      const x = slotX(n, i);
      regG.append(svgEl('text', { x: x + slotW(n) / 2, y: REG_Y - 6, 'text-anchor': 'middle', style: 'font-size: 9.5px' }, label));
      const has = filled[i];
      const bad = warn && warn.includes(i);
      regG.append(svgEl('rect', { x, y: REG_Y, width: slotW(n), height: 34, rx: 3, style: `fill: ${has != null ? '#f1edd2' : 'var(--color-figure)'}; stroke: var(--color-${bad ? 'plot-rule' : 'muted'}); stroke-width: ${bad ? 2 : 1}; ${bad ? 'stroke-dasharray: 4 3' : ''}` }));
      if (has != null) regG.append(svgEl('text', { x: x + slotW(n) / 2, y: REG_Y + 22, 'text-anchor': 'middle', style: `${mono}; font-size: 14px; fill: var(--color-ink)` }, has));
    });
  }

  function fly(fromI, nFile, toI, nSlots, text, t, label) {
    flyG.replaceChildren();
    if (t >= 1) return;
    const k = ease(t);
    const x = fileX(nFile, fromI) + 20 + (slotX(nSlots, toI) + slotW(nSlots) / 2 - fileX(nFile, fromI) - 20) * k;
    const y = FILE_Y + 15 + (REG_Y + 17 - FILE_Y - 15) * k;
    flyG.append(svgEl('rect', { x: x - 20, y: y - 15, width: 40, height: 30, rx: 3, style: 'fill: color-mix(in oklab, var(--color-plot-goal) 22%, var(--color-figure)); stroke: var(--color-plot-goal); stroke-width: 1.6' }));
    flyG.append(svgEl('text', { x, y: y + 5, 'text-anchor': 'middle', style: `${mono}; font-size: 14px; font-weight: 700; fill: var(--color-ink)` }, text));
    if (label) flyG.append(svgEl('text', { x: x + 26, y: y + 4, style: `${mono}; font-size: 11px; fill: var(--color-plot-goal); font-weight: 600` }, label));
  }

  // The C expression, on two lines when it has four terms.
  function expr(parts, current, done) {
    exprT.replaceChildren();
    exprT2.replaceChildren();
    const half = parts.length > 2 ? parts.length / 2 : parts.length;
    parts.forEach((p, i) => {
      const line = i < half ? exprT : exprT2;
      if (i) line.append(svgEl('tspan', { style: 'fill: var(--color-muted)' }, i === half ? '| ' : ' | '));
      const on = i === current;
      line.append(svgEl('tspan', { style: `fill: var(--color-${on ? 'plot-goal' : i < done ? 'ink' : 'muted'}); font-weight: ${on ? 700 : 400}` }, p));
    });
  }

  // The steps of the 65,536 view.
  const bigSteps = [
    { text: '65,536 is 0x10000: a 1 followed by sixteen zero bits. That takes three bytes, 01 00 00, and the field at offsets 16–17 has two.', file: null },
    { text: 'So 65,536 is stored as 00 01: these are bytes 16–17 of a database made with PRAGMA page_size = 65536. minisql reads them with get2, gets 1, and line 20 of file.c turns 1 into 65,536.', file: true },
    { text: 'SQLite does it without a special case: (page1[16] << 8) | (page1[17] << 16). The byte at 16 goes up 8 bits, as usual…', file: true, place: [0, 1, 'page1[16] << 8'] },
    { text: '…and the byte at 17 goes up 16 bits, not 0. For a stored 00 01 that is 1 << 16.', file: true, place: [1, 0, 'page1[17] << 16'] },
    { text: 'OR them: 0x010000 = 65,536. For a stored 10 00 the same expression gives 0x10 << 8 = 4,096, because the byte at 17 is then 0.', file: true, result: true },
  ];

  function render(at, t) {
    for (const [k, b] of whichButtons) b.setAttribute('aria-pressed', String(k === kind));
    for (const [o, b] of orderButtons) {
      b.setAttribute('aria-pressed', String(o === (kind === 'big' ? 'big' : endian)));
      b.disabled = kind === 'big';
    }
    if (kind === 'big') return renderBig(at, t);
    const v = views(endian)[kind];
    const n = v.bytes.length;
    title.textContent = v.title;
    const steps = v.place.length;
    const placed = v.place.slice(0, Math.min(at, steps));
    const moving = at >= 1 && at <= steps && t < 1 ? v.place[at - 1] : null;
    const filled = [];
    for (const [b, slot] of placed) if (!moving || moving[0] !== b) filled[slot] = hex2(v.bytes[b]);
    drawFile(v.offsets, v.bytes, at >= 1 && at <= steps ? v.place[at - 1][0] : null);
    const highSlot = v.place.find(([, slot]) => slot === 0)[0];
    const warn = endian === 'little' && kind === 'version' && at >= 1 && at <= steps && v.place[at - 1][1] === 0 && v.bytes[highSlot] >= 0x80 ? [0] : null;
    drawRegister(v.type, v.slots, filled, warn);
    if (moving) fly(moving[0], n, moving[1], n, hex2(v.bytes[moving[0]]), t, v.expr[at - 1].replace('(uint32_t)', ''));
    else flyG.replaceChildren();
    expr(v.expr, at >= 1 && at <= steps ? at - 1 : -1, Math.min(at, steps));
    const total = value(v, placed);
    resultT.textContent = at === 0 ? '= ?' : `= ${hexN(total, n * 2)} = ${num(total)}`;
    resultT.style.fill = endian === 'little' && at > steps ? 'var(--color-plot-rule)' : at > steps ? 'var(--color-plot-goal)' : 'var(--color-ink)';
    let text;
    if (at === 0) text = endian === 'big'
      ? `Big-endian: the first byte in the file is the most significant. Step moves each byte into its place in a ${v.type}.`
      : `Little-endian reads the same bytes the other way round: the first byte is the least significant. This Mac stores its own numbers that way, so memcpy of these ${n} bytes into a ${v.type} gives this reading.`;
    else if (at <= steps) {
      const [b, slot] = v.place[at - 1];
      const shift = 8 * (n - 1 - slot);
      text = `p[${b}] = 0x${hex2(v.bytes[b])} goes to bits ${shift + 7}–${shift}${shift ? `: shifted left by ${shift}` : ', no shift'}.`;
      if (warn) text += ` This byte is ${hex2(v.bytes[b])}, at least 0x80. In C, p[${b}] is promoted to int before the shift, and ${hex2(v.bytes[b])} << 24 does not fit in an int: undefined behaviour. That is why get4 writes (uint32_t)p[0] << 24.`;
      else if (kind === 'version' && endian === 'big' && b === 0) text += ' get4 casts it to uint32_t first; the little-endian reading shows why.';
    } else if (kind === 'version') text = endian === 'big'
      ? `OR the four pieces: 0x002e8df8 = 3,051,000, the version 3.51.0 that .dbinfo prints. get4 in bytes.h is exactly this expression.`
      : `0xf88d2e00 = 4,170,001,920: the wrong number, and what memcpy into a uint32_t gives on this Mac. Reading bytes one at a time with shifts gives the right answer on any machine.`;
    else text = endian === 'big' ? '0x1000 = 4,096. get2 is p[0] << 8 | p[1].' : 'Read little-endian, 10 00 would be 0x0010 = 16: not a valid page size.';
    if (say.textContent !== text) say.textContent = text;
  }

  function renderBig(at, t) {
    title.textContent = 'Page size 65,536: three bytes’ worth in two';
    const s = bigSteps[at];
    drawFile([16, 17], s.file ? BIG_BYTES : [0x01, 0x00].slice(0, 0), at >= 2 && at <= 3 ? at - 2 : null);
    if (!s.file) {
      fileG.append(svgEl('text', { x: 200, y: FILE_Y + 20, 'text-anchor': 'middle', style: 'font-size: 12px' }, 'bytes 16–17: two bytes'));
    }
    const filled = [];
    if (at === 0) { filled[0] = '01'; filled[1] = '00'; filled[2] = '00'; }
    if (at >= 2) { filled[1] = hex2(BIG_BYTES[0]); filled[2] = '00'; }
    if (at >= 3) filled[0] = hex2(BIG_BYTES[1]);
    if (at === 2 && t < 1) filled[1] = undefined;
    if (at === 3 && t < 1) filled[0] = undefined;
    drawRegister('int', ['bits 23–16', '15–8', '7–0'], filled, at === 0 ? [0] : null);
    if (at >= 2 && at <= 3 && t < 1) fly(s.place[0], 2, s.place[1], 3, hex2(BIG_BYTES[s.place[0]]), t, at === 2 ? '<< 8' : '<< 16');
    else flyG.replaceChildren();
    if (at === 1) {
      exprT.replaceChildren(svgEl('tspan', { style: 'fill: var(--color-ink)' }, 'get2(h + 16) → 0x0001 = 1'));
      exprT2.replaceChildren(svgEl('tspan', { style: 'fill: var(--color-ink)' }, 'size == 1 ? 65536 : size'));
    } else if (at >= 2) expr(['(page1[16] << 8)', '(page1[17] << 16)'], at === 2 ? 0 : at === 3 ? 1 : -1, at >= 4 ? 2 : at - 2);
    else { exprT.replaceChildren(); exprT2.replaceChildren(); }
    resultT.textContent = at === 0 ? '65,536 = 0x010000' : at === 1 ? '= 65,536' : at >= 4 ? '= 0x010000 = 65,536' : '= ?';
    resultT.style.fill = at >= 4 || at === 1 ? 'var(--color-plot-goal)' : 'var(--color-ink)';
    if (say.textContent !== s.text) say.textContent = s.text;
  }

  const count = () => (kind === 'big' ? bigSteps.length : views(endian)[kind].place.length + 2);
  const run = stepper({ count, render, dur: (at) => (at === 0 ? 0 : 650), gap: () => 1100, ui });
  // Another set of bytes or another order starts that view from its first step.
  for (const [k, b] of whichButtons) b.addEventListener('click', () => { kind = k; run.jump(0); });
  for (const [o, b] of orderButtons) b.addEventListener('click', () => { endian = o; run.jump(0); });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="endian"]')) mount(img);
