// The movable version of cursor.svg, drawn by tools/figures/big-o-and-cost.py.
//
// A B-tree of height 3 (a root, 3 interior pages, 9 leaves of 3 rows, 27 rows)
// and a cursor that visits its rows in order, the way Lesson 3's walk does: it
// keeps the pages on its path from the root, and reads a page only the first
// time it reaches it. Each step moves to the next row. A row in the same leaf
// costs no read; the first row of the next leaf costs 1; crossing to the next
// interior page costs 2, the interior page and its first leaf. Bars record
// the reads of each step. Play visits every row, Step one, Reset starts over.
// Nothing moves until a button is pressed; with reduced motion Play shows the
// last step at once.
const NS = 'http://www.w3.org/2000/svg';
const F = 3;
const R = 3;
const LEAVES = F * F;
const ROWS = LEAVES * R;
const PITCH = 38;
const LEAF = 30;
const LX = 13;
const BX0 = 40;
const BX1 = 348;
const BASE = 240;
const UNIT = 14;
const GAP = 650;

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
// The page reads of the step that reaches row i (0-based).
const readsAt = (i) => (i === 0 ? 3 : i % R ? 0 : (i / R) % F ? 1 : 2);
const READS = Array.from({ length: ROWS }, (_, i) => readsAt(i));

function addStyle() {
  if (document.getElementById('cursor-style')) return;
  const style = document.createElement('style');
  style.id = 'cursor-style';
  style.textContent = `
.live .cursor-page { fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1.2; stroke-dasharray: 3 3; transition: fill 250ms; }
.live .cursor-page.is-read { fill: color-mix(in srgb, var(--color-plot-goal) 16%, var(--color-figure)); stroke: var(--color-plot-goal); stroke-dasharray: none; }
.live .cursor-page.is-held { stroke: var(--color-ink); stroke-width: 2.2; stroke-dasharray: none; }
.live .cursor-edge { stroke: var(--color-rule); stroke-width: 1; }
.live .cursor-edge.is-held { stroke: var(--color-ink); stroke-width: 1.8; }
.live .cursor-row { fill: var(--color-rule); stroke: none; transition: fill 250ms; }
.live .cursor-row.is-done { fill: var(--color-plot-goal); }
.live .cursor-row.is-current { fill: var(--color-plot-rule); }
.live .cursor-one { fill: var(--color-plot-goal); stroke: none; }
.live .cursor-more { fill: var(--color-plot-rule); stroke: none; }
.live .cursor-grid { stroke: var(--color-rule); stroke-width: 0.6; }
.live .cursor-axis { stroke: var(--color-muted); stroke-width: 1; }
.live svg text.cursor-text { font-size: 12px; }
.live svg text.cursor-ink { fill: var(--color-ink); font-size: 12px; }
.live svg text.cursor-head { fill: var(--color-ink); font-size: 12px; font-weight: 600; }
.live .live-controls.cursor-controls button:disabled { opacity: 0.45; cursor: default; }
.live .cursor-stats dd { font-size: 1rem; }
@media (prefers-reduced-motion: reduce) { .live .cursor-page, .live .cursor-row { transition: none; } }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 360 284', role: 'img', 'aria-label': 'A B-tree of height 3 with 9 leaves of 3 rows. A cursor visits the rows in order; the pages it holds, root to leaf, are outlined, and pages already read are filled. Bars below give the page reads at each step: most steps read nothing, a step into a new leaf reads 1 page, a step into a new interior page reads 2.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'A cursor walks the rows in order'));
  const leafX = Array.from({ length: LEAVES }, (_, j) => LX + j * PITCH);
  const midX = Array.from({ length: F }, (_, i) => leafX[F * i + 1] + LEAF / 2);
  const rootX = midX[1];
  const upEdges = midX.map((cx) => view.appendChild(svg('line', { x1: rootX, y1: 58, x2: cx, y2: 84, class: 'cursor-edge' })));
  const downEdges = leafX.map((x, j) => view.appendChild(svg('line', { x1: midX[Math.floor(j / F)], y1: 102, x2: x + LEAF / 2, y2: 128, class: 'cursor-edge' })));
  const root = view.appendChild(svg('rect', { x: rootX - 28, y: 40, width: 56, height: 18, rx: 2, class: 'cursor-page' }));
  view.append(svg('text', { x: rootX, y: 53, 'text-anchor': 'middle', class: 'cursor-ink' }, 'root'));
  const mids = midX.map((cx) => view.appendChild(svg('rect', { x: cx - 28, y: 84, width: 56, height: 18, rx: 2, class: 'cursor-page' })));
  const leaves = leafX.map((x) => view.appendChild(svg('rect', { x, y: 128, width: LEAF, height: 18, rx: 2, class: 'cursor-page' })));
  const rows = Array.from({ length: ROWS }, (_, i) => view.appendChild(svg('rect', { x: leafX[Math.floor(i / R)] + 2 + (i % R) * 9, y: 132, width: 8, height: 10, rx: 1, class: 'cursor-row' })));
  const where = view.appendChild(svg('text', { x: 12, y: 166, class: 'cursor-ink' }));
  view.append(svg('text', { x: 12, y: 184, class: 'cursor-head' }, 'Page reads at each step'));
  const pitch = (BX1 - BX0) / ROWS;
  for (let v = 0; v <= 3; v += 1) {
    const y = BASE - v * UNIT;
    view.append(svg('line', { x1: BX0, y1: y, x2: BX1, y2: y, class: v ? 'cursor-grid' : 'cursor-axis' }));
    view.append(svg('text', { x: BX0 - 6, y: y + 4, 'text-anchor': 'end', class: 'cursor-text' }, String(v)));
  }
  const bars = READS.map((r, i) => view.appendChild(svg('rect', { x: BX0 + i * pitch + pitch * 0.15, y: BASE - r * UNIT, width: pitch * 0.7, height: r * UNIT, rx: 0.5, class: r > 1 ? 'cursor-more' : 'cursor-one' })));
  for (const row of [1, 10, 19, 27]) view.append(svg('text', { x: BX0 + (row - 0.5) * pitch, y: BASE + 16, 'text-anchor': 'middle', class: 'cursor-text' }, String(row)));
  view.append(svg('text', { x: 12, y: BASE + 16, class: 'cursor-text' }, 'row'));
  const sum = view.appendChild(svg('text', { x: 12, y: 276, class: 'cursor-ink' }));
  figure.append(view);

  const controls = html('div', 'live-controls cursor-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats cursor-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statRow = stat('row');
  const statStep = stat('reads this step');
  const statMean = stat('reads per row');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(controls, stats, say);

  let done = 0;
  let timer = 0;

  function draw() {
    const cur = done - 1;
    const leaf = cur >= 0 ? Math.floor(cur / R) : -1;
    const mid = leaf >= 0 ? Math.floor(leaf / F) : -1;
    root.classList.toggle('is-read', done > 0);
    root.classList.toggle('is-held', done > 0 && done < ROWS);
    mids.forEach((m, i) => {
      m.classList.toggle('is-read', done > 0 && i <= mid);
      m.classList.toggle('is-held', done < ROWS && i === mid);
    });
    upEdges.forEach((e, i) => e.classList.toggle('is-held', done < ROWS && i === mid));
    leaves.forEach((l, j) => {
      l.classList.toggle('is-read', done > 0 && j <= leaf);
      l.classList.toggle('is-held', done < ROWS && j === leaf);
    });
    downEdges.forEach((e, j) => e.classList.toggle('is-held', done < ROWS && j === leaf));
    rows.forEach((r, i) => {
      r.classList.toggle('is-done', i < cur);
      r.classList.toggle('is-current', i === cur);
    });
    bars.forEach((b, i) => { b.style.visibility = i < done ? 'visible' : 'hidden'; });
    const total = READS.slice(0, done).reduce((a, b) => a + b, 0);
    const reads = cur >= 0 ? READS[cur] : 0;
    where.textContent = done === 0 ? 'cursor: not started'
      : done === ROWS ? `all ${ROWS} rows visited; every page read once`
        : `cursor holds: root › interior ${mid + 1} › leaf ${leaf + 1}, row ${done}`;
    sum.textContent = done ? `${total} read${total === 1 ? '' : 's'} for ${done} row${done === 1 ? '' : 's'}: ${(total / done).toFixed(2)} a row; worst step 3` : '';
    statRow.textContent = done ? `${done} of ${ROWS}` : '–';
    statStep.textContent = done ? String(reads) : '–';
    statMean.textContent = done ? (total / done).toFixed(2) : '–';
    step.disabled = done === ROWS;
    figure.classList.toggle('is-best', done === ROWS);
    let text;
    if (done === 0) text = `A table of ${ROWS} rows in a B-tree of height 3: a root, ${F} interior pages and ${LEAVES} leaves of ${R} rows. A dashed page has not been read yet. Step moves the cursor to the next row.`;
    else if (cur === 0) text = 'The first row: the cursor goes down from the root, reading the root, an interior page and the first leaf. 3 reads, one per level: h.';
    else if (reads === 0) text = `Row ${done} is in the leaf the cursor already holds: no read at all, just the next cell.`;
    else if (reads === 1) text = `Row ${done} starts the next leaf. The cursor goes back up one level, to the interior page it still holds, and reads the leaf: 1 read.`;
    else text = `Row ${done} starts a leaf under the next interior page. The cursor climbs to the root, which it holds, then reads the interior page and its first leaf: 2 reads, h − 1, the most any later step costs.`;
    if (done === ROWS) text = `Done: ${total} reads for ${ROWS} rows, every page of the tree once. One step cost up to 3, but most cost nothing: ${(total / ROWS).toFixed(2)} reads a row. The ${LEAVES} leaves alone give 1/r = ${(1 / R).toFixed(2)}; the ${1 + F} pages above them add the rest, about one for every f − 1 = ${F - 1} leaves. In big.db, with 36 rows a leaf and 384 children, it is about 1/36 of a read a row.`;
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (done < ROWS) done += 1;
    draw();
    if (done < ROWS) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === ROWS) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = ROWS;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, done === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < ROWS) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cursor"]')) mount(img);
