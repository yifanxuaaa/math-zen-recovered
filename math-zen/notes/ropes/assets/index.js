// The movable version of index.svg.
//
// The rope of "Find your calm. Follow the idea.": six leaves under five
// concatenation nodes, each node showing its weight, the length of its left
// subtree. Click a character to ask for it; Step moves the walk one node down: if
// i is smaller than the weight it goes left, otherwise it goes right and subtracts
// the weight. At the leaf, i is the position inside the leaf's string. Play walks
// the rest; Reset goes back to the root. Nothing moves until a button is pressed or
// a character is clicked, and with reduced motion each step appears at once.
// Without JavaScript the plain picture stays.
//
// The leaves and the shape are those of math-zen/tools/figures/ropes.py.
const NS = 'http://www.w3.org/2000/svg';
const LEAVES = ['Find ', 'your ', 'calm. ', 'Follow ', 'the ', 'idea.'];
const SHAPE = [[[0, 1], 2], [[3, 4], 5]];
const TEXT = LEAVES.join('');
const CW = 14;
const X0 = 26;
const TOP = 50;
const LEAF_Y = 182;
const GAP = 1000; // between steps while playing, ms
const MOVE = 500; // one step down, ms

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
const shown = (c) => (c === ' ' ? '·' : c);

// the tree with positions, weights and lengths
function build() {
  const starts = [];
  let at = 0;
  for (const s of LEAVES) { starts.push(at); at += s.length; }
  const nodes = [];
  const walk = (t, d) => {
    if (typeof t === 'number') {
      const a = starts[t];
      const node = { leaf: t, a, len: LEAVES[t].length, x: X0 + CW * (a + LEAVES[t].length / 2), y: LEAF_Y, top: LEAF_Y };
      nodes.push(node);
      return node;
    }
    const left = walk(t[0], d + 1);
    const right = walk(t[1], d + 1);
    const node = { left, right, weight: left.len, len: left.len + right.len, x: (left.x + right.x) / 2, y: TOP + 44 * d, top: TOP + 44 * d - 13 };
    nodes.push(node);
    return node;
  };
  return { root: walk(SHAPE, 0), nodes };
}

function mount(img) {
  const { root, nodes } = build();
  const figure = html('figure', 'live live-wide');
  const view = svg('svg', { viewBox: '0 0 500 236', role: 'img', 'aria-label': `A rope of the text “${TEXT}”: six leaves under five concatenation nodes with their weights. Indexing a character walks from the root, going left when the index is below the weight and right, minus the weight, otherwise.` });
  const edges = svg('g');
  const marks = svg('g');
  view.append(edges, marks);
  const edgeOf = new Map();
  for (const n of nodes) {
    if (n.leaf != null) continue;
    for (const c of [n.left, n.right]) {
      const line = svg('line', { x1: n.x, y1: n.y + 13, x2: c.x, y2: c.leaf != null ? c.y : c.y - 13 });
      edges.append(line);
      edgeOf.set(c, line);
    }
  }
  const circles = new Map();
  for (const n of nodes) {
    if (n.leaf != null) {
      const rect = svg('rect', { x: X0 + CW * n.a, y: LEAF_Y, width: CW * n.len, height: 24, rx: 3 });
      marks.append(rect);
      circles.set(n, rect);
    } else {
      const c = svg('circle', { cx: n.x, cy: n.y, r: 13 });
      marks.append(c, svg('text', { x: n.x, y: n.y + 4.5, 'text-anchor': 'middle', style: 'font-size: 12px; font-weight: 600; fill: var(--color-ink)' }, String(n.weight)));
      circles.set(n, c);
    }
  }
  const cells = [...TEXT].map((ch, j) => {
    const g = svg('g', { style: 'cursor: pointer' });
    const bg = svg('rect', { x: X0 + CW * j + 1, y: LEAF_Y + 3, width: CW - 2, height: 18, rx: 2, style: 'fill: transparent; stroke: none' });
    const t = svg('text', { x: X0 + CW * j + CW / 2, y: LEAF_Y + 16.5, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 13px' }, shown(ch));
    g.append(bg, t);
    view.append(g);
    return { g, bg, t };
  });
  for (let j = 0; j <= TEXT.length; j += 4) view.append(svg('text', { x: X0 + CW * j, y: LEAF_Y + 40, 'text-anchor': 'middle', style: 'font-size: 10px' }, String(j)));
  const dot = svg('circle', { r: 5, style: 'fill: var(--color-plot-goal); stroke: var(--color-figure); stroke-width: 1.5' });
  const tag = svg('text', { style: 'font-size: 12px; font-weight: 600; fill: var(--color-plot-goal); paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px' });
  view.append(dot, tag);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'the walk from the root'], ['live-rule', 'the character asked for']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');
  const hint = html('span', null, 'Click a character to ask for it.');
  hint.style.color = 'var(--color-muted)';
  controls.append(hint);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const askOut = stat('index asked');
  const iOut = stat('i at this node');
  const visitOut = stat('nodes visited');
  const charOut = stat('character');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let ask = 20;
  let path = [];
  let progress = 1;
  let playing = false;
  let timer = 0;
  let frame = 0;

  // the whole walk for the index asked: nodes and the i at each
  function walkFor(i) {
    const out = [{ node: root, i, note: null }];
    let n = root;
    while (n.leaf == null) {
      if (i < n.weight) { out[out.length - 1].note = `${i} < ${n.weight}: go left`; n = n.left; } else { out[out.length - 1].note = `${i} ≥ ${n.weight}: go right, i = ${i} − ${n.weight} = ${i - n.weight}`; i -= n.weight; n = n.right; }
      out.push({ node: n, i, note: null });
    }
    return out;
  }
  let walk = walkFor(ask);

  function draw() {
    const k = path.length; // steps taken
    const here = walk[Math.min(k, walk.length - 1)];
    const on = new Set(walk.slice(1, k + 1).map((s) => s.node));
    for (const [c, line] of edgeOf) {
      const lit = on.has(c);
      line.style.stroke = lit ? 'var(--color-plot-goal)' : 'var(--color-muted)';
      line.style.strokeWidth = lit ? '2' : '1.2';
    }
    for (const [n, el] of circles) {
      const visited = walk.slice(0, k + 1).some((s) => s.node === n);
      el.style.fill = n.leaf != null ? 'var(--color-figure)' : visited ? 'color-mix(in oklab, var(--color-plot-goal) 14%, var(--color-figure))' : 'var(--color-figure)';
      el.style.stroke = visited ? 'var(--color-plot-goal)' : 'var(--color-ink)';
      el.style.strokeWidth = visited ? '1.8' : '1.2';
    }
    cells.forEach((c, j) => {
      const hit = j === ask;
      const done = hit && k >= walk.length - 1 && progress >= 1;
      c.bg.style.fill = hit ? `var(--color-plot-${done ? 'rule' : 'blush'})` : 'transparent';
      c.bg.style.fillOpacity = hit ? (done ? '0.3' : '0.9') : '0';
      c.t.style.fill = hit ? 'var(--color-plot-rule)' : 'var(--color-ink)';
      c.t.style.fontWeight = hit ? '700' : '400';
    });
    // the marker travels from the previous node to the current one
    const from = walk[Math.max(0, Math.min(k, walk.length - 1) - (progress < 1 ? 1 : 0))].node;
    const to = here.node;
    const ease = progress < 1 ? 1 - (1 - progress) ** 3 : 1;
    const fy = from.leaf != null ? from.y - 6 : from.y - 18;
    const ty = to.leaf != null ? to.y - 6 : to.y - 18;
    const x = from.x + (to.x - from.x) * ease;
    const y = fy + (ty - fy) * ease;
    dot.setAttribute('cx', String(x));
    dot.setAttribute('cy', String(y));
    tag.setAttribute('x', String(x + 9));
    tag.setAttribute('y', String(y - 6));
    tag.textContent = `i = ${here.i}`;

    askOut.textContent = String(ask);
    iOut.textContent = String(here.i);
    visitOut.textContent = String(Math.min(k, walk.length - 1) + 1);
    const atLeaf = k >= walk.length - 1;
    charOut.textContent = atLeaf ? `“${shown(LEAVES[to.leaf][here.i])}”` : '—';

    let text;
    if (k === 0) text = `index(${ask}): start at the root with i = ${ask}. Its weight ${root.weight} is the length of its left subtree. ${walk[0].note}. Press Step.`;
    else if (!atLeaf) text = `At the node of weight ${to.weight}, i = ${here.i}: ${here.note}.`;
    else text = `At the leaf “${LEAVES[to.leaf]}”, i = ${here.i}: the character is “${shown(LEAVES[to.leaf][here.i])}”, character ${ask} of the text. The walk visited ${walk.length} nodes, one per level, and never looked at the other leaves.`;
    if (say.textContent !== text) say.textContent = text;
    step.disabled = atLeaf && progress >= 1;
  }

  function finish() { cancelAnimationFrame(frame); progress = 1; }
  function advance() {
    finish();
    if (path.length >= walk.length - 1) return false;
    path.push(walk[path.length + 1]);
    if (still.matches) { draw(); return true; }
    progress = 0;
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      progress = Math.min(1, (now - start) / MOVE);
      draw();
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance()) { stop(); draw(); return; }
    if (path.length >= walk.length - 1) { timer = setTimeout(() => { stop(); draw(); }, MOVE); return; }
    timer = setTimeout(next, GAP);
  }
  function restart() { stop(); finish(); path = []; draw(); }

  step.addEventListener('click', () => { stop(); advance(); draw(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); finish(); draw(); return; }
    finish();
    if (path.length >= walk.length - 1) path = [];
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, path.length ? 0 : 300);
  });
  reset.addEventListener('click', restart);
  cells.forEach((c, j) => c.g.addEventListener('click', () => { ask = j; walk = walkFor(j); restart(); }));

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="index"]')) mount(img);
