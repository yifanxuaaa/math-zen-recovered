// The moving version of run.svg, in Problems and limitations.
//
// Vanilla policy gradient against TRPO on the cliff world of the opening, from
// the same start (the long way round, η = −17.4) with the same ten walks per
// iteration and the same seed, computed by gridworld.js. Vanilla policy
// gradient steps θ + α g for a fixed α. TRPO steps along F⁻¹g, scaled so that
// the sampled mean KL is δ at most, with a backtracking line search. Top: the
// exact η of each policy. Bottom: the sampled mean KL of each update, on a log
// scale, with δ dashed. Two sliders choose δ and α; moving one reruns both
// methods and shows the whole run. Play draws the iterations one by one; with
// reduced motion it shows them in a few jumps. Without JavaScript the plain
// picture stays.
import { run, best, SETTINGS } from './gridworld.js';

const NS = 'http://www.w3.org/2000/svg';
const N = 30; // iterations
const DELTAS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];
const RATES = [1, 2, 5, 10, 20, 30, 50, 100, 200, 500, 1000];
const JUMPS = [1, 3, 10, 20, 30];
const TRPO = 'var(--color-reinforcement-ink)';
const PG = 'var(--color-plot-orange)';
const [X0, X1] = [44, 326];
const TOP = [36, 150]; // the η panel, from −8 down to −35
const [LO, HI] = [-35, -8];
const LOW = [196, 292]; // the KL panel, from 10 down to 10⁻⁶
const [KLO, KHI] = [-6, 1];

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
const f1 = (v) => v.toFixed(1);
const minus = (s) => s.replace(/-/g, '−');
const eta = (v) => minus(v.toFixed(1));
const X = (k) => X0 + (k / N) * (X1 - X0);
const Y = (v) => TOP[1] - ((Math.max(LO, Math.min(HI, v)) - LO) / (HI - LO)) * (TOP[1] - TOP[0]);
const K = (kl) => LOW[1] - ((Math.max(KLO, Math.min(KHI, Math.log10(Math.max(kl, 1e-9)))) - KLO) / (KHI - KLO)) * (LOW[1] - LOW[0]);
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const power = (e) => `10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((d) => SUP[d]).join('')}`;
function small(v) { // a KL for the caption: 0.0083, or 3×10⁻⁵
  if (v <= 0) return '0';
  if (v >= 0.001) return String(Number(v.toPrecision(2)));
  const e = Math.floor(Math.log10(v));
  return `${Math.round(v / 10 ** e)}×${power(e)}`;
}

function summary(rows) {
  const etas = rows.map((r) => r.eta);
  const kls = rows.slice(0, -1).map((r) => r.kl);
  let worst = 0;
  let falls = 0;
  for (let k = 1; k < etas.length; k += 1) {
    if (etas[k] < etas[k - 1] - 1e-9) falls += 1;
    worst = Math.max(worst, etas[k - 1] - etas[k]);
  }
  return { etas, kls, worst, falls, low: Math.min(...etas), last: etas.at(-1), klMax: Math.max(...kls), klMin: Math.min(...kls) };
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 326', role: 'img', 'aria-label': 'Top: the exact return eta of each policy over 30 iterations, for TRPO and for vanilla policy gradient. Bottom: the mean KL divergence of each update on a log scale, with the trust-region radius delta dashed.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'trpo-run-clip' });
  clip.append(svg('rect', { x: X0 - 2, y: TOP[0] - 4, width: X1 - X0 + 8, height: TOP[1] - TOP[0] + 8 }));
  defs.append(clip);
  view.append(defs, svg('text', { x: 12, y: 18, class: 'live-title' }, 'η of each policy, computed exactly'));
  for (const v of [-30, -20, -10]) {
    view.append(svg('line', { x1: X0, x2: X1, y1: f1(Y(v)), y2: f1(Y(v)), class: 'live-level', 'stroke-width': 0.8 }));
    view.append(svg('text', { x: X0 - 6, y: f1(Y(v) + 4), 'text-anchor': 'end' }, minus(String(v))));
  }
  const start = run('careful', 0)[0].eta;
  const top = best();
  view.append(
    svg('line', { x1: X0, x2: X1, y1: f1(Y(top)), y2: f1(Y(top)), style: 'stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 2 4' }),
    svg('text', { x: X1, y: f1(Y(top) - 4), 'text-anchor': 'end' }, `best path, ${eta(top)}`),
    svg('line', { x1: X0, x2: X1, y1: f1(Y(start)), y2: f1(Y(start)), style: 'stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 2 4' }),
    svg('text', { x: X1, y: f1(Y(start) + 13), 'text-anchor': 'end' }, `start, ${eta(start)}`),
  );
  const field = svg('g', { 'clip-path': 'url(#trpo-run-clip)' });
  const lines = [PG, TRPO].map((colour) => field.appendChild(svg('path', { class: 'live-stroke', style: `stroke: ${colour}; stroke-width: 2` })));
  const floors = svg('g');
  view.append(field, floors);

  view.append(svg('text', { x: 12, y: LOW[0] - 16, class: 'live-title' }, 'KL of each update, log scale; δ dashed'));
  for (const e of [-6, -4, -2, 0]) {
    view.append(svg('line', { x1: X0, x2: X1, y1: f1(K(10 ** e)), y2: f1(K(10 ** e)), class: 'live-level', 'stroke-width': 0.8 }));
    view.append(svg('text', { x: X0 - 6, y: f1(K(10 ** e) + 4), 'text-anchor': 'end' }, e === 0 ? '1' : power(e)));
  }
  for (const k of [0, 10, 20, 30]) view.append(svg('text', { x: f1(X(k)), y: LOW[1] + 16, 'text-anchor': 'middle' }, String(k)));
  const limit = svg('line', { x1: X0, x2: X1, style: `stroke: ${TRPO}; stroke-width: 1.3; stroke-dasharray: 5 4` });
  const dots = svg('g');
  const cursor = svg('line', { y1: TOP[0], y2: LOW[1], class: 'live-level' });
  view.append(limit, dots, cursor, svg('text', { x: f1((X0 + X1) / 2), y: LOW[1] + 30, 'text-anchor': 'middle' }, 'iteration'));

  const key = html('ul', 'live-key');
  for (const [colour, name] of [[TRPO, 'TRPO'], [PG, 'vanilla policy gradient']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.borderColor = colour;
    item.append(swatch, name);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  controls.append(play);
  const slider = (label, values, at) => {
    const row = html('div', 'live-controls');
    const name = html('label');
    const input = html('input');
    Object.assign(input, { type: 'range', min: '0', max: String(values.length - 1), step: '1', value: String(at) });
    input.id = `trpo-run-${label}`;
    name.htmlFor = input.id;
    row.append(name, input);
    return { row, name, input, values };
  };
  const delta = slider('delta', DELTAS, DELTAS.indexOf(SETTINGS.delta));
  const rate = slider('rate', RATES, RATES.indexOf(30));
  const stats = html('dl', 'live-stats live-stats-four');
  const cells = ['TRPO, last η', 'TRPO, worst drop', 'PG, last η', 'PG, worst drop'].map((name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  });
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, delta.row, rate.row, stats, say);

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  let runs = null;
  let position = 0;
  let running = false;
  let last = 0;

  function rebuild() {
    const d = DELTAS[Number(delta.input.value)];
    const a = RATES[Number(rate.input.value)];
    delta.name.textContent = `TRPO δ = ${d}`;
    rate.name.textContent = `PG α = ${a}`;
    delta.input.setAttribute('aria-valuetext', `delta ${d}`);
    rate.input.setAttribute('aria-valuetext', `alpha ${a}`);
    runs = { d, a, pg: summary(run('vanilla', N, { rate: a })), trpo: summary(run('careful', N, { delta: d })) };
    limit.setAttribute('y1', f1(K(d)));
    limit.setAttribute('y2', f1(K(d)));
  }

  function draw() {
    const shown = Math.min(N, Math.floor(position + 1e-9));
    const part = Math.min(1, position - shown);
    floors.replaceChildren();
    dots.replaceChildren();
    [runs.pg, runs.trpo].forEach((r, n) => {
      const colour = n ? TRPO : PG;
      const pts = r.etas.slice(0, shown + 1).map((v, k) => [X(k), v]);
      if (shown < N && part > 0) pts.push([X(shown + part), r.etas[shown] + (r.etas[shown + 1] - r.etas[shown]) * part]);
      // below the floor, the line runs off the panel: so the clip, and the lowest value written there
      lines[n].setAttribute('d', position > 0 ? `M${pts.map(([x, v]) => `${f1(x)} ${f1(v < LO ? TOP[1] + 6 : Y(v))}`).join('L')}` : '');
      const under = pts.filter(([, v]) => v < LO);
      if (under.length) {
        const [x, v] = under.reduce((p, q) => (q[1] < p[1] ? q : p));
        floors.append(
          svg('path', { d: `M${f1(x - 4)} ${TOP[1] + 2}L${f1(x)} ${TOP[1] + 8}L${f1(x + 4)} ${TOP[1] + 2}Z`, style: `fill: ${colour}` }),
          svg('text', { x: f1(x + 7), y: TOP[1] + 10, style: `fill: ${colour}` }, eta(v)),
        );
      }
      r.kls.slice(0, Math.min(N, Math.max(0, Math.ceil(position - 1e-9)))).forEach((kl, k) => {
        dots.append(svg('circle', { cx: f1(X(k + 0.5)), cy: f1(K(kl)), r: n ? 2.8 : 2.6, style: n ? `fill: ${colour}; stroke: none` : `fill: var(--color-figure); stroke: ${colour}; stroke-width: 1.4` }));
      });
    });
    cursor.setAttribute('x1', f1(X(position)));
    cursor.setAttribute('x2', f1(X(position)));
    cursor.style.display = position > 0 && position < N ? '' : 'none';

    const at = (r) => r.etas[Math.min(N, Math.round(position))];
    const done = position >= N;
    cells[0].textContent = position > 0 ? eta(at(runs.trpo)) : eta(start);
    cells[2].textContent = position > 0 ? eta(at(runs.pg)) : eta(start);
    cells[1].textContent = done ? runs.trpo.worst.toFixed(2) : '–';
    cells[3].textContent = done ? runs.pg.worst.toFixed(2) : '–';
    let text;
    if (position <= 0) text = `Both start from the long way round, η = ${eta(start)}, and both see ten new walks per iteration. Press Play, or move a slider.`;
    else if (!done) text = `Iteration ${Math.round(position)}: TRPO at η = ${eta(at(runs.trpo))}, vanilla policy gradient at η = ${eta(at(runs.pg))}.`;
    else {
      const t = runs.trpo;
      const p = runs.pg;
      text = `TRPO kept every update's mean KL at most δ = ${runs.d} (the largest was ${small(t.klMax)}) and went from η = ${eta(start)} to ${eta(t.last)}, ${t.falls ? `lower than the iteration before ${t.falls} time${t.falls > 1 ? 's' : ''} out of ${N}, by ${t.worst.toFixed(2)} at worst` : 'never lower than the iteration before'}. `
        + `Vanilla policy gradient, with the same step size α = ${runs.a} every time, made updates with KL from ${small(p.klMin)} to ${small(p.klMax)}, and went to ${eta(p.last)}, ${p.falls ? `at worst ${p.worst.toFixed(2)} lower than the iteration before${p.low < LO ? `, down to ${eta(p.low)}` : ''}` : 'never lower than the iteration before'}.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= N) play.textContent = 'Play again';
    else if (reduced() && position > 0) play.textContent = 'Next';
    else play.textContent = 'Play';
  }
  function stop() {
    running = false;
    caption();
    draw();
  }
  function tick(now) {
    if (!running || !figure.isConnected) return;
    position = Math.min(N, position + Math.max(0, Math.min(50, now - last)) / 160);
    last = now;
    if (position >= N) return stop();
    draw();
    requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= N) position = 0;
    if (reduced()) {
      position = JUMPS.find((j) => j > position + 1e-9) ?? N;
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(tick);
  });
  for (const s of [delta, rate]) {
    s.input.addEventListener('input', () => {
      rebuild();
      position = N;
      stop();
    });
  }

  rebuild();
  caption();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="run"]')) mount(img);
