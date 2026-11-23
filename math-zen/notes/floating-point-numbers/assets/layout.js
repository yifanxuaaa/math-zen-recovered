// The movable version of layout.svg, drawn by tools/figures/floating-point-numbers.py.
//
// One double, chosen from the presets, taken apart: step 1 writes its 8 bytes
// out as 64 bits coloured by part, step 2 reads the sign, step 3 the exponent,
// step 4 the fraction, and step 5 puts the value back together. Every number
// is computed here from the bytes, exactly, with BigInt. Play runs the steps,
// Step runs one, Reset starts over. Nothing moves until a button is pressed;
// with reduced motion Play shows the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const PRESETS = [
  ['0.1', 0.1],
  ['1.0', 1.0],
  ['100.0', 100.0],
  ['−2.5', -2.5],
  ['2^53', 2 ** 53],
  ['smallest normal', 2 ** -1022],
  ['1e100', 1e100],
];
const STEPS = 5;
const GAP = 1400;
const sup = (n) => `^${String(n).replace('-', '−')}`; // 2^52: superscript glyphs draw too small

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

// The parts of a double: sign, exponent field, fraction field, and its bytes.
function parts(x) {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x); // big-endian, as SQLite stores it
  const bytes = [...new Uint8Array(view.buffer)];
  const u = view.getBigUint64(0);
  return { bytes, u, s: Number(u >> 63n), e: Number((u >> 52n) & 0x7ffn), f: u & ((1n << 52n) - 1n) };
}

// sig × 2^E as exact decimal digits and the power of ten of the first digit.
function digitsOf(sig, E) {
  let n;
  let e10;
  if (E >= 0) {
    n = (sig << BigInt(E)).toString();
    e10 = n.length - 1;
  } else {
    n = (sig * 5n ** BigInt(-E)).toString();
    e10 = n.length - 1 + E;
  }
  return { digits: n.replace(/0+$/, '') || '0', e10 };
}

// The same rule as exact_text in the figure script: the exact value, cut after
// maxsig significant digits, with an ellipsis when digits were cut.
function exactText(sig, E, negative, maxsig = 26) {
  if (sig === 0n) return '0';
  const { digits, e10 } = digitsOf(sig, E);
  const cut = digits.length > maxsig;
  const ds = digits.slice(0, maxsig);
  const dots = cut ? '…' : '';
  const sign = negative ? '-' : '';
  if (e10 >= -5 && e10 < 21) {
    if (e10 >= 0) {
      const ip = ds.slice(0, e10 + 1).padEnd(e10 + 1, '0');
      const fp = ds.slice(e10 + 1);
      return sign + ip + (fp ? `.${fp}` : '') + dots;
    }
    return `${sign}0.${'0'.repeat(-e10 - 1)}${ds}${dots}`;
  }
  return `${sign}${ds[0]}${ds.length > 1 ? `.${ds.slice(1)}` : ''}${dots}e${e10 >= 0 ? '+' : '-'}${Math.abs(e10)}`;
}
function significandText(f, maxsig = 26) { // 1 + f/2^52, between 1 and 2
  const { digits } = digitsOf((1n << 52n) + f, -52);
  const ds = digits.slice(0, maxsig);
  return ds[0] + (ds.length > 1 ? `.${ds.slice(1)}` : '') + (digits.length > maxsig ? '…' : '');
}

function addStyle() {
  if (document.getElementById('layout-style')) return;
  const style = document.createElement('style');
  style.id = 'layout-style';
  style.textContent = `
.live .layout-byte { fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 1; }
.live svg text.layout-hex { fill: var(--color-ink); font-family: var(--font-mono); font-size: 14px; }
.live .layout-cell { stroke-width: 0.8; transition: fill 250ms, stroke 250ms; }
.live .layout-cell.is-empty { fill: var(--color-figure); stroke: var(--color-rule); stroke-dasharray: 2 2; }
.live .layout-cell.is-sign { fill: color-mix(in srgb, var(--color-plot-rule) 16%, var(--color-figure)); stroke: var(--color-plot-rule); }
.live .layout-cell.is-exp { fill: color-mix(in srgb, var(--color-plot-blue) 16%, var(--color-figure)); stroke: var(--color-plot-blue); }
.live .layout-cell.is-frac { fill: color-mix(in srgb, var(--color-plot-goal) 16%, var(--color-figure)); stroke: var(--color-plot-goal); }
.live .layout-cell.is-on { stroke-width: 2; }
.live svg text.layout-bit { font-family: var(--font-mono); font-size: 12px; }
.live svg text.layout-bit.is-one { fill: var(--color-ink); }
.live svg text.layout-sign { fill: var(--color-plot-rule); }
.live svg text.layout-exp { fill: var(--color-plot-blue); }
.live svg text.layout-frac { fill: var(--color-plot-goal); }
.live svg text.layout-value { fill: var(--color-ink); font-size: 13px; font-weight: 600; }
.live svg text.layout-exact { fill: var(--color-ink); font-family: var(--font-mono); font-size: 12px; }
.live .layout-swatch.is-sign { fill: color-mix(in srgb, var(--color-plot-rule) 16%, var(--color-figure)); stroke: var(--color-plot-rule); }
.live .layout-swatch.is-exp { fill: color-mix(in srgb, var(--color-plot-blue) 16%, var(--color-figure)); stroke: var(--color-plot-blue); }
.live .layout-swatch.is-frac { fill: color-mix(in srgb, var(--color-plot-goal) 16%, var(--color-figure)); stroke: var(--color-plot-goal); }
.live .layout-fade { transition: opacity 300ms; }
.live .layout-hidden { opacity: 0; }
.live .live-controls.layout-controls button:disabled { opacity: 0.45; cursor: default; }
.live .layout-stats dd { white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  .live .layout-cell, .live .layout-fade { transition: none; }
}`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 360 318', role: 'img', 'aria-label': 'The 8 bytes of a double at the top, its 64 bits below in four rows of 16, coloured by sign, exponent and fraction, and under them the value rebuilt from the three parts.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  view.append(svg('text', { x: 16, y: 40 }, 'as SQLite stores them, most significant first'));
  const hexes = [];
  for (let i = 0; i < 8; i += 1) {
    view.append(svg('rect', { x: 16 + i * 42, y: 47, width: 36, height: 26, rx: 3, class: 'layout-byte' }));
    hexes.push(view.appendChild(svg('text', { x: 34 + i * 42, y: 65, 'text-anchor': 'middle', class: 'layout-hex' })));
  }
  let lx = 16;
  for (const [cls, name, w] of [['sign', 'sign', 34], ['exp', 'exponent', 64], ['frac', 'fraction', 60]]) {
    view.append(svg('rect', { x: lx, y: 88, width: 11, height: 11, rx: 2, class: `layout-swatch is-${cls}` }));
    view.append(svg('text', { x: lx + 16, y: 98, class: `layout-${cls}` }, name));
    lx += 16 + w;
  }
  const cells = [];
  for (let i = 0; i < 64; i += 1) {
    const row = Math.floor(i / 16);
    const c = i % 16;
    const x = 24 + c * 19 + (c >= 8 ? 8 : 0);
    const y = 108 + row * 26;
    const rect = view.appendChild(svg('rect', { x, y, width: 18, height: 21, rx: 1.5, class: 'layout-cell' }));
    const text = view.appendChild(svg('text', { x: x + 9, y: y + 15, 'text-anchor': 'middle', class: 'layout-bit' }));
    cells.push({ rect, text, part: i === 0 ? 'sign' : i < 12 ? 'exp' : 'frac' });
  }
  const lineSign = view.appendChild(svg('text', { x: 16, y: 228, class: 'layout-sign layout-fade' }));
  const lineExp = view.appendChild(svg('text', { x: 16, y: 247, class: 'layout-exp layout-fade' }));
  const lineFrac = view.appendChild(svg('text', { x: 16, y: 266, class: 'layout-frac layout-fade' }));
  const lineValue = view.appendChild(svg('text', { x: 16, y: 291, class: 'layout-value layout-fade' }));
  const lineExact = view.appendChild(svg('text', { x: 16, y: 310, class: 'layout-exact layout-fade' }));
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Value'));
  const buttons = PRESETS.map(([label], k) => {
    const button = html('button', null, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(k === 0));
    choice.append(button);
    return button;
  });
  options.append(choice);
  const controls = html('div', 'live-controls layout-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats layout-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statSign = stat('sign');
  const statExp = stat('exponent');
  const statPow = stat('power of 2');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, stats, say);

  let which = 0;
  let done = 0;
  let timer = 0;

  function draw() {
    const [label, x] = PRESETS[which];
    const { bytes, s, e, f } = parts(x);
    const bits = parts(x).u.toString(2).padStart(64, '0');
    const power = e - 1023;
    const hexText = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
    title.textContent = `The 8 bytes of ${label}`;
    hexes.forEach((node, i) => { node.textContent = hexText.split(' ')[i]; });
    cells.forEach(({ rect, text, part }, i) => {
      const empty = done < 1;
      rect.setAttribute('class', `layout-cell ${empty ? 'is-empty' : `is-${part}`}${(done === 2 && part === 'sign') || (done === 3 && part === 'exp') || (done === 4 && part === 'frac') ? ' is-on' : ''}`);
      text.textContent = empty ? '' : bits[i];
      text.classList.toggle('is-one', bits[i] === '1');
    });
    const sig = (1n << 52n) + f;
    lineSign.textContent = `sign ${s}: the number is ${s ? 'negative' : 'positive'}`;
    lineExp.textContent = `exponent ${e.toString(2).padStart(11, '0')} = ${e}; ${e} − 1023 = ${String(power).replace('-', '−')}`;
    lineFrac.textContent = `fraction: 1 + f / 2^52 = ${significandText(f)}`;
    lineValue.textContent = `value = ${s ? '−' : '+'} ${significandText(f, 20)} × 2${sup(power)}`;
    lineExact.textContent = `= ${exactText(sig, power - 52, s === 1)}`;
    lineSign.classList.toggle('layout-hidden', done < 2);
    lineExp.classList.toggle('layout-hidden', done < 3);
    lineFrac.classList.toggle('layout-hidden', done < 4);
    lineValue.classList.toggle('layout-hidden', done < 5);
    lineExact.classList.toggle('layout-hidden', done < 5);
    statSign.textContent = done >= 2 ? (s ? '−' : '+') : '–';
    statExp.textContent = done >= 3 ? String(e) : '–';
    statPow.textContent = done >= 3 ? `2${sup(power)}` : '–';
    step.disabled = done === STEPS;
    figure.classList.toggle('is-best', done === STEPS);
    let text;
    if (done === 0) text = `SQLite stores the double ${label} as these 8 bytes, ${hexText}, most significant first (serial type 7). Press Step to take them apart.`;
    else if (done === 1) text = 'The same 8 bytes as 64 bits, two bytes to a row: 1 sign bit, then 11 exponent bits, then 52 fraction bits.';
    else if (done === 2) text = `The first bit is the sign: ${s}, so the number is ${s ? 'negative' : 'positive'}.`;
    else if (done === 3) text = `The next 11 bits, read as an unsigned number, are ${e}. The exponent is stored with 1023 added, so the power of two is ${e} − 1023 = ${String(power).replace('-', '−')}.`;
    else if (done === 4) text = `The last 52 bits are the fraction f. A 1 is understood in front of them, so the significand is 1 + f / 2^52 = ${significandText(f)}${f === 0n ? ', exactly 1' : ''}.`;
    else text = `Put together: ${s ? 'minus' : 'plus'} ${significandText(f, 20)} times 2${sup(power)}. Its exact value, ${exactText(sig, power - 52, s === 1, 40)}, is what the 8 bytes hold.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (done < STEPS) done += 1;
    draw();
    if (done < STEPS) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === STEPS) done = 0;
    if (reduce) {
      done = STEPS;
      return draw();
    }
    draw();
    play.textContent = 'Pause';
    timer = setTimeout(tick, 350);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < STEPS) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  buttons.forEach((button, k) => {
    button.addEventListener('click', () => {
      stop();
      which = k;
      done = 0;
      buttons.forEach((other, j) => other.setAttribute('aria-pressed', String(j === k)));
      draw();
    });
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="layout"]')) mount(img);
