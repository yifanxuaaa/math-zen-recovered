// The moving version of roll.svg.
//
// f(x, y) = ¼(x² − 1)² + ½y²: two valleys at (±1, 0) joined by a pass, a
// saddle point, at the origin. A ball is released at a start and rolls by
// gradient descent with step 0.1, shown twice: on the surface z = f(x, y),
// and from above on the level sets. Three buttons choose a start, or a tap on
// the view from above puts it anywhere; Play releases the ball. With reduced
// motion Play draws the whole run at once. Without JavaScript the plain
// picture stays.
const NS = 'http://www.w3.org/2000/svg';
const f = (x, y) => 0.25 * (x * x - 1) ** 2 + 0.5 * y * y;
const grad = (x, y) => [x ** 3 - x, y];
const ETA = 0.1;
const STEPS_PER_SECOND = 14;
const XR = [-1.7, 1.7];
const YR = [-1.15, 1.15];
const STARTS = { valley: [1.55, 0.95], beside: [0.02, 1.05], ridge: [0, -1.05] };

// The camera of the surface view.
const AZ = (-8 * Math.PI) / 180;
const EL = (40 * Math.PI) / 180;
const ZS = 0.9;

// The view from above: pixels per unit, and the box.
const BOX = [20, 36, 320, 239];
const PX = (BOX[2] - BOX[0]) / (XR[1] - XR[0]);
const mapX = (x) => BOX[0] + (x - XR[0]) * PX;
const mapY = (y) => BOX[3] - (y - YR[0]) * PX;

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
// A halo keeps a label legible over the level sets.
const HALO = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';
const num = (v, digits = 2) => (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits).replace('-', '−');

function marker(id, cls) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: `live-head ${cls}` }));
  return m;
}

// A run of gradient descent from (x, y), until the gradient is tiny.
function run([x, y]) {
  const points = [[x, y]];
  for (let k = 0; k < 400; k += 1) {
    const [gx, gy] = grad(x, y);
    if (Math.hypot(gx, gy) < 2e-3) break;
    x -= ETA * gx;
    y -= ETA * gy;
    points.push([x, y]);
  }
  return points;
}

function project(x, y, z) {
  const xr = x * Math.cos(AZ) - y * Math.sin(AZ);
  const yr = x * Math.sin(AZ) + y * Math.cos(AZ);
  return [xr, -(ZS * z * Math.cos(EL) + yr * Math.sin(EL)), yr * Math.cos(EL) - ZS * z * Math.sin(EL)];
}
const inside = (x, y) => x >= XR[0] && x <= XR[1] && y >= YR[0] && y <= YR[1];
// Is a point on the surface hidden by the surface? Walk from it towards the camera.
function hidden(x, y, z) {
  const dx = -Math.cos(EL) * Math.sin(AZ);
  const dy = -Math.cos(EL) * Math.cos(AZ);
  const dz = Math.sin(EL) / ZS;
  for (let t = 0.04; t < 4; t += 0.04) {
    const qx = x + t * dx;
    const qy = y + t * dy;
    if (inside(qx, qy) && f(qx, qy) > z + t * dz + 0.01) return true;
  }
  return false;
}

function surfaceView() {
  const view = svg('svg', { viewBox: '0 0 340 280', role: 'img', 'aria-label': 'The surface z = f(x, y), two valleys joined by a pass, with the ball on it and the path it has rolled.' });
  const NX = 28;
  const NY = 19;
  const faces = [];
  let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < NX; i += 1) {
    for (let j = 0; j < NY; j += 1) {
      const xs = [XR[0] + ((XR[1] - XR[0]) * i) / NX, XR[0] + ((XR[1] - XR[0]) * (i + 1)) / NX];
      const ys = [YR[0] + ((YR[1] - YR[0]) * j) / NY, YR[0] + ((YR[1] - YR[0]) * (j + 1)) / NY];
      const corners = [[xs[0], ys[0]], [xs[1], ys[0]], [xs[1], ys[1]], [xs[0], ys[1]]];
      const seen = corners.map(([x, y]) => project(x, y, f(x, y)));
      for (const p of seen) {
        minX = Math.min(minX, p[0]);
        maxX = Math.max(maxX, p[0]);
        minY = Math.min(minY, p[1]);
        maxY = Math.max(maxY, p[1]);
      }
      faces.push({ seen, depth: seen.reduce((s, p) => s + p[2], 0) / 4, height: corners.reduce((s, [x, y]) => s + f(x, y), 0) / 4 });
    }
  }
  const scale = Math.min(316 / (maxX - minX), 236 / (maxY - minY));
  const place = (p) => [170 + scale * (p[0] - (minX + maxX) / 2), 156 + scale * (p[1] - (minY + maxY) / 2)];
  const at = (x, y, z) => place(project(x, y, z));
  for (const face of faces.sort((a, b) => b.depth - a.depth)) {
    const share = Math.round(8 + 46 * Math.min(1, face.height / 1.2));
    const path = svg('path', { d: `M${face.seen.map((p) => place(p).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`, class: 'live-face', 'stroke-linejoin': 'round' });
    path.style.fill = `color-mix(in srgb, var(--color-plot-green) ${share}%, var(--color-figure))`;
    view.append(path);
  }
  // The three stationary points, fixed.
  for (const [x, cls] of [[-1, ' is-max'], [1, ' is-max'], [0, '']]) {
    const p = at(x, 0, f(x, 0));
    view.append(svg('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 4, class: `live-mark${cls}${hidden(x, 0, f(x, 0)) ? ' live-behind' : ''}` }));
  }
  const trail = view.appendChild(svg('g'));
  const ball = view.appendChild(svg('circle', { r: 6.5, class: 'live-dot' }));
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'On the surface'));

  function draw(points, here) {
    trail.replaceChildren();
    for (let k = 1; k < points.length; k += 1) {
      const [a, b] = [points[k - 1], points[k]];
      const from = at(a[0], a[1], f(...a));
      const to = at(b[0], b[1], f(...b));
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      trail.append(svg('line', { x1: from[0].toFixed(1), y1: from[1].toFixed(1), x2: to[0].toFixed(1), y2: to[1].toFixed(1), class: `live-stroke live-ink live-thin${hidden(mid[0], mid[1], f(...mid)) ? ' live-behind' : ''}` }));
    }
    const p = at(here[0], here[1], f(...here));
    set(ball, { cx: p[0].toFixed(1), cy: p[1].toFixed(1) });
    ball.classList.toggle('live-behind', hidden(here[0], here[1], f(...here)));
  }
  return { view, draw };
}

// Marching squares over the plotted box: the level set f = level as path data.
function levelPath(level) {
  const NX = 90;
  const NY = 61;
  const at = (i, j) => [XR[0] + ((XR[1] - XR[0]) * i) / NX, YR[0] + ((YR[1] - YR[0]) * j) / NY];
  const point = ([x, y]) => `${mapX(x).toFixed(1)} ${mapY(y).toFixed(1)}`;
  let d = '';
  for (let i = 0; i < NX; i += 1) {
    for (let j = 0; j < NY; j += 1) {
      const corners = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const values = corners.map(([x, y]) => f(x, y) - level);
      const found = [];
      for (let e = 0; e < 4; e += 1) {
        const [a, b] = [values[e], values[(e + 1) % 4]];
        if ((a > 0) === (b > 0)) continue;
        const s = a / (a - b);
        const [p, q] = [corners[e], corners[(e + 1) % 4]];
        found.push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]);
      }
      for (let k = 0; k + 1 < found.length; k += 2) d += `M${point(found[k])}L${point(found[k + 1])}`;
    }
  }
  return d;
}

function mapView() {
  const view = svg('svg', { viewBox: '0 0 340 250', role: 'img', 'aria-label': 'Seen from above: the level sets of f, the two minima and the saddle point, the ball and its path. Tap to choose where the ball starts.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'roll-box' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  defs.append(clip, marker('roll-up', 'live-goal'), marker('roll-down', 'live-rule'));
  const field = svg('g', { 'clip-path': 'url(#roll-box)' });
  for (const level of [0.03, 0.1, 0.45, 0.7, 1.0]) field.append(svg('path', { d: levelPath(level), class: 'live-level', 'stroke-linecap': 'round' }));
  field.append(svg('path', { d: levelPath(0.25), class: 'live-stroke live-axis live-thin', 'stroke-linecap': 'round' }));
  view.append(defs, field, svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1], class: 'live-level' }));
  // The eigen-directions of the Hessian at the pass: up along y, down along x.
  for (const [dx, dy, cls, id] of [[1, 0, 'live-rule', 'down'], [0, 1, 'live-goal', 'up']]) {
    for (const s of [1, -1]) {
      view.append(svg('line', { x1: mapX(0.06 * s * dx), y1: mapY(0.06 * s * dy), x2: mapX(0.34 * s * dx), y2: mapY(0.34 * s * dy), class: `live-stroke ${cls}`, 'marker-end': `url(#roll-${id})` }));
    }
  }
  view.append(
    svg('text', { x: mapX(-0.3), y: mapY(0) + 19, class: 'live-name live-rule', 'text-anchor': 'middle', style: HALO }, 'λ = −1'),
    svg('text', { x: mapX(0) - 8, y: mapY(0.3) + 4, class: 'live-name live-goal', 'text-anchor': 'end', style: HALO }, 'λ = 1'),
  );
  for (const [x, cls] of [[-1, ' is-max'], [1, ' is-max'], [0, '']]) view.append(svg('circle', { cx: mapX(x), cy: mapY(0), r: 4.5, class: `live-mark${cls}` }));
  const trail = view.appendChild(svg('path', { class: 'live-stroke live-ink live-thin', 'stroke-linejoin': 'round' }));
  const start = view.appendChild(svg('circle', { r: 3.5, class: 'live-mark' }));
  const ball = view.appendChild(svg('circle', { r: 6.5, class: 'live-dot' }));
  const handle = view.appendChild(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1], class: 'live-handle', style: 'cursor: crosshair' }));
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'From above: tap to choose a start'));

  function draw(points, here) {
    trail.setAttribute('d', points.length > 1 ? `M${points.map(([x, y]) => `${mapX(x).toFixed(1)} ${mapY(y).toFixed(1)}`).join('L')}` : '');
    set(start, { cx: mapX(points[0][0]).toFixed(1), cy: mapY(points[0][1]).toFixed(1) });
    set(ball, { cx: mapX(here[0]).toFixed(1), cy: mapY(here[1]).toFixed(1) });
  }
  return { view, draw, handle };
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');
  const surface = surfaceView();
  const map = mapView();
  views.append(surface.view, map.view);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'curves up at the pass'], ['live-rule', 'curves down at the pass']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }
  const marks = html('li');
  marks.append(html('i', 'live-pip is-max'), 'minimum', html('i', 'live-pip'), 'saddle point');
  key.append(marks);

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  controls.append(play);
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Start'));
  const buttons = {};
  for (const [name, label] of [['valley', 'near a valley'], ['beside', 'beside the ridge'], ['ridge', 'on the ridge']]) {
    const button = html('button', null, label);
    button.type = 'button';
    button.addEventListener('click', () => choose(STARTS[name], name));
    buttons[name] = button;
    choice.append(button);
  }
  controls.append(choice);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueF = stat('f');
  const valueG = stat('length of ∇f');
  const valueH = stat('eigenvalues of H');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, stats, say);

  let path = run(STARTS.beside);
  let shown = 0; // how far along the path the ball is, in steps (fractional while moving)
  let running = false;
  let last = 0;
  let closest = Infinity; // how near the pass the ball has come

  function draw() {
    const k = Math.floor(shown);
    const u = shown - k;
    const a = path[k];
    const b = path[Math.min(k + 1, path.length - 1)];
    const here = [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
    const points = [...path.slice(0, k + 1), here];
    surface.draw(points, here);
    map.draw(points, here);
    const [gx, gy] = grad(...here);
    const g = Math.hypot(gx, gy);
    const hx = 3 * here[0] ** 2 - 1;
    valueF.textContent = num(f(...here));
    valueG.textContent = num(g);
    valueH.textContent = `${num(hx, 1)}, 1`;
    closest = Math.min(closest, Math.hypot(...here));
    const done = k >= path.length - 1;
    figure.classList.toggle('is-best', done && Math.abs(Math.abs(here[0]) - 1) < 0.02);
    let text;
    if (shown === 0) text = `The ball waits at (${num(here[0])}, ${num(here[1])}). Press Play to release it.`;
    else if (done && Math.hypot(...here) < 0.05) text = 'It stopped at the pass. The ground is flat here too, ∇f = 0, but the Hessian has the eigenvalue −1 along x: the ball balances on a ridge. Any nudge sideways grows by the factor 1.1 at every step, and the ball rolls into a valley.';
    else if (done) text = `It settled at the bottom of a valley, (${num(here[0], 0)}, 0): ∇f = 0 and both eigenvalues of the Hessian, 2 and 1, are positive. A local minimum.${closest < 0.25 ? ' On the way it came close to the pass, slowed down there, and left along x, the direction of the negative eigenvalue.' : ''}`;
    else if (Math.hypot(...here) < 0.35) text = 'Near the pass the ground is almost flat, so the steps are short. The Hessian has eigenvalues −1 along x and 1 along y: the ground curves down sideways and up ahead.';
    else text = 'The ball rolls downhill, against the gradient, one step of size 0.1 · ∇f at a time.';
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    running = false;
    play.textContent = 'Play';
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    shown = Math.min(path.length - 1, shown + (Math.min(50, now - last) / 1000) * STEPS_PER_SECOND);
    last = now;
    draw();
    if (shown >= path.length - 1) return stop();
    requestAnimationFrame(frame);
  }
  function choose(point, name) {
    stop();
    path = run(point);
    shown = 0;
    closest = Infinity;
    for (const [key, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(key === name));
    draw();
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (shown >= path.length - 1) {
      shown = 0;
      closest = Infinity;
    }
    if (reduce) {
      shown = path.length - 1;
      return draw();
    }
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  map.handle.addEventListener('pointerdown', (event) => {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(map.view.getScreenCTM().inverse());
    const x = XR[0] + (at.x - BOX[0]) / PX;
    const y = YR[0] + (BOX[3] - at.y) / PX;
    if (inside(x, y)) choose([x, y], null);
  });

  choose(STARTS.beside, 'beside');
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="roll"]')) mount(img);
