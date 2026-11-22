// The moving version of merkle.svg.
//
// Snapshot 1 of a small tree is stored as five content-addressed objects. Step
// (or Play) edits util.c and rewrites the path to the root one object at a
// time: the new util.c, the src/ directory that lists it by ID, then the root.
// README.md and main.c keep their IDs and are reused. The IDs are real SHA-256
// hashes of the same toy encoding as tools/figures/content-addressing.py, so
// the last step matches the plain picture. Nothing moves until asked.
const NS = 'http://www.w3.org/2000/svg';
const W = 400;
const H = 336;
const BW = 116;
const BH = 46;
const PAUSE = 1700;
const POS = { root1: [135, 72], root2: [265, 72], src1: [68, 168], readme: [200, 168], src2: [332, 168], util1: [68, 264], main: [200, 264], util2: [332, 264] };
const EDGES = [['root1', 'src1'], ['root1', 'readme'], ['root2', 'readme'], ['root2', 'src2'], ['src1', 'util1'], ['src1', 'main'], ['src2', 'main'], ['src2', 'util2']];
const FILES = {
  readme: 'README.md',
  main: 'main.c',
  util1: 'util.c',
  util2: 'util.c',
};
const BYTES = {
  readme: '# notes\n',
  main: 'int main(void) { return run(); }\n',
  util1: 'int run(void) { return 0; }\n',
  util2: 'int run(void) { return 1; }\n',
};
const NAME = { root1: '/', root2: '/', src1: 'src/', src2: 'src/', ...FILES };

const LOOK = {
  plain: 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 1.6',
  new: 'fill: var(--color-math-soft); stroke: var(--color-plot-goal); stroke-width: 1.6',
  reused: 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 2.6',
  old: 'fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 1.6; stroke-dasharray: 5 4',
};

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
const button = (label) => {
  const node = html('button', null, label);
  node.type = 'button';
  return node;
};

const enc = new TextEncoder();
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (bytes) => hex(await crypto.subtle.digest('SHA-256', bytes));
const join = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
const fileId = (text) => sha(join(enc.encode('file\0'), enc.encode(text)));
// A directory: "dir\0" then "name\0<hex id>\n" per entry, sorted by name.
const dirId = (entries) => sha(join(enc.encode('dir\0'), ...entries.slice().sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([n, i]) => enc.encode(`${n}\0${i}\n`))));

async function ids() {
  const id = {};
  for (const key of Object.keys(BYTES)) id[key] = await fileId(BYTES[key]);
  id.src1 = await dirId([['main.c', id.main], ['util.c', id.util1]]);
  id.src2 = await dirId([['main.c', id.main], ['util.c', id.util2]]);
  id.root1 = await dirId([['README.md', id.readme], ['src', id.src1]]);
  id.root2 = await dirId([['README.md', id.readme], ['src', id.src2]]);
  return id;
}

async function mount(img) {
  const id = await ids();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H - 24}`, role: 'img', 'aria-label': 'A tree of content-addressed objects: snapshot 1, and the path that an edit of util.c rewrites into snapshot 2.' });
  const defs = svg('defs');
  for (const [mid, colour] of [['merkle-arrow', '--color-muted'], ['merkle-new', '--color-plot-goal']]) {
    const m = svg('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
    m.append(svg('path', { d: 'M2 1L8 5L2 9', class: 'live-head', style: `stroke: var(${colour})` }));
    defs.append(m);
  }
  view.append(defs);
  const label1 = svg('text', { x: 135, y: 32, 'text-anchor': 'middle', style: 'font-size: 14px' }, 'snapshot 1');
  const label2 = svg('text', { x: 265, y: 32, 'text-anchor': 'middle', style: 'font-size: 14px; font-weight: 600; fill: var(--color-plot-goal)' }, 'snapshot 2');
  view.append(label1, label2);

  const edges = EDGES.map(([a, b]) => {
    const [ax, ay] = POS[a];
    const [bx, by] = POS[b];
    const fresh = a.endsWith('2');
    const line = svg('line', { x1: ax, y1: ay + BH / 2, x2: bx, y2: by - BH / 2 - 2, 'marker-end': `url(#${fresh ? 'merkle-new' : 'merkle-arrow'})`, style: fresh ? 'stroke: var(--color-plot-goal); stroke-width: 1.8' : 'stroke: var(--color-muted); stroke-width: 1.3' });
    view.append(line);
    return { from: a, line };
  });
  const nodes = {};
  for (const key of Object.keys(POS)) {
    const [x, y] = POS[key];
    const group = svg('g');
    const box = svg('rect', { x: x - BW / 2, y: y - BH / 2, width: BW, height: BH, rx: 7 });
    group.append(box,
      svg('text', { x, y: y - 4, 'text-anchor': 'middle', style: 'fill: var(--color-ink); font-size: 15px; font-weight: 600' }, NAME[key]),
      svg('text', { x, y: y + 15, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 13px' }, `${id[key].slice(0, 8)}…`));
    view.append(group);
    nodes[key] = { group, box };
  }

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueStored = stat('objects stored');
  const valueNew = stat('new for snapshot 2');
  const valueReused = stat('reused');
  const controls = html('div', 'live-controls');
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  controls.append(play, step, reset);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  const key = html('ul', 'live-key');
  for (const [look, label] of [['new', 'new object'], ['reused', 'reused by snapshot 2'], ['old', 'snapshot 1 only']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = `width: 16px; height: 11px; border-radius: 3px; border: ${look === 'reused' ? 2.6 : 1.6}px ${look === 'old' ? 'dashed var(--color-muted)' : look === 'new' ? 'solid var(--color-plot-goal)' : 'solid var(--color-ink)'}; background: ${look === 'new' ? 'var(--color-math-soft)' : 'var(--color-figure)'};`;
    item.append(swatch, label);
    key.append(item);
  }
  figure.append(view, key, stats, controls, say);

  const short = (key) => `${id[key].slice(0, 8)}…`;
  // What each step shows: the objects on screen, how each looks, and what to say.
  const STEPS = [
    { show: ['root1', 'src1', 'readme', 'util1', 'main'], looks: {}, made: 0, reused: 0,
      say: 'Snapshot 1 is stored as five objects, each named by the hash of its bytes. A directory lists its children by name and ID. Press Step to edit util.c.' },
    { show: ['util2'], looks: { util2: 'new' }, made: 1, reused: 0,
      say: `Edit util.c: “return 0” becomes “return 1”. New bytes, so a new ID, ${short('util2')}, and one new object.` },
    { show: ['src2'], looks: { util2: 'new', src2: 'new', main: 'reused' }, made: 2, reused: 1,
      say: `src/ lists util.c by its ID, so the bytes of src/ change too: a new src/ (${short('src2')}). Its entry for main.c still points at ${short('main')}, which is reused.` },
    { show: ['root2'], looks: { util2: 'new', src2: 'new', root2: 'new', main: 'reused', readme: 'reused' }, made: 3, reused: 2,
      say: `The root lists src/ by ID, so it changes last: a new root (${short('root2')}). README.md is reused as it is.` },
    { show: [], looks: { util2: 'new', src2: 'new', root2: 'new', root1: 'old', src1: 'old', util1: 'old' }, made: 3, reused: 2, done: true,
      say: 'Snapshot 2 cost three new objects, one per level of the path; README.md and main.c are shared. Snapshot 1 is untouched and still whole under its old root.' },
  ];
  let at = 0;
  let running = false;
  let timer = 0;

  function draw(fade) {
    const shown = new Set(STEPS.slice(0, at + 1).flatMap((s) => s.show));
    const { looks } = STEPS[at];
    for (const [key, { group, box }] of Object.entries(nodes)) {
      const visible = shown.has(key);
      group.style.visibility = visible ? 'visible' : 'hidden';
      box.setAttribute('style', LOOK[looks[key] ?? 'plain']);
      if (fade && visible && STEPS[at].show.includes(key) && !reduce.matches) group.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
    }
    for (const { from, line } of edges) line.style.visibility = shown.has(from) ? 'visible' : 'hidden';
    label2.style.visibility = shown.has('root2') ? 'visible' : 'hidden';
    valueStored.textContent = String(5 + STEPS[at].made);
    valueNew.textContent = String(STEPS[at].made);
    valueReused.textContent = String(STEPS[at].reused);
    say.textContent = STEPS[at].say + (STEPS[at].done ? ' Play or Step starts again.' : '');
    figure.classList.toggle('is-best', Boolean(STEPS[at].done));
  }
  function advance() {
    at = at >= STEPS.length - 1 ? 0 : at + 1;
    draw(true);
  }
  function stop() {
    running = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function tick() {
    if (!running || !figure.isConnected) return stop();
    advance();
    if (at >= STEPS.length - 1) return stop();
    timer = setTimeout(tick, PAUSE);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    play.textContent = 'Pause';
    if (at >= STEPS.length - 1) { at = 0; draw(true); timer = setTimeout(tick, PAUSE); } else tick();
  });
  step.addEventListener('click', () => { stop(); advance(); });
  reset.addEventListener('click', () => { stop(); at = 0; draw(false); });

  draw(false);
  (img.closest('p') ?? img).replaceWith(figure);
}

if (globalThis.crypto?.subtle) for (const img of document.querySelectorAll('img[data-live="merkle"]')) mount(img);
