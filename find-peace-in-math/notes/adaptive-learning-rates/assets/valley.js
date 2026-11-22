// The moving version of valley.svg and turned.svg.
//
// Gradient descent, AdaGrad and RMSProp on the long valley f(z) = 1/2 zᵀAz,
// A = diag(1, 25), from z₀ = (-4, 1), and on the same valley turned by 30°
// (the start turns with it). Play runs 200 steps; the panel below the valley
// draws each coordinate's step size η/σ as it goes. Two switches: the valley,
// and the step sizes (the best of a grid for each method, or η = 0.1 for both
// adaptive methods). The methods and numbers are the ones of
// tools/figures/adaptive-learning-rates.py. With reduced motion, Play shows the
// run in a few jumps instead of moving. Without JavaScript the plain pictures stay.
const NS = 'http://www.w3.org/2000/svg';
const C = Math.cos(Math.PI / 6);
const S = Math.sin(Math.PI / 6);
const EPS = 1e-8;
const ALPHA = 0.9;
const N = 200;
const STEPS = { best: { gd: 0.07, adagrad: 1, rms: 0.2 }, same: { gd: 0.07, adagrad: 0.1, rms: 0.1 } };
const METHODS = [
  { key: 'gd', name: 'GD', color: 'var(--color-muted)', width: 1.4 },
  { key: 'adagrad', name: 'AdaGrad', color: 'var(--color-plot-violet)', width: 1.8 },
  { key: 'rms', name: 'RMSProp', color: 'var(--color-plot-red)', width: 1.6 },
];
const JUMPS = [1, 3, 10, 30, 100, 200]; // where Play stops with reduced motion

// The frame of valley.svg: 6 x 3.2 units at 52.7 pixels per unit.
const BOX = [12, 30, 328, 30 + (3.2 * 316) / 6];
const VIEW = { long: [-5, 1, -1.6, 1.6], turned: [-5, 1, -2.6, 0.6] };
const LEVELS = [0.5, 1, 2, 3, 4, 5, 6]; // √(2f) of the drawn contours, as in valley.svg
const INSET = [52, 232, 328, 316]; // the step-size panel: steps 0..200, log₁₀ from -3 to 2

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

function valley(which) {
  if (which === 'long') return { A: [[1, 0], [0, 25]], z0: [-4, 1] };
  return { A: [[C * C + 25 * S * S, C * S * (1 - 25)], [C * S * (1 - 25), S * S + 25 * C * C]], z0: [-4 * C - S, -4 * S + C] };
}
const grad = (A, z) => [A[0][0] * z[0] + A[0][1] * z[1], A[1][0] * z[0] + A[1][1] * z[1]];
const loss = (A, z) => { const g = grad(A, z); return 0.5 * (z[0] * g[0] + z[1] * g[1]); };

// The points z₀ .. z₂₀₀ and, per step, the step size η/σ of each coordinate.
function run(method, eta, which) {
  const { A, z0 } = valley(which);
  let z = z0.slice();
  const s = [0, 0];
  const path = [z.slice()];
  const steps = [];
  for (let t = 0; t < N; t += 1) {
    const g = grad(A, z);
    let st;
    if (method === 'gd') st = [eta, eta];
    else {
      for (let i = 0; i < 2; i += 1) {
        if (method === 'adagrad') s[i] += g[i] * g[i];
        else s[i] = t === 0 ? g[i] * g[i] : ALPHA * s[i] + (1 - ALPHA) * g[i] * g[i];
      }
      st = [eta / (Math.sqrt(s[0]) + EPS), eta / (Math.sqrt(s[1]) + EPS)];
    }
    z = [z[0] - st[0] * g[0], z[1] - st[1] * g[1]];
    steps.push(st);
    path.push(z);
  }
  const fs = path.map((p) => loss(A, p));
  const first = fs.findIndex((v) => v < 1e-2);
  return { path, steps, fs, first: first < 0 ? null : first, worst: Math.max(...fs.slice(151)) };
}

const fmt = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 0.01 ? String(Number(v.toPrecision(2))) : '< 0.01');
const ease = (u) => u * u * (3 - 2 * u);

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 334', role: 'img', 'aria-label': 'The contours of a long valley, and the paths of gradient descent, AdaGrad and RMSProp from θ₀ towards the minimum. Below, the step size of each coordinate at every step.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'valley-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  const clipInset = svg('clipPath', { id: 'valley-inset' });
  clipInset.append(svg('rect', { x: INSET[0], y: INSET[1] - 1, width: INSET[2] - INSET[0], height: INSET[3] - INSET[1] + 2 }));
  defs.append(clip, clipInset);
  const field = svg('g', { 'clip-path': 'url(#valley-clip)' });
  const contours = LEVELS.map(() => svg('path', { class: 'live-level' }));
  const paths = METHODS.map((m) => svg('path', { class: 'live-stroke', 'stroke-linejoin': 'round', style: `stroke: ${m.color}; stroke-width: ${m.width}` }));
  field.append(...contours, ...paths);
  const goal = svg('circle', { r: 3, class: 'live-dot', style: 'fill: var(--color-ink)' });
  const start = svg('circle', { r: 4.5, class: 'live-dot' });
  const name0 = svg('text', { class: 'live-name', 'text-anchor': 'end', style: 'fill: var(--color-ink); font-weight: 600' }, 'θ₀');
  const dots = METHODS.map((m) => svg('circle', { r: 4, class: 'live-dot', style: `fill: ${m.color}` }));
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });

  // The step-size panel.
  const panel = svg('g');
  panel.append(svg('text', { x: 12, y: 220, class: 'live-title' }, 'Step size η/σ: x solid, y dashed'));
  const Yi = (e) => INSET[3] - ((e + 3) / 5) * (INSET[3] - INSET[1]);
  const Xi = (t) => INSET[0] + (t / N) * (INSET[2] - INSET[0]);
  ['0.001', '0.01', '0.1', '1', '10', '100'].forEach((label, n) => {
    panel.append(svg('line', { x1: INSET[0], x2: INSET[2], y1: f1(Yi(n - 3)), y2: f1(Yi(n - 3)), class: 'live-level', 'stroke-width': 0.8 }));
    panel.append(svg('text', { x: INSET[0] - 6, y: f1(Yi(n - 3) + 4), 'text-anchor': 'end' }, label));
  });
  for (const t of [0, 50, 100, 150, 200]) panel.append(svg('text', { x: f1(Xi(t)), y: INSET[3] + 14, 'text-anchor': 'middle' }, String(t)));
  const traces = svg('g', { 'clip-path': 'url(#valley-inset)' });
  const lines = METHODS.map((m) => [0, 1].map((i) => svg('path', { class: 'live-stroke', style: `stroke: ${m.color}; stroke-width: 1.5${i ? '; stroke-dasharray: 4 3' : ''}` })));
  traces.append(...lines.flat());
  const cursor = svg('line', { y1: INSET[1], y2: INSET[3], class: 'live-level' });
  panel.append(traces, cursor);
  view.append(defs, svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: f1(BOX[3] - BOX[1]), class: 'live-level' }), field, goal, start, name0, ...dots, title, panel);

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
  let setting = 'best';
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
  choice('Step size', [['best', 'best for each'], ['same', 'η = 0.1 for both']], () => setting, (v) => { setting = v; });

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueStep = stat('step');
  const values = METHODS.map((m) => stat(`f, ${m.name}`));
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  let runs = [];
  let position = 0; // in steps; between two whole numbers the points are moving
  let running = false;
  let last = 0;
  let frame0 = VIEW.long;
  const X = (u) => BOX[0] + ((u - frame0[0]) / (frame0[1] - frame0[0])) * (BOX[2] - BOX[0]);
  const Y = (v) => BOX[3] - ((v - frame0[2]) / (frame0[3] - frame0[2])) * (BOX[3] - BOX[1]);
  const line = (pts) => `M${pts.map((p) => `${f1(X(p[0]))} ${f1(Y(p[1]))}`).join('L')}`;

  function rebuild() {
    for (const [button, on] of groups) button.setAttribute('aria-pressed', String(on()));
    frame0 = VIEW[which];
    runs = METHODS.map((m) => run(m.key, STEPS[setting][m.key], which));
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
    title.textContent = which === 'long' ? 'The long valley, κ = 25' : 'Turned by 30°, κ = 25';
  }

  function draw() {
    const k = Math.min(N - 1, Math.floor(position)); // the step under way
    const u = Math.min(1, position - k);
    const t = position >= N ? 1 : ease(u);
    runs.forEach((r, n) => {
      const a = r.path[k];
      const b = r.path[k + 1];
      const here = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      paths[n].setAttribute('d', position > 0 ? line(r.path.slice(0, k + 1).concat([here])) : '');
      dots[n].setAttribute('cx', f1(X(here[0])));
      dots[n].setAttribute('cy', f1(Y(here[1])));
      dots[n].style.display = position > 0 ? '' : 'none';
      const shown = Math.floor(position); // steps whose step size is known
      [0, 1].forEach((i) => {
        if (r === runs[0] && i === 1) return lines[n][i].setAttribute('d', '');
        const pts = r.steps.slice(0, Math.max(0, shown)).map((st, j) => `${f1(Xi(j + 1))} ${f1(Yi(Math.log10(st[i])))}`);
        lines[n][i].setAttribute('d', pts.length ? `M${pts.join('L')}` : '');
      });
      values[n].textContent = fmt(r.fs[position >= N ? N : Math.round(k + t)]);
    });
    cursor.setAttribute('x1', f1(Xi(Math.min(N, position))));
    cursor.setAttribute('x2', f1(Xi(Math.min(N, position))));
    cursor.style.display = position > 0 && position < N ? '' : 'none';
    valueStep.textContent = String(Math.min(N, Math.floor(position + 1e-9)));

    const [gd, ada, rms] = runs;
    const step = (r) => r.path[1].map((v, i) => v - r.path[0][i]).map((v) => (v >= 0 ? '' : '−') + Math.abs(v).toFixed(2)).join(', ');
    const when = (r) => (r.first == null ? 'not within 200 steps' : `at step ${r.first}`);
    let text;
    if (position <= 0) {
      text = `GD's first step is (${step(gd)}). AdaGrad's is (${step(ada)}) and RMSProp's (${step(rms)}): divided by its own size, each coordinate moves by η. Press Play.`;
    } else if (position >= N) {
      text = `Below f = 0.01 first: GD ${when(gd)}, AdaGrad ${when(ada)}, RMSProp ${when(rms)}.`;
      if (rms.worst > 0.01) text += ` Over steps 151 to 200 RMSProp still climbs to f = ${fmt(rms.worst)}: with a constant η it never settles.`;
      if (ada.first == null) text += ' AdaGrad\'s steps died out before it arrived.';
    } else if (which === 'turned') {
      text = 'Turned, the steep direction mixes x and y, so both coordinates see gradients of the same size: in the panel, solid and dashed lie together. Dividing by them is one step size for both again. GD does not notice the turn: its path is the same, turned.';
    } else if (position < 12) {
      text = 'GD crosses the valley at every step: y is multiplied by 1 − 25 × 0.07 = −0.75. AdaGrad and RMSProp divide each gradient by its own size, so the steep y stops jumping across and the flat x is not left behind.';
    } else if (setting === 'same') {
      text = 'The same η = 0.1 for both, so only σ differs. AdaGrad\'s sum keeps growing and its steps die out; RMSProp\'s average forgets, and its steps keep their size.';
    } else {
      text = 'AdaGrad\'s step sizes only shrink. RMSProp\'s grow again as the gradients fade: it speeds along the flat x, then keeps stepping around the bottom.';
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
    position = Math.min(N, position + dt / (position < 20 ? 200 : 35)); // slow for the first steps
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

for (const img of document.querySelectorAll('img[data-live="valley"]')) mount(img);
