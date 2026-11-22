// The moving version of convex.svg and concave.svg.
//
// Three points sit on a curve, each with a weight: a random variable X that
// takes three values. Their centre of mass (the ring) is at E[X] across and
// E[φ(X)] up. On a convex curve it is always above the curve point at E[X];
// on log x, which bends the other way, it is always below. The dashed line is
// the tangent at the mean, which the proof uses. Drag the points along the
// curve, change the weights, or press Play to let them wander. With reduced
// motion, Play steps through a few arrangements instead. Without JavaScript the
// two plain pictures stay.
const NS = 'http://www.w3.org/2000/svg';
const BOX = [34, 40, 322, 236];
const CURVES = {
  convex: {
    label: 'x²', f: (x) => x * x, df: (x) => 2 * x, xr: [-2.3, 2.3], yr: [-1, 4.6], base: -0.85, ticks: [-2, -1, 0, 1, 2], yaxis: null,
    reach: [-2.1, 2.1], start: [-1.5, 0.5, 2], weights: [50, 25, 25],
    title: 'φ(x) = x²: the centre of mass is above', top: 'E[φ(X)]', low: 'φ(E[X])',
  },
  concave: {
    label: 'log x', f: Math.log, df: (x) => 1 / x, xr: [0, 4.8], yr: [-1.6, 1.9], base: 0, ticks: [1, 2, 3, 4], yaxis: 0,
    reach: [0.25, 4.6], start: [0.5, 1.5, 4], weights: [25, 25, 50],
    title: 'ψ(x) = log x: the centre of mass is below', top: 'log E[X]', low: 'E[log X]',
  },
};
// Arrangements for Play with reduced motion, as fractions of the reach and weights.
const STEPS = [
  [[0.1, 0.62, 0.95], [50, 25, 25]],
  [[0.35, 0.5, 0.62], [30, 40, 30]],
  [[0.05, 0.5, 0.95], [45, 10, 45]],
  [[0.2, 0.7, 0.9], [0, 100, 0]],
];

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
const num = (v) => v.toFixed(2).replace('-', '−');
const halo = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 280', role: 'img', 'aria-label': 'Three weighted points on a curve, their centre of mass drawn as a ring, the point of the curve at the mean, and the tangent there.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'convex-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  defs.append(clip);
  const frame = svg('g'); // axes and ticks, redrawn when the curve changes
  const field = svg('g', { 'clip-path': 'url(#convex-clip)' });
  const hull = field.appendChild(svg('path', { style: 'fill: var(--color-plot-goal); fill-opacity: 0.08; stroke: var(--color-plot-goal); stroke-opacity: 0.35; stroke-width: 1' }));
  const curve = field.appendChild(svg('path', { class: 'live-stroke live-goal' }));
  const tangent = field.appendChild(svg('line', { class: 'live-stroke live-rule live-dash', style: 'stroke-width: 1.6' }));
  const drop = svg('line', { class: 'live-stroke live-dash', style: 'stroke: var(--color-muted); stroke-width: 1.3' });
  const gap = svg('line', { class: 'live-stroke live-ink', style: 'stroke-width: 1.6' });
  const dots = [0, 1, 2].map(() => svg('circle', { style: 'fill: var(--color-plot-goal); stroke: var(--color-ink); stroke-width: 1.5' }));
  const weights = [0, 1, 2].map(() => svg('text', { 'text-anchor': 'middle', style: `fill: var(--color-plot-goal); font-weight: 600; ${halo}` }));
  const handles = [0, 1, 2].map(() => svg('circle', { r: 20, class: 'live-handle' }));
  const foot = svg('circle', { r: 3.5, style: 'fill: var(--color-plot-goal); stroke: var(--color-ink); stroke-width: 1.5' });
  const ring = svg('circle', { r: 6, class: 'live-dot', style: 'stroke-width: 2' });
  const nameTop = svg('text', { style: `fill: var(--color-ink); font-weight: 600; ${halo}` });
  const nameLow = svg('text', { style: `fill: var(--color-ink); font-weight: 600; ${halo}` });
  const nameMean = svg('text', { 'text-anchor': 'middle', style: 'fill: var(--color-ink)' }, 'E[X]');
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(defs, frame, field, drop, gap, ...dots, foot, ring, ...weights, nameTop, nameLow, nameMean, ...handles, title);
  figure.append(view);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'the curve and the weighted points'], ['live-rule live-dash', 'tangent at the mean']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }
  const ringItem = html('li');
  const pip = html('i', 'live-pip');
  ringItem.append(pip, 'centre of mass');
  key.append(ringItem);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Curve'));
  const buttons = Object.entries(CURVES).map(([id, c]) => {
    const b = html('button', null, c.label);
    b.type = 'button';
    b.dataset.curve = id;
    choice.append(b);
    return b;
  });
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  controls.append(play);
  const sliders = html('div');
  sliders.style.cssText = 'display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 var(--space-sm); flex: 1 1 100%; min-width: 0';
  const ranges = ['left', 'middle', 'right'].map((where) => {
    const label = html('label');
    label.style.cssText = 'display: flex; flex-direction: column; font-size: var(--text-xs); min-width: 0';
    const caption = html('span', null, `weight, ${where}`);
    const range = html('input');
    Object.assign(range, { type: 'range', min: '0', max: '100', step: '1' });
    range.style.cssText = 'flex: none; width: 100%; min-width: 0; height: 28px';
    label.append(caption, range);
    sliders.append(label);
    return range;
  });
  controls.append(sliders);

  const stats = html('dl', 'live-stats');
  const stat = () => {
    const row = html('div');
    const name = html('dt');
    const value = html('dd');
    row.append(name, value);
    stats.append(row);
    return [name, value];
  };
  const [nameA, valueA] = stat();
  const [nameB, valueB] = stat();
  const [nameC, valueC] = stat();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  let id = 'convex';
  let xs = [...CURVES.convex.start];
  let raw = [...CURVES.convex.weights];
  let running = false;
  let clock = 0;
  let last = 0;
  let step = 0;

  const scale = () => {
    const c = CURVES[id];
    return {
      X: (x) => BOX[0] + ((x - c.xr[0]) / (c.xr[1] - c.xr[0])) * (BOX[2] - BOX[0]),
      Y: (y) => BOX[3] - ((y - c.yr[0]) / (c.yr[1] - c.yr[0])) * (BOX[3] - BOX[1]),
      x: (px) => c.xr[0] + ((px - BOX[0]) / (BOX[2] - BOX[0])) * (c.xr[1] - c.xr[0]),
    };
  };

  function drawFrame() {
    const c = CURVES[id];
    const { X, Y } = scale();
    frame.replaceChildren();
    const y = Y(c.base);
    frame.append(svg('line', { x1: BOX[0], y1: y, x2: BOX[2], y2: y, class: 'live-axis', style: 'stroke-width: 1' }));
    for (const t of c.ticks) {
      frame.append(svg('line', { x1: X(t), y1: y, x2: X(t), y2: y + 4, class: 'live-axis', style: 'stroke-width: 1' }));
      frame.append(svg('text', { x: X(t), y: y + 16, 'text-anchor': 'middle' }, String(t).replace('-', '−')));
    }
    if (c.yaxis != null) frame.append(svg('line', { x1: X(c.yaxis), y1: BOX[1], x2: X(c.yaxis), y2: BOX[3], class: 'live-axis', style: 'stroke-width: 1' }));
    const lo = c.yaxis != null ? 0.08 : c.xr[0];
    const pts = Array.from({ length: 241 }, (_, i) => lo + ((c.xr[1] - lo) * i) / 240);
    curve.setAttribute('d', `M${pts.map((x) => `${X(x).toFixed(1)} ${Y(c.f(x)).toFixed(1)}`).join('L')}`);
    title.textContent = c.title;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.curve === id));
  }

  function draw() {
    const c = CURVES[id];
    const { X, Y } = scale();
    const total = raw.reduce((a, b) => a + b, 0);
    const w = total > 0 ? raw.map((r) => r / total) : [1 / 3, 1 / 3, 1 / 3];
    const mean = w.reduce((s, wi, i) => s + wi * xs[i], 0);
    const height = w.reduce((s, wi, i) => s + wi * c.f(xs[i]), 0);
    const at = c.f(mean);
    const slope = c.df(mean);
    // The shape the points span: a point without weight is hidden, and left out.
    hull.setAttribute('d', `M${xs.filter((x, i) => w[i] > 0.001).map((x) => `${X(x).toFixed(1)} ${Y(c.f(x)).toFixed(1)}`).join('L')}Z`);
    set(tangent, { x1: X(c.xr[0]), y1: Y(at + slope * (c.xr[0] - mean)), x2: X(c.xr[1]), y2: Y(at + slope * (c.xr[1] - mean)) });
    xs.forEach((x, i) => {
      const [px, py] = [X(x), Y(c.f(x))];
      set(dots[i], { cx: px.toFixed(1), cy: py.toFixed(1), r: (3 + 10 * Math.sqrt(w[i])).toFixed(1) });
      dots[i].style.display = w[i] > 0.001 ? '' : 'none';
      set(handles[i], { cx: px.toFixed(1), cy: py.toFixed(1) });
      // Weight labels above the points. On the log curve the left one sits a
      // little to the left, clear of the steep part; the others a little to the
      // right, clear of the name of log E[X], which sits left of the mean.
      set(weights[i], { x: (px + (id === 'convex' ? 0 : i === 0 ? -14 : 14)).toFixed(1), y: (py - 15).toFixed(1) });
      weights[i].textContent = w[i].toFixed(2);
      weights[i].style.display = w[i] > 0.001 ? '' : 'none';
    });
    const mx = X(mean);
    set(foot, { cx: mx.toFixed(1), cy: Y(at).toFixed(1) });
    set(ring, { cx: mx.toFixed(1), cy: Y(height).toFixed(1) });
    set(gap, { x1: mx, y1: Y(at), x2: mx, y2: Y(height) });
    set(drop, { x1: mx, y1: Y(c.base), x2: mx, y2: Y(Math.min(at, height)) });
    set(nameMean, { x: mx.toFixed(1), y: Y(c.base) + 30 });
    // The two names, short (the values are in the numbers below): on the bowl, the ring's name to one side and the curve
    // point's to the other; under the log curve, the curve point's name above
    // to the left and the ring's below to the right, where the space is empty.
    // A name that would leave the box changes side.
    const [up, down] = id === 'convex' ? [height, at] : [at, height];
    const place = (node, y, side, text) => {
      node.textContent = text;
      const wide = 7 * text.length;
      let s = side;
      if (s > 0 && mx + 12 + wide > BOX[2] + 12) s = -1;
      if (s < 0 && mx - 12 - wide < 4) s = 1;
      set(node, { x: (mx + 12 * s).toFixed(1), y: y.toFixed(1), 'text-anchor': s > 0 ? 'start' : 'end' });
    };
    if (id === 'convex') {
      const side = mx < 200 ? 1 : -1;
      place(nameTop, Y(up) + 4, side, c.top);
      place(nameLow, Y(down) - 8, -side, c.low);
    } else {
      place(nameTop, Y(up) - 10, -1, c.top);
      place(nameLow, Y(down) + 16, 1, c.low);
    }

    nameA.textContent = 'E[X]';
    valueA.textContent = num(mean);
    nameB.textContent = id === 'convex' ? 'φ(E[X])' : 'log E[X]';
    valueB.textContent = num(at);
    nameC.textContent = id === 'convex' ? 'E[φ(X)]' : 'E[log X]';
    valueC.textContent = num(height);
    ranges.forEach((range, i) => {
      range.value = String(Math.round(raw[i]));
      range.setAttribute('aria-valuetext', `weight ${w[i].toFixed(2)}`);
    });

    const size = Math.abs(height - at);
    const equal = size < 0.005;
    figure.classList.toggle('is-best', equal);
    let text;
    if (equal) text = `The gap is zero: all the weight sits at one place, x = ${num(mean)}, so X is a constant. That is the only way to get equality on a curve with no straight piece.`;
    else if (id === 'convex') text = `The centre of mass is ${size.toFixed(2)} above the curve: E[φ(X)] − φ(E[X]) = ${num(height)} − ${num(at)}. Every point is above the dashed tangent, so their centre is too.`;
    else text = `The centre of mass is ${size.toFixed(2)} below the curve: log E[X] − E[log X] = ${num(at)} − ${num(height)}. The log of the average is the larger side.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
  }
  // Play: each point swings within its own part of the curve, so they never
  // pile up, and each weight rises and falls between 0.15 and 0.85 of its
  // slider. The first half second glides from where things are now.
  const ZONES = [[0, 0.25], [0.375, 0.625], [0.75, 1]]; // apart, so neither the points nor their labels overlap
  const path = () => {
    const [lo, hi] = CURVES[id].reach;
    return {
      x: ZONES.map(([a, b], i) => lo + (hi - lo) * (a + (b - a) * (0.5 + 0.5 * Math.sin(clock * [0.55, 0.8, 0.43][i] + [3.6, 0.4, 1.7][i])))),
      w: [0, 1, 2].map((i) => 50 + 35 * Math.sin(clock * [0.7, 0.5, 0.9][i] + [0.3, 2.2, 4.1][i])),
    };
  };
  let from = null;
  function wander(now) {
    if (!running || !figure.isConnected) return;
    clock += Math.max(0, Math.min(50, now - last)) / 1000;
    last = now;
    const to = path();
    const k = Math.min(1, clock / 0.5);
    xs = to.x.map((x, i) => from.x[i] + (x - from.x[i]) * k);
    raw = to.w.map((w, i) => from.w[i] + (w - from.w[i]) * k);
    draw();
    requestAnimationFrame(wander);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (reduce) {
      const [lo, hi] = CURVES[id].reach;
      const [where, wts] = STEPS[step % STEPS.length];
      step += 1;
      xs = where.map((u) => lo + u * (hi - lo));
      raw = [...wts];
      return draw();
    }
    from = { x: [...xs], w: [...raw] };
    clock = 0;
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(wander);
  });
  ranges.forEach((range, i) => range.addEventListener('input', () => {
    stop();
    raw[i] = Number(range.value);
    draw();
  }));
  for (const b of buttons) {
    b.addEventListener('click', () => {
      stop();
      id = b.dataset.curve;
      xs = [...CURVES[id].start];
      raw = [...CURVES[id].weights];
      drawFrame();
      draw();
    });
  }
  handles.forEach((handle, i) => {
    const follow = (event) => {
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
      const [lo, hi] = CURVES[id].reach;
      xs[i] = Math.max(lo, Math.min(hi, scale().x(p.x)));
      draw();
    };
    handle.addEventListener('pointerdown', (event) => {
      stop();
      handle.setPointerCapture(event.pointerId);
      figure.classList.add('is-dragging');
      follow(event);
    });
    handle.addEventListener('pointermove', (event) => { if (handle.hasPointerCapture(event.pointerId)) follow(event); });
    const release = () => figure.classList.remove('is-dragging');
    handle.addEventListener('pointerup', release);
    handle.addEventListener('pointercancel', release);
  });

  drawFrame();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="convex"]')) mount(img);
