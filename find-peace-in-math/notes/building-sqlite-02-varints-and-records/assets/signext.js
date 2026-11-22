// The movable version of signext.svg: sign extension.
// An integer of 1, 2, 3, 4 or 6 bytes is a two's-complement number of that width; to use it as
// a 64-bit int64_t, the bytes it does not have must be copies of its sign bit. get_int in
// record.c starts from all ones when the first byte's top bit is set (all zeros otherwise), then
// shifts each stored byte in from the right. The four integers are real values as stored in
// values.db and kinds.db. Nothing moves until Play or Step; without JavaScript the plain picture
// stays.
// Written by math-zen/tools/figures/building-sqlite-02-varints-and-records.py; do not edit by hand.
const SIGNED = [{"type": 3, "bytes": [255, 127, 255], "value": -32769, "where": "values.db, row 2, column a"}, {"type": 1, "bytes": [255], "value": -1, "where": "kinds.db, row 6"}, {"type": 3, "bytes": [127, 255, 255], "value": 8388607, "where": "kinds.db, row 14"}, {"type": 5, "bytes": [128, 0, 0, 0, 0, 0], "value": -140737488355328, "where": "kinds.db, row 23"}];
const SLOT = 42;
const GAP = 4;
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

const hex2 = (b) => b.toString(16).padStart(2, '0');
const fmt = (v) => (v < 0 ? '−' : '') + num(Math.abs(v));

function mount(img) {
  const figure = html('figure', 'live signext-live');
  const view = svgEl('svg', { viewBox: '0 0 400 226', role: 'img', 'aria-label': 'Stored bytes shifted into a 64-bit integer that starts as all ones or all zeros.' });
  const mono = 'font-family: var(--font-mono)';
  const T = (attrs, text) => view.appendChild(svgEl('text', attrs, text));
  const title = T({ x: 20, y: 18, style: 'font-size: 13px; font-weight: 600; fill: var(--color-ink)' });
  T({ x: 20, y: 40, style: 'font-size: 10px' }, 'in the file, most significant byte first');
  T({ x: 20, y: 98, style: 'font-size: 10px' }, 'int64_t: 8 bytes');
  const fileG = view.appendChild(svgEl('g'));
  const regG = view.appendChild(svgEl('g'));
  const xT = T({ x: 200, y: 160, 'text-anchor': 'middle', style: `${mono}; font-size: 12px; fill: var(--color-ink)` });
  const vT = T({ x: 200, y: 188, 'text-anchor': 'middle', style: 'font-size: 16px; font-weight: 600; fill: var(--color-plot-goal)' });
  const wrongT = T({ x: 200, y: 212, 'text-anchor': 'middle', style: 'font-size: 10.5px; fill: var(--color-plot-rule)' });

  const pick = html('div', 'live-choice');
  pick.append(html('span', null, 'Value'));
  const buttons = SIGNED.map((s) => {
    const b = html('button', null, fmt(s.value));
    b.type = 'button';
    pick.append(b);
    return b;
  });
  const options = html('div', 'live-options');
  options.append(pick);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);
  let which = 0;

  const fileX = (n, i) => 200 - (n * 46 - 6) / 2 + i * 46;
  const slotX = (i) => 200 - (8 * (SLOT + GAP) - GAP) / 2 + i * (SLOT + GAP);
  const box = (g, x, y, w, text, fill, stroke = 'var(--color-muted)', opacity = 1) => {
    g.append(svgEl('rect', { x, y, width: w, height: y > 90 ? 30 : 28, rx: 3, opacity, style: `fill: ${fill}; stroke: ${stroke}` }));
    g.append(svgEl('text', { x: x + w / 2, y: y + (y > 90 ? 20 : 19), 'text-anchor': 'middle', opacity, style: `${mono}; font-size: 13px; fill: var(--color-ink)` }, text));
  };

  function render(at, t) {
    const s = SIGNED[which];
    const n = s.bytes.length;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === which)));
    title.textContent = `${s.where}: serial type ${s.type}, ${n} byte${n > 1 ? 's' : ''}`;
    const negative = s.bytes[0] >= 0x80;
    const fillByte = negative ? 0xff : 0x00;
    // The register after `at` steps: step 1 fills it, step 1 + i shifts byte i in.
    const regAfter = (k) => {
      if (k < 1) return null;
      const r = new Array(8).fill(fillByte);
      const placed = Math.min(n, k - 1);
      return [...r.slice(placed), ...s.bytes.slice(0, placed)];
    };
    const k = Math.min(at, n + 1);
    const moving = at >= 2 && at <= n + 1 && t < 1;
    fileG.replaceChildren();
    s.bytes.forEach((b, i) => {
      const hot = at >= 2 && at - 2 === i;
      box(fileG, fileX(n, i), 46, 40, hex2(b), hot ? '#f1edd2' : '#e5efe6', hot ? 'var(--color-plot-goal)' : 'var(--color-muted)');
    });
    regG.replaceChildren();
    const reg = regAfter(k);
    const before = regAfter(k - 1);
    if (!reg) {
      for (let i = 0; i < 8; i += 1) box(regG, slotX(i), 104, SLOT, '', 'var(--color-figure)');
    } else if (moving && before) {
      const e = ease(t);
      for (let i = 0; i < 8; i += 1) box(regG, slotX(i), 104, SLOT, '', 'var(--color-figure)', 'var(--color-rule)');
      before.forEach((b, i) => {
        const x = slotX(i) - (SLOT + GAP) * e;
        box(regG, x, 104, SLOT, hex2(b), i < 8 - Math.min(n, k - 2) ? '#f1edd2' : '#e5efe6', 'var(--color-muted)', i === 0 ? 1 - e : 1);
      });
      const i = at - 2;
      const fx = fileX(n, i) + (slotX(7) - fileX(n, i)) * e;
      const fy = 46 + (104 - 46) * e;
      box(regG, fx, fy, 40, hex2(s.bytes[i]), '#e5efe6', 'var(--color-plot-goal)');
    } else {
      const placed = Math.min(n, k - 1);
      reg.forEach((b, i) => {
        const fresh = at === 1 && t < 1 ? ease(t) : 1;
        const isFill = i < 8 - placed;
        box(regG, slotX(i), 104, SLOT, hex2(b), isFill ? '#f1edd2' : '#e5efe6', isFill && at === 1 ? 'var(--color-plot-goal)' : 'var(--color-muted)', isFill ? fresh : 1);
      });
    }
    xT.textContent = reg ? `x = 0x${reg.map(hex2).join('')}` : 'x = ?';
    const done = at >= n + 2;
    vT.textContent = done ? `= ${fmt(s.value)}` : '';
    const unsigned = s.bytes.reduce((a, b) => a * 256 + b, 0);
    wrongT.textContent = done && negative ? `read without sign extension: ${num(unsigned)}` : '';
    let text;
    if (at === 0) text = `${n} byte${n > 1 ? 's' : ''} in the file, ${s.bytes.map(hex2).join(' ')}: a ${8 * n}-bit two’s-complement integer. minisql keeps every integer in an int64_t, 8 bytes, so ${8 - n} byte${8 - n > 1 ? 's are' : ' is'} missing. Press Play or Step.`;
    else if (at === 1) text = negative
      ? `The first byte, ${hex2(s.bytes[0])}, has its top bit set: the number is negative. In two’s complement a negative number extended to more bits gets ones in front, so x starts as all ones: x = UINT64_MAX.`
      : `The first byte, ${hex2(s.bytes[0])}, has its top bit clear: the number is positive or zero, and the missing bytes are zeros. x starts at 0.`;
    else if (!done) text = `x = x << 8 | p[${at - 2}]: the bytes in x move one place left, the one on the far left falls off, and ${hex2(s.bytes[at - 2])} comes in on the right.`;
    else text = negative
      ? `Read as an int64_t, 0x${reg.map(hex2).join('')} is ${fmt(s.value)}, the value sqlite3 prints. Without the ones in front the same bytes would be ${num(unsigned)}: a large positive number, and wrong.`
      : `0x${reg.map(hex2).join('')} = ${fmt(s.value)}. Zeros in front change nothing, so a positive number needs no special care.`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => SIGNED[which].bytes.length + 3, render, dur: (at) => (at === 0 ? 0 : 550), gap: () => 1200, ui });
  buttons.forEach((b, i) => b.addEventListener('click', () => { which = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="signext"]')) mount(img);
