// The movable version of extend.svg, drawn by tools/figures/numbers-in-bytes.py.
//
// A 3-byte signed integer from a SQLite record, fe 79 60 (-100,000) or
// 01 86 a0 (100,000), is widened to 32 bits. Step 1 reads the three bytes
// into the low 24 bits, which leaves the top byte 00; step 2 looks at bit 23,
// the top bit of the three bytes; step 3 copies it into bits 24 to 31; step 4
// reads the result as an int32_t. Play runs the steps, Step runs one, Reset
// starts over. Nothing moves until a button is pressed; with reduced motion the
// copied bits appear at once.
const NS = 'http://www.w3.org/2000/svg';
const VALUES = {
  negative: { bytes: [0xfe, 0x79, 0x60], label: '−100,000' },
  positive: { bytes: [0x01, 0x86, 0xa0], label: '100,000' },
};
const W = 9;
const GAP_X = 6;
const X0 = 17;
const groupX = (g) => X0 + g * (8 * W + GAP_X);
const bitX = (i) => X0 + i * W + Math.floor(i / 8) * GAP_X; // i = 0 is bit 31
const ROW = 100;
const STEPS = 4;
const GAP = 1500;

const svg = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const hex = (b) => b.toString(16).padStart(2, '0');
const fmt = (n) => n.toLocaleString('en-US').replace('-', '−');

function addStyle() {
  if (document.getElementById('extend-style')) return;
  const style = document.createElement('style');
  style.id = 'extend-style';
  style.textContent = `
.live .extend-cell { fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 0.8; transition: fill 250ms; }
.live .extend-cell.is-one { fill: color-mix(in srgb, var(--color-plot-goal) 22%, var(--color-figure)); }
.live .extend-cell.is-empty { stroke-dasharray: 2 2; }
.live .extend-cell.is-sign { stroke: var(--color-plot-rule); stroke-width: 1.8; }
.live svg text.extend-bit { font-family: var(--font-mono); font-size: 9px; transition: opacity 250ms; }
.live svg text.extend-bit.is-one { fill: var(--color-ink); }
.live svg text.extend-bit.is-empty { opacity: 0; }
.live svg text.extend-hex { fill: var(--color-ink); font-family: var(--font-mono); font-size: 14px; }
.live svg text.extend-hex.is-new { fill: var(--color-plot-rule); font-weight: 600; }
.live .extend-record { fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 1; }
.live svg text.extend-small { font-size: 9px; }
.live svg text.extend-note { font-size: 10px; }
.live svg text.extend-copy { fill: var(--color-plot-rule); font-size: 10px; }
.live svg text.extend-result { fill: var(--color-ink); font-size: 15px; font-weight: 600; }
.live svg text.extend-eight { font-family: var(--font-mono); font-size: 11px; }
.live .extend-arrow { fill: none; stroke: var(--color-plot-rule); stroke-width: 1.4; transition: opacity 300ms; }
.live .extend-fade { transition: opacity 300ms; }
.live .extend-hidden { opacity: 0; }
.live .live-controls.extend-controls button:disabled { opacity: 0.45; cursor: default; }
.live .extend-stats dd { white-space: nowrap; }
@media (max-width: 520px) { .live .extend-stats dd { font-size: 0.875rem; } }
@media (prefers-reduced-motion: reduce) {
  .live .extend-cell, .live svg text.extend-bit, .live .extend-arrow, .live .extend-fade { transition: none; }
}`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 222', role: 'img', 'aria-label': 'Three bytes from a record at the top, and the 32 bits of an int32_t below, grouped in four bytes with each byte’s hexadecimal value above it. The steps fill the low 24 bits, mark bit 23, copy it into bits 24 to 31 and read the result.' });
  const defs = svg('defs');
  const marker = svg('marker', { id: 'extend-head', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  marker.append(svg('path', { d: 'M2 1L8 5L2 9', class: 'live-head live-rule' }));
  defs.append(marker);
  view.append(defs);
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  view.append(svg('text', { x: groupX(1), y: 36, class: 'extend-note' }, 'three bytes from a record'));
  const record = [1, 2, 3].map((g) => {
    view.append(svg('rect', { x: groupX(g) + 6, y: 42, width: 8 * W - 12, height: 24, rx: 3, class: 'extend-record' }));
    return view.appendChild(svg('text', { x: groupX(g) + 4 * W, y: 59, 'text-anchor': 'middle', class: 'extend-hex' }));
  });
  const heads = [0, 1, 2, 3].map((g) => view.appendChild(svg('text', { x: groupX(g) + 4 * W, y: 92, 'text-anchor': 'middle', class: 'extend-hex' })));
  const cells = [];
  for (let i = 0; i < 32; i += 1) {
    const rect = view.appendChild(svg('rect', { x: bitX(i), y: ROW, width: W, height: 20, rx: 1.5, class: 'extend-cell' }));
    const text = view.appendChild(svg('text', { x: bitX(i) + W / 2, y: ROW + 13.5, 'text-anchor': 'middle', class: 'extend-bit' }));
    cells.push({ rect, text });
  }
  for (const [i, label] of [[0, '31'], [7, '24'], [8, '23'], [31, '0']]) {
    view.append(svg('text', { x: bitX(i) + W / 2, y: 131, 'text-anchor': 'middle', class: 'extend-small' }, label));
  }
  const b23 = bitX(8) + W / 2;
  const target = groupX(0) + 4 * W;
  const arrow = view.appendChild(svg('path', { d: `M${b23} 136 C${b23} 158 ${target} 160 ${target} 138`, class: 'extend-arrow extend-hidden', 'marker-end': 'url(#extend-head)' }));
  const copyNote = view.appendChild(svg('text', { x: 12, y: 168, class: 'extend-copy extend-fade extend-hidden' }, 'copy bit 23 into bits 24–31'));
  const result = view.appendChild(svg('text', { x: 170, y: 192, 'text-anchor': 'middle', class: 'extend-result' }));
  const eight = view.appendChild(svg('text', { x: 170, y: 212, 'text-anchor': 'middle', class: 'extend-eight' }));
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Value'));
  const choices = {};
  for (const [name, label] of [['negative', '−100,000'], ['positive', '100,000']]) {
    const button = html('button', null, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'negative'));
    choice.append(button);
    choices[name] = button;
  }
  options.append(choice);

  const controls = html('div', 'live-controls extend-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);

  const stats = html('dl', 'live-stats extend-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueRaw = stat('unsigned');
  const valueSign = stat('bit 23');
  const valueInt = stat('as int32_t');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, stats, say);

  let which = 'negative';
  let done = 0;
  let timer = 0;
  let animate = false; // stagger the copied bits only when a step is taken, not on a redraw

  function draw() {
    const { bytes, label } = VALUES[which];
    const u = bytes[0] * 65536 + bytes[1] * 256 + bytes[2];
    const sign = bytes[0] >= 0x80 ? 1 : 0;
    const top = done >= 3 && sign ? 0xff : 0;
    const word = [top, ...bytes];
    const v = sign ? u - 16777216 : u;
    title.textContent = `Sign-extending ${bytes.map(hex).join(' ')} to 32 bits`;
    record.forEach((node, k) => { node.textContent = hex(bytes[k]); });
    heads.forEach((node, g) => {
      node.textContent = done >= 1 ? hex(word[g]) : '';
      node.classList.toggle('is-new', g === 0 && done >= 3);
    });
    for (let i = 0; i < 32; i += 1) {
      const g = Math.floor(i / 8);
      const bit = (word[g] >> (7 - (i % 8))) & 1;
      const empty = done === 0;
      const { rect, text } = cells[i];
      for (const node of [rect, text]) {
        node.classList.toggle('is-empty', empty);
        node.classList.toggle('is-one', !empty && bit === 1);
      }
      rect.classList.toggle('is-sign', i === 8 && done >= 2);
      text.textContent = empty ? '' : String(bit);
      // Bits 24 to 31 take the copy one after another, from bit 24 upwards.
      const delay = animate && done === 3 && g === 0 && !reduce ? `${(7 - i) * 70}ms` : '0ms';
      rect.style.transitionDelay = delay;
      text.style.transitionDelay = delay;
    }
    arrow.classList.toggle('extend-hidden', done < 3);
    copyNote.classList.toggle('extend-hidden', done < 3);
    copyNote.textContent = `copy bit 23 (${sign}) into bits 24–31`;
    result.textContent = done === 0 ? '' : done < 4 ? `read as it is: ${fmt(u)}` : `as int32_t: ${label}`;
    eight.textContent = done < 4 ? '' : `in 8 bytes: ${(sign ? 'ff ' : '00 ').repeat(5)}${bytes.map(hex).join(' ')}`;
    valueRaw.textContent = done >= 1 ? fmt(u) : '–';
    valueSign.textContent = done >= 2 ? String(sign) : '–';
    valueInt.textContent = done >= 4 ? label : '–';
    step.disabled = done === STEPS;
    figure.classList.toggle('is-best', done === STEPS);
    let text;
    if (done === 0) text = `A record stores ${label} in three bytes, ${bytes.map(hex).join(' ')}, because it fits in 3 bytes and not in 2. C has no 24-bit integer, so the bytes go into a 32-bit one.`;
    else if (done === 1) text = `The three bytes fill bits 23 to 0, and bits 31 to 24 stay 0. Read like this the word is ${fmt(u)}${sign ? `, not ${label}` : ''}.`;
    else if (done === 2) text = sign
      ? 'Bit 23, the top bit of the three bytes, is 1. In 3-byte two’s complement it weighs −2²³ = −8,388,608, but in the 32-bit word it would count +8,388,608.'
      : 'Bit 23, the top bit of the three bytes, is 0: the number is not negative.';
    else if (done === 3) text = sign
      ? 'Copy bit 23 into every bit above it. Now bit 31 weighs −2³¹ and bits 30 to 23 add back 2³¹ − 2²³: together −2²³, what bit 23 alone weighed in 3 bytes.'
      : 'Copy bit 23, a 0, into every bit above it. Nothing changes: a non-negative number is sign-extended with zeros.';
    else text = sign
      ? `ff fe 79 60 read as int32_t is ${label}. Extending further to 8 bytes adds more ff bytes and keeps the value.`
      : `00 01 86 a0 read as int32_t is ${label}, the same as the unsigned reading.`;
    if (say.textContent !== text) say.textContent = text;
    animate = false;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function advance() {
    if (done < STEPS) done += 1;
    animate = true;
    draw();
  }
  function tick() {
    if (!figure.isConnected) return stop();
    advance();
    if (done < STEPS) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === STEPS) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = STEPS;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, 350);
  });
  step.addEventListener('click', () => {
    stop();
    advance();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  for (const name of ['negative', 'positive']) {
    choices[name].addEventListener('click', () => {
      stop();
      which = name;
      done = 0;
      for (const other of ['negative', 'positive']) choices[other].setAttribute('aria-pressed', String(other === name));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="extend"]')) mount(img);
