// The moving version of race.svg.
//
// f(x) = ½xᵀAx − bᵀx with A = [[3, 2], [2, 6]], b = (2, −8), x* = (2, −2), from
// x₀ = (−2, −2). Conjugate gradient and steepest descent start together. Their
// first step is the same. At x₁ the picture stops to build the next direction
// of conjugate gradient: the residual r₁ (where steepest descent goes), plus
// the correction β₁d₀, gives d₁, drawn scaled by α₁ so that it ends at x*.
// Then conjugate gradient lands on x* while steepest descent zigzags on.
// Play runs it; the slider moves through it. With reduced motion Play moves
// one stage at a time, without sliding. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const A = [[3, 2], [2, 6]];
const B = [2, -8];
const XS = [2, -2];
const X0 = [-2, -2];
const LAM = [2, 7];
const VEC = [[-2 / Math.sqrt(5), 1 / Math.sqrt(5)], [1 / Math.sqrt(5), 2 / Math.sqrt(5)]];
const K = 50; // pixels per unit; the point (0, −1.5) sits at (170, 141), as in race.svg
const CX = 170;
const CY = 141 - K * 1.5;
const SD_STEPS = 9;
const END = SD_STEPS + 1; // time 0–1 first step, 1–2 the bend, then one step per unit
const UNIT_MS = 1100;
const STILL_MS = 1600;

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
const mul = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const sub = (u, v) => [u[0] - v[0], u[1] - v[1]];
const along = (x, a, d) => [x[0] + a * d[0], x[1] + a * d[1]];
const lerp = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
const ease = (u) => u * u * (3 - 2 * u);
const clamp = (u) => Math.max(0, Math.min(1, u));
const errorA = (x) => { const e = sub(x, XS); return Math.sqrt(dot(e, mul(A, e))); };

// Both runs, computed once.
const CG = (() => {
  let x = X0;
  let r = sub(B, mul(A, x));
  let d = r;
  const out = { x: [x], r: [r], d: [d], a: [], beta: [] };
  for (let k = 0; k < 2; k += 1) {
    const rr = dot(r, r);
    const Ad = mul(A, d);
    const a = rr / dot(d, Ad);
    x = along(x, a, d);
    r = sub(r, [a * Ad[0], a * Ad[1]]);
    const beta = dot(r, r) / rr;
    d = along(r, beta, d);
    out.x.push(x); out.r.push(r); out.d.push(d); out.a.push(a); out.beta.push(beta);
  }
  return out;
})();
const SD = (() => {
  const xs = [X0];
  for (let k = 0; k < SD_STEPS; k += 1) {
    const x = xs.at(-1);
    const r = sub(B, mul(A, x));
    xs.push(along(x, dot(r, r) / dot(r, mul(A, r)), r));
  }
  return xs;
})();
const X1 = CG.x[1];
const TIP_R = along(X1, CG.a[1], CG.r[1]); // x₁ + α₁r₁
const TIP_D = along(TIP_R, CG.a[1] * CG.beta[0], CG.d[0]); // + α₁β₁d₀ = x*

const P = (x) => [CX + K * x[0], CY - K * x[1]];
const fmt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

function marker(id, cls) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: `live-head ${cls}` }));
  return m;
}

// Where each method is at time t, and how many steps it has finished.
function cgAt(t) {
  if (t <= 1) return { at: lerp(X0, X1, ease(clamp(t))), done: t >= 1 ? 1 : 0 };
  if (t <= 2) return { at: X1, done: 1 };
  return { at: lerp(X1, XS, ease(clamp(t - 2))), done: t >= 3 ? 2 : 1 };
}
function sdAt(t) {
  if (t <= 1) return { at: lerp(SD[0], SD[1], ease(clamp(t))), done: t >= 1 ? 1 : 0 };
  if (t <= 2) return { at: SD[1], done: 1 };
  const k = Math.min(SD_STEPS - 1, Math.floor(t - 1)); // the step under way, from SD[k] to SD[k + 1]
  const u = clamp(t - 1 - k);
  return { at: lerp(SD[k], SD[k + 1], ease(u)), done: u >= 1 ? k + 1 : k };
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 260', role: 'img', 'aria-label': 'Conjugate gradient and steepest descent on the same contours from the same start. Conjugate gradient bends its second direction and reaches the minimum in two steps; steepest descent zigzags.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'race-clip' });
  clip.append(svg('rect', { x: 10, y: 32, width: 320, height: 218 }));
  defs.append(marker('race-goal', 'live-goal'), marker('race-rule', 'live-rule'), clip);
  const field = svg('g', { 'clip-path': 'url(#race-clip)' });
  for (let k = 1; k <= 6; k += 1) {
    const c = 48 * (k / 4) ** 2;
    const points = [];
    for (let i = 0; i <= 96; i += 1) {
      const t = (2 * Math.PI * i) / 96;
      const u = [Math.sqrt(c / LAM[0]) * Math.cos(t), Math.sqrt(c / LAM[1]) * Math.sin(t)];
      points.push(fmt(P([XS[0] + u[0] * VEC[0][0] + u[1] * VEC[1][0], XS[1] + u[0] * VEC[0][1] + u[1] * VEC[1][1]])));
    }
    field.append(svg('path', { d: `M${points.join('L')}Z`, class: 'live-level', 'stroke-width': 1.2 }));
  }
  const sdPath = svg('path', { class: 'live-stroke live-rule', 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
  const sdDots = SD.slice(2).map(() => svg('circle', { r: 2.4, style: 'fill: var(--color-plot-rule)' }));
  const bendR = svg('line', { class: 'live-stroke live-rule', 'stroke-width': 1.6, 'marker-end': 'url(#race-rule)' });
  const bendB = svg('line', { class: 'live-stroke live-goal live-dash', 'stroke-width': 1.6, 'marker-end': 'url(#race-goal)' });
  const nameR = svg('text', { class: 'live-name', 'text-anchor': 'end', style: 'fill: var(--color-plot-rule); font-weight: 600' }, 'r₁');
  const nameB = svg('text', { class: 'live-name live-goal', style: 'font-weight: 600' }, 'β₁d₀');
  const cgPath = svg('path', { class: 'live-stroke live-goal', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const nameD = svg('text', { class: 'live-name live-goal', style: 'font-weight: 600' }, 'd₁');
  const dot0 = svg('circle', { r: 4.5, class: 'live-dot', style: 'fill: var(--color-figure)' });
  set(dot0, { cx: P(X0)[0], cy: P(X0)[1] });
  const goal = svg('circle', { r: 5, class: 'live-dot', style: 'fill: var(--color-plot-goal)' });
  set(goal, { cx: P(XS)[0], cy: P(XS)[1] });
  const sdDot = svg('circle', { r: 4.5, class: 'live-dot', style: 'fill: var(--color-plot-rule)' });
  const cgDot = svg('circle', { r: 5, class: 'live-dot', style: 'fill: var(--color-plot-goal)' });
  const label = (x, text, dx, dy, anchor = 'start', cls = '') => svg('text', { x: (P(x)[0] + dx).toFixed(1), y: (P(x)[1] + dy).toFixed(1), 'text-anchor': anchor, class: `live-name ${cls}`, style: cls ? 'font-weight: 600' : 'fill: var(--color-ink); font-weight: 600' }, text);
  const name1 = label(X1, 'x₁', -2, -11, 'middle');
  view.append(defs, field, bendR, bendB, sdPath, ...sdDots, cgPath, nameR, nameB, nameD, dot0, goal, sdDot, cgDot,
    label(X0, 'x₀', -9, 4, 'end'), name1, label(XS, 'x*', 10, -6, 'start', 'live-goal'),
    svg('text', { x: 12, y: 20, class: 'live-title' }, 'The same start, two methods'));

  const key = html('ul', 'live-key');
  for (const [cls, text] of [['live-goal', 'conjugate gradient'], ['live-rule', 'steepest descent, and its direction r₁'], ['live-goal live-dash', 'correction β₁d₀']]) {
    const item = html('li');
    item.append(html('i', cls), text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(END * 100), step: '1', value: '0' });
  slider.setAttribute('aria-label', 'Time in the race');
  controls.append(play, slider);
  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueC = stat('CG error');
  const valueS = stat('SD error');
  const valueK = stat('SD steps');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  let t = END; // the whole race first, like the plain picture; Play runs it from the start
  let running = false;
  let last = 0;
  let timer = 0;

  function segment(node, a, b, u, stop) {
    const [p, q] = [P(a), P(b)];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) * u;
    node.style.display = len < stop + 3 ? 'none' : '';
    if (len < stop + 3) return;
    const end = lerp(p, q, u);
    const back = stop / len;
    set(node, { x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: (end[0] - (end[0] - p[0]) * back).toFixed(1), y2: (end[1] - (end[1] - p[1]) * back).toFixed(1) });
  }

  function draw() {
    const cg = cgAt(t);
    const sd = sdAt(t);
    const sdPoints = [...SD.slice(0, sd.done + 1), sd.at];
    sdPath.setAttribute('d', `M${sdPoints.map((x) => fmt(P(x))).join('L')}`);
    sdDots.forEach((node, k) => {
      node.style.display = k + 2 <= sd.done ? '' : 'none';
      set(node, { cx: P(SD[k + 2])[0].toFixed(1), cy: P(SD[k + 2])[1].toFixed(1) });
    });
    const cgPoints = [...CG.x.slice(0, cg.done + 1), cg.at];
    cgPath.setAttribute('d', `M${cgPoints.map((x) => fmt(P(x))).join('L')}`);
    // The bend: r₁ grows, then β₁d₀ is added to its tip; d₁ is the path that follows.
    const b = t - 1;
    segment(bendR, X1, TIP_R, ease(clamp(b / 0.4)), 1);
    segment(bendB, TIP_R, TIP_D, ease(clamp((b - 0.45) / 0.35)), 5);
    const showR = b > 0.25;
    const showB = b > 0.7;
    nameR.style.display = showR ? '' : 'none';
    nameB.style.display = showB ? '' : 'none';
    set(nameR, { x: (P(TIP_R)[0] - 8).toFixed(1), y: (P(TIP_R)[1] + 12).toFixed(1) });
    set(nameB, { x: ((P(TIP_R)[0] + P(TIP_D)[0]) / 2 + 2).toFixed(1), y: ((P(TIP_R)[1] + P(TIP_D)[1]) / 2 + 17).toFixed(1) });
    const mid = lerp(P(X1), P(XS), 0.45);
    set(nameD, { x: (mid[0] + 8).toFixed(1), y: (mid[1] - 4).toFixed(1) });
    nameD.style.display = t > 1.85 ? '' : 'none';
    name1.style.display = t >= 1 ? '' : 'none';
    set(cgDot, { cx: P(cg.at)[0].toFixed(1), cy: P(cg.at)[1].toFixed(1) });
    set(sdDot, { cx: P(sd.at)[0].toFixed(1), cy: P(sd.at)[1].toFixed(1) });
    sdDot.style.display = t < 0.02 || t > 1 ? '' : 'none'; // in the first step the two points are one

    valueK.textContent = String(sd.done);
    valueC.textContent = errorA(cg.at) < 5e-4 ? '0' : errorA(cg.at).toFixed(3);
    valueS.textContent = errorA(sd.at).toFixed(3);
    slider.setAttribute('aria-valuetext', `conjugate gradient ${cg.done} steps, steepest descent ${sd.done} steps`);
    figure.classList.toggle('is-best', t >= 3);
    const text = t <= 0
      ? 'Both methods start at x₀ and first step along the residual r₀ = −∇f. The errors are measured in the A-norm.'
      : t <= 1
        ? 'The first step is the same for both: along r₀, to the lowest point on that line, x₁.'
        : t <= 2
          ? 'At x₁ steepest descent turns along the new residual r₁, at a right angle. Conjugate gradient bends r₁ by one correction, β₁d₀, and the bent direction d₁ points at x*.'
          : t < 3
            ? 'Second step: conjugate gradient goes along d₁, steepest descent along r₁.'
            : `Conjugate gradient is at x* after 2 steps, n = 2. Steepest descent, after ${sd.done}, is still ${errorA(sd.at).toFixed(3)} away in the A-norm.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    t = Math.min(END, t + Math.max(0, now - last) / UNIT_MS); // a frame's time can be just before the click
    last = now;
    slider.value = String(Math.round(t * 100));
    draw();
    if (t >= END) stop();
    else requestAnimationFrame(frame);
  }
  function tick() {
    if (!running || !figure.isConnected) return;
    t = Math.min(END, Math.floor(t + 1e-9) + 1);
    slider.value = String(Math.round(t * 100));
    draw();
    if (t >= END) stop();
    else timer = setTimeout(tick, STILL_MS);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (t >= END) t = 0;
    running = true;
    play.textContent = 'Pause';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw();
      timer = setTimeout(tick, 400);
      return;
    }
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    stop();
    t = Number(slider.value) / 100;
    draw();
  });

  slider.value = String(Math.round(t * 100));
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="race"]')) mount(img);
