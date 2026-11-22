// The movable version of scan.svg, drawn by tools/figures/external-memory-model.py.
//
// Two scans over the same 48 items, stored 8 to a block. The top one uses
// every item; the bottom one uses only the first item of each block. Each step
// reads one more block in both: the block turns from dashed to read, its used
// items go green and its unused items pale. The counters show that both pay
// the same block reads. Play reads every block, Step one, Reset starts over.
// Nothing moves until a button is pressed; with reduced motion Play shows the
// last step at once.
const NS = 'http://www.w3.org/2000/svg';
const N = 48;
const B = 8;
const BLOCKS = N / B;
const X0 = 14;
const CELL = 6.5;
const GAP = 800;
const ROWS = [
  { y: 44, label: 'Use every item', used: () => true },
  { y: 120, label: 'Use one item per block', used: (i) => i % B === 0 },
];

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

function addStyle() {
  if (document.getElementById('scan-style')) return;
  const style = document.createElement('style');
  style.id = 'scan-style';
  style.textContent = `
.live .scan-cell { fill: var(--color-figure); stroke: var(--color-figure); stroke-width: 0.6; transition: fill 250ms; }
.live .scan-cell.is-used { fill: var(--color-plot-goal); }
.live .scan-cell.is-idle { fill: color-mix(in srgb, var(--color-plot-goal) 7%, var(--color-figure)); }
.live .scan-block { fill: none; stroke: var(--color-muted); stroke-width: 1.2; }
.live .scan-block.is-unread { stroke: var(--color-rule); stroke-dasharray: 3 3; }
.live .scan-cursor { fill: none; stroke: var(--color-ink); stroke-width: 2; transition: transform 300ms ease-in-out, opacity 200ms; }
.live svg text.scan-label { fill: var(--color-ink); font-size: 11px; font-weight: 600; }
.live svg text.scan-count { fill: var(--color-ink); font-size: 10px; }
.live svg text.scan-end { fill: var(--color-plot-goal); font-size: 12px; font-weight: 600; transition: opacity 250ms; }
.live .scan-hidden, .live svg text.scan-hidden { opacity: 0; }
.live .live-controls.scan-controls button:disabled { opacity: 0.45; cursor: default; }
.live .scan-stats dd { font-size: 1rem; }
@media (prefers-reduced-motion: reduce) { .live .scan-cell, .live .scan-cursor, .live svg text.scan-end { transition: none; } }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 202', role: 'img', 'aria-label': 'Two scans over 48 items stored 8 to a block. The top scan uses every item, the bottom one only the first item of each block. Step reads one block in both; both always have read the same number of blocks.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'A scan reads whole blocks'));
  const rows = ROWS.map(({ y, label, used }) => {
    view.append(svg('text', { x: 12, y, class: 'scan-label' }, label));
    const cells = [];
    for (let i = 0; i < N; i += 1) cells.push(view.appendChild(svg('rect', { x: X0 + i * CELL, y: y + 8, width: CELL, height: 20, class: 'scan-cell' })));
    const blocks = [];
    for (let b = 0; b < BLOCKS; b += 1) blocks.push(view.appendChild(svg('rect', { x: X0 + b * B * CELL, y: y + 8, width: B * CELL, height: 20, rx: 2, class: 'scan-block' })));
    const cursor = view.appendChild(svg('rect', { x: X0 - 3, y: y + 5, width: B * CELL + 6, height: 26, rx: 4, class: 'scan-cursor' }));
    const count = view.appendChild(svg('text', { x: 12, y: y + 44, class: 'scan-count' }));
    return { cells, blocks, cursor, count, used };
  });
  const end = view.appendChild(svg('text', { x: 170, y: 192, 'text-anchor': 'middle', class: 'scan-end' }, `The same ${BLOCKS} reads: the cost is in the blocks.`));
  figure.append(view);

  const controls = html('div', 'live-controls scan-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats scan-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statReads = stat('block reads, each');
  const statAll = stat('items used, top');
  const statOne = stat('items used, bottom');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(controls, stats, say);

  let read = 0;
  let timer = 0;

  function draw() {
    const counts = rows.map(({ cells, blocks, cursor, count, used }) => {
      let n = 0;
      cells.forEach((cell, i) => {
        const isRead = Math.floor(i / B) < read;
        const isUsed = isRead && used(i);
        if (isUsed) n += 1;
        cell.classList.toggle('is-used', isUsed);
        cell.classList.toggle('is-idle', isRead && !isUsed);
      });
      blocks.forEach((block, b) => block.classList.toggle('is-unread', b >= read));
      if (read > 0 && read < BLOCKS) {
        cursor.style.transform = `translate(${(read - 1) * B * CELL}px, 0)`;
        cursor.classList.remove('scan-hidden');
      } else {
        cursor.classList.add('scan-hidden');
        cursor.style.transform = '';
      }
      count.textContent = `${read} block read${read === 1 ? '' : 's'} · ${n} item${n === 1 ? '' : 's'} used`;
      return n;
    });
    end.classList.toggle('scan-hidden', read < BLOCKS);
    statReads.textContent = `${read} of ${BLOCKS}`;
    statAll.textContent = String(counts[0]);
    statOne.textContent = String(counts[1]);
    step.disabled = read === BLOCKS;
    figure.classList.toggle('is-best', read === BLOCKS);
    let text;
    if (read === 0) text = `${N} items on disk, ${B} to a block, ${BLOCKS} blocks. Both scans want something from every block: the top one every item, the bottom one a single item of each. Step reads one block.`;
    else if (read < BLOCKS) text = `Block ${read} is read whole, ${B} items, into memory. The top scan uses all ${B}; the bottom one uses 1 and ignores the other ${B - 1}, but it has paid for them already: ${read} read${read === 1 ? '' : 's'} each.`;
    else text = `Both scans read ${BLOCKS} blocks. The top one used ${N} items, the bottom one ${BLOCKS}, eight times fewer, for the same cost. Touching one byte of a block costs as much as reading all of it, so a scan costs N/B block reads, whatever it does with the items.`;
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (read < BLOCKS) read += 1;
    draw();
    if (read < BLOCKS) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (read === BLOCKS) {
      read = 0;
      draw();
    }
    if (reduce) {
      read = BLOCKS;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, read === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (read < BLOCKS) read += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    read = 0;
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="scan"]')) mount(img);
