// The moving version of shape.svg.
//
// The surface z = ½ xᵀAx over the unit disc, for a symmetric 2×2 matrix A
// whose eigenvectors stay fixed (q1 at 30° from the x axis, q2 at right angles
// to it) and whose two eigenvalues are the sliders. Beside it, the same
// surface seen from above as level sets. Play walks the eigenvalues once
// around: bowl, trough, saddle, ridge, cap and back. With reduced motion, Play
// jumps to the next shape instead. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const TILT = Math.PI / 6;
const Q = [[Math.cos(TILT), Math.sin(TILT)], [-Math.sin(TILT), Math.cos(TILT)]];

// The camera, the same as in the plain picture. It looks along neither
// eigenvector, so both curves show their bend.
const AZ = (-75 * Math.PI) / 180;
const EL = Math.PI / 6;
const ZS = 0.7;
const SC = 120; // pixels per unit in the surface view
const [SX, SY] = [170, 168];

// The view from above.
const CX = 170;
const CY = 166;
const R = 112;

const ZERO = 0.05; // an eigenvalue this small counts as zero
const LEVELS = [0.08, 0.25, 0.5, 0.8];
const TOUR = [[1.6, 0.8], [1.6, 0], [1.6, -1.2], [0, -1.2], [-1, -1.6], [-1, 0], [-1, 1.2], [0, 1.2], [1.6, 0.8]];
const MOVE_MS = 1400;
const HOLD_MS = 1100;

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
const fmt = (v) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(1)).replace('-', '−');
const sign = (l) => (l > ZERO ? 1 : l < -ZERO ? -1 : 0);
const tone = (l) => ['live-rule', 'live-ink', 'live-goal'][sign(l) + 1];

// The form in eigen-coordinates: ½(λ1 c1² + λ2 c2²).
const form = ([l1, l2]) => (x, y) => {
  const c1 = x * Q[0][0] + y * Q[0][1];
  const c2 = x * Q[1][0] + y * Q[1][1];
  return 0.5 * (l1 * c1 * c1 + l2 * c2 * c2);
};

function project(x, y, z) {
  const xr = x * Math.cos(AZ) - y * Math.sin(AZ);
  const yr = x * Math.sin(AZ) + y * Math.cos(AZ);
  return [SX + SC * xr, SY - SC * (ZS * z * Math.cos(EL) + yr * Math.sin(EL)), yr * Math.cos(EL) - ZS * z * Math.sin(EL)];
}

// Is the point (x, y, z) hidden by the surface q? Walk from it towards the
// camera: it is hidden when the line of sight crosses the surface.
function hidden(q, x, y, z) {
  const dx = -Math.cos(EL) * Math.sin(AZ);
  const dy = -Math.cos(EL) * Math.cos(AZ);
  const dz = Math.sin(EL) / ZS;
  const inside = (px, py) => px * px + py * py <= 1;
  let under = inside(x, y) ? q(x, y) > z + 0.004 : null;
  for (let t = 0.03; t < 3; t += 0.03) {
    const px = x + t * dx;
    const py = y + t * dy;
    if (!inside(px, py)) continue;
    const below = q(px, py) > z + t * dz + 0.004;
    if (under === null) under = below;
    else if (below !== under) return true;
  }
  return false;
}

function marker(id, cls) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: `live-head ${cls}` }));
  return m;
}

function surfaceView() {
  const view = svg('svg', { viewBox: '0 0 340 300', role: 'img', 'aria-label': 'The surface z = ½xᵀAx over the unit disc, with the curves along the two eigenvectors drawn on it.' });
  const NR = 7;
  const NT = 40;
  const faces = [];
  for (let i = 0; i < NR; i += 1) {
    for (let j = 0; j < NT; j += 1) {
      const r = [i / NR, (i + 1) / NR];
      const t = [(2 * Math.PI * j) / NT, (2 * Math.PI * (j + 1)) / NT];
      faces.push([[r[0], t[0]], [r[1], t[0]], [r[1], t[1]], [r[0], t[1]]].map(([a, b]) => [a * Math.cos(b), a * Math.sin(b)]));
    }
  }
  const pool = faces.map(() => view.appendChild(svg('path', { class: 'live-face', 'stroke-linejoin': 'round' })));
  const curves = [0, 1].map(() => Array.from({ length: 40 }, () => view.appendChild(svg('line', { class: 'live-stroke', 'stroke-linecap': 'round' }))));
  const names = ['q₁', 'q₂'].map((name) => view.appendChild(svg('text', { class: 'live-name', 'text-anchor': 'middle' }, name)));
  const dot = view.appendChild(svg('circle', { r: 3.5, class: 'live-mark' }));
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'The surface z = ½xᵀAx'));

  function draw(ls) {
    const q = form(ls);
    const seen = faces.map((corners) => {
      const points = corners.map(([x, y]) => project(x, y, q(x, y)));
      return { points, depth: points.reduce((s, p) => s + p[2], 0) / 4, z: corners.reduce((s, [x, y]) => s + q(x, y), 0) / 4 };
    });
    seen.sort((a, b) => b.depth - a.depth);
    seen.forEach((face, n) => {
      const share = Math.round(10 + 48 * Math.min(1, Math.abs(face.z) / 0.85));
      pool[n].setAttribute('d', `M${face.points.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`);
      pool[n].style.fill = `color-mix(in srgb, var(${face.z >= 0 ? '--color-plot-green' : '--color-plot-rule'}) ${share}%, var(--color-figure))`;
    });
    // The curves along q1 and q2, with the parts behind the surface faint and dashed.
    curves.forEach((segments, e) => {
      const [ux, uy] = Q[e];
      const cls = tone(ls[e]);
      segments.forEach((line, k) => {
        const [a, b, m] = [k, k + 1, k + 0.5].map((v) => -1 + (2 * v) / segments.length);
        const from = project(a * ux, a * uy, q(a * ux, a * uy));
        const to = project(b * ux, b * uy, q(b * ux, b * uy));
        set(line, { x1: from[0].toFixed(1), y1: from[1].toFixed(1), x2: to[0].toFixed(1), y2: to[1].toFixed(1), class: `live-stroke ${cls}${hidden(q, m * ux, m * uy, q(m * ux, m * uy)) ? ' live-behind' : ''}` });
      });
      // The name goes beyond whichever end of the curve lies farther from the middle on screen.
      const middle = project(0, 0, 0);
      const ends = [1, -1].map((k) => project(k * ux, k * uy, q(k * ux, k * uy)));
      const far = (p) => Math.hypot(p[0] - middle[0], p[1] - middle[1]);
      const end = far(ends[0]) >= far(ends[1]) ? ends[0] : ends[1];
      const length = far(end) || 1;
      set(names[e], { x: (end[0] + (14 * (end[0] - middle[0])) / length).toFixed(1), y: (end[1] + (14 * (end[1] - middle[1])) / length + 4).toFixed(1), class: `live-name ${cls}` });
    });
    const o = project(0, 0, 0);
    set(dot, { cx: o[0].toFixed(1), cy: o[1].toFixed(1) });
    dot.classList.toggle('live-behind', hidden(q, 0, 0, 0));
  }
  return { view, draw };
}

// Marching squares over [-1, 1]²: the level set q = level as path data.
const N = 40;
function levelPath(q, level) {
  const at = (i, j) => [-1 + (2 * i) / N, -1 + (2 * j) / N];
  const v = [];
  for (let i = 0; i <= N; i += 1) {
    v.push([]);
    for (let j = 0; j <= N; j += 1) v[i].push(q(...at(i, j)) - level);
  }
  const cross = (p, a, pb, b) => {
    const s = a / (a - b);
    return [p[0] + s * (pb[0] - p[0]), p[1] + s * (pb[1] - p[1])];
  };
  const toView = ([x, y]) => `${(CX + R * x).toFixed(1)} ${(CY - R * y).toFixed(1)}`;
  let d = '';
  for (let i = 0; i < N; i += 1) {
    for (let j = 0; j < N; j += 1) {
      const corners = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const values = [v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]];
      const points = [];
      for (let e = 0; e < 4; e += 1) {
        const a = values[e];
        const b = values[(e + 1) % 4];
        points.push((a > 0) !== (b > 0) ? cross(corners[e], a, corners[(e + 1) % 4], b) : null);
      }
      const found = points.filter(Boolean);
      if (found.length === 2) d += `M${toView(found[0])}L${toView(found[1])}`;
      else if (found.length === 4) {
        const centre = q(...at(i + 0.5, j + 0.5)) - level;
        const pairs = (centre > 0) === (values[0] > 0) ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
        for (const [a, b] of pairs) d += `M${toView(points[a])}L${toView(points[b])}`;
      }
    }
  }
  return d;
}

function mapView() {
  const view = svg('svg', { viewBox: '0 0 340 300', role: 'img', 'aria-label': 'The same surface seen from above: its level sets over the unit disc, and the two eigenvectors.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'shape-disc' });
  clip.append(svg('circle', { cx: CX, cy: CY, r: R }));
  defs.append(clip, marker('shape-up', 'live-goal'), marker('shape-down', 'live-rule'), marker('shape-flat', 'live-ink'));
  view.append(defs, svg('circle', { cx: CX, cy: CY, r: R, class: 'live-level' }));
  const inside = svg('g', { 'clip-path': 'url(#shape-disc)' });
  const levels = [...LEVELS, ...LEVELS.map((l) => -l)].map((level) => inside.appendChild(svg('path', { class: `live-stroke live-thin ${level > 0 ? 'live-goal' : 'live-rule'}`, 'data-level': level })));
  const zero = inside.appendChild(svg('path', { class: 'live-stroke live-ink live-dash' }));
  view.append(inside);
  const axes = Q.map(([ux, uy]) => view.appendChild(svg('line', { x1: CX - R * ux, y1: CY + R * uy, x2: CX + (R + 8) * ux, y2: CY - (R + 8) * uy, class: 'live-stroke live-thin' })));
  const names = Q.map(([ux, uy], e) => view.appendChild(svg('text', { x: (CX + (R + 20) * ux).toFixed(1), y: (CY - (R + 20) * uy + 4).toFixed(1), class: 'live-name', 'text-anchor': 'middle' }, ['q₁', 'q₂'][e])));
  view.append(svg('circle', { cx: CX, cy: CY, r: 3.5, class: 'live-mark' }), svg('text', { x: 12, y: 20, class: 'live-title' }, 'From above: level sets'));

  function draw(ls) {
    const q = form(ls);
    for (const path of levels) path.setAttribute('d', levelPath(q, Number(path.dataset.level)));
    // The level 0: two crossing lines for a saddle, the floor or ridge line of a trough.
    const [s1, s2] = ls.map(sign);
    let d = '';
    const line = ([ux, uy]) => `M${CX - 2 * R * ux} ${CY + 2 * R * uy}L${CX + 2 * R * ux} ${CY - 2 * R * uy}`;
    if (s1 * s2 < 0) {
      const slope = Math.sqrt(-ls[0] / ls[1]); // c2 = ±slope · c1
      for (const k of [1, -1]) {
        const u = [Q[0][0] + k * slope * Q[1][0], Q[0][1] + k * slope * Q[1][1]];
        const n = Math.hypot(...u);
        d += line([u[0] / n, u[1] / n]);
      }
    } else if (s1 === 0 && s2 !== 0) d = line(Q[0]);
    else if (s2 === 0 && s1 !== 0) d = line(Q[1]);
    zero.setAttribute('d', d);
    axes.forEach((axis, e) => {
      const cls = tone(ls[e]);
      axis.setAttribute('class', `live-stroke live-thin ${cls}`);
      axis.setAttribute('marker-end', `url(#shape-${{ 'live-goal': 'up', 'live-rule': 'down', 'live-ink': 'flat' }[cls]})`);
      names[e].setAttribute('class', `live-name ${cls}`);
    });
  }
  return { view, draw };
}

const KINDS = {
  bowl: 'bowl',
  cap: 'cap',
  saddle: 'saddle',
  trough: 'trough',
  ridge: 'ridge',
  flat: 'plane',
};
function kindOf([l1, l2]) {
  const [s1, s2] = [sign(l1), sign(l2)];
  if (s1 > 0 && s2 > 0) return 'bowl';
  if (s1 < 0 && s2 < 0) return 'cap';
  if (s1 * s2 < 0) return 'saddle';
  if (s1 + s2 > 0) return 'trough';
  if (s1 + s2 < 0) return 'ridge';
  return 'flat';
}

function describe(ls) {
  const kind = kindOf(ls);
  const [l1, l2] = ls;
  const up = l1 >= l2 ? ['q₁', 'q₂'] : ['q₂', 'q₁'];
  const flatOne = Math.abs(l1) <= ZERO ? 'q₁' : 'q₂';
  const other = flatOne === 'q₁' ? 'q₂' : 'q₁';
  const round = Math.abs(l1 - l2) < ZERO; // equal eigenvalues: every direction curves alike
  const text = {
    bowl: `Both eigenvalues are positive: A is positive definite. Every direction curves up, so the surface is a bowl with its lowest point at the origin. ${round ? 'The eigenvalues are equal, so its level sets are circles.' : `Its level sets are ellipses, longest along ${up[1]}, where the bowl is flattest.`}`,
    cap: `Both eigenvalues are negative: A is negative definite. Every direction curves down: a cap, highest at the origin, with ${round ? 'circles' : 'ellipses'} as level sets.`,
    saddle: `One eigenvalue is positive and one negative: A is indefinite. The surface curves up along ${up[0]} and down along ${up[1]}: a saddle. Its level sets are hyperbolas, and the level 0 is two crossing lines.`,
    trough: `One eigenvalue is 0 and the other positive: A is positive semidefinite but not definite. Up along ${other}, flat along ${flatOne}: a trough, whose whole floor, the line along ${flatOne}, is lowest.`,
    ridge: `One eigenvalue is 0 and the other negative: A is negative semidefinite. Down along ${other}, flat along ${flatOne}: a ridge, highest along the whole line ${flatOne}.`,
    flat: 'Both eigenvalues are 0, so A = 0 and the surface is the flat plane z = 0.',
  }[kind];
  // The matrix itself: A = λ1 q1 q1ᵀ + λ2 q2 q2ᵀ.
  const a = l1 * Q[0][0] ** 2 + l2 * Q[1][0] ** 2;
  const b = l1 * Q[0][0] * Q[0][1] + l2 * Q[1][0] * Q[1][1];
  const d = l1 * Q[0][1] ** 2 + l2 * Q[1][1] ** 2;
  const n = (v) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2)).replace('-', '−');
  return `${text} Here A\u00a0=\u00a0[${n(a)},\u00a0${n(b)}; ${n(b)},\u00a0${n(d)}].`;
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');
  const surface = surfaceView();
  const map = mapView();
  views.append(surface.view, map.view);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'curves up, λ > 0'], ['live-rule', 'curves down, λ < 0'], ['live-ink live-dash', 'level 0']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const controls = html('div', 'live-controls');
  const play = html('button', null, reduce ? 'Next shape' : 'Play');
  play.type = 'button';
  controls.append(play);
  const sliders = [0, 1].map((e) => {
    // A label and its slider stay on one line when the controls wrap.
    const label = html('label', null, `λ${'₁₂'[e]}`);
    Object.assign(label.style, { display: 'flex', flex: '1 1 140px', alignItems: 'center', gap: '8px' });
    const slider = html('input');
    Object.assign(slider, { type: 'range', min: '-2', max: '2', step: '0.1', value: String(TOUR[0][e]) });
    slider.setAttribute('aria-label', `Eigenvalue λ${e + 1}`);
    label.append(slider);
    controls.append(label);
    return slider;
  });

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueL = [stat('λ₁, along q₁'), stat('λ₂, along q₂')];
  const valueK = stat('shape');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, stats, say);

  let ls = [...TOUR[0]];
  let running = false;
  let path = [];
  let leg = 0;
  let clock = 0;
  let last = 0;
  let next = 1; // the next shape, with reduced motion
  let paused = false; // paused during the tour: Play goes on from here

  function draw() {
    surface.draw(ls);
    map.draw(ls);
    ls.forEach((l, e) => {
      valueL[e].textContent = fmt(l);
      sliders[e].value = String(Math.round(l * 10) / 10);
      sliders[e].setAttribute('aria-valuetext', fmt(l));
    });
    valueK.textContent = KINDS[kindOf(ls)];
    const text = describe(ls);
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    running = false;
    play.textContent = reduce ? 'Next shape' : 'Play';
  }
  const ease = (u) => u * u * (3 - 2 * u);
  function frame(now) {
    if (!running || !figure.isConnected) return;
    clock += Math.min(50, now - last);
    last = now;
    while (clock >= MOVE_MS + HOLD_MS && leg < path.length - 1) {
      clock -= MOVE_MS + HOLD_MS;
      leg += 1;
    }
    if (leg >= path.length - 1) {
      ls = [...path.at(-1)];
      draw();
      return stop();
    }
    const u = ease(Math.min(1, clock / MOVE_MS));
    ls = path[leg].map((v, e) => v + u * (path[leg + 1][e] - v));
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (reduce) {
      ls = [...TOUR[next]];
      next = next % (TOUR.length - 1) + 1;
      return draw();
    }
    if (running) {
      paused = true;
      return stop();
    }
    if (!paused) {
      const atStart = ls.every((v, e) => Math.abs(v - TOUR[0][e]) < 1e-9);
      path = atStart ? TOUR.map((p) => [...p]) : [[...ls], ...TOUR];
      leg = 0;
      clock = 0;
    }
    paused = false;
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  sliders.forEach((slider, e) => slider.addEventListener('input', () => {
    stop();
    paused = false;
    ls[e] = Number(slider.value);
    draw();
  }));

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="shape"]')) mount(img);
