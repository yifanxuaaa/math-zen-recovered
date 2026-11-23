// The movable version of calls.svg: "One line, call after call".
//
// The six Overlay chapters follow one agent whose every Bash call mounts its own Workspace
// over the latest commit, runs, commits and unmounts. Call 1 changes the 40-byte line at
// byte 9,000,000 of src/big.txt (24 MiB = 25,165,824 B); calls 2 to 4 do other things;
// calls 5 to 130 change a line of lib/big.txt again. The picture has each of them change
// that same line, so every call's row is the same size as call 1's.
//
// Each bar is the whole file, drawn to scale. overlayfs: every call starts with an empty
// upper directory, and the first write to big.txt copies the whole file up (the red sweep),
// every call again (chapter 1's model, math-zen/tools/figures/layerfs-overlay-stack.py
// --model). LayerFS: every call starts with an empty Notebook over the Base; the write
// becomes one cell row, 1,128 bytes and a 141-byte mask (1,269 B), and every byte the mask
// does not mark falls through to the Base (LayerFS 2.0 at 8676948f10, layerfs-overlay
// src/payload/cells.rs and stream.rs; the bytes from
// math-zen/tools/figures/cells-pieces-and-fall-through-in-layerfs.py --model). A commit
// puts the change into the next Base (chapter 6); what it stores per call, at most
// 54,761 B, is chapter 1's modelled upper bound (layerfs-overlay-layerfs.py --model).
// The 4 KiB cell is drawn 3 px wide; to scale it would be 0.05 px.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript calls.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 432;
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
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

const F = 25165824;          // big.txt, 24 MiB
const AT = 9000000;          // the 40-byte line
const CELL_AT = 8998912;     // cell 2,197 holds it, 1,088 bytes in
const KEPT = 1128;           // the row, trimmed after its last written byte
const FROM = 1088;           // the written bytes inside the cell: 1,088 to 1,127
const ROW = 1269;            // 1,128 B + a 141 B mask
const COMMIT = 54761;        // what a call's commit stores, at most (chapter 1, modelled)
const EDITS = 127;           // calls 1 and 5 to 130
const LAST = 130;

// geometry
const X0 = 10;
const X1 = 330;
const XF = (b) => X0 + ((X1 - X0) * b) / F;
const UP_Y = 60;             // overlayfs upper
const LOW_Y = 110;           // overlayfs lower
const NB_Y = 172;            // the Notebook
const BASE_Y = 220;          // the Base
const ZX0 = 58;
const ZX1 = 324;
const ZC = (b) => ZX0 + ((ZX1 - ZX0) * b) / 4096;
const Z_Y = 254;             // the zoom box
const C_Y = 346;             // the counter strip

function fresh() {
  return {
    call: 'Before call 1', phase: null, name: 'src/big.txt', lower: 'the repository',
    mounted: 0, copy: 0, changed: 0, slide: 0,
    sliver: 0, zoom: 0, fall: 0, drop: 0, baseEdit: 0,
    edits: 0, copied: 0, written: 0, committed: 0, ff: 0,
  };
}
const newCall = (s, call, t) => {
  Object.assign(s, { call, phase: 'mount', copy: 0, changed: 0, slide: 0, sliver: 0, zoom: 0, fall: 0, drop: 0 });
  s.mounted = ease(t);
};
const commit = (s, t, n) => {
  s.phase = 'commit';
  s.slide = ease(seg(t, 0, 0.8));
  s.drop = ease(seg(t, 0, 0.6));
  s.zoom = 1 - seg(t, 0, 0.4);
  s.fall = 1 - seg(t, 0, 0.3);
  s.mounted = 1 - seg(t, 0.6, 1);
  if (t >= 0.6) { s.baseEdit = 1; s.committed = n * COMMIT; }
};

// one step = { head, say, dur, apply(state, t) }
const STEPS = [
  { say: 'Each long bar is the whole of big.txt, 24 MiB, drawn to scale. Call 1 will change one 40-byte line in its middle. Press Play or Step.',
    dur: 0, apply() {} },
  { say: 'Call 1 mounts. overlayfs gets an empty upper directory over the repository; LayerFS an empty Notebook over the Base, the latest commit.',
    dur: 900, apply(s, t) { newCall(s, 'Call 1', t); } },
  { say: 'The editor writes 40 bytes at byte 9,000,000. overlayfs must first copy the whole file up, all 25,165,824 bytes, before one byte changes.',
    dur: 2800, apply(s, t) {
      s.phase = 'run'; s.edits = 1;
      s.copy = t; s.copied = t * F; s.changed = seg(t, 0.92, 1);
    } },
  { say: 'LayerFS writes only the 4 KiB cell that holds the line, trimmed to 1,128 bytes, with a 141-byte mask: 1,269 bytes. The Base is not read.',
    dur: 1400, apply(s, t) {
      s.sliver = ease(seg(t, 0, 0.3)); s.zoom = ease(seg(t, 0.2, 0.9));
      if (t >= 0.2) s.written = ROW;
    } },
  { say: 'The mask has one bit per byte, set where a byte was written. Every other byte, in the cell and outside it, falls through to the Base.',
    dur: 1600, apply(s, t) { s.fall = t; } },
  { say: 'Call 1 commits and unmounts: the edit goes into the next Base, and the Notebook is thrown away. overlayfs’s 24 MiB upper becomes a plate.',
    dur: 1800, apply(s, t) { commit(s, t, 1); } },
  { say: 'Calls 2 to 4 rename src to lib and more. Call 5 edits the same line again: a fresh, empty Notebook, over a Base that holds call 1’s edit.',
    dur: 900, apply(s, t) { newCall(s, 'Call 5', t); s.name = 'lib/big.txt'; s.lower = 'an earlier call’s upper'; } },
  { say: 'overlayfs copies all 25,165,824 bytes up again, as on every call that edits the file. LayerFS writes one fresh 1,269-byte row, as on call 1.',
    dur: 2800, apply(s, t) {
      s.phase = 'run'; s.edits = 2;
      s.copy = t; s.copied = F + t * F; s.changed = seg(t, 0.92, 1);
      s.sliver = ease(seg(t, 0, 0.1)); s.zoom = ease(seg(t, 0.05, 0.3)); s.fall = seg(t, 0.3, 0.6);
      if (t >= 0.05) s.written = 2 * ROW;
    } },
  { say: 'Call 5 commits. The Base moves on and the Notebook goes; overlayfs’s pile gets one more 24 MiB plate, holding the same file again.',
    dur: 1800, apply(s, t) { commit(s, t, 2); } },
  { say: 'Calls 6 to 130 do the same. Each copies 24 MiB on overlayfs. On LayerFS each writes 1,269 bytes, and would whatever the file’s size.',
    dur: 7000, apply(s, t) {
      const n = Math.min(EDITS, 2 + Math.floor(t * (EDITS - 2) + 1e-9));
      Object.assign(s, { call: `Call ${n + 3}`, phase: 'run', ff: 1, mounted: 1, copy: 1, changed: 1, slide: 0, sliver: 1, zoom: 0, fall: 1, drop: 0 });
      s.edits = n; s.copied = n * F; s.written = n * ROW; s.committed = (n - 1) * COMMIT;
      if (t >= 1) s.committed = n * COMMIT;
    } },
  { head: `After call ${LAST}`,
    say: `127 edits of big.txt alone: overlayfs has copied 3,196,059,648 bytes for them; LayerFS’s Notebooks held 161,163, its commits at most 6,954,647.`,
    dur: 0, apply(s) { s.call = `After call ${LAST}`; s.phase = null; s.ff = 0; s.fall = 0; s.mounted = 0; s.sliver = 0; s.summary = 1; } },
];

function stateAt(k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) STEPS[j].apply(s, j === k ? t : 1);
  if (STEPS[k].head) s.call = STEPS[k].head;
  return s;
}

function arrow(add, x, y1, y2, a, color = MUTED) {
  if (a <= 0) return;
  const tip = lerp(y1, y2, a);
  add(svg('line', { x1: x, y1, x2: x, y2: tip, style: `stroke: ${color}; stroke-width: 1.1; stroke-dasharray: 3 2` }));
  if (a > 0.3) add(svg('path', { d: `M ${x - 3} ${tip - 4} L ${x} ${tip} L ${x + 3} ${tip - 4}`, style: `fill: none; stroke: ${color}; stroke-width: 1.1` }));
}

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
  const rect = (x, y, w, h, style, rx = 2) => add(svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }));

  // header: the call and its phase
  text(X0, 18, s.call, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  ['mount', 'run', 'commit', 'unmount'].forEach((p, j) => {
    const x = 122 + j * 52;
    const on = s.phase === p;
    rect(x, 5, 50, 18, `fill: ${on ? TONE_SOFT : 'none'}; stroke: ${on ? TONE : RULE}; stroke-width: ${on ? 1.6 : 1}`, 9);
    text(x + 25, 18, p, `fill: ${on ? TONE : MUTED}; font-weight: ${on ? 700 : 400}`, 'middle');
  });

  // overlayfs
  text(X0, 42, 'overlayfs', `font-size: 12px; font-weight: 700; fill: ${RED}`);
  text(X1, 42, s.name, `fill: ${MUTED}`, 'end');
  text(X0, UP_Y - 4, 'upper: this call’s own, empty at mount', `fill: ${MUTED}`);
  rect(X0, UP_Y, X1 - X0, 18, `fill: ${FIG}; stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 3 2; opacity: ${Math.max(0.35, s.mounted)}`);
  if (s.copy > 0) {
    const xe = lerp(X0, X1, s.copy);
    rect(X0, UP_Y, xe - X0, 18, `fill: ${mix(RED, 30)}; stroke: ${RED}; stroke-width: 1.2`);
    if (s.copy < 1) add(svg('line', { x1: xe, y1: UP_Y - 3, x2: xe, y2: UP_Y + 21, style: `stroke: ${RED}; stroke-width: 2.4` }));
    const label = s.copy < 1 ? `copying up: ${fmt(s.copy * F)} B` : (s.ff ? 'the whole file, copied again' : 'the whole file, copied up');
    text((XF(AT) + X1) / 2, UP_Y + 13, label, `fill: ${INK}; font-weight: 600; paint-order: stroke; stroke: ${FIG}; stroke-width: 3px; stroke-linejoin: round`, 'middle');
  }
  if (s.changed > 0) {
    rect(XF(AT) - 1.5, UP_Y - 1, 3, 22, `fill: ${INK}; opacity: ${s.changed}`, 1);
    text(XF(AT) + 5, UP_Y + 32, '40 bytes changed', `fill: ${INK}; font-weight: 600; opacity: ${s.changed}`);
  }
  text(X0, LOW_Y - 4, `lower: ${s.lower}`, `fill: ${MUTED}`);
  rect(X0, LOW_Y, X1 - X0, 12, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`);
  if (s.slide > 0) {
    const y = lerp(UP_Y, LOW_Y, s.slide);
    rect(X0, y, X1 - X0, lerp(18, 12, s.slide), `fill: ${mix(RED, 30)}; stroke: ${RED}; stroke-width: 1.2; opacity: ${1 - 0.5 * s.slide}`);
    if (s.slide > 0.6) text((X0 + X1) / 2, LOW_Y + 10, 'a new plate: the next call’s lower', `fill: ${INK}; font-weight: 600; opacity: ${seg(s.slide, 0.6, 1)}`, 'middle');
  }

  // LayerFS
  add(svg('line', { x1: X0, y1: 134, x2: X1, y2: 134, style: `stroke: ${RULE}; stroke-width: 1` }));
  text(X0, 152, 'LayerFS', `font-size: 12px; font-weight: 700; fill: ${INK}`);
  text(X1, 152, s.name, `fill: ${MUTED}`, 'end');
  text(X0, NB_Y - 4, 'Notebook: this call’s own, empty at mount', `fill: ${MUTED}`);
  rect(X0, NB_Y, X1 - X0, 18, `fill: ${FIG}; stroke: ${ORANGE}; stroke-width: 1.2; stroke-dasharray: 3 2; opacity: ${Math.max(0.35, s.mounted)}`);
  rect(X0, BASE_Y, X1 - X0, 18, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`);
  text(X1 - 6, BASE_Y + 13, 'Base: the latest commit, shared', `fill: ${MUTED}`, 'end');
  if (s.baseEdit) {
    rect(XF(AT) - 1, BASE_Y + 1, 2.5, 16, `fill: ${MUTED}`, 0);
    text(XF(AT) - 5, BASE_Y + 13, 'edit, committed', `fill: ${MUTED}`, 'end');
  }
  // the cell row, falling into the Base at the commit
  if (s.sliver > 0) {
    const y = lerp(NB_Y, BASE_Y, s.drop);
    rect(XF(CELL_AT) - 1, y + 1, 3, 16, `fill: ${ORANGE}; stroke: ${INK}; stroke-width: 0.6; opacity: ${s.sliver * (1 - 0.7 * s.drop)}`, 0);
  }
  // fall-through: every byte the Notebook does not decide is read from the Base
  for (let j = 0; j < 15; j += 1) {
    const x = X0 + 10 + j * 21.6;
    if (Math.abs(x - XF(AT)) < 7) continue;
    arrow(add, x, NB_Y + 21, BASE_Y - 2, s.fall);
  }

  // the cell up close
  if (s.zoom > 0) {
    const g = add(svg('g', { style: `opacity: ${s.zoom}` }));
    const put = (n) => { g.append(n); return n; };
    const r = (x, y, w, h, style, rx = 2) => put(svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }));
    const tx = (x, y, t, style = '', anchor = 'start') => put(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
    const cx = XF(CELL_AT);
    put(svg('path', { d: `M ${cx - 1} ${BASE_Y + 19} L ${X0} ${Z_Y} M ${cx + 2} ${BASE_Y + 19} L ${X1} ${Z_Y}`, style: `fill: none; stroke: ${MUTED}; stroke-width: 0.8; stroke-dasharray: 2 2` }));
    r(X0, Z_Y, X1 - X0, 82, `fill: ${FIG}; stroke: ${INK}; stroke-width: 1`, 4);
    tx(X0 + 6, Z_Y + 15, 'cell 2,197 up close: 4,096 bytes', `fill: ${INK}; font-weight: 700`);
    tx(X0 + 6, Z_Y + 33, 'row', `fill: ${INK}`);
    tx(X0 + 6, Z_Y + 47, 'mask', `fill: ${INK}`);
    tx(X0 + 6, Z_Y + 75, 'Base', `fill: ${MUTED}`);
    r(ZX0, Z_Y + 22, ZC(4096) - ZX0, 14, `fill: none; stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 2 3`, 1);
    r(ZX0, Z_Y + 22, ZC(KEPT) - ZX0, 14, `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 0.9; stroke-dasharray: 2 2`, 1);
    r(ZC(KEPT) - 4, Z_Y + 22, 4, 14, `fill: ${ORANGE}; stroke: ${INK}; stroke-width: 0.6`, 0);
    tx(ZC(KEPT) + 6, Z_Y + 33, '1,128 B kept, 40 of them written', `fill: ${INK}`);
    r(ZX0, Z_Y + 40, ZC(KEPT) - ZX0, 6, `fill: ${mix(MUTED, 14)}; stroke: none`, 0);
    r(ZC(KEPT) - 4, Z_Y + 40, 4, 6, `fill: ${INK}`, 0);
    tx(ZC(KEPT) + 6, Z_Y + 47, '141 B: 40 bits set, 1,088 clear', `fill: ${INK}`);
    r(ZX0, Z_Y + 65, ZX1 - ZX0, 13, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 1);
    for (const b of [150, 520, 900, 1500, 2100, 2700, 3300, 3900]) {
      if (s.fall <= 0) break;
      const x = ZC(b);
      const tip = lerp(Z_Y + 51, Z_Y + 63, s.fall);
      put(svg('line', { x1: x, y1: Z_Y + 51, x2: x, y2: tip, style: `stroke: ${MUTED}; stroke-width: 1.1; stroke-dasharray: 3 2` }));
      if (s.fall > 0.3) put(svg('path', { d: `M ${x - 3} ${tip - 4} L ${x} ${tip} L ${x + 3} ${tip - 4}`, style: `fill: none; stroke: ${MUTED}; stroke-width: 1.1` }));
    }
  }

  // the summary, per call that edits big.txt
  if (s.summary) {
    rect(X0, Z_Y, X1 - X0, 78, `fill: ${FIG}; stroke: ${INK}; stroke-width: 1`, 4);
    text(X0 + 8, Z_Y + 16, 'Each call that edits big.txt', `fill: ${INK}; font-weight: 700`);
    const rows = [
      ['overlayfs copies', `${fmt(F)} B`, RED],
      ['LayerFS writes one row of', `${fmt(ROW)} B`, INK],
      ['LayerFS’s commit stores at most', `${fmt(COMMIT)} B`, INK],
    ];
    rows.forEach(([a, b, c], j) => {
      text(X0 + 8, Z_Y + 33 + 13 * j, a, `fill: ${c}`);
      text(X1 - 8, Z_Y + 33 + 13 * j, b, `fill: ${c}; font-weight: 700`, 'end');
    });
    text(X0 + 8, Z_Y + 72, 'the copy is 460 times the commit, on every such call', `fill: ${MUTED}`);
  }

  // the counter: call after call, to scale
  add(svg('line', { x1: X0, y1: C_Y - 4, x2: X1, y2: C_Y - 4, style: `stroke: ${RULE}; stroke-width: 1` }));
  text(X0, C_Y + 12, `Call after call: big.txt alone, ${s.edits} edit${s.edits === 1 ? '' : 's'}`, `fill: ${INK}; font-weight: 700`);
  const S = EDITS * F;
  const BW = X1 - X0;
  text(X0, C_Y + 30, 'overlayfs, bytes copied', `fill: ${RED}; font-weight: 600`);
  text(X1, C_Y + 30, fmt(s.copied), `fill: ${RED}; font-weight: 700`, 'end');
  rect(X0, C_Y + 35, BW, 9, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 1);
  if (s.copied > 0) rect(X0, C_Y + 35, Math.max(1.5, (BW * s.copied) / S), 9, `fill: ${RED}`, 1);
  text(X0, C_Y + 58, 'LayerFS, bytes in Notebook rows', `fill: ${INK}; font-weight: 600`);
  text(X1, C_Y + 58, fmt(s.written), `fill: ${INK}; font-weight: 700`, 'end');
  rect(X0, C_Y + 63, BW, 9, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 1);
  if (s.written > 0) rect(X0, C_Y + 63, 1.5, 9, `fill: ${ORANGE}`, 0);
  text(X0, C_Y + 84, 'Drawn to scale, except LayerFS’s bar: under 0.02 px.', `fill: ${MUTED}`);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The 24 MiB big.txt as long bars, call after call. On overlayfs a red copy-up sweeps across the whole file on every call that edits it; on LayerFS one small orange cell row holds the change and every other byte falls through to the Base. Counters below add up bytes copied against bytes stored.' });
  const stage = svg('g', { style: 'stroke: none' });
  view.append(stage);
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats');
  stats.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
  const stat = (name, wide) => {
    const row = html('div');
    if (wide) row.style.gridColumn = '1 / -1';
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sCopied = stat('overlayfs: bytes copied up for big.txt', true);
  const sWritten = stat('LayerFS: bytes in Notebook rows');
  const sZero = stat('LayerFS: bytes copied');
  const sCommitted = stat('LayerFS: bytes its commits stored for these edits, at most (modelled)', true);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let k = 0;
  let t = 1;
  let mode = 'idle';     // idle | playing | paused
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;

  function render() {
    const s = stateAt(k, t);
    draw(stage, s);
    sCopied.textContent = fmt(s.copied);
    sWritten.textContent = fmt(s.written);
    sCommitted.textContent = fmt(s.committed);
    sZero.textContent = '0';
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
    clearTimeout(timer);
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

for (const img of document.querySelectorAll('img[data-live="calls"]')) mount(img);
