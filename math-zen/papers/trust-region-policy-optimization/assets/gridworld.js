// The cliff world shared by the pictures of the TRPO page (cliff.js, run.js).
// It draws nothing: it is the computation behind them.
//
// 4 × 12 cells, the start S at the bottom left, the goal G at the bottom
// right and the cliff between them. Moves up, right, down, left; a move into a
// wall stays put. Each step costs 1, a step into the cliff costs 100 and ends
// the walk, reaching G ends it. γ = 0.95. The policy is a softmax over the four
// moves with one logit θ[s][a] per cell and move.
//
// - evaluate(): the truth, exactly, by a linear solve over the 37 cells where a
//   walk can be: V, Q, A = Q − V, the discounted visits ρ and η = V(S).
// - sample() and estimate(): the Mapmaker's map from ten seeded walks
//   (mulberry32). Monte-Carlo returns, each cell's mean return as its baseline,
//   advantages per visit weighted by γᵗ as in ρ, and the visit counts (few
//   visits = fog). For a tabular softmax the Fisher matrix is block diagonal,
//   one block (W_s/W)(diag π_s − π_s π_sᵀ) per cell, so F x = g is solved cell
//   by cell; x[s][a] is the natural-gradient direction and also the map: how
//   much better than usual each move looked.
// - careful(): TRPO. Step β x with β = √(2δ / xᵀF x), then halve β until the
//   sampled surrogate gains and the sampled mean KL is at most δ.
// - bold(): trust the map everywhere. In every cell where two or more moves
//   were tried, however few times, add 6 to the logit of the best-looking one.
// - vanilla(): a fixed step along the ordinary gradient g.
//
// The settings of the story, and why they are honest. The Walker starts with
// one habit, the long way round (logit 4 for up the left side, along the top
// and down the right side, 0 elsewhere): it reaches G in 91% of walks,
// η = −17.4. Ten walks per round, δ = 0.01, Bold's +6. Over seeds 1 to 100,
// Careful ended above its start in all 100 runs of 16 rounds and rose in every
// one of the 16 rounds in 69 (its worst single dip was 1.26). Bold's first jump
// left the Walker worse in 62 of the 100 seeds, more than 8 worse in 20 and
// more than 25 worse in 5. SEED = 92 is one of those 5: one lucky step right
// at the cell above S, seen once in ten walks, becomes Bold's new habit, and
// the next walks go along the edge, where the Walker has no habits, and fall
// (η = −57.3). Careful from the same first ten walks climbs every round to
// η = −12.45. tools/figures/trpo-gridworld.py is the same computation in
// Python, used for the plain pictures.
export const ROWS = 4;
export const COLS = 12;
export const CELLS = ROWS * COLS;
export const START = 36;
export const GOAL = 47;
export const GAMMA = 0.95;
export const HORIZON = 100; // a walk stops after this many steps (0.95¹⁰⁰ < 0.006)
export const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // up, right, down, left
export const SETTINGS = { habit: 4, walks: 10, delta: 0.01, bold: 6, backtrack: 10, seed: 92 };

const POW = [1];
for (let t = 0; t < HORIZON; t += 1) POW.push(POW[t] * GAMMA);

export const isCliff = (s) => Math.floor(s / COLS) === 3 && s % COLS >= 1 && s % COLS <= 10;
export const ends = (s) => isCliff(s) || s === GOAL;
const LIVE = Array.from({ length: CELLS }, (_, s) => s).filter((s) => !ends(s));

export function step(s, a) {
  let r = Math.floor(s / COLS) + MOVES[a][0];
  let c = (s % COLS) + MOVES[a][1];
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) [r, c] = [Math.floor(s / COLS), s % COLS];
  const next = r * COLS + c;
  return [next, isCliff(next) ? -100 : -1];
}

// The long way round: up the left side, along the top, down the right side.
export function habit(s) {
  const [r, c] = [Math.floor(s / COLS), s % COLS];
  if (c === COLS - 1) return 2;
  if (r === 0) return 1;
  if (c === 0) return 0;
  return null;
}
export const startTheta = (strength = SETTINGS.habit) => Array.from({ length: CELLS }, (_, s) => [0, 1, 2, 3].map((a) => (a === habit(s) ? strength : 0)));

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
    t = (t ^ (t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0))) >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function logSoftmax(row) {
  const m = Math.max(...row);
  const z = Math.log(Math.exp(row[0] - m) + Math.exp(row[1] - m) + Math.exp(row[2] - m) + Math.exp(row[3] - m));
  return row.map((v) => v - m - z);
}
export const policy = (theta) => theta.map((row) => logSoftmax(row).map(Math.exp));

// Gaussian elimination with partial pivoting.
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let k = 0; k < n; k += 1) {
    let p = k;
    for (let i = k + 1; i < n; i += 1) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    [M[k], M[p]] = [M[p], M[k]];
    for (let i = k + 1; i < n; i += 1) {
      const f = M[i][k] / M[k][k];
      if (f !== 0) for (let j = k; j <= n; j += 1) M[i][j] -= f * M[k][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let acc = M[i][n];
    for (let j = i + 1; j < n; j += 1) acc -= M[i][j] * x[j];
    x[i] = acc / M[i][i];
  }
  return x;
}

// The truth for a policy: V, Q, A, ρ (ρ(s) = Σ γᵗ P(s_t = s), from S) and η.
export function evaluate(pi) {
  const n = LIVE.length;
  const index = new Map(LIVE.map((s, i) => [s, i]));
  const M = LIVE.map(() => new Array(n).fill(0));
  const b = new Array(n).fill(0);
  LIVE.forEach((s, i) => {
    M[i][i] += 1;
    for (let a = 0; a < 4; a += 1) {
      const [next, r] = step(s, a);
      b[i] += pi[s][a] * r;
      if (!ends(next)) M[i][index.get(next)] -= GAMMA * pi[s][a];
    }
  });
  const v = solve(M, b);
  const e = new Array(n).fill(0);
  e[index.get(START)] = 1;
  const u = solve(M.map((_, i) => M.map((row) => row[i])), e);
  const V = new Array(CELLS).fill(0);
  const rho = new Array(CELLS).fill(0);
  LIVE.forEach((s, i) => { V[s] = v[i]; rho[s] = u[i]; });
  const Q = Array.from({ length: CELLS }, () => [0, 0, 0, 0]);
  for (const s of LIVE) for (let a = 0; a < 4; a += 1) { const [next, r] = step(s, a); Q[s][a] = r + GAMMA * V[next]; }
  const A = Q.map((row, s) => row.map((q) => q - V[s]));
  return { V, Q, A, rho, eta: V[START] };
}

// The best η there is (value iteration): the edge path, 13 steps.
export function best() {
  let V = new Array(CELLS).fill(0);
  for (let k = 0; k < 2000; k += 1) V = V.map((_, s) => (ends(s) ? 0 : Math.max(...[0, 1, 2, 3].map((a) => { const [next, r] = step(s, a); return r + GAMMA * V[next]; }))));
  return V[START];
}

// k walks from S. Each is its cells (k + 1 of them), its moves, its rewards and
// how it ended: 'goal', 'cliff' or 'tired' (the step limit).
export function sample(pi, rng, k = SETTINGS.walks) {
  const walks = [];
  for (let w = 0; w < k; w += 1) {
    let s = START;
    const cells = [s];
    const moves = [];
    const rewards = [];
    while (moves.length < HORIZON) {
      const u = rng();
      let a = 0;
      let acc = pi[s][0];
      while (a < 3 && u >= acc) { a += 1; acc += pi[s][a]; }
      const [next, r] = step(s, a);
      s = next;
      moves.push(a); rewards.push(r); cells.push(s);
      if (ends(s)) break;
    }
    walks.push({ cells, moves, rewards, end: s === GOAL ? 'goal' : isCliff(s) ? 'cliff' : 'tired' });
  }
  return walks;
}

// The Mapmaker's map from the walks (see the note at the top).
export function estimate(pi, walks) {
  let visits = [];
  for (const w of walks) {
    let G = 0;
    const back = [];
    for (let t = w.moves.length - 1; t >= 0; t -= 1) {
      G = w.rewards[t] + GAMMA * G;
      back.push([w.cells[t], w.moves[t], t, G]);
    }
    visits = visits.concat(back.reverse());
  }
  const n = new Array(CELLS).fill(0);
  const nsa = Array.from({ length: CELLS }, () => [0, 0, 0, 0]);
  const total = new Array(CELLS).fill(0);
  for (const [s, a, , G] of visits) { n[s] += 1; nsa[s][a] += 1; total[s] += G; }
  const base = total.map((v, s) => (n[s] ? v / n[s] : 0));
  visits = visits.map(([s, a, t, G]) => [s, a, POW[t], G - base[s]]);
  let W = 0;
  for (const v of visits) W += v[2];
  const Ws = new Array(CELLS).fill(0);
  const g = Array.from({ length: CELLS }, () => [0, 0, 0, 0]);
  for (const [s, a, w, adv] of visits) {
    Ws[s] += w;
    for (let b = 0; b < 4; b += 1) g[s][b] += w * ((b === a ? 1 : 0) - pi[s][b]) * adv / W;
  }
  const x = g.map((row, s) => row.map((gb, b) => (Ws[s] > 0 && pi[s][b] > 0 ? gb / ((Ws[s] / W) * pi[s][b]) : 0)));
  let xFx = 0;
  for (let s = 0; s < CELLS; s += 1) {
    let [m2, m1] = [0, 0];
    for (let b = 0; b < 4; b += 1) { m2 += pi[s][b] * x[s][b] * x[s][b]; m1 += pi[s][b] * x[s][b]; }
    xFx += (Ws[s] / W) * (m2 - m1 * m1);
  }
  return { visits, W, n, nsa, g, x, xFx };
}

// The sampled surrogate gain and the sampled mean KL of new logits.
export function check(theta, theta2, est) {
  const old = theta.map(logSoftmax);
  const neu = theta2.map(logSoftmax);
  let [gain, div] = [0, 0];
  for (const [s, a, w, adv] of est.visits) {
    gain += w * (Math.exp(neu[s][a] - old[s][a]) - 1) * adv / est.W;
    let k = 0;
    for (let b = 0; b < 4; b += 1) k += Math.exp(old[s][b]) * (old[s][b] - neu[s][b]);
    div += w * k / est.W;
  }
  return [gain, div];
}
const move = (theta, x, beta) => theta.map((row, s) => row.map((v, a) => v + beta * x[s][a]));

export function careful(theta, est, delta = SETTINGS.delta) {
  if (est.xFx <= 0) return { theta, beta: 0, kl: 0, tries: 0 };
  let beta = Math.sqrt(2 * delta / est.xFx);
  for (let tries = 0; tries < SETTINGS.backtrack; tries += 1) {
    const theta2 = move(theta, est.x, beta);
    const [gain, div] = check(theta, theta2, est);
    if (gain > 0 && div <= delta) return { theta: theta2, beta, kl: div, tries };
    beta *= 0.5;
  }
  return { theta, beta: 0, kl: 0, tries: SETTINGS.backtrack };
}

export function bold(theta, est) {
  const theta2 = theta.map((row) => row.slice());
  const changed = [];
  for (let s = 0; s < CELLS; s += 1) {
    const tried = [0, 1, 2, 3].filter((a) => est.nsa[s][a] > 0);
    if (tried.length < 2) continue;
    let pick = tried[0];
    for (const a of tried.slice(1)) if (est.x[s][a] > est.x[s][pick]) pick = a;
    theta2[s][pick] += SETTINGS.bold;
    changed.push([s, pick]);
  }
  return { theta: theta2, kl: check(theta, theta2, est)[1], changed };
}

export function vanilla(theta, est, rate) {
  const theta2 = move(theta, est.g, rate);
  return { theta: theta2, kl: check(theta, theta2, est)[1] };
}

// Rounds of walk, map, update, from the start habit. Each round keeps the
// policy that walked, its exact η, and (with keep) its walks and map.
export function run(kind, rounds, { seed = SETTINGS.seed, delta = SETTINGS.delta, rate = 30, keep = false } = {}) {
  const rng = mulberry32(seed);
  let theta = startTheta();
  const out = [];
  for (let k = 0; k <= rounds; k += 1) {
    const pi = policy(theta);
    const row = { eta: evaluate(pi).eta };
    if (keep) Object.assign(row, { pi, theta });
    if (k < rounds) {
      const walks = sample(pi, rng);
      const est = estimate(pi, walks);
      const next = kind === 'careful' ? careful(theta, est, delta) : kind === 'bold' ? bold(theta, est) : vanilla(theta, est, rate);
      theta = next.theta;
      row.kl = next.kl;
      if (keep) Object.assign(row, { walks, est, changed: next.changed ?? null });
    }
    out.push(row);
  }
  return out;
}
