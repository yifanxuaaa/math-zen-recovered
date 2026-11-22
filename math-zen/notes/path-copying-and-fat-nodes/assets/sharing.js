// The movable version of sharing.svg.
//
// Path copying on a binary search tree, one move at a time. Version 0 holds
// seven keys. Update 1 inserts 35 into version 0, update 2 inserts 55 into
// version 1, and update 3 goes back to version 1 and inserts 65 there. Each
// update first walks its search path, then makes the new leaf, then copies the
// path from the bottom up; the last copy is the new version's root. The
// buttons under the picture choose which version to look at: its nodes are
// drawn in full and every other node is faded, so the shared subtrees show.
// Nothing moves until a button is pressed, and with reduced motion each step
// appears at once. Without JavaScript the plain picture stays.
//
// The nodes and their positions are those printed by
// math-zen/tools/figures/path-copying-and-fat-nodes.py.
const NS = 'http://www.w3.org/2000/svg';
// id: [key, x, y, left, right, the update that made it]
const NODES = {
  40: [40, 246, 140, '20', '60', 0], 20: [20, 84, 204, '10', '30', 0], 60: [60, 408, 204, '50', '70', 0],
  10: [10, 30, 268, null, null, 0], 30: [30, 138, 268, null, null, 0], 50: [50, 300, 268, null, null, 0], 70: [70, 516, 268, null, null, 0],
  35: [35, 192, 332, null, null, 1], '30a': [30, 138, 234, null, '35', 1], '20a': [20, 84, 170, '10', '30a', 1], '40a': [40, 246, 106, '20a', '60', 1],
  55: [55, 354, 332, null, null, 2], '50b': [50, 300, 234, null, '55', 2], '60b': [60, 408, 170, '50b', '70', 2], '40b': [40, 246, 72, '20a', '60b', 2],
  65: [65, 462, 332, null, null, 3], '70c': [70, 516, 234, '65', null, 3], '60c': [60, 408, 136, '50', '70c', 3], '40c': [40, 246, 38, '20a', '60c', 3],
};
const ROOTS = ['40', '40a', '40b', '40c'];
const COL = ['var(--color-ink)', 'var(--color-plot-goal)', 'var(--color-plot-rule)', 'var(--color-plot-blue)'];
const RAD = 12;
const GAP = 1150; // between moves while playing, ms

// The moves. A path move shows the search in the version the update starts from.
const EVENTS = [
  { upd: 1, from: 0, path: ['40', '20', '30'], say: 'Update 1 inserts 35 into version 0. The search walks 40 → 20 → 30 and stops at the empty right child of 30. Only these three nodes lie on the path, so only they will be copied.' },
  { upd: 1, node: '35', say: 'A new leaf holds 35. Nothing that already exists is written to.' },
  { upd: 1, node: '30a', say: '30 is copied, and the copy’s right pointer goes to 35. The old 30 still has no right child, so version 0 is unchanged.' },
  { upd: 1, node: '20a', say: '20 is copied. The copy points left to the old 10, which is shared, and right to the new 30.' },
  { upd: 1, node: '40a', say: 'The root is copied and becomes the root of version 1. Its right pointer goes to the old 60, so the whole right subtree of three nodes is shared. Update 1 made 4 nodes: the path of 3 and the new leaf.' },
  { upd: 2, from: 1, path: ['40a', '60', '50'], say: 'Update 2 inserts 55 into version 1. Its search walks 40 → 60 → 50; in version 1, 60 and 50 are still the nodes of version 0.' },
  { upd: 2, node: '55', say: 'A new leaf holds 55.' },
  { upd: 2, node: '50b', say: '50 is copied, with its right pointer to 55.' },
  { upd: 2, node: '60b', say: '60 is copied. It points to the new 50 and to the old 70, shared.' },
  { upd: 2, node: '40b', say: 'The new root is version 2. Its left pointer goes to the 20 that update 1 made, so version 2 shares nodes with both earlier versions.' },
  { upd: 3, from: 1, path: ['40a', '60', '70'], say: 'Update 3 goes back to version 1, not the newest, and inserts 65 there. An old version is updated exactly like the newest: path copying is fully persistent. The search walks 40 → 60 → 70.' },
  { upd: 3, node: '65', say: 'A new leaf holds 65.' },
  { upd: 3, node: '70c', say: '70 is copied, with its left pointer to 65.' },
  { upd: 3, node: '60c', say: '60 is copied a second time, now for version 3. It points to the old 50 and the new 70.' },
  { upd: 3, node: '40c', say: 'The new root is version 3. Versions 2 and 3 both grew from version 1, and neither has the other’s key. Four versions of 7, 8, 9 and 9 keys are held in 19 nodes; four full copies would take 33.' },
];
const MADE = {}; // node id -> index of the move that makes it
EVENTS.forEach((e, n) => { if (e.node) MADE[e.node] = n; });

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

function reach(root, shown) {
  const seen = new Set();
  const todo = [root];
  while (todo.length) {
    const k = todo.pop();
    if (k == null || seen.has(k) || !shown(k)) continue;
    seen.add(k);
    todo.push(NODES[k][3], NODES[k][4]);
  }
  return seen;
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const view = svg('svg', { viewBox: '0 0 548 352', role: 'img', 'aria-label': 'Path copying on a binary search tree of seven keys: three insertions, each copying the nodes on its search path, so that four versions share one set of nodes.' });
  const edgeLayer = svg('g');
  const nodeLayer = svg('g');
  view.append(edgeLayer, nodeLayer);

  const edges = [];
  for (const [id, [, x, y, left, right, made]] of Object.entries(NODES)) {
    for (const child of [left, right]) {
      if (!child) continue;
      const [, cx, cy] = NODES[child];
      const d = Math.hypot(cx - x, cy - y);
      const ux = (cx - x) / d;
      const uy = (cy - y) / d;
      const x0 = x + ux * RAD;
      const y0 = y + uy * RAD;
      const x1 = cx - ux * (RAD + 1);
      const y1 = cy - uy * (RAD + 1);
      const s = 6;
      const g = svg('g', { style: `color: ${COL[made]}` });
      g.append(
        svg('line', { x1: x0.toFixed(1), y1: y0.toFixed(1), x2: (x1 - ux * s * 0.7).toFixed(1), y2: (y1 - uy * s * 0.7).toFixed(1), style: 'stroke: currentColor; stroke-width: 1.4' }),
        svg('path', { d: `M${x1.toFixed(1)} ${y1.toFixed(1)}L${(x1 - s * ux - s * 0.55 * uy).toFixed(1)} ${(y1 - s * uy + s * 0.55 * ux).toFixed(1)}L${(x1 - s * ux + s * 0.55 * uy).toFixed(1)} ${(y1 - s * uy - s * 0.55 * ux).toFixed(1)}Z`, style: 'fill: currentColor' }),
      );
      edgeLayer.append(g);
      edges.push({ from: id, to: child, g });
    }
  }
  const nodes = {};
  for (const [id, [key, x, y, , , made]] of Object.entries(NODES)) {
    const g = svg('g');
    const ring = svg('circle', { cx: x, cy: y, r: RAD + 4.5, style: 'fill: none; stroke: var(--color-accent); stroke-width: 2' });
    const disc = svg('circle', { cx: x, cy: y, r: RAD, style: `fill: var(--color-figure); stroke: ${COL[made]}; stroke-width: 1.5` });
    const tint = svg('circle', { cx: x, cy: y, r: RAD - 0.75, style: `fill: ${COL[made]}; fill-opacity: ${made ? 0.16 : 0}; stroke: none` });
    const label = svg('text', { x, y: y + 4, 'text-anchor': 'middle', style: 'font-size: 12px; fill: var(--color-ink)' }, String(key));
    g.append(ring, disc, tint, label);
    nodeLayer.append(g);
    nodes[id] = { g, ring };
  }
  const roots = ROOTS.map((id, v) => {
    const [, x, y] = NODES[id];
    const g = svg('g', { style: `color: ${COL[v]}` });
    g.append(
      svg('text', { x: x - RAD - 24, y: y + 4, 'text-anchor': 'end', style: 'fill: currentColor; font-weight: 600; font-size: 13px; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round' }, `v${v}`),
      svg('line', { x1: x - RAD - 20, y1: y, x2: x - RAD - 6, y2: y, style: 'stroke: currentColor; stroke-width: 1.3' }),
      svg('path', { d: `M${x - RAD - 1} ${y}L${x - RAD - 7} ${y - 3.5}L${x - RAD - 7} ${y + 3.5}Z`, style: 'fill: currentColor' }),
    );
    nodeLayer.append(g);
    return g;
  });

  const key = html('ul', 'live-key');
  ['version 0', 'made by update 1', 'by update 2', 'by update 3'].forEach((words, v) => {
    const item = html('li');
    const mark = html('i');
    mark.style.borderColor = COL[v];
    item.append(mark, words);
    key.append(item);
  });

  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Look at version'));
  const pick = ROOTS.map((id, v) => {
    const b = html('button', null, `v${v}`);
    b.type = 'button';
    b.addEventListener('click', () => { chosen = v; draw(); });
    choice.append(b);
    return b;
  });
  options.append(choice);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const updOut = stat('update');
  const madeOut = stat('nodes it made');
  const storedOut = stat('nodes stored');
  const copiesOut = stat('as full copies');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let done = 0; // moves applied
  let chosen = null; // a version the reader picked, until the next move
  let playing = false;
  let timer = 0;

  function draw() {
    const fade = still.matches ? 'none' : 'opacity 0.45s ease';
    const shown = (id) => !(id in MADE) || MADE[id] < done;
    const last = done ? EVENTS[done - 1] : null;
    const versions = ROOTS.filter(shown).length;
    const building = last && !(last.node && ROOTS.includes(last.node)) ? last.upd : -1; // an update still copying its path
    const auto = !last ? 0 : building > 0 ? last.from ?? EVENTS.find((e) => e.upd === last.upd && e.path).from : last.upd;
    const look = chosen ?? auto;
    const lit = reach(ROOTS[look], shown);
    const current = new Set(last ? (last.path ?? [last.node]) : []);

    for (const [id, { g, ring }] of Object.entries(nodes)) {
      const on = shown(id);
      g.style.transition = fade;
      g.style.opacity = !on ? '0' : lit.has(id) || NODES[id][5] === building ? '1' : '0.25';
      g.style.visibility = on ? 'visible' : 'hidden';
      ring.style.display = current.has(id) ? '' : 'none';
    }
    for (const { from, to, g } of edges) {
      const on = shown(from) && shown(to);
      g.style.transition = fade;
      g.style.opacity = !on ? '0' : lit.has(from) || NODES[from][5] === building ? '1' : '0.2';
      g.style.visibility = on ? 'visible' : 'hidden';
    }
    roots.forEach((g, v) => {
      g.style.transition = fade;
      g.style.opacity = v < versions ? (v === look ? '1' : '0.45') : '0';
    });
    pick.forEach((b, v) => {
      b.disabled = v >= versions;
      b.setAttribute('aria-pressed', String(v === look));
    });

    const upd = last ? last.upd : 0;
    const made = Object.keys(MADE).filter((id) => shown(id) && NODES[id][5] === upd).length;
    const stored = Object.keys(NODES).filter(shown).length;
    const copies = ROOTS.filter(shown).reduce((sum, id) => sum + reach(id, () => true).size, 0);
    updOut.textContent = `${upd} of 3`;
    madeOut.textContent = String(made);
    storedOut.textContent = String(stored);
    copiesOut.textContent = String(copies);

    let text = last ? last.say : 'Version 0 is a search tree of seven keys. Press Step to make one move, or Play to run all three insertions.';
    if (chosen != null) text = `Version ${look} is drawn in full: ${lit.size} nodes reachable from its root. The faded nodes belong to other versions only.`;
    if (say.textContent !== text) say.textContent = text;
    step.disabled = done >= EVENTS.length;
  }

  function advance() {
    if (done >= EVENTS.length) return false;
    done += 1;
    chosen = null;
    draw();
    return true;
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || done >= EVENTS.length) { stop(); draw(); return; }
    timer = setTimeout(next, GAP);
  }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (done >= EVENTS.length) done = 0;
    playing = true;
    play.textContent = 'Pause';
    next();
  });
  reset.addEventListener('click', () => { stop(); done = 0; chosen = null; draw(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="sharing"]')) mount(img);
