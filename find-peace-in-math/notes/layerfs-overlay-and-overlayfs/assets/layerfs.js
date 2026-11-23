// The movable version of layerfs.svg: "How LayerFS works, call after call".
//
// Agent A runs Bash calls, each in its own Workspace: mount over the latest commit, run,
// commit, unmount. The story is chapter 1's, spread over calls: call 1 edits 40 bytes of
// src/big.txt (24 MiB), call 2 runs mv src lib, agent B's commit lands, call 3 runs
// rm -r build, call 4 creates notes.md, and calls 5 to 131 each edit one line of
// lib/big.txt. It mirrors overlayfs's "call after call" picture (stack.js): same story,
// same calls. Where overlayfs piles one lower directory per call, LayerFS keeps three
// plates at most: the Notebook's live page, at most one sealed page, and the Base.
//
// Below the plates, the Branch: one circle per commit. The newest root points at every
// page of the old one that did not change (green) and at its few new pages (ink).
//
// Colours, shared by the six Overlay chapters: orange = the live page; blue = the sealed
// page; green = shared, nothing copied; grey on the surface colour = the Base; a dashed
// grey chip with × = a whiteout; red = overlayfs: the outline of what its copy-up would
// copy, and the strip at the bottom, which counts the plates overlayfs's mount stands on at
// the same point of the story (stack.js) against LayerFS's one root.
//
// Numbers come from math-zen/tools/figures/layerfs-overlay-layerfs.py --model: the
// Notebook rows LayerFS 2.0 (8676948f10) writes for each call, and the bytes each commit
// stores from chapter 6's model [modelled, upper bound]. LayerFS copies no bytes.
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 60 ms per character of its text (at least 4 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 396;
const dwell = (text) => Math.max(4000, 60 * text.length);
const fmt = (n) => n.toLocaleString('en-US');
const kb = (n) => (n < 1e6 ? `${(n / 1000).toFixed(1)} kB` : `${(n / 1e6).toFixed(2)} MB`);
const ease = (q) => 1 - (1 - q) ** 3;
const clamp = (x) => Math.max(0, Math.min(1, x));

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
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

// The model's numbers (layerfs-overlay-layerfs.py --model).
const BIG = 25165824;                 // big.txt, 24 MiB
const EDIT_AT = 9000000;              // the 40-byte line
const STORE = { 1: 54761, 2: 21860, 3: 29883, 4: 36909, ff: 54761 };   // per commit, modelled
const MERGE_PAGES = 3;                // pages of the merged root holding both sides' changes
const MERGE_BYTES = 24692;            // at most, modelled
const LAST = 131;                     // the fast-forward's last call: Docker refuses overlayfs's
const DOCKER_MAX = 128;
const cumulative = (n) => {
  let t = 0;
  for (let k = 1; k <= n; k += 1) t += (STORE[k] ?? STORE.ff) + (k === 3 ? MERGE_BYTES : 0);
  return t;
};

// Geometry
const LIVE = { y: 54, h: 44 };
const SEALED = { y: 104, h: 44 };
const BASE = { y: 154, h: 60 };
const PX = 10;
const PW = W - 20;
const BAR = { x: 18, w: 304 };
const SLOT0 = 64;
const SLOT = 43;
const CY = 240;                       // the Branch's circles
const ROOT = { y: 268, old: 128, now: 236 };   // the two newest roots
const SQ = { y: 294, w: 24, h: 13, x: (i) => 66 + i * 44 };
const PHASES = ['1 mount', '2 run', '3 commit', '4 unmount'];

const CHIP = {
  live: { fill: mix(ORANGE, 18), stroke: ORANGE, ink: INK },
  sealed: { fill: mix(BLUE, 16), stroke: BLUE, ink: INK },
  white: { fill: 'var(--color-figure)', stroke: MUTED, ink: MUTED, dash: '3 2' },
  ghost: { fill: 'var(--color-figure)', stroke: RULE, ink: MUTED, dash: '3 2' },
};
const chip = (text) => [text, text.includes('×') ? 'white' : null];

const C1 = ['big.txt inode row', 'cell row 1,269 B'];
const C2 = ['× src', 'lib → src’s serial', '/ inode row'];
const C3 = ['101 × whiteouts', '102 inode rows'];
const C4 = ['name row', '2 inode rows', 'cell row 4,096 B'];
const CF = ['big.txt inode row', 'cell row ≤ 4,608 B'];

const B0 = { label: 'Base · commit 0 · 70,000 files', file: 'src/big.txt · 24 MiB', tick: false, list: 'src/ (1,000 files) · build/ (100) · README.md …' };
const B1 = { ...B0, label: 'Base · commit 1', tick: true };
const B2 = { ...B1, label: 'Base · commit 2', file: 'lib/big.txt · 24 MiB', list: 'lib/ (1,000 files) · build/ (100) · README.md …' };
const BM = { ...B2, label: 'Base · commit 2 + B, merged', list: 'lib/ (util.rs by B) · build/ (100) · README.md by B …' };
const B3 = { ...BM, label: 'Base · commit 3', list: 'lib/ (1,000 files) · README.md …' };
const B4 = { ...B3, label: 'Base · commit 4', list: 'lib/ (1,000 files) · README.md · notes.md …' };
const BF = (n) => ({ ...B4, label: `Base · commit ${n}` });

const SLOTS = ['c0', 'c1', 'c2', 'B', 'c3', 'c4'];
const br = (count, newSq, caption, extra = {}) => ({ labels: SLOTS.slice(0, count), newSq, caption, ...extra });
const stored = (k) => `${kb(STORE[k])} stored (modelled), 0 copied`;

const STATES = [
  { title: 'Before the first call', phases: [], live: null, sealed: null, base: B0,
    branch: br(1, [], 'commit 0: the Base every call starts from'), stored: 0, anim: null,
    say: 'The Base is the latest commit: 70,000 files, read-only, shared by every Workspace. Agent A runs the same calls as on overlayfs. Press Play or Step.' },
  { title: 'Call 1 · mount', phases: [0], live: [], sealed: null, base: B0, note: 'copied from a template',
    branch: br(1, [], 'commit 0: the Base every call starts from'), stored: 0, anim: 'mount',
    say: 'Mount: copy an empty Notebook from a template and point it at the latest commit. Nothing is scanned or copied: the same work for 70 files or 70,000.' },
  { title: 'Call 1 · run: edit 40 bytes of src/big.txt', phases: [1], live: C1, sealed: null, base: B0, fall: true,
    branch: br(1, [], 'commit 0: the Base every call starts from'), stored: 0, anim: 'run',
    say: 'The 40-byte edit becomes one small row, 1,269 B: the orange sliver. The rest of big.txt falls through to the Base, where overlayfs would copy all of it.' },
  { title: 'Call 1 · commit: seal', phases: [2], live: [], sealed: C1, base: B0, note: 'background writes land here',
    branch: br(1, [], 'commit 0: the Base every call starts from'), stored: 0, anim: 'seal',
    say: 'Commit, part one, seal: the live page drops down and becomes the sealed page, without copying a row. Later writes go to a fresh live page.' },
  { title: 'Call 1 · commit: publish', phases: [2], live: [], sealed: C1, base: B1, prevBase: B0,
    branch: br(2, [1], `commit 1: ${stored(1)}`), stored: cumulative(1), prevStored: 0, anim: 'publish',
    say: `Commit, part two, publish: the sealed rows become a new root that shares every unchanged page of the old one (green). ${fmt(STORE[1])} B stored, modelled.` },
  { title: 'Call 1 · unmount', phases: [3], live: null, sealed: null, base: B1, prevLive: [], prevSealed: C1,
    branch: br(2, [1], `commit 1: ${stored(1)}`), stored: cumulative(1), anim: 'unmount',
    say: 'Unmount: delete the Notebook. Commit 1 is the next call’s Base: one root, not a stack of plates.' },
  { title: 'Call 2 · mount, run: mv src lib', phases: [0, 1], live: C2, sealed: null, base: B1,
    branch: br(2, [1], `commit 1: ${stored(1)}`), stored: cumulative(1), anim: 'call',
    say: 'Call 2, mv src lib: three rows (a whiteout for src, lib pointing at the same directory, the parent). The 1,000 files under it do not move.' },
  { title: 'Call 2 · commit, unmount', phases: [2, 3], live: null, sealed: null, base: B2, prevBase: B1, prevChips: C2,
    branch: br(3, [0], `commit 2: ${stored(2)}`), stored: cumulative(2), prevStored: cumulative(1), anim: 'commit',
    say: `Seal, publish, delete. Commit 2 stores ${fmt(STORE[2])} B; everything under lib/ is the same pages as before.` },
  { title: 'Agent B’s commit lands', phases: [], live: null, sealed: null, base: BM, prevBase: B2,
    branch: br(4, [0, 3], `merged root: ${MERGE_PAGES} new pages, ≤ ${kb(MERGE_BYTES)} (modelled)`, { merge: 3 }), stored: cumulative(2) + MERGE_BYTES, prevStored: cumulative(2), anim: 'merge',
    say: `Agent B commits README.md and a line of src/util.rs, made on an older Base. LayerFS merges by file, not path, so util.rs lands in lib/. ${MERGE_PAGES} new pages; the rest shared.` },
  { title: 'Call 3 · mount, run: rm -r build', phases: [0, 1], live: C3, sealed: null, base: BM,
    branch: br(4, [0, 3], `merged root: ${MERGE_PAGES} new pages, ≤ ${kb(MERGE_BYTES)} (modelled)`, { merge: 3 }), stored: cumulative(2) + MERGE_BYTES, anim: 'call',
    say: 'Call 3 mounts straight over the merged root: nothing to extract. rm -r build writes 203 small rows; the 100 files stay in the Base, hidden.' },
  { title: 'Call 3 · commit, unmount', phases: [2, 3], live: null, sealed: null, base: B3, prevBase: BM, prevChips: C3,
    branch: br(5, [0, 2], `commit 3: ${stored(3)}`, { merge: 3 }), stored: cumulative(3), prevStored: cumulative(2) + MERGE_BYTES, anim: 'commit',
    say: `Commit 3 stores ${fmt(STORE[3])} B: only the pages that changed. The rest of the tree is shared.` },
  { title: 'Call 4 · mount, run: create notes.md', phases: [0, 1], live: C4, sealed: null, base: B3,
    branch: br(5, [0, 2], `commit 3: ${stored(3)}`, { merge: 3 }), stored: cumulative(3), anim: 'call',
    say: 'Call 4 creates notes.md: three small rows and one 4 KiB cell of data.' },
  { title: 'Call 4 · commit, unmount', phases: [2, 3], live: null, sealed: null, base: B4, prevBase: B3, prevChips: C4,
    branch: br(6, [0, 5], `commit 4: ${stored(4)}`, { merge: 3 }), stored: cumulative(4), prevStored: cumulative(3), anim: 'commit',
    say: `Commit 4 stores ${fmt(STORE[4])} B. Four calls, four roots, and each call stood on the Base and at most two pages of its own.` },
  { title: `Calls 5 … ${LAST}: one line of lib/big.txt each`, phases: [2], live: [], sealed: CF, note: 'background writes land here', base: BF(LAST), prevBase: B4,
    branch: { labels: ['c0', 'c2', 'B', 'c4', '…', `c${LAST - 1}`, `c${LAST}`], newSq: [1], merge: 2, caption: `commit ${LAST}: ${stored('ff')}` },
    stored: cumulative(LAST), prevStored: cumulative(4), anim: 'ff',
    say: `Calls 5 to ${LAST} each edit one line of lib/big.txt: one row, a ${fmt(STORE.ff)} B commit, nothing copied. LayerFS stays at three layers while overlayfs’s pile passes Docker’s ${DOCKER_MAX}.` },
];

// overlayfs at the same point of the story (layerfs-overlay-stack.py --model): the plates
// (lower layers) a mount stands on; at agent B's commit the merged tree is extracted as one
// plate; during calls 5 to 131 call c stands on c - 2.
const OV_PLATES = [1, 1, 1, 1, 2, 2, 2, 3, 1, 1, 2, 2, 3];
const STRIP = { y: 350, x: 74, w: 176, max: 140 };

// ---------- drawing ----------

function chips(stage, x0, y, items, look, opacity = 1) {
  let x = x0;
  for (const text of items) {
    const L = CHIP[chip(text)[1] ?? look];
    const w = 6.3 * text.length + 12;
    stage.append(svg('rect', { x, y, width: w, height: 18, rx: 4, opacity, style: `fill: ${L.fill}; stroke: ${L.stroke}; stroke-width: 1.3${L.dash ? `; stroke-dasharray: ${L.dash}` : ''}` }));
    stage.append(svg('text', { x: x + w / 2, y: y + 13, 'text-anchor': 'middle', opacity, style: `font-size: 11px; fill: ${L.ink}` }, text));
    x += w + 5;
  }
  return x;
}

// a plate of the Notebook: kind 'live' (orange) or 'sealed' (blue); t in [0, 1] blends
// orange into blue for the seal; items are its chips
function plate(stage, y, items, { t = 0, opacity = 1, dx = 0, note = '', name } = {}) {
  const colour = t <= 0 ? ORANGE : t >= 1 ? BLUE : `color-mix(in oklab, ${BLUE} ${Math.round(t * 100)}%, ${ORANGE})`;
  const g = svg('g', { opacity, transform: `translate(${dx} 0)` });
  g.append(svg('rect', { x: PX, y, width: PW, height: LIVE.h, rx: 6, style: `fill: ${mix(colour, 9)}; stroke: ${colour}; stroke-width: 1.8` }));
  g.append(svg('text', { x: PX + 8, y: y + 15, style: `font-size: 11.5px; font-weight: 600; fill: ${INK}` }, name ?? (t >= 0.5 ? 'Notebook · sealed page' : 'Notebook · live page')));
  if (note) g.append(svg('text', { x: PX + PW - 8, y: y + 15, 'text-anchor': 'end', style: `font-size: 11px; fill: ${MUTED}` }, note));
  if (items.length) chips(g, PX + 8, y + 21, items, t >= 0.5 ? 'sealed' : 'live');
  else g.append(svg('text', { x: PX + 8, y: y + 34, style: `font-size: 11px; fill: ${MUTED}` }, 'empty'));
  stage.append(g);
}

function ghost(stage, y, h, text) {
  stage.append(svg('rect', { x: PX, y, width: PW, height: h, rx: 6, style: `fill: none; stroke: ${RULE}; stroke-width: 1.2; stroke-dasharray: 4 3` }));
  stage.append(svg('text', { x: W / 2, y: y + h / 2 + 4, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${MUTED}` }, text));
}

function base(stage, b, flash = 0) {
  const { y, h } = BASE;
  stage.append(svg('rect', { x: PX, y, width: PW, height: h, rx: 6, style: `fill: var(--color-surface); stroke: ${flash ? GREEN : RULE}; stroke-width: ${1.2 + flash}` }));
  stage.append(svg('text', { x: PX + 8, y: y + 15, style: `font-size: 11.5px; font-weight: 600; fill: ${INK}` }, b.label));
  stage.append(svg('text', { x: PX + PW - 8, y: y + 15, 'text-anchor': 'end', style: `font-size: 11px; fill: ${MUTED}` }, 'read-only'));
  stage.append(svg('rect', { x: BAR.x, y: y + 21, width: BAR.w, height: 16, rx: 2, style: `fill: ${mix('var(--color-muted)', 12)}; stroke: ${RULE}; stroke-width: 1` }));
  stage.append(svg('text', { x: BAR.x + 6, y: y + 33, style: `font-size: 11px; fill: ${MUTED}` }, b.file));
  if (b.tick) {
    const x = BAR.x + BAR.w * EDIT_AT / BIG;
    stage.append(svg('rect', { x: x - 1.5, y: y + 19, width: 3, height: 20, style: `fill: ${INK}` }));
  }
  stage.append(svg('text', { x: PX + 8, y: y + 53, style: `font-size: 11px; fill: ${MUTED}` }, b.list));
}

// the edited cell sits over one sliver of big.txt; the rest of the file falls through
function fall(stage, opacity) {
  const x = BAR.x + BAR.w * EDIT_AT / BIG;
  const from = PX + 8 + 6.3 * C1[0].length + 12 + 5 + 20;
  const g = svg('g', { opacity });
  g.append(svg('path', { d: `M ${from} ${LIVE.y + 39} L ${x} ${BASE.y + 19}`, style: `fill: none; stroke: ${ORANGE}; stroke-width: 1.6; stroke-dasharray: 4 3` }));
  g.append(svg('rect', { x: x - 2, y: BASE.y + 19, width: 4, height: 20, style: `fill: ${ORANGE}` }));
  g.append(svg('text', { x: PX + PW - 10, y: SEALED.y + 24, 'text-anchor': 'end', style: `font-size: 11px; fill: ${MUTED}` }, 'the rest falls through ↓'));
  // what overlayfs's copy-up would copy: the whole bar
  g.append(svg('rect', { x: BAR.x - 3, y: BASE.y + 17, width: BAR.w + 6, height: 24, rx: 3, style: `fill: none; stroke: ${RED}; stroke-width: 1.6; stroke-dasharray: 5 3` }));
  g.append(svg('text', { x: PX + PW - 10, y: SEALED.y + 39, 'text-anchor': 'end', style: `font-size: 11px; font-weight: 600; fill: ${RED}` }, 'overlayfs would copy all 24 MiB'));
  stage.append(g);
}

function phases(stage, active) {
  PHASES.forEach((name, j) => {
    const x = 10 + j * 82;
    const on = active.includes(j);
    stage.append(svg('rect', { x, y: 25, width: 74, height: 20, rx: 10, style: `fill: ${on ? TONE_SOFT : 'none'}; stroke: ${on ? TONE : RULE}; stroke-width: ${on ? 1.6 : 1}` }));
    stage.append(svg('text', { x: x + 37, y: 39, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${on ? TONE : MUTED}${on ? '; font-weight: 600' : ''}` }, name));
    if (j < 3) stage.append(svg('text', { x: x + 78, y: 39, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${MUTED}` }, '›'));
  });
}

// the Branch: commits left to right; under it, the newest root and the one before, and
// the pages they point at: the new root shares every page that did not change (green)
function branch(stage, b, reveal = 1) {
  const n = b.labels.length;
  const x = (j) => SLOT0 + j * SLOT;
  const label = (tx, ty, t, anchor = 'start', fill = MUTED) => stage.append(svg('text', { x: tx, y: ty, 'text-anchor': anchor, style: `font-size: 11px; fill: ${fill}` }, t));
  label(10, CY + 4, 'Branch');
  if (n > 1) {
    const end = reveal < 1 ? x(n - 2) + SLOT * reveal : x(n - 1);
    stage.append(svg('line', { x1: x(0), y1: CY, x2: end, y2: CY, style: `stroke: ${RULE}; stroke-width: 1.6` }));
  }
  const newest = n - 1;
  b.labels.forEach((t, j) => {
    if (t === '…') { label(x(j), CY + 4, '…', 'middle'); return; }
    const op = j === newest && n > 1 ? reveal : 1;
    const merge = j === b.merge;
    const look = j === newest ? `fill: ${merge ? mix(GREEN, 30) : TONE_SOFT}; stroke: ${merge ? GREEN : TONE}` : `fill: var(--color-surface); stroke: ${merge ? GREEN : MUTED}`;
    stage.append(svg('circle', { cx: x(j), cy: CY, r: 6.5, opacity: op, style: `${look}; stroke-width: 1.6` }));
    stage.append(svg('text', { x: x(j), y: CY - 11, 'text-anchor': 'middle', opacity: op, style: `font-size: 11px; fill: ${j === newest ? INK : MUTED}` }, t));
  });
  // roots and pages
  label(10, ROOT.y + 4, 'roots');
  label(10, SQ.y + 10, 'pages');
  const old = n > 1 ? ROOT.old : (ROOT.old + ROOT.now) / 2;
  for (let i = 0; i < 6; i += 1) {
    stage.append(svg('line', { x1: old, y1: ROOT.y + 6, x2: SQ.x(i) + SQ.w / 2, y2: SQ.y, style: `stroke: ${RULE}; stroke-width: 1.1` }));
  }
  if (n > 1) {
    const g = svg('g', { opacity: reveal });
    for (let i = 0; i < 6; i += 1) {
      const isNew = b.newSq.includes(i);
      const ty = isNew ? SQ.y + 19 : SQ.y;
      g.append(svg('line', { x1: ROOT.now, y1: ROOT.y + 6, x2: SQ.x(i) + SQ.w / 2, y2: ty, style: `stroke: ${isNew ? INK : GREEN}; stroke-width: 1.5` }));
      if (isNew) g.append(svg('rect', { x: SQ.x(i), y: SQ.y + 19, width: SQ.w, height: SQ.h, rx: 2, style: `fill: var(--color-figure); stroke: ${INK}; stroke-width: 1.3` }));
    }
    stage.append(g);
  }
  for (let i = 0; i < 6; i += 1) {
    const shared = n > 1 && !b.newSq.includes(i);
    stage.append(svg('rect', { x: SQ.x(i), y: SQ.y, width: SQ.w, height: SQ.h, rx: 2, style: `fill: ${shared ? mix(GREEN, 16) : 'var(--color-surface)'}; stroke: ${shared ? GREEN : RULE}; stroke-width: 1.2` }));
  }
  const prevName = n > 1 ? b.labels[n - 2] : b.labels[0];
  stage.append(svg('circle', { cx: old, cy: ROOT.y, r: 6, style: `fill: var(--color-surface); stroke: ${MUTED}; stroke-width: 1.4` }));
  label(old - 10, ROOT.y + 4, `${prevName}’s root`, 'end');
  if (n > 1) {
    const merge = newest === b.merge;
    const g = svg('g', { opacity: reveal });
    g.append(svg('circle', { cx: ROOT.now, cy: ROOT.y, r: 6, style: `fill: ${merge ? mix(GREEN, 30) : TONE_SOFT}; stroke: ${merge ? GREEN : TONE}; stroke-width: 1.6` }));
    g.append(svg('text', { x: ROOT.now + 10, y: ROOT.y + 4, style: `font-size: 11px; fill: ${INK}` }, merge ? 'merged root: new' : `${b.labels[newest]}’s root: new`));
    stage.append(g);
  }
  stage.append(svg('text', { x: 10, y: 340, opacity: n === 1 ? 1 : reveal, style: `font-size: 11px; fill: ${MUTED}` }, b.caption));
}

// the strip: what a mount stands on, overlayfs's pile of plates against LayerFS's one root
function strip(stage, plates) {
  const { y, x, w, max } = STRIP;
  const u = w / max;
  const over = plates > DOCKER_MAX;
  const t = (tx, ty, text, style, anchor = 'start') => stage.append(svg('text', { x: tx, y: ty, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, text));
  stage.append(svg('line', { x1: 10, y1: y, x2: W - 10, y2: y, style: `stroke: ${RULE}; stroke-width: 1` }));
  t(10, y + 14, 'What a mount stands on', `font-weight: 600; fill: ${INK}`);
  const dx = x + DOCKER_MAX * u;
  t(dx, y + 14, `Docker ${DOCKER_MAX}`, `fill: ${MUTED}`, 'middle');
  for (const [row, name, colour] of [[0, 'overlayfs', RED], [1, 'LayerFS', TONE]]) {
    const ry = y + 20 + row * 14;
    t(10, ry + 9, name, `font-weight: 600; fill: ${colour}`);
    stage.append(svg('rect', { x, y: ry, width: w, height: 10, rx: 2, style: `fill: none; stroke: ${RULE}; stroke-width: 1` }));
    const n = row ? 1 : plates;
    stage.append(svg('rect', { x, y: ry, width: Math.max(3, n * u), height: 10, rx: 2, style: `fill: ${row ? colour : over ? RED : mix(RED, 50)}` }));
    t(x + w + 8, ry + 9, row ? '1 root' : `${n} plate${n > 1 ? 's' : ''}${over ? ' ✕' : ''}`, `fill: ${colour}; font-weight: 600`);
  }
  stage.append(svg('line', { x1: dx, y1: y + 18, x2: dx, y2: y + 46, style: `stroke: ${MUTED}; stroke-width: 1.2; stroke-dasharray: 3 2` }));
}

// one frame of state s at progress q (0 = start of its motion, 1 = still)
function frame(stage, s, q, call) {
  stage.replaceChildren();
  const title = s.anim === 'ff' ? `Call ${call} of ${LAST}: one line of lib/big.txt` : s.title;
  stage.append(svg('text', { x: 10, y: 17, style: `font-size: 13px; font-weight: 700; fill: ${TONE}` }, title));
  phases(stage, s.anim === 'ff' && q < 1 ? [Math.floor(q * 4 * 12) % 4] : s.phases);
  const e = ease(q);
  let reveal = 1;
  let b = s.base;
  let baseFlash = 0;
  const notMounted = 'no Notebook: nothing mounted';
  switch (s.anim) {
    case 'mount':
      plate(stage, LIVE.y, [], { dx: -W * (1 - e), opacity: 0.3 + 0.7 * e, note: s.note });
      ghost(stage, SEALED.y, SEALED.h, 'no sealed page');
      break;
    case 'run':
    case 'call': {
      const slide = s.anim === 'call' ? clamp(q * 2) : 1;
      const pop = s.anim === 'call' ? clamp(q * 2 - 1) : q;
      plate(stage, LIVE.y, [], { dx: -W * (1 - ease(slide)), opacity: 0.3 + 0.7 * ease(slide) });
      if (pop > 0) {
        const g = svg('g', { opacity: ease(pop) });
        chips(g, PX + 8, LIVE.y + 21, s.live, 'live');
        stage.append(g);
      }
      ghost(stage, SEALED.y, SEALED.h, s.fall && pop >= 0.5 ? '' : 'no sealed page');
      break;
    }
    case 'seal':
      seal(stage, s.sealed, e, s.note);
      break;
    case 'publish':
      plate(stage, LIVE.y, [], { note: 'background writes land here' });
      plate(stage, SEALED.y, s.sealed, { t: 1 });
      reveal = e;
      b = q < 0.6 ? s.prevBase : s.base;
      baseFlash = q >= 0.6 && q < 1 ? 1 : 0;
      break;
    case 'unmount':
      plate(stage, LIVE.y, s.prevLive, { opacity: 1 - e, note: 'deleted' });
      plate(stage, SEALED.y, s.prevSealed, { t: 1, opacity: 1 - e });
      if (q >= 1) { ghost(stage, LIVE.y, LIVE.h, notMounted); ghost(stage, SEALED.y, SEALED.h, 'no sealed page'); }
      break;
    case 'commit': {
      // seal (first third), publish (second), delete (last)
      const a = clamp(q * 3);
      const p = clamp(q * 3 - 1);
      const d = clamp(q * 3 - 2);
      if (d <= 0) {
        if (a < 1) seal(stage, s.prevChips, ease(a), 'background writes land here');
        else { plate(stage, LIVE.y, [], { note: 'background writes land here' }); plate(stage, SEALED.y, s.prevChips, { t: 1 }); }
      } else if (d < 1) {
        plate(stage, LIVE.y, [], { opacity: 1 - ease(d), note: 'deleted' });
        plate(stage, SEALED.y, s.prevChips, { t: 1, opacity: 1 - ease(d) });
      } else {
        ghost(stage, LIVE.y, LIVE.h, notMounted);
        ghost(stage, SEALED.y, SEALED.h, 'no sealed page');
      }
      reveal = ease(p);
      b = p < 0.6 ? s.prevBase : s.base;
      baseFlash = p >= 0.6 && d < 1 ? 1 : 0;
      break;
    }
    case 'merge':
      ghost(stage, LIVE.y, LIVE.h, notMounted);
      ghost(stage, SEALED.y, SEALED.h, 'no sealed page');
      reveal = e;
      b = q < 0.6 ? s.prevBase : s.base;
      baseFlash = q >= 0.6 && q < 1 ? 1 : 0;
      break;
    case 'ff': {
      // each call: a live page appears, seals, and goes; the plates never pile up
      const sub = q < 1 ? (q * 12) % 1 : 1;
      if (q >= 1) {
        plate(stage, LIVE.y, [], { note: 'background writes land here' });
        plate(stage, SEALED.y, CF, { t: 1 });
      } else if (sub < 0.5) {
        plate(stage, LIVE.y, CF, { opacity: 0.4 + sub * 1.2 });
        ghost(stage, SEALED.y, SEALED.h, 'no sealed page');
      } else {
        seal(stage, CF, ease(clamp((sub - 0.5) * 2.5)), '');
      }
      b = q < 1 ? BF(call - 1) : s.base;
      break;
    }
    default:
      ghost(stage, LIVE.y, LIVE.h, notMounted);
      ghost(stage, SEALED.y, SEALED.h, 'no sealed page');
  }
  base(stage, b, baseFlash);
  // the edit's sliver and overlayfs's outline go over the Base's bar
  if (s.fall) fall(stage, ease(clamp((s.anim === 'call' ? clamp(q * 2 - 1) : q) * 1.5 - 0.5)));
  const br2 = s.anim === 'ff' && q < 1
    ? { ...s.branch, labels: ['c0', 'c2', 'B', 'c4', '…', `c${call - 1}`, `c${call}`], caption: `commit ${call}: ${stored('ff')}` }
    : s.branch;
  branch(stage, br2, reveal);
  const idx = STATES.indexOf(s);
  strip(stage, s.anim === 'ff' ? (q < 1 ? call - 2 : LAST - 2) : OV_PLATES[idx]);
}

// the live page drops onto the sealed slot and turns blue; a fresh live page appears
function seal(stage, items, e, note) {
  ghost(stage, SEALED.y, SEALED.h, '');
  plate(stage, LIVE.y + (SEALED.y - LIVE.y) * e, items, { t: e });
  if (e > 0.4) plate(stage, LIVE.y, [], { opacity: (e - 0.4) / 0.6, note });
}

function stateStats(s, q, call) {
  const mounted = s.live != null || ['seal', 'publish'].includes(s.anim) || (s.anim === 'unmount' && q < 1) || (s.anim === 'commit' && q < 1);
  const sealedOut = s.sealed != null || (s.anim === 'commit' && q > 0.2 && q < 1) || (s.anim === 'unmount' && q < 1);
  const local = mounted ? (sealedOut ? 2 : 1) : 0;
  let st = s.stored;
  if (s.prevStored != null && q < 1) {
    const p = s.anim === 'commit' ? clamp(q * 3 - 1) : s.anim === 'ff' ? 1 : q;
    st = s.anim === 'ff' ? cumulative(call) : s.prevStored + (s.stored - s.prevStored) * ease(p);
  }
  if (s.anim === 'ff' && q < 1) return { layers: '1 + ≤ 2', lookup: '≤ 3 layers', stored: Math.round(st) };
  return { layers: `1 + ${local}`, lookup: mounted ? `${1 + local} layers` : '—', stored: Math.round(st) };
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'LayerFS call after call: the Notebook’s live page, its sealed page and the Base, and the Branch of commits, after the current step, and below them the plates overlayfs’s mount stands on at the same point against LayerFS’s one root.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [look, text] of [['live', 'live page row'], ['sealed', 'sealed row'], ['white', 'whiteout ×'], ['shared', 'shared page'], ['new', 'new page'], ['base', 'Base']]) {
    const item = html('li');
    const swatch = html('i');
    const L = {
      live: [ORANGE, mix(ORANGE, 18)], sealed: [BLUE, mix(BLUE, 16)], white: [MUTED, 'var(--color-figure)', 'dashed'],
      shared: [GREEN, mix(GREEN, 16)], new: [INK, 'var(--color-figure)'], base: [RULE, 'var(--color-surface)'],
    }[look];
    swatch.style.cssText = `height: 9px; border: 1.4px ${L[2] ?? 'solid'} ${L[0]}; background: ${L[1]}`;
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
  const sLayers = stat('Layers: Base + local');
  const sLookup = stat('A lookup asks at most');
  const sCopied = stat('Bytes copied');
  const sStored = stat('Stored (modelled)');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let playing = false;
  let timer = 0;
  let raf = 0;

  const length = (s) => (s.anim === 'ff' ? 4200 : s.anim === 'commit' ? 2100 : s.anim === 'call' ? 1300 : 900);
  const callAt = (s, q) => (s.anim === 'ff' ? (q >= 1 ? LAST : Math.min(LAST, 5 + Math.floor(q * (LAST - 4)))) : 0);

  function paint(q) {
    const s = STATES[at];
    const call = callAt(s, q);
    frame(stage, s, q, call);
    const v = stateStats(s, q, call);
    sLayers.textContent = v.layers;
    sLookup.textContent = v.lookup;
    sCopied.textContent = '0';
    sStored.textContent = v.stored ? kb(v.stored) : '0';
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
    if (at >= STATES.length - 1) { at = 0; show(); paint(1); }
    playing = true;
    play.textContent = 'Pause';
    timer = setTimeout(next, at === 0 ? 300 : dwell(STATES[at].say));
  });
  reset.addEventListener('click', restart);

  show();
  paint(1);
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="layerfs"]')) mount(img);
