// The moving version of stretch.svg and stretch-round.svg.
//
// f(x) = ½xᵀAx − bᵀx with A = [[3, 2], [2, 6]], b = (2, −8), x* = (2, −2), from
// x₀ = (−2, −2). The plane is drawn through the map A^(s/2), scaled so that
// areas stay the same: s = 0 is the plane of x, s = 1 is y = A^(1/2)x (up to
// that scale), where the contours are circles. The first direction d₀ can be
// turned; the second step goes along the direction conjugate to it and ends at
// x*. Play stretches the plane (or, at the end, lets it back); nothing moves
// until it is pressed. With reduced motion Play jumps to the other end.
// Without JavaScript the two plain pictures stay.
const NS = 'http://www.w3.org/2000/svg';
const A = [[3, 2], [2, 6]];
const B = [2, -8];
const XS = [2, -2];
const X0 = [-2, -2];
const LAM = [2, 7]; // eigenvalues of A, with the unit eigenvectors below
const VEC = [[-2 / Math.sqrt(5), 1 / Math.sqrt(5)], [1 / Math.sqrt(5), 2 / Math.sqrt(5)]];
const W = 340;
const H = 300;
const CX = 226;
const CY = 164;
const K = 36; // pixels per unit
const BOX = [10, 32, 330, 288];
const PLAY_MS = 2600;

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
const ease = (u) => u * u * (3 - 2 * u);

// A^(s/2) / det(A)^(s/4): the stretch at s, keeping areas.
function stretch(s) {
  const g = LAM.map((l) => (Math.sqrt(l) / Math.sqrt(Math.sqrt(LAM[0] * LAM[1]))) ** s);
  return [0, 1].map((i) => [0, 1].map((j) => g[0] * VEC[0][i] * VEC[0][j] + g[1] * VEC[1][i] * VEC[1][j]));
}

// The two steps for a first direction at deg degrees.
function steps(deg) {
  const t = (deg * Math.PI) / 180;
  const d0 = [Math.cos(t), Math.sin(t)];
  const r0 = sub(B, mul(A, X0));
  const a0 = dot(d0, r0) / dot(d0, mul(A, d0));
  const x1 = [X0[0] + a0 * d0[0], X0[1] + a0 * d0[1]];
  return { d0, x1 };
}
const energy = (x) => { const e = sub(x, XS); return dot(e, mul(A, e)); };

function marker(id, cls) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: `live-head ${cls}` }));
  return m;
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The contours of f, a square grid and two conjugate steps from x0 to x*, drawn in a plane that can be stretched by the square root of A until the contours are circles.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'stretch-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  defs.append(marker('stretch-head', 'live-goal'), clip);
  const field = svg('g', { 'clip-path': 'url(#stretch-clip)' });
  const grid = Array.from({ length: 50 }, () => field.appendChild(svg('line', { class: 'live-level', 'stroke-width': 0.7, opacity: 0.55 })));
  const levels = [1, 2, 3, 4, 5].map(() => field.appendChild(svg('path', { class: 'live-level', 'stroke-width': 1.2 })));
  const touch = field.appendChild(svg('path', { class: 'live-stroke live-ink', 'stroke-width': 1.3 }));
  const line = field.appendChild(svg('line', { class: 'live-stroke live-dash', 'stroke-width': 1.1, style: 'stroke: var(--color-muted)' }));
  const step0 = svg('line', { class: 'live-stroke live-goal', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'marker-end': 'url(#stretch-head)' });
  const step1 = svg('line', { class: 'live-stroke live-goal', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'marker-end': 'url(#stretch-head)' });
  const arc = svg('path', { class: 'live-stroke live-ink', 'stroke-width': 1.2 });
  const angle = svg('text', { class: 'live-name', 'text-anchor': 'middle', 'paint-order': 'stroke', style: 'fill: var(--color-ink); stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round; font-weight: 600' });
  const dots = [0, 1, 2].map((n) => svg('circle', { r: n === 2 ? 5 : 4.5, class: 'live-dot', style: `fill: var(--color-${n === 2 ? 'plot-goal' : 'figure'})` }));
  const names = [0, 1, 2].map((n) => svg('text', { class: `live-name${n === 2 ? ' live-goal' : ''}`, style: n === 2 ? 'font-weight: 600' : 'fill: var(--color-ink); font-weight: 600' }));
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(defs, field, step0, step1, arc, angle, ...dots, ...names, title);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'the two conjugate steps'], ['live-ink', 'the contour where the first step stops']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const stretchSlider = html('input');
  Object.assign(stretchSlider, { type: 'range', min: '0', max: '100', step: '1', value: '0' });
  stretchSlider.setAttribute('aria-label', 'How far the plane is stretched');
  controls.append(play, html('label', null, 'stretch'), stretchSlider);
  const turn = html('div', 'live-controls');
  const turnSlider = html('input');
  Object.assign(turnSlider, { type: 'range', min: '0', max: '179', step: '1', value: '30' });
  turnSlider.setAttribute('aria-label', 'Angle of the first direction');
  turn.append(html('label', null, 'first direction'), turnSlider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueS = stat('stretch s');
  const valueR = stat('axis ratio');
  const valueA = stat('angle at x₁');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, turn, stats, say);

  let s = 0;
  let deg = 30;
  let running = false;
  let from = 0;
  let to = 1;
  let start = 0;

  function draw() {
    const M = stretch(s);
    const P = (x) => { const u = mul(M, sub(x, XS)); return [CX + K * u[0], CY - K * u[1]]; };
    const fmt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    // The square grid of x, carried along by the stretch.
    let n = 0;
    for (let k = -10; k < 15; k += 1) {
      for (const [a, b] of [[[k, -14], [k, 12]], [[-10, k - 12], [14, k - 12]]]) {
        const [p, q] = [P(a), P(b)];
        set(grid[n], { x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: q[0].toFixed(1), y2: q[1].toFixed(1) });
        n += 1;
      }
    }
    const contour = (c) => {
      const points = [];
      for (let i = 0; i <= 96; i += 1) {
        const t = (2 * Math.PI * i) / 96;
        const u = [Math.sqrt(c / LAM[0]) * Math.cos(t), Math.sqrt(c / LAM[1]) * Math.sin(t)];
        points.push(fmt(P([XS[0] + u[0] * VEC[0][0] + u[1] * VEC[1][0], XS[1] + u[0] * VEC[0][1] + u[1] * VEC[1][1]])));
      }
      return `M${points.join('L')}Z`;
    };
    levels.forEach((path, k) => path.setAttribute('d', contour(48 * ((k + 1) / 4) ** 2)));
    const { d0, x1 } = steps(deg);
    touch.setAttribute('d', contour(energy(x1)));
    const [la, lb] = [P([X0[0] - 3 * d0[0], X0[1] - 3 * d0[1]]), P([X0[0] + 12 * d0[0], X0[1] + 12 * d0[1]])];
    set(line, { x1: la[0].toFixed(1), y1: la[1].toFixed(1), x2: lb[0].toFixed(1), y2: lb[1].toFixed(1) });
    const [p0, p1, ps] = [P(X0), P(x1), P(XS)];
    const arrow = (node, a, b, stop) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      node.style.display = len < stop + 4 ? 'none' : '';
      if (len < stop + 4) return;
      set(node, { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: (b[0] - (stop * (b[0] - a[0])) / len).toFixed(1), y2: (b[1] - (stop * (b[1] - a[1])) / len).toFixed(1) });
    };
    arrow(step0, p0, p1, 6);
    arrow(step1, p1, ps, 7);
    [p0, p1, ps].forEach((p, k) => set(dots[k], { cx: p[0].toFixed(1), cy: p[1].toFixed(1) }));

    // The angle at x₁ between the way back to x₀ and the way on to x*.
    const back = [p0[0] - p1[0], p0[1] - p1[1]];
    const on = [ps[0] - p1[0], ps[1] - p1[1]];
    const lb2 = Math.hypot(...back);
    const lo = Math.hypot(...on);
    const done = lo < 6 || lb2 < 1; // the first step ends at x*, or so near it that the angle cannot be seen
    let corner = null;
    if (!done) {
      const u = [back[0] / lb2, back[1] / lb2];
      const v = [on[0] / lo, on[1] / lo];
      corner = (Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) * 180) / Math.PI;
      if (Math.abs(corner - 90) < 0.5) {
        const r = 11;
        arc.setAttribute('d', `M${fmt([p1[0] + r * u[0], p1[1] + r * u[1]])}L${fmt([p1[0] + r * (u[0] + v[0]), p1[1] + r * (u[1] + v[1])])}L${fmt([p1[0] + r * v[0], p1[1] + r * v[1]])}`);
      } else {
        const r = 16;
        const sweep = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0;
        arc.setAttribute('d', `M${fmt([p1[0] + r * u[0], p1[1] + r * u[1]])}A${r} ${r} 0 0 ${sweep} ${fmt([p1[0] + r * v[0], p1[1] + r * v[1]])}`);
      }
      const m = [u[0] + v[0], u[1] + v[1]];
      const lm = Math.hypot(...m) || 1;
      set(angle, { x: (p1[0] + (36 * m[0]) / lm).toFixed(1), y: (p1[1] + (36 * m[1]) / lm + 4).toFixed(1) });
      angle.textContent = `${corner.toFixed(0)}°`;
    }
    arc.style.display = done ? 'none' : '';
    angle.style.display = done ? 'none' : '';

    // Names: x in the plane of x, y once it is fully stretched.
    const letter = s >= 0.995 ? 'y' : 'x';
    // The side of the search line away from x*.
    const side = (() => {
      const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (l < 1) return [0, -1];
      let q = [(p1[1] - p0[1]) / l, -(p1[0] - p0[0]) / l];
      if (q[0] * (ps[0] - p0[0]) + q[1] * (ps[1] - p0[1]) > 0) q = [-q[0], -q[1]];
      return q;
    })();
    // Each name sits diagonally off the line: x₀'s behind the start, x₁'s past the stop (outside the corner),
    // so they stay apart even when the first step is short.
    const fwd = (() => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); return l < 1 ? [1, 0] : [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l]; })();
    const diag = (p, t, r) => { const v = [side[0] + t * fwd[0], side[1] + t * fwd[1]]; const l = Math.hypot(...v); return [p[0] + (r * v[0]) / l, p[1] + (r * v[1]) / l]; };
    const n0 = diag(p0, -1, 20);
    const n1 = done ? [p1[0], p1[1] - 14] : diag(p1, 1, 20);
    set(names[0], { x: n0[0].toFixed(1), y: (n0[1] + 4).toFixed(1), 'text-anchor': 'middle' });
    set(names[1], { x: n1[0].toFixed(1), y: (n1[1] + 4).toFixed(1), 'text-anchor': 'middle' });
    set(names[2], { x: (ps[0] + 10).toFixed(1), y: (ps[1] + 17).toFixed(1) });
    names[0].textContent = `${letter}₀`;
    names[1].textContent = `${letter}₁`;
    names[2].textContent = `${letter}*`;
    names[1].style.display = done ? 'none' : '';
    const power = (lead, exponent, tail = '') => {
      title.replaceChildren(lead, svg('tspan', { 'baseline-shift': 'super', 'font-size': 9 }, exponent), tail);
    };
    if (s <= 0.005) title.replaceChildren('The plane of x');
    else if (s >= 0.995) power('Stretched: y = A', '1/2', 'x');
    else power('Stretching by A', `${(s / 2).toFixed(2)}`);

    valueS.textContent = s.toFixed(2);
    valueR.textContent = `${(Math.sqrt(LAM[1] / LAM[0]) ** (1 - s)).toFixed(2)} : 1`;
    valueA.textContent = corner == null ? '–' : `${corner.toFixed(0)}°`;
    stretchSlider.setAttribute('aria-valuetext', `s = ${s.toFixed(2)}`);
    turnSlider.setAttribute('aria-valuetext', `${deg} degrees`);
    const right = corner != null && Math.abs(corner - 90) < 0.5;
    figure.classList.toggle('is-best', right);
    const text = done
      ? 'x* lies on (or right next to) this line, so the first step already lands on x*.'
      : right
        ? 'Fully stretched: the contours are circles and the two steps meet at a right angle. Conjugate directions are the ones that become perpendicular.'
        : s <= 0.005
          ? `The first step stops where its line touches a contour; the conjugate step goes from there straight to x*. They meet at ${corner.toFixed(0)}°, not 90°.`
          : `Stretching: the ellipses round off, and the angle at x₁ moves towards 90°.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const u = Math.min(1, Math.max(0, now - start) / PLAY_MS); // a frame's time can be just before the click
    s = from + (to - from) * ease(u);
    stretchSlider.value = String(Math.round(s * 100));
    draw();
    if (u < 1) requestAnimationFrame(frame);
    else stop();
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    from = s;
    to = s < 0.995 ? 1 : 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s = to;
      stretchSlider.value = String(Math.round(s * 100));
      draw();
      return;
    }
    running = true;
    play.textContent = 'Pause';
    start = performance.now();
    requestAnimationFrame(frame);
  });
  stretchSlider.addEventListener('input', () => {
    stop();
    s = Number(stretchSlider.value) / 100;
    draw();
  });
  turnSlider.addEventListener('input', () => {
    deg = Number(turnSlider.value);
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="stretch"]')) mount(img);
