// The moving version of three-sat-to-independent-set.svg: the reduction of
// Theorem 1, 3-SAT ≤ₚ INDEPENDENT-SET, on the chapter's example.
//
// φ = (x₁ ∨ ¬x₂ ∨ x₃) ∧ (¬x₁ ∨ x₂ ∨ ¬x₃), with n = 3 variables and m = 2
// clauses. Build makes one vertex per literal (step 4), a triangle on each
// clause (step 5), then compares the labels of all 3m(3m − 1)/2 = 15 pairs of
// vertices and joins the complementary ones (step 6): 6 vertices, 6 triangle
// edges and 3 conflict edges. Assignment → set starts from α = (1, 1, 0) and
// picks x₁ in C₁ and ¬x₃ in C₂, as the chapter's example does, then looks at
// every edge at a picked vertex (steps 7 to 9). Set → assignment starts from
// that set and reads back α = (1, 0, 0) (steps 10 to 14). Every number shown is
// counted from what the code does. Without JavaScript the plain picture stays.
import { liveAlgo, html, svg, math, svgMath } from '../../../assets/algo-kit.js';

const CLAUSES = [[1, -2, 3], [-1, 2, -3]];
const M = CLAUSES.length; // 2
const N = 3;
const ALPHA = [1, 1, 0]; // the chapter's satisfying assignment
const PICK = [0, 2]; // the literal taken in each clause: x₁ in C₁, ¬x₃ in C₂ (the chapter's choice)

const lit = (l) => `${l < 0 ? '¬' : ''}x_${Math.abs(l)}`;
const clause = (c) => c.map(lit).join(' ∨ ');
const isTrue = (l, a) => (a[Math.abs(l) - 1] === 1) === (l > 0);
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const $ = (s) => `$${s}$`;
// A view's title in the figure's font, with G_φ written with a subscript.
const retitle = (node, text) => node.replaceChildren(...svgMath(text).childNodes);

// The graph G_φ: vertex 3j + a is literal a of clause j.
const VERTS = CLAUSES.flatMap((c, j) => c.map((l, a) => ({ id: 3 * j + a, j, a, l })));
const NV = VERTS.length; // 3m
const ALL_PAIRS = (NV * (NV - 1)) / 2;
const key = (u, v) => (u < v ? `${u}-${v}` : `${v}-${u}`);
const TRIANGLES = CLAUSES.map((_, j) => [[0, 1], [0, 2], [1, 2]].map(([a, b]) => key(3 * j + a, 3 * j + b)));
// The order in which step 6 compares the pairs: inside each clause, then across clauses.
const INSIDE = CLAUSES.map((_, j) => [[0, 1], [0, 2], [1, 2]].map(([a, b]) => [3 * j + a, 3 * j + b]));
const ACROSS = [];
for (let j = 0; j < M; j += 1) {
  for (let k = j + 1; k < M; k += 1) {
    for (let a = 0; a < 3; a += 1) for (let b = 0; b < 3; b += 1) ACROSS.push([3 * j + a, 3 * k + b]);
  }
}
const complementary = (u, v) => VERTS[u].l === -VERTS[v].l;
const EDGES = new Map(); // key -> { u, v, kind }
for (const tri of TRIANGLES) for (const k of tri) { const [u, v] = k.split('-').map(Number); EDGES.set(k, { u, v, kind: 'triangle' }); }
for (const [u, v] of [...INSIDE.flat(), ...ACROSS]) if (complementary(u, v) && !EDGES.has(key(u, v))) EDGES.set(key(u, v), { u, v, kind: 'conflict' });
const S = PICK.map((a, j) => 3 * j + a);
const READ = Array.from({ length: N }, (_, i) => (S.some((id) => VERTS[id].l === i + 1) ? 1 : 0)); // step 11

// Where the vertices sit: x₁–¬x₁ along the top, ¬x₂–x₂ in the middle, x₃–¬x₃ along the bottom.
const POS = [[[52, 72], [138, 142], [52, 212]], [[288, 72], [202, 142], [288, 212]]];

function graphView() {
  const view = svg('svg', { viewBox: '0 0 340 246', role: 'img', 'aria-label': 'The graph G_φ: a triangle of three literal vertices for each clause, and an edge between every two complementary literals.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'algo-title' }));
  const edgeLayer = view.appendChild(svg('g'));
  const probe = view.appendChild(svg('line', { class: 'algo-edge algo-now', 'stroke-dasharray': '4 4', visibility: 'hidden' }));
  CLAUSES.forEach((_, j) => {
    const cx = POS[j].reduce((s, p) => s + p[0], 0) / 3;
    view.append(svgMath(`C_${j + 1}`, { x: cx, y: 147, 'text-anchor': 'middle', class: 'algo-faint' }));
  });
  const at = (id) => POS[VERTS[id].j][VERTS[id].a];
  const lines = new Map();
  for (const [k, { u, v }] of EDGES) {
    const [[x1, y1], [x2, y2]] = [at(u), at(v)];
    lines.set(k, edgeLayer.appendChild(svg('line', { x1, y1, x2, y2, class: 'algo-edge' })));
  }
  const nodes = VERTS.map(({ id, l }) => {
    const [x, y] = at(id);
    const circle = view.appendChild(svg('circle', { cx: x, cy: y, r: 19, class: 'algo-box' }));
    const label = view.appendChild(svgMath(lit(l), { x, y: y + 5, 'text-anchor': 'middle' }));
    return { circle, label };
  });

  // s: { title, shown (vertex ids), edges (keys), picked, now, nowEdges, tone (id -> 'yes' | 'no'), probe }
  function draw(s) {
    retitle(title, s.title);
    nodes.forEach(({ circle, label }, id) => {
      const shown = s.shown.has(id);
      circle.setAttribute('visibility', shown ? 'visible' : 'hidden');
      label.setAttribute('visibility', shown ? 'visible' : 'hidden');
      circle.setAttribute('class', `algo-box${s.picked.has(id) ? ' algo-yes' : ''}${s.now.has(id) ? ' algo-now' : ''}`);
      label.classList.remove('algo-text', 'algo-yes', 'algo-no');
      label.classList.add(s.tone.has(id) ? `algo-${s.tone.get(id)}` : 'algo-text');
    });
    for (const [k, line] of lines) {
      line.setAttribute('visibility', s.edges.has(k) ? 'visible' : 'hidden');
      line.setAttribute('class', `algo-edge${s.nowEdges.has(k) ? ' algo-now' : ''}`);
    }
    if (s.probe) {
      const [[x1, y1], [x2, y2]] = s.probe.map(at);
      for (const [name, value] of Object.entries({ x1, y1, x2, y2 })) probe.setAttribute(name, value);
    }
    probe.setAttribute('visibility', s.probe ? 'visible' : 'hidden');
  }
  return { view, draw };
}

// φ with the values of its variables, one row per clause.
function formulaView() {
  const view = svg('svg', { viewBox: '0 0 340 246', role: 'img', 'aria-label': 'The formula φ: the values of x₁, x₂ and x₃, and the two clauses, each literal lit green when true and rust when false; below, the set S and the assignment.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'algo-title' }));
  const bits = Array.from({ length: N }, (_, k) => {
    const x = 18 + k * 106;
    const box = view.appendChild(svg('rect', { x, y: 32, width: 94, height: 36, rx: 6, class: 'algo-box' }));
    view.append(svgMath(`x_${k + 1} =`, { x: x + 38, y: 56, 'text-anchor': 'middle', class: 'algo-text' }));
    const value = view.appendChild(svg('text', { x: x + 72, y: 56, 'text-anchor': 'middle', class: 'algo-big' }));
    return { box, value };
  });
  const rows = CLAUSES.map((c, j) => {
    const y = 84 + j * 38;
    const box = view.appendChild(svg('rect', { x: 10, y, width: 320, height: 30, rx: 6, class: 'algo-box' }));
    view.append(svgMath(`C_${j + 1}`, { x: 22, y: y + 20, class: 'algo-text' }));
    const literals = c.map((l, a) => {
      if (a) view.append(svgMath('∨', { x: 130 + (a - 1) * 76, y: y + 20, 'text-anchor': 'middle', class: 'algo-faint' }));
      return view.appendChild(svgMath(lit(l), { x: 92 + a * 76, y: y + 20, 'text-anchor': 'middle' }));
    });
    const verdict = view.appendChild(svg('text', { x: 318, y: y + 20, 'text-anchor': 'end' }));
    return { box, literals, verdict };
  });
  const foot = view.appendChild(svg('g'));

  // s: { title, values (array or null), valueNow, rowNow (Set), verdicts, tone (id -> 'yes' | 'no' | 'faint'), foot (formulas) }
  function draw(s) {
    retitle(title, s.title);
    bits.forEach(({ box, value }, k) => {
      value.textContent = s.values?.[k] ?? '?';
      box.setAttribute('class', `algo-box${s.values ? '' : ' algo-off'}${s.valueNow === k ? ' algo-now' : ''}`);
    });
    rows.forEach((row, j) => {
      const verdict = s.verdicts[j];
      row.box.setAttribute('class', `algo-box${verdict ? ` algo-${verdict}` : ''}${s.rowNow.has(j) ? ' algo-now' : ''}`);
      row.verdict.textContent = verdict === 'yes' ? 'true' : verdict === 'no' ? 'false' : '';
      row.verdict.setAttribute('class', verdict ? `algo-${verdict}` : '');
      row.literals.forEach((node, a) => {
        const tone = s.tone.get(3 * j + a);
        node.classList.remove('algo-text', 'algo-yes', 'algo-no', 'algo-faint', 'algo-off');
        node.classList.add(...(tone === 'faint' ? ['algo-faint', 'algo-off'] : [tone ? `algo-${tone}` : 'algo-text']));
      });
    });
    foot.replaceChildren(...s.foot.map((f, i) => svgMath(f, { x: 22, y: 186 + i * 30, class: 'algo-text' })));
  }
  return { view, draw };
}

const setText = (ids) => `S = {${ids.map((id) => lit(VERTS[id].l)).join(', ')}}`;
const alphaText = (a) => `α = (${a.map((v) => v ?? '?').join(', ')})`;

liveAlgo('three-sat-to-independent-set', () => {
  const graph = graphView();
  const formula = formulaView();
  const everyVertex = () => new Set(VERTS.map((v) => v.id));
  const everyEdge = () => new Set(EDGES.keys());
  const graphState = (more) => ({ title: 'G_φ', shown: everyVertex(), edges: everyEdge(), picked: new Set(), now: new Set(), nowEdges: new Set(), tone: new Map(), probe: null, ...more });
  const formulaState = (more) => ({ title: 'φ', values: null, valueNow: -1, rowNow: new Set(), verdicts: [], tone: new Map(), foot: [], ...more });
  let g;
  let f;
  const draw = () => { graph.draw(g); formula.draw(f); };
  const toneTruth = (a, ids) => { for (const id of ids) { const t = isTrue(VERTS[id].l, a) ? 'yes' : 'no'; g.tone.set(id, t); f.tone.set(id, t); } };
  const conflictCount = [...EDGES.values()].filter((e) => e.kind === 'conflict').length;

  const problem = html('div');
  const phi = html('p', 'algo-prose');
  phi.append(math('φ ='), ' ');
  CLAUSES.forEach((c, j) => {
    const piece = html('span', 'algo-nowrap');
    piece.append(math(`(${clause(c)})`), j < M - 1 ? ' ' : '');
    if (j < M - 1) piece.append(math('∧'));
    phi.append(piece, ' ');
  });
  const sizes = html('p', 'algo-prose algo-faint');
  sizes.append(math(`n = ${N}`), ' variables, ', math(`m = ${M}`), ' clauses: the chapter’s example. The reduction maps ', math('φ'), ' to ', math(`⟨G_φ, m⟩`), ': does the graph ', math('G_φ'), ' have an independent set of ', math('m'), ' vertices?');
  const given = html('p', 'algo-prose algo-faint');
  given.append('The assignment ', math(alphaText(ALPHA)), ' satisfies ', math('φ'), '; the second part starts from it, the third from the set it gives.');
  problem.append(phi, sizes, given);

  const counts = (s) => ({ vertices: s.vertices, edges: s.edges, compared: s.compared });

  const build = {
    name: 'Build',
    intro: 'The reduction reads $φ$ and writes a graph: a vertex for each literal of each clause, a triangle on each clause, then an edge between every two complementary literals. Press Play or Step.',
    counters: [
      { id: 'vertices', label: 'vertices', of: `of $3m = ${NV}$` },
      { id: 'edges', label: 'edges', of: `$3m = ${3 * M}$ in the triangles, plus one per complementary pair; at most $3m(3m − 1)/2 = ${ALL_PAIRS}$` },
      { id: 'compared', label: 'pairs of labels compared', of: `of $3m(3m − 1)/2 = ${ALL_PAIRS}$, so $O(m^2)$` },
    ],
    reset() {
      g = graphState({ title: 'G_φ, as it is written', shown: new Set(), edges: new Set() });
      f = formulaState({ title: 'φ, read clause by clause', tone: new Map(VERTS.map((v) => [v.id, 'faint'])) });
      draw();
    },
    *steps() {
      let compared = 0;
      const count = () => counts({ vertices: g.shown.size, edges: g.edges.size, compared });
      for (let j = 0; j < M; j += 1) {
        const ids = [0, 1, 2].map((a) => 3 * j + a);
        for (const id of ids) { g.shown.add(id); f.tone.delete(id); }
        g.now = new Set(ids);
        g.nowEdges = new Set();
        f.rowNow = new Set([j]);
        draw();
        yield { say: `Step 4: $C_${j + 1} = (${clause(CLAUSES[j])})$ gets three vertices, one for each literal, labelled by it.`, count: count() };
        for (const k of TRIANGLES[j]) g.edges.add(k);
        g.now = new Set();
        g.nowEdges = new Set(TRIANGLES[j]);
        draw();
        yield { say: `Step 5: join the three vertices of $C_${j + 1}$ into a triangle, ${TRIANGLES[j].length} edges. An independent set can take at most one of them.`, count: count() };
      }
      f.rowNow = new Set();
      for (let j = 0; j < M; j += 1) {
        const pairs = INSIDE[j];
        compared += pairs.length;
        const clashes = pairs.filter(([u, v]) => complementary(u, v));
        g.now = new Set(pairs.flat());
        g.nowEdges = new Set();
        f.rowNow = new Set([j]);
        draw();
        const names = pairs.map(([u, v]) => `$${lit(VERTS[u].l)}$ with $${lit(VERTS[v].l)}$`);
        const found = clashes.length ? `${clashes.length} complementary, already joined by the triangle` : 'no two are complementary';
        yield { say: `Step 6 compares the labels of every pair of vertices. Inside $C_${j + 1}$: ${list(names)}; ${found}.`, count: count() };
      }
      f.rowNow = new Set();
      for (const [u, v] of ACROSS) {
        compared += 1;
        const [a, b] = [lit(VERTS[u].l), lit(VERTS[v].l)];
        g.now = new Set([u, v]);
        f.tone = new Map(VERTS.filter((x) => x.id !== u && x.id !== v).map((x) => [x.id, 'faint']));
        let say;
        if (complementary(u, v)) {
          g.edges.add(key(u, v));
          g.nowEdges = new Set([key(u, v)]);
          g.probe = null;
          say = `Compare $${a}$ with $${b}$: complementary, so add the edge $${a}$–$${b}$.`;
        } else {
          g.nowEdges = new Set();
          g.probe = [u, v];
          say = `Compare $${a}$ with $${b}$: ${a === b ? 'the same literal' : 'not complementary'}, no edge.`;
        }
        draw();
        yield { say, count: count() };
      }
      g.now = new Set();
      g.nowEdges = new Set();
      g.probe = null;
      f.tone = new Map();
      f.foot = [`f(φ) = ⟨G_φ, ${M}⟩`];
      draw();
      const conflicts = g.edges.size - TRIANGLES.flat().length;
      yield {
        say: `$G_φ$ has $${g.shown.size} = 3m$ vertices and ${g.edges.size} edges: ${TRIANGLES.flat().length} in the triangles and ${conflicts} between complementary literals, within $3m(3m − 1)/2 = ${ALL_PAIRS}$. The reduction outputs $⟨G_φ, ${M}⟩$ after ${compared} comparisons.`,
        count: count(),
        end: true,
        best: true,
      };
    },
  };

  const forward = {
    name: 'Assignment → set',
    intro: `Steps 7 to 9: from $${alphaText(ALPHA)}$, which satisfies $φ$, pick a true literal in each clause and check that no edge joins two picks. Press Play or Step.`,
    counters: [
      { id: 'picked', label: 'vertices picked', of: `one per clause, $m = ${M}$` },
      { id: 'looked', label: 'edges at picked vertices looked at', of: `of $|E| = ${EDGES.size}$` },
      { id: 'inside', label: 'edges with both ends picked', of: 'must stay 0' },
    ],
    reset() {
      g = graphState({ title: 'G_φ' });
      f = formulaState({ title: `φ under α = (${ALPHA.join(', ')})`, values: ALPHA, foot: ['S = { }'] });
      draw();
    },
    *steps() {
      const picked = [];
      const looked = new Set();
      const count = () => ({ picked: picked.length, looked: looked.size, inside: [...looked].filter((k) => { const e = EDGES.get(k); return picked.includes(e.u) && picked.includes(e.v); }).length });
      toneTruth(ALPHA, VERTS.map((v) => v.id));
      f.verdicts = CLAUSES.map((c) => (c.some((l) => isTrue(l, ALPHA)) ? 'yes' : 'no'));
      draw();
      const trueIn = CLAUSES.map((c) => c.filter((l) => isTrue(l, ALPHA)).map((l) => $(lit(l))));
      const parts = trueIn.map((t, j) => `in $C_${j + 1}$ ${t.length === 1 ? `only ${t[0]} is true` : `${list(t)} are true`}`);
      yield { say: `Under $${alphaText(ALPHA)}$, ${parts.join('; ')}. Every clause has a true literal.`, count: count() };
      for (let j = 0; j < M; j += 1) {
        const id = S[j];
        picked.push(id);
        g.picked = new Set(picked);
        g.now = new Set([id]);
        f.rowNow = new Set([j]);
        f.foot = [setText(picked)];
        draw();
        const name = $(lit(VERTS[id].l));
        const say = trueIn[j].length === 1
          ? `Step 7: ${name} is the only true literal of $C_${j + 1}$; take its vertex.`
          : `Step 7: $C_${j + 1}$ has ${trueIn[j].length} true literals, ${list(trueIn[j])}; any one will do. Take ${name}, as the chapter’s example does.`;
        yield { say, count: count() };
      }
      f.rowNow = new Set();
      for (const id of S) {
        const at = [...EDGES].filter(([, e]) => e.u === id || e.v === id);
        const other = ([, e]) => (e.u === id ? e.v : e.u);
        for (const [k] of at) looked.add(k);
        g.now = new Set(at.map(other));
        g.nowEdges = new Set(at.map(([k]) => k));
        draw();
        const tri = at.filter(([, e]) => e.kind === 'triangle').map((x) => $(lit(VERTS[other(x)].l)));
        const con = at.filter(([, e]) => e.kind === 'conflict').map((x) => $(lit(VERTS[other(x)].l)));
        const bad = at.filter((x) => picked.includes(other(x)));
        const name = $(lit(VERTS[id].l));
        const triPart = `to ${list(tri)} in its own triangle, where nothing else is picked (step 8)`;
        const conPart = con.length ? `, and to ${list(con)}, false under $α$ and so never picked (step 9)` : '';
        const verdict = bad.length ? ` An edge ends at a picked vertex: $S$ is not independent.` : '';
        yield { say: `Edges at ${name}: ${triPart}${conPart}.${verdict}`, count: count() };
      }
      g.now = new Set();
      g.nowEdges = new Set();
      draw();
      const c = count();
      yield {
        say: c.inside === 0
          ? `No edge has both ends in $${setText(S)}$: it is an independent set of $m = ${M}$ vertices, so $⟨G_φ, ${M}⟩$ is a yes-instance.`
          : `${c.inside} edges have both ends in $S$.`,
        count: c,
        end: true,
        best: c.inside === 0,
      };
    },
  };

  const backward = {
    name: 'Set → assignment',
    intro: `Steps 10 to 14: from the independent set $${setText(S)}$, read an assignment off the labels and check that it satisfies $φ$. Press Play or Step.`,
    counters: [
      { id: 'read', label: 'variables read off $S$', of: `of $n = ${N}$` },
      { id: 'sat', label: 'clauses with a true literal', of: `of $m = ${M}$` },
    ],
    reset() {
      g = graphState({ title: 'G_φ', picked: new Set(S) });
      f = formulaState({ title: 'φ under the assignment read off S', foot: [setText(S), alphaText(Array(N).fill(null))] });
      draw();
    },
    *steps() {
      const values = Array(N).fill(null);
      let sat = 0;
      const count = () => ({ read: values.filter((v) => v != null).length, sat });
      g.nowEdges = new Set(TRIANGLES.flat());
      draw();
      const where = S.map((id) => `$${lit(VERTS[id].l)}$ in $C_${VERTS[id].j + 1}$`);
      yield { say: `Step 10: $S$ is independent with $|S| = ${S.length} = m$. Two vertices of one triangle are joined, so $S$ has exactly one vertex in each triangle: ${list(where)}.`, count: count() };
      g.nowEdges = new Set();
      for (let i = 0; i < N; i += 1) {
        values[i] = READ[i];
        g.now = new Set(VERTS.filter((v) => Math.abs(v.l) === i + 1).map((v) => v.id));
        f.values = values.map((v) => v ?? '?');
        f.valueNow = i;
        f.foot = [setText(S), alphaText(values)];
        draw();
        const x = `x_${i + 1}`;
        const neg = S.some((id) => VERTS[id].l === -(i + 1));
        const say = READ[i]
          ? `Step 11: a vertex of $S$ is labelled $${x}$, so $α(${x}) = 1$.`
          : `Step 11: no vertex of $S$ is labelled $${x}$${neg ? ` (one is labelled $¬${x}$)` : ''}, so $α(${x}) = 0$.`;
        yield { say, count: count() };
      }
      f.valueNow = -1;
      for (let j = 0; j < M; j += 1) {
        const id = S[j];
        const l = VERTS[id].l;
        const ids = [0, 1, 2].map((a) => 3 * j + a);
        toneTruth(READ, ids);
        const ok = isTrue(l, READ);
        if (ok) sat += 1;
        f.verdicts[j] = CLAUSES[j].some((k) => isTrue(k, READ)) ? 'yes' : 'no';
        f.rowNow = new Set([j]);
        g.now = new Set([id]);
        const conflicts = [...EDGES].filter(([, e]) => e.kind === 'conflict' && (e.u === id || e.v === id));
        g.nowEdges = new Set(l < 0 ? conflicts.map(([k]) => k) : []);
        draw();
        const x = `x_${Math.abs(l)}`;
        const say = l > 0
          ? `Step 12: the vertex of $S$ in $C_${j + 1}$ is $${x}$, true by step 11, so $C_${j + 1}$ is true.`
          : `Step 13: the vertex of $S$ in $C_${j + 1}$ is $¬${x}$. No vertex of $S$ is labelled $${x}$: the edge $${x}$–$¬${x}$ would join it to $¬${x}$. So $α(${x}) = 0$, $¬${x}$ is true, and $C_${j + 1}$ is true.`;
        yield { say, count: count() };
      }
      f.rowNow = new Set();
      g.now = new Set();
      g.nowEdges = new Set();
      draw();
      const changed = READ.map((v, i) => (v !== ALPHA[i] ? i : -1)).filter((i) => i >= 0);
      const differs = changed.length
        ? ` It is not the $(${ALPHA.join(', ')})$ this set was picked from: no vertex of $S$ is labelled ${list(changed.map((i) => `$x_${i + 1}$`))}, so ${changed.length > 1 ? 'they get' : 'it gets'} 0. A reduction promises some solution back, not the one it started from.`
        : '';
      yield { say: `Step 14: every clause has a true literal, so $${alphaText(READ)}$ satisfies $φ$.${differs}`, count: count(), end: true, best: sat === M };
    },
  };

  return {
    label: 'The reduction from 3-SAT to INDEPENDENT-SET on a formula with three variables and two clauses: building the graph, an assignment giving an independent set, and an independent set giving an assignment.',
    problem,
    picture: [graph.view, formula.view],
    key: [['algo-yes', 'picked, or true'], ['algo-no', 'false'], ['algo-now', 'being looked at']],
    modeLabel: 'Part',
    modes: [build, forward, backward],
    size: {
      name: 'm',
      min: 1,
      max: 1000,
      value: M,
      rows: (m) => {
        const v = 3 * m;
        const pairs = (v * (v - 1)) / 2;
        return [
          { label: 'Vertices', formula: `3 · ${m}`, count: v, unit: v === 1 ? 'vertex' : 'vertices', time: false },
          { label: 'Edges, at most', formula: `${v} · ${v - 1}/2`, count: pairs, unit: pairs === 1 ? 'edge' : 'edges', time: false },
          { label: 'Comparisons of two labels', formula: `${v} · ${v - 1}/2`, count: pairs, unit: pairs === 1 ? 'comparison' : 'comparisons' },
        ];
      },
      note: 'The running time of the reduction is the comparisons, $3m(3m − 1)/2 = O(m^2)$: polynomial. It only writes $G_φ$; deciding whether $G_φ$ has $m$ independent vertices is as hard as deciding $φ$.',
    },
  };
});
