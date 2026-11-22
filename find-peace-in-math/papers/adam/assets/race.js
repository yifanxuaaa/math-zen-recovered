// The moving version of race.svg and race-turned.svg.
//
// Six optimizers on the long valley f(z) = 1/2 zᵀAz, A = diag(1, 25), from
// θ₀ = (−4, 1), or on the same valley turned by 30° (the start turns with it):
// gradient descent with exact gradients, SGD with the noise of a batch of 16,
// momentum, AdaGrad, RMSProp and Adam. Play runs 200 steps and draws the loss
// below the valley. Two switches: the valley, and whether the four other
// methods get the same noisy gradients as SGD. The methods, step sizes and noise
// (mulberry32 and Box-Muller from a fixed seed) are those of
// tools/figures/adam.py. With reduced motion, Play shows the run in a few jumps.
// Without JavaScript the plain pictures stay.
const NS = 'http://www.w3.org/2000/svg';
const C = Math.cos(Math.PI / 6);
const S = Math.sin(Math.PI / 6);
const EPS = 1e-8;
const N = 200;
const SEED = 2014;
const SD = 4 / Math.sqrt(16); // σ/√B
const METHODS = [
  { key: 'gd', name: 'GD', color: 'var(--color-muted)', eta: 0.07, width: 1.4 },
  { key: 'sgd', name: 'SGD', color: 'var(--color-plot-orange)', eta: 0.07, width: 1.4 },
  { key: 'mom', name: 'Momentum', color: 'var(--color-plot-blue)', eta: 0.05, beta: 0.5, width: 1.4 },
  { key: 'adagrad', name: 'AdaGrad', color: 'var(--color-plot-violet)', eta: 1, width: 1.4 },
  { key: 'rms', name: 'RMSProp', color: 'var(--color-plot-red)', eta: 0.2, width: 1.4 },
  { key: 'adam', name: 'Adam', color: 'var(--color-plot-green)', eta: 0.2, width: 2.2 },
];
const JUMPS = [1, 3, 10, 30, 100, 200];

// The frame of race.svg: 6 x 3.2 units at 52.7 pixels per unit.
const BOX = [12, 30, 328, 30 + (3.2 * 316) / 6];
const VIEW = { long: [-5, 1, -1.6, 1.6], turned: [-5, 1, -2.6, 0.6] };
const LEVELS = [0.5, 1, 2, 3, 4, 5, 6];
const INSET = [52, 232, 328, 316]; // the loss panel: steps 0..200, log₁₀ f from -4 to 2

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
const f1 = (v) => v.toFixed(1);

// The same 32-bit generator and Gaussian pairs as adam.py.
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
    t = (t ^ (t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0))) >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const XI = (() => {
  const r = mulberry32(SEED);
  const out = [];
  for (let i = 0; i < N; i += 1) {
    const u1 = 1 - r();
    const u2 = r();
    const m = SD * Math.sqrt(-2 * Math.log(u1));
    out.push([m * Math.cos(2 * Math.PI * u2), m * Math.sin(2 * Math.PI * u2)]);
  }
  return out;
})();

function valley(which) {
  if (which === 'long') return { A: [[1, 0], [0, 25]], z0: [-4, 1] };
  return { A: [[C * C + 25 * S * S, C * S * (1 - 25)], [C * S * (1 - 25), S * S + 25 * C * C]], z0: [-4 * C - S, -4 * S + C] };
}
const grad = (A, z) => [A[0][0] * z[0] + A[0][1] * z[1], A[1][0] * z[0] + A[1][1] * z[1]];
const loss = (A, z) => { const g = grad(A, z); return 0.5 * (z[0] * g[0] + z[1] * g[1]); };

// The points z₀ .. z₂₀₀ and each step divided by η.
function run(m, which, noisy) {
  const { A, z0 } = valley(which);
  let z = z0.slice();
  const a = [0, 0];
  const b = [0, 0];
  const path = [z.slice()];
  const moves = [];
  for (let t = 1; t <= N; t += 1) {
    let g = grad(A, z);
    if (m.key === 'sgd' || (noisy && m.key !== 'gd')) g = [g[0] + XI[t - 1][0], g[1] + XI[t - 1][1]];
    const d = [0, 0];
    for (let i = 0; i < 2; i += 1) {
      if (m.key === 'gd' || m.key === 'sgd') d[i] = g[i];
      else if (m.key === 'mom') { a[i] = m.beta * a[i] + g[i]; d[i] = a[i]; }
      else if (m.key === 'adagrad') { a[i] += g[i] * g[i]; d[i] = g[i] / (Math.sqrt(a[i]) + EPS); }
      else if (m.key === 'rms') { a[i] = t === 1 ? g[i] * g[i] : 0.9 * a[i] + 0.1 * g[i] * g[i]; d[i] = g[i] / (Math.sqrt(a[i]) + EPS); }
      else {
        a[i] = 0.9 * a[i] + 0.1 * g[i];
        b[i] = 0.999 * b[i] + 0.001 * g[i] * g[i];
        d[i] = a[i] / (1 - 0.9 ** t) / (Math.sqrt(b[i] / (1 - 0.999 ** t)) + EPS);
      }
    }
    z = [z[0] - m.eta * d[0], z[1] - m.eta * d[1]];
    moves.push(d);
    path.push(z);
  }
  const fs = path.map((p) => loss(A, p));
  let stays = N + 1;
  while (stays > 0 && fs[stays - 1] < 1e-2) stays -= 1;
  const late = fs.slice(101);
  return { path, moves, fs, stays: stays <= N ? stays : null, late: late.reduce((s, v) => s + v, 0) / late.length };
}

const fmt = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 0.01 ? String(Number(v.toPrecision(2))) : '< 0.01');
const ease = (u) => u * u * (3 - 2 * u);

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 334', role: 'img', 'aria-label': 'The contours of a long valley and the paths of six optimizers from θ₀ towards the minimum: gradient descent, SGD, momentum, AdaGrad, RMSProp and Adam. Below, the loss of each on a log scale.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'race-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  const clipInset = svg('clipPath', { id: 'race-inset' });
  clipInset.append(svg('rect', { x: INSET[0], y: INSET[1] - 1, width: INSET[2] - INSET[0], height: INSET[3] - INSET[1] + 2 }));
  defs.append(clip, clipInset);
  const field = svg('g', { 'clip-path': 'url(#race-clip)' });
  const contours = LEVELS.map(() => svg('path', { class: 'live-level' }));
  const paths = METHODS.map((m) => svg('path', { class: 'live-stroke', 'stroke-linejoin': 'round', style: `stroke: ${m.color}; stroke-width: ${m.width}` }));
  const dots = METHODS.map((m) => svg('circle', { r: m.key === 'adam' ? 4.5 : 3.5, class: 'live-dot', style: `fill: ${m.color}` }));
  field.append(...contours, ...paths, ...dots);
  const goal = svg('circle', { r: 3, class: 'live-dot', style: 'fill: var(--color-ink)' });
  const start = svg('circle', { r: 4.5, class: 'live-dot' });
  const name0 = svg('text', { class: 'live-name', 'text-anchor': 'end', style: 'fill: var(--color-ink); font-weight: 600' }, 'θ₀');
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });

  const panel = svg('g');
  panel.append(svg('text', { x: 12, y: 220, class: 'live-title' }, 'Loss f, log scale'));
  const Yi = (e) => INSET[3] - ((Math.max(-4.2, e) + 4) / 6) * (INSET[3] - INSET[1]);
  const Xi = (t) => INSET[0] + (t / N) * (INSET[2] - INSET[0]);
  [[-4, '0.0001'], [-2, '0.01'], [0, '1'], [2, '100']].forEach(([e, label]) => {
    panel.append(svg('line', { x1: INSET[0], x2: INSET[2], y1: f1(Yi(e)), y2: f1(Yi(e)), class: 'live-level', 'stroke-width': 0.8 }));
    panel.append(svg('text', { x: INSET[0] - 6, y: f1(Yi(e) + 4), 'text-anchor': 'end' }, label));
  });
  for (const t of [0, 50, 100, 150, 200]) panel.append(svg('text', { x: f1(Xi(t)), y: INSET[3] + 14, 'text-anchor': 'middle' }, String(t)));
  const traces = svg('g', { 'clip-path': 'url(#race-inset)' });
  const curves = METHODS.map((m) => svg('path', { class: 'live-stroke', style: `stroke: ${m.color}; stroke-width: ${m.key === 'adam' ? 2 : 1.3}` }));
  traces.append(...curves);
  const cursor = svg('line', { y1: INSET[1], y2: INSET[3], class: 'live-level' });
  panel.append(traces, cursor);
  view.append(defs, svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: f1(BOX[3] - BOX[1]), class: 'live-level' }), field, goal, start, name0, title, panel);

  const key = html('ul', 'live-key');
  for (const m of METHODS) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.borderColor = m.color;
    item.append(swatch, m.name);
    key.append(item);
  }

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  controls.append(play);

  let which = 'long';
  let noisy = false;
  const options = html('div', 'live-options');
  const groups = [];
  const choice = (label, values, get, put) => {
    const group = html('div', 'live-choice');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', label);
    group.append(html('span', null, label));
    for (const [value, text] of values) {
      const button = html('button', null, text);
      button.type = 'button';
      button.addEventListener('click', () => {
        put(value);
        rebuild();
        stop();
      });
      group.append(button);
      groups.push([button, () => get() === value]);
    }
    options.append(group);
  };
  choice('Valley', [['long', 'long'], ['turned', 'turned 30°']], () => which, (v) => { which = v; });
  choice('Noisy gradients', [[false, 'SGD only'], [true, 'all but GD']], () => noisy, (v) => { noisy = v; });

  const stats = html('dl', 'live-stats');
  const values = METHODS.map((m) => {
    const row = html('div');
    const value = html('dd');
    const name = html('dt', null, `f, ${m.name}`);
    row.append(name, value);
    stats.append(row);
    return value;
  });
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  let runs = [];
  let position = 0;
  let running = false;
  let last = 0;
  let frame0 = VIEW.long;
  const X = (u) => BOX[0] + ((u - frame0[0]) / (frame0[1] - frame0[0])) * (BOX[2] - BOX[0]);
  const Y = (v) => BOX[3] - ((v - frame0[2]) / (frame0[3] - frame0[2])) * (BOX[3] - BOX[1]);
  const line = (pts) => `M${pts.map((p) => `${f1(X(p[0]))} ${f1(Y(p[1]))}`).join('L')}`;

  function rebuild() {
    for (const [button, on] of groups) button.setAttribute('aria-pressed', String(on()));
    frame0 = VIEW[which];
    runs = METHODS.map((m) => run(m, which, noisy));
    position = 0;
    contours.forEach((node, n) => {
      const k = LEVELS[n];
      const pts = [];
      for (let i = 0; i <= 96; i += 1) {
        const t = (2 * Math.PI * i) / 96;
        const u = k * Math.cos(t);
        const v = (k * Math.sin(t)) / 5;
        pts.push(which === 'long' ? [u, v] : [C * u - S * v, S * u + C * v]);
      }
      node.setAttribute('d', `${line(pts)}Z`);
    });
    const z0 = runs[0].path[0];
    for (const [node, attrs] of [[start, { cx: f1(X(z0[0])), cy: f1(Y(z0[1])) }], [goal, { cx: f1(X(0)), cy: f1(Y(0)) }], [name0, { x: f1(X(z0[0]) - 8), y: f1(Y(z0[1]) + (which === 'long' ? -6 : 16)) }]]) {
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    }
    title.textContent = `${which === 'long' ? 'The long valley' : 'Turned by 30°'}, ${noisy ? 'noisy gradients' : 'exact gradients'}`;
  }

  function draw() {
    const k = Math.min(N - 1, Math.floor(position));
    const u = Math.min(1, position - k);
    const t = position >= N ? 1 : ease(u);
    const shown = Math.min(N, Math.floor(position + 1e-9));
    runs.forEach((r, n) => {
      const a = r.path[k];
      const b = r.path[k + 1];
      const here = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      paths[n].setAttribute('d', position > 0 ? line(r.path.slice(0, k + 1).concat([here])) : '');
      dots[n].setAttribute('cx', f1(X(here[0])));
      dots[n].setAttribute('cy', f1(Y(here[1])));
      dots[n].style.display = position > 0 ? '' : 'none';
      const pts = r.fs.slice(0, shown + 1).map((v, j) => `${f1(Xi(j))} ${f1(Yi(Math.log10(Math.max(v, 1e-5))))}`);
      curves[n].setAttribute('d', shown > 0 ? `M${pts.join('L')}` : '');
      values[n].textContent = fmt(r.fs[position >= N ? N : Math.round(k + t)]);
    });
    cursor.setAttribute('x1', f1(Xi(Math.min(N, position))));
    cursor.setAttribute('x2', f1(Xi(Math.min(N, position))));
    cursor.style.display = position > 0 && position < N ? '' : 'none';

    const adam = runs[5];
    const steps = adam.moves.slice(0, Math.max(1, shown));
    const largest = Math.max(...steps.map((d) => Math.max(Math.abs(d[0]), Math.abs(d[1]))));
    let text;
    if (position <= 0) {
      text = noisy
        ? 'All but GD now get the same noisy gradients as SGD, from a batch of 16. GD keeps the exact one. Press Play.'
        : 'Six walkers from θ₀. GD sees the exact gradient, SGD a noisy one from a batch of 16, the other four the exact one. Press Play.';
    } else if (position >= N) {
      const names = runs.map((r, n) => [METHODS[n].name, r]);
      if (!noisy) {
        const done = names.filter(([, r]) => r.stays != null).map(([name, r]) => `${name} ${r.stays}`).join(', ');
        const never = names.filter(([, r]) => r.stays == null).map(([name]) => name).join(' and ');
        text = `Stays below f = 0.01 from step: ${done}. ${never} never settle. Adam's largest step in a coordinate was ${largest.toFixed(2)} η.`;
      } else {
        text = `Mean f over steps 101 to 200: ${names.slice(1).map(([name, r]) => `${name} ${fmt(r.late)}`).join(', ')}. A step that keeps its size keeps bouncing; Adam's shrinks as the noise lands in v̂ and averages out of m̂.`;
      }
    } else if (position < 12) {
      text = which === 'long'
        ? 'GD and SGD zigzag across the valley. Momentum\'s average damps the back and forth. AdaGrad, RMSProp and Adam divide each coordinate by its own gradient size and head straight down.'
        : 'Turned, the steep direction mixes x and y. Dividing coordinate by coordinate no longer tells it from the flat one.';
    } else {
      const late = steps.slice(-20);
      const size = late.reduce((s, d) => s + Math.abs(d[0]) + Math.abs(d[1]), 0) / (2 * late.length);
      text = `Adam's step in a coordinate is m̂/√v̂ times η: largest so far ${largest.toFixed(2)} η, over the last 20 steps ${size.toFixed(2)} η on average.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= N) play.textContent = 'Play again';
    else if (reduced() && position > 0) play.textContent = 'Next';
    else play.textContent = 'Play';
  }
  function stop() {
    running = false;
    caption();
    draw();
  }
  function tick(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.max(0, Math.min(50, now - last));
    last = now;
    position = Math.min(N, position + dt / (position < 20 ? 200 : 35));
    if (position >= N) return stop();
    draw();
    requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= N) position = 0;
    if (reduced()) {
      position = JUMPS.find((j) => j > position + 1e-9) ?? N;
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(tick);
  });

  rebuild();
  caption();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="race"]')) mount(img);
