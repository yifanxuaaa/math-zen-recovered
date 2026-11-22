// The moving version of mst-doubling.svg: metric TSP on the chapter's eight
// cities, three ways.
//
// The cities and the weights are those of the figure script
// (tools/figures/coping-with-np-hardness.py): points in the plane, w the
// straight-line distance, which is metric.
//
//   Brute force  tries every distinct tour: r is fixed as the start and a tour
//                and its reverse count once, so (n − 1)!/2 = 2,520 tours. The
//                first ten are shown one per step; later steps evaluate 10, then
//                100 tours at a time, and say so. Every tour counted is a tour
//                whose length was really added up.
//   Tree tour    the chapter's algorithm: Prim's algorithm from r (O(n²): each
//                round reads the distances from the newest tree city), the walk
//                W around the tree, then the tour H of first visits, with the
//                triangle inequality of each shortcut in real numbers.
//   Compare      H against the cheapest tour H*, and the proof's chain
//                w(T) ≤ OPT, w(W) = 2 w(T), w(H) ≤ w(W), with this instance's
//                numbers.
//
// Every length, count and ratio shown is computed here, not typed in. Without
// JavaScript the plain picture stays.
import { liveAlgo, html, svg, math, svgMath, formatCount } from '../../../assets/algo-kit.js';

const CITIES = [['r', 0, 0], ['a', 1.3, 0.5], ['b', 2.5, 0], ['c', 1.4, 1.7], ['d', 0.3, 2.5], ['e', 2.6, 2.6], ['f', 3.4, 1.3], ['g', -0.8, 1.3]];
const NAMES = CITIES.map(([v]) => v);
const AT = Object.fromEntries(CITIES.map(([v, x, y]) => [v, [x, y]]));
const ROOT = 'r';
const OTHERS = NAMES.filter((v) => v !== ROOT).sort(); // a … g
const N = NAMES.length; // 8
const TIE = 1e-9;

const w = (u, v) => Math.hypot(AT[u][0] - AT[v][0], AT[u][1] - AT[v][1]);
const f2 = (x) => x.toFixed(2);
const fact = (k) => { let p = 1n; for (let i = 2n; i <= BigInt(k); i += 1n) p *= i; return p; };
const TOURS = Number(fact(N - 1) / 2n); // 2,520
const PRIM_READS = (N * (N - 1)) / 2; // 28
const WALK = 2 * (N - 1); // 14
const show = (cities) => cities.join(' '); // r a b … as a formula, letters italic
const edge = (u, v) => `$${u}${v}$`;

// ------------------------------------------------------------ brute force
// The tours in a fixed order: r first, then the other cities in every order
// (lexicographic), keeping an order only when its first city comes before its
// last, so that each tour is met once and its reverse never. Each tour is
// returned closed, ending at r again.
function* allTours() {
  const idx = OTHERS.map((_, i) => i);
  const k = idx.length;
  for (;;) {
    if (idx[0] < idx[k - 1]) yield [ROOT, ...idx.map((i) => OTHERS[i]), ROOT];
    let i = k - 2;
    while (i >= 0 && idx[i] > idx[i + 1]) i -= 1;
    if (i < 0) return;
    let j = k - 1;
    while (idx[j] < idx[i]) j -= 1;
    [idx[i], idx[j]] = [idx[j], idx[i]];
    for (let a = i + 1, b = k - 1; a < b; a += 1, b -= 1) [idx[a], idx[b]] = [idx[b], idx[a]];
  }
}
// The length of a closed tour, and the number of distances added for it.
const tourLength = (t) => {
  let sum = 0;
  for (let i = 0; i + 1 < t.length; i += 1) sum += w(t[i], t[i + 1]);
  return sum;
};
// The cheapest tour, by trying all of them (used by Compare).
function cheapest() {
  let best = null;
  let tried = 0;
  for (const t of allTours()) {
    tried += 1;
    const length = tourLength(t);
    if (!best || length < best.length) best = { tour: t, length, index: tried };
  }
  return { ...best, tried };
}

// ------------------------------------------------------------ tree tour
// Prim's algorithm in its O(n²) form. key[v] is the distance from v to the
// nearest tree city (via[v]). Each round reads the distances from the newest
// tree city to every city outside the tree, updates the keys, and adds the
// outside city with the smallest key; a tie goes to the city first in the
// alphabet. The rounds read n − 1, n − 2, …, 1 distances: n(n − 1)/2 in all.
function prim() {
  const inTree = new Set([ROOT]);
  const key = {};
  const via = {};
  const parent = {};
  const rounds = [];
  let newest = ROOT;
  let reads = 0;
  while (inTree.size < N) {
    const outside = OTHERS.filter((v) => !inTree.has(v));
    for (const v of outside) {
      reads += 1;
      const d = w(newest, v);
      if (key[v] === undefined || d < key[v] - TIE) { key[v] = d; via[v] = newest; }
    }
    let pick = outside[0];
    for (const v of outside) if (key[v] < key[pick] - TIE) pick = v;
    const tie = outside.find((v) => v !== pick && Math.abs(key[v] - key[pick]) < TIE) ?? null;
    rounds.push({ from: newest, read: outside.length, reads, pick, via: via[pick], weight: key[pick], tie, tieVia: tie && via[tie] });
    parent[pick] = via[pick];
    inTree.add(pick);
    newest = pick;
  }
  return { parent, rounds, reads, weight: rounds.reduce((s, r) => s + r.weight, 0) };
}

// The walk W(r): each city, then for each child in turn the child's walk and
// the city again. Children are taken counter-clockwise from the direction of
// the parent, as in the figure script, so the walk reads as one loop.
function walkAround(parent) {
  const kids = Object.fromEntries(NAMES.map((v) => [v, []]));
  for (const [v, u] of Object.entries(parent)) kids[u].push(v);
  const angle = (u, v) => Math.atan2(AT[v][1] - AT[u][1], AT[v][0] - AT[u][0]);
  for (const u of NAMES) {
    const base = u in parent ? angle(u, parent[u]) : -Math.PI / 2;
    const turn = (v) => (((angle(u, v) - base) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    kids[u].sort((p, q) => turn(p) - turn(q));
  }
  const walk = [];
  const go = (v) => { walk.push(v); for (const c of kids[v]) { go(c); walk.push(v); } };
  go(ROOT);
  return walk;
}

// The tour of first visits, piece by piece: piece i runs in the walk from the
// i-th first visit to the next one (the last piece ends at r, position L).
function shortcut(walk) {
  const seen = new Set();
  const firsts = [];
  walk.forEach((v, i) => { if (!seen.has(v)) { seen.add(v); firsts.push(i); } });
  firsts.push(walk.length - 1);
  const pieces = [];
  for (let i = 0; i + 1 < firsts.length; i += 1) {
    const [p, q] = [firsts[i], firsts[i + 1]];
    const path = walk.slice(p, q + 1);
    pieces.push({ from: walk[p], to: walk[q], path, end: q, direct: w(walk[p], walk[q]), around: tourLength(path) });
  }
  return { tour: [...firsts.slice(0, -1).map((i) => walk[i]), ROOT], pieces };
}

const isTreeEdge = (parent, u, v) => parent[v] === u || parent[u] === v;

// ------------------------------------------------------------ the picture
// One map of the cities. draw() takes the lines to show (each [u, v, class,
// dashed]), walk arrows ([u, v, class]), cities to ring, and up to four
// footer lines ([text, class]).
const VIEW_W = 340;
const VIEW_H = 330;
const S = 66;
const X = (v) => 34 + (AT[v][0] + 0.8) * S;
const Y = (v) => 48 + (2.6 - AT[v][1]) * S;
const LABEL = { r: [10, 14], a: [4, -10], b: [8, 15], c: [-14, -8], d: [8, -8], e: [-15, -6], f: [10, 4], g: [-6, -11] };

function mapView(label) {
  const view = svg('svg', { viewBox: `0 0 ${VIEW_W} ${VIEW_H}`, role: 'img', 'aria-label': label });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'algo-title' }));
  const lines = view.appendChild(svg('g'));
  const rings = view.appendChild(svg('g'));
  const dots = view.appendChild(svg('g'));
  for (const v of NAMES) {
    dots.append(svg('circle', { cx: X(v), cy: Y(v), r: v === ROOT ? 6 : 5, class: v === ROOT ? 'live-mark is-max' : 'live-mark' }));
    const [dx, dy] = LABEL[v];
    dots.append(svgMath(v, { x: X(v) + dx, y: Y(v) + dy, 'text-anchor': 'middle', class: 'algo-text' }));
  }
  const foot = view.appendChild(svg('g'));

  function line(u, v, cls, dashed) {
    const l = svg('line', { x1: X(u), y1: Y(u), x2: X(v), y2: Y(v), class: cls, 'stroke-linecap': 'round' });
    if (dashed) l.setAttribute('stroke-dasharray', '6 4');
    lines.append(l);
  }
  // A step of the walk, drawn on its right-hand side so the two passes of a
  // tree edge sit apart, with a chevron in the middle.
  function arrow(u, v, cls) {
    let [x1, y1, x2, y2] = [X(u), Y(u), X(v), Y(v)];
    const L = Math.hypot(x2 - x1, y2 - y1);
    const [dx, dy] = [(x2 - x1) / L, (y2 - y1) / L];
    const [nx, ny] = [-dy, dx];
    const o = 4.5;
    const sh = 8;
    [x1, y1, x2, y2] = [x1 + o * nx + sh * dx, y1 + o * ny + sh * dy, x2 + o * nx - sh * dx, y2 + o * ny - sh * dy];
    const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
    lines.append(svg('line', { x1, y1, x2, y2, class: cls, 'stroke-linecap': 'round' }));
    const head = [[mx - 4 * dx + 3.5 * nx, my - 4 * dy + 3.5 * ny], [mx + 3 * dx, my + 3 * dy], [mx - 4 * dx - 3.5 * nx, my - 4 * dy - 3.5 * ny]];
    lines.append(svg('polyline', { points: head.map((p) => p.map((c) => c.toFixed(1)).join(',')).join(' '), class: cls, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  }

  function draw({ heading = '', edges = [], arrows = [], ring = [], footer = [] }) {
    title.textContent = heading;
    lines.replaceChildren();
    rings.replaceChildren();
    foot.replaceChildren();
    for (const [u, v, cls, dashed] of edges) line(u, v, cls, dashed);
    for (const [u, v, cls] of arrows) arrow(u, v, cls);
    for (const v of ring) rings.append(svg('circle', { cx: X(v), cy: Y(v), r: 10, class: 'algo-edge algo-now' }));
    footer.forEach(([text, cls], i) => {
      const at = { x: 12, y: 258 + i * 21 };
      foot.append(cls === 'algo-faint' ? svg('text', { ...at, class: cls }, text) : svgMath(text, { ...at, class: cls || 'algo-text' }, { words: true }));
    });
  }
  return { view, draw };
}

const TREE = 'live-stroke live-rule';
const FAINT = 'algo-edge';
const NOW = 'live-stroke live-ink';
const TOUR = 'live-stroke live-goal';
const TRIED = 'live-stroke live-ink live-thin';
const WALKED = 'live-stroke live-rule live-thin';
const closed = (t) => t.slice(0, -1).map((u, i) => [u, t[i + 1]]);

liveAlgo('mst-doubling', () => {
  const left = mapView('A map of the eight cities: the tour being tried, or the tree and the walk around it, or the tree tour.');
  const right = mapView('A map of the eight cities: the cheapest tour so far, or the tour of first visits, or the cheapest tour.');

  // Everything Compare shows, computed once by the same functions the other
  // two modes step through.
  const opt = cheapest();
  const mst = prim();
  const walk = walkAround(mst.parent);
  const cut = shortcut(walk);
  const wT = mst.weight;
  const wW = tourLength(walk);
  const wH = tourLength(cut.tour);
  const treeSteps = mst.reads + (walk.length - 1) + cut.pieces.at(-1).end;
  const treeEdges = Object.entries(mst.parent).map(([v, u]) => [u, v]);
  const optEdges = closed(opt.tour);
  const dropped = optEdges.reduce((a, b) => (w(...b) > w(...a) ? b : a));

  const problem = html('div');
  const what = html('p', 'algo-prose');
  const wuv = html('span', 'algo-nowrap'); wuv.append(math('w(u, v)'));
  what.append(`${N} cities in the plane; the weight `, wuv, ' is the straight-line distance, which is metric. Find a cheapest tour: a cycle through all of them, each once.');
  const where = html('p', 'algo-prose algo-faint');
  CITIES.forEach(([v, x, y], i) => {
    const piece = html('span', 'algo-nowrap');
    piece.append(math(`${v} = (${x}, ${y})`), i < N - 1 ? ',' : '.');
    where.append(piece, ' ');
  });
  problem.append(what, where);

  // ---------------------------------------------------------- Brute force
  const brute = {
    name: 'Brute force',
    intro: `Brute force fixes the start $r$ and tries the other ${N - 1} cities in every order. A tour and its reverse are the same tour, so it keeps only orders whose first city comes before the last in the alphabet: $(n − 1)!/2 = ${formatCount(TOURS)}$ tours. Press Play or Step.`,
    counters: [
      { id: 'tours', label: 'tours tried', of: `of $(n − 1)!/2 = 7!/2 = ${formatCount(TOURS)}$` },
      { id: 'adds', label: 'distances added', of: `of $n · (n − 1)!/2 = ${formatCount(TOURS * N)}$, $n = ${N}$ per tour` },
    ],
    reset() {
      left.draw({ heading: 'Tour being tried', footer: [['none yet', 'algo-faint']] });
      right.draw({ heading: 'Cheapest so far', footer: [['none yet', 'algo-faint']] });
    },
    *steps() {
      let tried = 0;
      let adds = 0;
      let best = null;
      const it = allTours();
      for (;;) {
        const size = tried < 10 ? 1 : tried < 100 ? 10 : 100;
        const first = tried + 1;
        let last = null;
        let improved = false;
        for (let k = 0; k < size; k += 1) {
          const next = it.next();
          if (next.done) break;
          const t = next.value;
          const length = tourLength(t);
          tried += 1;
          adds += t.length - 1;
          last = { tour: t, length, index: tried };
          if (!best || length < best.length) { best = last; improved = true; }
        }
        if (!last) break;
        const done = tried === TOURS;
        left.draw({
          heading: size === 1 ? `Tour ${tried} being tried` : `Tours ${formatCount(first)} to ${formatCount(tried)}: the last`,
          edges: closed(last.tour).map(([u, v]) => [u, v, TRIED]),
          footer: [[`tour ${formatCount(tried)}: ${show(last.tour)}`], [`length ${f2(last.length)}`]],
        });
        right.draw({
          heading: done ? 'Cheapest of all: H*' : 'Cheapest so far',
          edges: closed(best.tour).map(([u, v]) => [u, v, TOUR]),
          footer: [[`tour ${best.index}: ${show(best.tour)}`], [`length ${f2(best.length)}`, done ? 'algo-yes' : '']],
        });
        const news = improved ? (size === 1 ? ' New cheapest so far.' : ` A new cheapest was found among them: tour ${best.index}, ${f2(best.length)}.`) : ` Cheapest so far: tour ${best.index}, ${f2(best.length)}.`;
        const what = size === 1
          ? `Tour ${tried}: $${show(last.tour)}$, length ${f2(last.length)} (${last.tour.length - 1} distances added).`
          : `Tours ${formatCount(first)} to ${formatCount(tried)} evaluated in this one step: ${tried - first + 1} tours, each added up in full; the map shows only the last.`;
        if (done) {
          yield { say: `${what} All ${formatCount(TOURS)} tours are tried: the cheapest is $H^* = ${show(best.tour)}$, $OPT = ${f2(best.length)}$, first met at tour ${best.index}.`, count: { tours: tried, adds }, end: true, best: true };
          return;
        }
        yield { say: `${what}${news}`, count: { tours: tried, adds } };
      }
    },
  };

  // ---------------------------------------------------------- Tree tour
  const treeTour = {
    name: 'Tree tour',
    intro: `The chapter's tree tour (MST doubling): 1. Prim's algorithm grows a minimum spanning tree $T$ from $r$; 2. walk around $T$; 3. keep the first visit to each city. Press Play or Step.`,
    counters: [
      { id: 'reads', label: 'distances read by Prim', of: `of $n(n − 1)/2 = ${PRIM_READS}$` },
      { id: 'walk', label: 'walk steps', of: `of $2(n − 1) = ${WALK}$` },
      { id: 'pos', label: 'walk positions read for shortcuts', of: `of $2(n − 1) = ${WALK}$, after the start city` },
    ],
    reset() {
      left.draw({ heading: '1. Tree T, grown by Prim', ring: [ROOT], footer: [['tree: r only', 'algo-faint']] });
      right.draw({ heading: '3. Tour H of first visits', footer: [['comes after the walk', 'algo-faint']] });
    },
    *steps() {
      const tree = [];
      const inTree = [ROOT];
      let weight = 0;
      // 1. Prim, one round per step.
      for (const [k, round] of mst.rounds.entries()) {
        const { from, read, reads, pick, via, tie, tieVia } = round;
        tree.push([via, pick]);
        inTree.push(pick);
        weight += round.weight;
        left.draw({
          heading: '1. Tree T, grown by Prim',
          edges: tree.map(([u, v], i) => [u, v, i === k ? NOW : TREE]),
          ring: [pick],
          footer: [[`tree: ${show(inTree)}`], [`w(T) = ${f2(weight)}`, k === N - 2 ? 'algo-yes' : '']],
        });
        const readText = read === 1 ? `Read the distance from $${from}$ to $${pick}$, the one city left outside the tree` : `Read the ${read} distances from $${from}$ to the cities outside the tree`;
        const nearest = read === 1 ? `$${pick}$ is still closest to $${via}$, at ${f2(round.weight)}` : via === from ? `the closest outside city is $${pick}$, at ${f2(round.weight)} from $${from}$` : `the closest outside city is $${pick}$, still at ${f2(round.weight)} from $${via}$`;
        const tieText = tie ? ` It ties with $${tie}$, at ${f2(round.weight)} from $${tieVia}$; the tie goes to $${pick}$, first in the alphabet, and either choice gives the same tree.` : '';
        const doneText = k === N - 2 ? ` The tree spans all ${N} cities: $w(T) = ${f2(weight)}$, after ${reads} distances read.` : '';
        yield { say: `Prim, round ${k + 1}: ${readText}; ${nearest}. Add edge ${edge(via, pick)}.${tieText}${doneText}`, count: { reads, walk: 0, pos: 0 } };
      }
      // 2. The walk, one step at a time.
      const passes = {};
      let walked = 0;
      for (let i = 1; i < walk.length; i += 1) {
        const [u, v] = [walk[i - 1], walk[i]];
        walked += w(u, v);
        const down = mst.parent[v] === u;
        const [up, low] = down ? [u, v] : [v, u]; // the tree edge, parent first
        const key = up + low;
        passes[key] = (passes[key] ?? 0) + 1;
        const last = i === walk.length - 1;
        left.draw({
          heading: '2. Walk W around T',
          edges: treeEdges.map(([p, q]) => [p, q, FAINT]),
          arrows: walk.slice(1, i + 1).map((x, j) => [walk[j], x, j === i - 1 ? NOW : WALKED]),
          ring: [v],
          footer: [[`W: ${show(walk.slice(0, i + 1))}`], [`w(W) = ${f2(walked)}`, last ? 'algo-yes' : ''], ...(last ? [[`= 2 · w(T) = 2 · ${f2(wT)}`, 'algo-yes']] : [])],
        });
        const how = down ? `down into $${v}$, a child of $${u}$` : `back up to $${v}$, the parent of $${u}$`;
        const times = passes[key] === 1 ? 'first' : 'second';
        const end = last ? ` The walk is closed: every tree edge was travelled twice, so $w(W) = 2 · ${f2(wT)} = ${f2(wW)}$.` : '';
        yield { say: `Walk step ${i}: $${u} → ${v}$, ${how} (${f2(w(u, v))}), the ${times} pass over ${edge(up, low)}.${end}`, count: { reads: mst.reads, walk: i, pos: 0 } };
      }
      // 3. Shortcuts, one tour edge per step.
      const made = [];
      for (const [k, piece] of cut.pieces.entries()) {
        const { from, to, path, end, direct, around } = piece;
        made.push([from, to, !isTreeEdge(mst.parent, from, to)]);
        const last = k === cut.pieces.length - 1;
        const sofar = made.reduce((s, [u, v]) => s + w(u, v), 0);
        left.draw({
          heading: '2. Walk W around T',
          edges: treeEdges.map(([p, q]) => [p, q, FAINT]),
          arrows: walk.slice(1).map((x, j) => [walk[j], x, j < end && j >= end - (path.length - 1) ? NOW : WALKED]),
          footer: [[`W: ${show(walk)}`], [`w(W) = ${f2(wW)}`]],
        });
        right.draw({
          heading: '3. Tour H of first visits',
          edges: [...treeEdges.map(([p, q]) => [p, q, FAINT]), ...made.map(([u, v, dashed], i) => [u, v, i === k ? NOW : TOUR, dashed])],
          ring: [to],
          footer: [[`H: ${show(cut.tour.slice(0, k + 2))}`], [`w(H) = ${f2(sofar)}`, last ? 'algo-yes' : ''], ...(last ? [[`≤ w(W) = ${f2(wW)}`, 'algo-yes']] : [])],
        });
        const skipped = path.slice(1, -1);
        let text;
        if (!skipped.length) {
          text = last ? `Back to the start: $${from} → ${to}$ closes the tour, a tree edge (${f2(direct)}).` : `$${to}$ is new: $H$ takes the walk's own step $${from} → ${to}$, a tree edge (${f2(direct)}).`;
        } else {
          const where = last ? `to close the tour at $${to}$` : `to the new city $${to}$`;
          const which = skipped.map((x) => `$${x}$`);
          const names = which.length === 1 ? which[0] : `${which.slice(0, -1).join(', ')} and ${which.at(-1)}`;
          text = `The walk goes $${path.join(' → ')}$ ${where}, but ${names} ${skipped.length === 1 ? 'is' : 'are'} already visited: shortcut $${from} → ${to}$, ${f2(direct)} ≤ ${path.slice(1).map((x, j) => f2(w(path[j], x))).join(' + ')} = ${f2(around)} by the triangle inequality.`;
        }
        const close = last ? ` Tour $H = ${show(cut.tour)}$: $w(H) = ${f2(wH)} ≤ w(W) = ${f2(wW)} = 2 · w(T)$.` : '';
        yield { say: `${text}${close}`, count: { reads: mst.reads, walk: WALK, pos: end }, end: last, best: last };
      }
    },
  };

  // ---------------------------------------------------------- Compare
  const chain = [
    `w(T) = ${f2(wT)} ≤ OPT = ${f2(opt.length)}`,
    `w(W) = 2 · w(T) = ${f2(wW)}`,
    `w(H) = ${f2(wH)} ≤ w(W) = ${f2(wW)}`,
    `w(H)/OPT = ${f2(wH)}/${f2(opt.length)} = ${f2(wH / opt.length)} ≤ 2`,
  ];
  const chainLines = (k) => chain.slice(0, k).map((t, i) => [t, i === k - 1 ? 'algo-yes' : '']);
  const hEdges = (cls) => closed(cut.tour).map(([u, v]) => [u, v, cls, !isTreeEdge(mst.parent, u, v)]);
  const optFoot = [[`H* = ${show(opt.tour)}`], [`OPT = ${f2(opt.length)}`], [`all ${formatCount(opt.tried)} tours tried`, 'algo-faint']];
  const compare = {
    name: 'Compare',
    intro: `The tree tour $H$ beside the cheapest tour $H^*$, found by trying all ${formatCount(opt.tried)} tours, then the proof's chain with this instance's numbers. Press Play or Step.`,
    counters: [
      { id: 'tours', label: 'tours tried to find OPT (Brute force)', of: `all $(n − 1)!/2 = ${formatCount(TOURS)}$` },
      { id: 'steps', label: 'steps of the tree tour (Tree tour)', of: `all $n(n − 1)/2 + 4(n − 1) = ${PRIM_READS + 2 * WALK}$: distances read, walk steps, positions read` },
    ],
    reset() {
      left.draw({ heading: 'Tree tour H', edges: hEdges(TOUR), footer: [[`H = ${show(cut.tour)}`], [`w(H) = ${f2(wH)}`]] });
      right.draw({ heading: 'Cheapest tour H*', edges: optEdges.map(([u, v]) => [u, v, TOUR]), footer: optFoot });
      return { count: { tours: opt.tried, steps: treeSteps } };
    },
    *steps() {
      const count = { tours: opt.tried, steps: treeSteps };
      left.draw({ heading: 'Tree tour H', edges: hEdges(TOUR), footer: [[`H = ${show(cut.tour)}`], [`w(H) = ${f2(wH)}`], [`OPT = ${f2(opt.length)}`]] });
      yield { say: `The tree tour costs $w(H) = ${f2(wH)}$; the cheapest tour costs $OPT = ${f2(opt.length)}$. Dashed: the shortcuts of $H$. Why can $H$ never cost more than $2 · OPT$?`, count };

      const path = optEdges.filter((e) => e !== dropped);
      const wP = opt.length - w(...dropped);
      left.draw({ heading: 'Tree T', edges: treeEdges.map(([u, v]) => [u, v, TREE]), footer: chainLines(1) });
      right.draw({ heading: `H* without its edge ${dropped.join('')}`, edges: [...path.map(([u, v]) => [u, v, TOUR]), [...dropped, FAINT, true]], footer: [[`path P: ${f2(wP)}`], [`OPT = ${f2(opt.length)}`], [`all ${formatCount(opt.tried)} tours tried`, 'algo-faint']] });
      yield { say: `MST ≤ OPT: drop an edge of $H^*$, here its longest, ${edge(...dropped)} (${f2(w(...dropped))}), and a path $P$ through all ${N} cities is left, a spanning tree of ${f2(wP)}. $T$ is the lightest spanning tree, so $w(T) = ${f2(wT)} ≤ w(P) = ${f2(wP)} ≤ OPT = ${f2(opt.length)}$.`, count };

      left.draw({ heading: 'Walk W around T', edges: treeEdges.map(([u, v]) => [u, v, FAINT]), arrows: walk.slice(1).map((x, j) => [walk[j], x, WALKED]), footer: chainLines(2) });
      right.draw({ heading: 'Cheapest tour H*', edges: optEdges.map(([u, v]) => [u, v, TOUR]), footer: optFoot });
      yield { say: `Walk = 2 · MST: $W$ travels each of the ${N - 1} edges of $T$ twice, once each way: $w(W) = 2 · ${f2(wT)} = ${f2(wW)}$.`, count };

      left.draw({ heading: 'Tour H: skip repeats', edges: [...treeEdges.map(([u, v]) => [u, v, FAINT]), ...hEdges(TOUR)], footer: chainLines(3) });
      const shortcuts = cut.pieces.filter((p) => p.path.length > 2);
      yield { say: `Shortcut ≤ walk: each of the ${shortcuts.length} shortcuts (dashed) replaces a piece of the walk and, by the triangle inequality, is no longer; together they save ${f2(wW - wH)}. So $w(H) = ${f2(wH)} ≤ w(W) = ${f2(wW)}$.`, count };

      left.draw({ heading: 'Tree tour H', edges: hEdges(TOUR), footer: chainLines(4) });
      yield { say: `Chained: $w(H) = ${f2(wH)} ≤ w(W) = 2 · w(T) = ${f2(wW)} ≤ 2 · OPT = ${f2(2 * opt.length)}$. The guarantee is a factor 2; on these cities $H$ is ${f2(wH / opt.length)} times the optimum.`, count, end: true, best: true };
    },
  };

  return {
    label: `TSP on ${N} cities three ways: brute force over all tours, the tree tour by doubling a minimum spanning tree, and a comparison of the two.`,
    problem,
    picture: [left.view, right.view],
    key: [['live-ink', 'being looked at'], ['live-rule', 'tree T, walk W'], ['live-goal', 'tour'], ['live-goal live-dash', 'shortcut']],
    modes: [brute, treeTour, compare],
    size: {
      name: 'n',
      min: 3,
      max: 60,
      value: N,
      rows: (n) => [
        { label: 'Brute force', formula: '(n − 1)!/2', count: fact(n - 1) / 2n, unit: n === 3 ? 'tour' : 'tours' },
        { label: 'Tree tour', formula: 'n(n − 1)/2 + 4(n − 1)', count: (n * (n - 1)) / 2 + 4 * (n - 1), unit: 'steps' },
      ],
      note: 'A tree-tour step is one distance read by Prim, one step of the walk or one walk position read for the shortcuts, as counted above. A brute-force step here is a whole tour, which really costs $n$ additions, so its true time is $n$ times longer still. The map stays at $n = 8$.',
    },
  };
});
