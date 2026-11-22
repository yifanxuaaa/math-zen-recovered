// The movable version of growth.svg, drawn by tools/figures/big-o-and-cost.py.
//
// Four counts of steps, log n, n, n log n and n², against the input size n,
// both axes on a log scale. A cursor marks one n, from 10 to 10⁹; the readout
// gives each count and the time it takes at 1 ns a step, or at 86 µs a step,
// one random page read from an SSD (measured in the External-Memory Model
// note). Dashed lines show how many steps fit in 1 ms, 1 s, 1 day and 1 year.
// Play moves n up one power of ten at a time, Step one, Reset goes back to 10;
// the slider picks n. Nothing moves until a button is pressed; with reduced
// motion Play shows the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const X0 = 50;
const X1 = 300;
const Y0 = 52;
const Y1 = 236;
const XD = 9;
const YD = 18;
const FIRST = 1;
const LAST = 9;
const GAP = 1100;
const CURVES = [
  { name: 'log n', key: 'log₂ n', fn: (n) => Math.log2(n), cls: 'growth-log', label: [8, 0, -8, 'end'] },
  { name: 'n', key: 'n', fn: (n) => n, cls: 'growth-n', label: [8, 10, 18, 'start'] },
  { name: 'n log n', key: 'n log₂ n', fn: (n) => n * Math.log2(n), cls: 'growth-nlog', label: [8, 0, -10, 'end'] },
  { name: 'n²', key: 'n²', fn: (n) => n * n, cls: 'growth-sq', label: [6, -10, -8, 'end'] },
];
const TIMES = [['1 ms', 1e6], ['1 s', 1e9], ['1 day', 86400e9], ['1 year', 365.25 * 86400e9]];
const UNITS = { ns: { ns: 1, label: '1 ns a step' }, page: { ns: 86000, label: '86 µs a step' } };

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
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const power = (e) => (e === 0 ? '1' : e === 1 ? '10' : `10${String(e).split('').map((d) => SUP[d]).join('')}`);
const xOf = (n) => X0 + (Math.log10(n) / XD) * (X1 - X0);
const yOf = (v) => Y1 - (Math.log10(Math.max(v, 1)) / YD) * (Y1 - Y0);
const g3 = (v) => String(Number(v.toPrecision(3)));
// A time in nanoseconds in the unit that reads best (the figure script's duration()).
function duration(ns) {
  const s = ns / 1e9;
  if (ns < 1000) return `${g3(ns)} ns`;
  if (ns < 1e6) return `${g3(ns / 1e3)} µs`;
  if (ns < 1e9) return `${g3(ns / 1e6)} ms`;
  if (s < 120) return `${g3(s)} s`;
  if (s < 7200) return `${Math.round(s / 60)} min`;
  if (s < 2 * 86400) return `${Math.round(s / 3600)} hours`;
  if (s < 2 * 365.25 * 86400) return `${Math.round(s / 86400)} days`;
  const y = s / (365.25 * 86400);
  if (y < 1e6) return `${Math.round(y).toLocaleString('en-US')} years`;
  return `${g3(y / 1e6)} million years`;
}
// A count of steps: plain below 100,000, else a power of ten.
function count(v) {
  if (v < 1e5) return Number(v.toPrecision(v < 100 ? 2 : 3)).toLocaleString('en-US');
  const e = Math.floor(Math.log10(v));
  const m = v / 10 ** e;
  return `${m.toFixed(m >= 9.95 ? 0 : 1)} × ${power(e)}`;
}

function addStyle() {
  if (document.getElementById('growth-style')) return;
  const style = document.createElement('style');
  style.id = 'growth-style';
  style.textContent = `
.live .growth-grid { stroke: var(--color-rule); stroke-width: 0.6; }
.live .growth-axis { stroke: var(--color-muted); stroke-width: 1.2; }
.live .growth-time { stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 3 3; }
.live .growth-curve { fill: none; stroke-width: 2.2; stroke-linejoin: round; }
.live .growth-log { stroke: var(--color-ink); fill: var(--color-ink); }
.live .growth-n { stroke: var(--color-plot-goal); fill: var(--color-plot-goal); }
.live .growth-nlog { stroke: var(--color-plot-blue); fill: var(--color-plot-blue); }
.live .growth-sq { stroke: var(--color-plot-rule); fill: var(--color-plot-rule); }
.live svg text.growth-name { font-size: 12px; font-weight: 600; stroke: none; }
.live svg text.growth-name.growth-log { fill: var(--color-ink); }
.live svg text.growth-name.growth-n { fill: var(--color-plot-goal); }
.live svg text.growth-name.growth-nlog { fill: var(--color-plot-blue); }
.live svg text.growth-name.growth-sq { fill: var(--color-plot-rule); }
.live svg text.growth-tick { font-size: 12px; }
.live svg text.growth-at { fill: var(--color-ink); font-size: 12px; font-weight: 600; }
.live .growth-cursor { stroke: var(--color-ink); stroke-width: 1.2; }
.live .growth-dot { stroke: var(--color-figure); stroke-width: 1.2; }
.live .live-controls.growth-controls button:disabled { opacity: 0.45; cursor: default; }
.live .live-controls.growth-controls label { min-width: 7.5em; }
.live .growth-stats dd { font-size: 0.95rem; overflow-wrap: anywhere; }
.live .growth-stats dd small { display: block; color: var(--color-muted); font-family: var(--font-body); font-size: 0.8rem; }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 360 276', role: 'img', 'aria-label': 'Four counts of steps against n, both axes on log scales: log n, n, n log n and n². A vertical line marks the chosen n, with a dot on each curve. Dashed lines mark how many steps fit in 1 ms, 1 s, 1 day and 1 year at the chosen time per step.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'How the counts grow'));
  view.append(svg('text', { x: 12, y: 38, class: 'growth-tick' }, 'steps'));
  for (let d = 0; d <= YD; d += 3) {
    const y = yOf(10 ** d);
    view.append(svg('line', { x1: X0, y1: y, x2: X1, y2: y, class: 'growth-grid' }));
    if (d % 6 === 0) view.append(svg('text', { x: X0 - 6, y: y + 4, 'text-anchor': 'end', class: 'growth-tick' }, power(d)));
  }
  for (let d = 0; d <= XD; d += 3) {
    const x = xOf(10 ** d);
    view.append(svg('line', { x1: x, y1: Y1, x2: x, y2: Y1 + 4, class: 'growth-axis' }));
    view.append(svg('text', { x, y: Y1 + 18, 'text-anchor': 'middle', class: 'growth-tick' }, power(d)));
  }
  view.append(svg('text', { x: (X0 + X1) / 2, y: Y1 + 34, 'text-anchor': 'middle', class: 'growth-tick' }, 'n, the input size'));
  view.append(svg('line', { x1: X0, y1: Y1, x2: X1, y2: Y1, class: 'growth-axis' }));
  view.append(svg('line', { x1: X0, y1: Y0, x2: X0, y2: Y1, class: 'growth-axis' }));
  const times = TIMES.map(([name]) => ({
    line: view.appendChild(svg('line', { x1: X0, x2: X1 + 4, class: 'growth-time' })),
    text: view.appendChild(svg('text', { x: X1 + 7, class: 'growth-tick' }, name)),
  }));
  const grid = Array.from({ length: 20 * XD + 1 }, (_, i) => 10 ** (i / 20));
  for (const c of CURVES) {
    const d = `M${grid.map((m) => `${xOf(m).toFixed(1)} ${yOf(c.fn(m)).toFixed(1)}`).join('L')}`;
    view.append(svg('path', { d, class: `growth-curve ${c.cls}`, style: 'fill: none' }));
    const [le, dx, dy, anchor] = c.label;
    const m = 10 ** le;
    view.append(svg('text', { x: xOf(m) + dx, y: yOf(c.fn(m)) + dy, 'text-anchor': anchor, class: `growth-name ${c.cls}` }, c.name));
  }
  const cursor = view.appendChild(svg('line', { y1: Y0 - 4, y2: Y1, class: 'growth-cursor' }));
  const at = view.appendChild(svg('text', { y: Y0 - 8, 'text-anchor': 'middle', class: 'growth-at' }));
  const dots = CURVES.map((c) => view.appendChild(svg('circle', { r: 3.5, class: `growth-dot ${c.cls}` })));
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Time'));
  const buttons = {};
  for (const [id, u] of Object.entries(UNITS)) {
    const button = html('button', null, u.label);
    button.type = 'button';
    button.addEventListener('click', () => {
      unit = id;
      draw();
    });
    buttons[id] = button;
    choice.append(button);
  }
  options.append(choice);
  const sizeRow = html('div', 'live-controls growth-controls');
  const sizeLabel = html('label');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: String(FIRST), max: String(LAST), step: '1', value: String(FIRST) });
  slider.setAttribute('aria-label', 'The input size n, as a power of ten');
  sizeRow.append(sizeLabel, slider);
  const controls = html('div', 'live-controls growth-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats live-stats-four growth-stats');
  const values = CURVES.map((c) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, c.key), value);
    stats.append(row);
    return value;
  });
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, sizeRow, controls, stats, say);

  let e = FIRST;
  let unit = 'ns';
  let timer = 0;

  function draw() {
    const n = 10 ** e;
    const per = UNITS[unit].ns;
    slider.value = String(e);
    sizeLabel.textContent = `n = ${n.toLocaleString('en-US')}`;
    for (const [id, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(id === unit));
    TIMES.forEach(([, ns], i) => {
      const y = yOf(ns / per);
      times[i].line.setAttribute('y1', y);
      times[i].line.setAttribute('y2', y);
      times[i].text.setAttribute('y', y + 4);
    });
    const x = xOf(n);
    cursor.setAttribute('x1', x);
    cursor.setAttribute('x2', x);
    at.setAttribute('x', x);
    at.textContent = `n = ${power(e)}`;
    const v = CURVES.map((c) => c.fn(n));
    CURVES.forEach((c, i) => {
      dots[i].setAttribute('cx', x);
      dots[i].setAttribute('cy', yOf(v[i]));
      values[i].replaceChildren(count(v[i]), html('small', null, duration(v[i] * per)));
    });
    step.disabled = e === LAST;
    figure.classList.toggle('is-best', e === LAST);
    const t = v.map((c) => duration(c * per));
    const pace = unit === 'ns' ? 'At 1 ns a step' : 'At 86 µs a step (one page read from the SSD)';
    let text = `${pace} and n = ${n.toLocaleString('en-US')}: log n takes ${t[0]}, n ${t[1]}, n log n ${t[2]} and n² ${t[3]}. `;
    // Sort the four counts by how long they take, and say only that.
    const names = CURVES.map((c) => c.name);
    const join = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
    const within = (lo, hi) => names.filter((_, i) => v[i] * per >= lo && v[i] * per < hi);
    const groups = [
      [within(0, 1e9), 'under a second'],
      [within(1e9, 86400e9), 'between a second and a day'],
      [within(86400e9, Infinity), 'more than a day'],
    ].filter(([xs]) => xs.length);
    text += `${groups.map(([xs, when]) => `${join(xs)} ${xs.length === 1 ? 'takes' : 'take'} ${when}`).join('; ')}. `;
    text += `n² takes ${count(v[3] / v[0])} times as long as log n.`;
    if (unit === 'page') text += ' Counting page reads instead of instructions multiplies every time by 86,000.';
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (e < LAST) e += 1;
    draw();
    if (e < LAST) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (e === LAST) {
      e = FIRST;
      draw();
    }
    if (reduce) {
      e = LAST;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, 350);
  });
  step.addEventListener('click', () => {
    stop();
    if (e < LAST) e += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    e = FIRST;
    draw();
  });
  slider.addEventListener('input', () => {
    stop();
    e = Number(slider.value);
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="growth"]')) mount(img);
