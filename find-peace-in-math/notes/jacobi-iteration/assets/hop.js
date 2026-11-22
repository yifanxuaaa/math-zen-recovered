// The moving version of hop.svg.
//
// Jacobi iteration on the example 3u + 2v = 2, 2u + 6v = -8, whose two lines
// cross at x* = (2, -2). Each step is built from both lines at once: from x_k,
// go across (keeping v) to the line solved for u, and up or down (keeping u) to
// the line solved for v; x_{k+1} takes its u from the first move and its v
// from the second. Below, the distance to x* on a log scale, against the line
// ρ(B)^k |e₀|. A switch swaps the rows: the same two lines, each now solved for
// the other unknown, and ρ(B) = √4.5 > 1. x₀ can be dragged. With reduced
// motion, Play becomes "Next step" and each step appears at once. Without
// JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const XS = [2, -2];
const ROWS = { given: [[3, 2, 2], [2, 6, -8]], swapped: [[2, 6, -8], [3, 2, 2]] }; // [a_i1, a_i2, b_i]
const STARTS = { given: [-2, -3.5], swapped: [2.3, -1.75] };
const STEPS = 10;
const GROW = 0.42; // the part of a step spent drawing the two moves
const MOVE = 0.78; // ... and by here the point has reached x_{k+1}; then a pause

// The frame of hop.svg: the plane with equal scales, the error plot below it.
const PBOX = [12, 34, 328, 226];
const UR = [-3.2, 5.2];
const SC = (PBOX[2] - PBOX[0]) / (UR[1] - UR[0]);
const VR = [-4.2, -4.2 + (PBOX[3] - PBOX[1]) / SC];
const X = (u) => PBOX[0] + (u - UR[0]) * SC;
const Y = (v) => PBOX[3] - (v - VR[0]) * SC;
const EBOX = [52, 266, 322, 344];
const LOG = [-3, 2];
const EX = (k) => EBOX[0] + (k / STEPS) * (EBOX[2] - EBOX[0]);
const EY = (l) => EBOX[3] - ((l - LOG[0]) / (LOG[1] - LOG[0])) * (EBOX[3] - EBOX[1]);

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
const f1 = (v) => v.toFixed(1);
const ease = (u) => u * u * (3 - 2 * u);
const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const eq = ([a, b, c]) => `${a}u + ${b}v = ${c}`.replace('-', '−');

// One Jacobi step: row 1 solved for u and row 2 for v, each with the other coordinate kept.
const across = (rows, x) => (rows[0][2] - rows[0][1] * x[1]) / rows[0][0];
const upDown = (rows, x) => (rows[1][2] - rows[1][0] * x[0]) / rows[1][1];
const step = (rows, x) => [across(rows, x), upDown(rows, x)];
const rho = (rows) => Math.sqrt(Math.abs((rows[0][1] * rows[1][0]) / (rows[0][0] * rows[1][1])));
const dist = (x) => Math.hypot(x[0] - XS[0], x[1] - XS[1]);

// A row's line across the plane, as two far points.
function lineOf([a, b, c]) {
  if (Math.abs(b) > Math.abs(a)) return [[UR[0] - 2, (c - a * (UR[0] - 2)) / b], [UR[1] + 2, (c - a * (UR[1] + 2)) / b]];
  return [[(c - b * (VR[0] - 2)) / a, VR[0] - 2], [(c - b * (VR[1] + 2)) / a, VR[1] + 2]];
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 372', role: 'img', 'aria-label': 'Two lines in the plane, one for each equation, crossing at the solution x*. The Jacobi iterates hop between them: across to one line for the new u, up or down to the other for the new v. Below, the distance to x* against the step on a log scale.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'hop-clip' });
  clip.append(svg('rect', { x: PBOX[0], y: PBOX[1], width: PBOX[2] - PBOX[0], height: PBOX[3] - PBOX[1] }));
  const eclip = svg('clipPath', { id: 'hop-eclip' });
  eclip.append(svg('rect', { x: EBOX[0], y: EBOX[1] - 4, width: EBOX[2] - EBOX[0] + 4, height: EBOX[3] - EBOX[1] + 8 }));
  defs.append(clip, eclip);

  const plane = svg('g', { 'clip-path': 'url(#hop-clip)' });
  const lineU = svg('line', { class: 'live-stroke live-rule' });
  const lineV = svg('line', { class: 'live-stroke live-blue' });
  const hops = svg('path', { class: 'live-stroke live-ink', 'stroke-width': '1.1', 'stroke-opacity': '0.55' });
  const moveU = svg('line', { class: 'live-stroke live-ink live-dash live-thin', 'stroke-opacity': '0.6' });
  const moveV = svg('line', { class: 'live-stroke live-ink live-dash live-thin', 'stroke-opacity': '0.6' });
  const joinU = svg('line', { class: 'live-level', 'stroke-dasharray': '2 3' });
  const joinV = svg('line', { class: 'live-level', 'stroke-dasharray': '2 3' });
  const hitU = svg('circle', { r: 3.5, class: 'live-stroke live-rule', style: 'fill: var(--color-figure)' });
  const hitV = svg('circle', { r: 3.5, class: 'live-stroke live-blue', style: 'fill: var(--color-figure)' });
  const pips = svg('g');
  const goal = svg('circle', { cx: f1(X(XS[0])), cy: f1(Y(XS[1])), r: 3.5, class: 'live-mark is-max' });
  const start = svg('circle', { r: 5.5, class: 'live-mark' });
  const dot = svg('circle', { r: 5, class: 'live-dot' });
  plane.append(lineU, lineV, hops, joinU, joinV, moveU, moveV, hitU, hitV, pips, goal, start, dot);
  const strong = 'font-weight: 600';
  const nameU = svg('text', { class: 'live-name live-rule', style: strong });
  const nameV = svg('text', { class: 'live-name live-blue', style: strong });
  const name0 = svg('text', { class: 'live-name', style: `fill: var(--color-ink); ${strong}` }, 'x₀');
  const nameS = svg('text', { x: f1(X(XS[0]) + 10), y: f1(Y(XS[1]) + 16), class: 'live-name', style: `fill: var(--color-ink); ${strong}` }, 'x*');
  const handle = svg('circle', { r: 22, class: 'live-handle' });
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });

  // The error plot: grid, labels, the reference line ρ(B)^k |e₀| and the dots so far.
  const plot = svg('g');
  for (let l = LOG[0]; l <= LOG[1]; l += 1) plot.append(svg('line', { x1: EBOX[0], x2: EBOX[2], y1: f1(EY(l)), y2: f1(EY(l)), class: 'live-level' }));
  for (const [l, text] of [[2, '10²'], [0, '1'], [-2, '10⁻²']]) plot.append(svg('text', { x: EBOX[0] - 7, y: f1(EY(l) + 4), 'text-anchor': 'end' }, text));
  for (let k = 0; k <= STEPS; k += 2) plot.append(svg('text', { x: f1(EX(k)), y: EBOX[3] + 15, 'text-anchor': 'middle' }, String(k)));
  plot.append(svg('text', { x: EBOX[2], y: EBOX[3] + 28, 'text-anchor': 'end' }, 'step k'));
  plot.append(svg('text', { x: 12, y: EBOX[1] - 12, class: 'live-title' }, 'distance to x*, log scale'));
  const reference = svg('line', { class: 'live-stroke live-goal live-dash live-thin' });
  const trace = svg('path', { class: 'live-stroke live-ink', 'stroke-width': '1.2' });
  const marks = svg('g');
  const plotted = svg('g', { 'clip-path': 'url(#hop-eclip)' });
  plotted.append(reference, trace, marks);
  const nameRef = svg('text', { class: 'live-name live-goal', 'text-anchor': 'end', style: strong });
  plot.append(plotted, nameRef);

  view.append(defs, svg('rect', { x: PBOX[0], y: PBOX[1], width: PBOX[2] - PBOX[0], height: PBOX[3] - PBOX[1], class: 'live-level' }), plane, nameU, nameV, name0, nameS, handle, title, plot);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-rule', 'line solved for u'], ['live-blue', 'line solved for v'], ['live-goal live-dash', 'ρ(B)ᵏ |e₀|']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  controls.append(play);

  let mode = 'given';
  const options = html('div', 'live-options');
  const group = html('div', 'live-choice');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Which row is solved for which unknown');
  group.append(html('span', null, 'Rows'));
  const choices = [['given', 'as given'], ['swapped', 'swapped']].map(([value, text]) => {
    const button = html('button', null, text);
    button.type = 'button';
    button.addEventListener('click', () => {
      if (mode === value) return;
      mode = value;
      x0 = STARTS[mode].slice();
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
  const valueK = stat('step k');
  const valueE = stat('distance to x*');
  const valueR = stat('ρ(B)');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  let x0 = STARTS.given.slice();
  let rows = ROWS.given;
  let xs = [];
  let position = 0;
  let running = false;
  let last = 0;

  function rebuild() {
    rows = ROWS[mode];
    xs = [x0];
    for (let k = 0; k < STEPS; k += 1) xs.push(step(rows, xs[k]));
    position = 0;
    for (const [value, button] of choices) button.setAttribute('aria-pressed', String(mode === value));
    const [u0, u1] = lineOf(rows[0]);
    const [v0, v1] = lineOf(rows[1]);
    set(lineU, { x1: f1(X(u0[0])), y1: f1(Y(u0[1])), x2: f1(X(u1[0])), y2: f1(Y(u1[1])) });
    set(lineV, { x1: f1(X(v0[0])), y1: f1(Y(v0[1])), x2: f1(X(v1[0])), y2: f1(Y(v1[1])) });
    // Each line's name: the steep line's near its top, the shallow line's at the left.
    const steep = (row) => Math.abs(row[1]) < Math.abs(row[0]);
    const place = (node, row) => {
      node.textContent = `${eq(row)}, for ${row === rows[0] ? 'u' : 'v'}`;
      if (steep(row)) set(node, { x: f1(X((row[2] - row[1] * 0.45) / row[0]) + 6), y: f1(Y(0.45) + 4), 'text-anchor': 'start' });
      else set(node, { x: f1(X(-3.1)), y: f1(Y((row[2] - row[0] * -3.1) / row[1]) - 9), 'text-anchor': 'start' });
    };
    place(nameU, rows[0]);
    place(nameV, rows[1]);
    const r = rho(rows);
    const e0 = dist(x0);
    const l0 = Math.log10(e0);
    set(reference, { x1: f1(EX(0)), y1: f1(EY(l0)), x2: f1(EX(STEPS)), y2: f1(EY(l0 + STEPS * Math.log10(r))) });
    nameRef.textContent = `ρ(B)ᵏ |e₀|, ρ(B) = ${r.toFixed(2)}`;
    set(nameRef, { x: EBOX[2] - 4, y: r < 1 ? EBOX[1] + 14 : EBOX[3] - 8 });
    title.textContent = mode === 'given' ? 'Rows as given' : 'Rows swapped';
    valueR.textContent = r.toFixed(2);
    set(start, { cx: f1(X(x0[0])), cy: f1(Y(x0[1])) });
    set(handle, { cx: f1(X(x0[0])), cy: f1(Y(x0[1])) });
    set(name0, { x: f1(X(x0[0]) + (x0[0] < XS[0] ? -9 : 9)), y: f1(Y(x0[1]) + (x0[1] < XS[1] ? 16 : -6)), 'text-anchor': x0[0] < XS[0] ? 'end' : 'start' });
  }

  const inside = (p) => p[0] > UR[0] - 0.5 && p[0] < UR[1] + 0.5 && p[1] > VR[0] - 0.5 && p[1] < VR[1] + 0.5;

  function draw() {
    const k = position <= 0 ? -1 : Math.min(STEPS - 1, Math.ceil(position) - 1); // the step under way
    const u = k < 0 ? 0 : position - k;
    const from = xs[Math.max(0, k)];
    const to = k < 0 ? from : xs[k + 1];
    const grow = k < 0 ? 0 : ease(Math.min(1, u / GROW));
    const move = k < 0 || u <= GROW ? 0 : ease(Math.min(1, (u - GROW) / (MOVE - GROW)));
    const here = [from[0] + move * (to[0] - from[0]), from[1] + move * (to[1] - from[1])];
    const arrived = k >= 0 && u >= MOVE;

    // The two moves of this step, then the lines that join them at x_{k+1}.
    const showMoves = k >= 0;
    for (const node of [moveU, moveV, hitU, hitV]) node.style.display = showMoves ? '' : 'none';
    for (const node of [joinU, joinV]) node.style.display = showMoves && u > GROW ? '' : 'none';
    if (showMoves) {
      const hu = [to[0], from[1]];
      const hv = [from[0], to[1]];
      set(moveU, { x1: f1(X(from[0])), y1: f1(Y(from[1])), x2: f1(X(from[0] + grow * (hu[0] - from[0]))), y2: f1(Y(from[1])) });
      set(moveV, { x1: f1(X(from[0])), y1: f1(Y(from[1])), x2: f1(X(from[0])), y2: f1(Y(from[1] + grow * (hv[1] - from[1]))) });
      set(hitU, { cx: f1(X(hu[0])), cy: f1(Y(hu[1])), opacity: grow >= 1 ? 1 : 0 });
      set(hitV, { cx: f1(X(hv[0])), cy: f1(Y(hv[1])), opacity: grow >= 1 ? 1 : 0 });
      set(joinU, { x1: f1(X(hu[0])), y1: f1(Y(hu[1])), x2: f1(X(to[0])), y2: f1(Y(to[1])) });
      set(joinV, { x1: f1(X(hv[0])), y1: f1(Y(hv[1])), x2: f1(X(to[0])), y2: f1(Y(to[1])) });
    }
    const done = Math.max(0, k + (arrived ? 1 : 0)); // iterates reached
    const visited = xs.slice(0, done + 1);
    hops.setAttribute('d', `M${visited.map((p) => `${f1(X(p[0]))} ${f1(Y(p[1]))}`).join('L')}`);
    pips.replaceChildren(...visited.slice(1).map((p, n) => svg('circle', { cx: f1(X(p[0])), cy: f1(Y(p[1])), r: n < 3 ? 3.5 : 2.5, class: 'live-mark', style: 'fill: var(--color-ink)' })));
    set(dot, { cx: f1(X(here[0])), cy: f1(Y(here[1])) });
    dot.style.display = inside(here) ? '' : 'none';

    // The error plot up to the iterate reached.
    const errs = visited.map(dist);
    trace.setAttribute('d', `M${errs.map((e, n) => `${f1(EX(n))} ${f1(EY(Math.log10(e)))}`).join('L')}`);
    // A distance above the top of the plot gets no dot, as in hop.svg: a dot pinned to the edge would read as 10².
    marks.replaceChildren(...errs.flatMap((e, n) => (Math.log10(e) > LOG[1] + 0.05 ? [] : [svg('circle', { cx: f1(EX(n)), cy: f1(EY(Math.log10(e))), r: 3, class: 'live-mark', style: 'fill: var(--color-ink)' })])));

    valueK.textContent = String(done);
    const e = errs[errs.length - 1];
    valueE.textContent = e >= 100 ? e.toFixed(0) : e >= 0.01 ? e.toFixed(2) : e.toPrecision(2);
    const finished = position >= STEPS;
    figure.classList.toggle('is-best', finished && mode === 'given');

    let text;
    const r = rho(rows);
    if (k < 0) {
      text = mode === 'given'
        ? `Row 1 is solved for u (rust), row 2 for v (blue). ρ(B) = ${r.toFixed(2)} < 1, so the error shrinks. Press Play, or drag x₀.`
        : `The same two lines, but row 1 is now 2u + 6v = −8, solved for u, and row 2 is 3u + 2v = 2, solved for v. ρ(B) = ${r.toFixed(2)} > 1. Press Play.`;
    } else if (finished) {
      text = mode === 'given'
        ? `After ${STEPS} steps the distance to x* is ${valueE.textContent}. Every two steps it shrinks by exactly ρ(B)² = 2/9.`
        : `After ${STEPS} steps the distance is ${valueE.textContent}: every two steps it grows by ρ(B)² = 4.5, and the iterates have left the picture long ago.`;
    } else if (!arrived) {
      text = `Step ${k + 1}: across to the rust line for the new u, ${to[1] > from[1] ? 'up' : 'down'} to the blue line for the new v.`;
    } else {
      const ratio = dist(to) / dist(from);
      text = inside(to)
        ? `x${sub(k + 1)} takes its u from the rust line and its v from the blue line. Its distance to x* is ${ratio.toFixed(2)} times the last one.`
        : `x${sub(k + 1)} is off the picture, ${ratio.toFixed(2)} times as far from x* as x${sub(k)}.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= STEPS) play.textContent = 'Play again';
    else if (reduced() && position > 0) play.textContent = 'Next step';
    else play.textContent = 'Play';
  }
  function stop() {
    running = false;
    caption();
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.max(0, Math.min(50, now - last));
    last = now;
    position = Math.min(STEPS, position + dt / 1700);
    if (position >= STEPS) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= STEPS) position = 0;
    if (reduced()) {
      position = Math.min(STEPS, Math.floor(position + 1e-9) + 1);
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(frame);
  });

  function follow(event) {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
    const px = Math.min(PBOX[2] - 6, Math.max(PBOX[0] + 6, at.x));
    const py = Math.min(PBOX[3] - 6, Math.max(PBOX[1] + 6, at.y));
    x0 = [UR[0] + (px - PBOX[0]) / SC, VR[0] + (PBOX[3] - py) / SC];
    if (dist(x0) < 0.05) x0 = [XS[0] + 0.05, XS[1]];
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

for (const img of document.querySelectorAll('img[data-live="hop"]')) mount(img);
