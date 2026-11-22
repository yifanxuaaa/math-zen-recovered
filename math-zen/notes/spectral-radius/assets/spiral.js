// The moving version of spiral.svg and lengths.svg.
//
// Repeated application of one matrix: x, Bx, B²x, … up to B³⁰x. On the left
// the points in the plane; on the right their lengths on a log scale, beside
// the dashed line |x| ρᵏ. The slider sets the spectral radius ρ, and two
// matrices can be chosen. "Turning" has complex eigenvalues ρe^{±35°i}: the
// points spiral in when ρ < 1, go round a closed loop when ρ = 1, and spiral
// out when ρ > 1. "Skewed" has real eigenvalues ρ and ρ/2 on two eigenvectors
// only 8° apart: the length first grows, then falls by ρ per step. Play applies
// B one step at a time; it never starts by itself, and with reduced motion it
// applies B once per press instead. The runs are those of
// tools/figures/spectral-radius.py; without JavaScript its two pictures stay.
const NS = 'http://www.w3.org/2000/svg';
const K = 30;
const STEP_MS = 420;
const RAD = Math.PI / 180;
const W = 8 * RAD;
const MATRICES = {
  turning: {
    label: 'Turning',
    start: [2, 0],
    B: (rho) => [[rho * Math.cos(35 * RAD), -rho * 1.8 * Math.sin(35 * RAD)], [(rho * Math.sin(35 * RAD)) / 1.8, rho * Math.cos(35 * RAD)]],
  },
  skewed: {
    label: 'Skewed',
    start: [0, 0.6],
    B: (rho) => [[rho, ((rho / 2 - rho) * Math.cos(W)) / Math.sin(W)], [0, rho / 2]],
    eigen: [0, W],
  },
};
const small = (v) => (v >= 0.001 ? v.toFixed(3) : v.toExponential(1).replace('-', '−'));
const mul = (B, [x, y]) => [B[0][0] * x + B[0][1] * y, B[1][0] * x + B[1][1] * y];

// The left view: centre and pixels per unit. The right view: its plot box.
const CX = 170;
const CY = 166;
const S = 52;
const [PX0, PY0, PX1, PY1] = [46, 40, 326, 252];
const [LO, HI] = [-3, 2]; // log10 of the length
const KX = (k) => PX0 + (k / K) * (PX1 - PX0);
const LY = (len) => PY1 - ((Math.log10(Math.max(len, 1e-9)) - LO) / (HI - LO)) * (PY1 - PY0);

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
const pt = ([x, y]) => [CX + S * x, CY - S * y];
const d = (points) => (points.length ? `M${points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}` : '');

function planeView() {
  const view = svg('svg', { viewBox: '0 0 340 300', role: 'img', 'aria-label': 'The points x, Bx, B squared x and so on in the plane, joined in order.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'spiral-clip' });
  clip.append(svg('rect', { x: 0, y: 30, width: 340, height: 270 }));
  defs.append(clip);
  const field = svg('g', { 'clip-path': 'url(#spiral-clip)' });
  field.append(
    svg('line', { x1: 0, y1: CY, x2: 340, y2: CY, class: 'live-level' }),
    svg('line', { x1: CX, y1: 30, x2: CX, y2: 300, class: 'live-level' }),
  );
  const lines = field.appendChild(svg('g'));
  const path = field.appendChild(svg('path', { class: 'live-stroke live-goal live-thin', opacity: 0.6 }));
  const dots = field.appendChild(svg('g'));
  const now = field.appendChild(svg('circle', { r: 8, class: 'live-stroke live-ink live-thin' }));
  const startName = field.appendChild(svg('text', { class: 'live-name', 'text-anchor': 'middle' }, 'x'));
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(defs, field, svg('circle', { cx: CX, cy: CY, r: 2.5, fill: 'var(--color-ink)' }), title);

  function setup(choice) {
    lines.replaceChildren();
    for (const angle of MATRICES[choice].eigen ?? []) {
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      lines.append(svg('line', { x1: CX - 400 * c, y1: CY + 400 * s, x2: CX + 400 * c, y2: CY - 400 * s, class: 'live-stroke live-rule live-dash live-thin' }));
    }
  }
  function draw(points, k, choice, rho) {
    const shown = points.slice(0, Math.floor(k) + 1).map(pt);
    // the newest point slides in from the one before it
    const frac = k - Math.floor(k);
    if (frac > 0 && Math.floor(k) < K) {
      const [a, b] = [pt(points[Math.floor(k)]), pt(points[Math.floor(k) + 1])];
      shown.push([a[0] + frac * (b[0] - a[0]), a[1] + frac * (b[1] - a[1])]);
    }
    path.setAttribute('d', d(shown));
    dots.replaceChildren(...shown.slice(0, Math.floor(k) + 1).map(([x, y], i) => svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: i === 0 ? 4.5 : i < 12 ? 3.4 : 2.4, class: i === 0 ? 'live-dot' : 'live-mark is-max' })));
    const [x, y] = shown.at(-1);
    set(now, { cx: x.toFixed(1), cy: y.toFixed(1) });
    // the name of the start goes below it, or above it when it sits above the centre
    const [sx, sy] = pt(points[0]);
    set(startName, { x: sx.toFixed(1), y: (points[0][1] > 0.1 ? sy - 11 : sy + 22).toFixed(1) });
    title.textContent = `${MATRICES[choice].label}: ρ(B) = ${rho.toFixed(2)}`;
  }
  return { view, setup, draw };
}

function lengthView() {
  const view = svg('svg', { viewBox: '0 0 340 300', role: 'img', 'aria-label': 'The length of each point on a log scale against the step k, with a dashed line for the start shrunk by rho per step.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'lengths-clip' });
  clip.append(svg('rect', { x: PX0, y: PY0 - 2, width: PX1 - PX0 + 2, height: PY1 - PY0 + 4 }));
  defs.append(clip);
  view.append(defs);
  ['0.001', '0.01', '0.1', '1', '10', '100'].forEach((name, i) => {
    const y = LY(10 ** (LO + i));
    view.append(svg('line', { x1: PX0, y1: y, x2: PX1, y2: y, class: 'live-level' }), svg('text', { x: PX0 - 6, y: y + 4, 'text-anchor': 'end', 'font-size': 11 }, name));
  });
  view.append(svg('line', { x1: PX0, y1: PY1, x2: PX1, y2: PY1, class: 'live-axis' }));
  for (const k of [0, 10, 20, 30]) view.append(svg('line', { x1: KX(k), y1: PY1, x2: KX(k), y2: PY1 + 4, class: 'live-axis' }), svg('text', { x: KX(k), y: PY1 + 16, 'text-anchor': 'middle' }, String(k)));
  view.append(svg('text', { x: PX1, y: PY1 + 30, 'text-anchor': 'end' }, 'step k'));
  const field = svg('g', { 'clip-path': 'url(#lengths-clip)' });
  const guide = svg('line', { class: 'live-stroke live-ink live-dash live-thin', opacity: 0.6 });
  const curve = svg('path', { class: 'live-stroke live-goal' });
  field.append(guide, curve);
  const now = svg('circle', { r: 7, class: 'live-stroke live-ink live-thin' });
  view.append(field, now, svg('text', { x: 12, y: 20, class: 'live-title' }, 'Length of each point'));

  function draw(points, k, rho) {
    const lengths = points.map((p) => Math.hypot(...p));
    const n = Math.floor(k);
    const shown = lengths.slice(0, n + 1).map((len, i) => [KX(i), LY(len)]);
    if (k > n && n < K) shown.push([KX(k), LY(lengths[n] * (lengths[n + 1] / lengths[n]) ** (k - n))]);
    curve.setAttribute('d', d(shown));
    set(guide, { x1: KX(0), y1: LY(lengths[0]), x2: KX(K), y2: LY(lengths[0] * rho ** K) });
    const [x, y] = shown.at(-1);
    set(now, { cx: x.toFixed(1), cy: Math.min(Math.max(y, PY0), PY1).toFixed(1) });
  }
  return { view, draw };
}

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');
  const plane = planeView();
  const lengths = lengthView();
  views.append(plane.view, lengths.view);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'x, Bx, B²x, … and their lengths'], ['live-ink live-dash', 'the start shrunk by ρ per step'], ['live-rule live-dash', 'eigenvectors (skewed)']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label', null, 'ρ');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0.70', max: '1.10', step: '0.01', value: '0.90', id: 'spiral-rho' });
  label.htmlFor = 'spiral-rho';
  controls.append(play, label, slider);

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
  const valueRho = stat('ρ(B)');
  const valueK = stat('step k');
  const valueLen = stat('length of Bᵏx');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, options, stats, say);

  let choice = 'turning';
  let rho = 0.9;
  let k = K; // the whole run is shown until Play is pressed
  let running = false;
  let last = 0;
  let points = [];

  function run() {
    const B = MATRICES[choice].B(rho);
    points = [MATRICES[choice].start];
    for (let i = 0; i < K; i += 1) points.push(mul(B, points.at(-1)));
  }

  function draw() {
    plane.draw(points, k, choice, rho);
    lengths.draw(points, k, rho);
    const n = Math.floor(k);
    const len = Math.hypot(...points[n]);
    valueRho.textContent = rho.toFixed(2);
    valueK.textContent = String(n);
    valueLen.textContent = len >= 100 ? len.toFixed(0) : len >= 0.01 ? len.toFixed(2) : small(len);
    slider.setAttribute('aria-valuetext', `rho ${rho.toFixed(2)}`);
    const unit = Math.abs(rho - 1) < 0.005;
    figure.classList.toggle('is-best', rho < 0.995 && n === K);
    const peak = points.reduce((best, p, i) => (Math.hypot(...p) > Math.hypot(...points[best]) ? i : best), 0);
    let text;
    if (choice === 'turning') {
      if (unit) text = 'ρ = 1: each step turns the point by 35° and keeps it on one closed loop. It never reaches 0 and never runs off.';
      else if (rho < 1) text = n < K ? `Step ${n}: each step turns the point by about 35° and shrinks it by about ρ = ${rho.toFixed(2)}. It spirals in, wobbling around the dashed line.` : `After ${K} steps the point is ${small(len / 2)} times as long as at the start, close to ρ³⁰ = ${small(rho ** K)}. Every start spirals in to 0.`;
      else text = `ρ = ${rho.toFixed(2)} > 1: each step turns the point and stretches it by about ρ. It spirals out and leaves the picture.`;
    } else if (rho >= 1 && !unit) {
      text = `ρ = ${rho.toFixed(2)} > 1: the part along the eigenvalue ρ grows by ρ every step, and the point runs off along that eigenvector.`;
    } else if (unit) {
      text = 'ρ = 1: the part along the eigenvalue 1 never shrinks. The point settles on that eigenvector, short of 0.';
    } else if (n <= peak && n < K) {
      text = `Step ${n}: the point moves away from 0, although both eigenvalues are below 1. The start was the difference of two long, nearly parallel parts; the one with eigenvalue ${(rho / 2).toFixed(2)} dies first, and the other is left.`;
    } else {
      text = `Only the part with the eigenvalue ρ = ${rho.toFixed(2)} is left, and the length falls by ρ per step, parallel to the dashed line but about ${(Math.hypot(...points[K]) / (0.6 * rho ** K)).toFixed(1)} times above it.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = reduce ? 'Next step' : k >= K ? 'Play' : 'Continue';
    draw();
  }
  function frame(time) {
    if (!running || !figure.isConnected) return;
    k = Math.min(K, k + Math.max(0, Math.min(50, time - last)) / STEP_MS);
    last = time;
    if (k >= K) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    // no motion: each press applies B once more, starting over after the last step
    if (reduce) {
      k = k >= K ? 0 : Math.floor(k) + 1;
      return stop();
    }
    if (k >= K) k = 0;
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    rho = Number(slider.value);
    k = K;
    run();
    stop();
  });

  for (const [name, entry] of Object.entries(MATRICES)) {
    const button = html('button', null, entry.label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === choice));
    button.addEventListener('click', () => {
      if (choice === name) return;
      choice = name;
      for (const other of group.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === button));
      k = K;
      plane.setup(choice);
      run();
      stop();
    });
    group.append(button);
  }

  plane.setup(choice);
  run();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="spiral"]')) mount(img);
