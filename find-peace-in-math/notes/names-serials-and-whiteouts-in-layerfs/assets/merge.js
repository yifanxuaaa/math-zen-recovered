// The movable version of merge.svg.
//
// Listing a directory in LayerFS: an ordered merge of three sorted lists, the Base page,
// the sealed rows and the live rows, in windows that each visit a bounded number of names
// and resume after the last one. This script runs the merge itself, as LayerFS 2.0 does it
// (layerfs-workspace/src/operations/namespace/list.rs, list_from_window; the Base page is
// layerfs-content/src/filesystem/directory/read.rs, list_after_bytes), on two directories:
//   This directory  the repository root of the note's story, after the Sealer sealed the
//                   rename of src/ and the removal of build/ while the agent went on to
//                   make notes.md and a new build/ in the live page. Drawn with windows of
//                   3 keys so the merge can be followed; LayerFS's window is 1,024 keys.
//   The test        LayerFS's own test (layerfs-workspace/tests/kernel_directory.rs):
//                   2 x 1,024 + 2 base names all removed in the live page, beside the
//                   fixture's 7 names and one new local file, with the real window of 1,024.
//                   Runs of removed names are drawn as one box each.
// Rules of the merge: names come in byte order; for a name in several lists the sealed row
// beats the Base and the live row beats both; a row with no serial is a whiteout and hides
// the name, but still counts as a visited key; a window stops after `window` keys, or when
// the Base page ran out but said there is more; the next window starts after the last
// visited name. Nothing is kept between windows.
//
// Colours, shared by the six Overlay chapters: Base = muted ink on the surface tone; sealed
// = blue; live = orange; a whiteout = a dashed muted outline with a small x; a thick dark
// outline = the key being read now; faded = already visited in this window.
//
// Nothing moves until Play or Step is pressed; while playing, each step stays up about
// 60 ms per character of its text (at least 3 s). With reduced motion each step appears at
// once. Without JavaScript the plain picture (this directory, last window) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const MOVE = 450;
const ORANGE = 'var(--color-plot-orange)';
const BLUE = 'var(--color-plot-blue)';
const GREEN = 'var(--color-plot-green)';
const dwell = (text) => Math.max(3000, 60 * text.length);
const fmt = (n) => n.toLocaleString('en-US');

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

// Names are ASCII here, so string order is byte order.
const pad = (k) => String(k).padStart(4, '0');
const removed = Array.from({ length: 2 * 1024 + 2 }, (_, k) => `!${pad(k)}`);
const DIRS = {
  toy: {
    name: 'This directory',
    window: 3,
    boxes: 3,
    base: [['.gitignore', 2], ['Cargo.toml', 3], ['README.md', 4], ['build', 8], ['docs', 5], ['src', 7], ['tests', 6]],
    sealed: [['build', null], ['lib', 7], ['src', null]],
    live: [['build', 101], ['notes.md', 100]],
    intro: 'ls at the repository root. The Sealer has sealed the page that renamed src/ to lib/ and removed build/ (blue) while a Commit runs; meanwhile the agent made notes.md and a new build/ (orange). Windows here visit 3 keys; LayerFS’s visit 1,024. Press Play or Step.',
    perKey: true,
  },
  test: {
    name: 'The test: 2,050 removed',
    window: 1024,
    boxes: 8,
    base: [...removed.map((n) => [n, 2]), ['.git', 4], ['alias', 2], ['cache', 6], ['file', 2], ['node_modules', 5], ['output', 7], ['symlink', 3]],
    sealed: [],
    live: [...removed.map((n) => [n, null]), ['zz-local', 99]],
    intro: 'LayerFS’s test: a directory of 2,057 Base names, of which 2,050 were removed in the live page (whiteouts), plus one new file, zz-local. The window is the real one, 1,024 keys. Press Play or Step.',
    perKey: false,
  },
};
const PAGE_BYTES = 1024 * (2 + 8 + 255); // list.rs: PAGE_ROWS rows of the longest name

// list_after_bytes: the Base's names after `after`, at most `rows` of them and PAGE_BYTES.
function basePage(base, after, rows) {
  const out = [];
  let used = 0;
  for (const [name, serial] of base) {
    if (after != null && name <= after) continue;
    const width = 2 + 8 + name.length;
    if (used + width > PAGE_BYTES || out.length === rows) return { rows: out, more: true };
    used += width;
    out.push([name, serial]);
  }
  return { rows: out, more: false };
}
const rowsAfter = (rows, after, n) => rows.filter(([name]) => after == null || name > after).slice(0, n);

// The frames of one directory: intro, then per window a fetch, its keys and its end.
function framesOf(d) {
  const frames = [{ kind: 'intro', say: d.intro, listed: [], window: 0, visitedAll: 0 }];
  let after = null;
  let listed = [];
  let visitedAll = 0;
  for (let win = 1; win < 100; win += 1) {
    const page = basePage(d.base, after, d.window);
    const cols = [page.rows, rowsAfter(d.sealed, after, d.window), rowsAfter(d.live, after, d.window)];
    const held = cols[0].length + cols[1].length + cols[2].length;
    const common = { window: win, after, cols, more: page.more, held };
    frames.push({ ...common, kind: 'fetch', pos: [0, 0, 0], visited: 0, listed, visitedAll,
      say: `Window ${win} starts ${after == null ? 'at the beginning' : `after “${after}”`}. One seek each fetches up to ${fmt(d.window)} names: the Base page${page.more ? ' (it says there are more)' : ''}, ${cols[1].length} sealed row${cols[1].length === 1 ? '' : 's'} and ${cols[2].length} live row${cols[2].length === 1 ? '' : 's'}.` });
    const pos = [0, 0, 0];
    let visited = 0;
    let last = null;
    const keys = [];
    while (visited < d.window) {
      if (pos[0] === cols[0].length && page.more) break;
      const heads = cols.map((c, j) => c[pos[j]]).filter(Boolean).map(([name]) => name);
      if (!heads.length) break;
      const key = heads.reduce((a, b) => (a < b ? a : b));
      let serial = null;
      const from = [];
      cols.forEach((c, j) => {
        if (c[pos[j]] && c[pos[j]][0] === key) { serial = c[pos[j]][1]; from.push([j, c[pos[j]][1]]); pos[j] += 1; }
      });
      visited += 1;
      last = key;
      if (serial != null) listed = [...listed, [key, from[from.length - 1][0]]];
      keys.push({ key, serial, from, pos: [...pos] });
      if (d.perKey) {
        const layer = ['Base', 'sealed', 'live'];
        const parts = `Found in ${from.map(([j, s]) => `${layer[j]} (${s == null ? 'whiteout' : s})`).join(', ')}`;
        const verdict = serial == null ? 'hidden: the newest row is a whiteout' : from.length > 1 ? `listed as ${serial}: the newest layer wins` : `listed as ${serial}`;
        frames.push({ ...common, kind: 'key', key, pos: [...pos], visited, listed, visitedAll: visitedAll + visited,
          say: `Key ${visited}: “${key}”, the smallest name at the heads of the three lists. ${parts}. ${verdict[0].toUpperCase()}${verdict.slice(1)}.` });
      }
    }
    visitedAll += visited;
    const more = pos[0] < cols[0].length || pos[1] < cols[1].length || pos[2] < cols[2].length || page.more
      || cols[1].length === d.window || cols[2].length === d.window;
    const shown = keys.filter((k) => k.serial != null).length;
    const end = more
      ? `${fmt(visited)} key${visited === 1 ? '' : 's'} visited, ${shown} listed: the window ends. ${shown ? 'The kernel gets these names, and its next READDIR resumes' : 'Nothing goes to the kernel yet: the same request reads on at once,'} after “${last}”. Nothing is kept in between.`
      : `${fmt(visited)} key${visited === 1 ? '' : 's'} visited, ${shown} listed, and every list is exhausted: no continuation, the directory is listed. ${fmt(listed.length)} names in ${win} window${win === 1 ? '' : 's'}.`;
    frames.push({ ...common, kind: 'end', pos: [...pos], visited, listed, visitedAll, last, done: !more, say: end });
    if (!more) break;
    after = last;
  }
  return frames;
}

// Boxes for one column: one per row, except runs of removed test names ("!0000"), which
// become one box each, split where the visited position falls.
function boxesOf(rows, upto, current) {
  const out = [];
  rows.forEach(([name, serial], k) => {
    const state = current === name ? 'now' : k < upto ? 'used' : 'wait';
    const prev = out[out.length - 1];
    if (name.startsWith('!') && prev && prev.run && prev.state === state && (prev.serial == null) === (serial == null)) {
      prev.last = name;
      prev.count += 1;
    } else {
      out.push({ name, last: name, serial, state, count: 1, run: name.startsWith('!') });
    }
  });
  return out;
}

const SOFT = (c, p) => `color-mix(in oklab, ${c} ${p}%, var(--color-figure))`;
const COLS = [
  { title: 'Base page', stroke: 'var(--color-rule)', fill: 'var(--color-surface)', ink: 'var(--color-muted)' },
  { title: 'sealed', stroke: BLUE, fill: SOFT(BLUE, 12), ink: BLUE },
  { title: 'live', stroke: ORANGE, fill: SOFT(ORANGE, 18), ink: ORANGE },
];
function label(x, y, text, { size = 12, color = 'var(--color-ink)', anchor = 'start', weight = 400, opacity = 1 } = {}) {
  return svg('text', { x, y, 'text-anchor': anchor, style: `font-size: ${size}px; fill: ${color}; font-weight: ${weight}; opacity: ${opacity}` }, text);
}

const TOP = 34;
const BOX = 19;
const GAP = 3;
const heightOf = (d) => TOP + d.boxes * (BOX + GAP) + 16 + 2 * 22 + 34;
function drawState(stage, d, f) {
  stage.replaceChildren();
  const title = f.kind === 'intro' ? `${fmt(d.window)} key${d.window === 1 ? '' : 's'} per window` : `window ${f.window} · ${f.after == null ? 'from the start' : `after “${f.after}”`}`;
  stage.append(label(6, 14, title, { weight: 600 }));
  const cw = (W - 12 - 2 * 6) / 3;
  COLS.forEach((col, j) => {
    const x = 6 + j * (cw + 6);
    stage.append(label(x + cw / 2, TOP - 6, j === 0 && f.more ? 'Base page …' : col.title, { anchor: 'middle', weight: 600, size: 11.5, color: j === 0 ? 'var(--color-muted)' : col.ink }));
    if (f.kind === 'intro') return;
    const boxes = boxesOf(f.cols[j], f.pos[j], f.kind === 'key' ? f.key : null).slice(0, d.boxes);
    if (!boxes.length) stage.append(label(x + cw / 2, TOP + 13, 'no rows', { anchor: 'middle', size: 11, color: 'var(--color-muted)' }));
    boxes.forEach((b, k) => {
      const y = TOP + k * (BOX + GAP);
      const white = b.serial == null;
      const stroke = b.state === 'now' ? 'var(--color-ink)' : white ? 'var(--color-muted)' : col.stroke;
      const width = b.state === 'now' ? 2.6 : 1.2;
      const opacity = b.state === 'used' ? 0.42 : 1;
      stage.append(svg('rect', { x, y, width: cw, height: BOX, rx: 3, style: `fill: ${white ? 'var(--color-figure)' : col.fill}; stroke: ${stroke}; stroke-width: ${width}; opacity: ${opacity}${white ? '; stroke-dasharray: 4 3' : ''}` }));
      const text = b.count > 1 ? `${b.name}…${b.last.slice(1)}` : b.name;
      stage.append(label(x + 4, y + 13.5, text, { size: 11, opacity }));
      const tag = b.count > 1 ? `×${fmt(b.count)}` : white ? '' : String(b.serial);
      if (white && b.count === 1) {
        const cx = x + cw - 9;
        const cy = y + BOX / 2;
        stage.append(svg('path', { d: `M ${cx - 3} ${cy - 3} L ${cx + 3} ${cy + 3} M ${cx + 3} ${cy - 3} L ${cx - 3} ${cy + 3}`, style: `fill: none; stroke: var(--color-muted); stroke-width: 1.3; opacity: ${opacity}` }));
      } else {
        stage.append(label(x + cw - 4, y + 13.5, tag, { size: 10.5, anchor: 'end', color: 'var(--color-muted)', opacity }));
      }
    });
  });
  // the listing so far: one chip per listed name, its left edge in the colour of its layer
  const ly = TOP + d.boxes * (BOX + GAP) + 16;
  stage.append(label(6, ly, `listed so far: ${fmt(f.listed.length)}`, { size: 11.5, color: 'var(--color-muted)' }));
  let x = 6;
  let y = ly + 8;
  for (const [name, layer] of f.listed) {
    const w = 12 + 6.9 * name.length;
    if (x + w > W - 4) { x = 6; y += 22; }
    const edge = [COLS[0].ink, BLUE, ORANGE][layer];
    stage.append(svg('rect', { x, y, width: w, height: 18, rx: 3, style: `fill: var(--color-figure); stroke: ${GREEN}; stroke-width: 1.2` }));
    stage.append(svg('rect', { x, y, width: 4, height: 18, rx: 1.5, style: `fill: ${edge}; stroke: none` }));
    stage.append(label(x + 7, y + 13, name, { size: 11 }));
    x += w + 4;
  }
  if (f.kind === 'end') {
    stage.append(label(6, heightOf(d) - 6, f.done ? 'no continuation: done' : `resume after “${f.last}”`, { size: 11.5, weight: 600, color: f.done ? GREEN : 'var(--color-ink)' }));
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${heightOf(DIRS.toy)}`, role: 'img', 'aria-label': 'A directory listing merged window by window from three sorted lists, the Base page, the sealed rows and the live rows: at each key the newest layer wins and a whiteout hides the name; a window ends after a fixed number of keys and the next resumes after the last name visited.' });
  const stage = svg('g');
  view.append(stage);
  const key = html('ul', 'live-key');
  for (const [color, text, extra] of [['var(--color-muted)', 'Base', ''], [BLUE, 'sealed', ''], [ORANGE, 'live', ''], ['var(--color-muted)', 'whiteout', 'border-top-style: dashed'], ['var(--color-ink)', 'read now', 'border-top-width: 3px'], [GREEN, 'listed', '']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = `border-color: ${color}; ${extra}`;
    item.append(swatch, text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text, parent = controls) => { const b = html('button', null, text); b.type = 'button'; parent.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Directory:'));
  const pick = {};
  for (const k of Object.keys(DIRS)) pick[k] = button(DIRS[k].name, choice);
  options.append(choice);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sWindow = stat('window');
  const sVisited = stat('keys visited');
  const sListed = stat('names listed');
  const sHeld = stat('rows held now');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cache = {};
  let dir = 'toy';
  const frames = () => (cache[dir] ??= framesOf(DIRS[dir]));
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;

  function draw() {
    const f = frames()[at];
    drawState(stage, DIRS[dir], f);
    view.setAttribute('viewBox', `0 0 ${W} ${heightOf(DIRS[dir])}`);
    sWindow.textContent = f.window ? String(f.window) : '—';
    sVisited.textContent = fmt(f.visitedAll ?? 0);
    sListed.textContent = fmt(f.listed.length);
    sHeld.textContent = fmt(f.held ?? 0);
    if (say.textContent !== f.say) say.textContent = f.say;
    step.disabled = at >= frames().length - 1;
    for (const k of Object.keys(pick)) pick[k].setAttribute('aria-pressed', String(k === dir));
  }
  function fadeIn() {
    cancelAnimationFrame(frame);
    if (still.matches) { stage.style.opacity = '1'; return; }
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      const q = Math.min(1, (now - start) / MOVE);
      stage.style.opacity = String(0.35 + 0.65 * (1 - (1 - q) ** 3));
      if (q < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  function advance() {
    if (at >= frames().length - 1) return false;
    at += 1;
    draw();
    fadeIn();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= frames().length - 1) { stop(); draw(); return; }
    timer = setTimeout(next, dwell(frames()[at].say));
  }
  function restart() { stop(); cancelAnimationFrame(frame); stage.style.opacity = '1'; at = 0; draw(); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= frames().length - 1) at = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, at === 0 ? 300 : dwell(frames()[at].say));
  });
  reset.addEventListener('click', restart);
  for (const k of Object.keys(pick)) pick[k].addEventListener('click', () => { dir = k; restart(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="merge"]')) mount(img);
