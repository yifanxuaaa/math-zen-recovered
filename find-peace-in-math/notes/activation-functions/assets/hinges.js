// The moving version of hinges.svg.
//
// A sum of ReLU units, f(−π) + Σ c_i ReLU(x − x_i), follows the curve
// sin(x + 1) on [−π, π] by joining points of it with straight pieces. Each
// unit adds one kink, and its weight c_i is the change of slope there. A new
// unit splits the widest piece at its middle. Play adds the units one at a
// time; the new kink fades in, so the reader sees which piece it bends. Under
// the plot each unit is drawn as a small hinge, c·ReLU(x − x_i). The numbers
// are those of tools/figures/activation-functions.py, which drew the plain
// picture. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 262;
const BOX = [34, 34, 326, 196];
const A = -Math.PI;
const B = Math.PI;
const XR = [A - 0.25, B + 0.25];
const YR = [-1.3, 1.3];
const MAX = 16;
const MORPH_MS = 700;
const HOLD_MS = 600;
const STEP_MS = 1100; // with reduced motion: no fade, one unit per step
const HINGE_Y = 236;
const HINGE_K = 14;

const target = (x) => Math.sin(x + 1);

// The kinks for m units: start with the two ends, split the widest piece
// (the leftmost of equal ones) at its middle until there are m pieces.
function knotsFor(m) {
  const knots = [A, B];
  while (knots.length - 1 < m) {
    const widths = knots.slice(1).map((x, i) => x - knots[i]);
    const most = Math.max(...widths);
    const i = widths.findIndex((w) => w > most - 1e-9);
    knots.splice(i + 1, 0, (knots[i] + knots[i + 1]) / 2);
  }
  return knots;
}
// The weights: c_0 is the slope of the first piece, each later c_i the change
// of slope at x_i.
function fit(knots) {
  const ys = knots.map(target);
  const slopes = knots.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - knots[i]));
  const c = slopes.map((s, i) => (i ? s - slopes[i - 1] : s));
  const g = (x) => c.reduce((sum, ci, i) => sum + ci * Math.max(0, x - knots[i]), ys[0]);
  return { knots, c, g };
}
const FITS = Array.from({ length: MAX + 1 }, (_, m) => (m ? fit(knotsFor(m)) : null));
const XS = Array.from({ length: 2001 }, (_, i) => A + ((B - A) * i) / 2000);
const ERR = FITS.map((f) => (f ? Math.max(...XS.map((x) => Math.abs(target(x) - f.g(x)))) : null));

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
const num = (v, d = 2) => minus((Math.abs(v) < 0.005 ? 0 : v).toFixed(d));
const piX = (x) => {
  const k = Math.round((x / Math.PI) * 16);
  if (Math.abs(x - (k * Math.PI) / 16) > 1e-9) return num(x);
  if (k === 0) return '0';
  let p = Math.abs(k);
  let q = 16;
  while (p % 2 === 0 && q > 1) { p /= 2; q /= 2; }
  return `${k < 0 ? '−' : ''}${p === 1 ? '' : p}π${q === 1 ? '' : `/${q}`}`;
};

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The curve sin(x + 1), dashed, and a sum of ReLU units that follows it with straight pieces; each unit is drawn under the plot as a small hinge at its kink.' });
  const [x0, y0, x1, y1] = BOX;
  const X = (x) => x0 + ((x - XR[0]) / (XR[1] - XR[0])) * (x1 - x0);
  const Y = (y) => y1 - ((y - YR[0]) / (YR[1] - YR[0])) * (y1 - y0);

  const axes = svg('g');
  axes.append(svg('line', { x1: x0, y1: Y(0), x2: x1, y2: Y(0), class: 'live-axis' }));
  axes.append(svg('line', { x1: X(0), y1: y0, x2: X(0), y2: y1, class: 'live-axis' }));
  for (const t of [-3, -2, -1, 1, 2, 3]) {
    axes.append(svg('line', { x1: X(t), y1: Y(0), x2: X(t), y2: Y(0) + 4, class: 'live-axis' }));
    axes.append(halo(svg('text', { x: X(t), y: Y(0) + 16, 'text-anchor': 'middle' }, minus(t))));
  }
  for (const t of [-1, 1]) {
    axes.append(svg('line', { x1: X(0) - 4, y1: Y(t), x2: X(0), y2: Y(t), class: 'live-axis' }));
    axes.append(halo(svg('text', { x: X(0) - 7, y: Y(t) + 4, 'text-anchor': 'end' }, minus(t))));
  }
  let d = '';
  for (let i = 0; i <= 300; i += 1) {
    const x = A + ((B - A) * i) / 300;
    d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(target(x)).toFixed(1)}`;
  }
  const curve = svg('path', { d, class: 'live-stroke live-ink live-dash', 'stroke-width': 1.6 });
  const sum = svg('path', { class: 'live-stroke live-goal', 'stroke-width': 2.6, 'stroke-linejoin': 'round' });
  const dots = svg('g');
  const hinges = svg('g');
  const unitsLabel = svg('text', { x: 12, y: HINGE_Y - 22, style: 'fill: var(--color-ink)' }, 'the units, c·ReLU(x − kink):');
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(axes, curve, sum, dots, unitsLabel, hinges, title);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-ink live-dash', 'sin(x + 1)'], ['live-goal', 'the sum of the units']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label', null, 'Units');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '1', max: String(MAX), step: '1', value: '1' });
  slider.id = 'hinges-units';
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
  const valueM = stat('units');
  const valueKink = stat('newest kink');
  const valueErr = stat('largest error');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  let m = 1;
  let fade = 0; // how far the next unit has faded in
  let running = false;
  let last = 0;
  let clock = 0;

  const newest = (k) => (k > 1 ? FITS[k].knots.find((x) => !FITS[k - 1].knots.includes(x)) : A);
  const hinge = (ci, xi, opacity) => {
    const x = X(xi);
    const dy = Math.max(-14, Math.min(14, ci * HINGE_K));
    return svg('polyline', {
      points: `${(x - 8).toFixed(1)},${HINGE_Y} ${x.toFixed(1)},${HINGE_Y} ${(x + 8).toFixed(1)},${(HINGE_Y - dy).toFixed(1)}`,
      class: `live-head ${ci >= 0 ? 'live-goal' : 'live-rule'}`,
      'stroke-width': 2,
      style: `opacity: ${opacity}`,
    });
  };

  function sentence() {
    const f = FITS[m];
    if (m === 1) return 'One unit joins the two ends with a straight line. Both ends are at the same height, so its weight, the slope, is 0: a flat line.';
    const x = newest(m);
    const i = f.knots.indexOf(x);
    const equal = (m & (m - 1)) === 0;
    const tail = equal
      ? ` All ${m} pieces now have the same width, and the largest error is ${num(ERR[m], 3)}, down from ${num(ERR[m / 2], 3)} with ${m / 2}.`
      : '';
    return `Unit ${m} puts a kink at x = ${piX(x)}, the middle of the widest piece. Its weight, ${num(f.c[i])}, is how much the slope changes there.${tail}`;
  }

  function draw() {
    const now = FITS[m];
    const next = fade > 0 && m < MAX ? FITS[m + 1] : null;
    const g = next ? (x) => (1 - fade) * now.g(x) + fade * next.g(x) : now.g;
    const knots = next ? next.knots : now.knots;
    sum.setAttribute('d', knots.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(g(x)).toFixed(1)}`).join(''));
    dots.replaceChildren();
    hinges.replaceChildren();
    const fresh = next ? newest(m + 1) : null;
    for (const x of knots.slice(0, -1)) {
      const c = svg('circle', { cx: X(x).toFixed(1), cy: Y(g(x)).toFixed(1), r: 3.5, class: 'live-dot' });
      if (x === fresh) c.style.opacity = String(fade);
      dots.append(c);
    }
    const f = next ?? now;
    f.c.forEach((ci, i) => {
      const x = f.knots[i];
      const old = now.knots.indexOf(x);
      const w = next && old >= 0 ? (1 - fade) * now.c[old] + fade * ci : ci;
      hinges.append(hinge(w, x, x === fresh ? fade : 1));
    });
    title.textContent = `sin(x + 1) followed by ${m} ReLU${m > 1 ? 's' : ''}`;
    valueM.textContent = String(m);
    valueKink.textContent = m > 1 ? piX(newest(m)) : '−π';
    valueErr.textContent = num(ERR[m], 3);
    slider.value = String(m);
    slider.setAttribute('aria-valuetext', `${m} units`);
    if (fade === 0) {
      const text = sentence();
      if (say.textContent !== text) say.textContent = text;
    }
  }

  function stop() {
    running = false;
    fade = 0;
    play.textContent = 'Play';
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.min(60, now - last);
    last = now;
    clock += dt;
    if (reduce) {
      if (clock >= STEP_MS) { clock = 0; m += 1; draw(); }
    } else if (clock < MORPH_MS) {
      fade = clock / MORPH_MS;
      fade = fade * fade * (3 - 2 * fade);
      draw();
    } else if (fade > 0) {
      m += 1;
      fade = 0;
      draw();
    } else if (clock >= MORPH_MS + HOLD_MS) clock = 0;
    if (m >= MAX) return stop();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (m >= MAX) m = 1;
    running = true;
    play.textContent = 'Pause';
    clock = 0;
    fade = 0;
    draw();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    m = Number(slider.value);
    stop();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="hinges"]')) mount(img);
