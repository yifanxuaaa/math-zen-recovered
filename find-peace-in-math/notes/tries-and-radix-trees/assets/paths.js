// The movable version of paths.svg.
//
// Seven file paths go one by one into a radix tree, drawn as a file listing: each
// node sits at the column of its prefix length, on the row of its first child, so
// every key reads left to right along its path. Each Step inserts one key. First a
// cursor runs along the characters the key shares with a path already in the tree
// (this walk is also how a lookup works); then, where the key leaves the tree, an
// edge splits at a new branching node if needed, and the rest of the key appears as
// one new edge. The small dots on the rails are the trie nodes that path compression
// removed. Play runs the rest; Reset empties the tree. Nothing moves until a button
// is pressed, and with reduced motion each step appears at once. Without JavaScript
// the plain picture stays.
//
// The paths are those of math-zen/tools/figures/tries-and-radix-trees.py, which draws
// the final tree as paths.svg and prints its node counts. The picture is 290 units
// wide and the queue of keys is ordinary text under it, so both read on a phone.
const NS = 'http://www.w3.org/2000/svg';
const PATHS = ['etc/hosts', 'usr/bin/env', 'usr/bin/git', 'usr/lib/libz', 'usr/local/bin/node', 'var/lib/dpkg', 'var/log/syslog']; // in sorted order, so each new key gets the bottom row
const X0 = 14;
const CW = 13;
const Y0 = 30;
const RH = 27;
const X = (n) => X0 + CW * n;
const GAP = 1500; // between steps while playing, ms
const WALK = 60; // per matched character, ms
const GROW = 700; // the new edge, ms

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

// ---------- the insertions, recorded once ----------

function buildEvents() {
  const nodes = new Map([[0, { prefix: '', kids: [] }]]);
  let nextId = 1;
  const add = (prefix) => { nodes.set(nextId, { prefix, kids: [] }); nextId += 1; return nextId - 1; };
  const label = (u, v) => nodes.get(v).prefix.slice(nodes.get(u).prefix.length);
  const snap = () => new Map([...nodes].map(([id, n]) => [id, { prefix: n.prefix, kids: [...n.kids] }]));
  const events = [{ snap: snap(), key: null }];
  for (const key of PATHS) {
    let u = 0;
    let pos = 0;
    let split = null;
    let oldLabel = null;
    for (;;) {
      const c = nodes.get(u).kids.find((v) => label(u, v)[0] === key[pos]);
      if (c == null) break;
      const lab = label(u, c);
      let l = 0;
      while (l < lab.length && pos + l < key.length && lab[l] === key[pos + l]) l += 1;
      if (l === lab.length) { u = c; pos += l; continue; }
      const mid = add(key.slice(0, pos + l));
      nodes.get(mid).kids = [c];
      const kids = nodes.get(u).kids;
      kids[kids.indexOf(c)] = mid;
      split = { mid, from: c, at: l };
      oldLabel = lab;
      u = mid;
      pos += l;
      break;
    }
    const leaf = add(key);
    nodes.get(u).kids.push(leaf);
    for (const n of nodes.values()) n.kids.sort((a, b) => (nodes.get(a).prefix < nodes.get(b).prefix ? -1 : 1));
    events.push({ snap: snap(), key, matched: pos, split, oldLabel, leaf });
  }
  return events;
}

// ---------- the listing layout ----------

function layout(snap) {
  const row = new Map();
  let next = 0;
  const walk = (id) => {
    const kids = snap.get(id).kids;
    if (!kids.length) { row.set(id, next); next += 1; }
    kids.forEach((c, j) => { walk(c); if (j === 0) row.set(id, row.get(c)); });
  };
  walk(0);
  const parent = new Map();
  for (const [id, n] of snap) for (const c of n.kids) parent.set(c, id);
  return { row, parent, rows: next };
}

function counts(snap, n) {
  let trie = 1;
  let branching = 0;
  for (const node of snap.values()) if (node.kids.length >= 2) branching += 1;
  const keys = PATHS.slice(0, n).sort();
  keys.forEach((k, j) => {
    const prev = j ? keys[j - 1] : '';
    let l = 0;
    while (l < Math.min(k.length, prev.length) && k[l] === prev[l]) l += 1;
    trie += k.length - l;
  });
  return { radix: snap.size, branching, trie };
}

function mount(img) {
  const events = buildEvents();
  const layouts = events.map((e) => layout(e.snap));
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 290 214', role: 'img', 'aria-label': 'A radix tree of file paths drawn as a listing, built by inserting seven paths one at a time; each insertion walks the shared prefix and adds one new edge, splitting an edge at a new branching node when needed.' });
  const stage = svg('g');
  view.append(stage);
  const queueLine = html('p', 'live-say');
  queueLine.append(html('span', null, 'Keys, in order: '));
  const queue = PATHS.map((k) => {
    const span = html('span', null, k);
    span.style.fontFamily = 'var(--font-mono)';
    span.style.marginRight = '0.9em';
    span.style.whiteSpace = 'nowrap';
    queueLine.append(span);
    return span;
  });
  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-rule', 'characters the key shares with the tree: the walk'], ['live-goal', 'the new edge'], ['live-pip', 'branching node']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text, parent = controls) => { const b = html('button', null, text); b.type = 'button'; parent.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');
  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Trie nodes:'));
  const showDots = button('show', choice);
  const hideDots = button('hide', choice);
  options.append(choice);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const keysOut = stat('keys n');
  const radixOut = stat('radix tree nodes');
  const branchOut = stat('branching (≤ n − 1)');
  const trieOut = stat('trie nodes');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, queueLine, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let progress = 1;
  let dots = true;
  let playing = false;
  let timer = 0;
  let frame = 0;

  // which characters of the current key are on the path, and how they look
  function drawTree(snap, lay, rowOf, opts) {
    const g = svg('g');
    const R = (id) => Y0 + RH * rowOf(id) + 8;
    const Yt = (id) => Y0 + RH * rowOf(id) + 2;
    for (const [id, n] of snap) {
      if (id === 0) continue;
      const u = lay.parent.get(id);
      const a = snap.get(u).prefix.length;
      const b = n.prefix.length;
      const fade = opts.fade?.(id) ?? 1;
      if (fade <= 0) continue;
      const part = opts.part?.(id) ?? 1; // how much of a growing edge is drawn
      const end = a + Math.round((b - a) * part);
      g.append(svg('path', { d: `M${X(a)} ${R(u)}V${R(id)}H${X(end)}`, style: `fill: none; stroke: var(--color-${opts.newEdge === id ? 'plot-goal' : 'muted'}); stroke-width: ${opts.newEdge === id ? 2 : 1.3}; opacity: ${fade}` }));
      for (let c = a; c < end; c += 1) {
        const look = opts.look?.(c, id);
        if (look) g.append(svg('rect', { x: X(c) + 0.5, y: Yt(id) - 13, width: CW - 1, height: 18, rx: 3, style: `fill: var(--color-plot-${look === 'walk' ? 'blush' : 'goal'}); fill-opacity: ${look === 'walk' ? 0.9 : 0.18}` }));
        g.append(svg('text', { x: X(c) + CW / 2, y: Yt(id), 'text-anchor': 'middle', style: `font-family: var(--font-mono); font-size: 14px; fill: var(--color-ink); opacity: ${fade}` }, n.prefix[c]));
        if (c > a && dots) g.append(svg('circle', { cx: X(c), cy: R(id), r: 1.7, style: 'fill: var(--color-muted)' }));
      }
    }
    for (const [id, n] of snap) {
      const leaf = !n.kids.length && id !== 0;
      const fade = opts.fade?.(id) ?? 1;
      if ((fade < 1 && leaf) || opts.hideLeaf === id) continue;
      const fresh = opts.fresh === id;
      g.append(svg('circle', { cx: X(n.prefix.length), cy: R(id), r: (leaf ? 4.5 : 4) * (fresh ? opts.pop : 1), style: `fill: ${leaf ? 'color-mix(in oklab, var(--color-plot-goal) 18%, var(--color-figure))' : fresh ? 'var(--color-plot-goal)' : 'var(--color-figure)'}; stroke: var(--color-${leaf ? 'plot-goal' : 'ink'}); stroke-width: 1.5` }));
    }
    return g;
  }

  function draw() {
    const e = events[at];
    const lay = layouts[at];
    const prevE = events[Math.max(0, at - 1)];
    const prevLay = layouts[Math.max(0, at - 1)];
    const key = e.key;
    const walkTime = key ? Math.max(1, e.matched) * WALK : 0;
    const split = walkTime / (walkTime + GROW); // share of the step spent walking
    const onPath = (snap, id) => key != null && key.startsWith(snap.get(id).prefix);
    stage.replaceChildren();
    if (key && progress < split) {
      // phase 1: the walk, in the old tree
      const reach = Math.floor(e.matched * (progress / split));
      stage.append(drawTree(prevE.snap, prevLay, (id) => prevLay.row.get(id), {
        look: (c, id) => (c < reach && prevE.snap.get(id).prefix.slice(0, c + 1) === key.slice(0, c + 1) ? 'walk' : null),
      }));
    } else {
      // phase 2: the new edge grows in the new tree; rows glide from the old layout
      const t = key && progress < 1 ? (progress - split) / (1 - split) : 1;
      const glide = Math.min(1, t / 0.4); // rows make room first, then the edge grows
      const ease = 1 - (1 - glide) ** 3;
      const grow = Math.max(0, (t - 0.4) / 0.6);
      const oldRow = (id) => {
        if (prevLay.row.has(id)) return prevLay.row.get(id);
        if (e.split && id === e.split.mid) return prevLay.row.get(e.split.from);
        return lay.row.get(id);
      };
      stage.append(drawTree(e.snap, lay, (id) => oldRow(id) + (lay.row.get(id) - oldRow(id)) * ease, {
        look: (c, id) => (key && progress < 1 && onPath(e.snap, id) ? (c < e.matched ? 'walk' : 'new') : null),
        part: (id) => (id === e.leaf ? grow : 1),
        hideLeaf: grow < 1 ? e.leaf : null,
        newEdge: key ? e.leaf : null,
        fresh: e.split ? e.split.mid : null,
        pop: 1 + 0.6 * Math.sin(Math.PI * glide),
      }));
    }
    const n = at;
    queue.forEach((q, j) => {
      q.style.color = j === n - 1 ? 'var(--color-plot-rule)' : j < n - 1 ? 'var(--color-muted)' : 'var(--color-ink)';
      q.style.fontWeight = j === n - 1 ? '700' : '400';
      q.style.textDecoration = j < n - 1 ? 'line-through' : 'none';
    });
    const c = counts(e.snap, n);
    keysOut.textContent = String(n);
    radixOut.textContent = String(c.radix);
    branchOut.textContent = String(c.branching);
    trieOut.textContent = String(c.trie);

    let text;
    if (!key) text = `An empty radix tree: just the root. Press Step to insert ${PATHS[0]}, or Play to insert all ${PATHS.length} paths.`;
    else {
      const shared = key.slice(0, e.matched);
      const rest = key.slice(e.matched);
      const read = e.matched + 1; // the matched characters and the one that did not match
      if (at === 1) text = `Insert ${key}: the tree is empty, so the whole key becomes one edge from the root.`;
      else if (e.split) text = `Insert ${key}: the walk matches “${shared}”, then the edge “${e.oldLabel}” has “${e.oldLabel[e.split.at]}” where the key has “${key[e.matched]}”. The edge splits at a new branching node, and the rest, “${rest}”, hangs from it as one new edge.`;
      else if (e.matched) text = `Insert ${key}: the walk matches “${shared}” and reaches a node with no edge starting with “${key[e.matched]}”. The rest, “${rest}”, becomes one new edge.`;
      else text = `Insert ${key}: no edge of the root starts with “${key[0]}”, so the whole key becomes one new edge.`;
      if (at > 1) text += ` The walk read ${read} character${read === 1 ? '' : 's'} of the key${at === 2 ? ', however many keys the tree holds' : ''}.`;
      if (at === events.length - 1) text += ` Done: ${c.radix} nodes where a trie would need ${c.trie}.`;
    }
    if (say.textContent !== text) say.textContent = text;
    step.disabled = at >= events.length - 1 && progress >= 1;
    showDots.setAttribute('aria-pressed', String(dots));
    hideDots.setAttribute('aria-pressed', String(!dots));
  }

  function finish() { cancelAnimationFrame(frame); progress = 1; }
  function advance() {
    finish();
    if (at >= events.length - 1) return false;
    at += 1;
    if (still.matches) { draw(); return true; }
    progress = 0;
    const total = Math.max(1, events[at].matched) * WALK + GROW;
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      progress = Math.min(1, (now - start) / total);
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
    if (at >= events.length - 1) { timer = setTimeout(() => { stop(); draw(); }, 2000); return; }
    timer = setTimeout(next, GAP + events[at].matched * WALK);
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
  showDots.addEventListener('click', () => { dots = true; draw(); });
  hideDots.addEventListener('click', () => { dots = false; draw(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="paths"]')) mount(img);
