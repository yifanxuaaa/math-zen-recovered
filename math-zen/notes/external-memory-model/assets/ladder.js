// The movable version of ladder.svg, drawn by tools/figures/external-memory-model.py.
//
// The memory hierarchy as a ladder on a log scale, revealed one rung per step,
// from the L1 cache down to a hard disk. Each rung shows the latency measured
// on an Apple M3 Max (2026), the classic table's figure as an open mark
// (Norvig 2001; the SSD row from the ~2012 table), and the same time on a
// human scale: if an L1 load took 1 second. The numbers are those of the
// figure script. Play reveals every rung, Step one, Reset hides them. Nothing
// moves until a button is pressed; with reduced motion Play shows the last
// step at once.
const NS = 'http://www.w3.org/2000/svg';
const X0 = 112;
const X1 = 328;
const LO = -1;
const HI = 8;
const TOP = 50;
const ROW = 40;
const GAP = 1300;
const L1 = 1.55;
const RUNGS = [
  { name: 'L1 cache', size: '128 KiB a core', ns: 1.55, then: 0.5, what: 'random load',
    say: 'L1 cache: 128 KiB beside each core. A load from a random place in it took 1.55 ns. Data moves between the caches and RAM in lines of 128 bytes on this Mac, never one byte at a time. This is the unit of the human scale: call it 1 second.' },
  { name: 'L2 cache', size: '16 MiB', ns: 9.3, then: 7, what: 'random load',
    say: 'L2 cache: 16 MiB shared by five cores, 9.3 ns, six times L1. On the human scale, 6 seconds.' },
  { name: 'RAM', size: '36 GiB', ns: 190, then: 100, what: 'random load',
    say: 'RAM: 36 GiB, about 190 ns for a load at a random place (150 to 230 ns over the runs), 120 times L1: 2 minutes on the human scale. The 2001 table said 100 ns.' },
  { name: 'OS page cache', size: 'part of RAM', ns: 1600, then: null, what: '4 KiB pread',
    say: 'The OS page cache is not separate hardware: it is RAM the operating system fills with file pages it has read. A 4 KiB pread that finds its page there took 1.6 µs, a system call and a copy: 17 minutes on the human scale.' },
  { name: 'SSD', size: '1 TB', ns: 86000, then: 150000, what: '4 KiB pread',
    say: 'SSD: 1 TB, read in blocks of 4 KiB. A 4 KiB pread at a random place, with the OS cache bypassed, took 86 µs, 54 times the cached read: 15 hours on the human scale. The ~2012 table said 150 µs.' },
  { name: 'Hard disk', size: 'not in this Mac', ns: null, then: 8000000, what: 'seek',
    say: 'A hard disk has to move its arm and wait for the platter to turn: about 8 ms a seek in the 2001 table, 60 days on the human scale. This Mac has none. Databases were designed when every page read paid this; an SSD cuts it about a hundredfold, yet one read still costs hundreds of RAM loads.' },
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
const xOf = (ns) => X0 + ((Math.log10(ns) - LO) / (HI - LO)) * (X1 - X0);
const dur = (ns) => {
  const g = (v) => String(Number(v.toPrecision(3)));
  if (ns < 1000) return `${g(ns)} ns`;
  if (ns < 1e6) return `${g(ns / 1e3)} µs`;
  return `${g(ns / 1e6)} ms`;
};
const human = (s) => {
  for (const [unit, size] of [['days', 86400], ['hours', 3600], ['minutes', 60]]) if (s >= 2 * size) return `${Math.round(s / size)} ${unit}`;
  return Math.round(s) === 1 ? '1 second' : `${Math.round(s)} seconds`;
};
const diamond = (x, y, h) => `M${x} ${y - h / 2 - 1}L${x + 4} ${y}L${x} ${y + h / 2 + 1}L${x - 4} ${y}Z`;

function addStyle() {
  if (document.getElementById('ladder-style')) return;
  const style = document.createElement('style');
  style.id = 'ladder-style';
  style.textContent = `
.live .ladder-grid { stroke: var(--color-rule); stroke-width: 0.6; }
.live .ladder-bar { fill: color-mix(in srgb, var(--color-plot-goal) 16%, var(--color-figure)); stroke: var(--color-plot-goal); stroke-width: 1; }
.live .ladder-grow { transform-box: fill-box; transform-origin: 0 50%; transition: transform 500ms ease-out; }
.live .ladder-grow.ladder-hidden { opacity: 1; transform: scaleX(0); }
.live .ladder-then { fill: var(--color-figure); stroke: var(--color-plot-rule); stroke-width: 1.3; transition: opacity 300ms; }
.live svg text.ladder-name { fill: var(--color-ink); font-size: 11px; font-weight: 600; }
.live svg text.ladder-size, .live svg text.ladder-tick { font-size: 9px; }
.live svg text.ladder-note { fill: var(--color-ink); font-size: 9px; transition: opacity 300ms; }
.live .ladder-row.is-current text.ladder-name { fill: var(--color-plot-goal); }
.live .ladder-hidden, .live svg text.ladder-hidden { opacity: 0; }
.live .live-controls.ladder-controls button:disabled { opacity: 0.45; cursor: default; }
.live .ladder-stats dd { font-size: 1rem; overflow-wrap: anywhere; }
@media (max-width: 520px) { .live .ladder-stats dd { font-size: 0.875rem; } }
@media (prefers-reduced-motion: reduce) { .live .ladder-grow, .live .ladder-then, .live svg text.ladder-note { transition: none; } }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const H = TOP + RUNGS.length * ROW + 26;
  const view = svg('svg', { viewBox: `0 0 340 ${H}`, role: 'img', 'aria-label': 'The memory hierarchy as a ladder on a log scale: L1 cache, L2 cache, RAM, the OS page cache, an SSD and a hard disk, each rung slower than the one above. Step reveals one rung, with its measured latency and the classic table figure.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'The memory hierarchy, fast to slow'));
  for (let d = LO; d <= HI; d += 1) {
    const x = xOf(10 ** d);
    view.append(svg('line', { x1: x, y1: TOP - 6, x2: x, y2: TOP + RUNGS.length * ROW - 6, class: 'ladder-grid' }));
    const label = { 0: '1 ns', 3: '1 µs', 6: '1 ms' }[d];
    if (label) view.append(svg('text', { x, y: TOP - 10, 'text-anchor': 'middle', class: 'ladder-tick' }, label));
  }
  const rows = RUNGS.map((r, i) => {
    const y = TOP + i * ROW;
    const g = view.appendChild(svg('g', { class: 'ladder-row' }));
    g.append(svg('text', { x: 12, y: y + 10, class: 'ladder-name' }, r.name));
    g.append(svg('text', { x: 12, y: y + 23, class: 'ladder-size' }, r.size));
    const bar = r.ns ? g.appendChild(svg('rect', { x: X0, y: y + 1, width: xOf(r.ns) - X0, height: 11, rx: 2, class: 'ladder-bar ladder-grow ladder-hidden' })) : null;
    const then = r.then ? g.appendChild(svg('path', { d: diamond(xOf(r.then), y + 6.5, 13), class: 'ladder-then' })) : null;
    const text = r.ns ? `${dur(r.ns)} a ${r.what}${r.then ? `   (then: ${dur(r.then)})` : ''}` : `about ${dur(r.then)} a ${r.what} (cited)`;
    const note = g.appendChild(svg('text', { x: X0, y: y + 25, class: 'ladder-note' }, text));
    return { g, bar, then, note };
  });
  const ly = TOP + RUNGS.length * ROW + 4;
  view.append(svg('rect', { x: 12, y: ly, width: 14, height: 9, rx: 2, class: 'ladder-bar' }));
  view.append(svg('text', { x: 30, y: ly + 8, class: 'ladder-size' }, 'measured on this Mac, 2026'));
  view.append(svg('path', { d: diamond(186, ly + 4.5, 11), class: 'ladder-then' }));
  view.append(svg('text', { x: 194, y: ly + 8, class: 'ladder-size' }, 'classic table, 2001 (SSD ~2012)'));
  figure.append(view);

  const controls = html('div', 'live-controls ladder-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats ladder-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statRung = stat('rung');
  const statTime = stat('one access');
  const statHuman = stat('if L1 took 1 s');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(controls, stats, say);

  let shown = 0;
  let timer = 0;

  function draw() {
    rows.forEach(({ g, bar, then, note }, i) => {
      const on = i < shown;
      if (bar) bar.classList.toggle('ladder-hidden', !on);
      if (then) then.classList.toggle('ladder-hidden', !on);
      note.classList.toggle('ladder-hidden', !on);
      g.classList.toggle('is-current', i === shown - 1);
    });
    const r = RUNGS[shown - 1];
    statRung.textContent = r ? r.name : '–';
    const ns = r ? r.ns ?? r.then : null;
    statTime.textContent = ns ? dur(ns) : '–';
    statHuman.textContent = ns ? human(ns / L1) : '–';
    step.disabled = shown === RUNGS.length;
    figure.classList.toggle('is-best', shown === RUNGS.length);
    const text = r ? r.say : 'Six places data can live, from the smallest and fastest to the largest and slowest. Step goes down one rung at a time. The axis is logarithmic: each grid line is ten times slower than the one before it.';
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (shown < RUNGS.length) shown += 1;
    draw();
    if (shown < RUNGS.length) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (shown === RUNGS.length) {
      shown = 0;
      draw();
    }
    if (reduce) {
      shown = RUNGS.length;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, shown === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (shown < RUNGS.length) shown += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    shown = 0;
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="ladder"]')) mount(img);
