// The moving version of hug.svg.
//
// A function and its Taylor polynomial at a point a, with a degree slider.
// Play raises the degree one at a time; each new term is faded in, so the
// reader sees it bend the polynomial onto the curve a little further out. The
// shaded band is where the polynomial is within 0.05 of the function. Two
// functions: sin x at 0, whose band widens without end, and ln x at 1, whose
// band stops at x = 2. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const TOL = 0.05;
const W = 340;
const H = 262;
const BOX = [34, 34, 326, 230]; // the plot area: left, top, right, bottom
const MORPH_MS = 650;
const HOLD_MS = 650;
const STEP_MS = 1100; // with reduced motion: no fade, one degree per step

const fact = (k) => (k < 2 ? 1 : k * fact(k - 1));
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k) => String(k).split('').map((d) => SUP[d]).join('');
const minus = (v) => String(v).replace('-', '−');

const FUNCS = {
  sin: {
    label: 'sin x at 0',
    name: 'sin x',
    a: 0,
    xr: [-7.2, 7.2],
    yr: [-2.4, 2.4],
    xticks: [-6, -3, 3, 6],
    yaxis: 0,
    max: 15,
    f: Math.sin,
    coef: (k) => [0, 1, 0, -1][k % 4] / fact(k),
    term(k) {
      const c = [0, 1, 0, -1][k % 4];
      if (c === 0) return null;
      const power = k === 1 ? 'x' : `x${sup(k)}/${k}!`;
      return `${c > 0 ? '' : '−'}${power}`;
    },
  },
  ln: {
    label: 'ln x at 1',
    name: 'ln x',
    a: 1,
    xr: [0, 3.4],
    yr: [-2.6, 1.8],
    xticks: [2, 3], // a = 1 is labelled at its point
    yaxis: 0,
    max: 14,
    f: (x) => (x > 0 ? Math.log(x) : NaN),
    coef: (k) => (k === 0 ? 0 : (k % 2 ? 1 : -1) / k),
    term(k) {
      if (k === 0) return null;
      const power = k === 1 ? '(x − 1)' : `(x − 1)${sup(k)}/${k}`;
      return `${k % 2 ? '' : '−'}${power}`;
    },
  },
};

const svg = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
const HALO = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round;';
const halo = (node) => { node.style.cssText = HALO; return node; };
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

function mount(img) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A function, its Taylor polynomial at a point, and the band where the two are within 0.05 of each other.' });
  const [x0, y0, x1, y1] = BOX;
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'hug-clip' });
  clip.append(svg('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }));
  defs.append(clip);
  const axes = svg('g');
  const labels = svg('g'); // tick labels, above the curves
  const band = svg('rect', { y: y0, height: y1 - y0, class: 'live-area' });
  const plot = svg('g', { 'clip-path': 'url(#hug-clip)' });
  const curve = svg('path', { class: 'live-stroke live-ink', 'stroke-width': 2.6 });
  const poly = svg('path', { class: 'live-stroke live-rule', 'stroke-width': 2 });
  plot.append(band, curve, poly);
  const dot = svg('circle', { r: 4.5, class: 'live-dot' });
  const aName = halo(svg('text', { class: 'live-name' }, 'a'));
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(defs, axes, plot, labels, dot, aName, title);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-ink', 'the function'], ['live-rule', 'its Taylor polynomial']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }
  const bandKey = html('li');
  const swatch = html('i');
  swatch.style.cssText = 'height: 10px; border: 0; background: var(--color-plot-goal); opacity: 0.22;';
  bandKey.append(swatch, `within ${TOL} of the function`);
  key.append(bandKey);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Function'));
  const buttons = {};
  for (const [id, fn] of Object.entries(FUNCS)) {
    const button = html('button', null, fn.label);
    button.type = 'button';
    button.addEventListener('click', () => choose(id));
    buttons[id] = button;
    choice.append(button);
  }
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', step: '1' });
  slider.setAttribute('aria-label', 'Degree of the Taylor polynomial');
  controls.append(play, slider);

  const stats = html('dl', 'live-stats');
  stats.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueN = stat('degree n');
  const valueBand = stat(`within ${TOL} on`);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, options, controls, stats, say);

  let fn = FUNCS.sin;
  let degree = 1;
  let fade = 0; // how much of the next term is shown, while it fades in
  let running = false;
  let last = 0;
  let clock = 0;

  const X = (x) => x0 + ((x - fn.xr[0]) / (fn.xr[1] - fn.xr[0])) * (x1 - x0);
  const Y = (y) => y1 - ((y - fn.yr[0]) / (fn.yr[1] - fn.yr[0])) * (y1 - y0);
  const clampY = (y) => Math.max(y0 - 40, Math.min(y1 + 40, Y(y)));
  // The next degree that adds a term (sin x skips its even degrees when playing).
  const next = (n) => {
    let m = n + 1;
    while (m < fn.max && !fn.term(m)) m += 1;
    return m;
  };
  // P_n, plus the fraction s of the next term while it fades in.
  const P = (x, n, s) => {
    let sum = 0;
    for (let k = 0; k <= n; k += 1) sum += fn.coef(k) * (x - fn.a) ** k;
    if (s > 0 && n < fn.max) { const m = next(n); sum += s * fn.coef(m) * (x - fn.a) ** m; }
    return sum;
  };
  const path = (g) => {
    let d = '';
    let pen = false;
    for (let i = 0; i <= 340; i += 1) {
      const x = fn.xr[0] + ((fn.xr[1] - fn.xr[0]) * i) / 340;
      const y = g(x);
      if (!Number.isFinite(y)) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${clampY(y).toFixed(1)}`;
      pen = true;
    }
    return d;
  };

  // The interval around a where |f − P| < TOL, found on a fine grid.
  function reach(g) {
    const n = 1400;
    const xs = Array.from({ length: n + 1 }, (_, i) => fn.xr[0] + ((fn.xr[1] - fn.xr[0]) * i) / n);
    const ok = (x) => { const v = fn.f(x); return Number.isFinite(v) && Math.abs(v - g(x)) < TOL; };
    let centre = xs.reduce((best, x, i) => (Math.abs(x - fn.a) < Math.abs(xs[best] - fn.a) ? i : best), 0);
    if (!ok(xs[centre])) return null;
    let lo = centre;
    let hi = centre;
    while (lo > 0 && ok(xs[lo - 1])) lo -= 1;
    while (hi < n && ok(xs[hi + 1])) hi += 1;
    return [xs[lo], xs[hi], lo === 0, hi === n];
  }

  function drawAxes() {
    axes.replaceChildren();
    labels.replaceChildren();
    const ya = Y(0);
    axes.append(svg('line', { x1: x0, y1: ya, x2: x1, y2: ya, class: 'live-axis' }));
    for (const t of fn.xticks) {
      axes.append(svg('line', { x1: X(t), y1: ya, x2: X(t), y2: ya + 4, class: 'live-axis' }));
      labels.append(halo(svg('text', { x: X(t), y: ya + 16, 'text-anchor': 'middle' }, minus(t))));
    }
    const xa = X(fn.yaxis);
    axes.append(svg('line', { x1: xa, y1: y0, x2: xa, y2: y1, class: 'live-axis' }));
    for (const t of [-2, -1, 1]) {
      if (t < fn.yr[0] || t > fn.yr[1]) continue;
      axes.append(svg('line', { x1: xa - 4, y1: Y(t), x2: xa, y2: Y(t), class: 'live-axis' }));
      labels.append(halo(svg('text', { x: xa - 7, y: Y(t) + 4, 'text-anchor': 'end' }, minus(t))));
    }
    curve.setAttribute('d', path(fn.f));
    dot.setAttribute('cx', X(fn.a));
    dot.setAttribute('cy', Y(fn.f(fn.a)));
    aName.setAttribute('x', X(fn.a) + 8);
    aName.setAttribute('y', Y(fn.f(fn.a)) + 18);
    aName.textContent = `a = ${fn.a}`;
    title.textContent = `${fn.name} and its Taylor polynomial at ${fn.a}`;
  }

  function sentence(n) {
    const t = fn.term(n);
    const r = reach((x) => P(x, n, 0));
    const tail = fn === FUNCS.sin
      ? n >= 9 ? ' The band keeps widening as the degree grows: the series equals sin x for every x.' : ''
      : n >= 6 ? ' The band reaches x = 2 and stalls there: beyond 2 the terms (x − 1)ᵏ/k eventually grow, and the series of ln x at 1 diverges.' : '';
    if (n === 0) return `Degree 0 is the constant ${fn.f(fn.a)}, the value at a = ${fn.a}, and nothing else.`;
    if (!t) return `Degree ${n} adds nothing here: the derivative of order ${n} of ${fn.name} at ${fn.a} is 0.${tail}`;
    const where = r ? '' : ' Not yet within 0.05 anywhere near a.';
    return `Degree ${n} adds the term ${t}, which matches the ${n === 1 ? 'slope' : n === 2 ? 'curvature' : `derivative of order ${n}`} at ${fn.a} as well.${where}${tail}`;
  }

  function draw() {
    const g = (x) => P(x, degree, fade);
    poly.setAttribute('d', path(g));
    const r = reach(g);
    if (r) {
      band.setAttribute('x', X(r[0]).toFixed(1));
      band.setAttribute('width', (X(r[1]) - X(r[0])).toFixed(1));
      band.style.display = '';
    } else band.style.display = 'none';
    valueN.textContent = String(degree);
    const shown = r ? `${r[2] ? '…' : minus(r[0].toFixed(2))} to ${r[3] ? '…' : minus(r[1].toFixed(2))}` : 'nowhere';
    valueBand.textContent = shown;
    slider.value = String(degree);
    slider.setAttribute('aria-valuetext', `degree ${degree}`);
    if (fade === 0) {
      const text = sentence(degree);
      if (say.textContent !== text) say.textContent = text;
    }
  }

  function choose(id) {
    fn = FUNCS[id];
    for (const [other, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(other === id));
    slider.max = String(fn.max);
    degree = 1;
    stop();
    drawAxes();
    draw();
  }

  function stop() {
    running = false;
    fade = 0;
    play.textContent = 'Play';
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.min(60, now - last);
    last = now;
    clock += dt;
    if (reduce) {
      if (clock >= STEP_MS) {
        clock = 0;
        degree = next(degree);
        draw();
      }
    } else if (clock < MORPH_MS) {
      fade = clock / MORPH_MS;
      fade = fade * fade * (3 - 2 * fade);
      draw();
    } else if (fade > 0) {
      degree = next(degree);
      fade = 0;
      draw();
    } else if (clock >= MORPH_MS + HOLD_MS) clock = 0;
    if (degree >= fn.max) return stop();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (degree >= fn.max) degree = 0;
    running = true;
    play.textContent = 'Pause';
    clock = 0;
    fade = 0;
    draw();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    degree = Number(slider.value);
    stop();
  });

  choose('sin');
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="hug"]')) mount(img);
