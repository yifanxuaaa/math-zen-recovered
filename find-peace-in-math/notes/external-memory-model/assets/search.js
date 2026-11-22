// The movable version of search.svg, drawn by tools/figures/external-memory-model.py.
//
// The keys 1 to 64, sorted and stored B to a block. One lookup is run twice
// over the same blocks: first a binary search over the sorted file, one probe
// per step (a probe that lands in a block not yet in memory costs one read; a
// probe in a block already read is free), then a B-tree whose nodes are blocks
// of B entries, one level per step from the root. The sliders choose the block
// size B (2, 4, 8 or 16) and the key. Play runs both lookups, Step one probe
// or level, Reset starts over. Nothing moves until a button is pressed; with
// reduced motion Play shows the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const N = 64;
const X0 = 10;
const CELL = 5;
const STRIP = 126;
const TREE = 182;
const GAP = 900;
const SIZES = [2, 4, 8, 16];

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

// The probes of a binary search for position t: [{ mid, block, fresh }].
function probes(B, t) {
  const out = [];
  const seen = new Set();
  let lo = 0;
  let hi = N - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const block = Math.floor(mid / B);
    out.push({ mid, block, fresh: !seen.has(block) });
    seen.add(block);
    if (mid === t) break;
    if (mid < t) lo = mid + 1;
    else hi = mid - 1;
  }
  return out;
}
// Block counts from the leaves up, as in the figure script.
function levels(B) {
  const out = [Math.ceil(N / B)];
  while (out[out.length - 1] > 1) out.push(Math.ceil(out[out.length - 1] / B));
  return out;
}
const layout = (n) => {
  const gap = n <= 4 ? 30 : 25;
  const leaf = TREE + (n - 1) * gap;
  return { gap, leaf, height: leaf + 62 };
};

function addStyle() {
  if (document.getElementById('search-style')) return;
  const style = document.createElement('style');
  style.id = 'search-style';
  style.textContent = `
.live .search-block { fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 1; transition: fill 250ms; }
.live .search-block.is-read { fill: color-mix(in srgb, var(--color-plot-goal) 18%, var(--color-figure)); }
.live .search-node { fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 1; transition: fill 250ms, stroke 250ms; }
.live .search-node.is-read { fill: color-mix(in srgb, var(--color-plot-goal) 18%, var(--color-figure)); stroke: var(--color-plot-goal); stroke-width: 1.4; }
.live .search-edge { stroke: var(--color-rule); stroke-width: 0.7; transition: stroke 250ms; }
.live .search-edge.is-read { stroke: var(--color-plot-goal); stroke-width: 1.4; }
.live .search-drop { stroke: var(--color-rule); stroke-width: 0.8; stroke-dasharray: 2 2; }
.live .search-probe { fill: var(--color-plot-goal); stroke: var(--color-ink); stroke-width: 1; }
.live .search-probe.is-free { fill: var(--color-figure); }
.live .search-probe.is-current { stroke-width: 2; }
.live svg text.search-head { fill: var(--color-ink); font-size: 11px; font-weight: 600; }
.live svg text.search-count { fill: var(--color-plot-goal); font-size: 11px; font-weight: 600; }
.live svg text.search-key { fill: var(--color-ink); font-size: 9px; }
.live svg text.search-end { fill: var(--color-ink); font-size: 12px; font-weight: 600; }
.live .search-hidden, .live svg text.search-hidden { opacity: 0; }
.live .live-controls.search-controls button:disabled { opacity: 0.45; cursor: default; }
.live .live-controls.search-controls label { min-width: 4.6em; }
.live .search-stats dd { font-size: 1rem; }
@media (prefers-reduced-motion: reduce) { .live .search-block, .live .search-node, .live .search-edge { transition: none; } }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { role: 'img', 'aria-label': 'The keys 1 to 64 stored B to a block. Top: a binary search over the sorted file, its probes drawn as dots above the blocks; a filled dot read a new block, a hollow dot fell in a block already read. Bottom: a B-tree whose nodes are blocks of B, with the path from the root to the key highlighted. Counters give the block reads of each.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  const body = view.appendChild(svg('g'));
  figure.append(view);

  const sizeRow = html('div', 'live-controls search-controls');
  const keyRow = html('div', 'live-controls search-controls');
  const sizeLabel = html('label', null);
  const size = html('input');
  Object.assign(size, { type: 'range', min: '0', max: String(SIZES.length - 1), step: '1', value: '1' });
  size.setAttribute('aria-label', 'Keys per block, B');
  const keyLabel = html('label', null);
  const keyInput = html('input');
  Object.assign(keyInput, { type: 'range', min: '1', max: String(N), step: '1', value: '45' });
  keyInput.setAttribute('aria-label', 'Key to find');
  sizeRow.append(sizeLabel, size);
  keyRow.append(keyLabel, keyInput);

  const controls = html('div', 'live-controls search-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats search-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statBinary = stat('binary search reads');
  const statTree = stat('B-tree reads');
  const statStep = stat('step');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(sizeRow, keyRow, controls, stats, say);

  let B = 4;
  let key = 45;
  let done = 0;
  let timer = 0;
  let parts = null;

  function build() {
    const t = key - 1;
    const plan = probes(B, t);
    const lv = levels(B);
    const { gap, leaf, height } = layout(lv.length);
    view.setAttribute('viewBox', `0 0 340 ${height}`);
    title.textContent = `Find key ${key}: binary search or a B-tree`;
    body.replaceChildren();
    const span = B * CELL;
    // Top: the sorted file and the probes.
    body.append(svg('text', { x: 10, y: 44, class: 'search-head' }, 'Binary search over the sorted file'));
    const countA = body.appendChild(svg('text', { x: 330, y: 44, 'text-anchor': 'end', class: 'search-count' }));
    const blocks = [];
    for (let b = 0; b < N / B; b += 1) blocks.push(body.appendChild(svg('rect', { x: X0 + b * span, y: STRIP, width: span, height: 16, rx: 1.5, class: 'search-block' })));
    const dots = plan.map(({ mid, fresh }, k) => {
      const x = X0 + (mid + 0.5) * CELL;
      const y = 58 + k * 9;
      const drop = body.appendChild(svg('line', { x1: x, y1: y, x2: x, y2: STRIP, class: 'search-drop' }));
      const dot = body.appendChild(svg('circle', { cx: x, cy: y, r: 3.2, class: `search-probe${fresh ? '' : ' is-free'}` }));
      return { drop, dot };
    });
    body.append(svg('text', { x: X0 + (t + 0.5) * CELL, y: STRIP + 28, 'text-anchor': 'middle', class: 'search-key' }, `key ${key}`));
    // Bottom: the B-tree, root at the top, leaves the same blocks as above.
    body.append(svg('text', { x: 10, y: 168, class: 'search-head' }, `B-tree, ${B} keys a block`));
    const countB = body.appendChild(svg('text', { x: 330, y: 168, 'text-anchor': 'end', class: 'search-count' }));
    const centers = [];
    lv.forEach((count, l) => {
      if (l === 0) centers.push(Array.from({ length: count }, (_, j) => X0 + (j + 0.5) * span));
      else {
        const below = centers[l - 1];
        centers.push(Array.from({ length: count }, (_, j) => (below[j * B] + below[Math.min(below.length, (j + 1) * B) - 1]) / 2));
      }
    });
    const path = [];
    centers.forEach((cs, l) => {
      const y = leaf - l * gap;
      const on = Math.floor(t / B ** (l + 1));
      let edge = null;
      cs.forEach((cx, j) => {
        if (l > 0) {
          for (let c = j * B; c < Math.min(centers[l - 1].length, (j + 1) * B); c += 1) {
            const line = body.appendChild(svg('line', { x1: cx, y1: y + 12, x2: centers[l - 1][c], y2: y + gap, class: 'search-edge' }));
            if (j === on && c === Math.floor(t / B ** l)) edge = line;
          }
        }
      });
      cs.forEach((cx, j) => {
        const node = body.appendChild(svg('rect', { x: cx - span / 2, y, width: span, height: 12, rx: 1.5, class: 'search-node' }));
        if (j === on) path[l] = { node, edge, index: j };
      });
    });
    body.append(svg('text', { x: X0 + (t + 0.5) * CELL, y: leaf + 24, 'text-anchor': 'middle', class: 'search-key' }, `key ${key}`));
    const end = body.appendChild(svg('text', { x: 170, y: leaf + 48, 'text-anchor': 'middle', class: 'search-end' }));
    parts = { plan, lv, blocks, dots, path: path.reverse(), countA, countB, end };
  }

  const total = () => parts.plan.length + parts.lv.length;

  function draw() {
    const { plan, lv, blocks, dots, path, countA, countB, end } = parts;
    const nb = Math.min(done, plan.length);
    const nt = Math.max(0, done - plan.length);
    const readA = new Set(plan.slice(0, nb).map((p) => p.block));
    blocks.forEach((b, i) => b.classList.toggle('is-read', readA.has(i)));
    dots.forEach(({ drop, dot }, k) => {
      for (const node of [drop, dot]) node.classList.toggle('search-hidden', k >= nb);
      dot.classList.toggle('is-current', k === nb - 1 && nt === 0);
    });
    path.forEach(({ node, edge }, l) => {
      node.classList.toggle('is-read', l < nt);
      if (edge) edge.classList.toggle('is-read', l < nt - 1);
    });
    countA.textContent = `${readA.size} block read${readA.size === 1 ? '' : 's'}`;
    countB.textContent = `${nt} block read${nt === 1 ? '' : 's'}`;
    const finished = done === total();
    end.textContent = `binary search ${readA.size} reads · B-tree ${lv.length} reads`;
    end.classList.toggle('search-hidden', !finished);
    statBinary.textContent = String(readA.size);
    statTree.textContent = String(nt);
    statStep.textContent = `${done} of ${total()}`;
    step.disabled = finished;
    figure.classList.toggle('is-best', finished);

    let text;
    const blocksN = N / B;
    if (done === 0) text = `The keys 1 to ${N}, sorted and stored ${B} to a block: ${blocksN} blocks on disk. A block once read stays in memory, so looking at it again is free. Step runs a binary search for key ${key}, one probe at a time, then the same lookup in a B-tree whose nodes are blocks of ${B}.`;
    else if (nt === 0) {
      const p = plan[nb - 1];
      const k = p.mid + 1;
      const cost = p.fresh ? `It is in block ${p.block + 1}, not in memory yet: 1 read.` : `It is in block ${p.block + 1}, already in memory: free.`;
      const next = k === key ? `Found. Binary search read ${readA.size} blocks: its first probes are far apart, a new block each, and only the last ones fall inside a block it already has.` : key > k ? `${key} is larger, so the search keeps the right half.` : `${key} is smaller, so the search keeps the left half.`;
      text = `Probe ${nb}: key ${k}. ${cost} ${next}`;
    } else {
      const l = nt - 1;
      const level = lv.length - 1 - l;
      const width = B ** (level + 1);
      const j = path[l].index;
      const lo = j * width + 1;
      const hi = Math.min(N, (j + 1) * width);
      if (level === 0) text = `The leaf block holds keys ${lo} to ${hi}, and ${key} is there. The B-tree read ${lv.length} blocks, one per level: about log_B N = log_${B} ${N}. `;
      else text = `${l === 0 ? 'The root' : 'A block one level down'}: its entries split keys ${lo} to ${hi} into ${Math.min(B, Math.ceil((hi - lo + 1) / B ** level))} ranges, and ${key} is in one of them. 1 read, then go down.`;
      if (finished) {
        const plain = B === 2 ? 'With B = 2 a B-tree is just a binary tree, and it gains nothing.' : 'Each B-tree read cuts the keys B ways; each binary search read only halves them.';
        text += `${plain} With 64 keys the gap is small; with 400,000 rows in 4 KiB pages it is 14 reads against 3.`;
      }
    }
    if (say.textContent !== text) say.textContent = text;
  }
  function labels() {
    sizeLabel.textContent = `B = ${B}`;
    keyLabel.textContent = `key ${key}`;
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (done < total()) done += 1;
    draw();
    if (done < total()) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === total()) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = total();
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, done === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < total()) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  const change = () => {
    stop();
    B = SIZES[Number(size.value)];
    key = Number(keyInput.value);
    done = 0;
    labels();
    build();
    draw();
  };
  size.addEventListener('input', change);
  keyInput.addEventListener('input', change);

  labels();
  build();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="search"]')) mount(img);
