// The movable version of insert.svg.
//
// A B-tree of minimum degree t = 2 (every node but the root holds 1 to 3 keys)
// already holds 8 keys; ten more wait in the queue. Insertion splits every full node
// it meets on the way down, so the leaf at the end always has room. Each Step is one
// event: a split of the root (a new root appears above it and the height grows), a
// split of a full child (its middle key flies up into the parent), or keys flying
// from the queue into their leaves (inserts that need no split are shown together).
// Nodes glide to their new places. Play runs the rest; Reset goes back to the 8-key
// tree. Nothing moves until a button is pressed, and with reduced motion each step
// appears at once. Without JavaScript the plain picture stays.
//
// The keys and the algorithm are those of math-zen/tools/figures/b-trees.py, which
// draws the final tree as insert.svg and checks the B-tree invariants after each key.
// The picture is 360 units wide so that its text stays readable on a phone.
const NS = 'http://www.w3.org/2000/svg';
const KEYS = [50, 20, 80, 10, 30, 60, 90, 40, 70, 25, 35, 15, 85, 95, 5, 65, 75, 45];
const START = 8; // keys already in the tree when the picture opens
const T = 2;
const W = 360;
const CW = 20; // one key cell
const CH = 24;
const LEVEL_Y = (d) => 18 + 58 * d;
const QUEUE_Y = 206;
const QUEUE_X = (j) => 34 + 32 * (j - START);
const GAP = 1300; // between steps while playing, ms
const GROW = 650; // how long one step takes to move, ms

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
const words = (ks) => (ks.length === 1 ? String(ks[0]) : `${ks.slice(0, -1).join(', ')} and ${ks[ks.length - 1]}`);

// ---------- the events: run the insertions once and record each step ----------

function buildEvents() {
  let nextId = 1;
  const nodes = new Map();
  const make = (leaf) => { const id = nextId; nextId += 1; nodes.set(id, { keys: [], kids: [], leaf }); return id; };
  let root = make(true);
  let splits = 0;
  const snap = () => ({ root, nodes: new Map([...nodes].map(([id, n]) => [id, { keys: [...n.keys], kids: [...n.kids], leaf: n.leaf }])) });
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
  const raw = [];
  KEYS.forEach((key, n) => {
    const record = n >= START;
    if (nodes.get(root).keys.length === 2 * T - 1) {
      const old = root;
      root = make(false);
      nodes.get(root).kids = [old];
      const s = split(root, 0);
      if (record) raw.push({ kind: 'root', key, snap: snap(), splits, done: n, path: [root], born: { [root]: old, [s.zId]: old }, hot: [old, s.zId], fly: [{ key: s.mid, from: [old, T - 1], to: [root, 0] }], before: s.before, y: [...nodes.get(old).keys], z: [...nodes.get(s.zId).keys] });
    }
    let x = root;
    const path = [x];
    while (!nodes.get(x).leaf) {
      const xs = nodes.get(x);
      let i = xs.keys.filter((k) => key > k).length;
      if (nodes.get(xs.kids[i]).keys.length === 2 * T - 1) {
        const s = split(x, i);
        if (record) raw.push({ kind: 'split', key, snap: snap(), splits, done: n, path: [...path], born: { [s.zId]: s.yId }, hot: [s.yId, s.zId], fly: [{ key: s.mid, from: [s.yId, T - 1], to: [x, i] }], before: s.before, y: [...nodes.get(s.yId).keys], z: [...nodes.get(s.zId).keys] });
        if (key > xs.keys[i]) i += 1;
      }
      x = xs.kids[i];
      path.push(x);
    }
    const leaf = nodes.get(x);
    leaf.keys.push(key);
    leaf.keys.sort((a, b) => a - b);
    if (record) raw.push({ kind: 'insert', keys: [key], snap: snap(), splits, done: n + 1, path, born: {}, hot: [] });
    if (n === START - 1) raw.push({ kind: 'start', snap: snap(), splits: 0, done: START, born: {}, hot: [], path: [], fly: [] });
  });
  // merge inserts that follow one another into one step
  const events = [];
  for (const e of raw) {
    const last = events[events.length - 1];
    if (e.kind === 'insert' && last?.kind === 'insert') {
      last.keys.push(...e.keys);
      last.snap = e.snap;
      last.done = e.done;
      last.path = [...new Set([...last.path, ...e.path])];
    } else events.push(e);
  }
  // where each inserted key lands in its step's tree
  for (const e of events) {
    if (e.kind !== 'insert') continue;
    e.fly = e.keys.map((key) => {
      for (const [id, n] of e.snap.nodes) if (n.leaf && n.keys.includes(key)) return { key, from: 'queue', to: [id, n.keys.indexOf(key)] };
      return null;
    });
    e.leaves = e.fly.map((f) => e.snap.nodes.get(f.to[0]).keys);
  }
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
  const width = (id) => snap.nodes.get(id).keys.length * CW + 6;
  const leaves = levels[levels.length - 1];
  const total = leaves.reduce((s, id) => s + width(id), 0) + 8 * (leaves.length - 1);
  let x = (W - total) / 2;
  for (const id of leaves) { pos.set(id, { x: x + width(id) / 2, y: LEVEL_Y(levels.length - 1) }); x += width(id) + 8; }
  for (let d = levels.length - 2; d >= 0; d -= 1) {
    for (const id of levels[d]) {
      const kids = snap.nodes.get(id).kids;
      pos.set(id, { x: (pos.get(kids[0]).x + pos.get(kids[kids.length - 1]).x) / 2, y: LEVEL_Y(d) });
    }
  }
  return { pos, height: levels.length - 1, count: snap.nodes.size };
}
const cellX = (cx, keys, j) => cx - (keys * CW + 6) / 2 + 3 + CW * j + CW / 2;

function mount(img) {
  const events = buildEvents();
  const layouts = events.map((e) => layout(e.snap));
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} 216`, role: 'img', 'aria-label': `A B-tree of minimum degree 2 holding ${START} keys; ${KEYS.length - START} more are inserted one at a time, with full nodes split on the way down.` });
  const stage = svg('g');
  view.append(stage);
  view.append(svg('text', { x: 14, y: QUEUE_Y - 22, style: 'font-size: 12px' }, 'keys waiting, in order'));
  const queue = KEYS.map((k, j) => {
    if (j < START) return null;
    const text = svg('text', { x: QUEUE_X(j), y: QUEUE_Y, 'text-anchor': 'middle', style: 'font-size: 14px; font-variant-numeric: tabular-nums' }, String(k));
    view.append(text);
    return text;
  });

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'path from the root; nodes made by a split'], ['live-rule', 'keys that move']]) {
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
    return { row, value };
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
    const landing = (id, j) => (e.fly ?? []).some((f) => f.to[0] === id && f.to[1] === j);
    for (const [id, n] of e.snap.nodes) {
      const p = place(id);
      const w = n.keys.length * CW + 6;
      n.kids.forEach((c, j) => {
        const q = place(c);
        const on = path.has(id) && (path.has(c) || hot.has(c));
        edges.append(svg('line', { x1: p.x - w / 2 + 3 + CW * j, y1: p.y + CH, x2: q.x, y2: q.y, style: `stroke: var(--color-${on ? 'plot-goal' : 'muted'}); stroke-width: ${on ? 1.8 : 1.1}` }));
      });
      const marked = path.has(id) || hot.has(id);
      boxes.append(svg('rect', { x: p.x - w / 2, y: p.y, width: w, height: CH, rx: 4, style: `fill: ${fresh.has(id) ? 'color-mix(in oklab, var(--color-plot-goal) 14%, var(--color-figure))' : 'var(--color-figure)'}; stroke: var(--color-${marked ? 'plot-goal' : 'ink'}); stroke-width: ${marked ? 1.8 : 1.2}` }));
      n.keys.forEach((k, j) => {
        const x = p.x - w / 2 + 3 + CW * j;
        if (j) boxes.append(svg('line', { x1: x, y1: p.y + 4, x2: x, y2: p.y + CH - 4, style: 'stroke: var(--color-rule)' }));
        const lands = landing(id, j);
        if (lands && progress >= 1) boxes.append(svg('rect', { x: x + 1, y: p.y + 3, width: CW - 2, height: CH - 6, rx: 3, style: 'fill: var(--color-plot-blush)' }));
        if (lands && progress < 1) return;
        boxes.append(svg('text', { x: x + CW / 2, y: p.y + 17, 'text-anchor': 'middle', style: `font-size: 13px; fill: var(--color-${lands ? 'plot-rule' : 'ink'}); font-weight: ${lands ? 600 : 400}` }, String(k)));
      });
    }
    if (progress < 1) {
      for (const f of e.fly ?? []) {
        const [toId, toJ] = f.to;
        const tp = place(toId);
        const tx = cellX(tp.x, e.snap.nodes.get(toId).keys.length, toJ);
        const ty = tp.y + 17;
        let fx;
        let fy;
        if (f.from === 'queue') { fx = QUEUE_X(KEYS.indexOf(f.key)); fy = QUEUE_Y; } else {
          const [fromId, fromJ] = f.from;
          const fp = prev.pos.get(fromId);
          fx = cellX(fp.x, events[at - 1].snap.nodes.get(fromId).keys.length, fromJ);
          fy = fp.y + 17;
        }
        stage.append(svg('text', { x: fx + (tx - fx) * ease, y: fy + (ty - fy) * ease, 'text-anchor': 'middle', style: 'font-size: 14px; font-weight: 700; fill: var(--color-plot-rule); paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px' }, String(f.key)));
      }
    }
    const moving = new Set(e.kind === 'insert' ? e.keys : []);
    const current = new Set(e.kind === 'insert' ? e.keys : e.key != null ? [e.key] : []);
    queue.forEach((q, j) => {
      if (!q) return;
      const k = KEYS[j];
      const done = j < e.done && !moving.has(k);
      q.style.display = done ? 'none' : '';
      q.style.fill = current.has(k) ? 'var(--color-plot-rule)' : 'var(--color-ink)';
      q.style.fontWeight = current.has(k) ? '700' : '400';
      q.style.opacity = moving.has(k) && progress < 1 ? '0.2' : moving.has(k) ? '0' : '1';
    });

    keysOut.value.textContent = String(e.done);
    heightOut.value.textContent = String(cur.height);
    nodesOut.value.textContent = String(cur.count);
    splitsOut.value.textContent = String(e.splits);
    heightOut.row.style.background = e.kind === 'root' ? 'color-mix(in oklab, var(--color-plot-goal) 22%, var(--color-paper))' : '';
    heightOut.value.style.color = e.kind === 'root' ? 'var(--color-plot-goal)' : '';

    let text;
    if (e.kind === 'start') text = `A B-tree with t = 2: every node but the root holds t − 1 = 1 to 2t − 1 = 3 keys, and all leaves are at depth ${cur.height}. It holds ${START} keys; press Step to insert ${KEYS[START]}, or Play to insert all ${KEYS.length - START} waiting keys.`;
    else if (e.kind === 'root') text = `To insert ${e.key}: the root ${list(e.before)} is full. A new root takes its middle key ${e.fly[0].key}, and the old root splits into ${list(e.y)} and ${list(e.z)}. The tree grows by one level, at the top, so every leaf is still at the same depth.`;
    else if (e.kind === 'split') text = `On the way to ${e.key}, the node ${list(e.before)} is full. Its middle key ${e.fly[0].key} moves up into the parent, which has room, and the rest splits into ${list(e.y)} and ${list(e.z)}. Now the next node down is not full.`;
    else if (e.keys.length === 1) text = `Insert ${e.keys[0]}: it walks down ${cur.height + 1} nodes and goes into its leaf, now ${list(e.leaves[0])}.`;
    else text = `Insert ${words(e.keys)}: each walks down ${cur.height + 1} nodes and finds room in its leaf, so no node splits.`;
    if (at === events.length - 1) text += ` All ${KEYS.length} keys are in: height ${cur.height}, ${cur.count} nodes, every leaf at depth ${cur.height}.`;
    if (say.textContent !== text) say.textContent = text;
    step.disabled = at >= events.length - 1 && progress >= 1;
  }

  function finish() { cancelAnimationFrame(frame); progress = 1; }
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
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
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
    timer = setTimeout(next, 300);
  });
  reset.addEventListener('click', () => { stop(); finish(); at = 0; draw(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="insert"]')) mount(img);
