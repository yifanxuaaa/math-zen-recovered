// The moving version of turn.svg.
//
// A unit vector u goes once around the circle, and its image Au is drawn
// beside it. The tip of Au traces the image of the circle, an ellipse. Where
// Au lands on the line of u, u is an eigenvector: the point rests there, and
// a dashed line marks the direction found. Three matrices to choose from:
// symmetric (two perpendicular eigen-directions, the axes of the ellipse), not
// symmetric (two eigen-directions that are not perpendicular), and a rotation
// (none). Play turns u; the slider or dragging u moves it by hand. With
// reduced motion, Play jumps to the next eigen-direction. Without JavaScript
// the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const CX = 170;
const CY = 176;
const S = 56; // pixels per unit
const RAD = Math.PI / 180;
const HALO = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round;';

// Each matrix by its eigen-directions (degrees) and eigenvalues, or as a rotation.
function fromEigen(angles, values) {
  const [a, b] = angles.map((t) => [Math.cos(t * RAD), Math.sin(t * RAD)]);
  const det = a[0] * b[1] - b[0] * a[1];
  const inv = [[b[1] / det, -b[0] / det], [-a[1] / det, a[0] / det]];
  const vl = [[a[0] * values[0], b[0] * values[1]], [a[1] * values[0], b[1] * values[1]]];
  return [0, 1].map((i) => [0, 1].map((j) => vl[i][0] * inv[0][j] + vl[i][1] * inv[1][j]));
}
const TURN = 50;
const MATRICES = {
  symmetric: { label: 'Symmetric', A: fromEigen([45, 135], [2, 0.5]), eigen: [[45, 2, '2'], [135, 0.5, '½']], start: 10 },
  skewed: { label: 'Not symmetric', A: fromEigen([30, 100], [1.6, 0.6]), eigen: [[30, 1.6, '1.6'], [100, 0.6, '0.6']], start: 0 },
  rotation: { label: 'Rotation', A: [[Math.cos(TURN * RAD), -Math.sin(TURN * RAD)], [Math.sin(TURN * RAD), Math.cos(TURN * RAD)]], eigen: [], start: 10 },
};
const mul = (A, [x, y]) => [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
const fmt = (v, d = 2) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(d).replace('-', '−');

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
const px = ([x, y]) => [CX + S * x, CY - S * y];

function marker(id, cls) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: `live-head ${cls}` }));
  return m;
}

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 320', role: 'img', 'aria-label': 'A unit vector u turning around the unit circle, with its image Au. The tip of Au traces an ellipse. Dashed lines mark the directions where Au lies on the line of u.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'turn-clip' });
  clip.append(svg('rect', { x: 0, y: 30, width: 340, height: 290 }));
  defs.append(marker('turn-au', 'live-goal'), clip);
  const field = svg('g', { 'clip-path': 'url(#turn-clip)' });
  field.append(
    svg('line', { x1: 0, y1: CY, x2: 340, y2: CY, class: 'live-level' }),
    svg('line', { x1: CX, y1: 30, x2: CX, y2: 320, class: 'live-level' }),
  );
  const lines = field.appendChild(svg('g'));
  const ellipse = svg('path', { class: 'live-level' });
  const trace = svg('path', { class: 'live-stroke live-goal' });
  const circle = svg('circle', { cx: CX, cy: CY, r: S, class: 'live-stroke live-ink live-dash live-thin' });
  const vecU = svg('line', { x1: CX, y1: CY, class: 'live-stroke live-ink' });
  const vecA = svg('line', { x1: CX, y1: CY, class: 'live-stroke live-goal', 'stroke-width': 2.6, 'marker-end': 'url(#turn-au)' });
  const nameU = svg('text', { class: 'live-name', 'text-anchor': 'middle', style: HALO }, 'u');
  const nameA = svg('text', { class: 'live-name live-goal', 'text-anchor': 'middle', style: HALO }, 'Au');
  const dot = svg('circle', { r: 5, class: 'live-dot' });
  const handle = svg('circle', { r: 22, class: 'live-handle' });
  const labels = svg('g');
  view.append(defs, field, ellipse, circle, trace, labels, vecU, vecA, nameU, nameA, dot, handle, svg('circle', { cx: CX, cy: CY, r: 2.5, fill: 'var(--color-ink)' }), svg('text', { x: 12, y: 20, class: 'live-title' }, 'Turn u once around the circle'));

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-ink', 'unit vector u'], ['live-goal', 'its image Au'], ['live-rule live-dash', 'eigen-direction found']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: '360', step: '1', value: '0' });
  slider.setAttribute('aria-label', 'Angle of u');
  controls.append(play, slider);

  const options = html('div', 'live-options');
  const group = html('div', 'live-choice');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Which matrix');
  group.append(html('span', null, 'Matrix'));
  options.append(group);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueAngle = stat('angle u to Au');
  const valueStretch = stat('length of Au');
  const valueShadow = stat('uᵀAu');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  let choice = 'symmetric';
  let position = 0; // degrees turned since the start
  let running = false;
  let hold = 0;
  let last = 0;
  let found = new Set();
  const matrix = () => MATRICES[choice];
  const angleOf = (p) => matrix().start + p;
  // The places where u is an eigenvector, in degrees turned since the start.
  const stops = () => matrix().eigen.flatMap(([t]) => [t, t + 180, t + 360]).map((t) => (((t - matrix().start) % 360) + 360) % 360).filter((t) => t > 0 && t < 360).sort((a, b) => a - b);

  function drawMatrix() {
    const { A, eigen } = matrix();
    const points = Array.from({ length: 121 }, (_, i) => px(mul(A, [Math.cos(i * 3 * RAD), Math.sin(i * 3 * RAD)])));
    ellipse.setAttribute('d', `M${points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`);
    lines.replaceChildren();
    labels.replaceChildren();
    for (const [t, , name] of eigen) {
      const [c, s] = [Math.cos(t * RAD), Math.sin(t * RAD)];
      const line = svg('line', { x1: CX - 300 * c, y1: CY + 300 * s, x2: CX + 300 * c, y2: CY - 300 * s, class: 'live-stroke live-rule live-dash live-thin' });
      line.dataset.angle = t;
      lines.append(line);
      // The name of the line, beyond the longest Au on it, at whichever end has room.
      const room = (e) => Math.min(150, ...[[e * c, 145, 145], [-e * s, 132, 122]].map(([v, right, left]) => (v > 0 ? right / v : v < 0 ? -left / v : Infinity)));
      const end = room(1) >= room(-1) ? 1 : -1;
      const r = room(end);
      // set above the line and to one side, so that the dashes do not run through the letters
      const [x, y] = [CX + end * r * c, CY - end * r * s];
      const [dx, anchor] = Math.abs(s) < 0.2 ? [0, 'middle'] : c * s > 0 ? [-6, 'end'] : [6, 'start'];
      const label = svg('text', { x: (x + dx).toFixed(1), y: (y - 7).toFixed(1), 'text-anchor': anchor, class: 'live-name live-rule', style: HALO }, `λ = ${name}`);
      label.dataset.angle = t;
      labels.append(label);
    }
  }

  function draw() {
    const { A, eigen } = matrix();
    const theta = angleOf(position) * RAD;
    const u = [Math.cos(theta), Math.sin(theta)];
    const Au = mul(A, u);
    // the traced part of the ellipse, from the start to here
    const steps = Math.max(1, Math.ceil(position / 2));
    const points = Array.from({ length: steps + 1 }, (_, i) => {
      const t = (matrix().start + (position * i) / steps) * RAD;
      return px(mul(A, [Math.cos(t), Math.sin(t)]));
    });
    trace.setAttribute('d', position > 0 ? `M${points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}` : '');
    const [ux, uy] = px(u);
    const [ax, ay] = px(Au);
    set(vecU, { x2: ux.toFixed(1), y2: uy.toFixed(1) });
    set(vecA, { x2: ax.toFixed(1), y2: ay.toFixed(1) });
    set(dot, { cx: ux.toFixed(1), cy: uy.toFixed(1) });
    set(handle, { cx: ux.toFixed(1), cy: uy.toFixed(1) });
    const lenA = Math.hypot(...Au);
    // the names sit beyond each tip; when the two arrows share a line, u's name moves aside
    let turn = (Math.atan2(Au[1], Au[0]) - theta) / RAD;
    turn = ((turn + 540) % 360) - 180;
    const aligned = Math.abs(turn) < 0.6;
    const side = aligned ? 14 : 0;
    set(nameU, { x: (ux + 13 * u[0] - side * u[1]).toFixed(1), y: (uy - 13 * u[1] - side * u[0] + 4).toFixed(1) });
    if (aligned) set(nameA, { x: (ax + 16 * u[1]).toFixed(1), y: (ay + 16 * u[0] + 4).toFixed(1) });
    else set(nameA, { x: (ax + 16 * Au[0] / lenA).toFixed(1), y: (ay - 16 * Au[1] / lenA + 4).toFixed(1) });

    // an eigen-direction is found when u passes it
    let here = null;
    for (const [t, value, name] of eigen) {
      const off = (((angleOf(position) - t) % 180) + 180) % 180;
      if (Math.min(off, 180 - off) < 0.6) {
        here = { value, name };
        found.add(t);
      }
    }
    for (const node of [...lines.children, ...labels.children]) node.style.display = found.has(Number(node.dataset.angle)) ? '' : 'none';

    valueAngle.textContent = `${fmt(here ? 0 : turn, 0)}°`;
    valueStretch.textContent = fmt(lenA);
    valueShadow.textContent = fmt(u[0] * Au[0] + u[1] * Au[1]);
    slider.setAttribute('aria-valuetext', `u at ${Math.round(angleOf(position) % 360)} degrees, Au turned ${Math.round(turn)} degrees`);
    figure.classList.toggle('is-best', Boolean(here));

    let text;
    if (choice === 'rotation') {
      text = `Every u is turned by ${TURN}°, and Au has the same length. No direction stays on its line: this matrix has no real eigenvector. Its eigenvalues are complex, cos ${TURN}° ± i sin ${TURN}°.`;
    } else if (here) {
      const axis = choice === 'symmetric' ? (here.value > 1 ? ' It is the long axis of the ellipse.' : ' It is the short axis of the ellipse, at right angles to the other.') : ' It is not an axis of the ellipse, and the two eigen-directions are not at right angles.';
      text = `Au = ${here.name} u. Here A does not turn u at all; it only ${here.value > 1 ? 'stretches' : 'shrinks'} it, by λ = ${here.name}. u is an eigenvector.${axis}`;
    } else if (position >= 360) {
      text = `One turn of u, and the circle became the ellipse. Au lay on the line of u in ${eigen.length} directions, each met twice, as u and as −u.`;
    } else if (position === 0) {
      text = 'Au points somewhere else than u. Press Play to turn u and look for the directions where the two line up.';
    } else {
      text = `Au is turned ${Math.abs(Math.round(turn))}° ${turn > 0 ? 'counter-clockwise' : 'clockwise'} from u, so u is not an eigenvector.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    hold = 0;
    play.textContent = position >= 360 ? 'Play again' : 'Play';
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.min(50, now - last);
    last = now;
    if (hold > 0) hold -= dt;
    else {
      let next = position + dt * 0.03;
      for (const mark of stops()) {
        if (position < mark - 0.01 && next >= mark) {
          next = mark;
          hold = 1600; // rest at each eigen-direction
        }
      }
      position = Math.min(360, next);
      slider.value = String(Math.round(position));
      if (position >= 360) return stop();
      draw();
    }
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= 360) {
      position = 0;
      found = new Set();
    }
    if (reduce) {
      // no motion: go straight to the next eigen-direction, or to the end
      position = stops().find((mark) => mark > position + 0.01) ?? 360;
      slider.value = String(Math.round(position));
      return stop();
    }
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    position = Number(slider.value);
    for (const mark of stops()) if (Math.abs(position - mark) < 2) position = mark;
    stop();
  });

  for (const [name, { label }] of Object.entries(MATRICES)) {
    const button = html('button', null, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === choice));
    button.addEventListener('click', () => {
      if (choice === name) return;
      choice = name;
      for (const other of group.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === button));
      position = 0;
      found = new Set();
      slider.value = '0';
      drawMatrix();
      stop();
    });
    group.append(button);
  }

  // Dragging u: it follows the pointer's direction from the centre and settles
  // on an eigen-direction when it is close to one.
  function follow(event) {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
    let deg = Math.atan2(CY - at.y, at.x - CX) / RAD - matrix().start;
    deg = ((deg % 360) + 360) % 360;
    for (const mark of stops()) if (Math.abs(deg - mark) < 4) deg = mark;
    position = deg;
    slider.value = String(Math.round(deg));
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

  drawMatrix();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="turn"]')) mount(img);
