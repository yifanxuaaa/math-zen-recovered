// The moving version of walker.svg.
//
// The cliff world of the TRPO page: 4 rows x 12 columns, start S bottom-left,
// goal G bottom-right, the cliff between them. Every step costs 1, stepping
// into the cliff costs 100 and ends the walk, reaching G ends it; γ = 0.95.
// The walker's habit π is a softmax with temperature T over the scores
// Q*(s, a) (the value of a move followed by the best walk); T = ∞ is the
// random walk. For each T everything is exact: V_π from the 48 equations
// (I - γ P_π) V = r_π, Q_π = r + γ V_π(next), A_π = Q_π - V_π, and the
// discounted footprints ρ_π from (I - γ P_π)ᵀ ρ = (start at S).
// The slider moves T from random to nearly greedy. Cells are shaded by V_π
// or by ρ_π; arrows show π. A click on a cell (or the arrow keys) lists its
// four moves with π, Q and A. Play sends the walker on one sampled walk
// (seeded), leaving footprints weighted by γᵗ and adding up its return; with
// reduced motion the whole walk appears at once. Without JavaScript the plain
// picture stays.
const NS = 'http://www.w3.org/2000/svg';
const ROWS = 4;
const COLS = 12;
const N = ROWS * COLS;
const GAMMA = 0.95;
const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const NAMES = ['up', 'right', 'down', 'left'];
const ARROWS = ['↑', '→', '↓', '←'];
const TEMPS = [Infinity, 30, 10, 3, 1, 0.3, 0.1];
const START_T = 4; // T = 1, as in walker.svg
const CAP = 100; // steps a shown walk may take; what follows weighs at most γ¹⁰⁰ ≈ 0.006 per step
const STEP_MS = 260;

const cell = (r, c) => r * COLS + c;
const START = cell(3, 0);
const GOAL = cell(3, 11);
const BRINK = cell(2, 5);
const CLIFF = new Set(Array.from({ length: 10 }, (_, i) => cell(3, i + 1)));
const LIVE = Array.from({ length: N }, (_, s) => !CLIFF.has(s) && s !== GOAL);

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
const qvalues = (V) => NEXT.map((row, s) => row.map((n, a) => REW[s][a] + GAMMA * (LIVE[n] ? V[n] : 0)));

// Q* by value iteration; the world is deterministic, so it settles exactly.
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

function habit(T) {
  return QSTAR.map((q) => {
    if (!Number.isFinite(T)) return [0.25, 0.25, 0.25, 0.25];
    const m = Math.max(...q);
    const e = q.map((v) => Math.exp((v - m) / T));
    const z = e.reduce((x, y) => x + y, 0);
    return e.map((v) => v / z);
  });
}

// Gaussian elimination with partial pivoting.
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

function evaluate(T) {
  const pi = habit(T);
  const K = Array.from({ length: N }, (_, s) => Array.from({ length: N }, (__, j) => (s === j ? 1 : 0)));
  const r = new Array(N).fill(0);
  const P = Array.from({ length: N }, () => new Array(N).fill(0)); // undiscounted, for the chance of falling
  const fall = new Array(N).fill(0);
  for (let s = 0; s < N; s += 1) {
    if (!LIVE[s]) continue;
    for (let a = 0; a < 4; a += 1) {
      r[s] += pi[s][a] * REW[s][a];
      const n = NEXT[s][a];
      if (LIVE[n]) { K[s][n] -= GAMMA * pi[s][a]; P[s][n] += pi[s][a]; } else if (CLIFF.has(n)) fall[s] += pi[s][a];
    }
  }
  const V = solve(K, r);
  const Q = qvalues(V);
  const A = Q.map((q, s) => q.map((v) => v - V[s]));
  const mu = new Array(N).fill(0);
  mu[START] = 1;
  const rho = solve(K[0].map((_, i) => K.map((row) => row[i])), mu).map((x, s) => (LIVE[s] ? x : 0));
  const I = P.map((row, s) => row.map((v, j) => (s === j ? 1 : 0) - v));
  const pFall = solve(I, fall)[START];
  return { T, pi, V, Q, A, rho, eta: V[START], total: rho.reduce((x, y) => x + y, 0), pFall };
}

// A small seeded generator, so each Play is a new walk but the same sequence of walks.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function sampleWalk(run, seed) {
  const rand = mulberry32(seed);
  const cells = [START];
  const rewards = [];
  let s = START;
  while (rewards.length < CAP && LIVE[s]) {
    const u = rand();
    let a = 0;
    let acc = run.pi[s][0];
    while (a < 3 && u >= acc) { a += 1; acc += run.pi[s][a]; }
    rewards.push(REW[s][a]);
    s = NEXT[s][a];
    cells.push(s);
  }
  return { cells, rewards, end: CLIFF.has(s) ? 'cliff' : s === GOAL ? 'goal' : 'cap' };
}

// Drawing: the frame of walker.svg.
const X0 = 14;
const Y0 = 34;
const U = 26;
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
const fmt = (v, d = 2) => minus(v.toFixed(d));
const signed = (v, d = 2) => (v > 0.0049 ? '+' : '') + fmt(v, d);
const cx = (c) => X0 + c * U + U / 2;
const cy = (r) => Y0 + r * U + U / 2;
const vshade = (v) => 0.06 + 0.6 * (1 - Math.log(1 + Math.abs(v)) / Math.log(101));
const rshade = (p) => (p > 0 ? (0.75 * Math.log(1 + 3 * p)) / Math.log(16) : 0);
const tname = (T) => (Number.isFinite(T) ? `T = ${T}` : 'random');
const where = (s) => (s === BRINK ? 'the brink cell b' : s === START ? 'the start S' : `row ${Math.floor(s / COLS) + 1}, column ${(s % COLS) + 1}`);
const ease = (u) => u * u * (3 - 2 * u);
const sup = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

function character(u) {
  // The blocky walker, feet at (0, 0): the GAN page's character without a tool.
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
  const runs = new Map();
  const runFor = (T) => { if (!runs.has(T)) runs.set(T, evaluate(T)); return runs.get(T); };

  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 176', role: 'img', tabindex: '0', 'aria-label': 'The cliff world. Each cell is shaded by its value or by the walker’s discounted footprints, and short arrows show the walker’s habit. Click a cell, or use the arrow keys, to see its four moves.' });
  view.style.stroke = 'none'; // only the lines that ask for a stroke get one
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  const shades = [];
  const arrows = [];
  const marks = [];
  const prints = [];
  const field = svg('g');
  for (let s = 0; s < N; s += 1) {
    const [r, c] = [Math.floor(s / COLS), s % COLS];
    const rect = svg('rect', { x: X0 + c * U, y: Y0 + r * U, width: U, height: U });
    if (CLIFF.has(s)) rect.setAttribute('style', 'fill: var(--color-plot-red); fill-opacity: 0.16');
    else if (s === GOAL) rect.setAttribute('style', 'fill: var(--color-accent); fill-opacity: 0.28');
    shades.push(rect);
    field.append(rect);
  }
  const lines = svg('g');
  for (let i = 0; i <= COLS; i += 1) lines.append(svg('line', { x1: X0 + i * U, y1: Y0, x2: X0 + i * U, y2: Y0 + ROWS * U, class: 'live-level' }));
  for (let j = 0; j <= ROWS; j += 1) lines.append(svg('line', { x1: X0, y1: Y0 + j * U, x2: X0 + COLS * U, y2: Y0 + j * U, class: 'live-level' }));
  // Hatch the cliff, so that it reads apart from footprints shaded in the Walker's colour.
  const hatch = svg('pattern', { id: 'walker-cliff-hatch', patternUnits: 'userSpaceOnUse', width: 6, height: 6, patternTransform: 'rotate(45)' });
  hatch.append(svg('line', { x1: 0, y1: 0, x2: 0, y2: 6, style: 'stroke: var(--color-plot-red); stroke-width: 1.4; stroke-opacity: 0.4' }));
  lines.append(svg('rect', { x: X0 + U, y: Y0 + 3 * U, width: 10 * U, height: U, style: 'fill: url(#walker-cliff-hatch)' }));
  const printLayer = svg('g');
  const arrowLayer = svg('g');
  for (let s = 0; s < N; s += 1) {
    const [r, c] = [Math.floor(s / COLS), s % COLS];
    if (!LIVE[s]) { prints.push(null); arrows.push(null); marks.push(null); continue; }
    const print = svg('circle', { cx: cx(c), cy: cy(r), r: 8, style: `fill: ${WALKER}`, 'fill-opacity': 0 });
    prints.push(print);
    printLayer.append(print);
    const g = svg('g');
    const dot = svg('circle', { cx: cx(c), cy: cy(r), r: 1.7, style: `fill: ${WALKER}` });
    const four = MOVES.map(() => svg('line', { x1: cx(c), y1: cy(r), style: `stroke: ${WALKER}`, 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    g.append(dot, ...four);
    arrows.push(four);
    marks.push(g);
    arrowLayer.append(g);
  }
  const words = svg('g');
  words.append(
    svg('text', { x: (cx(1) + cx(10)) / 2, y: cy(3) + 4, 'text-anchor': 'middle', style: 'fill: var(--color-plot-red); paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round' }, 'cliff  −100'),
    svg('text', { x: cx(11), y: cy(3) + 4, 'text-anchor': 'middle', style: 'fill: var(--color-ink); font-weight: 600' }, 'G'),
  );
  const brinkName = svg('text', { x: cx(5), y: Y0 + 2 * U - 4, 'text-anchor': 'middle', style: 'fill: var(--color-ink); font-weight: 600; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px' }, 'b');
  const chosen = svg('rect', { width: U - 2, height: U - 2, style: 'fill: none; stroke: var(--color-ink); stroke-width: 2' });
  const walker = character(1.9);
  const legend = svg('g');
  const legendName = svg('text', { x: X0, y: 163 });
  const swatches = [0, 1, 2, 3, 4].map((i) => {
    const box = svg('rect', { x: X0 + 96 + 48 * i, y: 152, width: 14, height: 14, class: 'live-level' });
    const label = svg('text', { x: X0 + 114 + 48 * i, y: 163 });
    legend.append(box, label);
    return [box, label];
  });
  legend.append(legendName);
  const defs = svg('defs');
  const tip = svg('marker', { id: 'walker-tip', viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 2.6, markerHeight: 2.6, orient: 'auto' });
  tip.append(svg('path', { d: 'M1 1L7 5L1 9', style: `fill: none; stroke: ${WALKER}; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round` }));
  defs.append(tip, hatch);
  view.append(defs, title, field, lines, printLayer, arrowLayer, words, brinkName, chosen, walker, legend);

  // Controls: Play, the temperature, and what the shades show.
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(TEMPS.length - 1), step: '1', value: String(START_T), id: 'walker-temperature' });
  label.htmlFor = 'walker-temperature';
  controls.append(play, label, slider);

  let shown = 'V';
  const options = html('div', 'live-options');
  const group = html('div', 'live-choice');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'What the shades show');
  group.append(html('span', null, 'Shade by'));
  const choices = [['V', 'value V'], ['rho', 'footprints ρ']].map(([value, text]) => {
    const button = html('button', null, text);
    button.type = 'button';
    button.addEventListener('click', () => { shown = value; paint(); });
    group.append(button);
    return [value, button];
  });
  options.append(group);

  // The four moves of the chosen cell.
  const head = html('p', 'live-say');
  head.style.minHeight = '0';
  const table = html('table');
  const thead = html('thead');
  const hrow = html('tr');
  for (const t of ['move', 'π', 'Q', 'A']) hrow.append(html('th', null, t));
  thead.append(hrow);
  const tbody = html('tbody');
  const cells = NAMES.map((name, a) => {
    const row = html('tr');
    const tds = [html('td', null, `${ARROWS[a]} ${name}`), html('td'), html('td'), html('td')];
    tds[0].style.whiteSpace = 'nowrap';
    row.append(...tds);
    tbody.append(row);
    return tds;
  });
  table.append(thead, tbody);
  table.style.fontSize = 'var(--text-sm)';

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueEta = stat('η = V(S)');
  const valueTotal = stat('Σ ρ, discounted steps');
  const valueG = stat('this walk’s return');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, options, stats, head, table, say);

  let run = runFor(TEMPS[START_T]);
  let picked = BRINK;
  let walk = null;
  let position = 0;
  let plays = 0;
  let running = false;
  let last = 0;

  function paint() {
    for (const [value, button] of choices) button.setAttribute('aria-pressed', String(shown === value));
    title.textContent = shown === 'V' ? `Values under the habit π, ${tname(run.T)}` : `Footprints ρ, ${tname(run.T)}`;
    for (let s = 0; s < N; s += 1) {
      if (!LIVE[s]) continue;
      const o = shown === 'V' ? vshade(run.V[s]) : rshade(run.rho[s]);
      shades[s].setAttribute('style', `fill: ${shown === 'V' ? 'var(--color-accent)' : WALKER}; fill-opacity: ${o.toFixed(3)}`);
      const [r, c] = [Math.floor(s / COLS), s % COLS];
      arrows[s].forEach((line, a) => {
        const L = 11 * run.pi[s][a];
        set(line, { x2: (cx(c) + MOVES[a][1] * L).toFixed(1), y2: (cy(r) + MOVES[a][0] * L).toFixed(1) });
        line.style.display = L < 0.4 ? 'none' : '';
        if (L >= 4) line.setAttribute('marker-end', 'url(#walker-tip)');
        else line.removeAttribute('marker-end');
      });
    }
    const values = shown === 'V' ? [-80, -20, -10, -5, -2] : [0.05, 0.2, 0.5, 1, 2];
    legendName.textContent = shown === 'V' ? 'value V(s)' : 'footprints ρ(s)';
    swatches.forEach(([box, text], i) => {
      const o = shown === 'V' ? vshade(values[i]) : rshade(values[i]);
      box.setAttribute('style', `fill: ${shown === 'V' ? 'var(--color-accent)' : WALKER}; fill-opacity: ${o.toFixed(3)}`);
      text.textContent = minus(String(values[i]));
    });
    valueEta.textContent = fmt(run.eta);
    valueTotal.textContent = fmt(run.total);
    slider.setAttribute('aria-valuetext', Number.isFinite(run.T) ? `temperature ${run.T}` : 'random walk');
    label.textContent = tname(run.T);
    pick(picked);
    draw();
  }

  function pick(s) {
    picked = s;
    const [r, c] = [Math.floor(s / COLS), s % COLS];
    set(chosen, { x: X0 + c * U + 1, y: Y0 + r * U + 1 });
    head.textContent = `${where(s)[0].toUpperCase()}${where(s).slice(1)}: V = ${fmt(run.V[s])}, footprints ρ = ${fmt(run.rho[s])}`;
    cells.forEach((tds, a) => {
      const p = run.pi[s][a];
      tds[1].textContent = p < 0.005 ? (p === 0 ? '0' : '≈ 0') : p.toFixed(2);
      tds[2].textContent = fmt(run.Q[s][a]);
      tds[3].textContent = signed(run.A[s][a]);
      tds[3].style.color = run.A[s][a] > 0.0049 ? 'var(--color-accent)' : '';
    });
  }

  function draw() {
    // The walk so far: footprints weighted by γᵗ, and the walker between cells.
    const steps = walk ? walk.rewards.length : 0;
    const t = walk ? Math.min(steps, position) : 0;
    const done = Math.floor(t + 1e-9);
    const weight = new Array(N).fill(0);
    let G = 0;
    if (walk) {
      for (let k = 0; k <= Math.min(done, steps); k += 1) {
        const s = walk.cells[k];
        if (LIVE[s]) weight[s] += GAMMA ** k;
      }
      for (let k = 0; k < Math.min(steps, done + 1); k += 1) G += GAMMA ** k * walk.rewards[k]; // the step under way counts at once
    }
    prints.forEach((node, s) => node?.setAttribute('fill-opacity', (0.75 * (1 - Math.exp(-weight[s]))).toFixed(3)));
    let at = [cx(0), cy(3)];
    if (walk) {
      const from = walk.cells[Math.min(done, steps)];
      const to = walk.cells[Math.min(done + 1, steps)];
      const u = ease(Math.min(1, (t - done) / 0.7));
      const [fr, fc] = [Math.floor(from / COLS), from % COLS];
      const [tr, tc] = [Math.floor(to / COLS), to % COLS];
      at = [cx(fc) + u * (cx(tc) - cx(fc)), cy(fr) + u * (cy(tr) - cy(fr))];
    }
    walker.setAttribute('transform', `translate(${at[0].toFixed(1)} ${(at[1] + U / 2 - 3).toFixed(1)})`);
    const here = walk ? walk.cells[Math.min(done, steps)] : START;
    marks.forEach((g, s) => { if (g) g.style.display = s === here ? 'none' : ''; });
    valueG.textContent = walk ? fmt(G) : '–';

    let text;
    if (!walk) {
      const fall = run.pFall >= 0.0005 ? `falls into the cliff with probability ${run.pFall.toFixed(3)}` : 'practically never steps into the cliff';
      const intro = !Number.isFinite(run.T)
        ? `The random walk ${fall}: it dies young, and the falls cost most of η.`
        : run.T >= 3
          ? `With ${tname(run.T)} the walker ${fall}, but it wanders: its discounted steps add up to almost 1/(1 − γ) = 20.`
          : run.T >= 1
            ? `With ${tname(run.T)} the walker ${fall} and drifts along the edge towards G.`
            : `With ${tname(run.T)} the walker almost always takes the shortest safe route, along the edge: η is close to the best, −9.73.`;
      text = `${intro} Click a cell for its moves; press Play to send the walker.`;
    } else if (t < steps) {
      const k = Math.min(done, steps - 1);
      const g = (GAMMA ** k) * walk.rewards[k];
      text = `Step ${k + 1}: reward ${minus(String(walk.rewards[k]))}, weighed by γ${sup(k)} = ${(GAMMA ** k).toFixed(2)}, adds ${fmt(g)}. The return comes to ${fmt(G)}.`;
    } else {
      const end = walk.end === 'goal' ? `reached G after ${steps} steps` : walk.end === 'cliff' ? `fell into the cliff at step ${steps}` : `was stopped after ${CAP} steps (the rest weighs less than γ${sup(CAP)} ≈ 0.006 a step)`;
      text = `This walk ${end}: its return is G = ${fmt(G)}. η = ${fmt(run.eta)} is the average return over all walks. The footprints, each weighed by γᵗ, average out to ρ.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (walk && position >= walk.rewards.length) play.textContent = 'Play again';
    else play.textContent = walk && position > 0 ? 'Resume' : 'Play';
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
    position = Math.min(walk.rewards.length, position + dt / STEP_MS);
    if (position >= walk.rewards.length) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (!walk || position >= walk.rewards.length) {
      plays += 1;
      walk = sampleWalk(run, plays);
      position = 0;
    }
    if (reduced()) {
      position = walk.rewards.length;
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    run = runFor(TEMPS[Number(slider.value)]);
    walk = null;
    position = 0;
    running = false;
    caption();
    paint();
  });

  // A click picks a cell; the arrow keys move the pick.
  view.addEventListener('click', (event) => {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
    const c = Math.floor((p.x - X0) / U);
    const r = Math.floor((p.y - Y0) / U);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS || !LIVE[cell(r, c)]) return;
    pick(cell(r, c));
  });
  view.addEventListener('keydown', (event) => {
    const k = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[event.key];
    if (k == null) return;
    event.preventDefault();
    const n = NEXT[picked][k];
    if (LIVE[n]) pick(n);
  });

  paint();
  caption();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="walker"]')) mount(img);
