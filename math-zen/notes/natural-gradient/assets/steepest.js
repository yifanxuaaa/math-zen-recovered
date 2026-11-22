// The moving version of steepest.svg.
//
// A policy over three actions, pi = (0.6, 0.3, 0.1), with advantages
// A = (-0.4, 0.5, 0.9) and the logits (z1, z2) as parameters (z3 = 0). A step d
// changes the logits; its gain is g'd and its KL from the old policy is about
// 1/2 d'Fd. A level line g'd = c sweeps up across one of two shapes: the
// circle of steps of equal length in theta, or the KL ellipse 1/2 d'Fd = delta.
// Where the line leaves the shape, it touches it: that step is the steepest one
// for that way of measuring. Play sweeps the circle first, then the ellipse.
// The numbers and the layout match tools/figures/natural-gradient.py.
const NS = 'http://www.w3.org/2000/svg';
const PI = [0.6, 0.3, 0.1];
const A = [-0.4, 0.5, 0.9];
const DELTA = 0.02;
const F = [[PI[0] * (1 - PI[0]), -PI[0] * PI[1]], [-PI[0] * PI[1], PI[1] * (1 - PI[1])]];
const G = [PI[0] * A[0], PI[1] * A[1]];
const DET = F[0][0] * F[1][1] - F[0][1] ** 2;
const FINV = [[F[1][1] / DET, -F[0][1] / DET], [-F[1][0] / DET, F[0][0] / DET]];
const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const GN = Math.hypot(...G);
const SN = mv(FINV, G); // the natural gradient F⁻¹g
const DN = SN.map((x) => Math.sqrt((2 * DELTA) / dot(G, SN)) * x); // the natural step, on the ellipse
const DP = G.map((x) => Math.sqrt((2 * DELTA) / dot(G, mv(F, G))) * x); // the plain step, cut to KL δ
const R = Math.hypot(...DP); // the circle through the plain step
const U = [-G[1] / GN, G[0] / GN]; // along a level line

const SHAPES = {
  circle: { M: [[(2 * DELTA) / R ** 2, 0], [0, (2 * DELTA) / R ** 2]], best: DP, name: 'circle' },
  kl: { M: F, best: DN, name: 'ellipse' },
};
for (const shape of Object.values(SHAPES)) shape.cmax = dot(G, shape.best);

// The plane: pixels per unit and where the old parameters sit.
const S = 150;
const CX = 176;
const CY = 172;
const X = (d) => CX + S * d;
const Y = (d) => CY - S * d;

const SPEED = 0.00004; // gain per millisecond
const REST_MS = 1600;
const STEP_MS = 650; // with reduced motion: the line jumps in five steps
const SNAP = 0.002;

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
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, typeof value === 'number' ? value.toFixed(1) : value); };
const HALO = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round;';
const halo = (node, fill) => { node.style.cssText = HALO + (fill ? ` fill: ${fill};` : ''); return node; };
const num = (v, n = 3) => v.toFixed(n).replace('-', '−');
const softmax = (z) => { const e = z.map(Math.exp); const t = e.reduce((a, b) => a + b, 0); return e.map((v) => v / t); };
const after = (d) => softmax([Math.log(6) + d[0], Math.log(3) + d[1], 0]);

const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const ORANGE = 'var(--color-plot-orange)';
const KLC = 'var(--color-reinforcement-ink)';
const NAT = 'var(--color-accent)';

function marker(id, color) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  const head = svg('path', { d: 'M2 1L8 5L2 9', class: 'live-head' });
  head.style.stroke = color;
  m.append(head);
  return m;
}
const line = (attrs, stroke, extra = '') => { const node = svg('line', attrs); node.style.cssText = `stroke: ${stroke}; fill: none;${extra}`; return node; };

// Where the line g'd = c crosses the shape d'Md = 2δ: the two ends of the chord, or null.
function chord(M, c) {
  const b = [(c * G[0]) / GN ** 2, (c * G[1]) / GN ** 2];
  const qa = dot(U, mv(M, U));
  const qb = 2 * dot(U, mv(M, b));
  const qc = dot(b, mv(M, b)) - 2 * DELTA;
  const disc = qb * qb - 4 * qa * qc;
  if (disc < 0) return null;
  const r = Math.sqrt(disc);
  return [(-qb - r) / (2 * qa), (-qb + r) / (2 * qa)].map((t) => [b[0] + t * U[0], b[1] + t * U[1]]);
}

function view() {
  const root = svg('svg', { viewBox: '0 0 340 320', role: 'img', 'aria-label': 'The plane of steps d from the old logits. A dashed KL ellipse, a circle of equal length, and an orange level line of the gain g·d that sweeps up across them. Where it leaves a shape it touches it, at the steepest step for that shape.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'steepest-clip' });
  clip.append(svg('rect', { x: 12, y: 34, width: 316, height: 262 }));
  defs.append(marker('steepest-n', NAT), marker('steepest-p', MUTED), marker('steepest-o', ORANGE), clip);
  root.append(defs);
  const field = svg('g', { 'clip-path': 'url(#steepest-clip)' });
  field.append(line({ x1: 12, y1: CY, x2: 328, y2: CY }, 'var(--color-rule)'), line({ x1: CX, y1: 34, x2: CX, y2: 296 }, 'var(--color-rule)'));
  const levelAt = (c) => {
    const b = [(c * G[0]) / GN ** 2, (c * G[1]) / GN ** 2];
    return { x1: X(b[0] - 2 * U[0]), y1: Y(b[1] - 2 * U[1]), x2: X(b[0] + 2 * U[0]), y2: Y(b[1] + 2 * U[1]) };
  };
  for (const c of [-0.15, -0.1, -0.05, 0, 0.05, 0.15]) field.append(line(levelAt(c), ORANGE, ' stroke-width: 1; stroke-opacity: 0.35;'));
  // The ellipse, from the eigenvectors of F.
  const tr = F[0][0] + F[1][1];
  const lam = [(tr + Math.sqrt(tr * tr - 4 * DET)) / 2, (tr - Math.sqrt(tr * tr - 4 * DET)) / 2];
  const vec = (l) => { const v = [-F[0][1], F[0][0] - l]; const n = Math.hypot(...v); return [v[0] / n, v[1] / n]; };
  const V = [vec(lam[0]), vec(lam[1])];
  const ax = lam.map((l) => Math.sqrt((2 * DELTA) / l));
  let d = '';
  for (let i = 0; i <= 180; i += 1) {
    const t = (i / 180) * 2 * Math.PI;
    const p = [ax[0] * Math.cos(t) * V[0][0] + ax[1] * Math.sin(t) * V[1][0], ax[0] * Math.cos(t) * V[0][1] + ax[1] * Math.sin(t) * V[1][1]];
    d += `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`;
  }
  const ellipse = svg('path', { d: `${d}Z` });
  ellipse.style.cssText = `fill: var(--color-reinforcement-soft); fill-opacity: 0.6; stroke: ${KLC}; stroke-dasharray: 6 4;`;
  const circle = svg('circle', { cx: CX, cy: CY, r: S * R });
  circle.style.cssText = `fill: none; stroke: ${MUTED};`;
  const sweep = line({}, ORANGE, ' stroke-width: 2;');
  const cut = line({}, ORANGE, ' stroke-width: 6; stroke-opacity: 0.45; stroke-linecap: round;');
  field.append(ellipse, circle, sweep, cut);
  root.append(field);

  const plainArrow = line({ x1: CX, y1: CY, x2: X(DP[0]), y2: Y(DP[1]), 'marker-end': 'url(#steepest-p)' }, MUTED, ' stroke-width: 2.2; stroke-linecap: round;');
  const natArrow = line({ x1: CX, y1: CY, x2: X(DN[0]), y2: Y(DN[1]), 'marker-end': 'url(#steepest-n)' }, NAT, ' stroke-width: 2.6; stroke-linecap: round;');
  const normal = line({ 'marker-end': 'url(#steepest-o)' }, ORANGE, ' stroke-width: 1.6; stroke-linecap: round;');
  const plainDot = svg('circle', { cx: X(DP[0]), cy: Y(DP[1]), r: 4 });
  plainDot.style.cssText = `fill: ${MUTED}; stroke: ${INK}; stroke-width: 1.2;`;
  const natDot = svg('circle', { cx: X(DN[0]), cy: Y(DN[1]), r: 4 });
  natDot.style.cssText = `fill: ${NAT}; stroke: ${INK}; stroke-width: 1.2;`;
  const plainName = halo(svg('text', { x: X(DP[0]) - 6, y: Y(DP[1]) - 10, 'text-anchor': 'end', class: 'live-name' }, 'plain: g'), INK);
  const natName = halo(svg('text', { x: X(DN[0]) - 8, y: Y(DN[1]) + 18, 'text-anchor': 'end', class: 'live-name' }, 'natural: F⁻¹g'), NAT);
  plainName.style.fontWeight = 600;
  natName.style.fontWeight = 600;
  const ga = [G[0] / GN, -G[1] / GN];
  const rises = line({ x1: 250, y1: 282, x2: 250 + 34 * ga[0], y2: 282 + 34 * ga[1], 'marker-end': 'url(#steepest-o)' }, ORANGE, ' stroke-width: 1.6;');
  const origin = svg('circle', { cx: CX, cy: CY, r: 4, class: 'live-dot' });
  root.append(plainArrow, natArrow, normal, plainDot, natDot, origin, rises,
    halo(svg('text', { x: 256, y: 286 }, 'gain rises'), ORANGE),
    halo(svg('text', { x: X(0.66) + 4, y: Y(0.72), class: 'live-name' }, 'KL = δ'), KLC),
    halo(svg('text', { x: CX + 8, y: CY + S * R + 14 }, 'equal length'), MUTED),
    halo(svg('text', { x: 322, y: CY - 4, 'text-anchor': 'end' }, 'Δz₁')),
    halo(svg('text', { x: CX - 6, y: 48, 'text-anchor': 'end' }, 'Δz₂')),
    plainName, natName,
    svg('text', { x: 12, y: 312 }, 'Orange lines: steps of equal gain gᵀd.'),
    svg('text', { x: 12, y: 20, class: 'live-title' }, 'Steepest inside a KL ball'));

  function draw(mode, c, found) {
    const shape = SHAPES[mode];
    set(sweep, levelAt(c));
    const ends = chord(shape.M, c);
    cut.style.display = ends ? '' : 'none';
    if (ends) set(cut, { x1: X(ends[0][0]), y1: Y(ends[0][1]), x2: X(ends[1][0]), y2: Y(ends[1][1]) });
    ellipse.style.strokeWidth = mode === 'kl' ? '2.2' : '1.3';
    ellipse.style.opacity = mode === 'kl' ? '1' : '0.45';
    circle.style.strokeWidth = mode === 'circle' ? '2' : '1.2';
    circle.style.opacity = mode === 'circle' ? '1' : '0.45';
    for (const node of [plainArrow, plainDot, plainName]) node.style.display = found.circle ? '' : 'none';
    for (const node of [natArrow, natDot, natName]) node.style.display = found.kl ? '' : 'none';
    // At the touching point, g is normal to the shape: draw it there.
    const touching = Math.abs(c - shape.cmax) < 1e-9;
    normal.style.display = touching ? '' : 'none';
    const b = shape.best;
    set(normal, { x1: X(b[0]), y1: Y(b[1]), x2: X(b[0]) + 30 * ga[0], y2: Y(b[1]) + 30 * ga[1] });
  }
  return { root, draw };
}

function mount(img) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const plane = view();

  const key = html('ul', 'live-key');
  for (const [color, dash, label] of [[ORANGE, false, 'a level line of the gain gᵀd'], [KLC, true, 'KL = δ'], [MUTED, false, 'equal length in θ'], [NAT, false, 'natural step']]) {
    const item = html('li');
    const mark = html('i', dash ? 'live-dash' : null);
    mark.style.borderColor = color;
    item.append(mark, label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Measure a step by'));
  const buttons = {};
  for (const [mode, label] of [['circle', 'length in θ'], ['kl', 'KL']]) {
    const button = html('button', null, label);
    button.type = 'button';
    button.addEventListener('click', () => { state.mode = mode; state.c = Math.min(state.c, SHAPES[mode].cmax); stop(); });
    buttons[mode] = button;
    choice.append(button);
  }
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label', null, 'gain c');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: '0.12', step: '0.001', id: 'steepest-gain' });
  label.htmlFor = 'steepest-gain';
  slider.setAttribute('aria-label', 'Gain c of the level line');
  controls.append(play, label, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueC = stat('gain c of the line');
  const valueBest = stat('best gain in shape');
  const valuePi = stat('π(action 3) after it');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(plane.root, key, options, controls, stats, say);

  const state = { mode: 'kl', c: SHAPES.kl.cmax, found: { circle: true, kl: true } };
  let running = false;
  let paused = false; // stopped by Pause mid-sweep: Play resumes from there
  let phase = 0; // 0: the circle, 1: the ellipse
  let hold = 0;
  let clock = 0;
  let last = 0;

  function draw() {
    const shape = SHAPES[state.mode];
    if (Math.abs(state.c - shape.cmax) < 1e-9) state.found[state.mode] = true;
    plane.draw(state.mode, state.c, state.found);
    for (const [mode, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(mode === state.mode));
    slider.value = String(state.c);
    slider.setAttribute('aria-valuetext', `gain ${num(state.c)}`);
    valueC.textContent = num(state.c);
    valueBest.textContent = num(shape.cmax);
    valuePi.textContent = `${num(PI[2], 2)} → ${num(after(shape.best)[2], 2)}`;
    const touch = Math.abs(state.c - shape.cmax) < 1e-9;
    figure.classList.toggle('is-best', touch && state.mode === 'kl');
    let text;
    if (touch && state.mode === 'circle') text = `The line just touches the circle, at the step along g: measured by length in θ, the plain gradient is steepest. This step also has KL ${num(DELTA, 2)}, but it gains only ${num(shape.cmax)}, and it gives the best action little: π₃ rises to ${num(after(DP)[2], 2)}.`;
    else if (touch) text = `The line just touches the ellipse, at the step β F⁻¹g: the most gain, ${num(shape.cmax)}, for a KL of δ = ${DELTA}. Here g, in orange, is at a right angle to the ellipse: that is the Lagrange condition g = λ F d. π₃ rises to ${num(after(DN)[2], 2)}.`;
    else if (state.c > shape.cmax) text = `No step inside the ${shape.name} gains ${num(state.c)}: the line has left it.`;
    else text = `The thick part of the line is every step inside the ${shape.name} that gains exactly ${num(state.c)}. Move the line up: more gain, fewer such steps, until only one is left.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    paused = false;
    play.textContent = 'Play';
    draw();
  }
  function advance(to) {
    const top = SHAPES[state.mode].cmax;
    state.c = Math.min(to, top);
    if (state.c >= top) {
      draw();
      if (phase === 0) {
        phase = 1;
        hold = REST_MS;
        return 'next';
      }
      return 'done';
    }
    draw();
    return 'go';
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.max(0, Math.min(50, now - last));
    last = now;
    if (hold > 0) {
      hold -= dt;
      if (hold <= 0 && phase === 1 && state.mode === 'circle') { state.mode = 'kl'; state.c = 0; draw(); }
    } else if (reduce) {
      clock += dt;
      if (clock >= STEP_MS) {
        clock = 0;
        if (advance(state.c + SHAPES[state.mode].cmax / 5 + 1e-12) === 'done') return stop();
      }
    } else if (advance(state.c + dt * SPEED) === 'done') return stop();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) {
      stop();
      paused = true;
      play.textContent = 'Resume';
      return;
    }
    running = true;
    if (!paused) {
      phase = 0;
      hold = 0;
      clock = 0;
      state.mode = 'circle';
      state.c = 0;
      state.found = { circle: false, kl: false };
    }
    paused = false;
    play.textContent = 'Pause';
    draw();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    let c = Number(slider.value);
    for (const shape of Object.values(SHAPES)) if (Math.abs(c - shape.cmax) < SNAP) c = shape.cmax;
    state.c = c;
    stop();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="steepest"]')) mount(img);
