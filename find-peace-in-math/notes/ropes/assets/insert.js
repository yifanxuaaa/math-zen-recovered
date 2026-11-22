// The movable version of insert.svg.
//
// The rope of "Find your calm. Follow the idea.": six leaves under five
// concatenation nodes, each node showing its weight, the length of its left
// subtree. Two modes:
// - Insert (the default): insert "own " at position 10, one step at a time. The walk
//   finds position 10 as index does (a marker carries i down the tree), split cuts
//   the rope in two and rebuilds only the path above the cut, and two
//   concatenations join the pieces with the new leaf. New nodes are green; the
//   others are the old rope's nodes, shared.
// - Index: choose a position with the slider and walk down to its character.
// Play runs the rest of the steps; Reset starts over. Nothing moves until a button is
// pressed, and with reduced motion each step appears at once. Without JavaScript the
// plain picture stays.
//
// The rope and the sizes are those of math-zen/tools/figures/ropes.py. The picture is
// 340 units wide so that its text stays readable on a phone.
const NS = 'http://www.w3.org/2000/svg';
const CW = 8.5;
const X0 = 8;
const TOP = 18;
const DY = 34;
const R = 11;
const LEAF_Y = 150;
const GAP_CHARS = 2; // between two ropes side by side
const GAP = 1400; // between steps while playing, ms
const MOVE = 650; // one step, ms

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

// ---------- the nodes, by id ----------

const N = {};
const leaf = (id, text) => { N[id] = { id, text, len: text.length }; };
const cat = (id, left, right) => { N[id] = { id, left, right, len: N[left].len + N[right].len, weight: N[left].len }; };
leaf('f', 'Find '); leaf('y', 'your '); leaf('c', 'calm. '); leaf('F', 'Follow '); leaf('t', 'the '); leaf('i', 'idea.'); leaf('o', 'own ');
cat('n5', 'f', 'y'); cat('a10', 'n5', 'c'); cat('b7', 'F', 't'); cat('c11', 'b7', 'i'); cat('r16', 'a10', 'c11');
cat('r6', 'c', 'c11'); cat('m10', 'n5', 'o'); cat('r14', 'm10', 'r6');
const NEW = new Set(['r6', 'o', 'm10', 'r14']);
const textOf = (id) => (N[id].text ?? textOf(N[id].left) + textOf(N[id].right));
const OLD = textOf('r16');

// the insert, as states: the ropes shown, where the walk marker is, and the narration
const INSERT = [
  { roots: ['r16'], at: null, say: 'Insert “own ” at position 10, before “calm”. First find position 10, the way index does: press Step.' },
  { roots: ['r16'], at: ['r16', 10], say: 'At the root, i = 10 is less than the weight 16: position 10 is in the left subtree. Go left.' },
  { roots: ['r16'], at: ['a10', 10], say: 'Here i = 10 is not less than the weight 10: go right, and i becomes 10 − 10 = 0.' },
  { roots: ['r16'], at: ['c', 0], cut: 10, say: 'At the leaf “calm. ”, i = 0: the cut falls just before this leaf, so no leaf has to be cut. Only the two nodes above it, on the path, will change.' },
  { roots: ['n5', 'r6'], cut: 10, say: 'Split: the left piece is the old subtree “Find your ”; the right piece is one new node (weight 6) over the old leaf “calm. ” and the old subtree “Follow the idea.”. The two path nodes, 16 and 10, are not part of either piece.' },
  { roots: ['m10', 'r6'], say: 'Concat the left piece with the new leaf “own ”: one new node, of weight 10, the length of “Find your ”.' },
  { roots: ['r14'], say: 'Concat with the right piece: a new root of weight 14. The text is now “Find your own calm. Follow the idea.”. Three new nodes and one new leaf; the other five leaves and the subtrees “Find your ” and “Follow the idea.” are shared with the old rope, which still exists, unchanged.' },
];

function layout(roots) {
  const pos = new Map();
  let chars = 0;
  roots.forEach((root, r) => {
    const walk = (id, d) => {
      const n = N[id];
      if (n.text != null) {
        pos.set(id, { x: X0 + CW * (chars + n.len / 2), y: LEAF_Y, a: chars, leaf: true });
        chars += n.len;
        return;
      }
      walk(n.left, d + 1);
      walk(n.right, d + 1);
      pos.set(id, { x: (pos.get(n.left).x + pos.get(n.right).x) / 2, y: TOP + DY * d, leaf: false });
    };
    if (r) chars += GAP_CHARS;
    walk(root, 0);
  });
  return pos;
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 192', role: 'img', 'aria-label': 'A rope of the text “Find your calm. Follow the idea.”: six leaves under five concatenation nodes with their weights. Inserting “own ” at position 10 walks down to the position, splits the rope there and concatenates the pieces with a new leaf; only three nodes are new.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'the walk; new nodes'], ['live-rule', 'the cut, or the character asked for']]) {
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
  choice.append(html('span', null, 'Show:'));
  const insertButton = button('insert “own ” at 10', choice);
  const indexButton = button('index', choice);
  options.append(choice);
  const sliderRow = html('div', 'live-controls');
  const sliderLabel = html('label', null, 'position i = 20');
  const slider = html('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(OLD.length - 1);
  slider.value = '20';
  sliderLabel.htmlFor = slider.id = `rope-i-${Math.random().toString(36).slice(2, 8)}`;
  sliderRow.append(sliderLabel, slider);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    const dt = html('dt', null, name);
    row.append(dt, value);
    stats.append(row);
    return { dt, value };
  };
  const s1 = stat('');
  const s2 = stat('');
  const s3 = stat('');
  const s4 = stat('');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, sliderRow, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'insert';
  let ask = 20;
  let at = 0;
  let progress = 1;
  let playing = false;
  let timer = 0;
  let frame = 0;

  // index mode: the walk for the position asked, as states like INSERT's
  function indexStates(i) {
    const out = [{ roots: ['r16'], at: null, ask: i, say: `index(${i}): find character ${i} of the text. Start at the root with i = ${i}; press Step.` }];
    let id = 'r16';
    let k = i;
    for (;;) {
      const n = N[id];
      if (n.text != null) {
        out.push({ roots: ['r16'], at: [id, k], ask: i, say: `At the leaf “${n.text}”, i = ${k}: the character is “${shown(n.text[k])}”. The walk visited ${out.length} nodes, one per level, and never looked at the other leaves.` });
        return out;
      }
      const left = k < n.weight;
      out.push({ roots: ['r16'], at: [id, k], ask: i, say: left ? `At the node of weight ${n.weight}, i = ${k} is less than ${n.weight}: go left.` : `At the node of weight ${n.weight}, i = ${k} is not less than ${n.weight}: go right, and i becomes ${k} − ${n.weight} = ${k - n.weight}.` });
      if (left) id = n.left; else { k -= n.weight; id = n.right; }
    }
  }
  let states = INSERT;
  let layouts = states.map((s) => layout(s.roots));

  function draw() {
    const s = states[at];
    const prevS = states[Math.max(0, at - 1)];
    const cur = layouts[at];
    const prev = layouts[Math.max(0, at - 1)];
    const ease = progress < 1 ? 1 - (1 - progress) ** 3 : 1;
    const place = (id) => {
      const to = cur.get(id);
      const from = prev.get(id) ?? to;
      return { x: from.x + (to.x - from.x) * ease, y: from.y + (to.y - from.y) * ease };
    };
    stage.replaceChildren();
    const edges = svg('g');
    const marks = svg('g');
    stage.append(edges, marks);
    const showNew = mode === 'insert';
    const walked = new Set();
    if (s.at) for (let j = 1; j <= at; j += 1) if (states[j].at) walked.add(states[j].at[0]); // only while walking
    const drawNode = (id, p, opacity) => {
      const n = N[id];
      const green = showNew && NEW.has(id);
      if (n.text != null) {
        const a = p.x - (CW * n.len) / 2;
        marks.append(svg('rect', { x: a, y: p.y, width: CW * n.len, height: 22, rx: 3, style: `opacity: ${opacity}; fill: ${green ? 'color-mix(in oklab, var(--color-plot-goal) 16%, var(--color-figure))' : 'var(--color-figure)'}; stroke: var(--color-${green || walked.has(id) ? 'plot-goal' : 'ink'}); stroke-width: ${green || walked.has(id) ? 1.7 : 1.1}` }));
        [...n.text].forEach((ch, j) => {
          const hit = mode === 'index' && at === states.length - 1 && progress >= 1 && s.at && s.at[0] === id && s.at[1] === j;
          if (hit) marks.append(svg('rect', { x: a + CW * j, y: p.y + 2, width: CW, height: 18, rx: 2, style: 'fill: var(--color-plot-blush); stroke: none' }));
          marks.append(svg('text', { x: a + CW * j + CW / 2, y: p.y + 15.5, 'text-anchor': 'middle', style: `opacity: ${opacity}; font-family: var(--font-mono); font-size: 12px; fill: var(--color-${hit ? 'plot-rule' : 'ink'}); font-weight: ${hit ? 700 : 400}` }, shown(ch)));
        });
        return;
      }
      for (const c of [n.left, n.right]) {
        const q = place(c);
        const lit = walked.has(c);
        edges.append(svg('line', { x1: p.x, y1: p.y + R, x2: q.x, y2: N[c].text != null ? q.y : q.y - R, style: `opacity: ${opacity}; stroke: var(--color-${lit ? 'plot-goal' : 'muted'}); stroke-width: ${lit ? 2 : 1.2}` }));
      }
      const lit = green || walked.has(id);
      marks.append(svg('circle', { cx: p.x, cy: p.y, r: R, style: `opacity: ${opacity}; fill: ${green ? 'color-mix(in oklab, var(--color-plot-goal) 16%, var(--color-figure))' : 'var(--color-figure)'}; stroke: var(--color-${lit ? 'plot-goal' : 'ink'}); stroke-width: ${lit ? 1.8 : 1.3}` }));
      marks.append(svg('text', { x: p.x, y: p.y + 4, 'text-anchor': 'middle', style: `opacity: ${opacity}; font-size: 11.5px; font-weight: 600; fill: var(--color-ink)` }, String(n.weight)));
    };
    // nodes of the current ropes, and nodes leaving (faded out)
    const visit = (id, out) => { out.add(id); const n = N[id]; if (n.text == null) { visit(n.left, out); visit(n.right, out); } return out; };
    const now = new Set();
    s.roots.forEach((r) => visit(r, now));
    const before = new Set();
    prevS.roots.forEach((r) => visit(r, before));
    if (progress < 1) for (const id of before) if (!now.has(id)) drawNode(id, prev.get(id), 1 - ease);
    for (const id of now) drawNode(id, place(id), !before.has(id) && progress < 1 ? ease : 1);
    // the cut
    if (s.cut != null) {
      const x = X0 + CW * s.cut;
      stage.append(svg('line', { x1: x, y1: LEAF_Y - 6, x2: x, y2: LEAF_Y + 28, style: 'stroke: var(--color-plot-rule); stroke-width: 2' }));
    }
    // the walk marker, carrying i
    if (s.at) {
      const [id, i] = s.at;
      const fromAt = prevS.at ?? s.at;
      const p = place(id);
      const q = prev.get(fromAt[0]) ?? p;
      const ty = N[id].text != null ? p.y - 8 : p.y - R - 6;
      const fy = N[fromAt[0]].text != null ? q.y - 8 : q.y - R - 6;
      const x = q.x + (p.x - q.x) * ease;
      const y = fy + (ty - fy) * ease;
      stage.append(svg('circle', { cx: x, cy: y, r: 4.5, style: 'fill: var(--color-plot-goal); stroke: var(--color-figure); stroke-width: 1.5' }));
      stage.append(svg('text', { x: x + 8, y: y - 3, style: 'font-size: 12.5px; font-weight: 600; fill: var(--color-plot-goal); paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px' }, `i = ${i}`));
    }
    // counters
    if (mode === 'insert') {
      const made = [...now].filter((id) => NEW.has(id)).length;
      const shared = [...now].filter((id) => !NEW.has(id)).length;
      s1.dt.textContent = 'text length';
      s1.value.textContent = String(s.roots.reduce((t, r) => t + N[r].len, 0));
      s2.dt.textContent = 'ropes';
      s2.value.textContent = String(s.roots.length);
      s3.dt.textContent = 'new nodes';
      s3.value.textContent = String(made);
      s4.dt.textContent = 'shared nodes';
      s4.value.textContent = String(shared);
    } else {
      s1.dt.textContent = 'position asked';
      s1.value.textContent = String(ask);
      s2.dt.textContent = 'i at this node';
      s2.value.textContent = s.at ? String(s.at[1]) : String(ask);
      s3.dt.textContent = 'nodes visited';
      s3.value.textContent = String(at);
      s4.dt.textContent = 'character';
      s4.value.textContent = at === states.length - 1 ? `“${shown(OLD[ask])}”` : '—';
    }
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= states.length - 1 && progress >= 1;
    insertButton.setAttribute('aria-pressed', String(mode === 'insert'));
    indexButton.setAttribute('aria-pressed', String(mode === 'index'));
    sliderRow.style.display = mode === 'index' ? '' : 'none';
  }

  function finish() { cancelAnimationFrame(frame); progress = 1; }
  function advance() {
    finish();
    if (at >= states.length - 1) return false;
    at += 1;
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
    if (at >= states.length - 1) { timer = setTimeout(() => { stop(); draw(); }, MOVE); return; }
    timer = setTimeout(next, GAP);
  }
  function restart() { stop(); finish(); at = 0; draw(); }
  function setMode(m) {
    mode = m;
    states = m === 'insert' ? INSERT : indexStates(ask);
    layouts = states.map((s) => layout(s.roots));
    restart();
  }

  step.addEventListener('click', () => { stop(); advance(); draw(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); finish(); draw(); return; }
    finish();
    if (at >= states.length - 1) at = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, 300);
  });
  reset.addEventListener('click', restart);
  insertButton.addEventListener('click', () => setMode('insert'));
  indexButton.addEventListener('click', () => setMode('index'));
  slider.addEventListener('input', () => {
    ask = Number(slider.value);
    sliderLabel.textContent = `position i = ${ask}`;
    setMode('index');
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="insert"]')) mount(img);
