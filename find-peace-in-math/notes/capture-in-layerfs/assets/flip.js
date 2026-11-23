// The movable version of flip.svg: "A flip, not a copy".
//
// One Bash call, the chapter's story: the script made the four changes of the series (the
// edit of big.txt, mv src lib, rm -r build, a new notes.md) and started a build with &,
// which keeps writing object files into a new build/. The call returns and commits while
// the build still writes: Commit "captures the shared published frontier" and does not
// wait for commands to finish (docs/general/sdk.md at layerfs_v2_0_0 8676948f10).
//
// Top, LayerFS: the Notebook's pages as sheets with a tab. The seal flips page 1's tab
// from live to sealed and lays an empty live page 2 on top; no row moves or is copied
// (layerfs-overlay src/lifetime/generation.rs, capture). The ruler under the sheets is
// chapter 2's: floor, sealed and live markers over the generation numbers. The seal waits
// only for replies already on their way (at most 2 through FUSE); the tickets picture
// further down the page shows that wait.
//
// Bottom, overlayfs at the same moment: it has no seal, so a container engine's commit
// stands in. `docker commit` pauses the container by default, and the overlay2 driver
// builds the layer as a tar of the upper directory (moby daemon/graphdriver/overlay2,
// Diff). The tar reads at least the whole copied-up big.txt, 25,165,824 B. The strip
// replays chapter 1's calls (math-zen/tools/figures/layerfs-overlay-stack.py --model):
// Docker's commits archive 3,225,321,472 B by call 130; LayerFS's seals copy 0 B.
// No time is modelled: the tar's length on screen only shows that it grows with the bytes.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript flip.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 472;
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
const BLUE = 'var(--color-plot-blue)';
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

// chapter 1's overlayfs model (layerfs-overlay-stack.py --model)
const BIG = 25165824;                   // big.txt, copied up whole
const LAST = 130;                       // the last call Docker mounts (131 is refused)
const archivedBy = (n) => (n <= 0 ? 0 : n === 1 ? BIG : n <= 3 ? 54423552 : 54427648 + (n - 4) * BIG);
const ARCHIVED = archivedBy(LAST);      // 3,225,321,472

// geometry
const PAGE_X = 10;
const PAGE_W = 240;
const PAGE_H = 54;
const TAB_W = 76;
const TAB_H = 15;
const LIVE_Y = 88;
const SEALED_Y = 166;
const CHIP_W = 54;
const CHIP_H = 17;
const SRC = { x: 262, y: 74, w: 68, h: 32 };
const SRC_C = { x: SRC.x + SRC.w / 2, y: SRC.y + SRC.h / 2 };
const RULER_Y = 262;
const gx = (g) => 34 + 58 * g;          // g = 0 is the Base
const UP = { x: 10, y: 318, w: 240, h: 60 };
const STRIP_Y = 414;

const slot = (y0, i) => ({ x: PAGE_X + 6 + (i % 4) * (CHIP_W + 4), y: y0 + 8 + Math.floor(i / 4) * 22 });
const upSlot = (i) => (i < 0 ? null : { x: UP.x + 6 + i * 39, y: UP.y + 38, w: 36 });
const qSlot = (i) => ({ x: SRC.x, y: UP.y + 20 + i * 20, w: SRC.w });

const PAGE1 = ['big.txt', 'src → lib', 'build ×', 'notes.md', 'build/', 'a.o', 'b.o', 'c.o'];
const PAGE2 = ['d.o', 'b.o', 'e.o'];
const UPPER = ['a.o', 'b.o', 'c.o', 'd.o', 'b.o', 'e.o'];

function fresh() {
  return {
    head: 'One call, still writing', phase: 2,
    p1: 6, p1Arrive: [], flip: 0, slide: 0, p2: 0, p2n: 0, p2Arrive: [],
    up: 1, upArrive: [], queue: [], queueArrive: [], queueLeave: 0,
    pause: 0, tar: 0, plate: 0, reading: 0, badge: 0, live: 1, sealed: null,
    calls: 1, archived: 0, lower: true,
  };
}

// one step = { head, say, dur, apply(state, t) }
const STEPS = [
  { say: 'One Bash call ran the story’s four changes, then started a build with &, which keeps writing objects into a new build/. Press Play or Step.',
    dur: 0, apply() {} },
  { head: 'Run: writes land',
    say: 'The build writes b.o and c.o. LayerFS adds a row for each to the live page; overlayfs adds each whole file to its upper directory.',
    dur: 2000, apply(s, t) {
      s.p1Arrive = [[6, ease(seg(t, 0, 0.5))], [7, ease(seg(t, 0.4, 0.9))]];
      s.p1 = 8;
      s.upArrive = [[1, ease(seg(t, 0, 0.5))], [2, ease(seg(t, 0.4, 0.9))]];
      s.up = 3;
    } },
  { head: 'Commit: the seal',
    say: 'The script returns and the call commits; the build goes on. LayerFS flips page 1’s tab from live to sealed and lays an empty live page 2 on top.',
    dur: 2600, apply(s, t) {
      s.phase = 3;
      s.flip = seg(t, 0, 0.3);
      s.slide = ease(seg(t, 0.3, 0.7));
      s.p2 = ease(seg(t, 0.6, 1));
      s.badge = seg(t, 0.6, 1);
      if (s.flip >= 0.5) { s.live = 2; s.sealed = 1; }
      s.pause = seg(t, 0, 0.2);
      s.tar = 0.18 * seg(t, 0.1, 1);
      s.archived = BIG * s.tar;
    } },
  { head: 'Writes go on',
    say: 'The build writes d.o, b.o again and e.o. On LayerFS they land on page 2 at once; on Docker they wait, paused, while tar reads the upper.',
    dur: 5200, apply(s, t) {
      s.p2n = 3;
      s.p2Arrive = [0, 1, 2].map((j) => [j, ease(seg(t, 0.05 + 0.3 * j, 0.25 + 0.3 * j))]);
      s.queue = [0, 1, 2];
      s.queueArrive = [0, 1, 2].map((j) => [j, ease(seg(t, 0.05 + 0.3 * j, 0.25 + 0.3 * j))]);
      s.tar = lerp(0.18, 1, t);
      s.archived = BIG * s.tar;
    } },
  { head: 'Docker resumes',
    say: 'The tar is done: at least 25,165,824 B, big.txt’s copy alone. Docker unpauses and the held writes land; LayerFS’s Commit reads page 1.',
    dur: 2000, apply(s, t) {
      s.pause = 1 - seg(t, 0, 0.3);
      s.tar = 0;
      s.plate = ease(seg(t, 0, 0.4));
      s.queueLeave = ease(seg(t, 0.25, 0.85));
      if (t >= 0.85) { s.queue = []; s.up = 6; }
      s.reading = seg(t, 0.2, 0.5);
      s.archived = BIG;
    } },
  { head: 'Call after call',
    say: `This repeats on every call. Over chapter 1’s ${LAST} calls, Docker pauses at each commit and tars ${fmt(ARCHIVED)} B; LayerFS’s seals copy 0 B.`,
    dur: 6500, apply(s, t) {
      s.reading = 0; s.plate = 0; s.tar = 0; s.queue = []; s.up = 6; s.lower = false;
      s.calls = Math.max(1, Math.round(lerp(1, LAST, ease(t))));
      s.archived = archivedBy(s.calls);
    } },
];

const arrive = (list, i) => { const hit = list.find(([j]) => j === i); return hit ? hit[1] : 1; };
const held = (s) => s.queue.filter((j) => arrive(s.queueArrive, j) > 0.5).length;

function stateAt(k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    s.p1Arrive = []; s.upArrive = []; s.p2Arrive = []; s.queueArrive = []; s.queueLeave = 0;
    STEPS[j].apply(s, j === k ? t : 1);
    if (STEPS[j].head) s.head = STEPS[j].head;
  }
  return s;
}

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start', extra = {}) => add(svg('text', { x, y, 'text-anchor': anchor, ...extra, style: `font-size: 11px; ${style}` }, t));
  const rect = (x, y, w, h, style, rx = 3) => add(svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }));
  const chip = (x, y, w, label, style, a = 1, ink = INK) => {
    const g = add(svg('g', { style: `opacity: ${a}` }));
    g.append(svg('rect', { x, y, width: w, height: CHIP_H, rx: 3, style }));
    const fit = label.length * 6 > w - 4 ? { textLength: w - 6, lengthAdjust: 'spacingAndGlyphs' } : {};
    g.append(svg('text', { x: x + w / 2, y: y + 12.5, 'text-anchor': 'middle', ...fit, style: `font-size: 11px; fill: ${ink}` }, label));
  };
  
  // header and the call's four steps
  text(10, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  text(W - 10, 18, `floor 0 · sealed ${s.sealed ?? '–'} · live ${s.live}`, `fill: ${MUTED}`, 'end');
  ['1 mount', '2 run', '3 commit', '4 unmount'].forEach((label, i) => {
    const on = i + 1 === s.phase;
    const x = 10 + i * 81;
    rect(x, 28, 75, 18, `fill: ${on ? TONE_SOFT : FIG}; stroke: ${on ? TONE : RULE}; stroke-width: ${on ? 1.5 : 1}`, 9);
    text(x + 37.5, 41, label, `fill: ${on ? TONE : MUTED}; font-weight: ${on ? 700 : 400}`, 'middle');
  });

  // ---- LayerFS ----
  text(10, 66, 'LayerFS', `font-size: 12px; font-weight: 700; fill: ${INK}`);
  text(62, 66, '· the Notebook’s pages', `fill: ${MUTED}`);
  rect(SRC.x, SRC.y, SRC.w, SRC.h, `fill: ${SURFACE}; stroke: ${MUTED}; stroke-width: 1.1; stroke-dasharray: 3 2`, 4);
  text(SRC_C.x, SRC.y + 14, 'build &', `fill: ${INK}; font-weight: 700`, 'middle');
  text(SRC_C.x, SRC.y + 27, 'still writing', `fill: ${MUTED}`, 'middle');

  // a sheet with a tab; f = how far its tab has flipped from live to sealed
  const sheet = (y0, f, n, arrivals, { gen, alpha = 1, empty = '' } = {}) => {
    const sealed = f >= 0.5;
    const color = sealed ? BLUE : ORANGE;
    const g = add(svg('g', { style: `opacity: ${alpha}` }));
    g.append(svg('rect', { x: PAGE_X, y: y0, width: PAGE_W, height: PAGE_H, rx: 4, style: `fill: ${mix(color, 12)}; stroke: ${color}; stroke-width: 1.6` }));
    const sy = Math.abs(Math.cos(Math.PI * f));
    const cy = y0 - TAB_H / 2;
    const tab = svg('g', { transform: `translate(0 ${cy}) scale(1 ${Math.max(0.02, sy)}) translate(0 ${-cy})` });
    tab.append(svg('path', { d: `M ${PAGE_X} ${y0} L ${PAGE_X} ${y0 - TAB_H + 4} Q ${PAGE_X} ${y0 - TAB_H} ${PAGE_X + 4} ${y0 - TAB_H} L ${PAGE_X + TAB_W - 4} ${y0 - TAB_H} Q ${PAGE_X + TAB_W} ${y0 - TAB_H} ${PAGE_X + TAB_W} ${y0 - TAB_H + 4} L ${PAGE_X + TAB_W} ${y0} Z`, style: `fill: ${color}` }));
    tab.append(svg('text', { x: PAGE_X + TAB_W / 2, y: y0 - 4, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${FIG}` }, `${sealed ? 'sealed' : 'live'} · ${gen}`));
    g.append(tab);
    if (!n && empty) g.append(svg('text', { x: PAGE_X + PAGE_W / 2, y: y0 + 32, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${MUTED}` }, empty));
    return { color, chips: n, arrivals };
  };
  const pageChips = (labels, n, arrivals, y0, color) => {
    for (let i = 0; i < n; i += 1) {
      const a = arrive(arrivals, i);
      if (a <= 0) continue;
      const to = slot(y0, i);
      const x = lerp(SRC.x, to.x, a);
      const y = lerp(SRC_C.y - CHIP_H / 2, to.y, a);
      chip(x, y, CHIP_W, labels[i], `fill: ${mix(color, 24)}; stroke: ${color}; stroke-width: 1.2`, Math.min(1, a * 3));
    }
  };

  // page 2 (new live page) drops in at the live slot; page 1 slides to the sealed slot
  const y1 = lerp(LIVE_Y, SEALED_Y, s.slide);
  if (s.p2 > 0) {
    const y2 = lerp(LIVE_Y - 18, LIVE_Y, s.p2);
    sheet(y2, 0, s.p2n, s.p2Arrive, { gen: 2, alpha: s.p2, empty: 'empty: nothing written yet' });
  }
  const p1 = sheet(y1, s.flip, s.p1, s.p1Arrive, { gen: 1 });
  pageChips(PAGE1, s.p1, s.p1Arrive, y1, p1.color);
  if (s.p2 > 0) pageChips(PAGE2, s.p2n, s.p2Arrive, lerp(LIVE_Y - 18, LIVE_Y, s.p2), ORANGE);
  if (s.reading) {
    rect(PAGE_X - 2, y1 - 2, PAGE_W + 4, PAGE_H + 4, `fill: none; stroke: ${INK}; stroke-width: 2.2; opacity: ${s.reading}`, 5);
    text(PAGE_X + PAGE_W, y1 - 4, 'the Commit reads it', `fill: ${INK}; font-weight: 600; opacity: ${s.reading}`, 'end');
  }
  // the badge: rows copied by the seal
  if (s.badge) {
    const g = add(svg('g', { style: `opacity: ${s.badge}` }));
    g.append(svg('text', { x: SRC_C.x, y: 172, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${MUTED}` }, 'the seal copied'));
    g.append(svg('text', { x: SRC_C.x, y: 194, 'text-anchor': 'middle', style: `font-size: 18px; font-weight: 700; fill: ${GREEN}` }, '0 rows'));
    g.append(svg('text', { x: SRC_C.x, y: 210, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${MUTED}` }, 'writes go on'));
  }

  // the ruler (chapter 2's): floor, sealed and live markers
  add(svg('line', { x1: 14, y1: RULER_Y, x2: 236, y2: RULER_Y, style: `stroke: ${MUTED}; stroke-width: 1.2` }));
  text(gx(0), RULER_Y + 13, 'Base', `fill: ${MUTED}; font-weight: 700`, 'middle');
  for (let g = 1; g <= 3; g += 1) {
    add(svg('line', { x1: gx(g), y1: RULER_Y - 4, x2: gx(g), y2: RULER_Y + 4, style: `stroke: ${MUTED}; stroke-width: 1.2` }));
    text(gx(g), RULER_Y + 13, String(g), `fill: ${INK}`, 'middle');
  }
  const marker = (x, label, color, alpha = 1) => {
    if (alpha <= 0) return;
    const grp = add(svg('g', { style: `opacity: ${alpha}` }));
    grp.append(svg('path', { d: `M ${x - 6} ${RULER_Y - 14} L ${x + 6} ${RULER_Y - 14} L ${x} ${RULER_Y - 3} Z`, style: `fill: ${color}` }));
    grp.append(svg('text', { x, y: RULER_Y - 18, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${color}` }, label));
  };
  marker(gx(0), 'floor', MUTED);
  marker(gx(1), 'sealed', BLUE, seg(s.flip, 0.4, 1));
  marker(lerp(gx(1), gx(2), ease(s.flip)), 'live', ORANGE);

  // ---- overlayfs + Docker ----
  add(svg('line', { x1: 10, y1: 290, x2: W - 10, y2: 290, style: `stroke: ${RULE}; stroke-width: 1` }));
  text(10, 308, 'overlayfs + Docker', `font-size: 12px; font-weight: 700; fill: ${RED}`);
  rect(UP.x, UP.y, UP.w, UP.h, `fill: ${SURFACE}; stroke: ${RED}; stroke-width: 1.4`, 4);
  text(UP.x + 6, UP.y + 13, 'upper directory: whole files', `fill: ${MUTED}`);
  chip(UP.x + 6, UP.y + 18, 170, 'big.txt · whole 24 MiB copy', `fill: ${mix(RED, 22)}; stroke: ${RED}; stroke-width: 1.2`);
  chip(UP.x + 180, UP.y + 18, 54, 'notes.md', `fill: ${mix(RED, 10)}; stroke: ${RED}; stroke-width: 1`);
  for (let i = 0; i < s.up; i += 1) {
    const a = arrive(s.upArrive, i);
    const to = upSlot(i);
    const x = lerp(SRC.x, to.x, a);
    const y = lerp(SRC_C.y, to.y, a);
    chip(x, y, to.w, UPPER[i], `fill: ${mix(RED, 10)}; stroke: ${RED}; stroke-width: 1`, Math.min(1, a * 3));
  }
  // the held writes, queued beside the upper; when Docker resumes they move in
  if (s.queue.length) {
    text(SRC_C.x, UP.y + 12, 'held', `fill: ${RED}; font-weight: 700; opacity: ${1 - s.queueLeave}`, 'middle');
    for (const j of s.queue) {
      const a = arrive(s.queueArrive, j);
      if (a <= 0) continue;
      const q = qSlot(j);
      const to = upSlot(3 + j);
      const x = lerp(lerp(SRC.x, q.x, a), to.x, s.queueLeave);
      const y = lerp(lerp(SRC_C.y + 20, q.y, a), to.y, s.queueLeave);
      const w = lerp(q.w, to.w, s.queueLeave);
      chip(x, y, w, UPPER[3 + j], `fill: ${FIG}; stroke: ${RED}; stroke-width: 1.2; stroke-dasharray: 3 2`, Math.min(1, a * 3), MUTED);
    }
  }
  // the tar: a red bar sweeping the upper directory
  if (s.tar > 0) {
    const w = UP.w * s.tar;
    rect(UP.x, UP.y, w, UP.h, `fill: ${RED}; opacity: 0.22`, 4);
    add(svg('line', { x1: UP.x + w, y1: UP.y - 3, x2: UP.x + w, y2: UP.y + UP.h + 3, style: `stroke: ${RED}; stroke-width: 2.5` }));
    text(UP.x, UP.y + UP.h + 15, `tar: ${fmt(BIG * s.tar)} of ≥ ${fmt(BIG)} B`, `fill: ${RED}; font-weight: 700`);
  } else if (s.plate) {
    rect(UP.x, UP.y + UP.h + 5, UP.w * s.plate, 12, `fill: ${RED}`, 2);
    text(UP.x + 6, UP.y + UP.h + 15, `+1 image layer: ≥ ${fmt(BIG)} B`, `fill: ${FIG}; font-weight: 700; opacity: ${s.plate}`);
  }
  // the pause sign
  if (s.pause) {
    const g = add(svg('g', { style: `opacity: ${s.pause}` }));
    g.append(svg('circle', { cx: 214, cy: 304, r: 10, style: `fill: ${RED}` }));
    g.append(svg('rect', { x: 209.5, y: 298, width: 3, height: 12, style: `fill: ${FIG}` }));
    g.append(svg('rect', { x: 215.5, y: 298, width: 3, height: 12, style: `fill: ${FIG}` }));
    g.append(svg('text', { x: W - 10, y: 308, 'text-anchor': 'end', style: `font-size: 11px; font-weight: 700; fill: ${RED}` }, 'container paused'));
  }

  // ---- the strip: call after call ----
  {
    const g = add(svg('g'));
    const t2 = (x, y, t, style, anchor = 'start') => g.append(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
    g.append(svg('line', { x1: 10, y1: STRIP_Y - 12, x2: W - 10, y2: STRIP_Y - 12, style: `stroke: ${RULE}; stroke-width: 1` }));
    t2(10, STRIP_Y + 4, `Copied at commit, ${s.calls > 1 ? `after ${fmt(s.calls)} calls` : 'this call'}`, `font-weight: 700; fill: ${INK}`);
    const BX = 100;
    const BW = 120;
    t2(10, STRIP_Y + 25, 'LayerFS seals', `fill: ${INK}; font-weight: 600`);
    g.append(svg('rect', { x: BX, y: STRIP_Y + 15, width: BW, height: 13, rx: 2, style: `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1` }));
    g.append(svg('rect', { x: BX, y: STRIP_Y + 15, width: 2, height: 13, style: `fill: ${GREEN}` }));
    t2(W - 10, STRIP_Y + 25, '0 B', `fill: ${GREEN}; font-weight: 700`, 'end');
    t2(10, STRIP_Y + 46, 'Docker’s tars', `fill: ${RED}; font-weight: 600`);
    g.append(svg('rect', { x: BX, y: STRIP_Y + 36, width: BW, height: 13, rx: 2, style: `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1` }));
    g.append(svg('rect', { x: BX, y: STRIP_Y + 36, width: Math.max(2, BW * s.archived / ARCHIVED), height: 13, rx: 2, style: `fill: ${RED}` }));
    t2(W - 10, STRIP_Y + 46, `${s.lower && s.archived ? '≥ ' : ''}${fmt(s.archived)} B`, `fill: ${RED}; font-weight: 700`, 'end');
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'One call commits while its build still writes. LayerFS flips the live page’s tab to sealed and lays an empty live page on top, copying no row, and the build’s writes keep landing; overlayfs with Docker pauses the container and sweeps a tar across the whole upper directory while the writes wait. A strip below adds up the bytes over chapter 1’s calls.' });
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
  const sRows = stat('rows LayerFS’s seals copied');
  const sTar = stat('bytes Docker’s commits tarred');
  const sHeld = stat('build writes held by the pause');
  const sCalls = stat('calls committed');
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
    sRows.textContent = '0';
    sTar.textContent = `${s.lower && s.archived ? '≥ ' : ''}${fmt(s.archived)}`;
    sHeld.textContent = String(held(s));
    sCalls.textContent = fmt(s.calls);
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

for (const img of document.querySelectorAll('img[data-live="flip"]')) mount(img);
