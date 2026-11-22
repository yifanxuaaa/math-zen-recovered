// The moving version of walk.svg and walk-contours.svg.
//
// f(x, y) = xy + 1 on the unit circle g(x, y) = x² + y² - 1 = 0, shown twice.
// On the surface z = f(x, y), a point walks along the constraint curve. Seen
// from above, the same point carries ∇f, ∇g and the projection of ∇f onto the
// constraint. The four optima are marked in both views. Play moves the point;
// it can also be dragged in the second view or moved with the slider. Without
// JavaScript the two plain pictures stay.
const NS = 'http://www.w3.org/2000/svg';
const f = (x, y) => x * y + 1;

// The camera of the surface view, and how far the surface is drawn.
const AZ = (-58 * Math.PI) / 180;
const EL = (27 * Math.PI) / 180;
const ZS = 1.35;
const RMAX = 1.2;

// The view from above: centre, pixels per unit of position and of gradient.
const CX = 170;
const CY = 172;
const R = 66;
const S = 28;

const STOPS = [45, 135, 225, 315]; // where a level set touches the circle: maximum, minimum, maximum, minimum
const AXES = [['x', [1.4, 0, 0]], ['y', [0, 1.4, 0]], ['z', [0, 0, 1.9]]]; // each axis runs from the origin to its tip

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

function marker(id, cls) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: `live-head ${cls}` }));
  return m;
}

// A point of space as the camera sees it: [across, down, depth].
function project(x, y, z) {
  const xr = x * Math.cos(AZ) - y * Math.sin(AZ);
  const yr = x * Math.sin(AZ) + y * Math.cos(AZ);
  return [xr, -(ZS * z * Math.cos(EL) + yr * Math.sin(EL)), yr * Math.cos(EL) - ZS * z * Math.sin(EL)];
}

// Is this point hidden by the surface? Walk from it towards the camera. A point
// on the surface is hidden when the line of sight dips under the surface; a
// point under it, like the foot of an axis, when the line of sight comes out
// on top.
function hidden(x, y, z) {
  const dx = -Math.cos(EL) * Math.sin(AZ);
  const dy = -Math.cos(EL) * Math.cos(AZ);
  const dz = Math.sin(EL) / ZS;
  const inside = (px, py) => px * px + py * py <= RMAX * RMAX;
  let under = inside(x, y) ? f(x, y) > z + 0.01 : null;
  for (let t = 0.04; t < 3; t += 0.04) {
    const qx = x + t * dx;
    const qy = y + t * dy;
    if (!inside(qx, qy)) continue;
    const below = f(qx, qy) > z + t * dz + 0.01;
    if (under === null) under = below;
    else if (below !== under) return true;
  }
  return false;
}

// The level set xy = k seen from above, as path data: a hyperbola with two
// branches, or the two axes when k is 0. The drawing clips it.
function level(k) {
  const lim = 2.8;
  if (Math.abs(k) < 4e-3) return `M${CX - R * lim} ${CY}H${CX + R * lim}M${CX} ${CY - R * lim}V${CY + R * lim}`;
  const a = Math.abs(k);
  const sign = k > 0 ? 1 : -1;
  let d = '';
  for (const flip of [1, -1]) {
    const points = [];
    for (let i = 0; i <= 48; i += 1) {
      const x = (a / lim) * (lim * lim / a) ** (i / 48);
      points.push(`${(CX + R * flip * x).toFixed(1)} ${(CY - (R * flip * sign * a) / x).toFixed(1)}`);
    }
    d += `M${points.join('L')}`;
  }
  return d;
}

// The same level set on the surface: the part of xy = k inside the drawn disk,
// as two runs of points in the plane.
const RUN = 24;
function levelOnSurface(k) {
  const a = Math.max(Math.abs(k), 1e-4);
  const start = 0.5 * Math.asin(Math.min(1, (2 * a) / (RMAX * RMAX)));
  return [0, Math.PI].map((turn) => {
    const base = turn + (k > 0 ? 0 : Math.PI / 2);
    const points = [];
    for (let i = 0; i <= RUN; i += 1) {
      const angle = start + ((Math.PI / 2 - 2 * start) * i) / RUN;
      const r = Math.sqrt((2 * a) / Math.max(1e-9, Math.sin(2 * angle)));
      points.push([r * Math.cos(angle + base), r * Math.sin(angle + base)]);
    }
    return points;
  });
}

function surfaceView() {
  const view = svg('svg', { viewBox: '0 0 340 310', role: 'img', 'aria-label': 'The surface z = xy + 1 over the x, y and z axes, with the constraint curve on it and a point that moves along the curve.' });
  // The surface as small faces, drawn from the back to the front.
  const faces = [];
  let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];
  const reach = (p) => {
    minX = Math.min(minX, p[0]);
    maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  };
  for (let i = 0; i < 9; i += 1) {
    for (let j = 0; j < 56; j += 1) {
      const r0 = (RMAX * i) / 9;
      const r1 = (RMAX * (i + 1)) / 9;
      const t0 = (2 * Math.PI * j) / 56;
      const t1 = (2 * Math.PI * (j + 1)) / 56;
      const corners = [[r0 * Math.cos(t0), r0 * Math.sin(t0)], [r1 * Math.cos(t0), r1 * Math.sin(t0)], [r1 * Math.cos(t1), r1 * Math.sin(t1)], [r0 * Math.cos(t1), r0 * Math.sin(t1)]];
      const seen = corners.map(([x, y]) => project(x, y, f(x, y)));
      seen.forEach(reach);
      faces.push({ seen, depth: seen.reduce((sum, p) => sum + p[2], 0) / 4, height: corners.reduce((sum, [x, y]) => sum + f(x, y), 0) / 4 });
    }
  }
  for (const [, tip] of AXES) reach(project(...tip));
  const scale = Math.min(300 / (maxX - minX), 248 / (maxY - minY));
  const place = (p) => [170 + scale * (p[0] - (minX + maxX) / 2), 158 + scale * (p[1] - (minY + maxY) / 2)];
  const at = (x, y, z) => place(project(x, y, z));
  for (const face of faces.sort((a, b) => b.depth - a.depth)) {
    const shade = Math.max(0, Math.min(1, (face.height - 0.28) / 1.44));
    view.append(svg('path', { d: `M${face.seen.map((p) => place(p).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`, class: 'live-face', 'fill-opacity': (0.08 + 0.5 * shade).toFixed(2) }));
  }

  // The axes, in short pieces so that the part under the surface can be drawn faint.
  const defs = svg('defs');
  defs.append(marker('walk-axis', 'live-axis'));
  view.append(defs);
  const origin = at(0, 0, 0);
  for (const [name, tip] of AXES) {
    const pieces = 19;
    for (let i = 0; i < pieces; i += 1) {
      const [a, b, m] = [i, i + 1, i + 0.5].map((n) => tip.map((v) => (v * n) / pieces));
      const from = at(...a);
      const to = at(...b);
      const piece = svg('line', { x1: from[0].toFixed(1), y1: from[1].toFixed(1), x2: to[0].toFixed(1), y2: to[1].toFixed(1), class: `live-axis${hidden(...m) ? ' live-behind' : ''}` });
      if (i === pieces - 1) piece.setAttribute('marker-end', 'url(#walk-axis)');
      view.append(piece);
    }
    const end = at(...tip);
    const length = Math.hypot(end[0] - origin[0], end[1] - origin[1]);
    view.append(svg('text', { x: (end[0] + (11 * (end[0] - origin[0])) / length).toFixed(1), y: (end[1] + (11 * (end[1] - origin[1])) / length + 4).toFixed(1), class: 'live-name', 'text-anchor': 'middle' }, name));
  }

  // The level set through the point: two runs of short strokes, moved each frame.
  const strokes = [0, 1].map(() => Array.from({ length: RUN }, () => view.appendChild(svg('line', { class: 'live-stroke live-goal' }))));
  // The constraint curve never moves, so its hidden part is worked out once.
  for (let d = 0; d < 360; d += 2) {
    const [a, b, m] = [d, d + 2, d + 1].map((v) => (v * Math.PI) / 180);
    const from = at(Math.cos(a), Math.sin(a), f(Math.cos(a), Math.sin(a)));
    const to = at(Math.cos(b), Math.sin(b), f(Math.cos(b), Math.sin(b)));
    const behind = hidden(Math.cos(m), Math.sin(m), f(Math.cos(m), Math.sin(m)));
    view.append(svg('line', { x1: from[0].toFixed(1), y1: from[1].toFixed(1), x2: to[0].toFixed(1), y2: to[1].toFixed(1), class: `live-stroke live-rule live-curve${behind ? ' live-behind' : ''}` }));
  }
  STOPS.forEach((deg, n) => {
    const [x, y] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    const here = at(x, y, f(x, y));
    view.append(svg('circle', { cx: here[0].toFixed(1), cy: here[1].toFixed(1), r: 4, class: `live-mark${n % 2 ? '' : ' is-max'}${hidden(x, y, f(x, y)) ? ' live-behind' : ''}` }));
  });
  const dot = svg('circle', { r: 6.5, class: 'live-dot' });
  view.append(dot, svg('text', { x: 12, y: 20, class: 'live-title' }, 'On the surface'));

  function draw(c, s) {
    const z = f(c, s);
    levelOnSurface(c * s).forEach((run, n) => {
      for (let i = 0; i < RUN; i += 1) {
        const [ax, ay] = run[i];
        const [bx, by] = run[i + 1];
        const from = at(ax, ay, z);
        const to = at(bx, by, z);
        const line = strokes[n][i];
        set(line, { x1: from[0].toFixed(1), y1: from[1].toFixed(1), x2: to[0].toFixed(1), y2: to[1].toFixed(1) });
        line.classList.toggle('live-behind', hidden((ax + bx) / 2, (ay + by) / 2, z));
      }
    });
    const here = at(c, s, z);
    set(dot, { cx: here[0].toFixed(1), cy: here[1].toFixed(1) });
    dot.classList.toggle('live-behind', hidden(c, s, z));
  }
  return { view, draw };
}

function contourView() {
  const view = svg('svg', { viewBox: '0 0 340 310', role: 'img', 'aria-label': 'Seen from above: the level sets of f, the constraint circle, and at the moving point the gradients of f and g and the projection of the gradient of f onto the constraint.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'walk-clip' });
  clip.append(svg('rect', { x: 0, y: 30, width: 340, height: 280 }));
  defs.append(marker('walk-f', 'live-goal'), marker('walk-g', 'live-rule'), clip);
  const field = svg('g', { 'clip-path': 'url(#walk-clip)' });
  for (let k = -4; k <= 4; k += 1) field.append(svg('path', { d: level(k / 4), class: 'live-level' }));
  const through = svg('path', { class: 'live-stroke live-goal' });
  const tangent = svg('line', { class: 'live-stroke live-rule live-dash live-thin' });
  field.append(through, tangent);
  const gradG = svg('line', { class: 'live-stroke live-rule', 'marker-end': 'url(#walk-g)' });
  const gradF = svg('line', { class: 'live-stroke live-goal', 'marker-end': 'url(#walk-f)' });
  const shadow = svg('line', { class: 'live-stroke live-goal live-dash', 'marker-end': 'url(#walk-f)' });
  const nameG = svg('text', { class: 'live-name live-rule', 'text-anchor': 'middle' }, '∇g');
  const nameF = svg('text', { class: 'live-name live-goal', 'text-anchor': 'middle' }, '∇f');
  const dot = svg('circle', { r: 6.5, class: 'live-dot' });
  const handle = svg('circle', { r: 22, class: 'live-handle' });
  view.append(defs, field, svg('circle', { cx: CX, cy: CY, r: R, class: 'live-stroke live-rule' }));
  STOPS.forEach((deg, n) => {
    view.append(svg('circle', { cx: (CX + R * Math.cos((deg * Math.PI) / 180)).toFixed(1), cy: (CY - R * Math.sin((deg * Math.PI) / 180)).toFixed(1), r: 4, class: `live-mark${n % 2 ? '' : ' is-max'}` }));
  });
  view.append(gradG, gradF, shadow, nameG, nameF, dot, handle, svg('text', { x: 12, y: 20, class: 'live-title' }, 'From above: ∇f projected on g = 0'));

  function draw(c, s, t, aligned) {
    const px = CX + R * c;
    const py = CY - R * s;
    through.setAttribute('d', level(c * s));
    set(tangent, { x1: px + 120 * s, y1: py + 120 * c, x2: px - 120 * s, y2: py - 120 * c });
    // On the circle ∇g = 2 (cos, sin) and ∇f = (y, x) = (sin, cos). When they
    // share a line they are drawn side by side, so both stay visible.
    const off = aligned ? 3 : 0;
    set(gradG, { x1: px - off * s, y1: py - off * c, x2: px - off * s + 2 * S * c, y2: py - off * c - 2 * S * s });
    set(gradF, { x1: px + off * s, y1: py + off * c, x2: px + off * s + S * s, y2: py + off * c - S * c });
    set(shadow, { x1: px, y1: py, x2: px - S * t * s, y2: py - S * t * c });
    shadow.style.display = aligned ? 'none' : '';
    set(nameG, { x: px + (2 * S + 11) * c, y: py - (2 * S + 11) * s + 4 });
    // Beside its arrow when the two arrows share a line, so the names do not collide.
    const aside = aligned ? 13 : 0;
    set(nameF, { x: px + (S + 11) * s + aside * s, y: py - (S + 11) * c + 4 + aside * c });
    for (const node of [dot, handle]) set(node, { cx: px, cy: py });
  }
  return { view, draw, handle };
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');
  const surface = surfaceView();
  const contour = contourView();
  views.append(surface.view, contour.view);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-rule', 'constraint g = 0, and ∇g'], ['live-goal', 'level set of f, and ∇f'], ['live-goal live-dash', 'projection of ∇f on the constraint']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }
  const marks = html('li');
  marks.append(html('i', 'live-pip is-max'), 'maximum', html('i', 'live-pip'), 'minimum');
  key.append(marks);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: '360', step: '1', value: '20' });
  slider.setAttribute('aria-label', 'Position on the constraint');
  controls.append(play, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueF = stat('f = xy + 1');
  const valueT = stat('projection');
  const valueA = stat('angle ∇f, ∇g');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, stats, say);

  let position = 20; // degrees around the circle
  let running = false;
  let hold = 0;
  let last = 0;

  function draw() {
    const angle = (position * Math.PI) / 180;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const value = f(c, s);
    const t = c * c - s * s; // ∇f · t with t = (-sin, cos): the projection on the constraint
    const lambda = c * s; // the part of ∇f along ∇g is λ∇g
    const aligned = Math.abs(t) < 0.02;
    surface.draw(c, s);
    contour.draw(c, s, t, aligned);
    valueF.textContent = value.toFixed(2);
    valueT.textContent = (aligned ? 0 : t).toFixed(2);
    valueA.textContent = `${((Math.acos(Math.max(-1, Math.min(1, 2 * c * s))) * 180) / Math.PI).toFixed(0)}°`;
    slider.setAttribute('aria-valuetext', `${Math.round(position)} degrees, f = ${value.toFixed(2)}`);
    figure.classList.toggle('is-best', aligned);
    const text = aligned
      ? lambda > 0
        ? `Top of the curve: the projection of ∇f on the constraint is zero, so ∇f = λ∇g with λ = ${lambda.toFixed(2)}. A maximum, f = ${value.toFixed(2)}.`
        : `Bottom of the curve: the projection is zero again, and ∇f = λ∇g with λ = −${Math.abs(lambda).toFixed(2)}. A minimum, f = ${value.toFixed(2)}.`
      : running
        ? `The point is ${t > 0 ? 'climbing' : 'descending'} the curve: ∇f still has a projection along the constraint.`
        : `∇f has a projection of ${Math.abs(t).toFixed(2)} along the constraint, so f still increases ${t > 0 ? 'counter-clockwise' : 'clockwise'}. f = ${value.toFixed(2)} is not an optimum.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    hold = 0;
    play.textContent = 'Play';
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.min(50, now - last);
    last = now;
    if (hold > 0) hold -= dt;
    else {
      let next = position + dt * 0.03;
      for (const mark of STOPS) {
        if (position < mark - 0.01 && next >= mark) {
          next = mark;
          hold = 1500; // rest at each optimum
        }
      }
      position = next >= 360 ? next - 360 : next;
      slider.value = String(Math.round(position));
      draw();
    }
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    position = Number(slider.value);
    stop();
  });

  // Dragging in the view from above: the point follows the pointer's direction
  // from the centre, and settles on an optimum when it is close to one.
  function follow(event) {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(contour.view.getScreenCTM().inverse());
    let deg = (Math.atan2(CY - at.y, at.x - CX) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    for (const mark of STOPS) if (Math.abs(deg - mark) < 4) deg = mark;
    position = Math.round(deg);
    slider.value = String(position);
    stop();
  }
  contour.handle.addEventListener('pointerdown', (event) => {
    contour.handle.setPointerCapture(event.pointerId);
    figure.classList.add('is-dragging');
    follow(event);
  });
  contour.handle.addEventListener('pointermove', (event) => { if (contour.handle.hasPointerCapture(event.pointerId)) follow(event); });
  const release = () => figure.classList.remove('is-dragging');
  contour.handle.addEventListener('pointerup', release);
  contour.handle.addEventListener('pointercancel', release);

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="walk"]')) mount(img);
