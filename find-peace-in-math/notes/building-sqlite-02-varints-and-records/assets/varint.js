// The movable version of varint.svg: a varint, built.
// Type a whole number, or pick one; Step cuts it into groups of 7 bits from the right and turns
// each group into a byte, the most significant group first. Every byte but the last has its top
// bit set: "another byte follows". A number of more than 56 bits takes 9 bytes, and the 9th byte
// carries 8 bits; a negative number is stored as its 64-bit two's complement, so it always takes
// 9. The encoder is SQLite's (sqlite3PutVarint); the presets 3 and 19 are bytes of pets.db, and
// 300 is a rowid as sqlite3 stores it. Nothing moves until Play or Step; without JavaScript the
// plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-02-varints-and-records.py; do not edit by hand.
const FOUND = {"3": {"bytes": [3], "where": "the rowid of Pip’s cell in pets.db"}, "19": {"bytes": [19], "where": "the serial type of 'Rex' in pets.db"}, "300": {"bytes": [130, 44], "where": "a rowid of 300 in a table made by sqlite3"}};
const GEOM = {"w": 70, "gap": 6, "top": 66, "row": 98};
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

addStyle('varint-style', `
.varint-live .varint-input { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2xs) var(--space-xs); }
.varint-live .varint-input input { width: 13em; max-width: 100%; min-height: 32px; padding: 0 var(--space-xs); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-sm); font: inherit; font-family: var(--font-mono); }
.varint-live .varint-input label { color: var(--color-muted); }
.varint-live .varint-input button { min-height: 32px; padding: 0 var(--space-sm); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-pill); background: var(--color-surface); color: var(--color-accent); font: inherit; font-weight: 500; cursor: pointer; }
`);
const B = (x) => BigInt(x);
const MIN = -(1n << 63n);
const MAX = (1n << 64n) - 1n;
const fmt = (v) => (v < 0n ? '−' : '') + (v < 0n ? -v : v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const hex2 = (b) => b.toString(16).padStart(2, '0');

// SQLite's encoding: [{ bits: 7 or 8, v: group, byte }], most significant first.
function encode(n) {
  const u = BigInt.asUintN(64, n);
  const out = [];
  if (u >= 1n << 56n) {
    for (let k = 7; k >= 0; k -= 1) { const g = Number((u >> BigInt(8 + 7 * k)) & 0x7fn); out.push({ bits: 7, v: g, byte: 0x80 | g }); }
    const last = Number(u & 0xffn);
    out.push({ bits: 8, v: last, byte: last });
    return { u, out };
  }
  let v = u;
  do { const g = Number(v & 0x7fn); out.unshift({ bits: 7, v: g, byte: g }); v >>= 7n; } while (v > 0n);
  for (let k = 0; k < out.length - 1; k += 1) out[k].byte |= 0x80;
  return { u, out };
}

function mount(img) {
  const figure = html('figure', 'live varint-live');
  const view = svgEl('svg', { viewBox: '0 0 400 290', role: 'img', 'aria-label': 'A number cut into 7-bit groups, each becoming one byte of its varint.' });
  const mono = 'font-family: var(--font-mono)';
  const T = (attrs, text) => view.appendChild(svgEl('text', attrs, text));
  const nT = T({ x: 20, y: 22, style: 'font-size: 16px; font-weight: 600; fill: var(--color-ink)' });
  const binT = T({ x: 20, y: 42, style: `${mono}; font-size: 10.5px; fill: var(--color-ink)` });
  const grid = view.appendChild(svgEl('g'));
  const outT = T({ x: 20, y: 270, style: 'font-size: 11px; fill: var(--color-ink)' });
  const keyT = T({ x: 20, y: 285, style: 'font-size: 9.5px; fill: var(--color-plot-goal)' }, 'green top bit: another byte follows');

  const form = html('form', 'varint-input');
  const label = html('label', null, 'Number');
  const input = html('input');
  input.type = 'text';
  input.inputMode = 'numeric';
  input.value = '300';
  input.id = `varint-n-${Math.random().toString(36).slice(2, 7)}`;
  label.htmlFor = input.id;
  const go = html('button', null, 'Encode');
  go.type = 'submit';
  form.append(label, input, go);
  const PRESETS = ['3', '19', '127', '128', '300'];
  const pick = choices('Try', PRESETS);
  pick.options.prepend(form);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);

  let n = 300n;
  let enc = encode(n);
  let error = '';

  function layout(count) {
    const spots = [];
    for (let k = 0; k < count; k += 1) {
      const row = Math.floor(k / 5);
      const col = k % 5;
      const inRow = Math.min(5, count - row * 5);
      const x0 = 200 - (inRow * (GEOM.w + GEOM.gap) - GEOM.gap) / 2;
      spots.push([x0 + col * (GEOM.w + GEOM.gap), GEOM.top + row * GEOM.row]);
    }
    return spots;
  }

  function render(at, t) {
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(!error && B(PRESETS[i]) === n)));
    grid.replaceChildren();
    if (error) {
      nT.textContent = 'Not a number minisql can store';
      binT.textContent = '';
      outT.textContent = '';
      if (say.textContent !== error) say.textContent = error;
      return;
    }
    const groups = enc.out;
    const g = groups.length;
    const nine = g === 9;
    const bitsOf = (v, w) => v.toString(2).padStart(w, '0');
    const width = enc.u === 0n ? 1 : enc.u.toString(2).length;
    nT.textContent = `n = ${fmt(n)}`;
    binT.textContent = n < 0n
      ? `negative: stored as its 64-bit two’s complement, 0x${enc.u.toString(16)}`
      : `in binary: ${enc.u.toString(2)} · ${width} bit${width > 1 ? 's' : ''} → ${g} byte${g > 1 ? 's' : ''}`;
    const spots = layout(g);
    groups.forEach((grp, k) => {
      const [x, y] = spots[k];
      const fresh = at === 1 && t < 1 ? ease(t) : 1;
      if (at >= 1) {
        grid.append(svgEl('rect', { x, y, width: GEOM.w, height: 18, rx: 3, opacity: fresh, style: `fill: ${k % 2 ? '#f3e6d4' : '#e5efe6'}` }));
        grid.append(svgEl('text', { x: x + GEOM.w / 2, y: y + 13, 'text-anchor': 'middle', opacity: fresh, style: `${mono}; font-size: ${grp.bits === 8 ? 10 : 10.5}px; fill: var(--color-ink)` }, bitsOf(grp.v, grp.bits)));
      }
      if (at < 2 + k) return;
      const k2 = at === 2 + k && t < 1 ? ease(t) : 1;
      grid.append(svgEl('text', { x: x + GEOM.w / 2, y: y + 30, 'text-anchor': 'middle', opacity: k2, style: 'font-size: 10px' }, '↓'));
      const more = grp.bits === 7 && (grp.byte & 0x80) !== 0;
      grid.append(svgEl('rect', { x, y: y + 36 - 8 * (1 - k2), width: GEOM.w, height: 26, rx: 3, opacity: k2, style: `fill: var(--color-figure); stroke: ${more ? '#2d6a4f' : '#5d6b60'}; stroke-width: ${at === 2 + k ? 2.2 : 1.4}` }));
      const text = svgEl('text', { x: x + GEOM.w / 2, y: y + 53 - 8 * (1 - k2), 'text-anchor': 'middle', opacity: k2, style: `${mono}; font-size: ${grp.bits === 8 ? 10 : 11}px; fill: var(--color-ink)` });
      if (grp.bits === 7) text.append(svgEl('tspan', { style: `fill: ${more ? '#2d6a4f' : '#5d6b60'}; font-weight: 700` }, more ? '1' : '0'));
      text.append(svgEl('tspan', {}, bitsOf(grp.v, grp.bits)));
      grid.append(text);
      grid.append(svgEl('text', { x: x + GEOM.w / 2, y: y + 76, 'text-anchor': 'middle', opacity: k2, style: `${mono}; font-size: 12px; font-weight: 600; fill: var(--color-ink)` }, hex2(grp.byte)));
    });
    const bytes = groups.map((x) => hex2(x.byte)).join(' ');
    const found = FOUND[n.toString()];
    outT.textContent = at >= g + 2 ? `stored: ${bytes} · ${g} byte${g > 1 ? 's' : ''}; an 8-byte integer would always take 8` : '';
    keyT.setAttribute('opacity', at >= 2 ? 1 : 0);
    let text;
    if (at === 0) text = n < 0n
      ? `${fmt(n)} is negative. A varint holds an unsigned 64-bit number, so a negative number is stored as its two’s complement: the top bit is 1, and the number is 64 bits long. Press Play or Step.`
      : `${fmt(n)} needs ${width} bit${width > 1 ? 's' : ''}. A fixed-size integer would spend 8 bytes on it whatever its size; a varint spends one byte per 7 bits. Press Play or Step.`;
    else if (at === 1) text = nine
      ? 'More than 56 bits: the last byte takes 8 bits, and the 56 bits above it become eight groups of 7. Nine bytes is the most a varint ever needs.'
      : `Cut the bits into groups of 7, from the right. The leftmost group is padded with zeros: ${g} group${g > 1 ? 's' : ''}, so ${g} byte${g > 1 ? 's' : ''}.`;
    else if (at < g + 2) {
      const k = at - 2;
      const grp = groups[k];
      if (grp.bits === 8) text = `The 9th byte holds all 8 bits, ${hex2(grp.byte)}. A reader that has seen eight bytes with the top bit set knows this one is the last, so it needs no flag.`;
      else if (grp.byte & 0x80) text = `Group ${k + 1}, ${bitsOf(grp.v, 7)}, with a 1 in front: “another byte follows”. Byte ${k + 1} is ${hex2(grp.byte)}.`;
      else text = `The last group gets a 0 in front: “this is the end”. Byte ${k + 1} is ${hex2(grp.byte)}.${g > 1 ? ' The groups go most significant first, so the bytes read in the same order as the number.' : ''}`;
    } else {
      const back = groups.reduce((acc, x) => (acc << BigInt(x.bits)) | BigInt(x.v), 0n);
      text = `${fmt(n)} is stored in ${g} byte${g > 1 ? 's' : ''}: ${bytes}. A reader takes 7 bits from each byte until one has its top bit clear${nine ? ', and all 8 bits of a 9th byte' : ''}, which gives ${fmt(BigInt.asIntN(64, back))} back.${found ? ` These are the bytes of ${found.where}.` : ''}`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  const count = () => (error ? 1 : enc.out.length + 3);
  const run = stepper({ count, render, dur: (at) => (at === 0 ? 0 : 450), gap: () => 1100, ui });
  function choose(text) {
    const clean = text.trim().replace(/[,_\s]/g, '').replace(/^[−–]/, '-');
    let v = null;
    if (/^-?\d+$/.test(clean)) v = BigInt(clean);
    else if (/^2\^\d+$/.test(clean)) v = 1n << BigInt(clean.slice(2));
    if (v === null || v < MIN || v > MAX) {
      error = 'Type a whole number from −9,223,372,036,854,775,808 to 18,446,744,073,709,551,615 (or 2^k): a varint holds 64 bits.';
    } else {
      error = '';
      n = v;
      enc = encode(n);
    }
    run.jump(0);
  }
  form.addEventListener('submit', (event) => { event.preventDefault(); choose(input.value); });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { input.value = PRESETS[i]; choose(PRESETS[i]); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="varint"]')) mount(img);
