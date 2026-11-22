// The moving version of hamiltonian-gadget.svg: Lemma 1's directed graph D_φ,
// built piece by piece, and the cycle an assignment traces through it.
//
// φ = (x₁ ∨ ¬x₂ ∨ x₃) ∧ (¬x₁ ∨ x₂ ∨ ¬x₃), the chapter's example: n = 3
// variables, m = 2 clauses. D_φ has hubs a₁, a₂, a₃, a row of 3m + 1 = 7
// vertices w_{i,0}, …, w_{i,6} per variable with an arc each way between
// neighbours, and clause vertices c₁, c₂; clause C_j owns the pair
// p_{i,j} = w_{i,3j−2}, q_{i,j} = w_{i,3j−1} of every row, and a literal x_i of
// C_j adds p_{i,j} → c_j → q_{i,j}, a literal ¬x_i adds q_{i,j} → c_j → p_{i,j}.
//
// Build adds the hubs, the rows and the clause vertices, counting vertices and
// arcs against |V| = n(3m + 2) + m = 26 and |A| ≤ 4n + 6mn + 6m = 60.
// Cycle takes the assignment chosen with the toggles, passes row i left to
// right when x_i = 1 and right to left when x_i = 0, and gives each clause one
// detour, from its last true literal (as the static picture does for 110).
// An assignment that leaves a clause false (010 or 101) closes the cycle with
// that clause vertex never reached. Every count is read from the graph the
// script built and the arcs the cycle used. Without JavaScript the plain
// picture stays.
import { liveAlgo, html, svg, math, svgMath, sub, toggles } from '../../../assets/algo-kit.js';

const CLAUSES = [[1, -2, 3], [-1, 2, -3]];
const N = 3;
const M = CLAUSES.length;
const K = 3 * M; // the last index of a row
const START = [1, 1, 0]; // the assignment of the chapter's picture
const V_FORMULA = N * (3 * M + 2) + M; // 26
const A_FORMULA = 4 * N + 6 * M * N + 6 * M; // 60
const ARCS_TEX = '4n + 6mn + 6m';

const lit = (l) => `${l < 0 ? '¬' : ''}x_${Math.abs(l)}`;
const isTrue = (l, a) => (a[Math.abs(l) - 1] === 1) === (l > 0);
const bitsText = (a) => a.join('');
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

// Vertex names: a1, w1,4, c2. The hub after row n is a1 again.
const hub = (i) => `a${((i - 1) % N) + 1}`;
const w = (i, k) => `w${i},${k}`;
const p = (i, j) => w(i, 3 * j - 2);
const q = (i, j) => w(i, 3 * j - 1);
const c = (j) => `c${j}`;
const key = (u, v) => `${u}>${v}`;
// A vertex as the chapter writes it: the pair vertices as p and q.
function tex(v) {
  if (v[0] !== 'w') return `${v[0]}_${v.slice(1)}`;
  const [i, k] = v.slice(1).split(',').map(Number);
  if (k % 3 === 1) return `p_{${i},${(k + 2) / 3}}`;
  if (k % 3 === 2) return `q_{${i},${(k + 1) / 3}}`;
  return `w_{${i},${k}}`;
}

// D_φ as data, in the order Build adds it: one stage for the hubs, one per row,
// and per clause one for its vertex and one per literal.
function construct() {
  const arcs = new Map(); // key -> { u, v, kind, row }
  const stages = [];
  const add = (u, v, kind, row) => {
    const k = key(u, v);
    if (!arcs.has(k)) arcs.set(k, { u, v, kind, row, key: k });
    return k;
  };
  stages.push({ kind: 'hubs', vertices: Array.from({ length: N }, (_, i) => hub(i + 1)), arcs: [] });
  for (let i = 1; i <= N; i += 1) {
    const vertices = Array.from({ length: K + 1 }, (_, k) => w(i, k));
    const added = [];
    for (let k = 0; k < K; k += 1) added.push(add(w(i, k), w(i, k + 1), 'row', i), add(w(i, k + 1), w(i, k), 'row', i));
    added.push(add(hub(i), w(i, 0), 'hub', i), add(hub(i), w(i, K), 'hub', i), add(w(i, 0), hub(i + 1), 'hub', i), add(w(i, K), hub(i + 1), 'hub', i));
    stages.push({ kind: 'row', i, vertices, arcs: added });
  }
  CLAUSES.forEach((clause, index) => {
    const j = index + 1;
    stages.push({ kind: 'clause', j, vertices: [c(j)], arcs: [] });
    for (const l of clause) {
      const i = Math.abs(l);
      const [into, out] = l > 0 ? [p(i, j), q(i, j)] : [q(i, j), p(i, j)];
      stages.push({ kind: 'literal', j, l, vertices: [], arcs: [add(into, c(j), 'clause', i), add(c(j), out, 'clause', i)] });
    }
  });
  return { arcs, stages };
}
const GRAPH = construct();

// The cycle of an assignment, as the segments Cycle steps through: into a row,
// across each pair (with its detour, if it has one) to the next separator, and
// out to the next hub. Each clause with a true literal takes its detour from
// the last one, the row passed latest.
function plan(a) {
  const detour = new Map(); // clause j -> the row of its detour
  CLAUSES.forEach((clause, index) => {
    const rows = clause.filter((l) => isTrue(l, a)).map(Math.abs);
    if (rows.length) detour.set(index + 1, Math.max(...rows));
  });
  const segments = [];
  for (let i = 1; i <= N; i += 1) {
    const right = a[i - 1] === 1;
    const [start, end] = right ? [0, K] : [K, 0];
    segments.push({ kind: 'enter', i, right, verts: i === 1 ? [hub(1), w(i, start)] : [w(i, start)] });
    for (let t = 1; t <= M; t += 1) {
      const j = right ? t : M + 1 - t;
      const [first, second] = right ? [p(i, j), q(i, j)] : [q(i, j), p(i, j)];
      const sep = right ? w(i, 3 * j) : w(i, 3 * j - 3);
      const l = CLAUSES[j - 1].find((x) => Math.abs(x) === i);
      const takes = detour.get(j) === i;
      segments.push({ kind: 'pair', i, j, l, right, first, second, sep, takes, verts: takes ? [first, c(j), second, sep] : [first, second, sep] });
    }
    segments.push({ kind: 'leave', i, from: w(i, end), verts: i < N ? [hub(i + 1)] : [], close: i === N });
  }
  return { detour, segments };
}

// --------------------------------------------------------------- the graph
const X = (k) => 106 + 34 * k;
const Y = (i) => 66 + 86 * (i - 1);
const HUBX = X(K / 2);
const AGAIN = [HUBX, Y(N) + 48]; // a₁ drawn a second time, under the last row
const CLAUSE_AT = { 1: [26, Y(2)], 2: [X(K) + 80, Y(2)] };
const R = { w: 5, sep: 3.5, a: 7, c: 11 };

function at(v) {
  if (v[0] === 'a') { const i = Number(v.slice(1)); return [HUBX, Y(i) - 38]; }
  if (v[0] === 'c') return CLAUSE_AT[v.slice(1)];
  const [i, k] = v.slice(1).split(',').map(Number);
  return [X(k), Y(i)];
}
const radius = (v) => (v[0] === 'a' ? R.a : v[0] === 'c' ? R.c : Number(v.split(',')[1]) % 3 === 0 ? R.sep : R.w);
const cut = (a, b, ra, rb) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const L = Math.hypot(dx, dy);
  return [[a[0] + (dx * ra) / L, a[1] + (dy * ra) / L], [b[0] - (dx * rb) / L, b[1] - (dy * rb) / L]];
};
const f1 = (x) => x.toFixed(1);

function graphView() {
  const id = Math.random().toString(36).slice(2, 8);
  const view = svg('svg', { viewBox: '0 0 412 318', role: 'img', 'aria-label': 'The directed graph D_φ: hubs a₁, a₂, a₃ down the middle, a row of seven vertices for each variable, clause vertex c₁ on the left and c₂ on the right. The arcs of the cycle turn green.' });
  const defs = svg('defs');
  const MARKS = { m: 'var(--color-muted)', g: 'var(--color-plot-goal)', r: 'var(--color-plot-rule)', i: 'var(--color-ink)' };
  for (const [name, colour] of Object.entries(MARKS)) {
    const m = svg('marker', { id: `hg-${name}-${id}`, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 7, markerHeight: 7, markerUnits: 'userSpaceOnUse', orient: 'auto' });
    m.append(svg('path', { d: 'M1.5 1L8.5 5L1.5 9', style: `fill: none; stroke: ${colour}; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round` }));
    defs.append(m);
  }
  const edges = svg('g');
  const nodes = svg('g');
  const labels = svg('g');
  view.append(defs, edges, nodes, labels);

  // Row neighbours: one plain line for the two arcs, as in the static picture;
  // an arc the cycle uses is drawn over it as a green arrow.
  const lines = new Map();
  for (let i = 1; i <= N; i += 1) {
    for (let k = 0; k < K; k += 1) {
      const [s, e] = cut(at(w(i, k)), at(w(i, k + 1)), radius(w(i, k)), radius(w(i, k + 1)));
      lines.set(`${i},${k}`, edges.appendChild(svg('line', { x1: f1(s[0]), y1: f1(s[1]), x2: f1(e[0]), y2: f1(e[1]), class: 'algo-edge' })));
    }
  }
  const paths = new Map();
  for (const arc of GRAPH.arcs.values()) {
    const a = at(arc.u);
    const b = arc.v === 'a1' && arc.kind === 'hub' && arc.row === N ? AGAIN : at(arc.v);
    const [ra, rb] = [radius(arc.u), radius(arc.v) + 1];
    let d;
    if (arc.kind === 'clause') {
      // a curve that leaves the row on the side of the clause vertex
      const pairV = arc.u[0] === 'c' ? arc.v : arc.u;
      const [px, py] = at(pairV);
      const [cx, cy] = at(arc.u[0] === 'c' ? arc.u : arc.v);
      const level = cy === py;
      const side = cy < py ? -1 : 1;
      const ctrl = [px + (cx < px ? -1 : 1) * (level ? 40 : 26), py + side * (level ? 32 : 38)];
      const [s] = cut(a, ctrl, ra, 0);
      const [, e] = cut(ctrl, b, 0, rb);
      d = `M${f1(s[0])} ${f1(s[1])}Q${f1(ctrl[0])} ${f1(ctrl[1])} ${f1(e[0])} ${f1(e[1])}`;
    } else {
      const [s, e] = cut(a, b, ra, rb);
      d = `M${f1(s[0])} ${f1(s[1])}L${f1(e[0])} ${f1(e[1])}`;
    }
    paths.set(arc.key, edges.appendChild(svg('path', { d, class: 'algo-edge' })));
  }

  const circles = new Map(); // drawn vertex ('a1*' is a₁ again) -> circle
  const dot = (name, [x, y], r) => circles.set(name, nodes.appendChild(svg('circle', { cx: x, cy: y, r, class: 'algo-box' })));
  for (let i = 1; i <= N; i += 1) {
    dot(hub(i), at(hub(i)), R.a);
    for (let k = 0; k <= K; k += 1) dot(w(i, k), at(w(i, k)), radius(w(i, k)));
  }
  dot('a1*', AGAIN, R.a);
  for (let j = 1; j <= M; j += 1) dot(c(j), at(c(j)), R.c);

  const named = new Map(); // drawn vertex -> its label
  for (let i = 1; i <= N; i += 1) {
    const [x, y] = at(hub(i));
    named.set(hub(i), labels.appendChild(svgMath(`a_${i}`, { x, y: y - 12, 'text-anchor': 'middle', class: 'algo-text' })));
  }
  named.set('a1*', labels.appendChild(svgMath('a_1\\text{ again}', { x: AGAIN[0], y: AGAIN[1] + 23, 'text-anchor': 'middle', class: 'algo-text' })));
  for (let j = 1; j <= M; j += 1) {
    const [x, y] = at(c(j));
    const t = svgMath(`c_${j}`, { x, y: y + 4.5, 'text-anchor': 'middle', class: 'algo-text' });
    t.style.fontSize = '13px';
    named.set(c(j), labels.appendChild(t));
  }
  const rowLabels = Array.from({ length: N }, () => labels.appendChild(svg('g')));
  function rowLabel(i, text, cls) {
    const t = svgMath(text, { x: X(0) - 10, y: Y(i) + 5, 'text-anchor': 'end', class: cls });
    rowLabels[i - 1].replaceChildren(t);
  }

  // Paint the whole picture from a state:
  //   built  drawn vertices and arc keys that exist so far (null: all of D_φ)
  //   on     drawn vertices and arc keys on the cycle so far
  //   now    those just added or reached
  //   bad    clause vertices no row can reach
  //   a      the assignment, for the row labels (null: no values)
  function draw({ built = null, on = new Set(), now = new Set(), bad = new Set(), a = null }) {
    const has = (x) => built === null || built.has(x);
    for (const [name, circle] of circles) {
      const cls = ['algo-box'];
      if (on.has(name)) cls.push('algo-yes');
      if (bad.has(name)) cls.push('algo-no');
      if (now.has(name)) cls.push('algo-now');
      circle.setAttribute('class', cls.join(' '));
      circle.setAttribute('visibility', has(name) ? 'visible' : 'hidden');
      named.get(name)?.setAttribute('visibility', has(name) ? 'visible' : 'hidden');
    }
    for (const [k, line] of lines) {
      const [i, x] = k.split(',').map(Number);
      const pair = [key(w(i, x), w(i, x + 1)), key(w(i, x + 1), w(i, x))];
      line.setAttribute('visibility', has(pair[0]) && !pair.some((y) => on.has(y)) ? 'visible' : 'hidden');
      line.setAttribute('class', pair.some((y) => now.has(y)) ? 'algo-edge algo-now' : 'algo-edge');
    }
    for (const [k, path] of paths) {
      const arc = GRAPH.arcs.get(k);
      const row = arc.kind === 'row';
      const shown = has(k) && (!row || on.has(k));
      path.setAttribute('visibility', shown ? 'visible' : 'hidden');
      const cls = ['algo-edge'];
      let mark = 'm';
      if (on.has(k)) { cls.push('algo-yes'); mark = 'g'; }
      else if (arc.kind === 'clause' && bad.has(arc.u[0] === 'c' ? arc.u : arc.v)) { cls.push('algo-no'); mark = 'r'; }
      else if (now.has(k)) { cls.push('algo-now'); mark = 'i'; }
      path.setAttribute('class', cls.join(' '));
      path.setAttribute('marker-end', `url(#hg-${mark}-${id})`);
      if (arc.kind === 'clause' && !on.has(k)) path.setAttribute('stroke-dasharray', '4 3');
      else path.removeAttribute('stroke-dasharray');
    }
    for (let i = 1; i <= N; i += 1) {
      const shown = has(w(i, 0));
      rowLabels[i - 1].setAttribute('visibility', shown ? 'visible' : 'hidden');
      if (a) rowLabel(i, `x_${i} = ${a[i - 1]}`, 'algo-text');
      else rowLabel(i, `x_${i}`, 'algo-text');
    }
  }
  return { view, draw };
}

// ------------------------------------------------- φ under the assignment
// Text with formulas between dollar signs, as one SVG <text>.
function svgRich(text, attrs) {
  const node = svg('text', attrs);
  String(text).split('$').forEach((piece, n) => {
    if (!piece) return;
    if (n % 2 === 0) { node.append(piece); return; }
    const span = svg('tspan', { class: 'algo-math' });
    span.append(...svgMath(piece).childNodes);
    node.append(span);
  });
  return node;
}

function clauseView() {
  const view = svg('svg', { viewBox: '0 0 340 248', role: 'img', 'aria-label': 'The three variables with their values and row directions, and the two clauses, each with the clause vertex it owns and whether the cycle has visited it.' });
  const title = view.appendChild(svg('text', { x: 12, y: 18, class: 'algo-title' }));
  const vars = Array.from({ length: N }, (_, k) => {
    const x = 12 + k * 108;
    const box = view.appendChild(svg('rect', { x, y: 30, width: 100, height: 46, rx: 6, class: 'algo-box' }));
    const top = view.appendChild(svg('g'));
    const dir = view.appendChild(svg('text', { x: x + 50, y: 68, 'text-anchor': 'middle', 'font-size': 11 }));
    return { x, box, top, dir };
  });
  const rows = CLAUSES.map((clause, index) => {
    const y = 88 + index * 70;
    const box = view.appendChild(svg('rect', { x: 10, y, width: 320, height: 62, rx: 6, class: 'algo-box' }));
    view.append(svgMath(`C_${index + 1}`, { x: 22, y: y + 23, class: 'algo-text' }));
    const literals = clause.map((l, n) => {
      if (n) view.append(svgMath('∨', { x: 104 + (n - 1) * 64, y: y + 23, 'text-anchor': 'middle', class: 'algo-faint' }));
      return view.appendChild(svgMath(lit(l), { x: 72 + n * 64, y: y + 23, 'text-anchor': 'middle' }));
    });
    const verdict = view.appendChild(svg('text', { x: 318, y: y + 23, 'text-anchor': 'end' }));
    const status = view.appendChild(svg('g'));
    return { y, box, literals, verdict, status };
  });
  const foot = view.appendChild(svg('g'));
  const tone = (node, cls) => {
    node.classList.remove('algo-yes', 'algo-no', 'algo-faint', 'algo-text');
    if (cls) node.classList.add(cls);
  };
  const say = (group, text, attrs) => group.replaceChildren(svgRich(text, attrs));

  // build: { a, added: Set of literals 'j:l' with arcs, now: that set's newest }
  function drawBuild(a, added, now) {
    title.replaceChildren('Building D', svg('tspan', { 'baseline-shift': '-0.3em', 'font-size': '72%' }, 'φ'), ` for n = ${N}, m = ${M}`);
    vars.forEach(({ x, box, top, dir }, k) => {
      box.setAttribute('class', 'algo-box');
      top.replaceChildren(svgMath(`x_${k + 1}`, { x: x + 50, y: 51, 'text-anchor': 'middle', class: 'algo-text' }));
      dir.textContent = `row ${k + 1}`;
      tone(dir, 'algo-faint');
    });
    rows.forEach((row, index) => {
      const j = index + 1;
      row.box.setAttribute('class', 'algo-box');
      row.verdict.textContent = '';
      const done = [];
      CLAUSES[index].forEach((l, n) => {
        const k = `${j}:${l}`;
        tone(row.literals[n], added.has(k) ? 'algo-text' : 'algo-faint');
        row.literals[n].setAttribute('font-weight', now === k ? '700' : '400');
        if (added.has(k)) done.push(l);
      });
      const text = !added.has(`c${j}`)
        ? `$c_${j}$ not built yet`
        : done.length === 0
          ? `$c_${j}$ built; its arcs go to pair ${j} of each row`
          : `$c_${j}$: arcs for ${list(done.map((l) => `$${lit(l)}$`))}${done.length === 3 ? `, ${2 * done.length} in all` : ''}`;
      say(row.status, text, { x: 22, y: row.y + 48, 'font-size': 12 });
    });
    say(foot, `Pair $j$ of every row, $p_{i,j}$ and $q_{i,j}$, belongs to $C_j$.`, { x: 12, y: 240, 'font-size': 11 });
  }

  // cycle: { a, detour: Map j -> row, visits: Map j -> count, done, now: j }
  function drawCycle(a, detour, visits, done) {
    title.textContent = `Assignment x${sub(1)}x${sub(2)}x${sub(3)} = ${bitsText(a)}`;
    vars.forEach(({ x, box, top, dir }, k) => {
      box.setAttribute('class', 'algo-box algo-now');
      top.replaceChildren(svgMath(`x_${k + 1} = ${a[k]}`, { x: x + 50, y: 51, 'text-anchor': 'middle', class: 'algo-text' }));
      dir.textContent = a[k] ? 'left to right →' : '← right to left';
      tone(dir, 'algo-text');
    });
    rows.forEach((row, index) => {
      const j = index + 1;
      const clause = CLAUSES[index];
      const value = clause.some((l) => isTrue(l, a));
      clause.forEach((l, n) => {
        tone(row.literals[n], isTrue(l, a) ? 'algo-yes' : 'algo-no');
        row.literals[n].setAttribute('font-weight', '400');
      });
      row.verdict.textContent = value ? 'true' : 'false';
      tone(row.verdict, value ? 'algo-yes' : 'algo-no');
      const seen = visits.get(j) ?? 0;
      const from = detour.get(j);
      const fromText = from ? `row ${from}, literal $${lit(clause.find((l) => Math.abs(l) === from))}$` : '';
      let text;
      if (seen) text = `$c_${j}$ visited ${seen === 1 ? 'once' : `${seen} times`}, from ${fromText}`;
      else if (!value) text = done ? `$c_${j}$ never reached: no true literal` : `$c_${j}$: no true literal, so no detour`;
      else text = `$c_${j}$: one detour, planned from ${fromText}`;
      row.box.setAttribute('class', `algo-box${seen ? ' algo-yes' : !value && done ? ' algo-no' : ''}`);
      say(row.status, text, { x: 22, y: row.y + 48, 'font-size': 12 });
    });
    say(foot, 'Each clause takes its detour from its last true literal.', { x: 12, y: 240, 'font-size': 11 });
  }
  return { view, drawBuild, drawCycle };
}

// ------------------------------------------------------------- the figure
liveAlgo('hamiltonian-gadget', ({ kit }) => {
  const graph = graphView();
  const panel = clauseView();
  const a = START.slice();
  let current = 'build';

  // Problem: φ and the assignment the cycle follows.
  const problem = html('div');
  const phi = html('p', 'algo-prose');
  phi.append(math('φ ='), ' ');
  CLAUSES.forEach((clause, j) => {
    const piece = html('span', 'algo-nowrap');
    piece.append(math(`(${clause.map(lit).join(' ∨ ')})`));
    if (j < M - 1) piece.append(' ', math('∧'));
    phi.append(piece, ' ');
  });
  const sizeLine = html('p', 'algo-prose algo-faint');
  sizeLine.append(math(`n = ${N}`), ' variables, ', math(`m = ${M}`), ' clauses. Build turns ', math('φ'), ' into the directed graph ', math('D_φ'), '; Cycle walks it along an assignment.');
  const pick = html('div', 'live-controls');
  const items = a.map((v, k) => ({ on: v === 1, text: (on) => `$x_${k + 1} = ${on ? 1 : 0}$` }));
  pick.append(toggles('Assignment for the cycle', items, (k, on) => {
    a[k] = on ? 1 : 0;
    if (current === 'cycle') kit.reset(); // a new assignment restarts the cycle
    else buildState.redraw();
  }, { text: 'Assignment:' }));
  const hint = html('p', 'algo-prose algo-faint');
  hint.append('Press a variable to flip it. ', math('110'), ' is the chapter\'s picture; ', math('010'), ' and ', math('101'), ' each leave a clause false.');
  problem.append(phi, sizeLine, pick, hint);

  // ---------------------------------------------------------------- Build
  const buildState = {
    built: new Set(), // drawn vertices and arc keys
    vertices: new Set(), // vertices of D_φ (a₁ once)
    arcs: new Set(),
    literals: new Set(),
    now: new Set(),
    nowLit: null,
    redraw() {
      graph.draw({ built: this.built, now: this.now });
      panel.drawBuild(a, this.literals, this.nowLit);
    },
  };
  const build = {
    name: 'Build',
    intro: `Build writes $D_φ$ piece by piece: the hubs, one row per variable, then a vertex per clause with two arcs per literal. Press Play or Step.`,
    counters: [
      { id: 'v', label: 'vertices written', of: `of $n(3m + 2) + m = ${V_FORMULA}$` },
      { id: 'a', label: 'arcs written', of: `of at most $${ARCS_TEX} = ${A_FORMULA}$` },
    ],
    reset() {
      current = 'build';
      for (const s of ['built', 'vertices', 'arcs', 'literals', 'now']) buildState[s] = new Set();
      buildState.nowLit = null;
      buildState.redraw();
    },
    *steps() {
      const S = buildState;
      for (const stage of GRAPH.stages) {
        S.now = new Set();
        S.nowLit = null;
        for (const v of stage.vertices) {
          S.vertices.add(v);
          S.built.add(v);
          S.now.add(v);
          if (v === 'a1') { S.built.add('a1*'); S.now.add('a1*'); }
        }
        for (const k of stage.arcs) { S.arcs.add(k); S.built.add(k); S.now.add(k); }
        let say;
        if (stage.kind === 'hubs') {
          say = `One hub per variable: $a_1, a_2, a_3$. The last row returns to $a_${N + 1} = a_1$, drawn a second time at the bottom.`;
        } else if (stage.kind === 'row') {
          const i = stage.i;
          const next = i === N ? `$a_${N + 1} = a_1$` : `$a_${i + 1}$`;
          say = `Row ${i} for $x_${i}$: $3m + 1 = ${K + 1}$ vertices $w_{${i},0}, …, w_{${i},${K}}$, an arc each way between neighbours (${2 * K} arcs), and 4 hub arcs: $a_${i}$ to both ends, both ends to ${next}.`;
          if (i === 1) say += ` Pair $j$ is $p_{1,j}, q_{1,j}$; the separators $w_{1,0}, w_{1,3}, w_{1,6}$ lie between and at the ends.`;
        } else if (stage.kind === 'clause') {
          const j = stage.j;
          S.literals.add(`c${j}`);
          say = `Clause vertex $c_${j}$ for $C_${j} = ${CLAUSES[j - 1].map(lit).join(' ∨ ')}$. Each literal will give it two arcs, to pair ${j} of that literal's row.`;
        } else {
          const { j, l } = stage;
          const i = Math.abs(l);
          S.literals.add(`${j}:${l}`);
          S.nowLit = `${j}:${l}`;
          say = l > 0
            ? `$x_${i} ∈ C_${j}$: arcs $p_{${i},${j}} → c_${j} → q_{${i},${j}}$, a detour row ${i} can take when it is passed left to right.`
            : `$¬x_${i} ∈ C_${j}$: arcs $q_{${i},${j}} → c_${j} → p_{${i},${j}}$, a detour row ${i} can take when it is passed right to left.`;
        }
        S.redraw();
        yield { say, count: { v: S.vertices.size, a: S.arcs.size } };
      }
      S.now = new Set();
      S.nowLit = null;
      S.redraw();
      const count = { v: S.vertices.size, a: S.arcs.size };
      yield { say: `$D_φ$ is built: ${count.v} vertices, $n(3m + 2) + m = ${V_FORMULA}$, and ${count.a} arcs, the bound $${ARCS_TEX} = ${A_FORMULA}$ met because each clause has three different variables. Switch to Cycle to walk it.`, count, end: true, best: count.v === V_FORMULA && count.a === A_FORMULA };
    },
  };

  // ---------------------------------------------------------------- Cycle
  const cycle = {
    name: 'Cycle',
    intro: '',
    counters: [
      { id: 'v', label: 'vertices visited', of: `of $|V| = ${V_FORMULA}$, each once` },
      { id: 'c', label: 'clause vertices visited', of: `of $m = ${M}$, each once` },
      { id: 'a', label: 'arcs of the cycle', of: `of $|V| = ${V_FORMULA}$: a Hamiltonian cycle has one per vertex` },
    ],
    reset() {
      current = 'cycle';
      const { detour } = plan(a);
      graph.draw({ a });
      panel.drawCycle(a, detour, new Map(), false);
      const bad = CLAUSES.map((clause, j) => (clause.some((l) => isTrue(l, a)) ? '' : `$C_${j + 1}$`)).filter(Boolean);
      const lead = `Cycle follows $x = ${bitsText(a)}$: row $i$ left to right when $x_i = 1$, right to left when $x_i = 0$, and one detour per clause, from its last true literal.`;
      return { say: bad.length ? `${lead} Under ${bitsText(a)}, ${list(bad)} ${bad.length > 1 ? 'are' : 'is'} false: watch its clause vertex. Press Play or Step.` : `${lead} Press Play or Step.` };
    },
    *steps() {
      const { detour, segments } = plan(a);
      const on = new Set();
      const visited = new Set();
      const visits = new Map();
      let arcs = 0;
      let prev = null;
      const go = (v, now) => {
        if (prev) {
          const k = key(prev, v);
          on.add(k);
          now.add(k);
          arcs += 1;
        }
        const drawn = v === 'a1' && prev ? 'a1*' : v;
        on.add(drawn);
        now.add(drawn);
        if (v[0] === 'c') visits.set(Number(v.slice(1)), (visits.get(Number(v.slice(1))) ?? 0) + 1);
        visited.add(v);
        prev = v;
      };
      for (const s of segments) {
        const now = new Set();
        for (const v of s.verts) go(v, now);
        if (s.close) go('a1', now);
        const count = { v: visited.size, c: visits.size, a: arcs };
        const end = s.close;
        const missed = CLAUSES.map((_, j) => j + 1).filter((j) => !visits.has(j));
        const bad = end ? new Set(missed.map(c)) : new Set();
        graph.draw({ on, now, bad, a });
        panel.drawCycle(a, detour, visits, end);
        let say;
        if (s.kind === 'enter') {
          const side = s.right ? `left end $w_{${s.i},0}$` : `right end $w_{${s.i},${K}}$`;
          say = `${s.i === 1 ? 'Start at $a_1$ and enter' : `From $a_${s.i}$ into`} row ${s.i} at its ${side}: $x_${s.i} = ${a[s.i - 1]}$, so the row is passed ${s.right ? 'left to right' : 'right to left'}.`;
        } else if (s.kind === 'pair') {
          const { i, j, l, first, second, sep } = s;
          const straight = `$${tex(first)} → ${tex(second)} → ${tex(sep)}$`;
          const head = `Pair ${j} of row ${i}`;
          if (s.takes) {
            say = `${head}: $${lit(l)}$ is true and in $C_${j}$, so the cycle steps aside, $${tex(first)} → c_${j} → ${tex(second)}$, then on to $${tex(sep)}$. $c_${j}$ is visited, once.`;
          } else if (!l) {
            say = `${head}: $x_${i}$ is not in $C_${j}$, so there is no arc to $c_${j}$; straight on, ${straight}.`;
          } else if (isTrue(l, a)) {
            say = `${head}: $${lit(l)}$ is true and in $C_${j}$, but $c_${j}$ takes its one detour from row ${detour.get(j)}; straight on, ${straight}.`;
          } else {
            const [into, out] = l > 0 ? [p(i, j), q(i, j)] : [q(i, j), p(i, j)];
            say = `${head}: $${lit(l)}$ is in $C_${j}$ but false. Its detour $${tex(into)} → c_${j} → ${tex(out)}$ runs ${l > 0 ? 'left to right' : 'right to left'}, against this row; straight on, ${straight}.`;
          }
        } else if (!s.close) {
          say = `From the end $${tex(s.from)}$ to the next hub, $a_${s.i + 1}$.`;
        } else if (!missed.length) {
          const order = [...detour].sort((x, y) => x[0] - y[0]).map(([j, i]) => `$c_${j}$ from row ${i}`);
          yield { say: `From $${tex(s.from)}$ back to $a_1$: the cycle closes after ${count.v} vertices, each once, with ${count.a} arcs, and every clause vertex once (${list(order)}). A Hamiltonian cycle of $D_φ$, read off $x = ${bitsText(a)}$.`, count, end: true, best: count.v === V_FORMULA && count.a === V_FORMULA };
          return;
        } else {
          const names = list(missed.map((j) => `$c_${j}$`));
          const clauses = list(missed.map((j) => `$C_${j}$`));
          yield { say: `From $${tex(s.from)}$ back to $a_1$ after ${count.v} of ${V_FORMULA} vertices: ${names} never reached. ${clauses} ${missed.length > 1 ? 'are' : 'is'} false under ${bitsText(a)}, so no row passes ${missed.length > 1 ? 'their pairs' : 'its pair'} in the direction of a literal, and entering ${missed.length > 1 ? 'them' : 'it'} from a pair would have to return to that same pair (steps 8 to 11). Not a Hamiltonian cycle.`, count, end: true };
          return;
        }
        yield { say, count };
      }
    },
  };

  return {
    label: 'Lemma 1 on the chapter\'s formula: build the directed graph, then follow the cycle of an assignment.',
    modeLabel: 'Part',
    problem,
    picture: [graph.view, panel.view],
    key: [['algo-yes', 'on the cycle, or true'], ['algo-now', 'just added or reached'], ['algo-no', 'false, or never reached']],
    modes: [build, cycle],
    size: {
      params: [
        { name: 'n', min: 1, max: 1000, value: N },
        { name: 'm', min: 1, max: 1000, value: M },
      ],
      rows: ({ n, m }) => {
        const V = n * (3 * m + 2) + m;
        const A = 4 * n + 6 * m * n + 6 * m;
        return [
          { label: 'Vertices of $D_φ$', formula: 'n(3m + 2) + m', count: V, unit: 'vertices', time: false },
          { label: 'Arcs of $D_φ$, at most', formula: ARCS_TEX, count: A, unit: 'arcs', time: false },
          { label: 'Writing $D_φ$ (Lemma 1)', formula: '|V| + |A|', count: V + A, unit: 'steps' },
          { label: 'Then $G_D$ (Lemma 2): $3|V|$ vertices, $2|V| + |A|$ edges', formula: '5|V| + |A|', count: 5 * V + A, unit: 'steps' },
        ];
      },
      onInput({ n, m }, changed) { // every variable occurs in some clause, so n ≤ 3m
        if (n > 3 * m) kit.setSize(changed === 'm' ? { n: 3 * m } : { m: Math.ceil(n / 3) });
      },
      note: 'One step writes one vertex, arc or edge. Every variable is in some clause, so the sliders keep $n ≤ 3m$, and both counts are $O(m^2)$, polynomial in the length of $φ$ (steps 17 and 18). At $n = 3$, $m = 2$ this is the graph above.',
    },
  };
});
