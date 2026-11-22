// The movable version of timeline.svg, drawn by tools/figures/external-memory-model.py.
//
// The same 1 MiB, 256 blocks of 4 KiB, read from the SSD three ways with the
// OS cache bypassed and one read at a time: 256 reads at random places,
// 256 reads one after another, and one 1 MiB read. The times are those
// measured on an Apple M3 Max (86 µs and 27 µs per 4 KiB read, 0.36 ms for
// 1 MiB). A clock runs and each lane fills as its blocks arrive. Play runs the
// clock (22 ms of disk time in about 5 seconds), Step moves it to the next
// mark, Reset sets it back to 0. Nothing moves until a button is pressed; with
// reduced motion Play shows the end at once.
const NS = 'http://www.w3.org/2000/svg';
const BLOCKS = 256;
const X0 = 12;
const X1 = 328;
const SPAN = 24;
const LANES = [
  { label: '256 random 4 KiB reads', ms: (BLOCKS * 86) / 1000, cls: 'timeline-rust' },
  { label: '256 sequential 4 KiB reads', ms: (BLOCKS * 27) / 1000, cls: 'timeline-blue' },
  { label: 'one sequential 1 MiB read', ms: 0.36, cls: 'timeline-goal' },
];
const END = Math.max(...LANES.map((l) => l.ms));
const STOPS = [...new Set([...LANES.map((l) => l.ms), ...Array.from({ length: 11 }, (_, i) => 2 * (i + 1))])].filter((t) => t <= END).sort((a, b) => a - b);
const SECONDS = 5.5;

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
const xOf = (ms) => X0 + (ms / SPAN) * (X1 - X0);
const fmtMs = (ms) => (ms < 1 ? `${ms.toFixed(2)} ms` : `${ms.toFixed(1)} ms`);

function addStyle() {
  if (document.getElementById('timeline-style')) return;
  const style = document.createElement('style');
  style.id = 'timeline-style';
  style.textContent = `
.live .timeline-grid { stroke: var(--color-rule); stroke-width: 0.6; }
.live .timeline-track { fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1; }
.live .timeline-rust { fill: var(--color-plot-rule); }
.live .timeline-blue { fill: var(--color-plot-blue); }
.live .timeline-goal { fill: var(--color-plot-goal); }
.live .timeline-clock { stroke: var(--color-ink); stroke-width: 1.4; }
.live svg text.timeline-label { fill: var(--color-ink); font-size: 11px; font-weight: 600; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round; paint-order: stroke; }
.live svg text.timeline-note { fill: var(--color-ink); font-size: 10px; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round; paint-order: stroke; }
.live svg text.timeline-tick { font-size: 9px; }
.live svg text.timeline-foot { font-size: 10px; }
.live .live-controls.timeline-controls button:disabled { opacity: 0.45; cursor: default; }
.live .timeline-stats dd { font-size: 1rem; }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 244', role: 'img', 'aria-label': 'One MiB read from the SSD three ways: 256 random 4 KiB reads, 256 sequential 4 KiB reads, and one 1 MiB read. A clock runs from 0 to 22 ms and each lane fills as its reads complete.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'The same 1 MiB, read three ways'));
  for (let d = 0; d <= SPAN; d += 4) {
    view.append(svg('line', { x1: xOf(d), y1: 40, x2: xOf(d), y2: 194, class: 'timeline-grid' }));
    view.append(svg('text', { x: xOf(d), y: 208, 'text-anchor': 'middle', class: 'timeline-tick' }, `${d} ms`));
  }
  const clock = view.appendChild(svg('line', { x1: X0, y1: 40, x2: X0, y2: 194, class: 'timeline-clock' }));
  const lanes = LANES.map((lane, i) => {
    const y = 52 + i * 50;
    view.append(svg('text', { x: 12, y, class: 'timeline-label' }, lane.label));
    view.append(svg('rect', { x: X0, y: y + 6, width: X1 - X0, height: 14, rx: 2, class: 'timeline-track' }));
    const bar = view.appendChild(svg('rect', { x: X0, y: y + 6, width: 0, height: 14, rx: 2, class: lane.cls }));
    const note = view.appendChild(svg('text', { y: y + 34, class: 'timeline-note' }));
    return { ...lane, bar, note };
  });
  view.append(svg('text', { x: 170, y: 232, 'text-anchor': 'middle', class: 'timeline-foot' }, 'one read at a time, OS cache bypassed (F_NOCACHE)'));
  figure.append(view);

  const controls = html('div', 'live-controls timeline-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats timeline-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statClock = stat('disk time');
  const statRandom = stat('random: blocks');
  const statSeq = stat('sequential: blocks');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(controls, stats, say);

  let now = 0;
  let frame = 0;
  let last = 0;

  const blocksAt = (lane, t) => Math.min(BLOCKS, Math.floor((t / lane.ms) * BLOCKS + 1e-9));

  function draw() {
    lanes.forEach((lane) => {
      const t = Math.min(now, lane.ms);
      lane.bar.setAttribute('width', String(Math.max(0, xOf(t) - X0)));
      const done = now >= lane.ms - 1e-9;
      const text = done ? `done at ${fmtMs(lane.ms)}` : `${blocksAt(lane, now)} of ${BLOCKS} blocks`;
      const x = xOf(t) + 4;
      lane.note.setAttribute('x', String(x < 260 ? x : xOf(t) - 4));
      lane.note.setAttribute('text-anchor', x < 260 ? 'start' : 'end');
      lane.note.textContent = text;
    });
    clock.setAttribute('x1', String(xOf(now)));
    clock.setAttribute('x2', String(xOf(now)));
    statClock.textContent = fmtMs(now);
    statRandom.textContent = String(blocksAt(lanes[0], now));
    statSeq.textContent = String(blocksAt(lanes[1], now));
    const finished = now >= END - 1e-9;
    step.disabled = finished;
    figure.classList.toggle('is-best', finished);
    let text;
    if (now === 0) text = 'The same 256 blocks of 4 KiB, three ways, one request at a time, with the OS cache turned off so that every read goes to the SSD. Press Play to run the clock, or Step to jump to the next mark.';
    else if (now < 1) text = 'The single 1 MiB read is already done, at 0.36 ms: the SSD streams the blocks one after another with one request. The two other lanes have read a handful of blocks each.';
    else if (now < lanes[1].ms - 1e-9) text = `At ${fmtMs(now)} the sequential 4 KiB reads have ${blocksAt(lanes[1], now)} blocks, the random ones ${blocksAt(lanes[0], now)}. Each read pays a fixed price before any data moves; reads in order pay less of it, probably because the drive fetches the next blocks before they are asked for.`;
    else if (!finished) text = `The sequential 4 KiB reads finished at 6.9 ms. The random reads have ${blocksAt(lanes[0], now)} blocks and are still going: every one of them is a separate trip.`;
    else text = 'The random reads finish at 22 ms: 60 times the single sequential read, for the same bytes. On a spinning disk the gap is larger still, since every random read waits for the arm. This is why databases keep related rows on the same page, read pages in order when they can, and count random page reads above all.';
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = 'Play';
  }
  function run(ts) {
    if (!figure.isConnected) return stop();
    if (last) now = Math.min(END, now + ((ts - last) / 1000) * (END / SECONDS));
    last = ts;
    draw();
    if (now < END) frame = requestAnimationFrame(run);
    else stop();
  }
  play.addEventListener('click', () => {
    if (frame) return stop();
    if (now >= END) {
      now = 0;
      draw();
    }
    if (reduce) {
      now = END;
      return draw();
    }
    play.textContent = 'Pause';
    last = 0;
    frame = requestAnimationFrame(run);
  });
  step.addEventListener('click', () => {
    stop();
    now = STOPS.find((t) => t > now + 1e-9) ?? END;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    now = 0;
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="timeline"]')) mount(img);
