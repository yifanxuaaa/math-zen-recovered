// The moving version of lambda.svg: GAE(γ, λ) on the cliff world.
//
// The world and the Walker's habit are the Markov Decision Processes note's:
// 4 × 12 cells, start S bottom-left, goal G bottom-right, the cliff between
// them; −1 a step, −100 and the end for a step into the cliff; γ = 0.95; the
// habit is a softmax of θ[s, a] = Q*(s, a) / T with T = 1. Everything exact is
// a linear solve: V_π, A_π, the discounted visits ρ and the true gradient
// ∂η/∂θ[s, b] = ρ(s) π(b | s) A(s, b).
//
// The critic is learned from ten walks (seed 1): each cell's mean discounted
// return over its visits (the mean of the cell values for a cell no walk
// reached), or it is the exact V_π. The TD residual of a step is
// δ_t = r_t + γ V(s_{t+1}) − V(s_t), and GAE is Â_t = Σ_l (γλ)^l δ_{t+l},
// computed backwards along each walk. 4000 walks (seed 2) make 400 estimates
// of the gradient, ten walks each: ĝ[s, b] = mean over the walks of
// Σ_t γᵗ (1[a_t = b] − π(b | s_t)) Â_t. The cloud shows two of the 148
// entries (up at S across, up one cell above S upwards), the cross the true
// gradient and the ring the mean of the 400. The bias is exact (the expected
// GAE given (s, a) solves U = d_π + γλ P_π U); the spread is the root mean
// square distance of the 400 estimates from their mean, over all 148 entries.
// tools/figures/policy-gradients-and-advantage-estimation.py is the same
// computation in Python; it prints the numbers the note quotes.
//
// The slider sets λ; the walk on the board fades by (γλ)ˡ and the cloud moves.
// Play walks the Walker along one walk, adding each step's weighted δ to the
// estimate for its first move; Play again takes the next walk. With reduced
// motion each press of Next takes one step. Nothing starts by itself. Without
// JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const ROWS = 4;
const COLS = 12;
const N = ROWS * COLS;
const GAMMA = 0.95;
const TEMP = 1;
const HORIZON = 100;
const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const ARROWS = ['↑', '→', '↓', '←'];
const CRITIC_WALKS = 10;
const CRITIC_SEED = 1;
const BATCH = 10;
const BATCHES = 400;
const CLOUD_SEED = 2;
const START_LAMBDA = 19; // λ = 0.95, slider steps of 0.05
const STEP_MS = 420;
const WALKS_SHOWN = 40; // Play again goes through the first 40 walks, then starts over

const cell = (r, c) => r * COLS + c;
const START = cell(3, 0);
const ABOVE = cell(2, 0);
const GOAL = cell(3, 11);
const CLIFF = new Set(Array.from({ length: 10 }, (_, i) => cell(3, i + 1)));
const LIVE = Array.from({ length: N }, (_, s) => !CLIFF.has(s) && s !== GOAL);
const XC = [START, 0]; // the cloud's two entries: up at S, up above S
const YC = [ABOVE, 0];

const NEXT = [];
const REW = [];
for (let s = 0; s < N; s += 1) {
  const [r, c] = [Math.floor(s / COLS), s % COLS];
  NEXT.push([]);
  REW.push([]);
  for (const [dr, dc] of MOVES) {
    let [nr, nc] = [r + dr, c + dc];
    if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) [nr, nc] = [r, c];
    const n = cell(nr, nc);
    NEXT[s].push(n);
    REW[s].push(CLIFF.has(n) ? -100 : -1);
  }
}
const POW = [1];
for (let t = 0; t < HORIZON; t += 1) POW.push(POW[t] * GAMMA);
const qvalues = (V) => NEXT.map((row, s) => row.map((n, a) => REW[s][a] + GAMMA * (LIVE[n] ? V[n] : 0)));

const QSTAR = (() => {
  let V = new Array(N).fill(0);
  for (let k = 0; k < 2000; k += 1) {
    const Q = qvalues(V);
    const W = Q.map((q, s) => (LIVE[s] ? Math.max(...q) : 0));
    if (W.every((w, s) => Math.abs(w - V[s]) < 1e-14)) return Q;
    V = W;
  }
  return qvalues(V);
})();
const PI = QSTAR.map((q) => {
  const m = Math.max(...q);
  const e = q.map((v) => Math.exp((v - m) / TEMP));
  const z = e.reduce((x, y) => x + y, 0);
  return e.map((v) => v / z);
});

// Gauss–Jordan elimination with partial pivoting, as in the figure script.
function solve(M, b) {
  const n = b.length;
  const A = M.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i += 1) {
    let p = i;
    for (let r = i + 1; r < n; r += 1) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]];
    for (let r = 0; r < n; r += 1) {
      if (r === i || A[r][i] === 0) continue;
      const f = A[r][i] / A[i][i];
      for (let k = i; k <= n; k += 1) A[r][k] -= f * A[i][k];
    }
  }
  return A.map((row, i) => row[n] / row[i]);
}

// The truth: V, A, ρ and the gradient ρ π A.
const TRUTH = (() => {
  const K = Array.from({ length: N }, (_, s) => Array.from({ length: N }, (__, j) => (s === j ? 1 : 0)));
  const r = new Array(N).fill(0);
  for (let s = 0; s < N; s += 1) {
    if (!LIVE[s]) continue;
    for (let a = 0; a < 4; a += 1) {
      r[s] += PI[s][a] * REW[s][a];
      if (LIVE[NEXT[s][a]]) K[s][NEXT[s][a]] -= GAMMA * PI[s][a];
    }
  }
  const V = solve(K, r).map((v, s) => (LIVE[s] ? v : 0));
  const A = qvalues(V).map((q, s) => q.map((v) => v - V[s]));
  const mu = new Array(N).fill(0);
  mu[START] = 1;
  const rho = solve(K[0].map((_, i) => K.map((row) => row[i])), mu).map((x, s) => (LIVE[s] ? x : 0));
  const grad = new Float64Array(N * 4);
  for (let s = 0; s < N; s += 1) if (LIVE[s]) for (let a = 0; a < 4; a += 1) grad[s * 4 + a] = rho[s] * PI[s][a] * A[s][a];
  return { V, A, rho, grad, eta: V[START] };
})();

// The seeded generator of the TRPO page's gridworld.js.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
    t = (t ^ (t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0))) >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function sample(rng, k) {
  const walks = [];
  for (let w = 0; w < k; w += 1) {
    let s = START;
    const cells = [s];
    const moves = [];
    const rewards = [];
    while (moves.length < HORIZON) {
      const u = rng();
      let a = 0;
      let acc = PI[s][0];
      while (a < 3 && u >= acc) { a += 1; acc += PI[s][a]; }
      rewards.push(REW[s][a]);
      moves.push(a);
      s = NEXT[s][a];
      cells.push(s);
      if (!LIVE[s]) break;
    }
    walks.push({ cells, moves, rewards });
  }
  return walks;
}

const LEARNED = (() => {
  const tot = new Array(N).fill(0);
  const n = new Array(N).fill(0);
  for (const w of sample(mulberry32(CRITIC_SEED), CRITIC_WALKS)) {
    let g = 0;
    const back = [];
    for (let t = w.moves.length - 1; t >= 0; t -= 1) { g = w.rewards[t] + GAMMA * g; back.push(g); }
    back.reverse().forEach((G, t) => { tot[w.cells[t]] += G; n[w.cells[t]] += 1; });
  }
  const seen = tot.map((v, s) => (n[s] ? v / n[s] : null)).filter((v) => v !== null);
  const fill = seen.reduce((x, y) => x + y, 0) / seen.length;
  return tot.map((v, s) => (LIVE[s] ? (n[s] ? v / n[s] : fill) : 0));
})();
const CRITICS = { learned: LEARNED, exact: TRUTH.V };
const WALKS = sample(mulberry32(CLOUD_SEED), BATCH * BATCHES);

const deltasOf = (w, V) => w.rewards.map((r, t) => r + GAMMA * V[w.cells[t + 1]] - V[w.cells[t]]); // V = 0 where a walk ends
function gae(d, lam) {
  const A = new Array(d.length);
  let acc = 0;
  for (let t = d.length - 1; t >= 0; t -= 1) { acc = d[t] + GAMMA * lam * acc; A[t] = acc; }
  return A;
}

// The exact mean of the estimates for a critic V: the bias against the truth.
function bias(V, lam) {
  const K = Array.from({ length: N }, (_, s) => Array.from({ length: N }, (__, j) => (s === j ? 1 : 0)));
  const d = Array.from({ length: N }, () => [0, 0, 0, 0]);
  const dpi = new Array(N).fill(0);
  for (let s = 0; s < N; s += 1) {
    if (!LIVE[s]) continue;
    for (let a = 0; a < 4; a += 1) {
      const n = NEXT[s][a];
      d[s][a] = REW[s][a] + GAMMA * (LIVE[n] ? V[n] : 0) - V[s];
      dpi[s] += PI[s][a] * d[s][a];
      if (LIVE[n]) K[s][n] -= GAMMA * lam * PI[s][a];
    }
  }
  const U = solve(K, dpi);
  let sq = 0;
  for (let s = 0; s < N; s += 1) {
    if (!LIVE[s]) continue;
    const Ah = d[s].map((v, a) => v + GAMMA * lam * (LIVE[NEXT[s][a]] ? U[NEXT[s][a]] : 0));
    const avg = Ah.reduce((x, v, a) => x + PI[s][a] * v, 0);
    for (let b = 0; b < 4; b += 1) sq += (TRUTH.rho[s] * PI[s][b] * (Ah[b] - avg) - TRUTH.grad[s * 4 + b]) ** 2;
  }
  return Math.sqrt(sq);
}

// The 400 estimates for one critic and λ, and their spread.
export function cloud(critic, lam, deltas) {
  const est = new Float64Array(BATCHES * N * 4);
  const c = new Float64Array(N);
  for (let k = 0; k < BATCHES; k += 1) {
    const g = est.subarray(k * N * 4, (k + 1) * N * 4);
    c.fill(0);
    for (let j = 0; j < BATCH; j += 1) {
      const w = WALKS[k * BATCH + j];
      const A = gae(deltas[k * BATCH + j], lam);
      for (let t = 0; t < A.length; t += 1) {
        const x = POW[t] * A[t];
        g[w.cells[t] * 4 + w.moves[t]] += x;
        c[w.cells[t]] += x;
      }
    }
    for (let s = 0; s < N; s += 1) for (let b = 0; b < 4; b += 1) g[s * 4 + b] = (g[s * 4 + b] - c[s] * PI[s][b]) / BATCH;
  }
  const mean = new Float64Array(N * 4);
  for (let k = 0; k < BATCHES; k += 1) for (let i = 0; i < N * 4; i += 1) mean[i] += est[k * N * 4 + i];
  for (let i = 0; i < N * 4; i += 1) mean[i] /= BATCHES;
  let sq = 0;
  let uphill = 0;
  for (let k = 0; k < BATCHES; k += 1) {
    let dot = 0;
    for (let i = 0; i < N * 4; i += 1) {
      const v = est[k * N * 4 + i];
      sq += (v - mean[i]) ** 2;
      dot += v * TRUTH.grad[i];
    }
    if (dot > 0) uphill += 1;
  }
  const b = bias(CRITICS[critic], lam);
  const spread = Math.sqrt(sq / BATCHES);
  const at = (k, [s, a]) => est[k * N * 4 + s * 4 + a];
  const dots = Array.from({ length: BATCHES }, (_, k) => [at(k, XC), at(k, YC)]);
  return { dots, mean: [mean[XC[0] * 4 + XC[1]], mean[YC[0] * 4 + YC[1]]], bias: b, spread, error: Math.hypot(b, spread), uphill: uphill / BATCHES };
}
export const deltasFor = (critic) => WALKS.map((w) => deltasOf(w, CRITICS[critic]));
export const facts = { TRUTH, LEARNED, WALKS };

// ---- drawing ----
const WALKER = 'var(--color-reinforcement-ink)';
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
const minus = (s) => s.replace(/-/g, '−');
const fmt = (v, d = 2) => minus((Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d));
const lamText = (lam) => lam.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
const sup = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const ease = (u) => u * u * (3 - 2 * u);
const X0 = 14;
const Y0 = 30;
const U = 26;
const cx = (s) => X0 + (s % COLS) * U + U / 2;
const cy = (s) => Y0 + Math.floor(s / COLS) * U + U / 2;
const MID = 204; // the δ strip: zero line, half height 34, values held at ±2
const HALF = 34;
const LIM = 2;
const SX0 = 40;
const SX1 = 326;
const P0 = 44; // the cloud's plot box, values −2 … 2
const P1 = 274;
const CL = 2;
const px = (v) => P0 + ((Math.max(-CL, Math.min(CL, v)) + CL) / (2 * CL)) * (P1 - P0);
const py = (v) => P1 - ((Math.max(-CL, Math.min(CL, v)) + CL) / (2 * CL)) * (P1 - P0);
const f1 = (v) => v.toFixed(1);

function character(u) {
  // The blocky Walker, feet at (0, 0), as on the Markov Decision Processes note.
  const g = svg('g', { 'aria-hidden': 'true' });
  const block = (x, w, top, h, fill = WALKER) => g.append(svg('rect', { x: (x * u).toFixed(1), y: (-top * u).toFixed(1), width: (w * u).toFixed(1), height: (h * u).toFixed(1), style: `fill: ${fill}` }));
  block(-4.5, 9, 7, 5);
  block(-5.5, 1, 5, 2);
  block(4.5, 1, 5, 2);
  for (const leg of [-3.5, -1.5, 0.5, 2.5]) block(leg, 1, 2, 2);
  block(-2.5, 1, 6, 2, 'var(--color-ink)');
  block(1.5, 1, 6, 2, 'var(--color-ink)');
  return g;
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');

  // The walk: the board, the fading path, the TD residuals.
  const walkView = svg('svg', { viewBox: '0 0 340 290', role: 'img', 'aria-label': 'One walk of the Walker on the cliff, each step fading by its weight (γλ) to the power l, and below it the TD residual of each step with its weighted part filled.' });
  walkView.style.stroke = 'none';
  const walkTitle = svg('text', { x: 12, y: 20, class: 'live-title' });
  const field = svg('g');
  for (let s = 0; s < N; s += 1) {
    const [r, c] = [Math.floor(s / COLS), s % COLS];
    if (CLIFF.has(s)) field.append(svg('rect', { x: X0 + c * U, y: Y0 + r * U, width: U, height: U, style: 'fill: var(--color-plot-red); fill-opacity: 0.16' }));
    else if (s === GOAL) field.append(svg('rect', { x: X0 + c * U, y: Y0 + r * U, width: U, height: U, style: 'fill: var(--color-accent); fill-opacity: 0.28' }));
  }
  for (let i = 0; i <= COLS; i += 1) field.append(svg('line', { x1: X0 + i * U, y1: Y0, x2: X0 + i * U, y2: Y0 + ROWS * U, class: 'live-level' }));
  for (let j = 0; j <= ROWS; j += 1) field.append(svg('line', { x1: X0, y1: Y0 + j * U, x2: X0 + COLS * U, y2: Y0 + j * U, class: 'live-level' }));
  const hatch = svg('pattern', { id: 'lambda-cliff-hatch', patternUnits: 'userSpaceOnUse', width: 6, height: 6, patternTransform: 'rotate(45)' });
  hatch.append(svg('line', { x1: 0, y1: 0, x2: 0, y2: 6, style: 'stroke: var(--color-plot-red); stroke-width: 1.4; stroke-opacity: 0.4' }));
  const defs = svg('defs');
  defs.append(hatch);
  field.append(svg('rect', { x: X0 + U, y: Y0 + 3 * U, width: 10 * U, height: U, style: 'fill: url(#lambda-cliff-hatch)' }));
  field.append(
    svg('text', { x: X0 + 6 * U, y: Y0 + 3.5 * U + 4, 'text-anchor': 'middle', style: 'fill: var(--color-plot-red); paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round' }, 'cliff  −100'),
    svg('text', { x: X0 + 11.5 * U, y: Y0 + 3.5 * U + 4, 'text-anchor': 'middle', style: 'fill: var(--color-ink); font-weight: 600' }, 'G'),
    svg('text', { x: X0 + 3, y: Y0 + 3 * U + 11, style: 'fill: var(--color-ink); font-weight: 600; font-size: 10px' }, 'S'),
  );
  const path = svg('g');
  const walker = character(1.9);
  const strip = svg('g');
  strip.append(
    svg('text', { x: 12, y: 158, class: 'live-title', style: 'font-size: 12px' }, 'δ of each step;  filled: (γλ)ˡ δ'),
    svg('line', { x1: SX0, y1: MID, x2: SX1, y2: MID, class: 'live-axis', style: 'stroke-width: 1' }),
    svg('text', { x: SX0 - 4, y: MID - HALF + 8, 'text-anchor': 'end', style: 'font-size: 10px' }, `+${LIM}`),
    svg('text', { x: SX0 - 4, y: MID + 4, 'text-anchor': 'end', style: 'font-size: 10px' }, '0'),
    svg('text', { x: SX0 - 4, y: MID + HALF, 'text-anchor': 'end', style: 'font-size: 10px' }, `−${LIM}`),
  );
  const bars = svg('g');
  const firstMove = svg('text', { x: X0, y: MID + HALF + 22, style: 'fill: var(--color-ink)' });
  walkView.append(defs, walkTitle, field, path, walker, strip, bars, firstMove);

  // The cloud.
  const cloudView = svg('svg', { viewBox: '0 0 300 314', role: 'img', 'aria-label': 'Four hundred estimates of the policy gradient, each from ten walks: across, the push on up at S; upwards, the push on up one cell above S. A cross marks the true gradient and a ring the mean of the estimates.' });
  cloudView.style.stroke = 'none';
  const cloudTitle = svg('text', { x: 12, y: 20, class: 'live-title' }, `${BATCHES} estimates, ten walks each`);
  const frame = svg('g');
  frame.append(svg('rect', { x: P0, y: P0 - 10, width: P1 - P0, height: P1 - P0, class: 'live-level' }));
  const box = svg('g', { transform: 'translate(0 -10)' });
  box.append(
    svg('line', { x1: px(0), y1: P0, x2: px(0), y2: P1, class: 'live-level' }),
    svg('line', { x1: P0, y1: py(0), x2: P1, y2: py(0), class: 'live-level' }),
  );
  for (const t of [-2, -1, 0, 1, 2]) {
    box.append(
      svg('text', { x: px(t), y: P1 + 14, 'text-anchor': 'middle', style: 'font-size: 10px' }, minus(String(t))),
      svg('text', { x: P0 - 5, y: py(t) + 3, 'text-anchor': 'end', style: 'font-size: 10px' }, minus(String(t))),
    );
  }
  const dotLayer = svg('g');
  const dots = Array.from({ length: BATCHES }, () => {
    const d = svg('circle', { r: 1.8, style: `fill: ${WALKER}; fill-opacity: 0.35` });
    dotLayer.append(d);
    return d;
  });
  const mine = svg('circle', { r: 4, style: `fill: ${WALKER}; stroke: var(--color-figure); stroke-width: 1.2` });
  const ring = svg('circle', { r: 5.5, style: 'fill: none; stroke: var(--color-plot-blue); stroke-width: 1.8' });
  const tx = px(TRUTH.grad[XC[0] * 4 + XC[1]]);
  const ty = py(TRUTH.grad[YC[0] * 4 + YC[1]]);
  const cross = `M${f1(tx - 6)} ${f1(ty)}H${f1(tx + 6)}M${f1(tx)} ${f1(ty - 6)}V${f1(ty + 6)}`;
  box.append(dotLayer, mine, ring, svg('path', { d: cross, style: 'fill: none; stroke: var(--color-figure); stroke-width: 4' }), svg('path', { d: cross, style: 'fill: none; stroke: var(--color-ink); stroke-width: 1.8' }));
  frame.append(box);
  const axes = svg('text', { x: 159, y: 300, 'text-anchor': 'middle' }, 'across: push on ↑ at S;  up: on ↑ above S');
  cloudView.append(cloudTitle, frame, axes);
  views.append(walkView, cloudView);

  const key = html('ul', 'live-key');
  const swatch = (style, text) => { const li = html('li'); const i = html('i'); i.setAttribute('style', style); li.append(i, text); key.append(li); };
  swatch('width: 12px; height: 12px; border: none; background: linear-gradient(var(--color-ink), var(--color-ink)) center / 12px 2px no-repeat, linear-gradient(var(--color-ink), var(--color-ink)) center / 2px 12px no-repeat', 'true gradient');
  swatch('width: 10px; height: 10px; border: 1.8px solid var(--color-plot-blue); border-radius: 50%', 'mean of the 400');
  swatch(`width: 8px; height: 8px; border: none; border-radius: 50%; background: ${WALKER}`, 'this walk’s ten');

  // Controls.
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: '20', step: '1', value: String(START_LAMBDA), id: 'lambda-slider' });
  label.htmlFor = 'lambda-slider';
  controls.append(play, label, slider);
  const options = html('div', 'live-options');
  const group = html('div', 'live-choice');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Critic');
  group.append(html('span', null, 'Critic'));
  let critic = 'learned';
  const choices = [['learned', 'from ten walks'], ['exact', 'exact V']].map(([value, text]) => {
    const button = html('button', null, text);
    button.type = 'button';
    button.addEventListener('click', () => { if (critic !== value) { critic = value; deltas = deltasFor(critic); refresh(); } });
    group.append(button);
    return [value, button];
  });
  options.append(group);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueBias = stat('bias');
  const valueSpread = stat('spread');
  const valueError = stat('error');
  const valueUphill = stat('uphill');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, options, stats, say);

  let deltas = deltasFor(critic);
  const cache = new Map();
  let lam = Number(slider.value) / 20;
  let now = null;
  let index = 0; // the walk on the board
  let position = Infinity; // steps walked; Infinity shows the whole walk at rest
  let running = false;
  let last = 0;

  function refresh() {
    lam = Number(slider.value) / 20;
    const k = `${critic} ${lam}`;
    if (!cache.has(k)) cache.set(k, cloud(critic, lam, deltas));
    now = cache.get(k);
    for (const [value, button] of choices) button.setAttribute('aria-pressed', String(critic === value));
    label.textContent = `λ = ${lamText(lam)}`;
    slider.setAttribute('aria-valuetext', `lambda ${lamText(lam)}`);
    now.dots.forEach(([x, y], i) => set(dots[i], { cx: f1(px(x)), cy: f1(py(y)) }));
    set(ring, { cx: f1(px(now.mean[0])), cy: f1(py(now.mean[1])) });
    valueBias.textContent = now.bias < 5e-4 ? '0' : now.bias.toFixed(2);
    valueSpread.textContent = now.spread.toFixed(2);
    valueError.textContent = now.error.toFixed(2);
    valueUphill.textContent = `${Math.round(now.uphill * 100)}%`;
    draw();
  }

  function draw() {
    const w = WALKS[index];
    const d = deltas[index];
    const L = w.moves.length;
    const p = Math.min(position, L);
    const done = Math.floor(p + 1e-9);
    const weight = GAMMA * lam;
    walkTitle.textContent = `GAE along walk ${index + 1}, λ = ${lamText(lam)}`;
    // The path: the steps walked so far, each fading by its weight.
    path.replaceChildren();
    for (let t = 0; t < Math.min(L, done + 1); t += 1) {
      const [a, b] = [w.cells[t], w.cells[t + 1]];
      const u = t < done ? 1 : ease(Math.min(1, (p - done) / 0.7));
      if (u <= 0) continue;
      path.append(svg('line', { x1: f1(cx(a)), y1: f1(cy(a)), x2: f1(cx(a) + u * (cx(b) - cx(a))), y2: f1(cy(a) + u * (cy(b) - cy(a))), style: `stroke: ${WALKER}; stroke-width: 3.2; stroke-linecap: round; stroke-opacity: ${Math.max(0.06, weight ** t).toFixed(3)}` }));
    }
    // The Walker: at the start at rest, otherwise where the walk has got to.
    let at = [cx(START), cy(START)];
    if (position !== Infinity) {
      const from = w.cells[Math.min(done, L)];
      const to = w.cells[Math.min(done + 1, L)];
      const u = ease(Math.min(1, (p - done) / 0.7));
      at = [cx(from) + u * (cx(to) - cx(from)), cy(from) + u * (cy(to) - cy(from))];
    }
    walker.setAttribute('transform', `translate(${f1(at[0])} ${f1(at[1] + U / 2 - 3)})`);
    walker.style.display = position === Infinity ? 'none' : '';
    // The TD residuals of the steps taken, and their weighted parts.
    bars.replaceChildren();
    const bw = (SX1 - SX0) / Math.max(L, 24);
    let sum = 0;
    const shown = position === Infinity ? L : Math.min(L, done + (p > done ? 1 : 0));
    for (let l = 0; l < shown; l += 1) {
      const v = Math.max(-LIM, Math.min(LIM, d[l]));
      const h = (HALF * v) / LIM;
      const hw = h * weight ** l;
      sum += weight ** l * d[l];
      bars.append(
        svg('rect', { x: f1(SX0 + l * bw + 0.5), y: f1(Math.min(MID, MID - h)), width: f1(Math.max(0.5, bw - 1)), height: f1(Math.abs(h)), style: `fill: none; stroke: ${WALKER}; stroke-width: 0.8; stroke-opacity: 0.6` }),
        svg('rect', { x: f1(SX0 + l * bw + 0.5), y: f1(Math.min(MID, MID - hw)), width: f1(Math.max(0.5, bw - 1)), height: f1(Math.abs(hw)), style: `fill: ${WALKER}` }),
      );
    }
    const a0 = w.moves[0];
    const truth = TRUTH.A[START][a0];
    firstMove.textContent = `First move ${ARROWS[a0]}:  Â = ${fmt(sum)}${shown < L ? ' so far' : ' from this walk'},  A = ${fmt(truth)}`;
    // This walk's batch in the cloud.
    const [x, y] = now.dots[Math.floor(index / BATCH)];
    set(mine, { cx: f1(px(x)), cy: f1(py(y)) });

    let text;
    if (position === Infinity) {
      const exact = critic === 'exact';
      text = lam === 0
        ? `λ = 0: only the first step counts, Â = δ, the TD residual. ${exact ? 'With the exact V it is exactly the advantage of each move, so the cloud is unbiased and tight.' : 'The critic’s errors go straight into it: the cloud is tight but its ring sits away from the cross.'}`
        : lam === 1
          ? `λ = 1: every step counts with weight γˡ, and Â is the return minus V(s). Unbiased whatever the critic, but the whole walk’s luck comes along: the cloud is widest.`
          : `λ = ${lamText(lam)}: a δ l steps after the first move counts with weight (γλ)ˡ = ${weight.toFixed(4).replace(/0+$/, '')}ˡ, half after ${Math.max(1, Math.round(Math.log(0.5) / Math.log(weight)))} steps. ${exact ? 'With the exact V every λ is unbiased; a larger λ only adds spread.' : 'A larger λ trusts the critic less: less bias, more spread.'}`;
      text += ' Press Play to walk it.';
    } else if (p < L) {
      const l = shown - 1; // the step under way, or the last one taken
      text = l < 0
        ? `The Walker sets off from S. Each step will add its δ, weighed by (γλ)ˡ, to the estimate for its first move, ${ARROWS[a0]}.`
        : `Step ${l + 1}: δ = ${fmt(d[l])}, weighed by (γλ)${sup(l)} = ${(weight ** l).toFixed(3)}; the estimate for the first move is now ${fmt(sum)}.`;
    } else {
      text = `This walk ${CLIFF.has(w.cells[L]) ? 'fell into the cliff' : w.cells[L] === GOAL ? 'reached G' : 'was stopped'} after ${L} steps. Its estimate for the first move, ${ARROWS[a0]}, is ${fmt(sum)}; the true advantage is ${fmt(truth)}. The filled dot is the estimate from its ten walks.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position === Infinity || position >= WALKS[index].moves.length) play.textContent = position === Infinity && index === 0 ? 'Play' : 'Play again';
    else if (reduced()) play.textContent = 'Next';
    else play.textContent = position > 0 ? 'Resume' : 'Play';
  }
  function stop() {
    running = false;
    caption();
    draw();
  }
  function frameTick(t) {
    if (!running || !figure.isConnected) return;
    position = Math.min(WALKS[index].moves.length, position + Math.max(0, Math.min(50, t - last)) / STEP_MS);
    last = t;
    if (position >= WALKS[index].moves.length) return stop();
    draw();
    requestAnimationFrame(frameTick);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position === Infinity || position >= WALKS[index].moves.length) {
      if (position !== Infinity) index = (index + 1) % WALKS_SHOWN;
      position = 0;
    }
    if (reduced()) {
      position = Math.min(WALKS[index].moves.length, Math.floor(position + 1e-9) + 1);
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(frameTick);
  });
  slider.addEventListener('input', refresh);

  refresh();
  caption();
  (img.closest('p') ?? img).replaceWith(figure);
}

if (typeof document !== 'undefined') for (const img of document.querySelectorAll('img[data-live="lambda"]')) mount(img);
