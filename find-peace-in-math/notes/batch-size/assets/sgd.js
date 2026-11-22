// The moving version of sgd.svg.
//
// Stochastic gradient descent on the long valley f(x, y) = ½(x² + 25y²) from
// θ₀ = (−4, 1) with step η = 0.07. A batch of B samples gives the gradient
// g = ∇f + ξ with ξ ~ N(0, σ²/B · I), σ = 4. The random draws are fixed
// (mulberry32, seed 7, the same as tools/figures/batch-size.py) and shared by
// every B, so moving the slider scales the same noise by 1/√B instead of
// drawing a new path. Two budgets: 100 updates (the same time for every B,
// as long as one update costs the same whatever its size) and one epoch of
// N = 1024 samples (N/B updates). Play runs the budget in about four seconds;
// with reduced motion it draws the whole run at once. Without JavaScript the
// plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const ETA = 0.07;
const SIGMA = 4;
const LAMS = [1, 25];
const START = [-4, 1];
const N = 1024;
const SEED = 7;
const SIZES = [1, 2, 4, 8, 16, 32, 64, 128, 256];
const DURATION = 4000; // milliseconds for a whole budget
const TRAIL = 100; // updates drawn in full; a longer run shows its earlier part faintly

// The frame of sgd.svg: x in [−5, 1], y in [−1.6, 1.6], equal scales.
const BOX = [12, 34, 328, 0];
const XR = [-5, 1];
const SC = (BOX[2] - BOX[0]) / (XR[1] - XR[0]);
BOX[3] = Math.round((34 + 3.2 * SC) * 10) / 10;
const YR = [-1.6, 1.6];
const X = (u) => BOX[0] + (u - XR[0]) * SC;
const Y = (v) => BOX[3] - (v - YR[0]) * SC;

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
const ORANGE = 'var(--color-plot-orange)';
const MUTED = 'var(--color-muted)';

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// N pairs of standard normals (Box–Muller), drawn in the same order as the figure script.
const DRAWS = (() => {
  const rnd = mulberry32(SEED);
  const normal = () => { const u1 = rnd(); const u2 = rnd(); return Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2); };
  return Array.from({ length: N }, () => { const zx = normal(); return [zx, normal()]; });
})();

const loss = (p) => 0.5 * (LAMS[0] * p[0] * p[0] + LAMS[1] * p[1] * p[1]);
// The iterates θ₀ … θ_n of SGD with batch size B (B = Infinity: plain gradient descent).
function walk(B, n) {
  const s = Number.isFinite(B) ? SIGMA / Math.sqrt(B) : 0;
  let p = START;
  const out = [p];
  for (let t = 0; t < n; t += 1) {
    const g = [LAMS[0] * p[0] + s * DRAWS[t][0], LAMS[1] * p[1] + s * DRAWS[t][1]];
    p = [p[0] - ETA * g[0], p[1] - ETA * g[1]];
    out.push(p);
  }
  return out;
}
// Two standard deviations of the settled point in each axis: the echoes of
// every past update's noise add up to the variance ησ²/(Bλ(2 − ηλ)).
const settled = (B, lam) => 2 * Math.sqrt((ETA * SIGMA * SIGMA) / (B * lam * (2 - ETA * lam)));
const pathOf = (pts) => (pts.length ? `M${pts.map((p) => `${f2(X(p[0]))} ${f2(Y(p[1]))}`).join('L')}` : '');
const ellipse = (ax, ay) => {
  const pts = [];
  for (let i = 0; i <= 96; i += 1) {
    const t = (2 * Math.PI * i) / 96;
    pts.push([ax * Math.cos(t), ay * Math.sin(t)]);
  }
  return `${pathOf(pts)}Z`;
};
const plain = (v) => (v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toPrecision(2));
const noise = (B) => String(Number((SIGMA / Math.sqrt(B)).toPrecision(3))); // 1, 2.83, 0.354

function mount(img) {
  const figure = html('figure', 'live');
  const height = Math.ceil(BOX[3] + 8);
  const view = svg('svg', { viewBox: `0 0 340 ${height}`, role: 'img', 'aria-label': 'The contours of the long valley f = ½(x² + 25y²), the path of stochastic gradient descent from θ₀ = (−4, 1) for the chosen batch size, the path of plain gradient descent in grey, and a dashed ellipse around the minimum where the noisy path settles.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'sgd-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  defs.append(clip);
  const field = svg('g', { 'clip-path': 'url(#sgd-clip)' });
  for (let a = 1; a <= 6; a += 1) field.append(svg('path', { class: 'live-level', d: ellipse(a, a / 5) }));
  const gd = svg('path', { class: 'live-stroke', d: pathOf(walk(Infinity, 100)), style: `stroke: ${MUTED}; stroke-width: 1.4; stroke-opacity: 0.7`, 'stroke-linejoin': 'round' });
  const cloud = svg('path', { class: 'live-stroke live-dash live-thin', style: `stroke: ${ORANGE}` });
  // A long run is drawn faintly, with its most recent updates on top.
  const path = svg('path', { class: 'live-stroke', style: `stroke: ${ORANGE}; stroke-width: 1`, 'stroke-linejoin': 'round' });
  const recent = svg('path', { class: 'live-stroke', style: `stroke: ${ORANGE}; stroke-width: 1.4`, 'stroke-linejoin': 'round' });
  field.append(gd, path, recent, cloud);
  const goal = svg('circle', { cx: f2(X(0)), cy: f2(Y(0)), r: 3, class: 'live-mark is-max' });
  const start = svg('circle', { cx: f2(X(START[0])), cy: f2(Y(START[1])), r: 5, class: 'live-mark' });
  const strong = 'fill: var(--color-ink); font-weight: 600';
  const name0 = svg('text', { x: f2(X(START[0]) - 9), y: f2(Y(START[1]) + 16), class: 'live-name', 'text-anchor': 'end', style: strong }, 'θ₀');
  const dot = svg('circle', { r: 4, style: `fill: ${ORANGE}; stroke: var(--color-ink); stroke-width: 1.2` });
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(defs, svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1], class: 'live-level' }), field, goal, start, name0, dot, title);

  const key = html('ul', 'live-key');
  for (const [style, label] of [[`border-color: ${ORANGE}`, 'SGD, batch of B'], [`border-color: ${MUTED}`, 'plain gradient descent'], [`border-color: ${ORANGE}; border-top-style: dashed`, 'where it settles (2 sd)']]) {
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
  Object.assign(slider, { type: 'range', min: '0', max: String(SIZES.length - 1), step: '1', value: '4', id: 'sgd-batch' });
  label.htmlFor = 'sgd-batch';
  controls.append(play, label, slider);

  let budget = 'updates';
  const options = html('div', 'live-options');
  const group = html('div', 'live-choice');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Budget');
  group.append(html('span', null, 'Budget'));
  const choices = [['updates', '100 updates'], ['epoch', 'one epoch']].map(([value, text]) => {
    const button = html('button', null, text);
    button.type = 'button';
    button.addEventListener('click', () => {
      budget = value;
      rebuild();
      stop();
    });
    group.append(button);
    return [value, button];
  });
  options.append(group);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    const term = html('dt', null, name);
    row.append(term, value);
    stats.append(row);
    value.term = term;
    return value;
  };
  const valueNoise = stat('noise σ/√B');
  const valueUpdates = stat('updates');
  const valueLoss = stat('loss f(θ)');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  let B = SIZES[4];
  let total = 100;
  let run = walk(B, total);
  let position = 0; // in updates, fractional while the point slides
  let running = false;
  let last = 0;

  function rebuild() {
    for (const [value, button] of choices) button.setAttribute('aria-pressed', String(budget === value));
    total = budget === 'updates' ? 100 : N / B;
    run = walk(B, total);
    position = 0;
    cloud.setAttribute('d', ellipse(settled(B, LAMS[0]), settled(B, LAMS[1])));
    label.textContent = `B = ${B}`;
    slider.setAttribute('aria-valuetext', `batch size ${B}`);
    title.textContent = budget === 'updates' ? `SGD, B = ${B}: 100 updates` : `SGD, B = ${B}: one epoch, ${total} update${total === 1 ? '' : 's'}`;
    valueNoise.textContent = noise(B);
    valueUpdates.term.textContent = `updates of ${total}`;
  }

  function draw() {
    const whole = Math.floor(position);
    const u = position - whole;
    const a = run[Math.min(whole, total)];
    const b = run[Math.min(whole + 1, total)];
    const here = [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
    const walked = position > 0 ? run.slice(0, whole + 1).concat([here]) : [];
    const long = total > TRAIL;
    path.setAttribute('d', pathOf(walked));
    path.style.strokeOpacity = long ? '0.3' : '1';
    recent.setAttribute('d', long ? pathOf(walked.slice(-TRAIL)) : '');
    set(dot, { cx: f2(X(here[0])), cy: f2(Y(here[1])) });
    dot.style.display = position > 0 ? '' : 'none';
    valueUpdates.textContent = String(whole);
    valueLoss.textContent = plain(loss(here));
    const done = position >= total;

    let text;
    if (position <= 0) {
      text = budget === 'updates'
        ? `Each update averages ${B} sample gradient${B === 1 ? '' : 's'}, so its noise is σ/√B = ${noise(B)}. 100 updates take the same time for every B, as long as the hardware does a batch at once. Press Play.`
        : `One epoch: every batch size sees the same ${N} samples, in ${N}/B = ${total} update${total === 1 ? '' : 's'}. Press Play.`;
    } else if (!done) {
      text = `Update ${whole + 1} of ${total}.`;
    } else if (budget === 'updates') {
      text = B <= 4
        ? `After 100 updates the point is near the bottom but keeps jumping around it: near the minimum ∇f is small, and the noise of size ${noise(B)} is not. Try a larger B.`
        : `After 100 updates the point jitters inside the dashed cloud, which shrinks like 1/√B. With the same number of updates, a larger batch ends closer.`;
    } else if (total <= 16) {
      text = `Only ${total} update${total === 1 ? '' : 's'} in the epoch: each one is clean, but there are too few to get down the valley.`;
    } else if (B <= 4) {
      text = `${total} updates got down quickly, but each is so noisy that the point keeps jumping around the bottom.`;
    } else {
      text = `In between: enough updates to get down the valley, and little enough noise to settle close to the bottom.`;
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
    position = Math.min(total, position + (dt * total) / DURATION);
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
    B = SIZES[Number(slider.value)];
    rebuild();
    stop();
  });

  rebuild();
  caption();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="sgd"]')) mount(img);
