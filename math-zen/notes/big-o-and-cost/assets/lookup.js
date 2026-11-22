// The movable version of lookup.svg, drawn by tools/figures/big-o-and-cost.py.
//
// E table names, kept two ways: in a list, searched from the front, and in a
// hash table of E buckets with chaining, numbered from 0, the bucket chosen by
// 32-bit FNV-1a of the name mod E. Each step looks up one name, in list order, and the last
// step a name that is not there. The compared cells light up in both, and a
// pair of bars records the comparisons of that lookup. The slider sets E from
// 4 to 32. Play runs every lookup, Step one, Reset starts over. Nothing moves
// until a button is pressed; with reduced motion Play shows the last step at
// once.
const NS = 'http://www.w3.org/2000/svg';
const NAMES = ['users', 'orders', 'items', 'pets', 'owners', 'visits', 'photos', 'tags',
  'notes', 'books', 'authors', 'loans', 'cities', 'stores', 'staff', 'payments',
  'invoices', 'products', 'reviews', 'carts', 'sessions', 'events', 'logs', 'messages',
  'threads', 'files', 'folders', 'albums', 'songs', 'artists', 'vets', 'genres'];
const MISSING = 'vendors';
const X0 = 12;
const X1 = 348;
const BASE = 278;
const BAR = 64; // the tallest bar: E comparisons, at most 4 units each
const GAP = 750;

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
// 32-bit FNV-1a of the UTF-8 bytes (the names are ASCII).
function fnv1a(s) {
  let h = 2166136261;
  for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 16777619) >>> 0;
  return h;
}
// The chains of E buckets and every lookup: { name, lin, bucket, hash }.
function lookups(E) {
  const names = NAMES.slice(0, E);
  const chains = Array.from({ length: E }, () => []);
  for (const s of names) chains[fnv1a(s) % E].push(s);
  const runs = names.map((s, i) => {
    const bucket = fnv1a(s) % E;
    return { name: s, lin: i + 1, bucket, hash: chains[bucket].indexOf(s) + 1, found: true };
  });
  const bucket = fnv1a(MISSING) % E;
  runs.push({ name: MISSING, lin: E, bucket, hash: chains[bucket].length, found: false });
  return { chains, runs };
}
const fmt = (v) => String(Number(v.toFixed(2)));

function addStyle() {
  if (document.getElementById('lookup-style')) return;
  const style = document.createElement('style');
  style.id = 'lookup-style';
  style.textContent = `
.live .lookup-cell { fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 1; transition: fill 200ms; }
.live .lookup-slot { fill: var(--color-rule); stroke: none; }
.live .lookup-key { fill: color-mix(in srgb, var(--color-plot-goal) 16%, var(--color-figure)); stroke: var(--color-plot-goal); stroke-width: 1; transition: fill 200ms; }
.live .lookup-cell.is-hit, .live .lookup-key.is-hit, .live .lookup-slot.is-hit { fill: color-mix(in srgb, var(--color-plot-rule) 22%, var(--color-figure)); stroke: var(--color-plot-rule); }
.live .lookup-cell.is-found, .live .lookup-key.is-found { fill: var(--color-plot-rule); }
.live .lookup-bar-lin { fill: var(--color-plot-rule); stroke: none; }
.live .lookup-bar-hash { fill: var(--color-plot-goal); stroke: none; }
.live .lookup-axis { stroke: var(--color-muted); stroke-width: 1.2; }
.live svg text.lookup-head { fill: var(--color-ink); font-size: 12px; font-weight: 600; }
.live svg text.lookup-now { fill: var(--color-ink); font-size: 12px; }
.live svg text.lookup-key-text { font-size: 12px; }
.live .live-controls.lookup-controls button:disabled { opacity: 0.45; cursor: default; }
.live .live-controls.lookup-controls label { min-width: 4.5em; }
.live .lookup-stats dd { font-size: 0.95rem; overflow-wrap: anywhere; }
@media (prefers-reduced-motion: reduce) { .live .lookup-cell, .live .lookup-key { transition: none; } }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 360 318', role: 'img', 'aria-label': 'E names kept in a list and in a hash table of E buckets. Each step looks up one name: linear search compares the list from the front, the hash table compares only the chain of one bucket. Bars below record the comparisons of every lookup, the list in rust, the hash table in green.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'Find a name: a list or a hash table'));
  const now = view.appendChild(svg('text', { x: 12, y: 40, class: 'lookup-now' }));
  const listHead = view.appendChild(svg('text', { x: 12, y: 62, class: 'lookup-head' }));
  const hashHead = view.appendChild(svg('text', { x: 12, y: 108, class: 'lookup-head' }));
  view.append(svg('text', { x: 12, y: 206, class: 'lookup-head' }, 'Comparisons for each lookup'));
  view.append(svg('line', { x1: X0, y1: BASE, x2: X1, y2: BASE, class: 'lookup-axis' }));
  const body = view.appendChild(svg('g'));
  view.append(svg('rect', { x: 12, y: 297, width: 12, height: 10, class: 'lookup-bar-lin' }));
  const keyLin = view.appendChild(svg('text', { x: 28, y: 306, class: 'lookup-key-text' }));
  view.append(svg('rect', { x: 190, y: 297, width: 12, height: 10, class: 'lookup-bar-hash' }));
  const keyHash = view.appendChild(svg('text', { x: 206, y: 306, class: 'lookup-key-text' }));
  figure.append(view);

  const sizeRow = html('div', 'live-controls lookup-controls');
  const sizeLabel = html('label');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '4', max: '32', step: '1', value: '16' });
  slider.setAttribute('aria-label', 'Number of names, E');
  sizeRow.append(sizeLabel, slider);
  const controls = html('div', 'live-controls lookup-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats lookup-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statNow = stat('this lookup');
  const statAvg = stat('average, found');
  const statWorst = stat('worst so far');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(sizeRow, controls, stats, say);

  let E = 16;
  let done = 0;
  let timer = 0;
  let model;
  let cells;
  let slots;
  let keys;
  let bars;

  function build() {
    model = lookups(E);
    body.replaceChildren();
    const cell = (X1 - X0) / E;
    cells = NAMES.slice(0, E).map((_, i) => body.appendChild(svg('rect', { x: X0 + i * cell + 0.5, y: 68, width: cell - 1, height: 18, rx: 2, class: 'lookup-cell' })));
    slots = [];
    keys = new Map();
    model.chains.forEach((chain, j) => {
      const x = X0 + j * cell + 0.5;
      slots.push(body.appendChild(svg('rect', { x, y: 114, width: cell - 1, height: 6, rx: 1, class: 'lookup-slot' })));
      chain.forEach((name, d) => keys.set(name, body.appendChild(svg('rect', { x, y: 124 + d * 15, width: cell - 1, height: 12, rx: 2, class: 'lookup-key' }))));
    });
    const pitch = (X1 - X0) / (E + 1);
    const unit = Math.min(4, BAR / E);
    bars = model.runs.map((r, j) => {
      const x = X0 + j * pitch;
      const lin = body.appendChild(svg('rect', { x: x + pitch * 0.08, y: BASE - r.lin * unit, width: pitch * 0.4, height: r.lin * unit, rx: 0.5, class: 'lookup-bar-lin' }));
      const hash = body.appendChild(svg('rect', { x: x + pitch * 0.5, y: BASE - r.hash * unit, width: pitch * 0.4, height: r.hash * unit, rx: 0.5, class: 'lookup-bar-hash' }));
      return [lin, hash];
    });
    listHead.textContent = `List: compare the ${E} names in order`;
    hashHead.textContent = `Hash table: ${E} buckets, compare one chain`;
  }

  function draw() {
    const { chains, runs } = model;
    const r = runs[done - 1];
    cells.forEach((c, i) => {
      c.classList.toggle('is-hit', !!r && i < r.lin);
      c.classList.toggle('is-found', !!r && r.found && i === r.lin - 1);
    });
    slots.forEach((s, j) => s.classList.toggle('is-hit', !!r && j === r.bucket));
    for (const [name, rect] of keys) {
      const chain = r ? chains[r.bucket] : [];
      const d = chain.indexOf(name);
      rect.classList.toggle('is-hit', !!r && d >= 0 && d < r.hash);
      rect.classList.toggle('is-found', !!r && r.found && name === r.name);
    }
    bars.forEach(([lin, hash], j) => {
      lin.style.visibility = j < done ? 'visible' : 'hidden';
      hash.style.visibility = j < done ? 'visible' : 'hidden';
    });
    const seen = runs.slice(0, done);
    const found = seen.filter((s) => s.found);
    const avg = (f) => (found.length ? fmt(found.reduce((a, s) => a + f(s), 0) / found.length) : '–');
    const worst = (f) => (seen.length ? Math.max(...seen.map(f)) : '–');
    now.textContent = r ? `looking up “${r.name}”${r.found ? '' : ': not there'}` : `${E} names, ${E} buckets; nothing looked up yet`;
    keyLin.textContent = `list: average ${avg((s) => s.lin)}, worst ${worst((s) => s.lin)}`;
    keyHash.textContent = `hash: average ${avg((s) => s.hash)}, worst ${worst((s) => s.hash)}`;
    statNow.textContent = r ? `list ${r.lin} · hash ${r.hash}` : '–';
    statAvg.textContent = found.length ? `list ${avg((s) => s.lin)} · hash ${avg((s) => s.hash)}` : '–';
    statWorst.textContent = seen.length ? `list ${worst((s) => s.lin)} · hash ${worst((s) => s.hash)}` : '–';
    sizeLabel.textContent = `E = ${E}`;
    step.disabled = done === runs.length;
    figure.classList.toggle('is-best', done === runs.length);
    let text;
    if (!r) text = `The same ${E} table names, kept in a list and in a hash table with ${E} buckets. Step looks up the names one by one, in list order, and last a name that is not there. Buckets are numbered from 0.`;
    else if (r.found) text = `“${r.name}” is name ${r.lin} in the list, so linear search compares ${r.lin} name${r.lin === 1 ? '' : 's'}. The hash of “${r.name}” picks bucket ${r.bucket}, whose chain holds ${chains[r.bucket].length}; it is number ${r.hash} there, so ${r.hash} comparison${r.hash === 1 ? '' : 's'}.`;
    else text = `“${r.name}” is not there. The list has to compare all ${E} names to be sure: that is its worst case, O(E). The hash table only checks bucket ${r.bucket}, ${r.hash} name${r.hash === 1 ? '' : 's'}. Over the names found, the list averaged ${avg((s) => s.lin)}, about E/2, and the hash table ${avg((s) => s.hash)}, a constant.`;
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (done < model.runs.length) done += 1;
    draw();
    if (done < model.runs.length) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === model.runs.length) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = model.runs.length;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, done === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < model.runs.length) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  slider.addEventListener('input', () => {
    stop();
    E = Number(slider.value);
    done = 0;
    build();
    draw();
  });

  build();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="lookup"]')) mount(img);
