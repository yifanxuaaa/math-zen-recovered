// The moving version of mass.svg.
//
// X ~ N(0, 1) is cut into eight bands of equal mass. Play carries every point
// x along to g(x): the lower density is the density of (1 - t) x + t g(x), so
// at t = 1 it is the density of Y = g(X). Squeezed bands rise, stretched bands
// sink, and each keeps its area. A tap on a band follows it in the numbers.
// The slider moves t by hand, and the buttons pick the map. Without JavaScript
// the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const Q = [-1.15035, -0.67449, -0.31864, 0, 0.31864, 0.67449, 1.15035]; // the eighths of N(0, 1)
const EDGES = [-4.5, ...Q, 4.5];
const MAPS = {
  exp: { name: 'y = eˣ', g: Math.exp, dg: Math.exp },
  affine: { name: 'y = 1 + x/2', g: (x) => 1 + x / 2, dg: () => 0.5 },
};
const X0 = 24;
const X1 = 328;
const XR = [-3, 5];
const TOP = 118; // baseline of the density of X
const BOT = 262; // baseline of the moving density
const SCALE = 100; // pixels per unit of density
const X = (x) => X0 + ((x - XR[0]) / (XR[1] - XR[0])) * (X1 - X0);
const normal = (x) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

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
const sub = (letter) => {
  const t = svg('text', { class: 'live-name', style: 'fill: var(--color-ink); font-weight: 600; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round' }, 'p');
  t.append(svg('tspan', { 'baseline-shift': 'sub', 'font-size': '10' }, letter));
  return t;
};
const band = (k, hi) => `stroke: none; ${k === hi ? 'fill: var(--color-plot-rule); fill-opacity: 0.4' : `fill: var(--color-plot-goal); fill-opacity: ${k % 2 ? 0.1 : 0.22}`}`;
const pts = (list) => `M${list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
const fmt = (v) => v.toFixed(2);

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 300', role: 'img', 'aria-label': 'Above, the standard normal density of X cut into eight bands of equal probability. Below, the same bands as the map carries them: lines join each band edge x to where it has moved.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'mass-clip' });
  clip.append(svg('rect', { x: X0, y: 0, width: X1 - X0, height: 300 }));
  defs.append(clip);
  const field = svg('g', { 'clip-path': 'url(#mass-clip)' });
  const above = Array.from({ length: 8 }, (_, k) => field.appendChild(svg('path', { 'data-band': k, style: 'cursor: pointer' })));
  const below = Array.from({ length: 8 }, (_, k) => field.appendChild(svg('path', { 'data-band': k, style: 'cursor: pointer' })));
  const xs = Array.from({ length: 601 }, (_, i) => -4.5 + (9 * i) / 600);
  field.append(svg('path', { d: pts(xs.map((x) => [X(x), TOP - SCALE * normal(x)])), class: 'live-stroke live-ink live-thin', style: 'stroke-width: 1.6' }));
  const ghost = field.appendChild(svg('path', { class: 'live-stroke live-ink live-dash live-thin', style: 'opacity: 0.35' }));
  const curve = field.appendChild(svg('path', { class: 'live-stroke live-ink', style: 'stroke-width: 1.6' }));
  const links = Q.map(() => field.appendChild(svg('line', { style: 'stroke: var(--color-rule); stroke-width: 1.2' })));
  view.append(defs, field);
  for (const y of [TOP, BOT]) view.append(svg('line', { x1: X0, y1: y, x2: X1, y2: y, class: 'live-axis', style: 'stroke-width: 1' }));
  for (let t = -2; t <= 4; t += 2) {
    for (const y of [TOP, BOT]) view.append(svg('line', { x1: X(t), y1: y, x2: X(t), y2: y + 4, class: 'live-axis', style: 'stroke-width: 1' }));
    view.append(svg('text', { x: X(t), y: BOT + 16, 'text-anchor': 'middle' }, String(t).replace('-', '−')));
  }
  view.append(svg('text', { x: X1, y: TOP + 16, 'text-anchor': 'end' }, 'x'), svg('text', { x: X1, y: BOT + 16, 'text-anchor': 'end' }, 'y'));
  const nameX = sub('X');
  nameX.setAttribute('x', X(-2.75));
  nameX.setAttribute('y', TOP - 28);
  const nameY = sub('X');
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(nameX, nameY, title);
  figure.append(view);

  const key = html('ul', 'live-key');
  const swatch = (css, label) => {
    const item = html('li');
    const i = html('i');
    i.style.cssText = `width: 12px; height: 10px; border: 0; ${css}`;
    item.append(i, label);
    key.append(item);
  };
  swatch('background: color-mix(in oklch, var(--color-plot-goal) 30%, transparent)', 'bands of ⅛ each');
  swatch('background: color-mix(in oklch, var(--color-plot-rule) 45%, transparent)', 'the band followed (tap another)');

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Map'));
  const buttons = Object.entries(MAPS).map(([id, map]) => {
    const b = html('button', null, map.name);
    b.type = 'button';
    b.dataset.map = id;
    choice.append(b);
    return b;
  });
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: '100', step: '1', value: '0' });
  slider.setAttribute('aria-label', 'How far the mass has moved');
  controls.append(play, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueW = stat('band width');
  const valueH = stat('mean height');
  const valueM = stat('mass');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  let mapId = 'exp';
  let t = 0;
  let hi = 1;
  let running = false;
  let last = 0;

  function draw() {
    const { g, dg, name } = MAPS[mapId];
    const s = ease(t);
    const m = (x) => (1 - s) * x + s * g(x);
    const dm = (x) => 1 - s + s * dg(x);
    const at = (x) => [X(m(x)), BOT - (SCALE * normal(x)) / dm(x)];
    for (let k = 0; k < 8; k += 1) {
      const [a, b] = [EDGES[k], EDGES[k + 1]];
      const run = Array.from({ length: 121 }, (_, i) => a + ((b - a) * i) / 120);
      above[k].setAttribute('d', `${pts(run.map((x) => [X(x), TOP - SCALE * normal(x)]))}L${X(b).toFixed(1)} ${TOP}L${X(a).toFixed(1)} ${TOP}Z`);
      below[k].setAttribute('d', `${pts(run.map(at))}L${X(m(b)).toFixed(1)} ${BOT}L${X(m(a)).toFixed(1)} ${BOT}Z`);
      above[k].setAttribute('style', `${band(k, hi)}; cursor: pointer`);
      below[k].setAttribute('style', `${band(k, hi)}; cursor: pointer`);
    }
    ghost.setAttribute('d', pts(xs.map((x) => [X(x), BOT - SCALE * normal(x)])));
    curve.setAttribute('d', pts(xs.filter((x) => m(x) < 6).map(at)));
    Q.forEach((x, i) => {
      const [u, v] = [X(x), X(m(x))];
      links[i].setAttribute('x1', u.toFixed(1));
      links[i].setAttribute('y1', TOP + 6);
      links[i].setAttribute('x2', (u + (v - u) * 0.92).toFixed(1));
      links[i].setAttribute('y2', BOT - 92);
    });
    // The name of the moved density sits to the left of its peak, where the curve is low.
    let peak = xs[0];
    for (const x of xs) if (normal(x) / dm(x) > normal(peak) / dm(peak)) peak = x;
    nameY.lastChild.textContent = 'Y';
    nameY.setAttribute('x', (X(m(peak)) - 22).toFixed(1));
    nameY.setAttribute('y', (BOT - (SCALE * normal(peak)) / dm(peak) + 12).toFixed(1));
    nameY.setAttribute('text-anchor', 'end');
    nameY.style.display = s > 0.999 ? '' : 'none';
    title.textContent = s < 0.001 ? 'X ~ N(0, 1), cut into eight bands of ⅛' : `Carrying the bands through ${name}`;

    const [a, b] = [EDGES[hi], EDGES[hi + 1]];
    const inView = Number.isFinite(m(a)) && hi > 0 && hi < 7;
    const width = m(b) - m(a);
    valueW.textContent = inView ? fmt(width) : '∞';
    valueH.textContent = inView ? fmt(0.125 / width) : '→ 0';
    valueM.textContent = '0.125';
    slider.setAttribute('aria-valuetext', `${Math.round(t * 100)} percent of the way`);
    const was = b - a;
    const ratio = width / was;
    let text;
    if (!inView) text = 'An outer band runs off to infinity; its width has no number, but it still holds ⅛ of the mass. Tap an inner band to follow it.';
    else if (s < 0.001) text = `The rust band is ${fmt(was)} wide and ${fmt(0.125 / was)} high on average: mass 0.125. Press Play to carry it through ${name}.`;
    else if (s > 0.999) text = `The map ${ratio < 1 ? 'squeezed' : 'stretched'} the band by ${fmt(ratio)}: it is now ${fmt(width)} wide and ${fmt(0.125 / width)} high, ${ratio < 1 ? `${fmt(1 / ratio)} times as dense` : `${fmt(ratio)} times thinner`}. Its mass is still 0.125.`;
    else text = `Every point moves from x towards ${name.slice(4)}. The band is ${fmt(width)} wide; its height changes so that width × height stays 0.125.`;
    if (say.textContent !== text) say.textContent = text;
    figure.classList.toggle('is-best', s > 0.999);
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.map === mapId));
  }

  function stop() {
    running = false;
    play.textContent = t >= 1 ? 'Play again' : 'Play';
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    t = Math.min(1, t + Math.max(0, now - last) / 2600);
    last = now;
    slider.value = String(Math.round(t * 100));
    draw();
    if (t >= 1) return stop();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (t >= 1) t = 0;
    if (reduce) {
      t = 1;
      slider.value = '100';
      draw();
      return stop();
    }
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    t = Number(slider.value) / 100;
    stop();
    draw();
  });
  for (const button of buttons) {
    button.addEventListener('click', () => {
      mapId = button.dataset.map;
      draw();
    });
  }
  view.addEventListener('click', (event) => {
    const k = event.target.getAttribute?.('data-band');
    if (k == null) return;
    hi = Number(k);
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="mass"]')) mount(img);
