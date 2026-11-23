// The movable version of rename.svg: call 2 of the story, `mv src lib`, on both systems.
//
// Top, overlayfs (default options): src/ lies in a read-only lower layer, so rename(2)
// answers EXDEV and mv falls back to copying. The 1,000 files of src/ (big.txt, 24 MiB,
// and 999 files of 4 KiB, modelled) stream across into the upper layer as red dots, the
// byte bar sweeping to 29,257,728 B; then mv deletes the originals, whose whiteouts fold
// into one sticker over src. One step shows redirect_dir=on instead: only src/ itself is
// copied up, with a note "look in /src" that later lookups under lib/ follow down.
// Bottom, LayerFS: the call's Notebook starts empty. The Base binds src to serial 2 (a
// directory of 1,000 files). Three rows flip into the Notebook: a whiteout for (1, "src"),
// drawn as a sticker over the Base's name; (1, "lib") bound to serial 2, the same
// directory; and the root's own row (its time; its counts are unchanged). The 1,000
// files under serial 2 do not move (green). Last, the call commits: the next Base's /
// says lib -> 2 and has no src, and call 3 mounts an empty Notebook over it.
//
// Numbers: rows from math-zen/tools/figures/names-serials-and-whiteouts-in-layerfs.py
// --model (it copies layerfs-workspace/src/operations/namespace/rename.rs of LayerFS 2.0
// at 8676948f10: "no row for anything beneath a moved directory"); overlayfs bytes from
// chapter 1's stack model (layerfs-overlay-stack.py --model). Serials are illustrative
// and match chapter 2 (src 2, README.md 7).
//
// Colours, shared by the six Overlay chapters: red = overlayfs's copies and refusals;
// orange = a row in the live page; a dashed muted box with a small x = a whiteout (the
// sticker); green = shared, untouched, no byte copied; Base = muted on the surface colour;
// the active system's name in the Overlay tone.
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 60 ms per character of its text (at least 4 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture (the step where
// both systems have finished the rename) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 384;
const dwell = (text) => Math.max(4000, 60 * text.length);
const ease = (q) => 1 - (1 - q) ** 3;
const clamp = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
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
const mix = (c, p) => `color-mix(in oklab, ${c} ${p}%, var(--color-figure))`;
const ORANGE = 'var(--color-plot-orange)';
const RED = 'var(--color-plot-red)';
const GREEN = 'var(--color-plot-green)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';
const SURFACE = 'var(--color-surface)';
const FIGURE = 'var(--color-figure)';

// the story's numbers
const FILES = 1000;
const BIG = 25165824;          // src/big.txt, 24 MiB
const SMALL = 4096;            // the other 999 files (modelled)
const COPIED = BIG + (FILES - 1) * SMALL;   // 29,257,728 B, chapter 1's stack model
const bytesFor = (k) => (k <= 0 ? 0 : BIG + (k - 1) * SMALL);

// geometry (rename.svg uses the same numbers)
const OV = { y: 46, h: 112, w: 146, lx: 6, ux: 188 };
const DOT = { cols: 40, pitch: 3.25, size: 2.4, dx: 8, dy: 24 };
const OV_BAR = 166;
const LF = { y: 214, bx: 6, bw: 218, nx: 230, nw: 104, h: 132 };
const TAG = { x: 12, w: 84, h: 16, y0: LF.y + 36, gap: 19 };
const BOX = { x: 110, w: 108 };
const MINI = { cols: 40, pitch: 2.4, size: 1.8, dx: 6, dy: 19 };
const LF_BAR = 356;
const SLOTS = [['README.md', '7'], ['build/', '8'], ['docs/', '5'], ['lib/', '2'], ['src/', '2']];
const slotY = (k) => TAG.y0 + k * TAG.gap;
const ROW = { y0: LF.y + 26, gap: 29, h: 24 };
const PILLS = ['mount', 'run', 'commit', 'unmount'];

// A state: cyc (pill lit); ov {copied, deleted, mode, exdev, dim}; lf {rows, read,
// commit, dim}; anim (the value that moves: copy, del, row1..row3, commit); stats.
const STATES = [
  { cyc: 'run', ov: { copied: 0, deleted: 0 }, lf: { rows: 0 }, stats: [0, 0, 0, 0],
    say: 'Call 2 runs mv src lib. src/ holds 1,000 files, big.txt among them. Top: overlayfs. Bottom: LayerFS, its Notebook empty. Press Play.' },
  { cyc: 'run', ov: { copied: 0, deleted: 0, exdev: true }, lf: { rows: 0, dim: true }, stats: [0, 0, 0, 0],
    say: 'overlayfs: src/ lies in a read-only lower layer, so rename answers EXDEV, “cannot move across disks”, and mv falls back to copying.' },
  { cyc: 'run', ov: { copied: 1, deleted: 0 }, lf: { rows: 0, dim: true }, anim: 'copy', stats: [FILES, COPIED, 0, 0],
    say: 'mv copies every file into the upper layer: 1,000 files and 29,257,728 bytes (big.txt alone is 24 MiB), all to change one name.' },
  { cyc: 'run', ov: { copied: 1, deleted: 1 }, lf: { rows: 0, dim: true }, anim: 'del', stats: [FILES, COPIED, 0, 0],
    say: 'Then mv deletes the originals. Each leaves a whiteout, and they fold into one sticker over src. Copies and sticker go into the next layer.' },
  { cyc: 'run', ov: { copied: 0, deleted: 0, mode: 'redirect' }, lf: { rows: 0, dim: true }, stats: [0, 0, 0, 0],
    say: 'With redirect_dir=on, only src/ itself is copied up, with a note “look in /src”: no file copied, but later lookups under lib/ must follow it down.' },
  { cyc: 'run', ov: { copied: 1, deleted: 1, dim: true }, lf: { rows: 0, read: true }, stats: [FILES, COPIED, 0, 0],
    say: 'LayerFS: the Lookup asks for src and for lib. The Notebook is empty, so the Base answers: src is serial 2, a directory, and lib is free.' },
  { cyc: 'run', ov: { copied: 1, deleted: 1, dim: true }, lf: { rows: 1, read: true }, anim: 'row1', stats: [FILES, COPIED, 1, 0],
    say: 'Row 1 is a whiteout for src: a row with no serial, a sticker over the Base’s name. The view no longer shows src; the Base is untouched.' },
  { cyc: 'run', ov: { copied: 1, deleted: 1, dim: true }, lf: { rows: 2, read: true }, anim: 'row2', stats: [FILES, COPIED, 2, 0],
    say: 'Row 2 binds lib to serial 2, the same directory. A name points at a number, never at a path, so nothing under it has to change.' },
  { cyc: 'run', ov: { copied: 1, deleted: 1 }, lf: { rows: 3, read: true }, anim: 'row3', stats: [FILES, COPIED, 3, 0],
    say: 'Row 3 is the root’s own row, its new time. Three rows in one transaction, for 1,000 files or 25,000: the files under serial 2 stay put.' },
  { cyc: 'commit', ov: { copied: 1, deleted: 1, next: true }, lf: { rows: 3, read: true, commit: true }, anim: 'commit', stats: [FILES, COPIED, 3, 0],
    say: 'The call commits. The next Base’s / says lib → 2, with no src and no sticker, and call 3 mounts an empty Notebook over it.' },
];

// ---------- drawing ----------
const T = (stage, x, y, text, style, anchor = 'start') => {
  const node = svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; fill: ${MUTED}; ${style ?? ''}` }, text);
  stage.append(node);
  return node;
};
const R = (stage, x, y, w, h, style, rx = 3) => stage.append(svg('rect', { x, y, width: w, height: h, rx, style }));
const halo = `paint-order: stroke; stroke: ${FIGURE}; stroke-width: 4px; stroke-linejoin: round`;

// a run of grid dots [from, to) as one path
function dots(stage, x0, y0, g, from, to, style) {
  let d = '';
  for (let i = from; i < to; i += 1) {
    const x = x0 + (i % g.cols) * g.pitch;
    const y = y0 + Math.floor(i / g.cols) * g.pitch;
    d += `M${x.toFixed(2)} ${y.toFixed(2)}h${g.size}v${g.size}h-${g.size}z`;
  }
  if (d) stage.append(svg('path', { d, style: `stroke: none; ${style}` }));
}

// a whiteout: the sticker that hides a name
function sticker(stage, x, y, w, h, label, opacity = 1) {
  const g = svg('g', { opacity });
  R(g, x, y, w, h, `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1.4; stroke-dasharray: 4 3`, 3);
  const cx = x + w - 9;
  const cy = y + h / 2;
  g.append(svg('path', { d: `M${cx - 3.5} ${cy - 3.5}L${cx + 3.5} ${cy + 3.5}M${cx + 3.5} ${cy - 3.5}L${cx - 3.5} ${cy + 3.5}`, style: `stroke: ${MUTED}; stroke-width: 1.4` }));
  if (label) T(g, x + 6, cy + 4, label, `fill: ${MUTED}`);
  stage.append(g);
}

function arrowRight(stage, x0, y, x1, colour, width = 1.4, dash = '') {
  stage.append(svg('line', { x1: x0, y1: y, x2: x1 - 4, y2: y, style: `stroke: ${colour}; stroke-width: ${width}${dash ? `; stroke-dasharray: ${dash}` : ''}` }));
  stage.append(svg('path', { d: `M${x1 - 6} ${y - 3.5}L${x1} ${y}L${x1 - 6} ${y + 3.5}Z`, style: `fill: ${colour}; stroke: none` }));
}

function pills(stage, lit, call) {
  T(stage, 6, 17, call, `font-size: 11.5px; font-weight: 700; fill: ${INK}`);
  PILLS.forEach((p, k) => {
    const x = 56 + k * 70;
    const on = p === lit;
    R(stage, x, 5, 64, 17, `fill: ${on ? TONE_SOFT : FIGURE}; stroke: ${on ? TONE : RULE}; stroke-width: ${on ? 1.6 : 1}`, 8.5);
    T(stage, x + 32, 17.5, p, `fill: ${on ? TONE : MUTED}; font-weight: ${on ? 700 : 400}`, 'middle');
  });
}

function overlayPanel(stage, s, q) {
  const o = s.ov;
  const g = svg('g', { opacity: o.dim ? 0.45 : 1 });
  const redirect = o.mode === 'redirect';
  T(g, 6, 38, 'overlayfs', `font-size: 12px; font-weight: 700; fill: ${RED}`);
  T(g, W - 6, 38, redirect ? 'with redirect_dir=on' : o.next ? 'the upper becomes the next layer' : 'default options', `fill: ${MUTED}`, 'end');
  // the two directories
  R(g, OV.lx, OV.y, OV.w, OV.h, `fill: ${SURFACE}; stroke: ${MUTED}; stroke-width: 1.2`, 5);
  R(g, OV.ux, OV.y, OV.w, OV.h, `fill: ${FIGURE}; stroke: ${redirect ? MUTED : RED}; stroke-width: 1.2`, 5);
  T(g, OV.lx + 7, OV.y + 15, 'lower · src/', `font-size: 11.5px; font-weight: 600; fill: ${INK}`);
  if (!redirect) T(g, OV.lx + OV.w - 7, OV.y + 15, 'read-only', '', 'end');
  T(g, OV.ux + 7, OV.y + 15, 'upper · lib/', `font-size: 11.5px; font-weight: 600; fill: ${INK}`);
  T(g, OV.ux + OV.w - 7, OV.y + 15, redirect ? 'a note' : 'copies', '', 'end');
  const lx = OV.lx + DOT.dx;
  const ux = OV.ux + DOT.dx;
  const y0 = OV.y + DOT.dy;
  const copied = s.anim === 'copy' ? q : o.copied;
  const deleted = s.anim === 'del' ? q : o.deleted;
  // which files have arrived: file i leaves at 0.8 i / 999 and travels 0.2 of the step
  const t0 = (i) => (0.8 * i) / (FILES - 1);
  const arrived = copied >= 1 ? FILES : Math.max(0, Math.min(FILES, Math.floor(((copied - 0.2) / 0.8) * (FILES - 1)) + 1));
  // lower: the originals, fading as mv deletes them
  const gone = Math.floor(deleted * FILES);
  dots(g, lx, y0, DOT, gone, FILES, `fill: ${MUTED}`);
  if (gone > 0 && deleted < 1) dots(g, lx, y0, DOT, 0, gone, `fill: ${MUTED}; opacity: 0.18`);
  // upper: the copies
  if (!redirect) dots(g, ux, y0, DOT, 0, arrived, `fill: ${RED}`);
  // files in flight
  if (s.anim === 'copy' && copied < 1) {
    let d = '';
    for (let i = arrived; i < FILES; i += 1) {
      const p = (copied - t0(i)) / 0.2;
      if (p <= 0) break;
      const e = ease(clamp(p));
      const sx = lx + (i % DOT.cols) * DOT.pitch;
      const sy = y0 + Math.floor(i / DOT.cols) * DOT.pitch;
      const dx = ux + (i % DOT.cols) * DOT.pitch;
      const x = lerp(sx, dx, e);
      const y = sy - Math.sin(Math.PI * e) * 16;
      d += `M${x.toFixed(1)} ${y.toFixed(1)}h3v3h-3z`;
    }
    if (d) g.append(svg('path', { d, style: `fill: ${RED}; stroke: none` }));
  }
  // the EXDEV refusal
  if (o.exdev) {
    R(g, 170 - 44, OV.y + 40, 88, 30, `fill: ${FIGURE}; stroke: ${RED}; stroke-width: 2`, 5);
    T(g, 170, OV.y + 53, 'rename: EXDEV', `font-weight: 700; fill: ${RED}`, 'middle');
    T(g, 170, OV.y + 66, 'so mv copies', `fill: ${RED}`, 'middle');
  }
  // the folded whiteout over src
  if (deleted > 0.75 && !redirect) {
    sticker(g, OV.lx + 18, OV.y + 38, OV.w - 36, 30, 'src: hidden', s.anim === 'del' ? clamp((deleted - 0.75) * 4) : 1);
  }
  // redirect_dir: the directory copied up with a note, the files left below
  if (redirect) {
    sticker(g, OV.lx + 3, OV.y + 3, 92, 18, 'src: hidden', 1);
    R(g, OV.ux + 14, OV.y + 30, OV.w - 28, 34, `fill: ${mix(RED, 10)}; stroke: ${RED}; stroke-width: 1.2`, 4);
    T(g, OV.ux + OV.w / 2, OV.y + 44, 'note: look in /src', `fill: ${INK}; font-weight: 600`, 'middle');
    T(g, OV.ux + OV.w / 2, OV.y + 58, 'no file copied', `fill: ${MUTED}`, 'middle');
    g.append(svg('path', { d: `M${OV.ux + 14} ${OV.y + 56} C ${OV.ux - 12} ${OV.y + 70}, ${OV.lx + OV.w + 12} ${OV.y + 50}, ${OV.lx + OV.w - 6} ${OV.y + 62}`, style: `fill: none; stroke: ${RED}; stroke-width: 1.4; stroke-dasharray: 4 3` }));
    T(g, OV.ux + OV.w / 2, OV.y + 84, 'every lookup under lib/', `fill: ${RED}`, 'middle');
    T(g, OV.ux + OV.w / 2, OV.y + 98, 'follows it down', `fill: ${RED}`, 'middle');
  }
  // the byte bar: to scale, 29,257,728 B = the full width
  const bytes = redirect ? 0 : bytesFor(arrived);
  R(g, 6, OV_BAR, W - 12, 9, `fill: ${FIGURE}; stroke: ${RULE}; stroke-width: 1`, 2);
  if (bytes > 0) R(g, 6, OV_BAR, (W - 12) * (bytes / COPIED), 9, `fill: ${RED}; stroke: none`, 2);
  T(g, 6, OV_BAR + 23, redirect ? '0 bytes copied, but a path left to follow' : `${fmt(bytes)} bytes copied · ${fmt(arrived)} of 1,000 files`, `font-weight: 600; fill: ${RED}`);
  stage.append(g);
}

function layerfsPanel(stage, s, q) {
  const l = s.lf;
  const g = svg('g', { opacity: l.dim ? 0.45 : 1 });
  const rowP = (k) => (s.anim === `row${k + 1}` ? q : l.rows > k ? 1 : 0);
  const commitP = s.anim === 'commit' ? q : l.commit ? 1 : 0;
  T(g, 6, LF.y - 8, 'LayerFS', `font-size: 12px; font-weight: 700; fill: ${TONE}`);
  T(g, W - 6, LF.y - 8, commitP >= 1 ? 'call 3 starts here' : 'the Notebook starts empty', '', 'end');
  // the Base
  R(g, LF.bx, LF.y, LF.bw, LF.h, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1.4`, 6);
  T(g, LF.bx + 7, LF.y + 15, commitP >= 0.5 ? 'Base for call 3' : 'Base: the commit call 2 mounted', `font-size: 11.5px; font-weight: 700; fill: ${MUTED}`);
  T(g, TAG.x, LF.y + 30, '/ · serial 1', `fill: ${INK}; font-weight: 600`);
  // the root's row lands as a badge on /
  const p3 = rowP(2);
  if (p3 > 0 && commitP < 1) {
    const a = s.anim === 'row3' ? clamp((p3 - 0.4) / 0.6) : 1;
    if (a > 0) {
      const bx = lerp(LF.nx + 8, 80, ease(a));
      const by = lerp(ROW.y0 + 2 * ROW.gap, LF.y + 20, ease(a));
      R(g, bx, by, 34, 14, `fill: ${mix(ORANGE, 24)}; stroke: ${ORANGE}; stroke-width: 1.2`, 3);
      T(g, bx + 17, by + 10.5, 'time', `font-size: 11px; fill: ${INK}`, 'middle');
    }
  }
  // the serial 2 directory and its 1,000 files
  const boxY = slotY(0);
  const boxH = slotY(4) + TAG.h - boxY;
  const bound = rowP(1) >= 1 || commitP > 0;
  const shared = bound;
  R(g, BOX.x, boxY, BOX.w, boxH, `fill: ${shared ? mix(GREEN, 8) : FIGURE}; stroke: ${shared ? GREEN : MUTED}; stroke-width: ${shared ? 1.6 : 1.1}`, 4);
  T(g, BOX.x + 6, boxY + 13, 'serial 2', `fill: ${shared ? GREEN : INK}; font-weight: 700`);
  dots(g, BOX.x + MINI.dx, boxY + MINI.dy, MINI, 0, FILES, `fill: ${shared ? GREEN : MUTED}`);
  T(g, BOX.x + BOX.w / 2, boxY + boxH - 5, shared ? '1,000 stay put' : '1,000 files', `fill: ${shared ? GREEN : MUTED}; font-weight: ${shared ? 700 : 400}`, 'middle');
  // the Base's names of /
  SLOTS.forEach(([name, serial], k) => {
    if (k === 3) return;
    if (k === 4 && commitP >= 0.5) return;   // the new Base has no src
    const y = slotY(k);
    const look = l.read && k === 4 && rowP(0) === 0 ? 'read' : 'base';
    R(g, TAG.x, y, TAG.w, TAG.h, `fill: ${FIGURE}; stroke: ${look === 'read' ? INK : MUTED}; stroke-width: ${look === 'read' ? 2.2 : 1}`, 3);
    T(g, TAG.x + 5, y + 12, name, `fill: ${INK}`);
    T(g, TAG.x + TAG.w - 5, y + 12, serial, '', 'end');
  });
  // src -> 2 in the Base
  const srcHidden = rowP(0) >= 1 && commitP < 0.5;
  if (commitP < 0.5) arrowRight(g, TAG.x + TAG.w, slotY(4) + TAG.h / 2, BOX.x, srcHidden ? MUTED : INK, 1.3, srcHidden ? '2 3' : '');
  // lib: free in the Base
  if (l.read && rowP(1) === 0) {
    R(g, TAG.x, slotY(3), TAG.w, TAG.h, `fill: none; stroke: ${INK}; stroke-width: 1.6; stroke-dasharray: 3 3`, 3);
    T(g, TAG.x + 5, slotY(3) + 12, 'lib/: free', `fill: ${MUTED}; font-style: italic`);
  }
  // the Notebook
  const nbFade = commitP;
  R(g, LF.nx, LF.y, LF.nw, LF.h, `fill: ${mix(ORANGE, 6)}; stroke: ${ORANGE}; stroke-width: 1.4`, 6);
  T(g, LF.nx + 7, LF.y + 15, 'Notebook', `font-size: 11.5px; font-weight: 700; fill: ${ORANGE}`);
  const rows = [
    { key: '1, src', value: '×', white: true },
    { key: '1, lib', value: '→ 2' },
    { key: 'inode 1', value: 'time' },
  ];
  rows.forEach((r, k) => {
    const y = ROW.y0 + k * ROW.gap;
    const p = rowP(k);
    if (nbFade >= 1) return;
    if (p === 0) {
      R(g, LF.nx + 7, y, LF.nw - 14, ROW.h, `fill: none; stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 2 3`, 3);
      return;
    }
    const a = s.anim === `row${k + 1}` ? clamp(p / 0.4) : 1;
    const row = svg('g', { opacity: a * (1 - nbFade) });
    if (r.white) R(row, LF.nx + 7, y, LF.nw - 14, ROW.h, `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1.4; stroke-dasharray: 4 3`, 3);
    else R(row, LF.nx + 7, y, LF.nw - 14, ROW.h, `fill: ${mix(ORANGE, 22)}; stroke: ${ORANGE}; stroke-width: 1.4`, 3);
    T(row, LF.nx + 13, y + 16, r.key, `fill: ${INK}`);
    T(row, LF.nx + LF.nw - 13, y + 16, r.value, `fill: ${r.white ? MUTED : INK}; font-weight: 700`, 'end');
    g.append(row);
  });
  const count = rows.filter((_, k) => rowP(k) > 0).length;
  if (nbFade < 1) T(g, LF.nx + 7, LF.y + LF.h - 9, count === 0 ? 'empty: 0 rows' : `${count} row${count === 1 ? '' : 's'}`, `fill: ${count ? ORANGE : MUTED}; font-weight: 600`);
  else {
    T(g, LF.nx + LF.nw / 2, LF.y + 62, 'deleted at unmount', `fill: ${MUTED}`, 'middle');
    T(g, LF.nx + LF.nw / 2, LF.y + 78, 'call 3: empty again', `fill: ${MUTED}`, 'middle');
  }
  // row 1 travels to the Base as a sticker over src
  const p1 = rowP(0);
  if (p1 > 0 && commitP < 0.5) {
    const a = s.anim === 'row1' ? clamp((p1 - 0.4) / 0.6) : 1;
    if (a > 0) {
      const x = lerp(LF.nx + 7, TAG.x - 3, ease(a));
      const y = lerp(ROW.y0, slotY(4) - 1.5, ease(a));
      sticker(g, x, y, TAG.w + 6, TAG.h + 3, 'src', 1);
    }
  }
  // row 2 travels to the Base as lib -> 2, and its arrow reaches the same box
  const p2 = rowP(1);
  if (p2 > 0) {
    const a = s.anim === 'row2' ? clamp((p2 - 0.4) / 0.45) : 1;
    if (a > 0) {
      const x = lerp(LF.nx + 7, TAG.x, ease(a));
      const y = lerp(ROW.y0 + ROW.gap, slotY(3), ease(a));
      const settled = commitP >= 0.5;
      R(g, x, y, TAG.w, TAG.h, settled ? `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1` : `fill: ${mix(ORANGE, 22)}; stroke: ${ORANGE}; stroke-width: 1.4`, 3);
      T(g, x + 5, y + 12, 'lib/', `fill: ${INK}`);
      T(g, x + TAG.w - 5, y + 12, '2', settled ? '' : `fill: ${INK}`, 'end');
    }
    const b = s.anim === 'row2' ? clamp((p2 - 0.85) / 0.15) : 1;
    if (b > 0) arrowRight(g, TAG.x + TAG.w, slotY(3) + TAG.h / 2, lerp(TAG.x + TAG.w + 4, BOX.x, b), commitP >= 0.5 ? MUTED : ORANGE, 1.6);
  }
  // the bar: LayerFS copies nothing
  R(g, 6, LF_BAR, W - 12, 9, `fill: ${FIGURE}; stroke: ${RULE}; stroke-width: 1`, 2);
  g.append(svg('line', { x1: 6.5, y1: LF_BAR - 2, x2: 6.5, y2: LF_BAR + 11, style: `stroke: ${GREEN}; stroke-width: 2.4` }));
  T(g, 6, LF_BAR + 23, `0 bytes copied · ${count} row${count === 1 ? '' : 's'} written`, `font-weight: 600; fill: ${GREEN}`);
  stage.append(g);
}

function frame(stage, s, q) {
  stage.replaceChildren();
  pills(stage, s.cyc, 'Call 2');
  overlayPanel(stage, s, ease(q));
  stage.append(svg('line', { x1: 6, y1: 196, x2: W - 6, y2: 196, style: `stroke: ${RULE}; stroke-width: 1` }));
  layerfsPanel(stage, s, q);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'mv src lib on both systems: overlayfs copies all 1,000 files of src into its upper layer, 29,257,728 bytes; LayerFS writes three rows (a whiteout over src, lib bound to the same serial 2, the root) and the 1,000 files under serial 2 do not move.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [look, text] of [['red', 'overlayfs copy'], ['row', 'Notebook row'], ['white', 'whiteout ×, a sticker'], ['green', 'shared, not moved'], ['base', 'Base']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = {
      red: `height: 9px; border: 1.4px solid ${RED}; background: ${RED}`,
      row: `height: 9px; border: 1.4px solid ${ORANGE}; background: ${mix(ORANGE, 22)}`,
      white: `height: 9px; border: 1.4px dashed ${MUTED}; background: ${FIGURE}`,
      green: `height: 9px; border: 1.4px solid ${GREEN}; background: ${mix(GREEN, 16)}`,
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
  const sFiles = stat('overlayfs: files copied');
  const sBytes = stat('overlayfs: bytes copied');
  const sRows = stat('LayerFS: rows written');
  const sLBytes = stat('LayerFS: bytes copied');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let playing = false;
  let timer = 0;
  let raf = 0;
  const length = (s) => ({ copy: 3800, del: 1800, commit: 1400 }[s.anim] ?? 1500);

  function paint(q) {
    const s = STATES[at];
    frame(stage, s, q);
    let [files, bytes, rows, lbytes] = s.stats;
    if (s.anim === 'copy' && q < 1) {
      const c = ease(q);
      files = Math.max(0, Math.min(FILES, Math.floor(((c - 0.2) / 0.8) * (FILES - 1)) + 1));
      bytes = bytesFor(files);
    }
    sFiles.textContent = fmt(files);
    sBytes.textContent = bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : fmt(bytes);
    sRows.textContent = String(rows);
    sLBytes.textContent = String(lbytes);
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

for (const img of document.querySelectorAll('img[data-live="rename"]')) mount(img);
