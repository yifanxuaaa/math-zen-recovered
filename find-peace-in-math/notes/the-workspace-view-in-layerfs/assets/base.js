// The movable version of base.svg: "The Base: trees addressed by serial".
//
// The Base is one committed root holding two kinds of B+ tree: one inode table keyed by
// serial (a number given to a file or directory at creation and never reused), and one
// directory tree per directory, mapping a name to a serial. Resolving README.md in / is
// three short walks, one page per level: the inode table to /'s row (serial 1), which
// names /'s directory tree; that tree to the name, serial 7; the inode table again to
// serial 7's row. Then: why a name points at a serial, not at content: mv src lib changes
// one row of /'s tree, and serial 2's own tree (1,000 names) does not move. Last, a name in
// lib/ is the same walk with a two-level directory tree.
//
// Numbers: math-zen/tools/figures/the-workspace-view-in-layerfs.py --model, from LayerFS
// 2.0's limits (core/crates/layerfs-content/src/filesystem/limits.rs: 50-100 rows a leaf,
// 64-127 children a branch, 8,192-byte pages): 70,001 serials make 3 inode-table levels;
// / of 20 names is 1 page; src/ (lib/) of 1,000 names is 2 levels; a cold lookup reads
// 7 pages for a name in /, 8 in lib/, 11 with 10 million files and 100,000 names in a
// directory. The serials (1, 2, 7, 9) are illustrative; serials 1 to 9 share the first
// leaf, so walk 3 visits walk 1's pages again, already in the daemon's shared object cache.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript base.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 302;
const dwell = (text) => Math.max(4000, 60 * text.length);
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
const GREEN = 'var(--color-plot-green)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

// Pages of the picture: [x, y, w, h, label]
const P = {
  root: [78, 62, 50, 18, 'root'],
  b0: [14, 100, 50, 18, 'branch'], b1: [72, 100, 50, 18, ''], b2: [130, 100, 50, 18, ''],
  l0: [10, 138, 38, 18, 'leaf'], l1: [52, 138, 38, 18, ''], l2: [94, 138, 38, 18, ''],
  dir: [206, 62, 124, 70, ''],
  t2top: [248, 206, 40, 14, ''], t2a: [214, 230, 30, 14, ''], t2b: [255, 230, 30, 14, ''], t2c: [296, 230, 30, 14, ''],
};
const EDGES = [['root', 'b0'], ['root', 'b1'], ['root', 'b2'], ['b0', 'l0'], ['b0', 'l1'], ['b0', 'l2'],
  ['t2top', 't2a'], ['t2top', 't2b'], ['t2top', 't2c']];
const ROWS = { 1: [10 + 8, 196, '1 · directory → its tree'], 2: [18, 212, '2 · directory → its tree'],
  7: [18, 228, '7 · file → its file tree'], 9: [18, 244, '9 · file → its file tree'] };
const INODE_PATH = ['root', 'b0', 'l0'];

function fresh() {
  return { head: 'Two kinds of tree', walk: null, reads: [], cache: [], rows: [], names: [], visits: 0, cached: 0,
    tally: null, link1: 0, link2: 0, renamed: 0, kept: 0, t2: 0, moved: null, lib: 0, big: 0 };
}
// read the pages of `ids` one by one over t; `cold` false paints them as cache hits
const walk = (s, t, ids, cold, n) => {
  const k = Math.min(ids.length, Math.floor(t * ids.length + 1e-9) + (t > 0 ? 1 : 0));
  const got = ids.slice(0, k);
  s.reads.push(...got);
  if (!cold) s.cache.push(...got);
  s.visits += got.length;
  if (!cold) s.cached += got.length;
  s.walk = n;
  return k === ids.length;
};

const STEPS = [
  { say: 'The Base is two kinds of tree: one inode table keyed by serial, and one small directory tree per directory. Press Play or Step.',
    dur: 0, apply() {} },
  { head: 'Walk 1: find serial 1',
    say: 'Walk 1: find /, serial 1, in the inode table. Root, branch, leaf: one page per level. Its row names /’s directory tree.',
    dur: 2100, apply(s, t) { if (walk(s, t, INODE_PATH, true, 1)) { s.rows = [1]; s.link1 = seg(t, 0.85, 1); } } },
  { head: 'Walk 2: find the name',
    say: 'Walk 2: /’s tree is one page holding all 20 names. README.md is bound to a number, serial 7, not to the file’s bytes.',
    dur: 1200, apply(s, t) { s.link1 = 1; s.reads = []; if (walk(s, t, ['dir'], true, 2)) { s.names = ['readme']; s.link2 = seg(t, 0.6, 1); } } },
  { head: 'Walk 3: find serial 7',
    say: 'Walk 3: back into the inode table for serial 7. The same three pages, now in the shared cache. Its row names the file’s tree.',
    dur: 2100, apply(s, t) { s.reads = []; s.link1 = 0; s.link2 = 1; s.names = ['readme']; s.rows = []; if (walk(s, t, INODE_PATH, false, 3)) s.rows = [7]; } },
  { head: 'Seven page visits',
    say: 'Seven page visits, four distinct pages. Nothing was scanned or copied, and the rest of the 70,000 files were never looked at.',
    dur: 900, apply(s, t) {
      s.walk = null; s.reads = [...INODE_PATH, 'dir']; s.cache = []; s.rows = [1, 7]; s.names = ['readme'];
      s.tally = { text: '3 + 1 + 3 = 7 page visits', a: ease(t) };
    } },
  { head: 'Why a serial?',
    say: 'Why a number? mv src lib changes one row of /’s tree: src → 2 becomes lib → 2. Serial 2’s own tree of 1,000 names does not move.',
    dur: 2200, apply(s, t) {
      s.reads = []; s.rows = []; s.names = []; s.tally = null;
      s.t2 = ease(seg(t, 0, 0.3)); s.renamed = ease(seg(t, 0.3, 0.7)); s.kept = seg(t, 0.7, 1);
      s.moved = 0;
    } },
  { head: 'A name in lib/',
    say: 'A name in lib/ walks serial 2’s two-level tree: 3 + 2 + 3 = 8 pages. With 10 million files and 100,000 names a directory: 11.',
    dur: 2600, apply(s, t) {
      s.t2 = 1; s.renamed = 1; s.kept = 0; s.moved = 0; s.visits = 0; s.cached = 0; s.cache = []; s.lib = 1;
      walk(s, seg(t, 0, 0.35), INODE_PATH, false, 1);
      if (t > 0.35) { s.rows = [2]; walk(s, seg(t, 0.35, 0.6), ['t2top', 't2a'], true, 2); }
      if (t > 0.6) { walk(s, seg(t, 0.6, 1), INODE_PATH, false, 3); }
      if (t > 0.6) s.big = 1;
      if (t >= 1) { s.rows = [2, 9]; s.walk = null; }
      s.tally = { text: '3 + 2 + 3 = 8 page visits', a: seg(t, 0.8, 1) };
    } },
];

function stateAt(k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    Object.assign(s, { reads: [], cache: [], walk: null });
    STEPS[j].apply(s, j === k ? t : 1);
    if (STEPS[j].head) s.head = STEPS[j].head;
  }
  return s;
}

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
  const rect = (x, y, w, h, style, rx = 3) => add(svg('rect', { x, y, width: w, height: h, rx, style }));
  const mid = (id) => { const [x, y, w, h] = P[id]; return [x + w / 2, y, y + h]; };

  text(10, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  text(W - 6, 18, s.lib ? 'big.txt in lib/' : s.renamed > 0 ? 'mv src lib' : 'README.md in /', `fill: ${MUTED}`, 'end');

  // titles
  text(10, 38, 'inode table', `fill: ${INK}; font-weight: 700`);
  text(10, 51, '70,001 serials · 3 levels', `fill: ${MUTED}`);
  text(206, 38, '/’s directory tree', `fill: ${INK}; font-weight: 700`);
  text(206, 51, '20 names · 1 page', `fill: ${MUTED}`);

  // tree edges
  for (const [a, b] of EDGES) {
    if (a === 't2top' && !s.t2) continue;
    const [x1, , y1] = mid(a);
    const [x2, y2] = mid(b);
    const on = s.reads.includes(a) && s.reads.includes(b);
    add(svg('line', { x1, y1, x2, y2, style: `stroke: ${on ? INK : RULE}; stroke-width: ${on ? 2 : 1.2}; opacity: ${a === 't2top' ? s.t2 : 1}` }));
  }
  text(186, 112, '…', `fill: ${MUTED}`);
  text(138, 150, '…', `fill: ${MUTED}`);

  // pages
  const page = (id, alpha = 1) => {
    const [x, y, w, h, label] = P[id];
    const read = s.reads.includes(id);
    const hit = s.cache.includes(id);
    const fill = hit ? mix(GREEN, 24) : read ? TONE_SOFT : SURFACE;
    const stroke = read ? INK : RULE;
    rect(x, y, w, h, `fill: ${fill}; stroke: ${stroke}; stroke-width: ${read ? 2.2 : 1.1}; opacity: ${alpha}`, 2);
    if (label) text(x + w / 2, y + h / 2 + 4, label, `fill: ${read ? INK : MUTED}; opacity: ${alpha}`, 'middle');
  };
  for (const id of ['root', 'b0', 'b1', 'b2', 'l0', 'l1', 'l2']) page(id);

  // the first leaf, opened
  rect(10, 166, 186, 88, `fill: ${FIG}; stroke: ${RULE}; stroke-width: 1.1`, 4);
  add(svg('line', { x1: 10, y1: 156, x2: 10, y2: 166, style: `stroke: ${RULE}; stroke-dasharray: 2 2` }));
  add(svg('line', { x1: 48, y1: 156, x2: 196, y2: 166, style: `stroke: ${RULE}; stroke-dasharray: 2 2` }));
  text(18, 180, 'the first leaf: serials 1, 2, …', `fill: ${MUTED}; font-style: italic`);
  for (const [serial, [x, y, label]] of Object.entries(ROWS)) {
    const on = s.rows.includes(Number(serial));
    if (on) rect(x - 4, y - 11, 178, 15, `fill: ${TONE_SOFT}; stroke: ${INK}; stroke-width: 1.6`, 3);
    text(x, y, label, `fill: ${on ? INK : MUTED}; font-weight: ${on ? 700 : 400}`);
  }

  // /'s directory tree: one page
  page('dir');
  const nameRow = (y, name, serial, on, alpha = 1) => {
    if (on) rect(210, y - 11, 116, 15, `fill: ${TONE_SOFT}; stroke: ${INK}; stroke-width: 1.6`, 3);
    text(216, y, name, `fill: ${on ? INK : MUTED}; font-weight: ${on ? 700 : 400}; opacity: ${alpha}`);
    text(322, y, serial, `fill: ${on ? INK : MUTED}; font-weight: ${on ? 700 : 400}; opacity: ${alpha}`, 'end');
  };
  nameRow(80, 'README.md', '→ 7', s.names.includes('readme'));
  // src → 2 turns into lib → 2
  if (s.renamed < 1) nameRow(98, 'src', '→ 2', false, 1 - s.renamed);
  if (s.renamed > 0) {
    if (s.renamed < 1) add(svg('line', { x1: 214, y1: 94, x2: 214 + 22 * s.renamed, y2: 94, style: `stroke: ${INK}; stroke-width: 1.4` }));
    nameRow(98, 'lib', '→ 2', s.renamed >= 1 && s.kept > 0, s.renamed);
  }
  text(216, 120, '+ 18 more names', `fill: ${MUTED}`);

  // links between walks
  if (s.link1) {
    const a = s.link1;
    add(svg('path', { d: 'M 196 196 C 204 196, 200 110, 206 104', style: `fill: none; stroke: ${INK}; stroke-width: 1.4; stroke-dasharray: 3 2; opacity: ${a}` }));
    add(svg('path', { d: 'M 200 101 L 206 104 L 201 109', style: `fill: none; stroke: ${INK}; stroke-width: 1.4; opacity: ${a}` }));
  }
  if (s.link2) {
    const a = s.link2;
    add(svg('path', { d: 'M 210 76 C 180 60, 150 62, 130 68', style: `fill: none; stroke: ${INK}; stroke-width: 1.4; stroke-dasharray: 3 2; opacity: ${a}` }));
    add(svg('path', { d: 'M 136 64 L 130 68 L 136 72', style: `fill: none; stroke: ${INK}; stroke-width: 1.4; opacity: ${a}` }));
  }
  // walk badges
  if (s.walk) {
    const at = { 1: [140, 72], 2: [196, 72], 3: [56, 80] }[s.walk];
    if (s.renamed >= 1 && s.walk === 2) at.splice(0, 2, 202, 214);
    add(svg('circle', { cx: at[0], cy: at[1] - 4, r: 8, style: `fill: ${TONE}` }));
    text(at[0], at[1], String(s.walk), `fill: ${FIG}; font-weight: 700`, 'middle');
  }
  if (s.cache.length) text(10, 272, 'green: already in the shared cache', `fill: ${GREEN}; font-weight: 600`);

  // serial 2's tree (src/, now lib/)
  if (s.t2) {
    const g = add(svg('g', { style: `opacity: ${s.t2}` }));
    g.append(svg('rect', { x: 206, y: 166, width: 124, height: 96, rx: 4, style: `fill: ${FIG}; stroke: ${s.kept ? GREEN : RULE}; stroke-width: ${s.kept ? 2 : 1.1}` }));
    g.append(svg('text', { x: 212, y: 182, style: `font-size: 11px; font-weight: 700; fill: ${INK}` }, 'serial 2’s tree'));
    g.append(svg('text', { x: 212, y: 196, style: `font-size: 11px; fill: ${MUTED}` }, '1,000 names · 2 levels'));
    for (const id of ['t2top', 't2a', 't2b', 't2c']) page(id, s.t2);
    if (s.big) g.append(svg('text', { x: 214, y: 257, style: `font-size: 11px; font-weight: 700; fill: ${INK}` }, 'big.txt → 9'));
    if (s.kept) {
      const k = add(svg('g', { style: `opacity: ${s.kept}` }));
      k.append(svg('path', { d: 'M 318 104 L 318 164', style: `fill: none; stroke: ${GREEN}; stroke-width: 1.6; stroke-dasharray: 3 2` }));
      k.append(svg('path', { d: 'M 313 158 L 318 165 L 323 158', style: `fill: none; stroke: ${GREEN}; stroke-width: 1.6` }));
      k.append(svg('text', { x: 214, y: 257, style: `font-size: 11px; font-weight: 700; fill: ${GREEN}` }, 'not one child moved'));
    }
  }
  // the tally
  if (s.tally) text(10, 294, s.tally.text, `font-size: 13px; font-weight: 700; fill: ${INK}; opacity: ${s.tally.a}`);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The Base’s inode table, a three-level tree keyed by serial, beside the directory tree of /; a lookup walks the inode table, then the directory tree, then the inode table again.' });
  const stage = svg('g', { style: 'stroke: none' });
  view.append(stage);
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats');
  stats.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sVisits = stat('page visits');
  const sCache = stat('of them already in the cache');
  const sScan = stat('files scanned');
  const sMoved = stat('children moved by mv src lib');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let k = 0;
  let t = 1;
  let mode = 'idle';
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;

  function render() {
    const s = stateAt(k, t);
    draw(stage, s);
    sVisits.textContent = String(s.visits);
    sCache.textContent = String(s.cached);
    sScan.textContent = '0';
    sMoved.textContent = s.moved == null ? '–' : String(s.moved);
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

for (const img of document.querySelectorAll('img[data-live="base"]')) mount(img);
