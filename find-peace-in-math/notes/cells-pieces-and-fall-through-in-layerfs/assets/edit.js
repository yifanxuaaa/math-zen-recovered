// The movable version of edit.svg: "One call, up close".
//
// Call 1 of the Overlay story changes the 40-byte line at byte 9,000,000 of big.txt
// (24 MiB). Two ways the change can reach LayerFS:
//   "Write the line"   the tool writes only the 40 bytes where they are (pwrite);
//   "Rewrite the file" the tool truncates the file to 0 and writes all of it again,
//                      192 kernel writes of 128 KiB (the FUSE max_write).
// Top: the whole file, the Notebook's layer over the Base, with the cutoff (the wall past
// which nothing falls through). Middle: the 128 KiB read window around the line, 32 cells,
// over the Base's chunks in that window. Bottom: what the call keeps for the file, against
// what overlayfs's upper directory holds at the same moment, to scale.
//
// Colours, shared by the six Overlay pages: orange = rows of the live page (cells and
// dense runs); green = a piece, a pointer to committed bytes, none copied; grey on the
// surface = the Base; red = overlayfs; dashed grey arrows = bytes falling through; green
// arrows = a piece naming Base bytes; a solid ink outline = a read.
//
// Every number comes from the model in
// math-zen/tools/figures/cells-pieces-and-fall-through-in-layerfs.py --model, which copies
// LayerFS 2.0's payload code (8676948f10) and checks every composed read against a plain
// byte array. Chunks of the committed file are drawn at exactly 19,418 bytes (the mean of
// LayerFS's 8 MiB test file), so chunk edges are illustrative; cells, slots, masks, rows
// and pieces are the code's. Chunk #464 (bytes 8,990,534 to 9,009,952) holds the line.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript edit.svg (the last
// step of "Write the line") stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 330;
const dwell = (text) => Math.max(4000, 60 * text.length);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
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
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';

const F = 25165824;              // 24 MiB
const AT = 9000000;              // the line
const CELL = 4096;
const CELL_AT = 8998912;         // cell 2,197
const WIN0 = 8912896;            // the 128 KiB read window that holds the line
const WIN1 = 9043968;
const CHUNK = 19418;             // illustrative chunk size; chunk #k starts at (k - 1) * CHUNK

// geometry
const X0 = 10;
const X1 = 330;
const XF = (b) => X0 + ((X1 - X0) * b) / F;
const WX = (b) => X0 + ((X1 - X0) * (Math.min(WIN1, Math.max(WIN0, b)) - WIN0)) / (WIN1 - WIN0);
const NB_Y = 40;
const BASE_Y = 92;
const WN_Y = 140;
const WB_Y = 196;
const BAR_Y = 256;

// A state: the file's size and cutoff, its local regions [from, to, kind] (cell, run,
// piece), what is outlined, which arrows show, and the counts.
const base = () => ({
  head: '', size: F, cutoff: F, regions: [], look: 0, read: 0, fall: 0, refs: 0, refsWin: 0,
  stored: 0, named: 0, baseRead: 0, upper: 0, chunk464: 0,
});
const CELLROW = [CELL_AT, CELL_AT + CELL, 'cell'];

const LINE_MODE = {
  name: 'Write the line',
  steps: [
    { say: 'One call changes the 40-byte line at byte 9,000,000 of big.txt, 24 MiB, by writing just those 40 bytes. Press Play or Step.',
      dur: 0, apply() {} },
    { head: 'Where the line lands',
      say: 'The line sits 1,088 bytes into cell 2,197, inside one 32 KiB slot. One lookup in that slot finds no row that holds the cell yet.',
      dur: 900, apply(s, t) { s.look = ease(t); } },
    { head: 'The write',
      say: 'The Writer stores one row: the cell up to its last written byte, 1,128 bytes, and a 141-byte mask marking the 40. No Base byte is read.',
      dur: 1200, apply(s, t) {
        s.look = 1 - t; s.regions = [CELLROW]; s.stored = t >= 0.3 ? 1269 : 0; s.upper = F * ease(t);
      } },
    { head: 'A read: the rows',
      say: 'A read of the 128 KiB around the line takes one scan of this file’s rows in the window. One row is there; its mask decides 40 bytes.',
      dur: 900, apply(s, t) { s.read = ease(t); } },
    { head: 'A read: fall-through',
      say: 'The other 131,032 bytes are decided by no row and lie below the cutoff, so they fall through: one Base read of 131,072 bytes, 40 unused.',
      dur: 1400, apply(s, t) { s.fall = t; if (t >= 0.5) s.baseRead = 131072; } },
  ],
};
const P1 = (to) => [0, to, 'piece'];
const REWRITE_MODE = {
  name: 'Rewrite the file',
  steps: [
    { say: 'The same change, saved the way many tools save: truncate the file to 0, then write all 24 MiB again, 128 KiB at a time. Press Play or Step.',
      dur: 0, apply() {} },
    { head: 'Truncate to 0',
      say: 'Truncating to 0 adds one step to the staircase and moves the cutoff to 0. Nothing falls through any more, and no row or byte is visited.',
      dur: 1600, apply(s, t) { s.cutoff = F * (1 - ease(t)); s.size = F * (1 - ease(t)); } },
    { head: 'Write 1 of 192',
      say: 'Write 1: its chunks #1 to #6 equal the committed ones, so their whole cells become a piece, a pointer into the Base. The ragged end is stored.',
      dur: 1200, apply(s, t) {
        s.size = 131072; s.upper = 131072;
        s.regions = [P1(114688), [114688, 131072, 'run']]; s.refs = ease(t);
        s.stored = 16384; s.named = 114688;
      } },
    { head: 'Writes 2 to 68',
      say: 'Writes 2 to 68 match too. Each time the same piece grows and the cells stored for the last chunk are dropped: one piece, one short run.',
      dur: 2600, apply(s, t) {
        const to = lerp(114688, 8908800, t);
        s.size = to + 4096; s.upper = s.size;
        s.regions = [P1(to), [to, to + 4096, 'run']];
        s.stored = 4096; s.named = to;
      } },
    { head: 'Write 69: the line',
      say: 'Write 69 holds the line. Chunk #464 differs, so its bytes, widened to whole cells, are stored: one run of 24,576 bytes. A new piece follows.',
      dur: 1400, apply(s, t) {
        s.size = WIN1; s.upper = WIN1; s.chunk464 = ease(t);
        s.regions = [P1(8986624), [8986624, 9011200, 'run'], [9011200, 9027584, 'piece'], [9027584, WIN1, 'run']];
        s.stored = 40960; s.named = 9003008; s.refsWin = ease(t);
      } },
    { head: 'Writes 70 to 192',
      say: 'The rest matches. The file ends as two pieces and one run: 24,576 bytes stored for 25,165,824 written. overlayfs’s upper holds them all.',
      dur: 2600, apply(s, t) {
        const to = lerp(9027584, F, t);
        s.size = to; s.upper = to;
        s.regions = [P1(8986624), [8986624, 9011200, 'run'], [9011200, to, 'piece']];
        s.stored = 24576; s.named = 8986624 + to - 9011200;
      } },
    { head: 'A read of the window',
      say: 'A read of the same window: the run gives 24,576 bytes, and the two pieces two ranges, read from the committed bytes they point at.',
      dur: 1400, apply(s, t) { s.read = ease(seg(t, 0, 0.4)); s.refsWin = 1 + ease(seg(t, 0.3, 1)); if (t >= 0.5) s.baseRead = 106496; } },
  ],
};
const MODES = { line: LINE_MODE, rewrite: REWRITE_MODE };

function stateAt(mode, k, t) {
  const s = base();
  const steps = MODES[mode].steps;
  for (let j = 1; j <= k; j += 1) {
    Object.assign(s, { look: 0 });
    steps[j].apply(s, j === k ? t : 1);
    if (steps[j].head) s.head = steps[j].head;
  }
  if (!s.head) s.head = mode === 'line' ? 'Write the line' : 'Rewrite the file';
  return s;
}

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
  const rect = (x, y, w, h, style, rx = 2) => add(svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }));
  const arrow = (x, y1, y2, a, color, width = 1.1, dash = '3 2') => {
    if (a <= 0) return;
    const tip = lerp(y1, y2, a);
    add(svg('line', { x1: x, y1, x2: x, y2: tip, style: `stroke: ${color}; stroke-width: ${width}; stroke-dasharray: ${dash}` }));
    if (a > 0.3) add(svg('path', { d: `M ${x - 3} ${tip - 4} L ${x} ${tip} L ${x + 3} ${tip - 4}`, style: `fill: none; stroke: ${color}; stroke-width: ${width}` }));
  };
  const STYLE = {
    cell: `fill: ${ORANGE}; stroke: ${INK}; stroke-width: 0.6`,
    run: `fill: ${ORANGE}; stroke: ${INK}; stroke-width: 0.6`,
    piece: `fill: ${mix(GREEN, 28)}; stroke: ${GREEN}; stroke-width: 1.1`,
  };
  const hatch = (x, y, w, h, label) => {
    rect(x, y, w, h, `fill: ${mix(MUTED, 11)}; stroke: none`, 0);
    if (label && w > 190) text(x + w - 6, y + h / 2 + 4, 'past the cutoff: nothing falls through', `fill: ${INK}; font-weight: 600; paint-order: stroke; stroke: ${FIG}; stroke-width: 4px; stroke-linejoin: round`, 'end');
  };

  text(X0, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  text(X1, 18, `cutoff ${fmt(s.cutoff)}`, `fill: ${MUTED}`, 'end');

  // the whole file: the Notebook's layer over the Base
  text(X0, NB_Y - 4, 'this call’s Notebook', `fill: ${MUTED}`);
  text(X1, NB_Y - 4, `size ${fmt(s.size)}`, `fill: ${MUTED}`, 'end');
  rect(X0, NB_Y, X1 - X0, 16, `fill: ${FIG}; stroke: ${ORANGE}; stroke-width: 1.1; stroke-dasharray: 3 2`);
  // past the cutoff nothing falls through: the gap is hatched
  if (s.cutoff < F) hatch(XF(s.cutoff), NB_Y + 18, X1 - XF(s.cutoff), BASE_Y - NB_Y - 20, !s.regions.length);
  for (const [a, b, kind] of s.regions) rect(XF(a), NB_Y + 1, Math.max(kind === 'piece' ? 1 : 3, XF(b) - XF(a)), 14, STYLE[kind], 1);
  rect(X0, BASE_Y, X1 - X0, 16, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`);
  // guides from the window on the whole file to its magnified copy below
  add(svg('path', { d: `M ${XF(WIN0) - 2} ${NB_Y + 19} L ${X0} ${WN_Y - 20} M ${XF(WIN1) + 2} ${NB_Y + 19} L ${X1} ${WN_Y - 20}`, style: `fill: none; stroke: ${MUTED}; stroke-width: 0.8; stroke-dasharray: 2 2; opacity: 0.6` }));
  text(150, BASE_Y + 12, 'Base: committed big.txt', `fill: ${MUTED}`, 'middle');
  // the cutoff: a wall from the Notebook to the Base
  const cx = XF(s.cutoff);
  add(svg('line', { x1: cx, y1: NB_Y - 2, x2: cx, y2: BASE_Y + 18, style: `stroke: ${INK}; stroke-width: 2` }));
  // fall-through below the cutoff, where nothing local decides
  for (let j = 0; j < 15; j += 1) {
    const x = X0 + 10 + j * 21.6;
    if (x >= cx - 2 || Math.abs(x - XF(AT)) < 7) continue;
    if (s.regions.some(([a, b]) => XF(a) - 2 <= x && x <= XF(b) + 2)) continue;
    arrow(x, NB_Y + 18, BASE_Y - 2, s.fall, MUTED);
  }
  // pieces: green arrows into the Base, at the bytes they name
  for (const [a, b, kind] of s.regions) {
    if (kind !== 'piece' || XF(b) - XF(a) < 3) continue;
    const n = Math.max(1, Math.floor((XF(b) - XF(a)) / 22));
    for (let j = 0; j < n; j += 1) arrow(XF(a) + ((j + 0.5) * (XF(b) - XF(a))) / n, NB_Y + 18, BASE_Y - 2, s.refs || 1, GREEN, 1.4, '0');
  }
  // the window, on the whole file and magnified below
  rect(XF(WIN0) - 2, NB_Y - 3, XF(WIN1) - XF(WIN0) + 4, 22, `fill: none; stroke: ${INK}; stroke-width: 1.4`, 1);

  // the window: 32 cells over the Base's chunks
  text(X0, WN_Y - 7, '128 KiB around the line: 32 cells, 4 slots', `fill: ${INK}; font-weight: 600`);
  rect(X0, WN_Y, X1 - X0, 20, `fill: ${FIG}; stroke: ${ORANGE}; stroke-width: 1.1; stroke-dasharray: 3 2`);
  const wcut = WX(s.cutoff);
  if (s.cutoff < WIN1) hatch(wcut, WN_Y + 22, X1 - wcut, WB_Y - WN_Y - 24);
  for (const [a, b, kind] of s.regions) {
    if (b <= WIN0 || a >= WIN1) continue;
    if (kind === 'cell') {
      // the stored prefix of cell 2,197, and the 40 written bytes in it
      rect(WX(a), WN_Y + 1, WX(a + 1128) - WX(a), 18, `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 0.8; stroke-dasharray: 2 2`, 0);
      rect(WX(a + 1128) - 2.5, WN_Y + 1, 2.5, 18, STYLE.cell, 0);
    } else rect(WX(a), WN_Y + 1, WX(b) - WX(a), 18, STYLE[kind], 1);
  }
  for (let c = 1; c < 32; c += 1) {
    const x = X0 + c * 10;
    const slot = c % 8 === 0;
    add(svg('line', { x1: x, y1: slot ? WN_Y - 3 : WN_Y + 15, x2: x, y2: WN_Y + 20, style: `stroke: ${slot ? INK : RULE}; stroke-width: ${slot ? 1.2 : 0.8}` }));
  }
  if (s.look) rect(WX(CELL_AT) - 1, WN_Y - 3, 12, 26, `fill: none; stroke: ${INK}; stroke-width: 1.4; stroke-dasharray: 3 2; opacity: ${s.look}`, 2);
  rect(X0, WB_Y, X1 - X0, 18, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`);
  for (let k = 461; k <= 466; k += 1) {
    const x = WX((k - 1) * CHUNK);
    add(svg('line', { x1: x, y1: WB_Y, x2: x, y2: WB_Y + 18, style: `stroke: ${MUTED}; stroke-width: 1` }));
  }
  for (let k = 460; k <= 466; k += 1) {
    const a = WX((k - 1) * CHUNK);
    const b = WX(k * CHUNK);
    text((a + b) / 2, WB_Y + 31, `#${k}`, `fill: ${k === 464 && s.chunk464 ? INK : MUTED}; font-weight: ${k === 464 && s.chunk464 ? 700 : 400}`, 'middle');
  }
  if (s.chunk464) rect(WX(463 * CHUNK), WB_Y - 2, WX(464 * CHUNK) - WX(463 * CHUNK), 22, `fill: none; stroke: ${INK}; stroke-width: 1.6; stroke-dasharray: 4 2; opacity: ${s.chunk464}`, 2);
  text(X0 + 4, WB_Y + 13, 'Base', `fill: ${MUTED}`);
  // a read: the window outlined, fall-through arrows, or reference arrows from the pieces
  if (s.read) {
    rect(X0 - 2, WN_Y - 3, X1 - X0 + 4, 26, `fill: none; stroke: ${INK}; stroke-width: 2; opacity: ${s.read}`, 2);
  }
  if (s.fall) {
    for (let c = 0; c < 32; c += 2) {
      if (c === 20) continue;
      arrow(X0 + c * 10 + 5, WN_Y + 23, WB_Y - 2, s.fall, MUTED);
    }
    if (s.fall >= 0.5) rect(X0 - 2, WB_Y - 3, X1 - X0 + 4, 24, `fill: none; stroke: ${INK}; stroke-width: 2`, 2);
  }
  if (s.refsWin) {
    for (const [a, b, kind] of s.regions) {
      if (kind !== 'piece' || b <= WIN0 || a >= WIN1) continue;
      const xa = WX(a);
      const xb = WX(b);
      const n = Math.max(1, Math.round((xb - xa) / 24));
      for (let j = 0; j < n; j += 1) arrow(xa + ((j + 0.5) * (xb - xa)) / n, WN_Y + 23, WB_Y - 2, Math.min(1, s.refsWin), GREEN, 1.4, '0');
      if (s.refsWin > 1) rect(xa, WB_Y - 3, xb - xa, 24, `fill: none; stroke: ${INK}; stroke-width: 2; opacity: ${s.refsWin - 1}`, 2);
    }
  }

  // the cell's label, on a plate so no arrow runs through it
  rect(WX(CELL_AT) + 5 - 28, WN_Y + 25, 56, 13, `fill: ${FIG}; stroke: none`, 2);
  text(WX(CELL_AT) + 5, WN_Y + 35, 'cell 2,197', `fill: ${INK}`, 'middle');

  // what the call keeps for the file, against overlayfs's upper at the same moment
  const BW = X1 - X0;
  add(svg('line', { x1: X0, y1: BAR_Y - 14, x2: X1, y2: BAR_Y - 14, style: `stroke: ${RULE}; stroke-width: 1` }));
  text(X0, BAR_Y, 'Bytes this call keeps for big.txt, to scale', `fill: ${INK}; font-weight: 700`);
  text(X0, BAR_Y + 17, 'overlayfs, upper file', `fill: ${RED}; font-weight: 600`);
  text(X1, BAR_Y + 17, fmt(s.upper), `fill: ${RED}; font-weight: 700`, 'end');
  rect(X0, BAR_Y + 22, BW, 9, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 1);
  if (s.upper > 0) rect(X0, BAR_Y + 22, Math.max(1.5, (BW * s.upper) / F), 9, `fill: ${RED}`, 1);
  text(X0, BAR_Y + 45, 'LayerFS, stored', `fill: ${INK}; font-weight: 600`);
  text(X1, BAR_Y + 45, fmt(s.stored), `fill: ${INK}; font-weight: 700`, 'end');
  rect(X0, BAR_Y + 50, BW, 9, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 1);
  if (s.named > 0) rect(X0, BAR_Y + 50, (BW * s.named) / F, 9, `fill: ${mix(GREEN, 28)}; stroke: ${GREEN}; stroke-width: 1`, 1);
  if (s.stored > 0) rect(X0, BAR_Y + 50, Math.max(1.5, (BW * s.stored) / F), 9, `fill: ${ORANGE}`, 0);
  const note = s.named > 0 ? `green: ${fmt(s.named)} B named by pieces, none stored` : s.stored > 0 ? 'orange: drawn 1.5 px wide; to scale under 0.02 px' : '';
  if (note) text(X0, BAR_Y + 72, note, `fill: ${MUTED}`);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A 40-byte line changed in a 24 MiB file. Written in place, it becomes one cell row of 1,128 bytes and a 141-byte mask, and every other byte falls through to the Base. Rewritten whole, the file becomes two pieces that point at committed bytes and one run of 24,576 bytes. overlayfs’s upper holds all 25,165,824 bytes.' });
  const stage = svg('g', { style: 'stroke: none' });
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [style, text] of [[`border-color: ${ORANGE}; border-top-width: 6px`, 'cells and runs: stored'], [`border-color: ${GREEN}; border-top-width: 6px`, 'piece: points at the Base'], ['border-color: var(--color-muted); border-top-style: dashed', 'falls through'], ['border-color: color-mix(in oklab, var(--color-muted) 11%, var(--color-figure)); border-top-width: 6px', 'past the cutoff']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = style;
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
  choice.append(html('span', null, 'Saved by:'));
  const pick = {};
  for (const m of Object.keys(MODES)) pick[m] = button(MODES[m].name, choice);
  options.append(choice);
  const stats = html('dl', 'live-stats');
  stats.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sStored = stat('bytes stored');
  const sNamed = stat('bytes named by pieces');
  const sBase = stat('Base bytes read');
  const sUpper = stat('overlayfs: bytes in the upper');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 'line';
  let k = 0;
  let t = 1;
  let mode = 'idle';     // idle | playing | paused
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;
  const steps = () => MODES[current].steps;

  function render() {
    const s = stateAt(current, k, t);
    draw(stage, s);
    sStored.textContent = fmt(s.stored);
    sNamed.textContent = fmt(s.named);
    sBase.textContent = fmt(s.baseRead);
    sUpper.textContent = fmt(s.upper);
    if (say.textContent !== steps()[k].say) say.textContent = steps()[k].say;
    step.disabled = k >= steps().length - 1;
    play.textContent = mode === 'playing' ? 'Pause' : 'Play';
    for (const m of Object.keys(pick)) pick[m].setAttribute('aria-pressed', String(m === current));
  }
  function tick(now) {
    if (!figure.isConnected || !running) return;
    if (mode === 'paused') return;
    t = Math.min(1, t + Math.max(0, now - last) / steps()[k].dur);
    last = now;
    render();
    if (t < 1) { frame = requestAnimationFrame(tick); return; }
    running = false;
    settled();
  }
  function settled() {
    if (mode !== 'playing') return;
    if (k >= steps().length - 1) { mode = 'idle'; render(); return; }
    timer = setTimeout(() => go(k + 1), dwell(steps()[k].say));
  }
  function go(next) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    k = next;
    if (still.matches || !steps()[k].dur) {
      t = 1; running = false; render(); settled(); return;
    }
    t = 0; running = true; last = performance.now();
    render();
    frame = requestAnimationFrame(tick);
  }
  function restart() {
    mode = 'idle'; running = false; cancelAnimationFrame(frame); clearTimeout(timer); k = 0; t = 1; render();
  }

  step.addEventListener('click', () => {
    if (mode !== 'idle') mode = 'idle';
    if (running) { cancelAnimationFrame(frame); running = false; }
    clearTimeout(timer);
    if (k < steps().length - 1) go(k + 1); else render();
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
    if (k >= steps().length - 1) { k = 0; t = 1; }
    render();
    if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else timer = setTimeout(() => go(k + 1), k === 0 ? 300 : 900);
  });
  reset.addEventListener('click', restart);
  for (const m of Object.keys(pick)) pick[m].addEventListener('click', () => { current = m; restart(); });

  render();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="edit"]')) mount(img);
