// The moving version of turn.svg and turn-rate.svg.
//
// The hill f(x, y) = 3 - x²/2 - y² near the point P = (1, 1/√2) on the
// contour f = 2, where ∇f = (-1, -√2) and ‖∇f‖ = √3. A unit direction u turns
// around P. The slope of f along u is the shadow of ∇f on u, ‖∇f‖ cos θ; the
// second view plots it against θ and traces the cosine as u turns. Play turns
// u once around, resting where the slope is largest, zero and smallest; u can
// also be dragged by its tip or set with the slider. The numbers and the
// layout match tools/figures/gradient.py, which draws the plain pictures.
const NS = 'http://www.w3.org/2000/svg';
const PX = 1;
const PY = Math.SQRT1_2;
const G = [-PX, -2 * PY]; // ∇f at P
const GN = Math.hypot(...G); // √3
const GA = Math.atan2(G[1], G[0]); // the angle of ∇f, in the plane's own orientation

// The map: pixels per unit, where P is drawn, the radius of the circle of directions.
const S = 100;
const CX = 205;
const CY = 150;
const R = 46;
const mapX = (x) => CX + S * (x - PX);
const mapY = (y) => CY - S * (y - PY);

// The plot of the slope against θ.
const BOX = [46, 52, 322, 244];
const plotX = (t) => BOX[0] + ((t + 180) / 360) * (BOX[2] - BOX[0]);
const plotY = (v) => BOX[3] - ((v + 2.1) / 4.2) * (BOX[3] - BOX[1]);

const STOPS = [-180, -90, 0, 90, 180]; // where Play rests
const SPEED = 0.04; // degrees per millisecond
const REST_MS = 1300;
const STEP = 15; // with reduced motion: degrees per step, no gliding
const STEP_MS = 700;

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
const halo = (node) => { node.style.cssText = HALO; return node; };
const wrap = (deg) => { let d = ((deg + 180) % 360 + 360) % 360 - 180; if (d === -180) d = 180; return d; };
const deg = (t) => `${Math.round(t)}°`.replace('-', '−');

function marker(id, cls) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: `live-head ${cls}` }));
  return m;
}
function triangle(x, y) {
  return svg('path', { d: `M${x - 5} ${y + 4}L${x} ${y - 5}L${x + 5} ${y + 4}Z`, style: 'fill: var(--color-ink);' });
}

function mapView() {
  const view = svg('svg', { viewBox: '0 0 340 300', role: 'img', 'aria-label': 'The map of the hill near P: the gradient, a unit direction u that turns around P, the shadow of the gradient on u, and the tangent of the contour.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'turn-clip' });
  clip.append(svg('rect', { x: 0, y: 30, width: 340, height: 270 }));
  defs.append(marker('turn-g', 'live-goal'), marker('turn-u', 'live-ink'), clip);
  const field = svg('g', { 'clip-path': 'url(#turn-clip)' });
  const top = [mapX(0), mapY(0)];
  for (const k of [0.5, 1.5, 2, 2.5, 3, 3.5, 4]) field.append(svg('ellipse', { cx: top[0], cy: top[1], rx: S * Math.sqrt(2 * k), ry: S * Math.sqrt(k), class: 'live-level' }));
  field.append(svg('ellipse', { cx: top[0], cy: top[1], rx: S * Math.SQRT2, ry: S, class: 'live-stroke live-ink', 'stroke-width': 1.6 }));
  // Screen directions: ∇f, and the tangent of the contour at a right angle to it.
  const g = [G[0] / GN, -G[1] / GN];
  const t = [-g[1], g[0]];
  field.append(svg('line', { x1: CX - 140 * t[0], y1: CY - 140 * t[1], x2: CX + 140 * t[0], y2: CY + 140 * t[1], class: 'live-stroke live-rule live-dash live-thin' }));
  const uLine = svg('line', { class: 'live-axis', 'stroke-dasharray': '1 3' });
  field.append(uLine);
  view.append(defs, field);
  view.append(svg('circle', { cx: CX, cy: CY, r: R, class: 'live-axis', 'stroke-dasharray': '2 3' }));
  const shadow = svg('line', { class: 'live-goal', 'stroke-width': 10, 'stroke-opacity': 0.35, 'stroke-linecap': 'round' });
  const drop = svg('line', { class: 'live-stroke live-goal live-thin', 'stroke-dasharray': '3 3' });
  const arc = svg('path', { class: 'live-stroke live-ink live-thin' });
  const thetaName = halo(svg('text', { 'text-anchor': 'middle', class: 'live-name' }, 'θ'));
  const tip = [CX + R * GN * g[0], CY + R * GN * g[1]];
  const grad = svg('line', { x1: CX, y1: CY, x2: tip[0], y2: tip[1], class: 'live-stroke live-goal', 'stroke-width': 2.2, 'marker-end': 'url(#turn-g)' });
  const u = svg('line', { x1: CX, y1: CY, class: 'live-stroke live-ink', 'marker-end': 'url(#turn-u)' });
  const uName = halo(svg('text', { 'text-anchor': 'middle', class: 'live-name' }, 'u'));
  const handle = svg('circle', { r: 22, class: 'live-handle' });
  view.append(shadow, drop, arc, grad, u, svg('circle', { cx: CX, cy: CY, r: 5, class: 'live-dot' }));
  view.append(
    halo(svg('text', { x: tip[0] - 6, y: tip[1] + 16, 'text-anchor': 'end', class: 'live-name live-goal' }, '∇f')),
    halo(svg('text', { x: CX + 10, y: CY - 10, class: 'live-name' }, 'P')),
    triangle(...top),
    halo(svg('text', { x: top[0], y: top[1] + 18, 'text-anchor': 'middle' }, 'top')),
    halo(svg('text', { x: CX + 118 * t[0], y: CY + 118 * t[1] - 8, 'text-anchor': 'middle', class: 'live-name live-rule' }, 'tangent')),
    thetaName, uName, handle,
    svg('text', { x: 12, y: 20, class: 'live-title' }, 'Near P: directions u'),
  );

  function draw(theta) {
    const a = GA + (theta * Math.PI) / 180; // the angle of u in the plane
    const d = [Math.cos(a), -Math.sin(a)]; // on screen
    const along = GN * Math.cos((theta * Math.PI) / 180); // the slope, the shadow of ∇f on u
    set(uLine, { x1: CX - 130 * d[0], y1: CY - 130 * d[1], x2: CX + 130 * d[0], y2: CY + 130 * d[1] });
    set(u, { x2: CX + R * d[0], y2: CY + R * d[1] });
    set(uName, { x: CX + (R + 13) * d[0], y: CY + (R + 13) * d[1] + 4 });
    const foot = [CX + R * along * d[0], CY + R * along * d[1]];
    set(shadow, { x1: CX, y1: CY, x2: foot[0], y2: foot[1] });
    set(drop, { x1: tip[0], y1: tip[1], x2: foot[0], y2: foot[1] });
    // The arc for θ, from ∇f to u, the short way round.
    const r = 20;
    const a0 = -GA;
    const a1 = -a;
    const small = Math.abs(theta) < 4;
    arc.style.display = small ? 'none' : '';
    thetaName.style.display = small ? 'none' : '';
    set(arc, { d: `M${(CX + r * Math.cos(a0)).toFixed(1)} ${(CY + r * Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 ${theta > 0 ? 0 : 1} ${(CX + r * Math.cos(a1)).toFixed(1)} ${(CY + r * Math.sin(a1)).toFixed(1)}` });
    const mid = (a0 + a1) / 2;
    set(thetaName, { x: CX + (r + 10) * Math.cos(mid), y: CY + (r + 10) * Math.sin(mid) + 4 });
    set(handle, { cx: CX + R * d[0], cy: CY + R * d[1] });
  }
  return { view, draw, handle };
}

function rateView() {
  const view = svg('svg', { viewBox: '0 0 340 300', role: 'img', 'aria-label': 'The slope along u against the angle θ between u and the gradient. As u turns, the point traces the curve ‖∇f‖ cos θ.' });
  const [x0, y0, x1, y1] = BOX;
  view.append(svg('line', { x1: x0, y1: plotY(0), x2: x1, y2: plotY(0), class: 'live-axis' }));
  view.append(svg('line', { x1: x0, y1: y1, x2: x1, y2: y1, class: 'live-axis' }));
  view.append(svg('line', { x1: x0, y1: y0, x2: x0, y2: y1, class: 'live-axis' }));
  for (const t of STOPS) {
    view.append(svg('line', { x1: plotX(t), y1: y1, x2: plotX(t), y2: y1 + 4, class: 'live-axis' }));
    view.append(svg('text', { x: plotX(t), y: y1 + 17, 'text-anchor': 'middle' }, deg(t)));
  }
  for (const v of [-GN, 0, GN]) {
    view.append(svg('line', { x1: x0 - 4, y1: plotY(v), x2: x0, y2: plotY(v), class: 'live-axis' }));
    view.append(svg('text', { x: x0 - 7, y: plotY(v) + 4, 'text-anchor': 'end' }, v.toFixed(v ? 2 : 0).replace('-', '−')));
  }
  // The whole cosine, faint, and the part u has already swept, solid.
  let faint = '';
  for (let t = -180; t <= 180; t += 2) faint += `${t === -180 ? 'M' : 'L'}${plotX(t).toFixed(1)} ${plotY(GN * Math.cos((t * Math.PI) / 180)).toFixed(1)}`;
  view.append(svg('path', { d: faint, class: 'live-stroke live-goal live-dash live-thin', 'stroke-opacity': 0.45 }));
  const trace = svg('path', { class: 'live-stroke live-goal', 'stroke-width': 2.4 });
  const stem = svg('line', { class: 'live-axis', 'stroke-dasharray': '4 3' });
  const dot = svg('circle', { r: 5, class: 'live-dot' });
  view.append(trace, stem);
  for (const t of [-90, 90]) view.append(svg('circle', { cx: plotX(t), cy: plotY(0), r: 3.5, style: 'fill: var(--color-plot-rule);' }));
  view.append(
    halo(svg('text', { x: plotX(0), y: plotY(GN) - 10, 'text-anchor': 'middle', class: 'live-name live-goal' }, `‖∇f‖ = ${GN.toFixed(2)}`)),
    halo(svg('text', { x: plotX(90) + 6, y: plotY(0) - 24, class: 'live-name live-rule' }, 'along the')),
    halo(svg('text', { x: plotX(90) + 6, y: plotY(0) - 9, class: 'live-name live-rule' }, 'contour')),
    dot,
    svg('text', { x: (x0 + x1) / 2, y: 286, 'text-anchor': 'middle' }, 'angle θ between u and ∇f'),
    svg('text', { x: 12, y: 20, class: 'live-title' }, 'Slope along u = ‖∇f‖ cos θ'),
  );
  const seen = new Set();
  let prev = null;
  function draw(theta) {
    // Mark every whole degree swept since the last frame, so the trace has no gaps.
    const jump = prev === null || Math.abs(wrap(theta - prev)) > 30;
    const from = jump ? theta : prev;
    const delta = jump ? 0 : wrap(theta - prev);
    const steps = Math.ceil(Math.abs(delta));
    for (let i = 0; i <= steps; i += 1) {
      const d = Math.round(wrap(from + (delta * i) / Math.max(1, steps)));
      seen.add(d);
      if (Math.abs(d) === 180) { seen.add(180); seen.add(-180); }
    }
    prev = theta;
    let d = '';
    let pen = false;
    for (let t = -180; t <= 180; t += 1) {
      if (!seen.has(t)) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${plotX(t).toFixed(1)} ${plotY(GN * Math.cos((t * Math.PI) / 180)).toFixed(1)}`;
      pen = true;
    }
    trace.setAttribute('d', d);
    const v = GN * Math.cos((theta * Math.PI) / 180);
    set(dot, { cx: plotX(theta), cy: plotY(v) });
    set(stem, { x1: plotX(theta), y1: plotY(0), x2: plotX(theta), y2: plotY(v) });
  }
  return { view, draw, seen };
}

function mount(img) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');
  const map = mapView();
  const rate = rateView();
  views.append(map.view, rate.view);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', '∇f, and its shadow on u: the slope'], ['live-ink', 'direction u'], ['live-rule live-dash', 'tangent of the contour']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '-180', max: '180', step: '1', value: '50' });
  slider.setAttribute('aria-label', 'Angle θ between u and the gradient');
  controls.append(play, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueT = stat('angle θ');
  const valueS = stat('slope along u');
  stat('‖∇f‖').textContent = GN.toFixed(2);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, stats, say);

  let theta = 50;
  let running = false;
  let turned = 0; // degrees turned since Play
  let hold = 0;
  let clock = 0;
  let last = 0;

  function draw() {
    const slope = GN * Math.cos((theta * Math.PI) / 180);
    map.draw(theta);
    rate.draw(theta);
    valueT.textContent = deg(theta);
    valueS.textContent = (Math.abs(slope) < 0.005 ? 0 : slope).toFixed(2).replace('-', '−');
    slider.value = String(Math.round(theta));
    slider.setAttribute('aria-valuetext', `θ = ${Math.round(theta)} degrees, slope ${slope.toFixed(2)}`);
    const at = Math.round(theta);
    figure.classList.toggle('is-best', at === 0);
    const text = at === 0
      ? `u points along ∇f: the slope is ‖∇f‖ = ${GN.toFixed(2)}, the steepest climb of all. No other direction gets there, because cos θ = 1 only at θ = 0.`
      : Math.abs(at) === 90
        ? 'u runs along the contour: the slope is 0, the height does not change. So the contour’s tangent is at a right angle to ∇f.'
        : Math.abs(at) === 180
          ? `u points against ∇f: the slope is −${GN.toFixed(2)}, the steepest way down.`
          : `The slope along u is the shadow of ∇f on u: ${GN.toFixed(2)} × cos ${deg(theta)} = ${slope.toFixed(2).replace('-', '−')}. ${slope > 0 ? 'Uphill' : 'Downhill'}, but ${Math.abs(at) < 90 ? 'less steeply than along ∇f' : 'less steeply than against ∇f'}.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.min(50, now - last);
    last = now;
    if (reduce) {
      clock += dt;
      if (clock >= STEP_MS) {
        clock = 0;
        const step = Math.min(STEP, 360 - turned);
        theta = wrap(theta + step);
        turned += step;
        draw();
      }
    } else if (hold > 0) hold -= dt;
    else {
      let step = Math.min(dt * SPEED, 360 - turned); // one full turn, back to where it started
      let next = theta + step;
      for (const mark of STOPS) {
        if (theta < mark - 0.01 && next >= mark) {
          step -= next - mark;
          next = mark;
          hold = REST_MS;
        }
      }
      turned += step;
      theta = wrap(next);
      draw();
    }
    if (turned >= 360 - 1e-6) return stop();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    turned = 0;
    hold = 0;
    clock = 0;
    if (rate.seen.size >= 361) rate.seen.clear();
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    theta = Number(slider.value);
    stop();
  });

  // Dragging u by its tip: θ follows the pointer's direction from P, and
  // settles on 0, ±90 or 180 when it is close.
  function follow(event) {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(map.view.getScreenCTM().inverse());
    const a = Math.atan2(CY - at.y, at.x - CX);
    let t = wrap(Math.round(((a - GA) * 180) / Math.PI));
    for (const mark of STOPS) if (Math.abs(t - mark) < 4) t = wrap(mark);
    theta = t;
    stop();
  }
  map.handle.addEventListener('pointerdown', (event) => {
    map.handle.setPointerCapture(event.pointerId);
    figure.classList.add('is-dragging');
    follow(event);
  });
  map.handle.addEventListener('pointermove', (event) => { if (map.handle.hasPointerCapture(event.pointerId)) follow(event); });
  const release = () => figure.classList.remove('is-dragging');
  map.handle.addEventListener('pointerup', release);
  map.handle.addEventListener('pointercancel', release);

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="turn"]')) mount(img);
