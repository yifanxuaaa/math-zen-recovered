// The moving version of vertex-cover.svg: the matching cover against the
// smallest cover.
//
// The graph of the chapter: the path a, b, c, d, e with f below b and g below
// d; n = 7 vertices and m = 6 edges, read in the order 1 to 6: a-b, b-c, c-d,
// d-e, b-f, d-g. "Matching cover" runs the chapter's algorithm: unmark the n
// vertices, read every edge once, and take an edge into M when both its ends
// are unmarked. It takes edges 1 and 3 and returns C = {a, b, c, d}, so
// |C| = 2|M| = 4 after n + m = 13 steps. "Optimum" tries the 2⁷ subsets by
// size, smallest first, checking the edges of each in order; every subset of
// size 0 and 1 fails, and {b, d}, the 16th subset tried, is the first cover,
// so OPT = 2. Then the proof chain |M| ≤ OPT and |C| = 2|M| ≤ 2·OPT with these
// numbers. Every number shown is counted from what the code does. Without
// JavaScript the plain picture stays.
import { liveAlgo, html, svg, math, svgMath } from '../../../assets/algo-kit.js';

const POS = { a: [0, 0], b: [1, 0], c: [2, 0], d: [3, 0], e: [4, 0], f: [1, -1], g: [3, -1] };
const VERTICES = Object.keys(POS);
const EDGES = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['b', 'f'], ['d', 'g']]; // in reading order
const N = VERTICES.length; // 7
const M_EDGES = EDGES.length; // 6
const set = (items) => (items.length ? `{${[...items].join(', ')}}` : '∅');
const edge = ([u, v]) => `{${u}, ${v}}`;
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i; return r; };

// The chapter's algorithm, as a list of what it did on each edge.
function matchingCover() {
  const marked = new Set();
  const M = [];
  const reads = EDGES.map(([u, v], i) => {
    const before = [u, v].filter((x) => marked.has(x));
    const taken = before.length === 0;
    if (taken) { M.push(i); marked.add(u); marked.add(v); }
    return { i, taken, before, marked: new Set(marked), M: [...M] };
  });
  return { reads, M, C: marked };
}

// All subsets of size k, in the order itertools.combinations gives them.
function* subsetsOfSize(k, start = 0, prefix = []) {
  if (prefix.length === k) { yield prefix; return; }
  for (let i = start; i < N; i += 1) yield* subsetsOfSize(k, i + 1, [...prefix, VERTICES[i]]);
}

// The graph, drawn as in the static picture: vertices, numbered edges, and a
// ring around the vertices of a subset; two lines of text below.
function graphView() {
  const view = svg('svg', { viewBox: '0 0 340 266', role: 'img', 'aria-label': 'The graph with vertices a to g and its six numbered edges; marked vertices are shaded, matching edges thick, and a ring shows the subset being tried.' });
  const X = (v) => 34 + 68 * POS[v][0];
  const Y = (v) => 92 - 80 * POS[v][1];
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'algo-title' }, 'The graph G'));
  const lines = EDGES.map(([u, v]) => view.appendChild(svg('line', { x1: X(u), y1: Y(u), x2: X(v), y2: Y(v), class: 'algo-edge', 'stroke-linecap': 'round' })));
  EDGES.forEach(([u, v], i) => {
    const flat = POS[u][1] === POS[v][1];
    view.append(svg('text', { x: (X(u) + X(v)) / 2 + (flat ? 0 : 10), y: (Y(u) + Y(v)) / 2 + (flat ? -9 : 4), 'text-anchor': 'middle', 'font-size': 11 }, String(i + 1)));
  });
  const nodes = {};
  for (const v of VERTICES) {
    const ring = svg('circle', { cx: X(v), cy: Y(v), r: 18, class: 'algo-edge algo-now', display: 'none' });
    const dot = svg('circle', { cx: X(v), cy: Y(v), r: 12, class: 'algo-box' });
    view.append(ring, dot, svgMath(v, { x: X(v), y: Y(v) + 5, 'text-anchor': 'middle', class: 'algo-text' }));
    nodes[v] = { ring, dot };
  }
  const foot = [214, 240].map((y) => view.appendChild(svg('text', { x: 12, y, class: 'algo-text' })));
  const write = (k, text, cls = 'algo-text') => {
    const node = text ? svgMath(text, { x: 12, y: k ? 240 : 214, class: cls }, { words: true }) : svg('text', { x: 12, y: k ? 240 : 214 });
    foot[k].replaceWith(node);
    foot[k] = node;
  };

  // edges: one of '', 'yes', 'thick', 'no', 'off', 'now' per edge;
  // shaded, ringed, now: sets of vertices.
  function draw({ edges = [], shaded = new Set(), ringed = new Set(), now = new Set(), lines: text = [], heading = 'The graph G' }) {
    title.textContent = heading;
    lines.forEach((line, i) => {
      const s = edges[i] ?? '';
      line.setAttribute('class', `algo-edge${s === 'thick' ? ' algo-yes' : s ? ` algo-${s}` : ''}`);
      line.style.strokeWidth = s === 'thick' ? '5' : '';
    });
    for (const v of VERTICES) {
      nodes[v].dot.setAttribute('class', `algo-box${shaded.has(v) ? ' algo-yes' : ''}${now.has(v) ? ' algo-now' : ''}`);
      nodes[v].ring.setAttribute('display', ringed.has(v) ? 'inline' : 'none');
    }
    write(0, text[0]?.[0], text[0]?.[1]);
    write(1, text[1]?.[0], text[1]?.[1]);
  }
  return { view, draw };
}

// The second view: the edge list for the matching cover, or all 2⁷ subsets by
// size for the optimum.
function sideView() {
  const view = svg('svg', { viewBox: '0 0 340 266', role: 'img', 'aria-label': 'For the matching cover, the six edges in reading order, each marked taken or covered; for the optimum, all 128 subsets of the vertices in rows by size, each marked when it is tried.' });

  const edgeGroup = view.appendChild(svg('g'));
  edgeGroup.append(svg('text', { x: 12, y: 20, class: 'algo-title' }, 'Edges in reading order'));
  const rows = EDGES.map((e, i) => {
    const y = 32 + i * 36;
    const box = edgeGroup.appendChild(svg('rect', { x: 10, y, width: 320, height: 30, rx: 6, class: 'algo-box' }));
    const num = edgeGroup.appendChild(svg('text', { x: 24, y: y + 20, 'text-anchor': 'middle', class: 'algo-text' }, String(i + 1)));
    const name = edgeGroup.appendChild(svgMath(edge(e), { x: 44, y: y + 20 }));
    const verdict = edgeGroup.appendChild(svg('text', { x: 318, y: y + 20, 'text-anchor': 'end' }));
    return { box, num, name, verdict };
  });
  const edgeFoot = edgeGroup.appendChild(svg('text', { x: 12, y: 258 }));

  const subsetGroup = view.appendChild(svg('g', { display: 'none' }));
  const subsetTitle = svgMath(`All 2^${N} = ${2 ** N} subsets, a row per size k`, { x: 12, y: 20, class: 'algo-title' });
  subsetTitle.classList.remove('algo-math'); // the title keeps the figure's font
  subsetGroup.append(subsetTitle);
  const cells = new Map(); // 'bd' -> rect
  for (let k = 0; k <= N; k += 1) {
    const y = 32 + k * 27;
    subsetGroup.append(svgMath(`k = ${k}`, { x: 12, y: y + 15, class: 'algo-text' }));
    [...subsetsOfSize(k)].forEach((S, i) => {
      cells.set(S.join(''), subsetGroup.appendChild(svg('rect', { x: 62 + i * 7.7, y, width: 6.2, height: 20, rx: 1.5, class: 'algo-box' })));
    });
  }
  const subsetFoot = subsetGroup.appendChild(svg('text', { x: 12, y: 258 }));

  function drawEdges(results, now, foot) {
    edgeGroup.removeAttribute('display');
    subsetGroup.setAttribute('display', 'none');
    rows.forEach((row, i) => {
      const r = results[i];
      const off = r ? '' : ' algo-off';
      row.box.setAttribute('class', `algo-box${r?.taken ? ' algo-yes' : ''}${i === now ? ' algo-now' : ''}${off}`);
      row.num.setAttribute('class', `algo-text${off}`);
      row.name.setAttribute('class', `algo-math${r ? ' algo-text' : ' algo-faint'}`);
      row.verdict.textContent = !r ? '' : r.taken ? 'taken into M' : `covered: ${list(r.before)} marked`;
      row.verdict.setAttribute('class', r?.taken ? 'algo-yes' : '');
    });
    edgeFoot.textContent = foot;
  }
  // marks: Map 'bd' -> 'no' | 'yes'; now: key of the subset being tried.
  function drawSubsets(marks, now, foot, rest = false) {
    subsetGroup.removeAttribute('display');
    edgeGroup.setAttribute('display', 'none');
    for (const [key, rect] of cells) {
      const mark = marks.get(key);
      rect.setAttribute('class', `algo-box${mark ? ` algo-${mark}` : ''}${key === now ? ' algo-now' : ''}${rest && !mark ? ' algo-off' : ''}`);
    }
    subsetFoot.textContent = foot;
  }
  return { view, drawEdges, drawSubsets };
}

liveAlgo('vertex-cover', () => {
  const graph = graphView();
  const side = sideView();
  const run = matchingCover();
  const M = run.M.map((i) => EDGES[i]);
  const C = [...run.C].sort();
  const Mtext = `M = {${M.map(edge).join(', ')}}`;

  const problem = html('div');
  const edges = html('p', 'algo-prose');
  edges.append('Edges, in the order they are read: ');
  EDGES.forEach((e, i) => {
    const piece = html('span', 'algo-nowrap');
    piece.append(`${i + 1} `, math(edge(e)), i < M_EDGES - 1 ? ',' : '.');
    edges.append(piece, ' ');
  });
  const ask = html('p', 'algo-prose algo-faint');
  ask.append(math(`n = ${N}`), ' vertices, ', math(`m = ${M_EDGES}`), ' edges. A vertex cover is a set ', math('C'), ' of vertices that contains an end of every edge. Find a small one, and compare it with the smallest.');
  problem.append(edges, ask);

  const matching = {
    name: 'Matching cover',
    intro: 'The algorithm reads each edge once, in the order 1 to 6, and takes an edge into $M$ when both its ends are unmarked, marking them. Press Play or Step.',
    counters: [
      { id: 'steps', label: 'steps', of: `of $n + m = ${N} + ${M_EDGES} = ${N + M_EDGES}$: time $O(n + m)$` },
      { id: 'read', label: 'edges examined', of: `of $m = ${M_EDGES}$, each read once` },
      { id: 'cover', label: '$|C|$', of: '$= 2|M|$, two marks per edge of $M$' },
    ],
    reset() {
      graph.draw({ lines: [[`M = ∅, C = ∅`]] });
      side.drawEdges([], -1, 'Each edge is read once, top to bottom.');
    },
    *steps() {
      let steps = 0;
      for (const v of VERTICES) steps += 1; // unmark every vertex
      graph.draw({ lines: [[`M = ∅, C = ∅`], [`${N} vertices unmarked`, 'algo-faint']] });
      yield { say: `Start: $M = ∅$ and all ${N} vertices unmarked, one step per vertex.`, count: { steps, read: 0, cover: 0 } };
      for (const r of run.reads) {
        steps += 1;
        const [u, v] = EDGES[r.i];
        const state = EDGES.map(([x, y], j) => (r.M.includes(j) ? 'thick' : r.marked.has(x) || r.marked.has(y) ? 'off' : ''));
        if (!r.taken) state[r.i] = 'now';
        const prev = r.i ? run.reads[r.i - 1].marked : new Set();
        const covered = EDGES.map((_, j) => j).filter((j) => j !== r.i && state[j] === 'off' && !EDGES[j].some((x) => prev.has(x)));
        const Mnow = `M = {${r.M.map((j) => edge(EDGES[j])).join(', ')}}`;
        graph.draw({ edges: state, shaded: r.marked, now: new Set([u, v]), lines: [[`${r.M.length ? Mnow : 'M = ∅'}, |C| = ${r.marked.size}`], [`C = ${set([...r.marked].sort())}`]] });
        side.drawEdges(run.reads.slice(0, r.i + 1), r.i, `${r.i + 1} of ${M_EDGES} edges read.`);
        const head = `Edge ${r.i + 1}, $${edge([u, v])}$`;
        const say = r.taken
          ? `${head}: $${u}$ and $${v}$ are both unmarked, so it joins $M$ and both are marked.${covered.length ? ` They also cover edge${covered.length > 1 ? 's' : ''} ${list(covered.map((j) => String(j + 1)))}, now grey.` : ''}`
          : `${head}: ${list(r.before.map((x) => `$${x}$`))} ${r.before.length > 1 ? 'are' : 'is'} marked, so the edge is already covered and is skipped.`;
        yield { say, count: { steps, read: r.i + 1, cover: r.marked.size } };
      }
      graph.draw({ edges: EDGES.map((_, j) => (run.M.includes(j) ? 'thick' : 'off')), shaded: run.C, lines: [[Mtext], [`|C| = 2|M| = 2 · ${M.length} = ${C.length}`, 'algo-yes']] });
      side.drawEdges(run.reads, -1, `All ${M_EDGES} edges read once: ${M.length} taken, ${M_EDGES - M.length} covered.`);
      yield { say: `Every edge has been read once, in ${steps} steps. The marked vertices $C = ${set(C)}$ are the two ends of each of the ${M.length} edges of $M$, so $|C| = 2|M| = ${C.length}$, and $C$ covers every edge.`, count: { steps, read: M_EDGES, cover: C.length }, end: true, best: true };
    },
  };

  const optimum = {
    name: 'Optimum',
    intro: `Brute force tries the subsets of the ${N} vertices by size, smallest first, and stops at the first one that covers every edge: all smaller ones have failed, so it is a smallest cover. For each subset it reads the edges in order, up to the first one it misses. Press Play or Step.`,
    counters: [
      { id: 'tried', label: 'subsets tried', of: `of at most $2^${N} = ${2 ** N}$` },
      { id: 'read', label: 'edges checked', of: `of at most $2^${N} · ${M_EDGES} = ${2 ** N * M_EDGES}$` },
    ],
    reset() {
      graph.draw({ lines: [['S = ?']] });
      side.drawSubsets(new Map(), null, 'Tried left to right, top row first.');
    },
    *steps() {
      const marks = new Map();
      let tried = 0;
      let read = 0;
      let found = null;
      for (let k = 0; k <= N && !found; k += 1) {
        for (const S of subsetsOfSize(k)) {
          tried += 1;
          const inS = new Set(S);
          const state = [];
          let missed = -1;
          for (const [i, [u, v]] of EDGES.entries()) {
            read += 1;
            if (inS.has(u) || inS.has(v)) state[i] = 'yes';
            else { state[i] = 'no'; missed = i; break; }
          }
          const key = S.join('');
          const name = `S = ${set(S)}`;
          if (missed < 0) {
            found = S;
            marks.set(key, 'yes');
            graph.draw({ edges: state, ringed: inS, lines: [[name], [`covers all ${M_EDGES} edges`, 'algo-yes']] });
            side.drawSubsets(marks, key, `Found on try ${tried}; the other ${2 ** N - tried} are never tried.`, true);
            const sizes = Array.from({ length: k }, (_, j) => `${binom(N, j)} of size ${j}`);
            yield { say: `Try ${tried}: $${name}$ covers all ${M_EDGES} edges. Every smaller subset failed (${list(sizes)}), so a smallest cover has ${k} vertices: $OPT = ${k}$.`, count: { tried, read } };
            break;
          }
          marks.set(key, 'no');
          const [u, v] = EDGES[missed];
          graph.draw({ edges: state, ringed: inS, lines: [[name], [`misses edge ${missed + 1}, {${u}, ${v}}`, 'algo-no']] });
          side.drawSubsets(marks, key, `Size ${k}: try ${tried}.`);
          yield { say: `Try ${tried}: $${name}$ misses edge ${missed + 1}, $${edge([u, v])}$, since neither end is in $S$ (${missed + 1} ${missed ? 'edges' : 'edge'} checked).`, count: { tried, read } };
        }
      }
      const OPT = found.length;
      const star = new Set(found);
      // g: each edge of M to an end of it in C*.
      const g = M.map((e) => e.find((x) => star.has(x)));
      const edgesM = EDGES.map((_, j) => (run.M.includes(j) ? 'thick' : ''));
      graph.draw({ edges: edgesM, shaded: run.C, ringed: star, lines: [[`|M| = ${M.length} ≤ OPT = ${OPT}`]], heading: 'M, C and a smallest cover C*' });
      const gText = M.map((e, j) => `$g(${edge(e)}) = ${g[j]}$`);
      yield { say: `The matching cover found $${Mtext}$. Each edge of $M$ has an end in $C^* = ${set(found)}$: ${list(gText)}, all different because edges of $M$ share no end. So $|M| = ${M.length} ≤ OPT = ${OPT}$.`, count: { tried, read } };
      graph.draw({ edges: edgesM, shaded: run.C, ringed: star, lines: [[`|M| = ${M.length} ≤ OPT = ${OPT}`], [`|C| = 2|M| = ${C.length} ≤ 2 · OPT = ${2 * OPT}`, 'algo-yes']], heading: 'M, C and a smallest cover C*' });
      yield { say: `So $|C| = 2|M| = ${C.length} ≤ 2 · OPT = ${2 * OPT}$: the matching cover is ${C.length / OPT === 2 ? 'exactly' : 'within'} twice the smallest here, the most Theorem 1 allows. The matching cover took ${N + M_EDGES} steps; brute force tried ${tried} subsets and checked ${read} edges.`, count: { tried, read }, end: true, best: true };
    },
  };

  return {
    label: 'The matching cover and a smallest vertex cover on a graph with seven vertices and six edges.',
    problem,
    picture: [graph.view, side.view],
    key: [['algo-yes', 'marked, in M, or covered by S'], ['algo-no', 'missed by the subset'], ['algo-now', 'being read; a ring marks a subset']],
    modes: [matching, optimum],
    size: {
      name: 'n',
      min: 2,
      max: 100,
      value: N,
      rows: (n) => [
        { label: 'Matching cover', formula: `n + m = ${n} + ${n - 1}`, count: 2 * n - 1, unit: 'steps' },
        { label: 'Brute force, all subsets', formula: `2^{${n}}`, count: 2n ** BigInt(n), unit: 'subsets' },
      ],
      note: 'With $m = n − 1$ edges, as in this graph (a tree). A step of the matching cover is one vertex unmarked or one edge read; a step of brute force is a whole subset, checked against up to $m$ edges, so its real time is up to $m$ times longer. Smallest first, it stops early when the cover is small, but on the complete graph, where $OPT = n − 1$, it tries $2^n − n$ subsets.',
    },
  };
});
