// The moving version of race.svg.
//
// Plain gradient descent against gradient descent with momentum on the long
// valley f(x, y) = ½(x² + 25y²), from θ₀ = (−4, 1) with η = 0.07. Momentum:
// m = βm + ηg, θ = θ − m. The β slider goes from 0 (plain gradient descent)
// to 0.95. Two views: the paths on the contours, and the loss against the
// step on a log scale. The valley is drawn for x in [−5, 3], wider than the
// series' usual [−5, 1], so the overshoot of a large β stays in view. Play
// runs both walks together until both are within 1% of the start's distance
// (at most 200 steps); with reduced motion it draws the whole run at once.
// Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const ETA = 0.07;
const LAMS = [1, 25];
const START = [-4, 1];
const STEPS = 200;
const SPEED = 24; // steps per second
const D0 = Math.hypot(START[0], START[1]);

// The valley frame of race.svg: x in [−5, 3], y in [−1.6, 1.6], equal scales.
const XR = [-5, 3];
const YR = [-1.6, 1.6];
const SC = (328 - 12) / (XR[1] - XR[0]);
const BOX = [12, 34, 328, Math.round((34 + 3.2 * SC) * 10) / 10];
const X = (u) => BOX[0] + (u - XR[0]) * SC;
const Y = (v) => BOX[3] - (v - YR[0]) * SC;
// The loss frame: steps 0 to 200, log₁₀ f from −4 to 2.
const LBOX = [46, 30, 328, 160];
const LX = (t) => LBOX[0] + (t / STEPS) * (LBOX[2] - LBOX[0]);
const LY = (v) => LBOX[3] - ((Math.log10(Math.max(v, 1e-9)) + 4) / 6) * (LBOX[3] - LBOX[1]);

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
const f2 = (v) => v.toFixed(1);
const BLUE = 'var(--color-plot-blue)';
const MUTED = 'var(--color-muted)';

const loss = (p) => 0.5 * (LAMS[0] * p[0] * p[0] + LAMS[1] * p[1] * p[1]);
function walk(beta) {
  let p = START;
  let m = [0, 0];
  const out = [p];
  for (let t = 0; t < STEPS; t += 1) {
    const g = [LAMS[0] * p[0], LAMS[1] * p[1]];
    m = [beta * m[0] + ETA * g[0], beta * m[1] + ETA * g[1]];
    p = [p[0] - m[0], p[1] - m[1]];
    out.push(p);
  }
  return out;
}
// The first step after which the point stays within 1% of the start's distance.
function toOnePercent(pts) {
  for (let i = pts.length - 1; i >= 0; i -= 1) if (Math.hypot(pts[i][0], pts[i][1]) > 0.01 * D0) return i + 1 < pts.length ? i + 1 : null;
  return 0;
}
const pathOf = (pts, x, y) => (pts.length ? `M${pts.map((p) => `${f2(x(p))} ${f2(y(p))}`).join('L')}` : '');
const onValley = (pts) => pathOf(pts, (p) => X(p[0]), (p) => Y(p[1]));
const onLoss = (pts) => pathOf(pts, (p) => LX(p[0]), (p) => LY(p[1]));
const PLAIN = walk(0);
const PLAIN_N = toOnePercent(PLAIN);

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');

  // The valley.
  const valley = svg('svg', { viewBox: `0 0 340 ${Math.ceil(BOX[3] + 6)}`, role: 'img', 'aria-label': 'The contours of the long valley f = ½(x² + 25y²) and two paths from θ₀ = (−4, 1): plain gradient descent in grey, zigzagging across the valley, and gradient descent with momentum in blue.' });
  const clip = svg('clipPath', { id: 'race-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  const field = svg('g', { 'clip-path': 'url(#race-clip)' });
  for (let a = 1; a <= 8; a += 1) {
    const pts = [];
    for (let i = 0; i <= 120; i += 1) { const t = (2 * Math.PI * i) / 120; pts.push([a * Math.cos(t), (a / 5) * Math.sin(t)]); }
    field.append(svg('path', { class: 'live-level', d: `${onValley(pts)}Z` }));
  }
  const plainPath = svg('path', { class: 'live-stroke', style: `stroke: ${MUTED}; stroke-width: 1.6`, 'stroke-linejoin': 'round' });
  const momPath = svg('path', { class: 'live-stroke', style: `stroke: ${BLUE}`, 'stroke-linejoin': 'round' });
  field.append(plainPath, momPath);
  const strong = 'fill: var(--color-ink); font-weight: 600';
  const plainDot = svg('circle', { r: 4, style: `fill: ${MUTED}; stroke: var(--color-ink); stroke-width: 1.2` });
  const momDot = svg('circle', { r: 4.5, style: `fill: ${BLUE}; stroke: var(--color-ink); stroke-width: 1.2` });
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  valley.append(
    clip,
    svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1], class: 'live-level' }),
    field,
    svg('circle', { cx: f2(X(0)), cy: f2(Y(0)), r: 3, class: 'live-mark is-max' }),
    svg('circle', { cx: f2(X(START[0])), cy: f2(Y(START[1])), r: 4.5, class: 'live-mark' }),
    svg('text', { x: f2(X(START[0]) - 8), y: f2(Y(START[1]) + 16), class: 'live-name', 'text-anchor': 'end', style: strong }, 'θ₀'),
    plainDot,
    momDot,
    title,
  );

  // The loss against the step.
  const chart = svg('svg', { viewBox: '0 0 340 196', role: 'img', 'aria-label': 'The loss f against the step, on a log scale from 10⁻⁴ to 10², for plain gradient descent in grey and momentum in blue.' });
  const lclip = svg('clipPath', { id: 'race-loss-clip' });
  lclip.append(svg('rect', { x: LBOX[0], y: LBOX[1] - 2, width: LBOX[2] - LBOX[0] + 2, height: LBOX[3] - LBOX[1] + 2 }));
  const grid = svg('g');
  grid.append(svg('line', { x1: LBOX[0], y1: LBOX[3], x2: LBOX[2], y2: LBOX[3], class: 'live-axis' }));
  grid.append(svg('line', { x1: LBOX[0], y1: LBOX[1], x2: LBOX[0], y2: LBOX[3], class: 'live-axis' }));
  for (const e of [-4, -2, 0, 2]) {
    const y = LY(10 ** e);
    if (e > -4) grid.append(svg('line', { x1: LBOX[0], y1: f2(y), x2: LBOX[2], y2: f2(y), class: 'live-level' }));
    grid.append(svg('text', { x: LBOX[0] - 6, y: f2(y + 4), 'text-anchor': 'end' }, e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${'⁰¹²³⁴'[Math.abs(e)]}`));
  }
  for (const t of [0, 50, 100, 150, 200]) grid.append(svg('text', { x: f2(LX(t)), y: LBOX[3] + 16, 'text-anchor': 'middle' }, String(t)));
  grid.append(svg('text', { x: LBOX[2], y: LBOX[3] + 32, 'text-anchor': 'end' }, 'step'));
  const plainLoss = svg('path', { class: 'live-stroke', style: `stroke: ${MUTED}; stroke-width: 1.6`, 'stroke-linejoin': 'round' });
  const momLoss = svg('path', { class: 'live-stroke', style: `stroke: ${BLUE}`, 'stroke-linejoin': 'round' });
  const curves = svg('g', { 'clip-path': 'url(#race-loss-clip)' });
  curves.append(plainLoss, momLoss);
  chart.append(lclip, grid, curves, svg('text', { x: 12, y: 18, class: 'live-title' }, 'Loss f, log scale'));
  views.append(valley, chart);

  const key = html('ul', 'live-key');
  for (const [style, label] of [[`border-color: ${MUTED}`, 'plain gradient descent'], [`border-color: ${BLUE}`, 'momentum']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = style;
    item.append(swatch, label);
    key.append(item);
  }

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: '19', step: '1', value: '10', id: 'race-beta' });
  label.htmlFor = 'race-beta';
  controls.append(play, label, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valuePlain = stat('steps to 1%, plain');
  const valueMom = stat('steps to 1%, momentum');
  const valueOver = stat('overshoot past 0');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, stats, say);

  let beta = 0.5;
  let run = walk(beta);
  let n = toOnePercent(run);
  let total = STEPS;
  let over = 0;
  let position = 0;
  let running = false;
  let last = 0;

  function rebuild() {
    beta = Number(slider.value) * 0.05;
    run = walk(beta);
    n = toOnePercent(run);
    total = Math.min(STEPS, Math.max(PLAIN_N, n ?? STEPS) + 8);
    over = Math.max(0, ...run.map((p) => p[0]));
    position = 0;
    label.textContent = `β = ${beta.toFixed(2)}`;
    slider.setAttribute('aria-valuetext', `beta ${beta.toFixed(2)}`);
    title.textContent = beta === 0 ? 'β = 0: plain gradient descent' : `β = ${beta.toFixed(2)}: steady step η/(1 − β) = ${(ETA / (1 - beta)).toFixed(2)}`;
    valuePlain.textContent = String(PLAIN_N);
  }

  function draw() {
    const whole = Math.floor(position);
    const u = position - whole;
    const at = (pts) => {
      const a = pts[Math.min(whole, total)];
      const b = pts[Math.min(whole + 1, total)];
      return [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
    };
    const hereP = at(PLAIN);
    const hereM = at(run);
    const shown = (pts, here) => pts.slice(0, whole + 1).concat([here]);
    plainPath.setAttribute('d', position > 0 ? onValley(shown(PLAIN, hereP)) : '');
    momPath.setAttribute('d', position > 0 ? onValley(shown(run, hereM)) : '');
    set(plainDot, { cx: f2(X(hereP[0])), cy: f2(Y(hereP[1])) });
    set(momDot, { cx: f2(X(hereM[0])), cy: f2(Y(hereM[1])) });
    const lossOf = (pts, here) => shown(pts, here).map((p, t) => [Math.min(t, position), loss(p)]);
    plainLoss.setAttribute('d', position > 0 ? onLoss(lossOf(PLAIN, hereP)) : '');
    momLoss.setAttribute('d', position > 0 ? onLoss(lossOf(run, hereM)) : '');
    plainDot.style.display = beta === 0 ? 'none' : '';
    const done = position >= total;
    valueMom.textContent = done ? (n == null ? `> ${STEPS}` : String(n)) : '–';
    valueOver.textContent = done ? (over < 0.005 ? 'none' : over.toFixed(2)) : '–';

    let text;
    const steady = (ETA / (1 - beta)).toFixed(2);
    if (position <= 0) {
      text = beta === 0
        ? 'β = 0 is plain gradient descent: the blue path is the grey one. Move β and press Play.'
        : `Each step keeps β = ${beta.toFixed(2)} of the last one. Along the valley the pull is steady and the step grows towards η/(1 − β) = ${steady}; across it the pull flips sign and the steps cancel. Press Play.`;
    } else if (!done) {
      text = `Step ${whole + 1}.`;
    } else if (beta === 0) {
      text = `Plain gradient descent: ${PLAIN_N} steps, zigzagging across the valley while it creeps along it.`;
    } else if (n != null && n < PLAIN_N && over < 0.05) {
      text = `Within 1% after ${n} steps, against ${PLAIN_N} for plain gradient descent: the zigzag dies out and the steps along the valley grow.`;
    } else if (n != null && n < PLAIN_N) {
      text = `Faster still in the end (${n} steps against ${PLAIN_N}), but the ball now runs past the minimum by ${over.toFixed(2)} and swings back.`;
    } else {
      text = `Too much momentum: the ball runs past the minimum by ${over.toFixed(2)} and swings, and each swing dies out only by √β = ${Math.sqrt(beta).toFixed(2)} per step. ${n == null ? `Not within 1% after ${STEPS} steps` : `${n} steps`}, against ${PLAIN_N} for plain gradient descent.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= total) play.textContent = 'Play again';
    else play.textContent = 'Play';
  }
  function stop() {
    running = false;
    caption();
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.max(0, Math.min(50, now - last));
    last = now;
    position = Math.min(total, position + (dt * SPEED) / 1000);
    if (position >= total) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= total) position = 0;
    if (reduced()) {
      position = total;
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    rebuild();
    stop();
  });

  rebuild();
  caption();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="race"]')) mount(img);
