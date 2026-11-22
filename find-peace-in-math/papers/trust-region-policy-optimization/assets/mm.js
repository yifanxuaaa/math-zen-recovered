// The moving version of mm.svg: minorize–maximize, the proof of monotonic
// improvement, run on a world small enough to compute exactly.
//
// The model. The two squares of trust.js, the path and the edge, with the same
// rewards and γ = 0.9 (path, careful: stay, 0; path, bold: onto the edge, +1;
// edge, careful: back onto the path, +1; edge, bold: fall, −2, start again on
// the path). Here the walker cannot tell the squares apart: it is bold with the
// same probability q on both, so the policy has one parameter, q ∈ [0, 1].
// For the current policy qᵢ, everything is exact (a 2 × 2 linear solve):
//   η(q)              the return, starting on the path
//   L(q)  = η(qᵢ) + Σ_s ρᵢ(s) Σ_a π_q(a|s) Aᵢ(s, a)
//         = η(qᵢ) + (q − qᵢ) Σ_s ρᵢ(s)(Aᵢ(s, bold) − Aᵢ(s, careful)),
//           a straight line in q: the tangent of η at qᵢ
//   D_KL^max(qᵢ, q) = KL(Bernoulli(qᵢ) ‖ Bernoulli(q)), the same on both squares
//   C_theory = 4εγ/(1 − γ)² with ε = max |Aᵢ(s, a)|
//   Mᵢ(q) = L(q) − C·D_KL^max(qᵢ, q), with C = k·C_theory
// q_{i+1} is the exact maximizer of Mᵢ (Mᵢ is concave in q; its slope is
// zero where slope·q(1 − q) = C(q − qᵢ), found by bisection). The slider sets
// k; for small k, Mᵢ can rise above η, and the picture shades where.
// Play runs the iterations; with reduced motion each press shows one whole
// iteration. q₀ can be dragged along the curve. Without JavaScript the plain
// picture stays.
const NS = 'http://www.w3.org/2000/svg';
const GAMMA = 0.9;
const REWARD = [[0, 1], [1, -2]]; // [square][careful, bold]
const NEXT = [[0, 1], [0, 0]];
const KS = [[1, 'theory'], [1 / 3, 'theory ÷ 3'], [1 / 10, 'theory ÷ 10'], [1 / 30, 'theory ÷ 30'], [1 / 100, 'theory ÷ 100'], [1 / 300, 'theory ÷ 300'], [0, '0']];
const ROUNDS = 6;
const Q0 = 0.05;

// The frame: q from 0 to 1 across, η from −4.6 to 3.4 up.
const BOX = [40, 32, 328, 268];
const YR = [-4.6, 3.4];
const X = (q) => BOX[0] + q * (BOX[2] - BOX[0]);
const Y = (v) => BOX[3] - ((v - YR[0]) / (YR[1] - YR[0])) * (BOX[3] - BOX[1]);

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
const f1 = (v) => v.toFixed(1);
const ease = (u) => u * u * (3 - 2 * u);
const clamp = (u) => Math.max(0, Math.min(1, u));
const kl = (p, q) => (p > 0 ? p * Math.log(p / q) : 0) + (p < 1 ? (1 - p) * Math.log((1 - p) / (1 - q)) : 0);
const num = (v, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '−');
const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const yClip = (v) => Math.max(YR[0] - 1, Math.min(YR[1] + 1, v));

function solve(q) {
  const P = [[0, 0], [0, 0]];
  const r = [0, 0];
  for (let s = 0; s < 2; s += 1) {
    for (let a = 0; a < 2; a += 1) {
      const w = a ? q : 1 - q;
      P[s][NEXT[s][a]] += w;
      r[s] += w * REWARD[s][a];
    }
  }
  const m = [[1 - GAMMA * P[0][0], -GAMMA * P[0][1]], [-GAMMA * P[1][0], 1 - GAMMA * P[1][1]]];
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const inv = [[m[1][1] / det, -m[0][1] / det], [-m[1][0] / det, m[0][0] / det]];
  const V = [inv[0][0] * r[0] + inv[0][1] * r[1], inv[1][0] * r[0] + inv[1][1] * r[1]];
  const rho = [inv[0][0], inv[0][1]];
  const A = [0, 1].map((s) => [0, 1].map((a) => REWARD[s][a] + GAMMA * V[NEXT[s][a]] - V[s]));
  return { eta: V[0], A, rho };
}
const eta = (q) => solve(q).eta;

// The bound at qᵢ for a given k.
function bound(qi, k) {
  const { eta: e, A, rho } = solve(qi);
  const slope = rho[0] * (A[0][1] - A[0][0]) + rho[1] * (A[1][1] - A[1][0]);
  const eps = Math.max(...A.flat().map(Math.abs));
  const theory = (4 * eps * GAMMA) / (1 - GAMMA) ** 2;
  const C = k * theory;
  const L = (q) => e + slope * (q - qi);
  const M = (q, c = C) => (c === 0 ? L(q) : L(q) - c * kl(qi, q));
  let next;
  if (C === 0) next = slope > 0 ? 1 : slope < 0 ? 0 : qi;
  else {
    // M′(q) has the sign of slope·q(1 − q) − C(q − qᵢ), which falls from + to − on (0, 1).
    let lo = 0;
    let hi = 1;
    for (let n = 0; n < 60; n += 1) {
      const mid = (lo + hi) / 2;
      if (slope * mid * (1 - mid) - C * (mid - qi) > 0) lo = mid;
      else hi = mid;
    }
    next = (lo + hi) / 2;
  }
  return { qi, e, slope, eps, theory, C, L, M, next };
}

const SAMPLE = (() => {
  const out = new Set();
  for (let i = 0; i <= 240; i += 1) out.add(i / 240);
  for (let i = 0; i <= 500; i += 1) out.add(1 / (1 + Math.exp(-(-8 + (16 * i) / 500))));
  return [...out].sort((a, b) => a - b);
})();
const ETA = SAMPLE.map(eta);
const PEAK = (() => {
  let lo = 0;
  let hi = 1;
  for (let n = 0; n < 80; n += 1) {
    const a = lo + (hi - lo) / 3;
    const b = hi - (hi - lo) / 3;
    if (eta(a) < eta(b)) lo = a;
    else hi = b;
  }
  return (lo + hi) / 2;
})();

// The smallest C for which Mᵢ stays below η, on the sampled grid.
function needed(qi) {
  const b = bound(qi, 0);
  let worst = 0;
  SAMPLE.forEach((q, n) => {
    const d = kl(qi, q);
    if (d > 1e-12) worst = Math.max(worst, (b.L(q) - ETA[n]) / d);
  });
  return worst;
}

function run(q0, k) {
  const rounds = [];
  let q = q0;
  for (let i = 0; i < ROUNDS; i += 1) {
    const b = bound(q, k);
    const next = b.next;
    let above = 0;
    SAMPLE.forEach((x, n) => { above = Math.max(above, b.M(x) - ETA[n]); });
    rounds.push({ ...b, etaNext: eta(next), mNext: b.M(next), above: above > 1e-9 });
    if (Math.abs(next - q) < 1e-5) break;
    q = next;
  }
  return rounds;
}

const C_ETA = 'var(--color-ink)';
const C_SURR = 'var(--color-plot-orange)';
const C_BOUND = 'var(--color-plot-blue)';
const C_GAIN = 'var(--color-accent)';
const C_BAD = 'var(--color-plot-red)';

function curve(f) {
  return `M${SAMPLE.map((q) => `${f1(X(q))} ${f1(Y(yClip(f(q))))}`).join('L')}`;
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 310', role: 'img', 'aria-label': 'The return η of a one-parameter policy against q, with the surrogate tangent line and the lower bound M at the current policy; each step jumps to the top of M, and η never falls while M stays below η.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'mm-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  defs.append(clip);
  const field = svg('g', { 'clip-path': 'url(#mm-clip)' });
  const zero = svg('line', { x1: BOX[0], x2: BOX[2], y1: f1(Y(0)), y2: f1(Y(0)), class: 'live-level' });
  const ghosts = svg('g', { style: `fill: none; stroke: ${C_BOUND}; stroke-width: 1.2; stroke-opacity: 0.28` });
  const wrong = svg('path', { style: `fill: ${C_BAD}; fill-opacity: 0.16; stroke: none` });
  const etaLine = svg('path', { d: curve(eta), class: 'live-stroke', style: `stroke: ${C_ETA}` });
  const tangent = svg('line', { class: 'live-stroke live-thin', style: `stroke: ${C_SURR}` });
  const lower = svg('path', { class: 'live-stroke', style: `stroke: ${C_BOUND}` });
  const floor = svg('line', { class: 'live-stroke live-dash live-thin', style: 'stroke: var(--color-muted)' });
  const sure = svg('line', { class: 'live-stroke', style: `stroke: ${C_BOUND}; stroke-width: 3; stroke-linecap: round` });
  const extra = svg('line', { class: 'live-stroke', style: `stroke: ${C_GAIN}; stroke-width: 3; stroke-linecap: round` });
  field.append(zero, ghosts, wrong, etaLine, tangent, lower, floor, sure, extra);
  const trail = svg('g');
  const mover = svg('circle', { r: 4, style: `fill: ${C_BOUND}; stroke: var(--color-figure); stroke-width: 1.5` });
  const dot = svg('circle', { r: 5.5, class: 'live-dot' });
  const handle = svg('circle', { r: 22, class: 'live-handle' });
  handle.setAttribute('aria-hidden', 'true');
  const halo = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';
  const nameQ = svg('text', { class: 'live-name', 'text-anchor': 'middle', style: `fill: var(--color-ink); font-weight: 600; ${halo}` });
  const nameEta = svg('text', { class: 'live-name', style: `fill: ${C_ETA}; ${halo}` }, 'η');
  const nameM = svg('text', { class: 'live-name', style: `fill: ${C_BOUND}; font-weight: 600; ${halo}` });
  const nameL = svg('text', { class: 'live-name', style: `fill: ${C_SURR}; ${halo}` }, 'L');
  const axis = svg('g');
  for (const v of [-4, -2, 0, 2]) axis.append(svg('text', { x: BOX[0] - 6, y: f1(Y(v) + 4), class: 'live-name', 'text-anchor': 'end' }, num(v, 0)));
  for (const q of [0, 0.5, 1]) axis.append(svg('text', { x: f1(X(q)), y: BOX[3] + 16, class: 'live-name', 'text-anchor': 'middle' }, String(q)));
  axis.append(svg('text', { x: f1((BOX[0] + BOX[2]) / 2), y: BOX[3] + 34, class: 'live-name', 'text-anchor': 'middle' }, 'q = P(bold), the same on both squares'));
  const title = svg('text', { x: 12, y: 20, class: 'live-title' }, 'Climb the lower bound');
  view.append(defs, svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1], class: 'live-level' }), axis, field, trail, mover, dot, nameEta, nameL, nameM, nameQ, handle, title);
  // The name of η sits at the right end of the curve, where it falls.
  set(nameEta, { x: f1(X(0.86) + 8), y: f1(Y(eta(0.86)) - 6) });

  const key = html('ul', 'live-key');
  const keyItem = (label, ...styles) => {
    const item = html('li');
    for (const style of styles) {
      const mark = html('i');
      mark.setAttribute('style', style);
      item.append(mark);
    }
    item.append(label);
    key.append(item);
  };
  keyItem('true return η', `border-color: ${C_ETA}`);
  keyItem('surrogate L', `border-color: ${C_SURR}`);
  keyItem('bound M = L − C·KL', `border-color: ${C_BOUND}`);
  keyItem('gain: guaranteed, beyond', `width: 10px; border-color: ${C_BOUND}; border-top-width: 3px`, `width: 10px; border-color: ${C_GAIN}; border-top-width: 3px`);

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(KS.length - 1), step: '1', value: '3', id: 'mm-c' });
  label.htmlFor = 'mm-c';
  controls.append(play, label, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statEta = stat('η(qᵢ)');
  const statSure = stat('promised gain');
  const statC = stat('C');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  let q0 = Q0;
  let k = KS[3][0];
  let rounds = run(q0, k);
  let stages = [];
  let position = 0;
  let running = false;
  let last = 0;

  function schedule() {
    stages = [];
    rounds.forEach((_, i) => {
      const quick = i >= 2 ? 0.7 : 1;
      stages.push(['tangent', 700 * quick, i], ['bend', 1200 * quick, i], ['climb', 900 * quick, i], ['rise', 600 * quick, i], ['hold', 1400 * quick, i]);
    });
  }
  function rebuild() {
    rounds = run(q0, k);
    schedule();
    position = 0;
    running = false;
    const name = KS[Number(slider.value)][1];
    label.textContent = `C = ${name}`;
    slider.setAttribute('aria-valuetext', `C equals ${name}`);
    caption();
    draw();
  }
  function where() {
    if (position <= 0) return { kind: 'idle', i: 0, u: 0 };
    if (position >= stages.length) return { kind: 'done', i: rounds.length - 1, u: 1 };
    const n = Math.floor(position);
    return { kind: stages[n][0], i: stages[n][2], u: position - n };
  }
  const order = ['tangent', 'bend', 'climb', 'rise', 'hold'];
  const reached = (kind, name) => kind === 'done' || order.indexOf(kind) >= order.indexOf(name);

  function draw() {
    const { kind, i, u } = where();
    const r = rounds[i];
    const active = kind !== 'idle';
    // Earlier bounds stay as faint ghosts.
    const upto = kind === 'done' ? rounds.length - 1 : i;
    ghosts.replaceChildren(...rounds.slice(0, upto).map((b) => svg('path', { d: curve((q) => b.M(q)) })));
    // The tangent line L, growing out from the point of contact.
    const grow = kind === 'tangent' ? ease(clamp(u / 0.8)) : active ? 1 : 0;
    const reach = 1.2 * grow;
    set(tangent, { x1: f1(X(r.qi - reach)), y1: f1(Y(r.L(r.qi - reach))), x2: f1(X(r.qi + reach)), y2: f1(Y(r.L(r.qi + reach))) });
    tangent.style.display = grow > 0 ? '' : 'none';
    tangent.style.opacity = reached(kind, 'climb') ? '0.55' : '1';
    // The bound M, bending down from L as C·KL is subtracted.
    const bent = kind === 'bend' ? clamp(u / 0.85) : reached(kind, 'climb') ? 1 : 0;
    const c = r.C * bent ** 3;
    lower.style.display = reached(kind, 'bend') ? '' : 'none';
    lower.setAttribute('d', curve((q) => r.M(q, c)));
    // Where M is above η, it is no lower bound: shade the gap.
    const showWrong = r.above && bent >= 1;
    if (showWrong) {
      let d = '';
      let run = [];
      const flush = () => {
        if (run.length > 1) d += `M${run.map(([q, m]) => `${f1(X(q))} ${f1(Y(yClip(m)))}`).join('L')}L${run.slice().reverse().map(([q, , e]) => `${f1(X(q))} ${f1(Y(yClip(e)))}`).join('L')}Z`;
        run = [];
      };
      SAMPLE.forEach((q, n) => {
        const m = r.M(q);
        if (m > ETA[n]) run.push([q, m, ETA[n]]);
        else flush();
      });
      flush();
      wrong.setAttribute('d', d);
    }
    wrong.style.display = showWrong ? '' : 'none';
    // The climb to the top of M, then the rise to η.
    let mq = r.qi;
    let my = r.e;
    if (kind === 'climb') {
      mq = r.qi + (r.next - r.qi) * ease(u);
      my = r.M(mq);
    } else if (kind === 'rise' || kind === 'hold' || kind === 'done') {
      mq = r.next;
      const t = kind === 'rise' ? ease(u) : 1;
      my = r.mNext + (r.etaNext - r.mNext) * t;
    }
    const moving = kind === 'climb' || kind === 'rise';
    mover.style.display = moving ? '' : 'none';
    set(mover, { cx: f1(X(mq)), cy: f1(Math.min(BOX[3], Math.max(BOX[1], Y(my)))) });
    // The guarantee: from η(qᵢ) up to Mᵢ(qᵢ₊₁) is promised, the rest is extra.
    const proof = reached(kind, 'rise');
    for (const node of [floor, sure, extra]) node.style.display = proof ? '' : 'none';
    if (proof) {
      const x = f1(X(r.next));
      set(floor, { x1: f1(X(r.qi)), y1: f1(Y(r.e)), x2: x, y2: f1(Y(r.e)) });
      set(sure, { x1: x, y1: f1(Y(r.e)), x2: x, y2: f1(Y(yClip(r.mNext))) });
      const t = kind === 'rise' ? ease(u) : 1;
      const top = r.mNext + (r.etaNext - r.mNext) * t;
      set(extra, { x1: x, y1: f1(Y(yClip(r.mNext))), x2: x, y2: f1(Y(yClip(top))) });
      sure.style.stroke = r.mNext >= r.e - 1e-12 ? C_BOUND : C_BAD;
      extra.style.stroke = r.etaNext >= r.mNext - 1e-12 ? C_GAIN : C_BAD;
    }
    // The policies so far, and the current one.
    const visited = rounds.slice(0, kind === 'done' ? rounds.length : i).map((b) => b.qi);
    if (kind === 'done') visited.push(r.next);
    trail.replaceChildren(...visited.map((q) => svg('circle', { cx: f1(X(q)), cy: f1(Y(yClip(eta(q)))), r: 2.5, style: `fill: ${C_ETA}` })));
    const current = kind === 'done' ? r.next : r.qi;
    set(dot, { cx: f1(X(current)), cy: f1(Y(yClip(eta(current)))) });
    set(handle, { cx: f1(X(q0)), cy: f1(Y(eta(q0))) });
    const index = kind === 'done' ? i + 1 : i;
    nameQ.textContent = `q${sub(index)}`;
    set(nameQ, { x: f1(X(current)), y: f1(Y(yClip(eta(current))) - 13) });
    nameM.textContent = `M${sub(i)}`;
    nameM.style.display = reached(kind, 'bend') && kind !== 'done' ? '' : 'none';
    nameL.style.display = grow > 0.5 && kind !== 'done' ? '' : 'none';
    // M's name sits just right of its top; L's name near the end of the tangent line.
    const mTop = Math.min(YR[1] - 0.2, Math.max(YR[0] + 0.4, r.M(r.next, c)));
    set(nameM, { x: f1(Math.min(BOX[2] - 24, X(r.next) + 8)), y: f1(Y(mTop) + 16) });
    const lEnd = Math.min(1, r.qi + 0.25);
    set(nameL, { x: f1(Math.min(BOX[2] - 12, X(lEnd) + 4)), y: f1(Math.max(BOX[1] + 12, Y(r.L(lEnd)) - 6)) });
    figure.classList.toggle('is-best', kind === 'done' && Math.abs(r.next - PEAK) < 0.01);

    statEta.textContent = num(kind === 'done' ? r.etaNext : r.e);
    statSure.textContent = !reached(kind, 'climb') ? '–' : r.above ? 'none' : num(r.mNext - r.e, Math.abs(r.mNext - r.e) < 0.01 ? 4 : 2);
    statC.textContent = r.C === 0 ? '0' : r.C >= 100 ? r.C.toFixed(0) : num(r.C, r.C >= 10 ? 1 : 2);
    const text = sentence(kind, i);
    if (say.textContent !== text) say.textContent = text;
  }

  function sentence(kind, i) {
    const r = rounds[i];
    const a = sub(i);
    const b = sub(i + 1);
    if (kind === 'idle') return `The walker is bold with probability q₀ = ${num(q0, 3)} on both squares, and η = ${num(r.e)}. Press Play to build a lower bound and climb it, change C, or drag q₀.`;
    if (kind === 'tangent') return `The surrogate L at q${a} is the tangent line of η: the same value and the same slope, but it does not know that bolder walking also reaches the edge more often.`;
    if (kind === 'bend') {
      return r.above
        ? `Subtracting C·D_KL^max with C = ${num(r.C, 1)} bends L down into M${a}, but not enough: in the red region M${a} is above η, so it is no lower bound.`
        : `Subtracting C·D_KL^max bends L down into M${a}, which touches η at q${a} and stays below it everywhere.`;
    }
    if (kind === 'climb') return `The next policy q${b} = ${num(r.next, 3)} is the top of M${a}.`;
    const fell = r.etaNext < r.e - 1e-9;
    if (kind === 'rise' || kind === 'hold') {
      if (fell) return `η fell from ${num(r.e)} to ${num(r.etaNext)}: M${a} was not below η, so nothing stopped the step from going too far.`;
      if (r.above) return `η rose to ${num(r.etaNext)}, but by luck: M${a} was above η in places, so the inequality η(q${b}) ≥ M${a}(q${b}) was not promised.`;
      return `η(q${b}) = ${num(r.etaNext)} ≥ M${a}(q${b}) = ${num(r.mNext)} ≥ M${a}(q${a}) = η(q${a}) = ${num(r.e)}: the return cannot go down.`;
    }
    // Done.
    const end = r.next;
    const first = rounds[0];
    if (k === 1) {
      const need = needed(first.qi);
      return `After ${rounds.length} steps q moved only from ${num(first.qi, 3)} to ${num(end, 3)}: the theory's C = ${first.theory.toFixed(0)} is about ${Math.round(first.theory / need)} times the ${num(need, 1)} this world needs at q₀, so each step is tiny. Try a smaller C.`;
    }
    if (rounds.some((x) => x.etaNext < x.e - 1e-9)) return `With C this small the bound fails and η goes up and down: the guarantee needs M below η, which only a large enough C provides.`;
    const luck = rounds.some((x) => x.above) ? ' η never went down, but only by luck: M was not always below η.' : ' η never went down.';
    if (Math.abs(end - PEAK) < 0.01) return `After ${rounds.length} steps q = ${num(end, 3)} and η = ${num(eta(end))}, the best a walker that cannot tell the squares apart can do (q* = ${num(PEAK, 3)}).${luck}`;
    return `After ${rounds.length} steps q = ${num(end, 3)} and η = ${num(eta(end))}, still climbing towards the best blind policy q* = ${num(PEAK, 3)} (η = ${num(eta(PEAK))}).${luck}`;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= stages.length) play.textContent = 'Play again';
    else if (reduced()) play.textContent = position > 0 ? 'Next step' : 'Play';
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
    const n = Math.min(Math.floor(position), stages.length - 1);
    position = Math.min(stages.length, position + dt / stages[n][1]);
    if (position >= stages.length) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= stages.length) position = 0;
    if (reduced()) {
      // One whole iteration per press, shown with its guarantee.
      const i = position <= 0 ? 0 : where().i + 1;
      position = i >= rounds.length ? stages.length : stages.findIndex((s) => s[2] === i && s[0] === 'hold') + 0.999;
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    k = KS[Number(slider.value)][0];
    rebuild();
  });

  // Dragging the first policy along the curve.
  function follow(event) {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
    q0 = Math.min(0.97, Math.max(0.01, (p.x - BOX[0]) / (BOX[2] - BOX[0])));
    rebuild();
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

  rebuild();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="mm"]')) mount(img);
