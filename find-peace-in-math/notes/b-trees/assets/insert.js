// The movable version of insert.svg.
//
// Eighteen keys go one by one into a B-tree of minimum degree t = 2, where every
// node holds 1 to 3 keys. Insertion splits every full node it meets on the way
// down, so the leaf at the end always has room. Each Step is one event: a split of
// the root (the tree grows at the top), a split of a full child (its median flies
// up into the parent), or the key landing in its leaf (it flies in from the queue).
// Nodes glide to their new places. Play runs the rest; Reset empties the tree.
// Nothing moves until a button is pressed, and with reduced motion each step
// appears at once. Without JavaScript the plain picture stays.
//
// The keys and the algorithm are those of math-zen/tools/figures/b-trees.py, which
// draws the final tree as insert.svg and checks the B-tree invariants after each key.
const NS = 'http://www.w3.org/2000/svg';
const KEYS = [50, 20, 80, 10, 30, 60, 90, 40, 70, 25, 35, 15, 85, 95, 5, 65, 75, 45];
const T = 2;
const CW = 22; // one key cell
const CH = 24;
const W = 500;
const LEVEL_Y = (d) => 30 + 62 * d;
const QUEUE_Y = 236;
const QUEUE_X = (j) => 30 + 25.5 * j;
const GAP = 1200; // between steps while playing, ms
const GROW = 600; // how long one step takes to move, ms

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
const list = (keys) => `[${keys.join(' ')}]`;

// ---------- the events: run the insertions once and record each step ----------

function buildEvents() {
  let nextId = 1;
  const nodes = new Map();
  const make = (leaf) => { const id = nextId; nextId += 1; nodes.set(id, { keys: [], kids: [], leaf }); return id; };
  let root = make(true);
  let splits = 0;
  let inserted = 0;
  const snap = () => ({ root, nodes: new Map([...nodes].map(([id, n]) => [id, { keys: [...n.keys], kids: [...n.kids], leaf: n.leaf }])) });
  const events = [{ kind: 'start', snap: snap(), splits, inserted, next: 0 }];
  const split = (xId, i) => {
    const x = nodes.get(xId);
    const yId = x.kids[i];
    const y = nodes.get(yId);
    const zId = make(y.leaf);
    const z = nodes.get(zId);
    const before = [...y.keys];
    const mid = y.keys[T - 1];
    z.keys = y.keys.slice(T);
    y.keys = y.keys.slice(0, T - 1);
    if (!y.leaf) { z.kids = y.kids.slice(T); y.kids = y.kids.slice(0, T); }
    x.kids.splice(i + 1, 0, zId);
    x.keys.splice(i, 0, mid);
    splits += 1;
    return { yId, zId, mid, before };
  };
  KEYS.forEach((key, n) => {
    if (nodes.get(root).keys.length === 2 * T - 1) {
      const old = root;
      root = make(false);
      nodes.get(root).kids = [old];
      const s = split(root, 0);
      events.push({ kind: 'root', key, snap: snap(), splits, inserted, next: n, path: [root], born: { [root]: old, [s.zId]: old }, hot: [old, s.zId], fly: { key: s.mid, from: [old, T - 1], to: [root, 0] }, before: s.before, y: [...nodes.get(old).keys], z: [...nodes.get(s.zId).keys] });
    }
    let x = root;
    const path = [x];
    while (!nodes.get(x).leaf) {
      const xs = nodes.get(x);
      let i = xs.keys.filter((k) => key > k).length;
      if (nodes.get(xs.kids[i]).keys.length === 2 * T - 1) {
        const s = split(x, i);
        events.push({ kind: 'split', key, snap: snap(), splits, inserted, next: n, path: [...path], born: { [s.zId]: s.yId }, hot: [s.yId, s.zId], fly: { key: s.mid, from: [s.yId, T - 1], to: [x, i] }, before: s.before, y: [...nodes.get(s.yId).keys], z: [...nodes.get(s.zId).keys] });
        if (key > xs.keys[i]) i += 1;
      }
      x = xs.kids[i];
      path.push(x);
    }
    const leaf = nodes.get(x);
    leaf.keys.push(key);
    leaf.keys.sort((a, b) => a - b);
    inserted += 1;
    events.push({ kind: 'insert', key, snap: snap(), splits, inserted, next: n + 1, path, born: {}, hot: [], fly: { key, from: 'queue', to: [x, leaf.keys.indexOf(key)] }, leaf: [...leaf.keys] });
  });
  return events;
}

// ---------- layout: leaves left to right, a parent centred over its children ----------

function layout(snap) {
  const levels = [];
  const walk = (id, d) => {
    if (!levels[d]) levels[d] = [];
    levels[d].push(id);
    for (const c of snap.nodes.get(id).kids) walk(c, d + 1);
  };
  walk(snap.root, 0);
  const pos = new Map();
  const width = (id) => Math.max(1, snap.nodes.get(id).keys.length) * CW + 6;
  const leaves = levels[levels.length - 1];
  const total = leaves.reduce((s, id) => s + width(id), 0) + 12 * (leaves.length - 1);
  let x = (W - total) / 2;
  for (const id of leaves) { pos.set(id, { x: x + width(id) / 2, y: LEVEL_Y(levels.length - 1) }); x += width(id) + 12; }
  for (let d = levels.length - 2; d >= 0; d -= 1) {
    for (const id of levels[d]) {
      const kids = snap.nodes.get(id).kids;
      pos.set(id, { x: (pos.get(kids[0]).x + pos.get(kids[kids.length - 1]).x) / 2, y: LEVEL_Y(d) });
    }
  }
  return { pos, height: levels.length - 1, count: snap.nodes.size };
}
const cellX = (cx, keys, j) => cx - (Math.max(1, keys) * CW + 6) / 2 + 3 + CW * j + CW / 2;

function mount(img) {
  const events = buildEvents();
  const layouts = events.map((e) => layout(e.snap));
  const figure = html('figure', 'live live-wide');
  const view = svg('svg', { viewBox: `0 0 ${W} 250`, role: 'img', 'aria-label': `A B-tree of minimum degree 2 built by inserting ${KEYS.length} keys one at a time, with full nodes split on the way down.` });
  const stage = svg('g');
  view.append(stage);
  const queue = KEYS.map((k, j) => {
    const text = svg('text', { x: QUEUE_X(j), y: QUEUE_Y, 'text-anchor': 'middle', style: 'font-size: 12px; font-variant-numeric: tabular-nums' }, String(k));
    view.append(text);
    return text;
  });
  view.append(svg('text', { x: 4, y: QUEUE_Y - 18, style: 'font-size: 11px' }, 'keys to insert, in order'));

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'path from the root, and nodes made by a split'], ['live-rule', 'the key that moves']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const keysOut = stat('keys n');
  const heightOut = stat('height h');
  const nodesOut = stat('nodes');
  const splitsOut = stat('splits');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0; // the event shown
  let progress = 1; // of the move into event `at`
  let playing = false;
  let timer = 0;
  let frame = 0;

  function draw() {
    const e = events[at];
    const cur = layouts[at];
    const prev = layouts[Math.max(0, at - 1)];
    const ease = progress < 1 ? 1 - (1 - progress) ** 3 : 1;
    const place = (id) => {
      const to = cur.pos.get(id);
      const from = prev.pos.get(id) ?? (e.born?.[id] != null ? prev.pos.get(e.born[id]) : null) ?? to;
      return { x: from.x + (to.x - from.x) * ease, y: from.y + (to.y - from.y) * ease };
    };
    stage.replaceChildren();
    const edges = svg('g');
    const boxes = svg('g');
    stage.append(edges, boxes);
    const path = new Set(e.path ?? []);
    const hot = new Set(e.hot ?? []);
    const fresh = new Set(Object.keys(e.born ?? {}).map(Number));
    for (const [id, n] of e.snap.nodes) {
      if (!n.keys.length) continue;
      const p = place(id);
      const keys = n.keys;
      const w = Math.max(1, keys.length) * CW + 6;
      n.kids.forEach((c, j) => {
        const q = place(c);
        const on = path.has(id) && (path.has(c) || hot.has(c));
        edges.append(svg('line', { x1: p.x - w / 2 + 3 + CW * j, y1: p.y + CH, x2: q.x, y2: q.y, style: `stroke: var(--color-${on ? 'plot-goal' : 'muted'}); stroke-width: ${on ? 1.8 : 1.1}` }));
      });
      const marked = path.has(id) || hot.has(id);
      boxes.append(svg('rect', { x: p.x - w / 2, y: p.y, width: w, height: CH, rx: 4, style: `fill: ${fresh.has(id) ? 'color-mix(in oklab, var(--color-plot-goal) 14%, var(--color-figure))' : 'var(--color-figure)'}; stroke: var(--color-${marked ? 'plot-goal' : 'ink'}); stroke-width: ${marked ? 1.8 : 1.2}` }));
      keys.forEach((k, j) => {
        const x = p.x - w / 2 + 3 + CW * j;
        if (j) boxes.append(svg('line', { x1: x, y1: p.y + 4, x2: x, y2: p.y + CH - 4, style: 'stroke: var(--color-rule)' }));
        const landing = e.fly && e.fly.to[0] === id && e.fly.to[1] === j;
        if (landing && progress >= 1) boxes.append(svg('rect', { x: x + 1, y: p.y + 3, width: CW - 2, height: CH - 6, rx: 3, style: 'fill: var(--color-plot-blush)' }));
        if (landing && progress < 1) return;
        boxes.append(svg('text', { x: x + CW / 2, y: p.y + 16.5, 'text-anchor': 'middle', style: `font-size: 12px; fill: var(--color-${landing ? 'plot-rule' : 'ink'}); font-weight: ${landing ? 600 : 400}` }, String(k)));
      });
    }
    if (e.fly && progress < 1) {
      const [toId, toJ] = e.fly.to;
      const tp = place(toId);
      const tx = cellX(tp.x, e.snap.nodes.get(toId).keys.length, toJ);
      const ty = tp.y + 16.5;
      let fx;
      let fy;
      if (e.fly.from === 'queue') { fx = QUEUE_X(KEYS.indexOf(e.fly.key)); fy = QUEUE_Y; } else {
        const [fromId, fromJ] = e.fly.from;
        const fp = prev.pos.get(fromId);
        fx = cellX(fp.x, events[at - 1].snap.nodes.get(fromId).keys.length, fromJ);
        fy = fp.y + 16.5;
      }
      stage.append(svg('text', { x: fx + (tx - fx) * ease, y: fy + (ty - fy) * ease, 'text-anchor': 'middle', style: 'font-size: 13px; font-weight: 700; fill: var(--color-plot-rule); paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px' }, String(e.fly.key)));
    }
    const pending = e.kind === 'insert' ? e.next : e.next;
    queue.forEach((q, j) => {
      const done = j < e.inserted || (e.kind === 'insert' && j === e.next - 1);
      const current = (e.kind === 'insert' ? j === e.next - 1 : j === pending);
      q.style.fill = current ? 'var(--color-plot-rule)' : done ? 'var(--color-rule)' : 'var(--color-ink)';
      q.style.fontWeight = current ? '700' : '400';
      q.style.opacity = e.kind === 'insert' && j === e.next - 1 && progress < 1 ? '0.25' : '1';
    });

    keysOut.textContent = String(e.inserted);
    heightOut.textContent = e.inserted ? String(cur.height) : '—';
    nodesOut.textContent = String(e.inserted ? cur.count : 0);
    splitsOut.textContent = String(e.splits);

    let text;
    if (e.kind === 'start') text = `An empty B-tree of minimum degree t = 2: every node holds 1 to 2t − 1 = 3 keys. Press Step to insert ${KEYS[0]}, or Play to insert all ${KEYS.length} keys.`;
    else if (e.kind === 'root') text = `To insert ${e.key}: the root ${list(e.before)} is full. A new root takes its median ${e.fly.key}, and the old root splits into ${list(e.y)} and ${list(e.z)}. The tree grows by one level, at the top, so every leaf stays at the same depth.`;
    else if (e.kind === 'split') text = `On the way to ${e.key}, the child ${list(e.before)} is full. Its median ${e.fly.key} moves up into the parent, which has room, and the rest splits into ${list(e.y)} and ${list(e.z)}. Now the next node down is not full.`;
    else {
      const read = e.path.length;
      text = `Insert ${e.key}: ${read === 1 ? 'the root is the only node, a leaf' : `${read} nodes read from the root down`}; ${e.key} goes into its leaf, now ${list(e.leaf)}.`;
      if (at === events.length - 1) text += ` All ${KEYS.length} keys are in: height ${cur.height}, ${cur.count} nodes, ${e.splits} splits. Every leaf is at depth ${cur.height}.`;
    }
    if (say.textContent !== text) say.textContent = text;
    step.disabled = at >= events.length - 1 && progress >= 1;
  }

  function finish() {
    cancelAnimationFrame(frame);
    progress = 1;
  }
  function advance() {
    finish();
    if (at >= events.length - 1) return false;
    at += 1;
    if (still.matches) { draw(); return true; }
    progress = 0;
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      progress = Math.min(1, (now - start) / GROW);
      draw();
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return true;
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance()) { stop(); draw(); return; }
    if (at >= events.length - 1) { timer = setTimeout(() => { stop(); draw(); }, GROW); return; }
    timer = setTimeout(next, GAP);
  }

  step.addEventListener('click', () => { stop(); advance(); draw(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); finish(); draw(); return; }
    finish();
    if (at >= events.length - 1) at = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    next();
  });
  reset.addEventListener('click', () => { stop(); finish(); at = 0; draw(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="insert"]')) mount(img);
