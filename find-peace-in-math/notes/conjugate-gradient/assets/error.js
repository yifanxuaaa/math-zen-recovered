// The moving version of error.svg.
//
// Conjugate gradient and steepest descent, computed in the browser, on a
// diagonal system A = diag(λ₁, …, λₙ), b = (1, …, 1), x₀ = 0. (Both methods
// only see A through its eigenvalues, so a diagonal A loses nothing.) The plot
// is the error ‖x_k − x*‖_A relative to the start, on a log scale down to 10⁻¹⁶,
// about the rounding error of a double. Two switches choose the system: its
// size n, and its eigenvalues, either spread evenly over [1, 100] or only three
// values, 1, 10 and 100. Play draws the runs step by step; the slider moves
// through the steps. With reduced motion Play shows the whole run at once.
// Without JavaScript the plain picture (n = 20, spread out) stays.
const NS = 'http://www.w3.org/2000/svg';
const KAPPA = 100;
const FLOOR = -16;
const BOX = [56, 40, 424, 232];
const RUN_MS = 4200;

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
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value); };
const dot = (u, v) => u.reduce((sum, ui, i) => sum + ui * v[i], 0);
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const power = (t) => (t === 0 ? '1' : `10${String(t).split('').map((c) => SUP[c] ?? c).join('')}`);

function eigenvalues(n, spread) {
  if (spread) return Array.from({ length: n }, (_, i) => 1 + ((KAPPA - 1) * i) / (n - 1));
  return Array.from({ length: n }, (_, i) => [1, 10, 100][i % 3]);
}

// log10 of ‖x_k − x*‖_A / ‖x₀ − x*‖_A for k = 0 … steps.
function run(lam, steps, conjugate) {
  const n = lam.length;
  const xs = lam.map((l) => 1 / l);
  let x = new Array(n).fill(0);
  let r = new Array(n).fill(1);
  let d = r.slice();
  const err = (y) => Math.sqrt(y.reduce((sum, yi, i) => sum + lam[i] * (yi - xs[i]) ** 2, 0));
  const e0 = err(x);
  const out = [0];
  for (let k = 0; k < steps; k += 1) {
    const rr = dot(r, r);
    if (rr < 1e-300) { out.push(FLOOR); continue; }
    const p = conjugate ? d : r;
    const Ap = p.map((pi, i) => lam[i] * pi);
    const a = rr / dot(p, Ap);
    x = x.map((xi, i) => xi + a * p[i]);
    r = r.map((ri, i) => ri - a * Ap[i]);
    if (conjugate) { const beta = dot(r, r) / rr; d = r.map((ri, i) => ri + beta * d[i]); }
    out.push(Math.max(FLOOR, Math.log10(Math.max(err(x) / e0, 1e-300))));
  }
  return out;
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 440 290', role: 'img', 'aria-label': 'The error of conjugate gradient and of steepest descent against the step, on a log scale.' });
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  const axes = svg('g');
  const sdLine = svg('path', { class: 'live-stroke live-rule', 'stroke-width': 1.8, 'stroke-linejoin': 'round' });
  const cgLine = svg('path', { class: 'live-stroke live-goal', 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
  const cgDots = svg('g', { style: 'fill: var(--color-plot-goal)' });
  const marks = svg('g');
  view.append(title, axes, marks, sdLine, cgLine, cgDots);

  const options = html('div', 'live-options');
  const choice = (label, values, start, onPick) => {
    const group = html('div', 'live-choice');
    group.append(html('span', null, label));
    const buttons = values.map(([value, text]) => {
      const button = html('button', null, text);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(value === start));
      button.addEventListener('click', () => {
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
        onPick(value);
      });
      group.append(button);
      return button;
    });
    options.append(group);
  };
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', step: '1' });
  slider.setAttribute('aria-label', 'Step');
  controls.append(play, slider);
  const key = html('ul', 'live-key');
  for (const [cls, text] of [['live-goal', 'conjugate gradient'], ['live-rule', 'steepest descent']]) {
    const item = html('li');
    item.append(html('i', cls), text);
    key.append(item);
  }
  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueK = stat('step k');
  const valueC = stat('CG error');
  const valueS = stat('SD error');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, options, controls, stats, say);

  let n = 20;
  let spread = true;
  let steps = 0;
  let cg = [];
  let sd = [];
  let k = 0; // how far the runs are drawn, in steps (fractional while playing)
  let running = false;
  let start = 0;
  let from = 0;
  let X = () => 0;
  const Y = (v) => BOX[3] - ((v - FLOOR) / (0.4 - FLOOR)) * (BOX[3] - BOX[1]);

  function setup() {
    steps = n + 5;
    const lam = eigenvalues(n, spread);
    cg = run(lam, steps, true);
    sd = run(lam, steps, false);
    X = (i) => BOX[0] + (i / steps) * (BOX[2] - BOX[0]);
    slider.max = String(steps);
    axes.replaceChildren();
    const line = (x1, y1, x2, y2, extra = {}) => axes.append(svg('line', { x1, y1, x2, y2, class: 'live-axis', 'stroke-width': 1, ...extra }));
    for (const t of [-4, -8, -12]) line(BOX[0], Y(t), BOX[2], Y(t), { class: 'live-level' });
    line(BOX[0], BOX[3], BOX[2], BOX[3]);
    line(BOX[0], BOX[1], BOX[0], BOX[3]);
    for (const t of [0, -4, -8, -12, -16]) {
      line(BOX[0] - 4, Y(t), BOX[0], Y(t));
      const tick = svg('text', { x: BOX[0] - 7, y: Y(t) + 4, 'text-anchor': 'end' }, t === 0 ? '1' : '10');
      if (t !== 0) tick.append(svg('tspan', { 'baseline-shift': 'super', 'font-size': 9 }, `−${-t}`));
      axes.append(tick);
    }
    const every = steps > 30 ? 10 : 5;
    for (let i = 0; i <= steps; i += every) {
      line(X(i), BOX[3], X(i), BOX[3] + 4);
      axes.append(svg('text', { x: X(i), y: BOX[3] + 16, 'text-anchor': 'middle' }, String(i)));
    }
    axes.append(svg('text', { x: (BOX[0] + BOX[2]) / 2, y: BOX[3] + 34, 'text-anchor': 'middle' }, 'step k'));
    marks.replaceChildren();
    const at = spread ? n : 3;
    marks.append(svg('line', { x1: X(at), y1: BOX[1], x2: X(at), y2: BOX[3], class: 'live-axis live-dash', 'stroke-width': 1.2 }));
    marks.append(svg('text', { x: X(at) + 6, y: Y(-5) }, spread ? `n = ${n}` : '3 distinct eigenvalues'));
    if (!spread) {
      marks.append(svg('line', { x1: X(n), y1: BOX[1], x2: X(n), y2: BOX[3], class: 'live-axis live-dash live-behind', 'stroke-width': 1 }));
      marks.append(svg('text', { x: X(n) + 6, y: Y(-9) }, `n = ${n}`));
    }
    title.textContent = `Error in the A-norm, relative to the start, n = ${n}`;
  }

  function draw() {
    const upto = (values) => {
      const whole = Math.floor(k);
      const points = values.slice(0, whole + 1).map((v, i) => [X(i), Y(v)]);
      if (k > whole && whole < steps) {
        const u = k - whole;
        points.push([X(whole + u), Y(values[whole] + (values[whole + 1] - values[whole]) * u)]);
      }
      return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
    };
    sdLine.setAttribute('d', upto(sd));
    cgLine.setAttribute('d', upto(cg));
    const end = cg.findIndex((v) => v < -12); // done, up to rounding
    const last = end < 0 ? steps : end;
    cgDots.replaceChildren(...cg.slice(0, Math.min(Math.floor(k), last) + 1).map((v, i) => svg('circle', { cx: X(i).toFixed(1), cy: Y(v).toFixed(1), r: 2.6 })));
    const i = Math.min(steps, Math.floor(k));
    valueK.textContent = String(i);
    const size = (v) => (v > -2 ? (10 ** v).toFixed(2) : `≈ ${power(Math.round(v))}`);
    valueC.textContent = size(cg[i]);
    valueS.textContent = size(sd[i]);
    slider.value = String(i);
    slider.setAttribute('aria-valuetext', `step ${i}`);
    figure.classList.toggle('is-best', end >= 0 && i >= end);
    const text = end >= 0 && i >= end
      ? spread
        ? `Step ${end}: the error of conjugate gradient drops to rounding error, as the n-step promise says. Steepest descent is still at ${(10 ** sd[end]).toFixed(2)}.`
        : `Only three distinct eigenvalues: conjugate gradient is done after 3 steps, whatever n is.`
      : i === 0
        ? 'Both start at x₀ = 0 with error 1. Press Play to run them.'
        : `Step ${i}: conjugate gradient is ahead at every step, because its x_k is the best point of the Krylov subspace that steepest descent also searches.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    k = Math.min(steps, from + (Math.max(0, now - start) / RUN_MS) * steps); // a frame's time can be just before the click
    draw();
    if (k >= steps) stop();
    else requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (k >= steps) k = 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      k = steps;
      draw();
      return;
    }
    running = true;
    play.textContent = 'Pause';
    from = k;
    start = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    stop();
    k = Number(slider.value);
    draw();
  });
  const restart = () => {
    stop();
    setup();
    k = steps;
    draw();
  };
  choice('size', [[10, 'n = 10'], [20, 'n = 20'], [40, 'n = 40']], n, (v) => { n = v; restart(); });
  choice('eigenvalues', [[true, 'spread out'], [false, 'three values']], spread, (v) => { spread = v; restart(); });

  setup();
  k = steps; // show the whole run first, like the plain picture; Play replays it
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="error"]')) mount(img);
