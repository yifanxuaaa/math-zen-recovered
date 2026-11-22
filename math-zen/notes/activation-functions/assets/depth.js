// The moving version of depth.svg.
//
// A real network, computed in the page: n layers of 96 units, no biases,
// weights drawn at random at the usual scale for each function (variance 1/96
// for sigmoid and tanh, 2/96 for ReLU), one random input and one random
// gradient arriving at the output. Backpropagation sends that gradient down:
// at each layer it is multiplied by the units' slopes, then by the weights.
// Each bar is the size of the gradient a layer passes down, relative to the
// one that arrived at the output, on a log scale. Under the bars, eight of each
// layer's units: the fill is the unit's slope (pale at ¼, solid at 1, hollow
// at 0). Play sends the gradient back one layer at a time. The random numbers
// are the same as in tools/figures/activation-functions.py, which drew the
// plain picture.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 300;
const BOX = [58, 34, 326, 196]; // the bars: left, top, right, bottom
const LOG = [-14, 0.4]; // log10 of the sizes shown
const WIDTH = 96;
const LAYERS = 20;
const SHOWN = 8; // units drawn per layer
const WSEED = 7;
const GSEED = 99;
const STEP_MS = 320;
const STEP_REDUCED_MS = 600;

const sig = (x) => 1 / (1 + Math.exp(-x));
const FUNCS = {
  sigmoid: { label: 'sigmoid', colour: 'var(--color-plot-goal)', f: sig, df: (x) => sig(x) * (1 - sig(x)), gain: 1 },
  tanh: { label: 'tanh', colour: 'var(--color-plot-blue)', f: Math.tanh, df: (x) => 1 - Math.tanh(x) ** 2, gain: 1 },
  relu: { label: 'ReLU', colour: 'var(--color-plot-rule)', f: (x) => (x > 0 ? x : 0), df: (x) => (x > 0 ? 1 : 0), gain: 2 },
};

// Seeded random numbers: mulberry32, and Box-Muller for normal draws.
function mulberry32(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normals(seed, n) {
  const r = mulberry32(seed);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    const u = 1 - r();
    const v = r();
    out[i] = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  return out;
}
const WN = normals(WSEED, LAYERS * WIDTH * WIDTH); // layer k, row i, column j at (k·W + i)·W + j
const G0 = normals(GSEED, WIDTH);

// sizes[k]: the gradient layer k + 1 passes down, relative to the one at the
// output; slopes[k]: the slopes of its units.
function backprop(fn, n, input) {
  const s = Math.sqrt(fn.gain / WIDTH);
  let a = normals(1000 + input, WIDTH);
  const zs = [];
  for (let k = 0; k < n; k += 1) {
    const base = k * WIDTH * WIDTH;
    const z = new Float64Array(WIDTH);
    for (let i = 0; i < WIDTH; i += 1) {
      let sum = 0;
      for (let j = 0; j < WIDTH; j += 1) sum += WN[base + i * WIDTH + j] * a[j];
      z[i] = s * sum;
    }
    zs.push(z);
    a = z.map(fn.f);
  }
  const norm = (v) => Math.sqrt(v.reduce((t, x) => t + x * x, 0));
  const n0 = norm(G0);
  let ga = G0;
  const sizes = new Array(n);
  const slopes = new Array(n);
  for (let k = n - 1; k >= 0; k -= 1) {
    const slope = zs[k].map(fn.df);
    const d = ga.map((g, i) => g * slope[i]);
    const base = k * WIDTH * WIDTH;
    const next = new Float64Array(WIDTH);
    for (let i = 0; i < WIDTH; i += 1) {
      if (d[i] === 0) continue;
      for (let j = 0; j < WIDTH; j += 1) next[j] += WN[base + i * WIDTH + j] * d[i];
    }
    ga = next.map((v) => s * v);
    sizes[k] = norm(ga) / n0;
    slopes[k] = slope;
  }
  return { sizes, slopes };
}

const svg = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value); };
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sci = (v) => {
  if (v >= 0.01) return v >= 9.95 ? v.toFixed(0) : v.toPrecision(2).replace(/\.?0+$/, '');
  const [m, e] = v.toExponential(1).split('e');
  return `${m}×10${String(Number(e)).split('').map((c) => SUP[c]).join('')}`;
};

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Bars for the layers of a network, each the size of the gradient that layer passes back down, on a log scale, with eight of each layer\'s units drawn under its bar.' });
  const [x0, y0, x1, y1] = BOX;
  const Y = (v) => y1 - ((Math.max(LOG[0], Math.min(LOG[1], v)) - LOG[0]) / (LOG[1] - LOG[0])) * (y1 - y0);
  const grid = svg('g');
  for (const [t, label] of [[0, '1'], [-4, '10⁻⁴'], [-8, '10⁻⁸'], [-12, '10⁻¹²']]) {
    grid.append(svg('line', { x1: x0, y1: Y(t), x2: x1, y2: Y(t), style: 'stroke: var(--color-rule); stroke-width: 1' }));
    grid.append(svg('text', { x: x0 - 6, y: Y(t) + 4, 'text-anchor': 'end' }, label));
  }
  grid.append(svg('line', { x1: x0, y1: y1, x2: x1, y2: y1, class: 'live-axis' }));
  const bars = svg('g');
  const numbers = svg('g');
  const units = svg('g');
  const pulse = svg('path', { class: 'live-head live-ink', style: 'display: none' });
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  const sideIn = svg('text', { x: x0, y: H - 6 }, '← input side');
  const sideOut = svg('text', { x: x1, y: H - 6, 'text-anchor': 'end' }, 'output');
  view.append(grid, bars, numbers, units, pulse, title, sideIn, sideOut);

  const key = html('ul', 'live-key');
  const unitKey = (fill, label) => {
    const item = html('li');
    const pip = html('i', 'live-pip');
    pip.style.background = fill;
    item.append(pip, label);
    key.append(item);
    return pip;
  };
  const pipFull = unitKey('', 'a unit with slope 1');
  const pipQuarter = unitKey('', 'slope ¼');
  unitKey('transparent', 'slope 0: passes nothing');

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Function'));
  const buttons = {};
  for (const [id, fn] of Object.entries(FUNCS)) {
    const button = html('button', null, fn.label);
    button.type = 'button';
    button.addEventListener('click', () => choose(id));
    buttons[id] = button;
    choice.append(button);
  }
  const another = html('button', null, 'New input');
  another.type = 'button';
  const inputChoice = html('div', 'live-choice');
  inputChoice.append(another);
  options.append(choice, inputChoice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label', null, 'Layers');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '1', max: String(LAYERS), step: '1', value: '10' });
  slider.id = 'depth-layers';
  label.htmlFor = slider.id;
  controls.append(play, label, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueN = stat('layers');
  const valueFirst = stat('at layer 1');
  const valueStep = stat('per layer');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, options, controls, stats, say);

  let id = 'sigmoid';
  let n = 10;
  let input = 1;
  let run = null;
  let shown = 0; // how many layers, counted from the output, the gradient has reached
  let grow = 1; // how far the newest bar has grown
  let running = false;
  let last = 0;
  let clock = 0;

  const colX = (k) => x0 + ((k + 0.5) * (x1 - x0)) / n;

  function layout() {
    const fn = FUNCS[id];
    run = backprop(fn, n, input);
    bars.replaceChildren();
    numbers.replaceChildren();
    units.replaceChildren();
    const step = (x1 - x0) / n;
    const bw = Math.min(22, step * 0.66);
    const r = Math.max(1.8, Math.min(3.2, step * 0.2));
    for (let k = 0; k < n; k += 1) {
      const x = colX(k);
      bars.append(svg('rect', { x: (x - bw / 2).toFixed(1), width: bw.toFixed(1), rx: 2, style: `fill: ${fn.colour}; fill-opacity: 0.85; stroke: none` }));
      if (n <= 10 || k === 0 || (k + 1) % 5 === 0) numbers.append(svg('text', { x, y: y1 + 15, 'text-anchor': 'middle' }, String(k + 1)));
      for (let u = 0; u < SHOWN; u += 1) {
        const slope = run.slopes[k][u];
        units.append(svg('circle', {
          cx: x, cy: y1 + 26 + u * 2.6 * r, r,
          style: `fill: ${fn.colour}; fill-opacity: ${Math.min(1, slope).toFixed(2)}; stroke: var(--color-ink); stroke-width: 0.8`,
        }));
      }
    }
    title.textContent = `A gradient travelling back through ${n} ${fn.label} layer${n > 1 ? 's' : ''}`;
    pipFull.style.background = fn.colour;
    pipQuarter.style.cssText = `background: color-mix(in oklab, ${fn.colour} 25%, transparent)`;
    for (const [other, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(other === id));
  }

  function sentence() {
    const first = run.sizes[0];
    const per = first ** (1 / n);
    const off = run.slopes.reduce((t, s) => t + s.filter((v) => v === 0).length, 0) / (n * WIDTH);
    if (id === 'sigmoid') {
      return `Every layer multiplies the gradient by about ${per.toFixed(2)}: each unit's slope is at most ¼ and the weights do not make up for it. After ${n} layer${n > 1 ? 's' : ''} it is ${sci(first)} of its size (¼${n > 1 ? String(n).split('').map((c) => SUP[c]).join('') : ''} = ${sci(0.25 ** n)}).`;
    }
    if (id === 'tanh') {
      return `Every layer multiplies the gradient by about ${per.toFixed(2)}: the units sit in the steep middle of tanh, where tanh′ is up to 1. After ${n} layer${n > 1 ? 's' : ''} it is ${sci(first)} of its size. Units pushed far from 0 would saturate and shrink it like the sigmoid.`;
    }
    return `About ${Math.round(off * 100)}% of the units are off for this input and pass nothing back (hollow); the others pass it whole, and the larger weights make up for the ones that are off. After ${n} layer${n > 1 ? 's' : ''} it is ${sci(first)} of its size. Try New input: other units are off.`;
  }

  function draw() {
    const kids = bars.children;
    const lowest = n - shown; // layers below this have not been reached
    for (let k = 0; k < n; k += 1) {
      const v = Math.log10(run.sizes[k]);
      let top = Y(v);
      if (k < lowest) top = y1;
      else if (k === lowest && grow < 1) {
        const from = k + 1 < n ? Y(Math.log10(run.sizes[k + 1])) : Y(0);
        top = from + (Y(v) - from) * grow;
      }
      set(kids[k], { y: top.toFixed(1), height: Math.max(0, y1 - top).toFixed(1) });
    }
    if (running && lowest >= 0 && lowest < n) {
      const x = colX(lowest) + ((x1 - x0) / n) * (1 - grow) * 0.5;
      pulse.style.display = '';
      set(pulse, { d: `M${(x + 5).toFixed(1)} ${y0 - 6}L${(x - 1).toFixed(1)} ${y0}L${(x + 5).toFixed(1)} ${y0 + 6}` });
    } else pulse.style.display = 'none';
    valueN.textContent = String(n);
    const done = shown >= n && grow >= 1;
    valueFirst.textContent = done ? sci(run.sizes[0]) : '…';
    valueStep.textContent = done ? `× ${(run.sizes[0] ** (1 / n)).toFixed(2)}` : '…';
    slider.value = String(n);
    slider.setAttribute('aria-valuetext', `${n} layers`);
    const text = done ? sentence() : `The gradient has gone back through ${shown} of ${n} layers.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
  }
  function reset() {
    stop();
    shown = n;
    grow = 1;
    layout();
    draw();
  }
  function choose(next) {
    id = next;
    reset();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.min(60, now - last);
    last = now;
    clock += dt;
    if (reduce) {
      if (clock >= STEP_REDUCED_MS) { clock = 0; shown += 1; grow = 1; draw(); }
    } else {
      grow = Math.min(1, clock / STEP_MS);
      grow = grow * grow * (3 - 2 * grow);
      if (clock >= STEP_MS) {
        clock = 0;
        if (shown < n) { shown += 1; grow = 0; }
      }
      draw();
    }
    if (shown >= n && grow >= 1) { stop(); return draw(); }
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (shown >= n && grow >= 1) { shown = 0; grow = 1; }
    running = true;
    play.textContent = 'Pause';
    clock = 0;
    if (!reduce && shown < n) { shown += 1; grow = 0; }
    draw();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    n = Number(slider.value);
    reset();
  });
  another.addEventListener('click', () => {
    input += 1;
    reset();
  });

  reset();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="depth"]')) mount(img);
