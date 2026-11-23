// The moving version of run.svg, in Problems and limitations.
//
// PPO on the cliff world of the opening, with and without the clip, against
// TRPO (δ = 0.01) for reference: the same start (the long way round,
// η = −17.38), ten walks per iteration, the same seed, computed by
// gridworld.js. Each PPO iteration takes K epochs of plain gradient ascent
// (step α = 3) on the same ten walks; "no clip" maximizes r Â, PPO-clip the
// clipped term. Four panels: the exact η of each policy; the sampled mean KL
// of each update (log scale; TRPO keeps it at most δ, dashed); the share of
// the batch's ratios r = π_new / π_old outside [1 − ε, 1 + ε] after the
// epochs; and, for the first iteration, the lowest and highest ratio after
// each epoch (log scale), with the band shaded. The clip stops pushing a
// ratio once it is out of the band, but the ratio itself can go on moving: one
// plain step can jump past the edge, and the other moves in the same cell drag
// it along. So neither the ratios nor the KL are bounded; the run shows by how
// much. Sliders choose ε and K; moving one reruns all three methods and shows
// the whole run. Play first unfolds the epochs of iteration 1, then draws the
// iterations; with reduced motion it shows them in a few jumps. Without
// JavaScript the plain picture stays.
import { run, ratios, PPO, SETTINGS } from './gridworld.js';

const NS = 'http://www.w3.org/2000/svg';
const N = 30; // iterations
const EPSILONS = [0.1, 0.15, 0.2, 0.25, 0.3];
const EPOCHS = [1, 2, 3, 5, 10, 20, 30, 50, 100];
const CLIP = 'var(--color-plot-blue)';
const FREE = 'var(--color-plot-orange)';
const TRPO = 'var(--color-muted)';
const [X0, X1] = [44, 326];
const ETA = [36, 128]; // the η panel, −40 to −10
const [LO, HI] = [-40, -10];
const KLP = [170, 236]; // the KL panel, 10⁻⁶ to 10
const [KLO, KHI] = [-6, 1];
const OUT = [272, 318]; // the share outside, 0 to 1
const SPREAD = [386, 476]; // ratios after each epoch, 10⁻³ to 10²
const [RLO, RHI] = [-3, 2];
const UNFOLD = 3; // seconds for the epochs of iteration 1
const ITER = 0.2; // seconds per iteration
const JUMPS = [UNFOLD, UNFOLD + 3 * ITER, UNFOLD + 10 * ITER, UNFOLD + 20 * ITER, UNFOLD + N * ITER];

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
const eta = (v) => minus(v.toFixed(2));
const X = (k) => X0 + (k / N) * (X1 - X0);
const Y = (v) => ETA[1] - ((Math.max(LO, Math.min(HI, v)) - LO) / (HI - LO)) * (ETA[1] - ETA[0]);
const KY = (kl) => KLP[1] - ((Math.max(KLO, Math.min(KHI, Math.log10(Math.max(kl, 1e-12)))) - KLO) / (KHI - KLO)) * (KLP[1] - KLP[0]);
const OY = (v) => OUT[1] - v * (OUT[1] - OUT[0]);
const RY = (r) => SPREAD[1] - ((Math.max(RLO, Math.min(RHI, Math.log10(Math.max(r, 1e-12)))) - RLO) / (RHI - RLO)) * (SPREAD[1] - SPREAD[0]);
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const power = (e) => `10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((d) => SUP[d]).join('')}`;
function small(v) { // a KL or ratio for the caption: 0.013, 1.9, or 3×10⁻⁵
  if (v <= 0) return '0';
  if (v >= 10) return String(Math.round(v)); // 142, not 140
  if (v >= 0.001) return String(Number(v.toPrecision(2)));
  const e = Math.floor(Math.log10(v));
  return `${Math.round(v / 10 ** e)}×${power(e)}`;
}
const pct = (v) => `${Math.round(v * 100)}%`;

function summary(rows) {
  const etas = rows.map((r) => r.eta);
  const steps = rows.slice(0, -1);
  let worst = 0;
  let falls = 0;
  for (let k = 1; k < etas.length; k += 1) {
    if (etas[k] < etas[k - 1] - 1e-9) falls += 1;
    worst = Math.max(worst, etas[k - 1] - etas[k]);
  }
  return {
    etas, worst, falls, low: Math.min(...etas), last: etas.at(-1),
    kls: steps.map((r) => r.kl), klMax: Math.max(...steps.map((r) => r.kl)),
    outs: steps.map((r) => r.outside ?? 0), outMax: Math.max(...steps.map((r) => r.outside ?? 0)),
    rmin: Math.min(...steps.map((r) => r.rmin ?? 1)), rmax: Math.max(...steps.map((r) => r.rmax ?? 1)),
  };
}

// Iteration 1 epoch by epoch: the lowest and highest ratio and the share outside.
function spread(kind, eps, epochs) {
  const [row] = run(kind, 1, { seed: PPO.seed, eps, epochs, keep: true });
  const out = [{ lo: 1, hi: 1, out: 0 }];
  for (const th of row.epochs) {
    const r = ratios(row.theta, th, row.est, eps);
    out.push({ lo: r.rmin, hi: r.rmax, out: r.outside });
  }
  return out;
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 528', role: 'img', 'aria-label': 'Four panels over 30 iterations on the cliff world, for PPO with the clip, PPO without it, and TRPO: the exact return eta of each policy; the mean KL of each update on a log scale; the share of ratios outside the band after the epochs; and, for the first iteration, the lowest and highest ratio after each epoch, on a log scale, with the band shaded.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'ppo-run-clip' });
  clip.append(svg('rect', { x: X0 - 2, y: ETA[0] - 4, width: X1 - X0 + 8, height: ETA[1] - ETA[0] + 8 }));
  defs.append(clip);
  view.append(defs);
  const title = (y, text) => view.append(svg('text', { x: 12, y, class: 'live-title' }, text));
  const level = (y, label) => {
    view.append(svg('line', { x1: X0, x2: X1, y1: f1(y), y2: f1(y), class: 'live-level', 'stroke-width': 0.8 }));
    view.append(svg('text', { x: X0 - 6, y: f1(y + 4), 'text-anchor': 'end' }, label));
  };

  title(18, 'η of each policy, computed exactly');
  for (const v of [-40, -30, -20, -10]) level(Y(v), minus(String(v)));
  const start = run('clip', 0, { seed: PPO.seed })[0].eta;
  view.append(
    svg('line', { x1: X0, x2: X1, y1: f1(Y(start)), y2: f1(Y(start)), style: 'stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 2 4' }),
    svg('text', { x: X1, y: f1(Y(start) + 13), 'text-anchor': 'end' }, `start, ${eta(start)}`),
  );
  const field = svg('g', { 'clip-path': 'url(#ppo-run-clip)' });
  const etaLines = [TRPO, FREE, CLIP].map((colour, n) => field.appendChild(svg('path', { class: 'live-stroke', style: `stroke: ${colour}; stroke-width: ${n ? 2 : 1.6}${n ? '' : '; stroke-dasharray: 5 3'}` })));
  const floors = svg('g');
  view.append(field, floors);

  title(KLP[0] - 14, 'Mean KL of each update, log scale');
  for (const e of [-4, -2, 0]) level(KY(10 ** e), e === 0 ? '1' : power(e));
  view.append(svg('text', { x: X0 - 6, y: f1(KY(10 ** KLO) + 4), 'text-anchor': 'end' }, '≤10⁻⁶'));
  const limit = svg('line', { x1: X0, x2: X1, y1: f1(KY(SETTINGS.delta)), y2: f1(KY(SETTINGS.delta)), style: `stroke: ${TRPO}; stroke-width: 1.2; stroke-dasharray: 5 3` });
  // The limit's name sits on the title line, clear of the dots: a dashed swatch, then δ.
  view.append(limit,
    svg('line', { x1: X1 - 70, x2: X1 - 52, y1: KLP[0] - 18, y2: KLP[0] - 18, style: `stroke: ${TRPO}; stroke-width: 1.2; stroke-dasharray: 5 3` }),
    svg('text', { x: X1, y: KLP[0] - 14, 'text-anchor': 'end' }, `δ = ${SETTINGS.delta}`));
  const klDots = svg('g');
  view.append(klDots);

  const outTitle = svg('text', { x: 12, y: OUT[0] - 14, class: 'live-title' });
  view.append(outTitle);
  for (const v of [0, 0.5, 1]) level(OY(v), v === 0.5 ? '½' : String(v));
  const outDots = svg('g');
  view.append(outDots);
  for (const k of [0, 10, 20, 30]) view.append(svg('text', { x: f1(X(k)), y: OUT[1] + 16, 'text-anchor': 'middle' }, String(k)));
  view.append(svg('text', { x: f1((X0 + X1) / 2), y: OUT[1] + 30, 'text-anchor': 'middle' }, 'iteration'));
  const cursor = svg('line', { y1: ETA[0], y2: OUT[1], class: 'live-level' });
  view.append(cursor);

  title(SPREAD[0] - 16, 'Iteration 1: lowest and highest ratio, by epoch');
  const band = svg('rect', { x: X0, width: X1 - X0, style: `fill: color-mix(in oklch, ${CLIP} 14%, transparent); stroke: none` });
  view.append(band);
  for (const e of [-3, -2, -1, 0, 1, 2]) level(RY(10 ** e), e === 0 ? '1' : e === 1 ? '10' : e === 2 ? '100' : power(e));
  const spreadLines = [FREE, CLIP].map((colour) => [0, 1].map(() => view.appendChild(svg('path', { class: 'live-stroke', style: `stroke: ${colour}; stroke-width: 2` }))));
  const spreadTips = svg('g');
  const bandName = svg('text', { x: X1 - 4, 'text-anchor': 'end', style: `fill: ${CLIP}; font-size: 11px` });
  const epochTicks = svg('g');
  view.append(spreadTips, bandName, epochTicks, svg('text', { x: f1((X0 + X1) / 2), y: SPREAD[1] + 30, 'text-anchor': 'middle' }, 'epoch'));

  const key = html('ul', 'live-key');
  for (const [colour, name, dash] of [[CLIP, 'PPO, clip', false], [FREE, 'PPO, no clip', false], [TRPO, 'TRPO, δ = 0.01', true]]) {
    const item = html('li');
    const swatch = html('i', dash ? 'live-dash' : null);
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
    input.id = `ppo-run-${label}`;
    name.htmlFor = input.id;
    row.append(name, input);
    return { row, name, input, values };
  };
  const epsS = slider('eps', EPSILONS, EPSILONS.indexOf(PPO.eps));
  const kS = slider('epochs', EPOCHS, EPOCHS.indexOf(PPO.epochs));
  const stats = html('dl', 'live-stats live-stats-four');
  const cells = ['clip: last η', 'clip: largest KL', 'clip: most outside', 'no clip: worst drop'].map((name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  });
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, epsS.row, kS.row, stats, say);

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const TOTAL = UNFOLD + N * ITER;
  let R = null;
  let position = 0;
  let running = false;
  let last = 0;

  function rebuild() {
    const eps = EPSILONS[Number(epsS.input.value)];
    const K = EPOCHS[Number(kS.input.value)];
    epsS.name.textContent = `ε = ${eps}`;
    kS.name.textContent = `K = ${K} epoch${K > 1 ? 's' : ''}`;
    epsS.input.setAttribute('aria-valuetext', `epsilon ${eps}`);
    kS.input.setAttribute('aria-valuetext', `${K} epochs`);
    const opts = { seed: PPO.seed, eps, epochs: K };
    R = {
      eps, K,
      clip: summary(run('clip', N, opts)),
      free: summary(run('noclip', N, opts)),
      trpo: summary(run('careful', N, { seed: PPO.seed })),
      spread: { clip: spread('clip', eps, K), free: spread('noclip', eps, K) },
    };
    outTitle.textContent = `Share of ratios outside [${minus((1 - eps).toFixed(2).replace(/0$/, ''))}, ${(1 + eps).toFixed(2).replace(/0$/, '')}] after the epochs`;
    band.setAttribute('y', f1(RY(1 + eps)));
    band.setAttribute('height', f1(RY(1 - eps) - RY(1 + eps)));
    bandName.textContent = `the band, 1 ± ${eps}`;
    bandName.setAttribute('y', f1(RY(1 - eps) + 12));
    epochTicks.replaceChildren();
    const ticks = K <= 5 ? Array.from({ length: K + 1 }, (_, k) => k) : [0, K / 2, K].map(Math.round);
    for (const k of ticks) epochTicks.append(svg('text', { x: f1(X0 + (k / K) * (X1 - X0)), y: SPREAD[1] + 16, 'text-anchor': 'middle' }, String(k)));
  }

  function draw() {
    const unfolded = Math.min(1, position / UNFOLD); // share of iteration 1's epochs shown
    const p = Math.max(0, Math.min(N, (position - UNFOLD) / ITER)); // iterations drawn
    const shown = Math.floor(p + 1e-9);
    const part = p - shown;
    floors.replaceChildren();
    klDots.replaceChildren();
    outDots.replaceChildren();
    [R.trpo, R.free, R.clip].forEach((r, n) => {
      const colour = [TRPO, FREE, CLIP][n];
      const pts = r.etas.slice(0, shown + 1).map((v, k) => [X(k), v]);
      if (shown < N && part > 0) pts.push([X(shown + part), r.etas[shown] + (r.etas[shown + 1] - r.etas[shown]) * part]);
      etaLines[n].setAttribute('d', p > 0 ? `M${pts.map(([x, v]) => `${f1(x)} ${f1(v < LO ? ETA[1] + 6 : Y(v))}`).join('L')}` : '');
      const under = pts.filter(([, v]) => v < LO);
      if (under.length) {
        const [x, v] = under.reduce((a, b) => (b[1] < a[1] ? b : a));
        floors.append(
          svg('path', { d: `M${f1(x - 4)} ${ETA[1] + 2}L${f1(x)} ${ETA[1] + 8}L${f1(x + 4)} ${ETA[1] + 2}Z`, style: `fill: ${colour}; stroke: none` }),
          svg('text', { x: f1(x + 7), y: ETA[1] + 10, style: `fill: ${colour}; stroke: none` }, eta(v)),
        );
      }
      const upto = Math.min(N, Math.max(0, Math.ceil(p - 1e-9)));
      r.kls.slice(0, upto).forEach((kl, k) => {
        const style = n === 2 ? `fill: ${colour}; stroke: none` : n === 1 ? `fill: var(--color-figure); stroke: ${colour}; stroke-width: 1.4` : `fill: ${colour}; stroke: none; opacity: 0.7`;
        klDots.append(svg('circle', { cx: f1(X(k + 0.5)), cy: f1(KY(kl)), r: n === 0 ? 1.8 : n === 1 ? 2.6 : 2.8, style }));
      });
      if (n > 0) r.outs.slice(0, upto).forEach((v, k) => {
        const dx = n === 1 ? 1.6 : -1.6;
        outDots.append(svg('line', { x1: f1(X(k + 0.5) + dx), x2: f1(X(k + 0.5) + dx), y1: f1(OY(0)), y2: f1(OY(v)), style: `stroke: ${colour}; stroke-width: 2.4; stroke-linecap: butt` }));
      });
    });
    cursor.setAttribute('x1', f1(X(p)));
    cursor.setAttribute('x2', f1(X(p)));
    cursor.style.display = position > 0 && p < N ? '' : 'none';

    // Iteration 1, epoch by epoch.
    spreadTips.replaceChildren();
    const ex = (k) => X0 + (k / R.K) * (X1 - X0);
    const upto = unfolded * R.K;
    [R.spread.free, R.spread.clip].forEach((rows, n) => {
      const colour = n ? CLIP : FREE;
      ['lo', 'hi'].forEach((side, j) => {
        const pts = [];
        for (let k = 0; k <= Math.floor(upto + 1e-9); k += 1) pts.push([ex(k), rows[k][side]]);
        const k = Math.floor(upto + 1e-9);
        if (k < R.K && upto > k) pts.push([ex(upto), rows[k][side] + (rows[k + 1][side] - rows[k][side]) * (upto - k)]);
        spreadLines[n][j].setAttribute('d', position > 0 && pts.length > 1 ? `M${pts.map(([x, v]) => `${f1(x)} ${f1(RY(v))}`).join('L')}` : '');
        const end = pts.at(-1);
        if (position > 0 && (end[1] > 10 ** RHI || end[1] < 10 ** RLO)) {
          const up = end[1] > 1;
          const y = RY(end[1]);
          spreadTips.append(svg('path', { d: up ? `M${f1(end[0] - 4)} ${f1(y + 1)}L${f1(end[0])} ${f1(y - 5)}L${f1(end[0] + 4)} ${f1(y + 1)}Z` : `M${f1(end[0] - 4)} ${f1(y - 1)}L${f1(end[0])} ${f1(y + 5)}L${f1(end[0] + 4)} ${f1(y - 1)}Z`, style: `fill: ${colour}; stroke: none` }));
        }
      });
    });

    const done = position >= TOTAL - 1e-9;
    const at = (r) => r.etas[Math.min(N, Math.round(p))];
    cells[0].textContent = p > 0 ? eta(at(R.clip)) : eta(start);
    cells[1].textContent = done ? small(R.clip.klMax) : '–';
    cells[2].textContent = done ? pct(R.clip.outMax) : '–';
    cells[3].textContent = done ? R.free.worst.toFixed(2) : '–';

    const s1c = R.spread.clip.at(-1);
    const s1f = R.spread.free.at(-1);
    let text;
    if (position <= 0) text = `All three start from the long way round, η = ${eta(start)}, and see ten new walks per iteration. Each PPO iteration takes K = ${R.K} epoch${R.K > 1 ? 's' : ''} of plain gradient ascent (step α = ${PPO.rate}) on its ten walks. Press Play, or move a slider.`;
    else if (unfolded < 1) text = `Iteration 1, epoch by epoch, on the same ten walks: the lowest and highest ratio π_new / π_old over the batch. The first epoch is the same step for both.`;
    else if (!done) text = `Iteration 1 ended with ratios from ${small(s1c.lo)} to ${small(s1c.hi)} with the clip (${pct(s1c.out)} outside the band) and from ${small(s1f.lo)} to ${small(s1f.hi)} without it. Iteration ${Math.round(p)}: PPO-clip at η = ${eta(at(R.clip))}, no clip at ${eta(at(R.free))}, TRPO at ${eta(at(R.trpo))}.`;
    else {
      const c = R.clip;
      const f = R.free;
      text = `With the clip (ε = ${R.eps}, K = ${R.K}): η went from ${eta(start)} to ${eta(c.last)}, ${c.falls ? `dipping below the iteration before in ${c.falls} of ${N} iterations, by ${c.worst.toFixed(2)} at worst` : 'never dipping below the iteration before'}. Its updates had mean KL up to ${small(c.klMax)}, and up to ${pct(c.outMax)} of the ratios ended outside the band (from ${small(c.rmin)} to ${small(c.rmax)}): the clip stops the push, not the ratio. `
        + `Without the clip: KL up to ${small(f.klMax)}, ratios from ${small(f.rmin)} to ${small(f.rmax)}, and η ${f.worst > 0.5 ? `fell by up to ${f.worst.toFixed(2)} in one iteration${f.low < LO ? `, down to ${eta(f.low)}` : ''}, ending at ${eta(f.last)}` : `ended at ${eta(f.last)}`}. TRPO kept every KL at most δ = ${SETTINGS.delta} and ended at ${eta(R.trpo.last)}.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= TOTAL - 1e-9) play.textContent = 'Play again';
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
    position = Math.min(TOTAL, position + Math.max(0, Math.min(50, now - last)) / 1000);
    last = now;
    if (position >= TOTAL) return stop();
    draw();
    requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= TOTAL - 1e-9) position = 0;
    if (reduced()) {
      position = JUMPS.find((j) => j > position + 1e-9) ?? TOTAL;
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(tick);
  });
  for (const s of [epsS, kS]) {
    s.input.addEventListener('input', () => {
      rebuild();
      position = TOTAL;
      stop();
    });
  }

  rebuild();
  caption();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="run"]')) mount(img);
