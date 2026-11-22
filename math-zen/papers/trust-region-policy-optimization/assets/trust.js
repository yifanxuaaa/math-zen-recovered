// The moving version of trust.svg: one TRPO update, drawn in parameter space.
//
// The model, computed exactly (no sampling). Two squares, the path (s = 1) and
// the edge (s = 2); two actions, careful and bold; discount γ = 0.9; every
// walk starts on the path.
//   path, careful: stay on the path, reward 0
//   path, bold:    step onto the edge, reward +1
//   edge, careful: step past it, back onto the path, reward +1
//   edge, bold:    fall, reward −2, and start again on the path
// The policy is a logistic policy with one logit per square,
// π(bold | s) = σ(θ_s), so θ = (θ₁, θ₂) is a point in the plane. V, Q, A, ρ
// and η come from the 2 × 2 linear solve V = (I − γP)⁻¹r; ρ_π(s) = Σ γᵗ P(s_t = s)
// is unnormalized, as in the paper. Around θ_old:
//   L(θ)  = η(θ_old) + Σ_s ρ(s) Σ_a π_θ(a|s) A(s, a)         the surrogate
//   D̄(θ)  = Σ_s (1 − γ)ρ(s) KL(π_old(·|s) ‖ π_θ(·|s))       the mean KL
//   g     = ∇L = (ρ(s) p_s(1 − p_s)(Q(s, bold) − Q(s, careful)))_s
//   F     = ∇²D̄ = diag((1 − γ)ρ(s) p_s(1 − p_s))            the Fisher matrix
//   s     = F⁻¹g, β = √(2δ / sᵀFs), so ½(βs)ᵀF(βs) = δ
// The line search tries βs, 0.8βs, 0.64βs, … and keeps the first step whose
// exact mean KL is at most δ and whose exact surrogate gain is positive.
// The plain gradient is drawn as a step of the same length as βs.
// Play runs gradient → natural direction → scale to the ellipse → line
// search; with reduced motion each press shows the next stage. θ_old can be
// dragged or set to three starts; the slider sets δ. Without JavaScript the
// plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const GAMMA = 0.9;
const REWARD = [[0, 1], [1, -2]]; // [square][careful, bold]
const NEXT = [[0, 1], [0, 0]];
const SHRINK = 0.8;
const DELTAS = [0.005, 0.01, 0.02, 0.05, 0.1];
const STARTS = [['edge', 'bold at the edge', [-1.5, 2]], ['careful', 'careful', [-2.5, -1.5]], ['bold', 'bold everywhere', [2, 1]]];
const LEVELS = Array.from({ length: 14 }, (_, i) => i - 4); // η = −4, −3, …, 9

// The frame: θ₁ from −4 to 3 across, θ₂ from −3.8 to 3.2 up, equal scales.
const BOX = [14, 30, 326, 342];
const T1 = [-4, 3];
const T2 = [-3.8, 3.2];
const SC = (BOX[2] - BOX[0]) / (T1[1] - T1[0]);
const X = (a) => BOX[0] + (a - T1[0]) * SC;
const Y = (b) => BOX[3] - (b - T2[0]) * SC;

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
const sig = (x) => 1 / (1 + Math.exp(-x));
const kl = (p, q) => (p > 0 ? p * Math.log(p / q) : 0) + (p < 1 ? (1 - p) * Math.log((1 - p) / (1 - q)) : 0);
const num = (v, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '−');
const signed = (v, d = 2) => `${v >= 0 ? '+' : ''}${num(v, d)}`;
const pt = (t) => `${f1(X(t[0]))} ${f1(Y(t[1]))}`;

// The exact quantities of the policy with P(bold | square s) = p[s].
function solve(p) {
  const P = [[0, 0], [0, 0]];
  const r = [0, 0];
  for (let s = 0; s < 2; s += 1) {
    for (let a = 0; a < 2; a += 1) {
      const w = a ? p[s] : 1 - p[s];
      P[s][NEXT[s][a]] += w;
      r[s] += w * REWARD[s][a];
    }
  }
  const m = [[1 - GAMMA * P[0][0], -GAMMA * P[0][1]], [-GAMMA * P[1][0], 1 - GAMMA * P[1][1]]];
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const inv = [[m[1][1] / det, -m[0][1] / det], [-m[1][0] / det, m[0][0] / det]];
  const V = [inv[0][0] * r[0] + inv[0][1] * r[1], inv[1][0] * r[0] + inv[1][1] * r[1]];
  const rho = [inv[0][0], inv[0][1]]; // every walk starts on the path
  const Q = [0, 1].map((s) => [0, 1].map((a) => REWARD[s][a] + GAMMA * V[NEXT[s][a]]));
  const A = Q.map((row, s) => row.map((q) => q - V[s]));
  return { eta: V[0], Q, A, rho };
}
const eta = (t) => solve([sig(t[0]), sig(t[1])]).eta;

// Everything about one update from θ_old with radius δ.
function plan(old, delta) {
  const p = [sig(old[0]), sig(old[1])];
  const { eta: e0, Q, A, rho } = solve(p);
  const rh = rho.map((r) => (1 - GAMMA) * r);
  const g = [0, 1].map((s) => rho[s] * p[s] * (1 - p[s]) * (Q[s][1] - Q[s][0]));
  const F = [0, 1].map((s) => rh[s] * p[s] * (1 - p[s]));
  const dir = [g[0] / F[0], g[1] / F[1]];
  const sFs = F[0] * dir[0] ** 2 + F[1] * dir[1] ** 2;
  const beta = Math.sqrt((2 * delta) / sFs);
  const full = [beta * dir[0], beta * dir[1]];
  const length = Math.hypot(...full);
  const gn = Math.hypot(...g);
  const plain = [(length * g[0]) / gn, (length * g[1]) / gn];
  const at = (d) => [old[0] + d[0], old[1] + d[1]];
  const meanKL = (t) => rh[0] * kl(p[0], sig(t[0])) + rh[1] * kl(p[1], sig(t[1]));
  const surrogate = (t) => e0 + [0, 1].reduce((sum, s) => sum + rho[s] * ((1 - sig(t[s])) * A[s][0] + sig(t[s]) * A[s][1]), 0);
  const tries = [];
  for (let k = 0, f = 1; k < 30; k += 1, f *= SHRINK) {
    const t = at([f * full[0], f * full[1]]);
    const KL = meanKL(t);
    const gainL = surrogate(t) - e0;
    const ok = KL <= delta && gainL > 0;
    tries.push({ f, t, KL, gainL, gainEta: eta(t) - e0, ok });
    if (ok) break;
  }
  // The exact trust region D̄ ≤ δ is convex (KL is convex in the logits), so
  // each ray from θ_old leaves it once: find where by bisection.
  const ring = [];
  for (let i = 0; i < 180; i += 1) {
    const u = [Math.cos((2 * Math.PI * i) / 180), Math.sin((2 * Math.PI * i) / 180)];
    let lo = 0;
    let hi = 0.5;
    while (meanKL(at([hi * u[0], hi * u[1]])) < delta && hi < 64) hi *= 2;
    for (let n = 0; n < 40; n += 1) {
      const mid = (lo + hi) / 2;
      if (meanKL(at([mid * u[0], mid * u[1]])) < delta) lo = mid;
      else hi = mid;
    }
    ring.push(at([lo * u[0], lo * u[1]]));
  }
  const axes = [Math.sqrt((2 * delta) / F[0]), Math.sqrt((2 * delta) / F[1])];
  const turn = Math.acos(Math.max(-1, Math.min(1, (g[0] * dir[0] + g[1] * dir[1]) / (gn * Math.hypot(...dir)))));
  return { old, delta, e0, g, F, dir, beta, full, plain, plainKL: meanKL(at(plain)), tries, ring, axes, turn, linear: g[0] * full[0] + g[1] * full[1], plainLinear: g[0] * plain[0] + g[1] * plain[1] };
}

// Contours of η on a grid, by marching squares, as one path per level.
function contourPaths() {
  const N = 100;
  const h1 = (T1[1] - T1[0]) / N;
  const h2 = (T2[1] - T2[0]) / N;
  const v = [];
  for (let i = 0; i <= N; i += 1) {
    v.push([]);
    for (let j = 0; j <= N; j += 1) v[i].push(eta([T1[0] + i * h1, T2[0] + j * h2]));
  }
  return LEVELS.map((level) => {
    let d = '';
    for (let i = 0; i < N; i += 1) {
      for (let j = 0; j < N; j += 1) {
        const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const cuts = [];
        for (let k = 0; k < 4; k += 1) {
          const [ai, aj] = corners[k];
          const [bi, bj] = corners[(k + 1) % 4];
          const va = v[ai][aj] - level;
          const vb = v[bi][bj] - level;
          if ((va < 0) !== (vb < 0)) {
            const u = va / (va - vb);
            cuts.push([T1[0] + (ai + u * (bi - ai)) * h1, T2[0] + (aj + u * (bj - aj)) * h2]);
          }
        }
        for (let k = 0; k + 1 < cuts.length; k += 2) d += `M${pt(cuts[k])}L${pt(cuts[k + 1])}`;
      }
    }
    return d;
  });
}

// Where the contours η = 8 and η = −3 cross the lines θ₂ = −2.6 and θ₁ = 2.3.
function crossing(level, point) {
  let lo = 0;
  let hi = 1;
  const f = (u) => eta(point(u)) - level;
  for (let n = 0; n < 50; n += 1) {
    const mid = (lo + hi) / 2;
    if ((f(mid) < 0) === (f(lo) < 0)) lo = mid;
    else hi = mid;
  }
  return point((lo + hi) / 2);
}
const CONTOUR_TAGS = [
  [8, crossing(8, (u) => [T1[0] + u * (T1[1] - T1[0]), -2.6])],
  [-3, crossing(-3, (u) => [2.3, T2[0] + u * (T2[1] - T2[0])])],
];

function marker(id, color) {
  const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  m.append(svg('path', { d: 'M2 1L8 5L2 9', class: 'live-head', style: `stroke: ${color}` }));
  return m;
}

const C_MUTED = 'var(--color-muted)';
const C_STEP = 'var(--color-accent)';
const C_TRUST = 'var(--color-reinforcement-ink)';
const C_SURR = 'var(--color-plot-orange)';

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 352', role: 'img', 'aria-label': 'Parameter space of a two-square policy: contours of the return, the trust region around the old parameters and its quadratic ellipse, the plain gradient step, the natural gradient step scaled to the ellipse, and the line search.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'trust-clip' });
  clip.append(svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1] }));
  defs.append(clip, marker('trust-g', C_MUTED), marker('trust-s', C_STEP));
  const field = svg('g', { 'clip-path': 'url(#trust-clip)' });
  const levels = contourPaths().map((d) => svg('path', { d, class: 'live-level' }));
  const region = svg('path', { style: `fill: var(--color-reinforcement-soft); fill-opacity: 0.75; stroke: ${C_TRUST}; stroke-width: 1.3` });
  const ellipse = svg('ellipse', { class: 'live-stroke live-dash', style: `stroke: ${C_TRUST}; stroke-width: 1.6` });
  const level = svg('line', { class: 'live-stroke live-dash live-thin', style: `stroke: ${C_SURR}` });
  const plainArrow = svg('line', { class: 'live-stroke', style: `stroke: ${C_MUTED}`, 'marker-end': 'url(#trust-g)' });
  const stepArrow = svg('line', { class: 'live-stroke', style: `stroke: ${C_STEP}`, 'marker-end': 'url(#trust-s)' });
  const crosses = svg('g', { style: `stroke: ${C_TRUST}; stroke-width: 1.6; stroke-linecap: round` });
  const accepted = svg('circle', { r: 5, class: 'live-dot', style: `fill: ${C_STEP}` });
  field.append(...levels, region, ellipse, level, plainArrow, stepArrow, crosses, accepted);
  const dot = svg('circle', { r: 5.5, class: 'live-dot' });
  const handle = svg('circle', { r: 22, class: 'live-handle' });
  handle.setAttribute('aria-hidden', 'true');
  const halo = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';
  const nameOld = svg('text', { class: 'live-name', 'text-anchor': 'middle', style: `fill: var(--color-ink); font-weight: 600; ${halo}` }, 'θ');
  nameOld.append(svg('tspan', { dy: 3, 'font-size': 10 }, 'old'));
  const nameG = svg('text', { class: 'live-name', 'text-anchor': 'middle', style: `fill: ${C_MUTED}; ${halo}` }, 'g');
  const nameS = svg('text', { class: 'live-name', 'text-anchor': 'middle', style: `fill: ${C_STEP}; font-weight: 600; ${halo}` });
  const axis1 = svg('text', { x: BOX[2] - 6, y: BOX[3] - 8, class: 'live-name', 'text-anchor': 'end', style: halo }, 'θ₁: bold on the path →');
  // θ₂ is named at the top right: the default trust region reaches the top left.
  const axis2 = svg('text', { x: BOX[2] - 6, y: BOX[1] + 16, class: 'live-name', 'text-anchor': 'end', style: halo }, '↑ θ₂: bold at the edge');
  const title = svg('text', { x: 12, y: 20, class: 'live-title' }, 'One update, in parameter space');
  // Two contours carry their value, so the reader can see which way η grows.
  const tags = CONTOUR_TAGS.map(([level, at]) => svg('text', { x: f1(X(at[0])), y: f1(Y(at[1]) + 4), class: 'live-name', 'text-anchor': 'middle', style: `font-size: 11px; ${halo}` }, `η = ${num(level, 0)}`));
  view.append(defs, svg('rect', { x: BOX[0], y: BOX[1], width: BOX[2] - BOX[0], height: BOX[3] - BOX[1], class: 'live-level' }), field, ...tags, axis1, axis2, nameG, nameS, dot, nameOld, handle, title);

  const key = html('ul', 'live-key');
  const keyItem = (label, ...styles) => {
    const item = html('li');
    for (const [cls, style] of styles) {
      const mark = html('i', cls);
      mark.setAttribute('style', style);
      item.append(mark);
    }
    item.append(label);
    key.append(item);
  };
  keyItem('contours of η', ['', 'border-color: var(--color-rule)']);
  keyItem('KL = δ: exact, quadratic', ['', `border-color: ${C_TRUST}`], ['live-dash', `border-color: ${C_TRUST}`]);
  keyItem('gradient g', ['', `border-color: ${C_MUTED}`]);
  keyItem('natural step βs', ['', `border-color: ${C_STEP}`]);
  keyItem('level line of gᵀd', ['live-dash', `border-color: ${C_SURR}`]);

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(DELTAS.length - 1), step: '1', value: '2', id: 'trust-delta' });
  label.htmlFor = 'trust-delta';
  controls.append(play, label, slider);

  const options = html('div', 'live-options');
  const group = html('div', 'live-choice');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Where the old parameters start');
  group.append(html('span', null, 'Start'));
  let mode = 'edge';
  const choices = STARTS.map(([value, text, at]) => {
    const button = html('button', null, text);
    button.type = 'button';
    button.addEventListener('click', () => {
      mode = value;
      old = at.slice();
      rebuild();
    });
    group.append(button);
    return [value, button];
  });
  options.append(group);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueKL = stat('KL of the step');
  const valueL = stat('surrogate gain');
  const valueEta = stat('true gain');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  let old = STARTS[0][2].slice();
  let delta = DELTAS[2];
  let P = plan(old, delta);
  let stages = [];
  let position = 0; // stage index plus how far into it
  let running = false;
  let last = 0;

  // The stages of Play, in order, each with its length in milliseconds.
  function schedule() {
    stages = [['grad', 1300], ['turn', 1300], ['scale', 1500]];
    P.tries.forEach((t, i) => {
      stages.push(['try', 1100, i]);
      if (!t.ok && i + 1 < P.tries.length) stages.push(['shrink', 700, i]);
    });
  }

  function rebuild() {
    for (const [value, button] of choices) button.setAttribute('aria-pressed', String(mode === value));
    P = plan(old, delta);
    schedule();
    position = 0;
    running = false;
    label.textContent = `δ = ${delta}`;
    slider.setAttribute('aria-valuetext', `trust region radius ${delta}`);
    region.setAttribute('d', `M${P.ring.map(pt).join('L')}Z`);
    set(ellipse, { cx: f1(X(old[0])), cy: f1(Y(old[1])), rx: f1(P.axes[0] * SC), ry: f1(P.axes[1] * SC) });
    set(dot, { cx: f1(X(old[0])), cy: f1(Y(old[1])) });
    set(handle, { cx: f1(X(old[0])), cy: f1(Y(old[1])) });
    // θ_old's name sits on the side away from both steps.
    const away = [-(P.full[0] / Math.hypot(...P.full) + P.plain[0] / Math.hypot(...P.plain)), -(P.full[1] / Math.hypot(...P.full) + P.plain[1] / Math.hypot(...P.plain))];
    const n = Math.hypot(...away) || 1;
    set(nameOld, { x: f1(X(old[0]) + (20 * away[0]) / n), y: f1(Y(old[1]) - (20 * away[1]) / n + 4) });
    caption();
    draw();
  }

  // Where Play is: the stage, and how far into it (0 to 1).
  function where() {
    if (position <= 0) return { stage: -1, kind: 'idle', u: 0 };
    if (position >= stages.length) return { stage: stages.length - 1, kind: 'done', u: 1 };
    const stage = Math.floor(position);
    return { stage, kind: stages[stage][0], u: position - stage, at: stages[stage][2] };
  }

  const tipAt = (f) => [P.old[0] + f * P.full[0], P.old[1] + f * P.full[1]];
  function arrow(line, from, to, show) {
    line.style.display = show ? '' : 'none';
    if (show) set(line, { x1: f1(X(from[0])), y1: f1(Y(from[1])), x2: f1(X(to[0])), y2: f1(Y(to[1])) });
  }
  function nameAt(node, tip, d, side, text) {
    const n = Math.hypot(d[0], d[1]) || 1;
    const u = [d[0] / n, -d[1] / n]; // on screen
    const x = Math.min(BOX[2] - 8, Math.max(BOX[0] + 8, X(tip[0]) + 13 * u[0] + side * 11 * u[1]));
    const y = Math.min(BOX[3] - 6, Math.max(BOX[1] + 14, Y(tip[1]) + 13 * u[1] - side * 11 * u[0] + 4));
    set(node, { x: f1(x), y: f1(y) });
    if (text != null) node.textContent = text;
  }

  function draw() {
    const { kind, u, at, stage } = where();
    const past = (k) => kind === 'done' || (kind !== 'idle' && stage > stages.findIndex((s) => s[0] === k));
    // The plain gradient, as a step as long as βs.
    const gShown = kind === 'grad' ? ease(clamp(u / 0.85)) : past('grad') ? 1 : 0;
    const gTip = [P.old[0] + gShown * P.plain[0], P.old[1] + gShown * P.plain[1]];
    arrow(plainArrow, P.old, gTip, gShown > 0.02);
    plainArrow.style.opacity = past('grad') ? '0.6' : '1';
    nameG.style.display = gShown > 0.3 ? '' : 'none';
    // Labels on opposite sides of the two arrows when they nearly agree.
    const side = P.turn < 0.35 ? 1 : 0;
    nameAt(nameG, gTip, P.plain, -side);

    // The natural direction: turns from g to s at a short length, then grows to βs.
    const length = Math.hypot(...P.full);
    const short = 0.42 * length;
    const angG = Math.atan2(P.plain[1], P.plain[0]);
    let angS = Math.atan2(P.full[1], P.full[0]);
    if (angS - angG > Math.PI) angS -= 2 * Math.PI;
    if (angG - angS > Math.PI) angS += 2 * Math.PI;
    let f = 0;
    let dirAngle = angS;
    let tipLen = 0;
    if (kind === 'turn') {
      dirAngle = angG + (angS - angG) * ease(clamp((u - 0.15) / 0.75));
      tipLen = short * ease(clamp(u / 0.2));
    } else if (kind === 'scale') {
      tipLen = short + (length - short) * ease(clamp(u / 0.8));
    } else if (kind === 'try') {
      f = P.tries[at].f;
    } else if (kind === 'shrink') {
      f = P.tries[at].f * (1 - (1 - SHRINK) * ease(u));
    } else if (kind === 'done') {
      f = P.tries.at(-1).f;
    }
    if (f > 0) tipLen = f * length;
    const sTip = [P.old[0] + tipLen * Math.cos(dirAngle), P.old[1] + tipLen * Math.sin(dirAngle)];
    arrow(stepArrow, P.old, sTip, tipLen > 0.02);
    nameS.style.display = tipLen > 0.25 ? '' : 'none';
    // βs is named beside the middle of its arrow, on the side away from g, so
    // that the ends stay free for the line search's marks.
    const across = [Math.sin(dirAngle), Math.cos(dirAngle)]; // on screen, at a right angle to the arrow
    const awayFromG = across[0] * P.plain[0] - across[1] * P.plain[1] > 0 ? -1 : 1;
    const mid = [X(P.old[0]) + (X(sTip[0]) - X(P.old[0])) * 0.55, Y(P.old[1]) + (Y(sTip[1]) - Y(P.old[1])) * 0.55];
    set(nameS, { x: f1(mid[0] + awayFromG * 15 * across[0]), y: f1(mid[1] + awayFromG * 15 * across[1] + 4) });
    nameS.textContent = kind === 'turn' ? 'F⁻¹g' : 'βs';

    // The level line of the linear surrogate through the end of βs: it touches the ellipse there.
    const levelShown = kind === 'scale' ? clamp((u - 0.75) / 0.25) : past('scale') ? 1 : 0;
    const tip = tipAt(1);
    const gn = Math.hypot(...P.g);
    const along = [-P.g[1] / gn, P.g[0] / gn];
    set(level, { x1: f1(X(tip[0] - 1.6 * along[0])), y1: f1(Y(tip[1] - 1.6 * along[1])), x2: f1(X(tip[0] + 1.6 * along[0])), y2: f1(Y(tip[1] + 1.6 * along[1])) });
    level.style.opacity = String(levelShown);

    // The rejected tries, each marked where it ended.
    const rejected = [];
    P.tries.forEach((t, i) => {
      const judged = (kind === 'try' && at === i && u > 0.45) || (kind === 'try' && at > i) || (kind === 'shrink' && at >= i) || kind === 'done';
      if (!t.ok && judged) rejected.push(t.t);
    });
    crosses.replaceChildren(...rejected.map((t) => {
      const [cx, cy] = [X(t[0]), Y(t[1])];
      return svg('path', { d: `M${f1(cx - 4)} ${f1(cy - 4)}L${f1(cx + 4)} ${f1(cy + 4)}M${f1(cx - 4)} ${f1(cy + 4)}L${f1(cx + 4)} ${f1(cy - 4)}` });
    }));
    const final = P.tries.at(-1);
    const isAccepted = final.ok && (kind === 'done' || (kind === 'try' && at === P.tries.length - 1 && u > 0.45));
    accepted.style.display = isAccepted ? '' : 'none';
    if (isAccepted) stepArrow.removeAttribute('marker-end');
    else stepArrow.setAttribute('marker-end', 'url(#trust-s)');
    set(accepted, { cx: f1(X(final.t[0])), cy: f1(Y(final.t[1])) });
    figure.classList.toggle('is-best', kind === 'done' && final.ok);

    // The numbers of the try under way.
    const shown = kind === 'try' || kind === 'shrink' ? P.tries[at] : kind === 'done' ? final : null;
    valueKL.textContent = shown ? num(shown.KL, 3) : '–';
    valueL.textContent = shown ? signed(shown.gainL) : '–';
    valueEta.textContent = shown ? signed(shown.gainEta) : '–';

    const text = sentence(kind, at, u);
    if (say.textContent !== text) say.textContent = text;
  }

  function sentence(kind, at, u) {
    const times = P.plainKL / P.delta;
    const deg = Math.round((P.turn * 180) / Math.PI);
    if (kind === 'idle') return `The shaded region is the trust region, where the mean KL from the old policy (the circle) is at most δ = ${P.delta}; the dashed ellipse is its quadratic model ½dᵀFd ≤ δ. Press Play, drag the circle or change δ.`;
    if (kind === 'grad') {
      return times > 1
        ? `The plain gradient g, as a step as long as the one to come, ends at KL = ${num(P.plainKL, 3)}, ${num(times, 1)} times δ: ${times > 2 ? 'far ' : ''}outside the trust region.`
        : `The plain gradient g, as a step as long as the one to come, leaves the ellipse but stays just inside the true trust region (KL = ${num(P.plainKL, 3)}): here the quadratic model overstates the KL.`;
    }
    if (kind === 'turn') {
      return deg < 5
        ? `Here F is nearly round, so F⁻¹g points almost the same way as g (${deg}°): the two only differ when some changes cost more KL than others.`
        : `F⁻¹g turns ${deg}° away from g, toward the long axis of the ellipse, where the policy can move far for little KL.`;
    }
    if (kind === 'scale') return `β = √(2δ / sᵀFs) = ${num(P.beta, 3)} stretches s to the ellipse, where the level line of the linear surrogate just touches it: the linear gain gᵀd = ${num(P.linear)} is the largest the ellipse allows.`;
    const t = P.tries[at];
    if (kind === 'try' || kind === 'shrink') {
      const factor = at === 0 ? 'βs' : `${num(t.f, 3)}·βs`;
      if (kind === 'try' && u <= 0.45) return `Line search, try ${at + 1}: check ${factor} on the real KL and the real surrogate, not on their approximations.`;
      if (t.ok) return `Try ${at + 1}: KL = ${num(t.KL, 3)} ≤ δ and the surrogate gains ${num(t.gainL)}: accepted.`;
      if (t.KL > P.delta) return `Try ${at + 1}: the true KL is ${num(t.KL, 3)}, more than δ = ${P.delta}; the ellipse was only a model of it, so the step shrinks by ${SHRINK}.`;
      return `Try ${at + 1}: the surrogate does not improve (${signed(t.gainL)}), so the step shrinks by ${SHRINK}.`;
    }
    const final = P.tries.at(-1);
    const n = P.tries.length - 1;
    const prefix = n === 0 ? 'Accepted at once' : `Accepted after ${n} shrink${n > 1 ? 's' : ''}`;
    return `${prefix}: KL = ${num(final.KL, 3)} ≤ δ, the surrogate gains ${num(final.gainL)} and the true return η gains ${num(final.gainEta)}${Math.abs(final.gainEta - final.gainL) >= 0.005 ? `, ${final.gainEta < final.gainL ? 'less' : 'more'} than the surrogate promised, because the new policy visits the two squares in other proportions` : ''}.`;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= stages.length) play.textContent = 'Play again';
    else if (reduced()) play.textContent = position > 0 ? 'Next' : 'Play';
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
    const stage = Math.floor(position);
    position = Math.min(stages.length, position + dt / stages[Math.min(stage, stages.length - 1)][1]);
    if (position >= stages.length) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= stages.length) position = 0;
    if (reduced()) {
      // One whole stage per press, shown at its end.
      const next = position <= 0 ? 0 : Math.floor(position) + 1;
      position = next >= stages.length ? stages.length : next + 0.999;
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    delta = DELTAS[Number(slider.value)];
    rebuild();
  });

  // Dragging θ_old anywhere in the frame plans a new update from there.
  function follow(event) {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
    const px = Math.min(BOX[2] - 10, Math.max(BOX[0] + 10, p.x));
    const py = Math.min(BOX[3] - 10, Math.max(BOX[1] + 10, p.y));
    old = [T1[0] + (px - BOX[0]) / SC, T2[0] + (BOX[3] - py) / SC];
    mode = 'own';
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

for (const img of document.querySelectorAll('img[data-live="trust"]')) mount(img);
