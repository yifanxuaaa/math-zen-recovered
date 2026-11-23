// The movable version of lookup.svg: "Lookup, step by step".
//
// The moment of the page: the call has made its four changes and committed. The commit
// sealed generation 1 (the blue sheet: big.txt's edit, the rename, the whiteouts, notes.md)
// and is still running; a background process of the same call appended to notes.md after
// the seal, so generation 2 (the orange, live sheet) holds notes.md's new row; the floor is
// 0, so under both lies the Base the call mounted, 70,000 files. Four commands run against
// the view, one column each, and an arrow looks down through the sheets until something
// answers:
//   cat README.md     no row in either sheet: it falls through to the Base, which answers
//                     in three short walks (inode table to /'s row, /'s one page of names to
//                     serial 7, inode table to serial 7's row): 7 page visits, 3 seeks.
//   stat lib/big.txt  lib has a sealed row (the rename) binding it to serial 2; big.txt has
//                     no row, so the Base finds the name in serial 2's tree, the tree it
//                     stored as src (serial 9); then serial 9's own row is in the sealed
//                     sheet (the edit) and wins over the Base's: 6 seeks, 11 page visits.
//   ls build          the sealed sheet has a whiteout for build: no such file, 2 seeks, the
//                     Base's 100 files never looked at.
//   cat notes.md      its name row is sealed (created before the seal); its file row is in
//                     the live sheet (the append) and the newest row wins: 3 seeks, no Base.
// For contrast, the strip at the bottom: on overlayfs at call 130 of chapter 1's story, the
// lookup of README.md checks 129 layers (layerfs-overlay-stack.py --model); LayerFS at most
// three, whatever the number of commits.
//
// Seek and page counts: math-zen/tools/figures/the-workspace-view-in-layerfs.py --model
// (inode table of 70,001 serials, 3 levels; / of 20 names, one page; src of 1,000 names, two
// levels). The algorithm is LayerFS 2.0's at 8676948f10: layerfs-workspace
// operations/kernel_read.rs (LOOKUP), mutation/eval.rs, workspace/view.rs; layerfs-overlay
// database/statements.rs (the newest row with installed < generation <= active). Serials
// are illustrative. The sealed row of / that each lookup reads first is counted in the
// seeks but not drawn.
//
// Colours, shared by the six Overlay chapters: orange = the live page; blue = the sealed
// page; grey on the surface colour = the Base; a dashed grey tile with × = a whiteout; a
// thick ink outline = the row or page that answers; red = overlayfs.
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 60 ms per character of its text (at least 4 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture (the last step,
// all four looks) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 362;
const dwell = (text) => Math.max(4000, 60 * text.length);
const ease = (q) => 1 - (1 - q) ** 3;
const clamp = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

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
const BLUE = 'var(--color-plot-blue)';
const RED = 'var(--color-plot-red)';
const GREEN = 'var(--color-plot-green)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const TONE = 'var(--color-language-ink)';
const SURFACE = 'var(--color-surface)';
const FIGURE = 'var(--color-figure)';

// Geometry (the still, lookup.svg, uses the same numbers)
const COL = { x: (j) => 5 + j * 83, w: 79 };
const cx = (j) => COL.x(j) + COL.w / 2;
const HEAD = { y: 6, h: 34 };
const LIVE = { y: 64, h: 40 };
const SEALED = { y: 126, h: 40 };
const BASE = { y: 194, h: 76 };
const TILE = { dx: 14, w: 63, h: 30 };
const tileX = (j) => COL.x(j) + TILE.dx;
const tileCx = (j) => tileX(j) + TILE.w / 2;
const TALLY_Y = 284;
const STRIP = { y: 326, bx: 150, bw: 150 };
const OV_LAYERS = 129;

const CMDS = [
  { verb: 'cat', path: 'README.md' },
  { verb: 'stat', path: 'lib/big.txt' },
  { verb: 'ls', path: 'build' },
  { verb: 'cat', path: 'notes.md' },
];
const TALLY = [['3 seeks', '7 pages'], ['6 seeks', '11 pages'], ['2 seeks', 'no page'], ['3 seeks', 'no page']];
const DONE_AT = [2, 4, 5, 6];   // the step after which each command's tally shows

// Each state: cmd (the active column, or 'all'), arrows drawn, anim (which arrow grows),
// stats for the active command.
const STATES = [
  { cmd: null, arrows: [], stats: ['—', '0', '0', '—'],
    say: 'While the commit runs, the view has three layers: the live page (new writes), the sealed page (what the commit stores), the Base. Press Play or Step.' },
  { cmd: 0, arrows: ['readme'], anim: 'readme', stats: ['cat README.md', '2', '0', '…'],
    say: 'cat README.md: neither page has a row for this name, so the look falls straight through both of them, down to the Base.' },
  { cmd: 0, arrows: ['readme'], walk: true, anim: 'walk', stats: ['cat README.md', '3', '7', 'the Base'],
    say: 'The Base answers in three short walks: the inode table to /’s row, /’s one page of names to README.md, the inode table again: 7 page visits.' },
  { cmd: 1, arrows: ['readme', 'bigName'], walk: true, anim: 'bigName', stats: ['stat lib/big.txt', '5', '11', '…'],
    say: 'stat lib/big.txt: lib has a sealed row, left by the rename. big.txt has none, so the Base finds that name in the tree it stored as src.' },
  { cmd: 1, arrows: ['readme', 'bigName', 'big'], walk: true, anim: 'big', stats: ['stat lib/big.txt', '6', '11', 'sealed row'],
    say: 'Then the file’s own row: the sealed page has one from the edit, and it wins over the Base. stat shows the new time and reads no byte.' },
  { cmd: 2, arrows: ['readme', 'big', 'build'], walk: true, anim: 'build', stats: ['ls build', '2', '0', 'whiteout ×'],
    say: 'ls build: the sealed page holds a whiteout for build, so the answer is “no such file” at once. The Base’s 100 files are never looked at.' },
  { cmd: 3, arrows: ['readme', 'big', 'build', 'notes'], walk: true, anim: 'notes', stats: ['cat notes.md', '3', '0', 'live row'],
    say: 'cat notes.md: the background append left a live row after the seal, and the newest row wins. The Base is not asked; it has no notes.md.' },
  { cmd: 'all', arrows: ['readme', 'big', 'build', 'notes'], walk: true, stats: ['all four', '14', '18', '≤ 3 layers'],
    say: 'Each look stops at the first layer with something to say, after at most two local pages. On overlayfs at call 130, README.md checks 129 layers.' },
];

// where each arrow starts and stops: [x, y0, y1]
const ARROWS = {
  readme: [cx(0), HEAD.y + HEAD.h, BASE.y + 4],
  big: [tileCx(1), HEAD.y + HEAD.h, SEALED.y + 5],
  build: [tileCx(2), HEAD.y + HEAD.h, SEALED.y + 5],
  notes: [tileCx(3), HEAD.y + HEAD.h, LIVE.y + 5],
};

// ---------- drawing ----------
const T = (stage, x, y, text, style, anchor = 'start') => {
  const node = svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; fill: ${MUTED}; ${style ?? ''}` }, text);
  stage.append(node);
  return node;
};
const R = (stage, x, y, w, h, style, rx = 3) => stage.append(svg('rect', { x, y, width: w, height: h, rx, style }));
const halo = `paint-order: stroke; stroke: ${FIGURE}; stroke-width: 4px; stroke-linejoin: round`;

function arrowDown(stage, x, y0, y1, colour = INK, width = 2, dash = '') {
  if (y1 - y0 < 3) return;
  stage.append(svg('line', { x1: x, y1: y0, x2: x, y2: y1 - 4, style: `stroke: ${colour}; stroke-width: ${width}${dash ? `; stroke-dasharray: ${dash}` : ''}` }));
  stage.append(svg('path', { d: `M${x - 4.5} ${y1 - 7} L${x} ${y1} L${x + 4.5} ${y1 - 7} Z`, style: `fill: ${colour}; stroke: none` }));
}

// a tile on a sheet. look: live | sealed | white | base | ghost; hot: the answer; faded
function tile(stage, j, y, look, name, sub, { hot = false, faded = false } = {}) {
  const L = {
    live: [mix(ORANGE, 22), ORANGE, ''],
    sealed: [mix(BLUE, 18), BLUE, ''],
    white: [FIGURE, MUTED, '4 3'],
    base: [FIGURE, MUTED, ''],
    ghost: ['none', RULE, '4 3'],
  }[look];
  const g = svg('g', { opacity: faded ? 0.4 : 1 });
  R(g, tileX(j), y, TILE.w, TILE.h, `fill: ${L[0]}; stroke: ${hot ? INK : L[1]}; stroke-width: ${hot ? 2.6 : 1.4}${L[2] && !hot ? `; stroke-dasharray: ${L[2]}` : ''}`, 4);
  T(g, tileCx(j), y + 12, name, `font-size: 11.5px; font-weight: 600; fill: ${look === 'white' || look === 'ghost' ? MUTED : INK}`, 'middle');
  T(g, tileCx(j), y + 26, sub, `fill: ${look === 'base' || look === 'ghost' || look === 'white' ? MUTED : INK}`, 'middle');
  stage.append(g);
}

function band(stage, r, fill, stroke) {
  R(stage, 3, r.y, W - 6, r.h, `fill: ${fill}; stroke: ${stroke}; stroke-width: 1.4`, 6);
}
const bandLabel = (stage, r, label, fill) => T(stage, 8, r.y - 5, label, `font-size: 11.5px; font-weight: 700; fill: ${fill}; ${halo}`);

// the three short walks of README.md in the Base, inside column 0. p: 0..1 drawn
const MINI = { x: 12, y: BASE.y + 9, s: 11, gap: 14, nx: 35, ny: BASE.y + 22, nw: 45, nh: 16 };
function miniWalk(stage, p, hot) {
  const sq = (k) => ({ x: MINI.x, y: MINI.y + k * MINI.gap });
  for (let k = 0; k < 3; k += 1) {
    const { x, y } = sq(k);
    R(stage, x, y, MINI.s, MINI.s - 2, `fill: ${p > 0 ? mix(GREEN, 16) : FIGURE}; stroke: ${p > 0 ? INK : MUTED}; stroke-width: ${p > 0 ? 1.8 : 1.1}`, 1.5);
    if (k < 2) stage.append(svg('line', { x1: x + MINI.s / 2, y1: y + MINI.s - 2, x2: x + MINI.s / 2, y2: y + MINI.gap, style: `stroke: ${MUTED}; stroke-width: 1` }));
  }
  const namesOn = p > 0.45;
  R(stage, MINI.nx, MINI.ny, MINI.nw, MINI.nh, `fill: ${namesOn ? mix(GREEN, 16) : FIGURE}; stroke: ${namesOn ? INK : MUTED}; stroke-width: ${namesOn ? 1.8 : 1.1}`, 2);
  T(stage, MINI.nx + MINI.nw / 2, MINI.ny + 12, '/ names', `fill: ${INK}`, 'middle');
  // walk 1: down the inode table; walk 2: across to /'s names; walk 3: back, cached
  const leaf = sq(2);
  if (p > 0.4) {
    const t = clamp((p - 0.4) / 0.25);
    const x0 = leaf.x + MINI.s;
    const y0 = leaf.y + 3;
    const x1 = MINI.nx;
    const y1 = MINI.ny + MINI.nh - 3;
    stage.append(svg('path', { d: `M${x0} ${y0} L${lerp(x0, x1, t)} ${lerp(y0, y1, t)}`, style: `stroke: ${INK}; stroke-width: 1.6; fill: none` }));
  }
  if (p > 0.75) {
    const t = clamp((p - 0.75) / 0.25);
    const y0 = MINI.ny + 4;
    const x1 = MINI.x + MINI.s;
    const y1 = MINI.y + 3;
    stage.append(svg('path', { d: `M${MINI.nx} ${y0} L${lerp(MINI.nx, x1, t)} ${lerp(y0, y1, t)}`, style: `stroke: ${INK}; stroke-width: 1.4; stroke-dasharray: 3 2; fill: none` }));
  }
  T(stage, cx(0), BASE.y + 60, 'README.md', `font-size: 11.5px; font-weight: 600; fill: ${INK}`, 'middle');
  if (hot) R(stage, COL.x(0) + 3, BASE.y + 4, COL.w - 6, BASE.h - 8, `fill: none; stroke: ${INK}; stroke-width: 2.6`, 5);
}

function strip(stage, opacity) {
  const g = svg('g', { opacity });
  const { y, bx, bw } = STRIP;
  g.append(svg('line', { x1: 8, y1: y - 24, x2: W - 8, y2: y - 24, style: `stroke: ${RULE}; stroke-width: 1` }));
  T(g, 8, y - 9, 'Layers one look may check', `font-size: 11.5px; font-weight: 600; fill: ${INK}`);
  T(g, 8, y + 9, 'overlayfs, call 130', `font-weight: 600; fill: ${RED}`);
  const u = bw / OV_LAYERS;
  for (let k = 0; k < OV_LAYERS; k += 1) {
    g.append(svg('rect', { x: bx + k * u, y: y, width: Math.max(0.6, u - 0.4), height: 11, style: `fill: ${RED}; stroke: none` }));
  }
  T(g, bx + bw + 5, y + 9, String(OV_LAYERS), `font-weight: 600; fill: ${RED}`);
  T(g, 8, y + 26, 'LayerFS, any commit', `font-weight: 600; fill: ${TONE}`);
  for (const [k, c] of [[0, ORANGE], [1, BLUE], [2, MUTED]]) {
    g.append(svg('rect', { x: bx + k * 5, y: y + 17, width: 3.4, height: 11, style: `fill: ${c}; stroke: none` }));
  }
  T(g, bx + 20, y + 26, '3 at most', `font-weight: 600; fill: ${TONE}`);
  stage.append(g);
}

// one frame of state s at progress q
function frame(stage, s, q, at) {
  stage.replaceChildren();
  const e = ease(q);
  const grow = (name) => (s.anim === name ? e : 1);
  const has = (name) => s.arrows.includes(name);
  const reached = (name) => has(name) && grow(name) >= 0.98;

  // command headers
  CMDS.forEach((c, j) => {
    const on = s.cmd === j || s.cmd === 'all';
    R(stage, COL.x(j), HEAD.y, COL.w, HEAD.h, `fill: ${FIGURE}; stroke: ${on ? INK : RULE}; stroke-width: ${on ? 2 : 1.2}`, 5);
    T(stage, cx(j), HEAD.y + 13, c.verb, `font-family: var(--font-mono, monospace); fill: ${on ? INK : MUTED}`, 'middle');
    T(stage, cx(j), HEAD.y + 27, c.path, `font-size: 11.5px; font-weight: 600; fill: ${on ? INK : MUTED}`, 'middle');
  });

  // the three layers
  band(stage, LIVE, mix(ORANGE, 8), ORANGE);
  band(stage, SEALED, mix(BLUE, 8), BLUE);
  band(stage, BASE, SURFACE, RULE);

  // tiles
  const ty = (r) => r.y + 5;
  tile(stage, 3, ty(LIVE), 'live', 'notes.md', 'appended', { hot: reached('notes') });
  tile(stage, 1, ty(SEALED), 'sealed', 'big.txt', 'edited', { hot: reached('big') });
  tile(stage, 2, ty(SEALED), 'white', '× build', 'deleted', { hot: reached('build') });
  tile(stage, 3, ty(SEALED), 'sealed', 'notes.md', 'created', { faded: reached('notes') });
  tile(stage, 1, BASE.y + 8, 'base', 'big.txt', '24 MiB', { hot: s.anim === 'bigName' && q >= 0.98 });
  tile(stage, 2, BASE.y + 8, 'base', 'build/', reached('build') ? 'hidden' : '100 files', { faded: reached('build') });
  tile(stage, 3, BASE.y + 8, 'ghost', 'notes.md', 'not here');
  if (has('big') || s.anim === 'bigName') {
    T(stage, tileCx(1), BASE.y + 54, reached('big') ? 'its bytes stay here' : 'name, in src’s tree', `fill: ${MUTED}`, 'middle');
  }
  if (has('notes') && reached('notes')) T(stage, tileCx(3), SEALED.y + SEALED.h - 2 + 12, 'older row', `fill: ${MUTED}; ${halo}`, 'middle');
  // README.md's cell of the Base
  const walkP = s.walk ? (s.anim === 'walk' ? q : 1) : 0;
  miniWalk(stage, walkP, s.walk && walkP >= 1 && (s.cmd === 0 || s.cmd === 'all'));

  // "no row" where the README.md look passes through
  if (has('readme')) {
    const y = ARROWS.readme[1] + (ARROWS.readme[2] - ARROWS.readme[1]) * grow('readme');
    for (const r of [LIVE, SEALED]) {
      if (y > r.y + r.h / 2) T(stage, cx(0) + 7, r.y + r.h / 2 + 4, 'no row', `font-style: italic; fill: ${MUTED}`);
    }
  }

  // the name look of lib/big.txt: down the column's left edge, into the Base's tile
  if (s.anim === 'bigName' || has('bigName')) {
    const g = svg('g', { opacity: s.cmd === 1 ? 1 : 0.35 });
    const x = COL.x(1) + 6;
    const y0 = HEAD.y + HEAD.h;
    const yEnd = BASE.y + 22;
    const t = s.anim === 'bigName' ? e : 1;
    const yNow = lerp(y0, yEnd, t);
    g.append(svg('line', { x1: x, y1: y0, x2: x, y2: yNow, style: `stroke: ${INK}; stroke-width: 1.4; stroke-dasharray: 3 2` }));
    if (t >= 0.98) {
      g.append(svg('line', { x1: x, y1: yEnd, x2: tileX(1) - 5, y2: yEnd, style: `stroke: ${INK}; stroke-width: 1.4; stroke-dasharray: 3 2` }));
      g.append(svg('path', { d: `M${tileX(1) - 7} ${yEnd - 4} L${tileX(1)} ${yEnd} L${tileX(1) - 7} ${yEnd + 4} Z`, style: `fill: ${INK}` }));
    }
    stage.append(g);
  }

  // the looks
  for (const name of ['readme', 'big', 'build', 'notes']) {
    if (!has(name)) continue;
    const [x, y0, y1] = ARROWS[name];
    const active = (name === 'readme' && s.cmd === 0) || (name === 'big' && s.cmd === 1) || (name === 'build' && s.cmd === 2) || (name === 'notes' && s.cmd === 3) || s.cmd === 'all';
    const g = svg('g', { opacity: active ? 1 : 0.35 });
    arrowDown(g, x, y0, lerp(y0, y1, grow(name)), INK, active ? 2.2 : 1.6);
    stage.append(g);
  }

  // the tally under each column, once its command is done
  CMDS.forEach((c, j) => {
    if (at < DONE_AT[j]) return;
    const op = at === DONE_AT[j] ? clamp(q * 2 - 0.6) : 1;
    const g = svg('g', { opacity: op });
    T(g, cx(j), TALLY_Y, TALLY[j][0], `font-weight: 600; fill: ${INK}`, 'middle');
    T(g, cx(j), TALLY_Y + 14, TALLY[j][1], `fill: ${TALLY[j][1] === 'no page' ? MUTED : INK}`, 'middle');
    stage.append(g);
  });

  // the layers' names, over the looks
  bandLabel(stage, LIVE, 'Live page · writes since the seal', ORANGE);
  bandLabel(stage, SEALED, 'Sealed page · what the commit stores', BLUE);
  bandLabel(stage, BASE, 'Base · the commit mounted · 70,000 files', MUTED);

  if (at >= 1) strip(stage, at === 1 ? clamp(q * 1.5) : 1);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Four commands look down through the live page, the sealed page and the Base: cat README.md falls through to the Base, stat lib/big.txt stops at a sealed row, ls build at a whiteout, cat notes.md at a live row.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [look, text] of [['live', 'live page row'], ['sealed', 'sealed row'], ['white', 'whiteout ×'], ['base', 'Base'], ['hot', 'where the look stops']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = {
      live: `height: 9px; border: 1.4px solid ${ORANGE}; background: ${mix(ORANGE, 22)}`,
      sealed: `height: 9px; border: 1.4px solid ${BLUE}; background: ${mix(BLUE, 18)}`,
      white: `height: 9px; border: 1.4px dashed ${MUTED}; background: ${FIGURE}`,
      base: `height: 9px; border: 1.2px solid ${MUTED}; background: ${SURFACE}`,
      hot: `height: 9px; border: 2.4px solid ${INK}; background: ${FIGURE}`,
    }[look];
    item.append(swatch, text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sSeeks = stat('Notebook seeks');
  const sPages = stat('Base page visits');
  const sCopied = stat('Bytes copied');
  const sStop = stat('Stopped at');
  sStop.style.fontSize = '0.95rem';
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let playing = false;
  let timer = 0;
  let raf = 0;
  const length = (s) => (s.anim === 'walk' ? 2000 : 1100);

  function paint(q) {
    const s = STATES[at];
    frame(stage, s, q, at);
    const v = s.stats;
    sCopied.textContent = '0';
    sSeeks.textContent = v[1];
    sPages.textContent = s.anim === 'walk' && q < 1 ? String(Math.round(7 * q)) : v[2];
    sStop.textContent = q < 1 && s.anim ? '…' : v[3];
  }
  function show() {
    const s = STATES[at];
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= STATES.length - 1;
  }
  function animate() {
    cancelAnimationFrame(raf);
    const s = STATES[at];
    if (still.matches || !s.anim) { paint(1); return; }
    const start = performance.now();
    const total = length(s);
    const tick = (now) => {
      if (!figure.isConnected) return;
      const q = Math.min(1, (now - start) / total);
      paint(q);
      if (q < 1) raf = requestAnimationFrame(tick);
    };
    paint(0);
    raf = requestAnimationFrame(tick);
  }
  function advance() {
    if (at >= STATES.length - 1) return false;
    at += 1;
    show();
    animate();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= STATES.length - 1) { stop(); show(); return; }
    timer = setTimeout(next, dwell(STATES[at].say));
  }
  function restart() { stop(); cancelAnimationFrame(raf); at = 0; show(); paint(1); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= STATES.length - 1) { cancelAnimationFrame(raf); at = 0; show(); paint(1); }
    playing = true;
    play.textContent = 'Pause';
    timer = setTimeout(next, at === 0 ? 300 : dwell(STATES[at].say));
  });
  reset.addEventListener('click', restart);

  show();
  paint(1);
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="lookup"]')) mount(img);
