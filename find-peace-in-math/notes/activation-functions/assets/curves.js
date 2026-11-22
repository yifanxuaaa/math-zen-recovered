// The moving version of curves.svg.
//
// Sigmoid, tanh and ReLU on one axis, and their slopes in a panel under them.
// A switch picks one of the three; the other two stay faint. A point walks
// along x (slider, or Play to sweep from left to right): on the curve it
// carries the tangent, and in the lower panel it reads off the slope, which is
// what a gradient is multiplied by when it passes back through the unit.
// Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 312;
const TOP = [34, 34, 326, 176]; // left, top, right, bottom
const BOT = [34, 214, 326, 292];
const XR = [-4.5, 4.5];
const TOP_Y = [-1.3, 2.3];
const BOT_Y = [-0.08, 1.12];
const SWEEP_MS = 6000;
const STEP_MS = 450; // with reduced motion: one step of 0.5 at a time

const sig = (x) => 1 / (1 + Math.exp(-x));
const FUNCS = {
  sigmoid: {
    label: 'sigmoid', name: 'σ', colour: 'goal',
    f: sig, df: (x) => sig(x) * (1 - sig(x)),
  },
  tanh: {
    label: 'tanh', name: 'tanh', colour: 'blue',
    f: Math.tanh, df: (x) => 1 - Math.tanh(x) ** 2,
  },
  relu: {
    label: 'ReLU', name: 'ReLU', colour: 'rule',
    f: (x) => Math.max(0, x), df: (x) => (x > 0 ? 1 : 0),
  },
};
const COLOUR = { goal: 'var(--color-plot-goal)', blue: 'var(--color-plot-blue)', rule: 'var(--color-plot-rule)' };

const svg = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value); };
const HALO = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round;';
const halo = (node) => { node.style.cssText = HALO; return node; };
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const minus = (s) => String(s).replace(/-/g, '−');
const num = (v, d = 2) => minus(v.toFixed(d));
const pct = (v) => (v >= 0.995 ? 'all' : v < 0.005 ? (v === 0 ? 'none' : 'under 1%') : `${Math.round(v * 100)}%`);

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Sigmoid, tanh and ReLU, and their slopes in a panel underneath, with a point at a chosen x on the selected function and its tangent there.' });
  const X = (x) => TOP[0] + ((x - XR[0]) / (XR[1] - XR[0])) * (TOP[2] - TOP[0]);
  const Yt = (y) => TOP[3] - ((y - TOP_Y[0]) / (TOP_Y[1] - TOP_Y[0])) * (TOP[3] - TOP[1]);
  const Yb = (y) => BOT[3] - ((y - BOT_Y[0]) / (BOT_Y[1] - BOT_Y[0])) * (BOT[3] - BOT[1]);

  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'curves-clip' });
  clip.append(svg('rect', { x: TOP[0], y: TOP[1], width: TOP[2] - TOP[0], height: TOP[3] - TOP[1] }));
  defs.append(clip);

  // Axes and ticks, drawn once.
  const axes = svg('g');
  const ticks = svg('g');
  for (const [box, Y] of [[TOP, Yt], [BOT, Yb]]) {
    axes.append(svg('line', { x1: box[0], y1: Y(0), x2: box[2], y2: Y(0), class: 'live-axis' }));
    axes.append(svg('line', { x1: X(0), y1: box[1], x2: X(0), y2: box[3], class: 'live-axis' }));
    for (const t of [-4, -2, 2, 4]) {
      axes.append(svg('line', { x1: X(t), y1: Y(0), x2: X(t), y2: Y(0) + 4, class: 'live-axis' }));
      ticks.append(halo(svg('text', { x: X(t), y: Y(0) + 16, 'text-anchor': 'middle' }, minus(t))));
    }
  }
  for (const t of [-1, 1, 2]) {
    axes.append(svg('line', { x1: X(0) - 4, y1: Yt(t), x2: X(0), y2: Yt(t), class: 'live-axis' }));
    ticks.append(halo(svg('text', { x: X(0) - 7, y: Yt(t) + 4, 'text-anchor': 'end' }, minus(t))));
  }
  axes.append(svg('line', { x1: X(0) - 4, y1: Yb(1), x2: X(0), y2: Yb(1), class: 'live-axis' }));
  ticks.append(halo(svg('text', { x: X(0) - 7, y: Yb(1) + 4, 'text-anchor': 'end' }, '1')));
  axes.append(svg('line', { x1: BOT[0], y1: Yb(0.25), x2: BOT[2], y2: Yb(0.25), class: 'live-axis live-dash', 'stroke-width': 1, style: 'stroke-dasharray: 3 4' }));
  ticks.append(svg('text', { x: BOT[2], y: Yb(0.25) - 5, 'text-anchor': 'end' }, '¼'));
  ticks.append(svg('text', { x: BOT[0], y: BOT[1] - 10, class: 'live-name', style: 'fill: var(--color-ink)' }, 'their slopes'));

  // One curve and one slope curve per function.
  const sample = (g) => {
    let d = '';
    for (let i = 0; i <= 360; i += 1) {
      const x = XR[0] + ((XR[1] - XR[0]) * i) / 360;
      d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${g(x).toFixed(1)}`;
    }
    return d;
  };
  const curves = svg('g', { 'clip-path': 'url(#curves-clip)' });
  const slopes = svg('g');
  const paths = {};
  for (const [id, fn] of Object.entries(FUNCS)) {
    const top = svg('path', { class: `live-stroke live-${fn.colour}`, d: sample((x) => Yt(fn.f(x))) });
    const bot = svg('path', {
      class: `live-stroke live-${fn.colour}`,
      d: id === 'relu' // the slope of ReLU jumps at 0: two pieces
        ? `M${X(XR[0])} ${Yb(0)}L${X(0)} ${Yb(0)}M${X(0)} ${Yb(1)}L${X(XR[1])} ${Yb(1)}`
        : sample((x) => Yb(fn.df(x))),
    });
    curves.append(top);
    slopes.append(bot);
    paths[id] = [top, bot];
  }

  // The walking point: a guide across both panels, the tangent, two dots.
  const guide = svg('line', { y1: TOP[1], y2: BOT[3], class: 'live-axis live-dash', 'stroke-width': 1, style: 'stroke: var(--color-rule)' });
  const tangent = svg('line', { class: 'live-stroke live-ink live-dash', 'stroke-width': 1.6 });
  const tangentClip = svg('g', { 'clip-path': 'url(#curves-clip)' });
  tangentClip.append(tangent);
  const dotTop = svg('circle', { r: 5, class: 'live-dot' });
  const dotBot = svg('circle', { r: 5, class: 'live-dot' });
  const slopeText = halo(svg('text', { class: 'live-name' }));
  const title = svg('text', { x: 12, y: 20, class: 'live-title' }, 'Three activations and their slopes');
  view.append(defs, guide, axes, curves, slopes, ticks, tangentClip, dotTop, dotBot, slopeText, title);

  const key = html('ul', 'live-key');
  for (const fn of Object.values(FUNCS)) {
    const item = html('li');
    item.append(html('i', `live-${fn.colour}`), fn.label);
    key.append(item);
  }
  const tanKey = html('li');
  tanKey.append(html('i', 'live-ink live-dash'), 'tangent');
  key.append(tanKey);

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
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: String(XR[0]), max: String(XR[1]), step: '0.05', value: '-3' });
  slider.setAttribute('aria-label', 'The input x');
  controls.append(play, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueX = stat('input x');
  const valueF = stat('output');
  const valueD = stat('slope');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, options, controls, stats, say);

  let id = 'sigmoid';
  let x = -3;
  let running = false;
  let last = 0;
  let clock = 0;

  function sentence() {
    const fn = FUNCS[id];
    const d = fn.df(x);
    const share = `A gradient passing back through this unit keeps ${pct(d)} of its size.`;
    if (id === 'sigmoid') {
      if (Math.abs(x) < 0.3) return `Near 0 the sigmoid is as steep as it gets, and that is only ¼. ${share}`;
      if (Math.abs(x) > 2.5) return `Out here the sigmoid is flat, close to ${x > 0 ? 1 : 0}: it is saturated. ${share}`;
      return `The slope is σ(1 − σ) = ${num(fn.f(x))} × ${num(1 - fn.f(x))}. ${share}`;
    }
    if (id === 'tanh') {
      if (Math.abs(x) < 0.3) return `Near 0, tanh x ≈ x: slope close to 1, four times the sigmoid's best. ${share}`;
      if (Math.abs(x) > 2) return `Out here tanh is flat, close to ${x > 0 ? 1 : '−1'}: it saturates, even faster than the sigmoid. ${share}`;
      return `The slope is 1 − tanh² = 1 − ${num(fn.f(x))}². ${share}`;
    }
    if (x > 0) return 'For a positive input ReLU is the line y = x: slope exactly 1. A gradient passes back whole, however large x is.';
    return 'For a negative input ReLU outputs 0 with slope 0: nothing passes back. A unit whose input is negative for every example never learns again: it is dead.';
  }

  function draw() {
    const fn = FUNCS[id];
    const y = fn.f(x);
    const d = fn.df(x);
    set(guide, { x1: X(x), x2: X(x) });
    set(tangent, { x1: X(x - 1.6), y1: Yt(y - 1.6 * d), x2: X(x + 1.6), y2: Yt(y + 1.6 * d) });
    set(dotTop, { cx: X(x), cy: Yt(y) });
    dotTop.style.display = y > TOP_Y[1] ? 'none' : ''; // ReLU leaves the panel at the top
    set(dotBot, { cx: X(x), cy: Yb(d) });
    const right = x < 2.2;
    set(slopeText, { x: X(x) + (right ? 9 : -9), y: Yb(d) - 8, 'text-anchor': right ? 'start' : 'end' });
    slopeText.textContent = `slope ${d < 0.001 && d > 0 ? d.toExponential(0) : num(d, 3).replace(/0+$/, '').replace(/\.$/, '')}`;
    slopeText.style.fill = COLOUR[fn.colour];
    valueX.textContent = num(x);
    valueF.textContent = num(y, 3);
    valueD.textContent = d > 0 && d < 0.001 ? d.toExponential(1).replace('-', '−') : num(d, 3);
    slider.value = String(x);
    slider.setAttribute('aria-valuetext', `x = ${num(x)}`);
    const text = sentence();
    if (say.textContent !== text) say.textContent = text;
  }

  function choose(next) {
    id = next;
    for (const [other, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(other === id));
    for (const [other, [top, bot]] of Object.entries(paths)) {
      const on = other === id;
      for (const p of [top, bot]) {
        p.setAttribute('stroke-width', on ? 2.6 : 1.6);
        p.style.opacity = on ? '1' : '0.3';
      }
      if (on) { curves.append(top); slopes.append(bot); } // the chosen one on top
    }
    draw();
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.min(60, now - last);
    last = now;
    if (reduce) {
      clock += dt;
      if (clock < STEP_MS) return requestAnimationFrame(frame);
      clock = 0;
      x = Math.min(XR[1], Math.round((x + 0.5) * 2) / 2);
    } else x = Math.min(XR[1], x + ((XR[1] - XR[0]) * dt) / SWEEP_MS);
    draw();
    if (x >= XR[1]) return stop();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (x >= XR[1] - 1e-9) x = XR[0];
    running = true;
    play.textContent = 'Pause';
    clock = 0;
    draw();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    stop();
    x = Number(slider.value);
    draw();
  });

  choose('sigmoid');
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="curves"]')) mount(img);
