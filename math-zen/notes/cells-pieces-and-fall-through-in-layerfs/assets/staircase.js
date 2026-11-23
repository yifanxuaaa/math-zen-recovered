// The movable version of staircase.svg: "The shrink staircase".
//
// One layer of a file, 16 cells. Each square is a row of the Notebook at the height of
// the epoch it was written in (its stamp). The layer's epoch rises only when the file
// shrinks, and each shrink adds a step: the new size rounded up to a cell (its boundary)
// and the new epoch. A row is stale when its stamp is below the epoch of the newest step
// at or before its cell: drawn, it sits under the staircase line. A new step replaces every
// step at or above its boundary, so the steps that remain rise together. A row written at
// the current epoch is never stale and needs no check; any other row is checked by a
// binary search of the steps.
//
// LayerFS 2.0 at 8676948f10, engine/crates/layerfs-overlay/src/payload/layers.rs: stale
// (the binary search), shrink (the new step goes at the depth of the first step whose
// boundary is at or above the new one; the steps above are abandoned with the height);
// a write over a stale row replaces it (payload/stream.rs, write_whole and write_part).
// Sizes here are whole cells, so no row is cut; the cells and epochs are illustrative.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript staircase.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 280;
const dwell = (text) => Math.max(4000, 60 * text.length);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = (q) => 1 - (1 - q) ** 3;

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
const mix = (c, p) => `color-mix(in oklab, ${c} ${p}%, var(--color-figure))`;
const ORANGE = 'var(--color-plot-orange)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';

const CELLS = 16;
const X = (c) => 44 + c * 18;          // left edge of cell c; 16 cells end at 332
const Y = (e) => 196 - 40 * e;          // centre of a row stamped e
const LINE = (e) => Y(e) + 15;          // the staircase drawn just under rows of its epoch

// the epoch of the newest step at or before cell c
const level = (steps, c) => steps.reduce((e, [b, ep]) => (b <= c ? ep : e), 0);

function fresh() {
  return {
    head: 'One layer of a file', rows: Array(CELLS).fill(0), born: Array(CELLS).fill(0),
    size: CELLS, epoch: 0, steps: [], abandoned: [], rise: null, check: null, visited: 0,
  };
}
const shrink = (s, t, to, epoch) => {
  const kept = s.steps.filter(([b]) => b < to);
  const gone = s.steps.filter(([b]) => b >= to);
  const from = level(s.steps, to);
  if (t < 1) s.rise = { b: to, from, e: epoch, q: ease(seg(t, 0.1, 0.8)) };
  if (gone.length) s.abandoned = gone.map(([b, e]) => [b, e, 1 - seg(t, 0, 0.5)]);
  s.size = Math.min(s.size, to);
  if (t >= 0.8) {
    s.steps = [...kept, [to, epoch]]; s.epoch = epoch; s.abandoned = []; s.rise = null;
  }
};
const write = (s, t, a, b) => {
  for (let c = a; c < b; c += 1) if (t >= (c - a + 1) / (b - a + 1)) { s.rows[c] = s.epoch; s.born[c] = 1; }
  s.size = Math.max(s.size, Math.round(lerp(s.size, b, seg(t, 0, 1))));
  if (t >= 1) s.size = Math.max(s.size, b);
};

const STEPS = [
  { say: 'A file of 16 cells, written once. Each square is a row, drawn at the height of the epoch it was written in: all 0 so far. Press Play or Step.',
    dur: 0, apply() {} },
  { head: 'Shrink to 12 cells',
    say: 'Shrink to 12 cells: the layer’s epoch becomes 1, and a step rises at cell 12. Rows 12 to 15 end up under it: stale, though none was touched.',
    dur: 1600, apply(s, t) { shrink(s, t, 12, 1); } },
  { head: 'Grow again',
    say: 'The file grows again: cells 12 and 13 are written at epoch 1, on the step, so they count. Each new row replaces the stale one in its cell.',
    dur: 1200, apply(s, t) { write(s, t, 12, 14); } },
  { head: 'Shrink to 6 cells',
    say: 'Shrink to 6: epoch 2, a step at cell 6. It replaces the step at 12, which stood at or above it, so the steps left always rise: a staircase.',
    dur: 1800, apply(s, t) { shrink(s, t, 6, 2); } },
  { head: 'Write cells 6 to 9',
    say: 'Cells 6 to 9 are written again at epoch 2. A row stamped with the layer’s current epoch is live without any check.',
    dur: 1200, apply(s, t) { write(s, t, 6, 10); } },
  { head: 'Shrink to 8 cells',
    say: 'Shrink to 8: epoch 3, a step at cell 8, above the one at 6. Rows 8 and 9 fall under it; rows 6 and 7 still stand on their step.',
    dur: 1600, apply(s, t) { shrink(s, t, 8, 3); } },
  { head: 'Is cell 7’s row stale?',
    say: 'Is the row at cell 7 stale? A binary search of the steps finds the newest at or before cell 7: boundary 6, epoch 2. Its stamp is 2: it counts.',
    dur: 1400, apply(s, t) { s.check = { cell: 7, q: ease(t) }; } },
  { head: 'Is cell 13’s row stale?',
    say: 'The row at cell 13: the newest step at or before it is at 8, epoch 3. Its stamp, 1, is lower, so it is stale. Maintenance deletes it later.',
    dur: 1400, apply(s, t) { s.check = { cell: 13, q: ease(t) }; } },
];

function stateAt(k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    s.check = null;
    STEPS[j].apply(s, j === k ? t : 1);
    if (STEPS[j].head) s.head = STEPS[j].head;
  }
  return s;
}
const staleCount = (s) => s.rows.filter((stamp, c) => stamp < level(s.steps, c)).length;

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
  const rect = (x, y, w, h, style, rx = 2) => add(svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }));

  text(10, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  text(330, 18, `layer epoch ${s.epoch}`, `fill: ${MUTED}`, 'end');

  // epochs
  for (let e = 0; e <= 3; e += 1) {
    add(svg('line', { x1: X(0), y1: Y(e), x2: X(CELLS), y2: Y(e), style: `stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 2 3` }));
    text(X(0) - 6, Y(e) + 4, String(e), `fill: ${MUTED}`, 'end');
  }
  text(10, Y(3) - 22, 'epoch a row was written in', `fill: ${MUTED}`);

  // the staircase: the region under it is stale
  const pts = [[X(0), LINE(0)]];
  for (const [b, e] of s.steps) pts.push([X(b), pts[pts.length - 1][1]], [X(b), LINE(e)]);
  pts.push([X(CELLS), pts[pts.length - 1][1]]);
  const under = `M ${pts.map(([x, y]) => `${x} ${y}`).join(' L ')} L ${X(CELLS)} ${LINE(0)} L ${X(0)} ${LINE(0)} Z`;
  add(svg('path', { d: under, style: `fill: ${mix(MUTED, 12)}; stroke: none` }));
  if (s.rise) {
    const y = lerp(LINE(s.rise.from), LINE(s.rise.e), s.rise.q);
    rect(X(s.rise.b), y, X(CELLS) - X(s.rise.b), LINE(s.rise.from) - y, `fill: ${mix(MUTED, 12)}; stroke: none`, 0);
    add(svg('path', { d: `M ${X(s.rise.b)} ${LINE(s.rise.from)} L ${X(s.rise.b)} ${y} L ${X(CELLS)} ${y}`, style: `fill: none; stroke: ${TONE}; stroke-width: 2.4` }));
  }
  for (const [b, e, a] of s.abandoned) {
    add(svg('path', { d: `M ${X(b)} ${LINE(level(s.steps.filter(([bb]) => bb < b), b))} L ${X(b)} ${LINE(e)} L ${X(CELLS)} ${LINE(e)}`, style: `fill: none; stroke: ${MUTED}; stroke-width: 1.4; stroke-dasharray: 4 3; opacity: ${a}` }));
  }
  add(svg('path', { d: `M ${pts.map(([x, y]) => `${x} ${y}`).join(' L ')}`, style: `fill: none; stroke: ${INK}; stroke-width: 2` }));
  s.steps.forEach(([b, e], j) => text(X(b) - 4, LINE(e) - 4, `cell ${b}, epoch ${e}`, `fill: ${INK}; font-weight: 600; paint-order: stroke; stroke: ${FIG}; stroke-width: 4px; stroke-linejoin: round`, 'end'));

  // the rows
  for (let c = 0; c < CELLS; c += 1) {
    const stamp = s.rows[c];
    const stale = stamp < level(s.steps, c) || (s.rise && c >= s.rise.b && stamp < s.rise.e && s.rise.q > 0.5);
    rect(X(c) + 2, Y(stamp) - 9, 14, 18, stale
      ? `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 2 2`
      : `fill: ${mix(ORANGE, 45)}; stroke: ${ORANGE}; stroke-width: 1.2`, 2);
  }
  // the size
  const xs = X(s.size);
  add(svg('line', { x1: xs, y1: Y(3) - 14, x2: xs, y2: LINE(0) + 4, style: `stroke: ${INK}; stroke-width: 1.4; stroke-dasharray: 4 3` }));
  text(xs, LINE(0) + 30, `size: ${s.size} cells`, `fill: ${INK}; font-weight: 600`, s.size > 12 ? 'end' : 'middle');

  // the cell axis
  for (let c = 0; c <= CELLS; c += 4) text(X(c), LINE(0) + 14, String(c), `fill: ${MUTED}`, 'middle');
  text(10, LINE(0) + 14, 'cell', `fill: ${MUTED}`);

  // a check: find the newest step at or before the cell, compare the stamp
  if (s.check) {
    const { cell, q } = s.check;
    const e = level(s.steps, cell);
    const stamp = s.rows[cell];
    const cx = X(cell) + 9;
    const y = lerp(Y(3) - 16, LINE(e) - 3, q);
    add(svg('line', { x1: cx, y1: Y(3) - 16, x2: cx, y2: y, style: `stroke: ${INK}; stroke-width: 1.6` }));
    add(svg('path', { d: `M ${cx - 4} ${y - 5} L ${cx} ${y} L ${cx + 4} ${y - 5}`, style: `fill: none; stroke: ${INK}; stroke-width: 1.6` }));
    if (q > 0.6) {
      rect(X(cell), Y(stamp) - 11, 18, 22, `fill: none; stroke: ${INK}; stroke-width: 2`, 3);
      const live = stamp >= e;
      text(10, H - 8, `cell ${cell}: stamp ${stamp} ${live ? '≥' : '<'} epoch ${e} of the step at or before it → ${live ? 'live' : 'stale'}`, `fill: ${INK}; font-weight: 700`);
    }
  } else {
    text(10, H - 8, 'shaded: under the staircase, stale rows that nothing visited', `fill: ${MUTED}`);
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Rows of one file as squares at the height of the epoch they were written in. Each shrink raises the epoch and adds a step; rows under the staircase are stale without being visited, and a binary search of the steps decides whether one row is stale.' });
  const stage = svg('g', { style: 'stroke: none' });
  view.append(stage);
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sSteps = stat('steps in the staircase');
  const sStale = stat('stale rows, left for maintenance');
  const sVisited = stat('rows a shrink visited');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let k = 0;
  let t = 1;
  let mode = 'idle';     // idle | playing | paused
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;

  function render() {
    const s = stateAt(k, t);
    draw(stage, s);
    sSteps.textContent = String(s.steps.length);
    sStale.textContent = String(staleCount(s));
    sVisited.textContent = '0';
    if (say.textContent !== STEPS[k].say) say.textContent = STEPS[k].say;
    step.disabled = k >= STEPS.length - 1;
    play.textContent = mode === 'playing' ? 'Pause' : 'Play';
  }
  function tick(now) {
    if (!figure.isConnected || !running) return;
    if (mode === 'paused') return;
    t = Math.min(1, t + Math.max(0, now - last) / STEPS[k].dur);
    last = now;
    render();
    if (t < 1) { frame = requestAnimationFrame(tick); return; }
    running = false;
    settled();
  }
  function settled() {
    if (mode !== 'playing') return;
    if (k >= STEPS.length - 1) { mode = 'idle'; render(); return; }
    timer = setTimeout(() => go(k + 1), dwell(STEPS[k].say));
  }
  function go(next) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    k = next;
    if (still.matches || !STEPS[k].dur) {
      t = 1; running = false; render(); settled(); return;
    }
    t = 0; running = true; last = performance.now();
    render();
    frame = requestAnimationFrame(tick);
  }

  step.addEventListener('click', () => {
    if (mode !== 'idle') mode = 'idle';
    if (running) { cancelAnimationFrame(frame); running = false; }
    clearTimeout(timer);
    if (k < STEPS.length - 1) go(k + 1); else render();
  });
  play.addEventListener('click', () => {
    if (mode === 'playing') {
      mode = 'paused'; clearTimeout(timer); cancelAnimationFrame(frame); render(); return;
    }
    if (mode === 'paused') {
      mode = 'playing'; render();
      if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else settled();
      return;
    }
    mode = 'playing';
    if (k >= STEPS.length - 1) { k = 0; t = 1; }
    render();
    if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else timer = setTimeout(() => go(k + 1), k === 0 ? 300 : 900);
  });
  reset.addEventListener('click', () => {
    mode = 'idle'; running = false; cancelAnimationFrame(frame); clearTimeout(timer); k = 0; t = 1; render();
  });

  render();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="staircase"]')) mount(img);
