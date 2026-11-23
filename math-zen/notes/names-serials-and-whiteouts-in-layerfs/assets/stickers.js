// The movable version of stickers.svg: call 3 of the story, `rm -r build`, and what its
// whiteouts cost in every later call.
//
// Top: build/ in the Base holds 100 files. LayerFS's unlinks put a sticker (a whiteout row)
// on each name and keep each file's row with no links; rmdir reads one count and stickers
// build itself; with the root's row that is 203 rows in call 3's Notebook. overlayfs makes
// the same 100 whiteouts in its upper layer, then rmdir reads all 200 merged names (the
// lower names and the whiteouts) to prove build/ empty and folds them into one.
// Bottom: the calls after. LayerFS's commit turns each whiteout into an absence (the new
// Base's / has no build) and the Notebook is deleted. overlayfs has no commit: call 3's
// upper, with its whiteout, becomes a lower layer, and each later call adds one more on
// top, so at call N a lookup of build walks N - 2 layers before it meets the sticker (128
// at call 130); LayerFS asks its call's empty Notebook and the Base: 2 layers at any call.
//
// Numbers: rows from math-zen/tools/figures/names-serials-and-whiteouts-in-layerfs.py
// --model (LayerFS 2.0 at 8676948f10: layerfs-workspace/src/operations/namespace/
// remove.rs; the committed directory applies each whiteout as a removed binding,
// core/crates/layerfs-content/src/filesystem/directory/update.rs); the stack and its
// layer counts from chapter 1's model (layerfs-overlay-stack.py), replayed by the same
// figure script: agent B's merged tree is one plate under call 3, and calls 5 onwards
// each add a plate.
//
// Colours, shared by the six Overlay chapters: a dashed muted box with a small x = a
// whiteout (the sticker); orange = the live page; red = overlayfs; Base = muted on the
// surface colour; the active system in the Overlay tone.
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 60 ms per character of its text (at least 4 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture (call 130) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 372;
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
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';
const SURFACE = 'var(--color-surface)';
const FIGURE = 'var(--color-figure)';

const FILES = 100;
const LAST = 130;                       // the last call Docker mounts in chapter 1's story
const walked = (n) => n - 2;            // layers a lookup of build walks at call n >= 4

// geometry (stickers.svg uses the same numbers)
const GRID = { x: 6, y: 48, w: 156, h: 124, cols: 10, px: 14.6, py: 9.2, tw: 12, th: 7 };
const NB = { x: 172, y: 48, w: 162, h: 124 };
const ZB = 182;
const STACK = { x: 8, w: 80, bottom: 356, plate: 13, thin: 0.7, label: 94 };
const LCOL = { x: 190, w: 144, nbY: 222, nbH: 30, baseY: 262, baseH: 94 };
const PILLS = ['mount', 'run', 'commit', 'unmount'];

// A state: call, cyc, a (zone A: unl 0..1 unlinks done, rmdir, ov (overlayfs view),
// gone (committed)), b (zone B: plates after call 3 shown, stuck sticker), anim, say.
const STATES = [
  { call: 3, cyc: 'run', unl: 0, stats: ['3', '0', '—', '—'],
    say: 'Call 3 runs rm -r build: 100 files, then the directory. No layer may erase the Base, so each removal leaves a sticker. Press Play.' },
  { call: 3, cyc: 'run', unl: 1, anim: 'unl', stats: ['3', '200', '—', '—'],
    say: 'LayerFS: each unlink writes a sticker row for the name and keeps the file’s row with no links. Two rows per file: 200 for build/.' },
  { call: 3, cyc: 'run', unl: 1, rmdir: true, anim: 'rmdir', stats: ['3', '203', '—', '—'],
    say: 'rmdir build reads one count, entries = 0, then puts a sticker on build itself and updates the root: 203 rows in call 3’s Notebook.' },
  { call: 3, cyc: 'run', unl: 1, rmdir: true, ov: true, anim: 'ov', stats: ['3', '203', '—', '—'],
    say: 'overlayfs makes the same 100 stickers, then rmdir reads all 200 merged names to prove build/ empty, and folds them into one sticker.' },
  { call: 3, cyc: 'commit', unl: 1, rmdir: true, gone: true, anim: 'gone', stats: ['3', '203', '—', '—'],
    say: 'Call 3 commits. LayerFS turns every sticker into an absence: the new Base’s / has no build at all. The 203-row Notebook is deleted.' },
  { call: 4, cyc: 'run', unl: 1, rmdir: true, gone: true, after: true, look: true, anim: 'look', stats: ['4', '0', '2', '2'],
    say: 'overlayfs has no commit: call 3’s upper, sticker and all, becomes a layer under call 4. At call 4, ls build asks 2 layers on both systems.' },
  { call: LAST, cyc: 'run', unl: 1, rmdir: true, gone: true, after: true, look: true, anim: 'calls', stats: [String(LAST), '0', String(walked(LAST)), '2'],
    say: 'Every call adds a layer on top, and the sticker stays where it was. At call 130, ls build walks 128 layers before it meets it.' },
  { call: LAST, cyc: 'run', unl: 1, rmdir: true, gone: true, after: true, look: true, lfHot: true, stats: [String(LAST), '0', String(walked(LAST)), '2'],
    say: 'LayerFS at call 130: an empty Notebook, then the Base’s names of /, which has no build. Still 2 layers, as at call 4, and no sticker anywhere.' },
];

// ---------- drawing ----------
const T = (stage, x, y, text, style, anchor = 'start') => {
  const node = svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; fill: ${MUTED}; ${style ?? ''}` }, text);
  stage.append(node);
  return node;
};
const R = (stage, x, y, w, h, style, rx = 3) => stage.append(svg('rect', { x, y, width: w, height: h, rx, style }));
const halo = `paint-order: stroke; stroke: ${FIGURE}; stroke-width: 4px; stroke-linejoin: round`;

function cross(stage, cx, cy, r, width = 1.3) {
  stage.append(svg('path', { d: `M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx + r} ${cy - r}L${cx - r} ${cy + r}`, style: `stroke: ${MUTED}; stroke-width: ${width}; fill: none` }));
}
function sticker(stage, x, y, w, h, label, opacity = 1) {
  const g = svg('g', { opacity });
  R(g, x, y, w, h, `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1.4; stroke-dasharray: 4 3`, 3);
  cross(g, x + w - 9, y + h / 2, 3.5, 1.4);
  if (label) T(g, x + 6, y + h / 2 + 4, label, `fill: ${MUTED}`);
  stage.append(g);
}
function arrowDown(stage, x, y0, y1, colour, width = 2) {
  if (y1 - y0 < 4) return;
  stage.append(svg('line', { x1: x, y1: y0, x2: x, y2: y1 - 4, style: `stroke: ${colour}; stroke-width: ${width}` }));
  stage.append(svg('path', { d: `M${x - 4.5} ${y1 - 7}L${x} ${y1}L${x + 4.5} ${y1 - 7}Z`, style: `fill: ${colour}; stroke: none` }));
}
function pills(stage, lit, call) {
  T(stage, 6, 17, `Call ${call}`, `font-size: 11.5px; font-weight: 700; fill: ${INK}`);
  PILLS.forEach((p, k) => {
    const x = 70 + k * 67;
    const on = p === lit;
    R(stage, x, 5, 61, 17, `fill: ${on ? TONE_SOFT : FIGURE}; stroke: ${on ? TONE : RULE}; stroke-width: ${on ? 1.6 : 1}`, 8.5);
    T(stage, x + 30.5, 17.5, p, `fill: ${on ? TONE : MUTED}; font-weight: ${on ? 700 : 400}`, 'middle');
  });
}

// zone A: build/ and what call 3 wrote
function zoneA(stage, s, q) {
  const unl = s.anim === 'unl' ? ease(q) : s.unl;
  const rmdirP = s.anim === 'rmdir' ? ease(q) : s.rmdir ? 1 : 0;
  const ovP = s.anim === 'ov' ? q : s.ov ? 1 : 0;
  const goneP = s.anim === 'gone' ? ease(q) : s.gone ? 1 : 0;
  const g = svg('g', { opacity: s.after ? 0.4 : 1 });
  T(g, 6, 40, 'rm -r build, in call 3', `font-size: 12px; font-weight: 700; fill: ${INK}`);
  // build/ in the Base
  R(g, GRID.x, GRID.y, GRID.w, GRID.h, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1.4`, 6);
  const done = Math.floor(unl * FILES + 1e-9);
  for (let i = 0; i < FILES && goneP < 1; i += 1) {
    const x = GRID.x + 8 + (i % GRID.cols) * GRID.px;
    const y = GRID.y + 30 + Math.floor(i / GRID.cols) * GRID.py;
    if (i < done && goneP < 1) {
      R(g, x, y, GRID.tw, GRID.th, `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 2 1.5`, 1.5);
      cross(g, x + GRID.tw / 2, y + GRID.th / 2, 2, 1);
    } else {
      R(g, x, y, GRID.tw, GRID.th, `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1; opacity: ${goneP >= 1 ? 0.3 : 1}`, 1.5);
    }
  }
  // overlayfs's rmdir reads every merged name: a red sweep over the grid
  if (ovP > 0 && ovP < 1) {
    const rows = FILES / GRID.cols;
    const r = Math.min(rows - 1, Math.floor(ovP * rows));
    R(g, GRID.x + 4, GRID.y + 27 + r * GRID.py, GRID.w - 8, GRID.py + 1, `fill: none; stroke: ${RED}; stroke-width: 1.8`, 2);
  }
  // the name build/ in /, which gets its own sticker at rmdir
  R(g, GRID.x + 6, GRID.y + 6, 120, 17, `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1`, 3);
  T(g, GRID.x + 12, GRID.y + 18, 'build/ in / · 100 files', `fill: ${INK}`);
  if (rmdirP > 0 && goneP < 1) {
    const y = lerp(NB.y + 20, GRID.y + 4, rmdirP);
    const x = lerp(NB.x + 10, GRID.x + 4, rmdirP);
    sticker(g, x, y, 124, 21, 'build', 1);
  }
  if (goneP >= 1) T(g, GRID.x + GRID.w / 2, GRID.y + 78, 'gone from the next Base', `fill: ${INK}; font-weight: 600; ${halo}`, 'middle');
  // what was written: the Notebook, or overlayfs's upper while it plays
  const ov = ovP > 0 && goneP === 0;
  const colour = ov ? RED : ORANGE;
  R(g, NB.x, NB.y, NB.w, NB.h, `fill: ${ov ? mix(RED, 6) : mix(ORANGE, 6)}; stroke: ${colour}; stroke-width: 1.4`, 6);
  T(g, NB.x + 8, NB.y + 16, ov ? 'overlayfs: call 3’s upper' : 'LayerFS: call 3’s Notebook', `font-size: 11.5px; font-weight: 700; fill: ${colour}`);
  const line = (k, label, value, bold) => {
    const y = NB.y + 38 + k * 19;
    T(g, NB.x + 8, y, label, `fill: ${bold ? INK : MUTED}; font-weight: ${bold ? 700 : 400}`);
    T(g, NB.x + NB.w - 8, y, value, `fill: ${bold ? colour : INK}; font-weight: 700`, 'end');
  };
  if (goneP >= 1) {
    T(g, NB.x + NB.w / 2, NB.y + 62, 'deleted with the call', `fill: ${MUTED}`, 'middle');
    T(g, NB.x + NB.w / 2, NB.y + 80, 'call 4 starts empty', `fill: ${MUTED}`, 'middle');
  } else if (ov) {
    const folded = ovP >= 1;
    line(0, 'whiteouts', folded ? '100 → 1' : '100');
    line(1, 'names rmdir reads', String(Math.round(200 * Math.min(1, ovP * 1.05))));
    line(2, 'files copied', '0');
    line(3, 'left in the upper', folded ? '× build' : '…', true);
  } else {
    const stick = done + (rmdirP >= 1 ? 1 : 0);
    const fileRows = done + (rmdirP >= 1 ? 1 : 0);
    line(0, 'stickers (names)', String(stick));
    line(1, 'file rows, no links', String(fileRows));
    line(2, 'the root’s row', rmdirP >= 1 ? '1' : '0');
    line(3, 'rows in all', String(stick + fileRows + (rmdirP >= 1 ? 1 : 0)), true);
    if (rmdirP >= 1) T(g, NB.x + 8, NB.y + NB.h - 8, 'rmdir read 1 count', `fill: ${MUTED}`);
  }
  stage.append(g);
}

// zone B: the calls after call 3
function zoneB(stage, s, q) {
  const active = s.after;
  const callNow = s.anim === 'calls' ? Math.round(lerp(4, LAST, ease(q))) : s.call;
  const g = svg('g', { opacity: active ? 1 : s.ov || s.gone ? 0.75 : 0.35 });
  stage.append(svg('line', { x1: 6, y1: ZB, x2: W - 6, y2: ZB, style: `stroke: ${RULE}; stroke-width: 1` }));
  T(g, 6, 198, active ? `ls build, at call ${callNow}` : 'the calls after call 3', `font-size: 12px; font-weight: 700; fill: ${INK}`);
  // overlayfs: the stack of layers
  const layers = active ? walked(callNow) : 0;
  T(g, 6, 214, active ? `overlayfs · ${layers} layers` : 'overlayfs', `font-weight: 700; fill: ${RED}`);
  const bY = STACK.bottom - STACK.plate;
  R(g, STACK.x, bY, STACK.w, STACK.plate, `fill: ${SURFACE}; stroke: ${MUTED}; stroke-width: 1.1`, 2);
  T(g, STACK.label, bY + 10, 'B’s merged tree', '');
  const c3Y = bY - 2 - STACK.plate;
  const stuck = s.ov || s.gone;
  R(g, STACK.x, c3Y, STACK.w, STACK.plate, `fill: ${mix(RED, 14)}; stroke: ${RED}; stroke-width: 1.2`, 2);
  if (stuck) {
    const a = s.anim === 'ov' ? clamp((q - 0.75) * 4) : 1;
    sticker(g, STACK.x + 13, c3Y - 1.5, 54, STACK.plate + 3, 'build', a);
  }
  T(g, STACK.label, c3Y + 10, active ? 'call 3’s layer' : 'call 3’s upper', `fill: ${RED}`);
  let topY = c3Y;
  if (active) {
    const thin = Math.max(0, callNow - 4);   // calls 4 .. N-1 became layers
    if (thin > 0) {
      const h = thin * STACK.thin;
      R(g, STACK.x, c3Y - 1 - h, STACK.w, h, `fill: ${RED}; stroke: none; opacity: 0.85`, 0);
      // thin rules between the plates, where they are far enough apart to see
      topY = c3Y - 1 - h;
      if (thin > 14) T(g, STACK.label, topY + h / 2 + 4, `calls 4 … ${callNow - 1}`, `fill: ${RED}`);
    }
    const uY = topY - 11;
    R(g, STACK.x, uY, STACK.w, 9, `fill: ${FIGURE}; stroke: ${RED}; stroke-width: 1; stroke-dasharray: 3 2`, 2);
    T(g, STACK.label, uY + 8, `call ${callNow}’s upper`, `fill: ${RED}`);
    // the lookup walks down to the sticker
    const look = s.anim === 'look' ? ease(q) : 1;
    arrowDown(g, 48, uY - 8, lerp(uY - 8, c3Y, look), INK, 2.2);
  }
  // LayerFS: the call's Notebook and the Base
  const lx = LCOL.x;
  const goneP = s.anim === 'gone' ? ease(q) : s.gone ? 1 : 0;
  T(g, lx, 214, active ? 'LayerFS · 2 layers' : 'LayerFS', `font-weight: 700; fill: ${TONE}`);
  R(g, lx, LCOL.nbY, LCOL.w, LCOL.nbH, `fill: ${mix(ORANGE, 6)}; stroke: ${ORANGE}; stroke-width: 1.4`, 5);
  T(g, lx + 8, LCOL.nbY + 19, active ? 'Notebook: empty' : 'Notebook: 203 rows', `fill: ${active ? MUTED : ORANGE}; font-weight: ${active ? 400 : 700}`);
  const hot = s.lfHot;
  R(g, lx, LCOL.baseY, LCOL.w, LCOL.baseH, `fill: ${SURFACE}; stroke: ${hot ? INK : RULE}; stroke-width: ${hot ? 2.4 : 1.4}`, 5);
  T(g, lx + 8, LCOL.baseY + 15, goneP >= 0.5 ? 'Base: the names of /' : 'Base of call 3: /', `font-weight: 700`);
  const names = ['README.md', 'build/', 'docs/', 'lib/', 'notes.md'];
  let k = 0;
  for (const n of names) {
    if (n === 'build/' && goneP >= 1) continue;
    if (n === 'notes.md' && !(active && callNow >= 5)) continue;
    const x = lx + 5 + (k % 2) * 76;
    const y = LCOL.baseY + 24 + Math.floor(k / 2) * 21;
    const fading = n === 'build/' && goneP > 0;
    R(g, x, y, k % 2 ? 58 : 72, 16, `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1; opacity: ${fading ? 1 - goneP : 1}`, 3);
    T(g, x + 4, y + 12, n, `fill: ${INK}; opacity: ${fading ? 1 - goneP : 1}`);
    k += 1;
  }
  if (active) {
    T(g, lx + LCOL.w - 8, LCOL.baseY + LCOL.baseH - 8, 'no build here', `fill: ${hot ? INK : MUTED}; font-weight: 600`, 'end');
    const look = s.anim === 'look' ? ease(q) : 1;
    const x = lx + LCOL.w - 14;
    arrowDown(g, x, 204, lerp(204, LCOL.baseY + 2, look), INK, 2.2);
  }
  stage.append(g);
}

function frame(stage, s, q) {
  stage.replaceChildren();
  const callNow = s.anim === 'calls' ? Math.round(lerp(4, LAST, ease(q))) : s.call;
  pills(stage, s.cyc, callNow);
  zoneA(stage, s, q);
  zoneB(stage, s, q);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'rm -r build in call 3: LayerFS writes a sticker row per name, 203 rows, and its commit leaves no build in the next Base; overlayfs keeps call 3’s whiteout as a layer, so at call 130 a lookup of build walks 128 layers, against LayerFS’s 2.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [look, text] of [['white', 'whiteout ×, a sticker'], ['row', 'Notebook'], ['red', 'overlayfs layer'], ['base', 'Base']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = {
      white: `height: 9px; border: 1.4px dashed ${MUTED}; background: ${FIGURE}`,
      row: `height: 9px; border: 1.4px solid ${ORANGE}; background: ${mix(ORANGE, 10)}`,
      red: `height: 9px; border: 1.4px solid ${RED}; background: ${mix(RED, 14)}`,
      base: `height: 9px; border: 1.2px solid ${MUTED}; background: ${SURFACE}`,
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
  const sCall = stat('Call');
  const sRows = stat('LayerFS: rows this call');
  const sOv = stat('overlayfs: layers to reach build');
  const sLf = stat('LayerFS: layers asked');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let playing = false;
  let timer = 0;
  let raf = 0;
  const length = (s) => ({ unl: 3000, calls: 3400, ov: 2200 }[s.anim] ?? 1300);

  function paint(q) {
    const s = STATES[at];
    frame(stage, s, q);
    let [call, rows, ov, lf] = s.stats;
    if (s.anim === 'unl' && q < 1) rows = String(2 * Math.floor(ease(q) * FILES + 1e-9));
    if (s.anim === 'calls' && q < 1) {
      const n = Math.round(lerp(4, LAST, ease(q)));
      call = String(n);
      ov = String(walked(n));
    }
    sCall.textContent = call;
    sRows.textContent = rows;
    sOv.textContent = ov;
    sLf.textContent = lf;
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

for (const img of document.querySelectorAll('img[data-live="stickers"]')) mount(img);
