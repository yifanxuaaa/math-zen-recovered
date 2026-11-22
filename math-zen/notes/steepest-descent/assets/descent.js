// The moving version of descent.svg.
//
// Steepest descent on f(x) = 1/2 xᵀAx - bᵀx with the minimizer x* = (2, -2).
// A has the eigenvectors of the example, (1, 2)/√5 and (-2, 1)/√5, with the
// eigenvalues 2κ and 2: κ = 3.5 is the example A = [[3, 2], [2, 6]]. Play
// slides the point along -∇f, one step at a time. While it moves, the contour
// through the point shrinks, and the step stops where the search line only
// touches it; the new -∇f is then at a right angle to the line. The κ slider
// changes the bowl from round to a long valley; x₀ can be dragged, or set to
// the example's start or to the slowest start for this κ. With
// reduced motion, Play becomes "Next step" and each step appears at once.
// Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const XS = [2, -2];
const VMAX = [1 / Math.sqrt(5), 2 / Math.sqrt(5)];
const VMIN = [-2 / Math.sqrt(5), 1 / Math.sqrt(5)];
const LMIN = 2;
const KAPPAS = [1, 1.5, 2, 3.5, 6, 10, 20];
const START = [-2, -2];
const CONTOURS = [1, 2, 3.5, 5, 7, 9]; // energy norms of the drawn contours, as in descent.svg
const SHOWN = 12; // steps that Play walks
const SLIDE = 0.62; // the part of a step spent moving; the rest is a pause at the stop

// The frame of descent.svg: equal scales, 31.6 pixels per unit.
const BOX = [12, 34, 328, 253];
const XR = [-3.2, 6.8];
const SC = (BOX[2] - BOX[0]) / (XR[1] - XR[0]);
const YR = [-5.6, -5.6 + (BOX[3] - BOX[1]) / SC];
const X = (u) => BOX[0] + (u - XR[0]) * SC;
const Y = (v) => BOX[3] - (v - YR[0]) * SC;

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
const f2 = (v) => v.toFixed(1);

function marker(id, cls) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: `live-head ${cls}` }));
  return m;
}

const matrix = (kappa) => {
  const lmax = 2 * kappa;
  const at = (i, j) => lmax * VMAX[i] * VMAX[j] + LMIN * VMIN[i] * VMIN[j];
  return [[at(0, 0), at(0, 1)], [at(1, 0), at(1, 1)]];
};
const mul = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const energy = (M, e) => Math.sqrt(Math.max(0, dot(e, mul(M, e))));
const minus = (u, v) => [u[0] - v[0], u[1] - v[1]];
// The residual b - Ax = -A(x - x*), which is -∇f.
const residual = (M, x) => mul(M, minus(XS, x));

// The walk from x₀: the iterates, and how many steps bring the error to 1%.
function walk(M, x0) {
  const xs = [x0];
  let x = x0;
  const e0 = energy(M, minus(x0, XS));
  let toOnePercent = null;
  for (let i = 0; i < 400; i += 1) {
    const r = residual(M, x);
    const rAr = dot(r, mul(M, r));
    if (rAr < 1e-24) { toOnePercent ??= i; break; }
    const a = dot(r, r) / rAr;
    x = [x[0] + a * r[0], x[1] + a * r[1]];
    if (xs.length <= SHOWN) xs.push(x);
    if (toOnePercent == null && energy(M, minus(x, XS)) <= 0.01 * e0) toOnePercent = i + 1;
    if (toOnePercent != null && xs.length > SHOWN) break;
  }
  return { xs, e0, toOnePercent };
}

// The contour of f at energy norm k around x*.
function ellipse(kappa, k) {
  const pts = [];
  for (let i = 0; i <= 96; i += 1) {
    const t = (2 * Math.PI * i) / 96;
    const a = (k * Math.cos(t)) / Math.sqrt(2 * kappa);
    const b = (k * Math.sin(t)) / Math.sqrt(LMIN);
    pts.push(`${f2(X(XS[0] + a * VMAX[0] + b * VMIN[0]))} ${f2(Y(XS[1] + a * VMAX[1] + b * VMIN[1]))}`);
  }
  return `M${pts.join('L')}Z`;
}

const screen = (v) => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, -v[1] / n]; };
const ease = (u) => u * u * (3 - 2 * u);
const fmt = (v) => (v < 0.005 ? '0' : v.toFixed(2));
const percent = (p) => (p >= 0.1 ? p.toFixed(1) : p.toPrecision(1)); // 0.02, not 0.0
const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 262', role: 'img', 'aria-label': 'The contours of f, ellipses around the minimizer x*, and the path of steepest descent from x₀. Each step slides along the negative gradient until its line touches a contour.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'descent-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  defs.append(clip, marker('descent-r', 'live-rule'));
  const field = svg('g', { 'clip-path': 'url(#descent-clip)' });
  const axes = [VMAX, VMIN].map(() => svg('line', { class: 'live-level', 'stroke-dasharray': '3 4' }));
  const contours = CONTOURS.map(() => svg('path', { class: 'live-level' }));
  const ghost = svg('path', { class: 'live-stroke live-ink', 'stroke-opacity': '0.22', 'stroke-width': '1.5' });
  const line = svg('line', { class: 'live-stroke live-rule live-dash live-thin' });
  const level = svg('path', { class: 'live-stroke live-goal live-thin' });
  const path = svg('path', { class: 'live-stroke live-ink', 'stroke-linejoin': 'round' });
  const corner = svg('path', { class: 'live-stroke live-ink live-thin' });
  const down = svg('line', { class: 'live-stroke live-rule', 'marker-end': 'url(#descent-r)' });
  field.append(...axes, ...contours, ghost, level, line, path, corner, down);
  const pips = svg('g');
  const goal = svg('circle', { cx: f2(X(XS[0])), cy: f2(Y(XS[1])), r: 3.5, class: 'live-mark is-max' });
  const start = svg('circle', { r: 5.5, class: 'live-mark' });
  const dot0 = svg('circle', { r: 5.5, class: 'live-dot' });
  const handle = svg('circle', { r: 22, class: 'live-handle' });
  handle.setAttribute('aria-hidden', 'true');
  const strong = 'fill: var(--color-ink); font-weight: 600';
  const name0 = svg('text', { class: 'live-name', 'text-anchor': 'middle', style: strong }, 'x₀');
  const nameS = svg('text', { x: f2(X(XS[0]) + 9), y: f2(Y(XS[1]) + 17), class: 'live-name', style: strong }, 'x*');
  const nameR = svg('text', { class: 'live-name live-rule', 'text-anchor': 'middle' }, '−∇f');
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(defs, svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1], class: 'live-level' }), field, pips, goal, nameS, start, name0, nameR, dot0, handle, title);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-ink', 'path'], ['live-rule live-dash', 'search line, and −∇f at the point'], ['live-goal', 'contour through the point']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(KAPPAS.length - 1), step: '1', value: '3', id: 'descent-kappa' });
  label.htmlFor = 'descent-kappa';
  controls.append(play, label, slider);

  // Where the walk starts: the example's x₀, or the slowest start for this κ.
  // Dragging x₀ makes it the reader's own, and neither button is pressed.
  let mode = 'example';
  const options = html('div', 'live-options');
  const group = html('div', 'live-choice');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Where the walk starts');
  group.append(html('span', null, 'Start'));
  const choices = [['example', 'example x₀'], ['worst', 'slowest x₀']].map(([value, text]) => {
    const button = html('button', null, text);
    button.type = 'button';
    button.addEventListener('click', () => {
      mode = value;
      x0 = startFor(mode);
      rebuild();
      stop();
    });
    group.append(button);
    return [value, button];
  });
  options.append(group);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueStep = stat('step');
  const valueOmega = stat('shrink this step');
  const valueBound = stat('bound (κ − 1)/(κ + 1)'); // no-break spaces: the formula wraps as one word
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  let x0 = START.slice();
  let kappa = KAPPAS[3];
  let M = matrix(kappa);
  let run = walk(M, x0);
  let position = 0; // in steps; between two whole numbers the point is sliding or resting
  let running = false;
  let last = 0;

  // The slowest start for κ, at distance 4 from x* like the example's: its error
  // leans towards the long axis of the ellipses by the factor κ, and then every
  // step shrinks the error by exactly (κ - 1)/(κ + 1).
  function startFor(which) {
    if (which !== 'worst') return START.slice();
    const e = [-VMAX[0] + kappa * VMIN[0], -VMAX[1] + kappa * VMIN[1]];
    const n = Math.hypot(e[0], e[1]);
    return [XS[0] + (4 * e[0]) / n, XS[1] + (4 * e[1]) / n];
  }

  function rebuild() {
    for (const [value, button] of choices) button.setAttribute('aria-pressed', String(mode === value));
    M = matrix(kappa);
    run = walk(M, x0);
    position = 0;
    contours.forEach((node, n) => node.setAttribute('d', ellipse(kappa, CONTOURS[n])));
    [VMAX, VMIN].forEach((v, n) => set(axes[n], { x1: f2(X(XS[0] - 12 * v[0])), y1: f2(Y(XS[1] - 12 * v[1])), x2: f2(X(XS[0] + 12 * v[0])), y2: f2(Y(XS[1] + 12 * v[1])) }));
    ghost.setAttribute('d', `M${run.xs.map((p) => `${f2(X(p[0]))} ${f2(Y(p[1]))}`).join('L')}`);
    title.textContent = `Steepest descent, κ = ${kappa}`;
    label.textContent = `κ = ${kappa}`;
    slider.setAttribute('aria-valuetext', `condition number ${kappa}`);
    set(start, { cx: f2(X(x0[0])), cy: f2(Y(x0[1])) });
    set(handle, { cx: f2(X(x0[0])), cy: f2(Y(x0[1])) });
    // x₀'s name sits beside it, on the side of its search line away from x*.
    const s = screen(residual(M, x0));
    let side = [s[1], -s[0]];
    if (side[0] * (X(XS[0]) - X(x0[0])) + side[1] * (Y(XS[1]) - Y(x0[1])) > 0) side = [-side[0], -side[1]];
    if (Math.hypot(...minus(x0, XS)) < 1e-9) side = [0, -1];
    set(name0, { x: f2(X(x0[0]) + 20 * side[0]), y: f2(Y(x0[1]) + 20 * side[1] + 4) });
    valueBound.textContent = fmt((kappa - 1) / (kappa + 1));
  }

  function draw() {
    const steps = run.xs.length - 1;
    const step = position <= 0 ? -1 : Math.min(steps - 1, Math.ceil(position) - 1); // the step under way
    const u = step < 0 ? 0 : position - step; // how far into it, 0 to 1
    const from = step < 0 ? run.xs[0] : run.xs[step];
    const to = step < 0 ? run.xs[0] : run.xs[step + 1];
    const t = step < 0 ? 0 : ease(Math.min(1, u / SLIDE));
    const here = [from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])];
    const resting = step >= 0 && u >= SLIDE;

    // The path walked so far, then the part of the current step.
    const walked = run.xs.slice(0, Math.max(1, step + 1)).concat([here]);
    path.setAttribute('d', step < 0 ? '' : `M${walked.map((p) => `${f2(X(p[0]))} ${f2(Y(p[1]))}`).join('L')}`);
    pips.replaceChildren(...run.xs.slice(1, Math.max(1, step + 1 + (resting ? 1 : 0))).map((p) => svg('circle', { cx: f2(X(p[0])), cy: f2(Y(p[1])), r: 2.5, class: 'live-dot' })));
    set(dot0, { cx: f2(X(here[0])), cy: f2(Y(here[1])) });

    // The search line of this step, and the contour through the moving point.
    const r = residual(M, step < 0 ? run.xs[0] : from);
    const rn = Math.hypot(r[0], r[1]);
    const e = energy(M, minus(here, XS));
    if (rn > 1e-9) {
      const d = [r[0] / rn, r[1] / rn];
      const base = step < 0 ? run.xs[0] : from;
      set(line, { x1: f2(X(base[0] - 14 * d[0])), y1: f2(Y(base[1] - 14 * d[1])), x2: f2(X(base[0] + 14 * d[0])), y2: f2(Y(base[1] + 14 * d[1])) });
      line.style.display = '';
    } else line.style.display = 'none';
    level.setAttribute('d', e > 1e-6 ? ellipse(kappa, e) : '');

    // -∇f at the moving point: along the line at the start, at a right angle at the stop.
    const g = residual(M, here);
    const gn = Math.hypot(g[0], g[1]);
    if (gn > 1e-6 && e > 0.02) {
      const s = screen(g);
      const [px, py] = [X(here[0]), Y(here[1])];
      const long = Math.min(34, 16 + 12 * e); // shorter near x*, where the steps are small
      set(down, { x1: f2(px), y1: f2(py), x2: f2(px + long * s[0]), y2: f2(py + long * s[1]) });
      // The name goes on the side of the arrow towards x*, away from x₀'s name.
      let side = [s[1], -s[0]];
      if (side[0] * (X(XS[0]) - px) + side[1] * (Y(XS[1]) - py) < 0) side = [-side[0], -side[1]];
      set(nameR, { x: f2(px + 24 * s[0] + 14 * side[0]), y: f2(py + 24 * s[1] + 14 * side[1] + 4) });
      down.style.display = '';
      nameR.style.display = e > 1.5 ? '' : 'none';
    } else {
      down.style.display = 'none';
      nameR.style.display = 'none';
    }
    // The right angle at the stop, between the line just walked and the next -∇f.
    if (resting && gn > 1e-6 && e > 0.05) {
      const a = screen(minus(from, to));
      const b = screen(g);
      const [px, py] = [X(to[0]), Y(to[1])];
      const s = 8;
      corner.setAttribute('d', `M${f2(px + s * a[0])} ${f2(py + s * a[1])}L${f2(px + s * (a[0] + b[0]))} ${f2(py + s * (a[1] + b[1]))}L${f2(px + s * b[0])} ${f2(py + s * b[1])}`);
    } else corner.setAttribute('d', '');

    // The numbers.
    const shownStep = step < 0 ? 0 : step + (resting ? 1 : 0);
    valueStep.textContent = String(shownStep);
    const before = step < 0 ? null : energy(M, minus(from, XS));
    const after = step < 0 ? null : energy(M, minus(to, XS));
    valueOmega.textContent = before && resting ? `${fmt(after / before)}` : '–';
    const done = position >= steps;
    figure.classList.toggle('is-best', done && e < 1e-6);

    let text;
    const n = run.toOnePercent;
    if (step < 0) {
      text = n === 1
        ? kappa === 1
          ? 'A round bowl: −∇f points straight at x*, so the first step lands on it. Press Play.'
          : 'x₀ lies on an axis of the ellipses, so −∇f points straight at x* and one step lands on it. Press Play.'
        : `From here it takes ${n ?? 'more than 400'} steps to cut the error to 1%.${mode !== 'worst' && kappa >= 6 && (n ?? 400) < 15 ? ' A long valley is slow only from some starts: try the slowest x₀, just off the long axis.' : ' Press Play, drag x₀, or change κ.'}`;
    } else if (done) {
      text = e < 1e-6
        ? 'One step, and the point is at x*: −∇f pointed straight at it.'
        : `After ${steps} steps the error is ${percent((100 * e) / run.e0)}% of where it started; reaching 1% takes ${n ?? 'more than 400'} steps.${kappa >= 6 ? ' In a long valley −∇f points across the valley, not along it.' : ''}`;
    } else if (!resting) {
      text = `Step ${step + 1}: sliding along −∇f. The contour through the point shrinks as the ground falls.`;
    } else {
      text = `Stop: the line only touches the contour here, so f is lowest on the line. −∇f is now at a right angle to it, and the next step turns. The error shrank to ${fmt(after / before)} of what it was.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function caption() {
    const steps = run.xs.length - 1;
    if (running) play.textContent = 'Pause';
    else if (position >= steps) play.textContent = 'Play again';
    else if (reduced()) play.textContent = position > 0 ? 'Next step' : 'Play';
    else play.textContent = 'Play';
  }
  function stop() {
    running = false;
    caption();
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const steps = run.xs.length - 1;
    const dt = Math.max(0, Math.min(50, now - last));
    last = now;
    position = Math.min(steps, position + dt / 1500);
    if (position >= steps) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    const steps = run.xs.length - 1;
    if (position >= steps) position = 0;
    if (reduced()) {
      // One whole step per press, shown at its stop.
      position = Math.min(steps, Math.floor(position + 1e-9) + 1);
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    kappa = KAPPAS[Number(slider.value)];
    if (mode === 'worst') x0 = startFor(mode);
    rebuild();
    stop();
  });

  // Dragging x₀ anywhere in the frame starts a new walk.
  function follow(event) {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
    const px = Math.min(BOX[2] - 6, Math.max(BOX[0] + 6, at.x));
    const py = Math.min(BOX[3] - 6, Math.max(BOX[1] + 6, at.y));
    x0 = [XR[0] + (px - BOX[0]) / SC, YR[0] + (BOX[3] - py) / SC];
    mode = 'own';
    // Settle on an axis of the ellipses when close to one, where one step is enough.
    for (const v of [VMAX, VMIN]) {
      const d = minus(x0, XS);
      const along = dot(d, v);
      const off = [d[0] - along * v[0], d[1] - along * v[1]];
      if (Math.hypot(off[0], off[1]) * SC < 5) x0 = [XS[0] + along * v[0], XS[1] + along * v[1]];
    }
    rebuild();
    stop();
  }
  handle.addEventListener('pointerdown', (event) => {
    handle.setPointerCapture(event.pointerId);
    figure.classList.add('is-dragging');
    follow(event);
  });
  handle.addEventListener('pointermove', (event) => { if (handle.hasPointerCapture(event.pointerId)) follow(event); });
  const release = () => figure.classList.remove('is-dragging');
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);

  rebuild();
  caption();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="descent"]')) mount(img);
