// The movable version of mount.svg: "One call mounts".
//
// Chapter 1 showed Bash calls one after another; this picture zooms into the start of one.
// The Base is the Branch's latest commit, 70,000 files, drawn as a big grey tree: one small
// root record on top, the inode table under it (1 root page, 6 to 22 branch pages, 701 to
// 1,401 leaf pages for 70,001 serials at LayerFS's 50 to 100 rows a leaf and 64 to 127
// children a branch), the files below. Mount is two moves: copy an empty Notebook from a
// template the daemon built at start, and point the Workspace at the root. Nothing is
// scanned or copied. Then the call's first command, cat README.md, looks through the empty
// Notebook (three seeks, no row) and the Base reads one path of pages on demand: the inode
// table to /'s row, /'s one page of names, and the inode table again for README.md's row,
// which in the story sits in the leaf just read, so those visits are served from the cache.
// The pages fetched stay in the daemon's shared cache (64 MiB by default). Last, for
// contrast, what overlayfs's mount needs ready at call 130 of chapter 1's story: 128 lower
// directories on local disk (layerfs-overlay-stack.py --model).
//
// Facts: LayerFS 2.0 at 8676948f10. Template copy: layerfs-overlay database/startup.rs
// copy_template, store-service overlay/workspaces.rs and owner.rs; one root acquisition,
// nothing listed: layerfs-workspace base/view.rs BaseView::open; demand reads and the
// shared CanonicalCache: base/client.rs, base/cache.rs, daemon install_types.rs (64 MiB).
// Page counts: math-zen/tools/figures/the-workspace-view-in-layerfs.py --model.
//
// Colours, shared by the six Overlay chapters: orange = the live page; green = shared,
// nothing copied (the cache); grey on the surface colour = the Base; the Overlay tone = the
// Workspace's own move (the bind); ink = a read; red = overlayfs.
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 60 ms per character of its text (at least 4 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture (the last step)
// stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 398;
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
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';
const SURFACE = 'var(--color-surface)';
const FIGURE = 'var(--color-figure)';

// Geometry (the still, mount.svg, uses the same numbers)
const TEMPLATE = { x: 10, y: 56, w: 128, h: 36 };
const CMD = { x: 150, y: 58, w: 180, h: 28 };
const SHEET = { x: 10, y: 102, w: 320, h: 40 };
const BAND = { y: 150, h: 156 };
const RR = { x: 176, y: 172, w: 48, h: 18 };            // the root record
const IR = { x: 186, y: 202, w: 28, h: 13 };            // inode table root page
const NAMES = { x: 18, y: 198, w: 72, h: 16 };          // the one page of names of /
const BR = { y: 228, w: 20, h: 12, x: (i) => 40 + i * 34, n: 9, gap: 5 };   // branch pages; i = 5 is "…"
const LF = { y: 250, w: 3.6, h: 10, x: (k) => 18 + k * 5.8, n: 53 };          // leaf pages
const FRINGE = { y: 264, h: 6 };
const CACHE = { y: 313, h: 31, slot: (i) => 222 + i * 21, s: 15 };
const STRIP = { y: 352, bx: 124, bw: 156 };
const BIND_X = 190;
const LOOK_X = 210;
const PHASES = ['1 mount', '2 run', '3 commit', '4 unmount'];
const OV_LOWERS = 128;   // call 130's mount in chapter 1's model
const OV_LAYERS = 129;

const STATES = [
  { title: 'A Bash call is about to start', phases: [], anim: null, fetched: 0, visits: 0,
    say: 'The Branch’s latest commit is a tree of 70,000 files, stored once and shared. A new call needs its own view of it. Press Play or Step.' },
  { title: 'Mount, part one: copy the template', phases: [0], anim: 'copy', sheet: true, fetched: 0, visits: 0,
    say: 'Mount, part one: copy an empty Notebook from a template the daemon made when it started. One small file, the same whatever the tree’s size.' },
  { title: 'Mount, part two: point at the root', phases: [0], anim: 'bind', sheet: true, bind: true, fetched: 1, visits: 0,
    say: 'Mount, part two: point the Workspace at the latest commit’s root. LayerFS reads that one small record and checks it; nothing under it is listed.' },
  { title: 'The view is ready', phases: [0], anim: 'ready', sheet: true, bind: true, ready: true, fetched: 1, visits: 0,
    say: 'The view is ready: all 70,000 files are visible and not one was touched. A tree of 70 files or 7 million takes the same two moves.' },
  { title: 'Run: cat README.md', phases: [1], anim: 'look', sheet: true, bind: true, look: true, fetched: 1, visits: 0,
    say: 'The call’s first command, cat README.md, looks through the Notebook first. It is empty: three quick seeks, no row, so the look goes on to the Base.' },
  { title: 'Run: the Base reads on demand', phases: [1], anim: 'walk', sheet: true, bind: true, look: true, walk: true, fetched: 5, visits: 7,
    say: 'The Base reads one path: the inode table down to /’s row, then /’s one page of names. README.md’s own row is in the leaf just read, already cached.' },
  { title: 'Run: the pages stay in the cache', phases: [1], anim: 'cache', sheet: true, bind: true, look: true, walk: true, cacheHot: true, fetched: 5, visits: 7,
    say: 'Five objects came from the Store, out of a tree of 70,000 files. They stay in the daemon’s 64 MiB shared cache, where the next call finds them.' },
  { title: 'Compare: what each mount needs ready', phases: [1], anim: 'strip', sheet: true, bind: true, look: true, walk: true, strip: true, fetched: 5, visits: 7,
    say: 'On overlayfs, call 130’s mount stands on 128 lower directories that must already sit on local disk, and the same lookup checks 129 layers.' },
];

// ---------- drawing ----------
const T = (stage, x, y, text, style, anchor = 'start') => {
  const node = svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; fill: ${MUTED}; ${style ?? ''}` }, text);
  stage.append(node);
  return node;
};
const R = (stage, r, style, rx = 3) => {
  const node = svg('rect', { x: r.x, y: r.y, width: r.w, height: r.h, rx, style });
  stage.append(node);
  return node;
};
const halo = `paint-order: stroke; stroke: ${FIGURE}; stroke-width: 4px; stroke-linejoin: round`;

function arrow(stage, x1, y1, x2, y2, colour, width = 2, dash = '') {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 3) return;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  stage.append(svg('line', { x1, y1, x2: x2 - ux * 4, y2: y2 - uy * 4, style: `stroke: ${colour}; stroke-width: ${width}${dash ? `; stroke-dasharray: ${dash}` : ''}` }));
  const px = -uy * 4;
  const py = ux * 4;
  stage.append(svg('path', { d: `M${x2 - ux * 7 + px} ${y2 - uy * 7 + py} L${x2} ${y2} L${x2 - ux * 7 - px} ${y2 - uy * 7 - py} Z`, style: `fill: ${colour}; stroke: none` }));
}

function phases(stage, active) {
  PHASES.forEach((name, j) => {
    const x = 10 + j * 82;
    const on = active.includes(j);
    stage.append(svg('rect', { x, y: 25, width: 74, height: 20, rx: 10, style: `fill: ${on ? TONE_SOFT : 'none'}; stroke: ${on ? TONE : RULE}; stroke-width: ${on ? 1.6 : 1}` }));
    T(stage, x + 37, 39, name, `fill: ${on ? TONE : MUTED}${on ? '; font-weight: 600' : ''}`, 'middle');
    if (j < 3) T(stage, x + 78, 39, '›', '', 'middle');
  });
}

// the Base: a big grey tree. hot: {rr, ir, b0, l0, names} -> 'read' | 'cached'
function base(stage, hot, count) {
  R(stage, { x: 10, y: BAND.y, w: 320, h: BAND.h }, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1.2`, 6);
  const line = (x1, y1, x2, y2) => stage.append(svg('line', { x1, y1, x2, y2, style: `stroke: ${RULE}; stroke-width: 1.1` }));
  // edges
  line(RR.x + RR.w / 2, RR.y + RR.h, IR.x + IR.w / 2, IR.y);
  for (let i = 0; i < BR.n; i += 1) {
    if (i === BR.gap) continue;
    line(IR.x + IR.w / 2, IR.y + IR.h, BR.x(i) + BR.w / 2, BR.y);
  }
  const perBranch = LF.n / BR.n;
  for (let i = 0; i < BR.n; i += 1) {
    if (i === BR.gap) continue;
    const a = Math.round(i * perBranch);
    const b = Math.round((i + 1) * perBranch) - 1;
    for (const k of [a, b]) line(BR.x(i) + BR.w / 2, BR.y + BR.h, LF.x(k) + LF.w / 2, LF.y);
  }
  line(NAMES.x + 10, NAMES.y + NAMES.h, LF.x(0) + LF.w / 2, LF.y);   // serial 1's row names /'s tree
  // the files: a dense fringe under the leaves
  for (let k = 0; k < 78; k += 1) {
    const x = 19 + k * 3.95;
    stage.append(svg('line', { x1: x, y1: FRINGE.y, x2: x, y2: FRINGE.y + FRINGE.h, style: `stroke: ${mix('var(--color-muted)', 45)}; stroke-width: 1` }));
  }
  const look = (key) => {
    const h = hot[key];
    if (h === 'read') return `fill: ${mix(GREEN, 16)}; stroke: ${INK}; stroke-width: 2.2`;
    if (h === 'cached') return `fill: ${mix(GREEN, 16)}; stroke: ${GREEN}; stroke-width: 2.2`;
    return `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1.1`;
  };
  // pages
  R(stage, RR, look('rr'), 9);
  T(stage, RR.x + RR.w / 2, RR.y + 13, 'root', `font-weight: 600; fill: ${INK}`, 'middle');
  R(stage, IR, look('ir'), 2);
  for (let i = 0; i < BR.n; i += 1) {
    if (i === BR.gap) { T(stage, BR.x(i) + BR.w / 2, BR.y + 10, '…', '', 'middle'); continue; }
    R(stage, { x: BR.x(i), y: BR.y, w: BR.w, h: BR.h }, i === 0 ? look('b0') : `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1.1`, 2);
  }
  for (let k = 0; k < LF.n; k += 1) {
    R(stage, { x: LF.x(k), y: LF.y, w: LF.w, h: LF.h }, k === 0 ? look('l0') : `fill: ${mix('var(--color-muted)', 30)}; stroke: none`, 1);
  }
  R(stage, NAMES, look('names'), 2);
  T(stage, NAMES.x + NAMES.w / 2, NAMES.y + 12, 'names of /', `fill: ${INK}`, 'middle');
  T(stage, 236, IR.y + 10, 'inode table', '');
  T(stage, 18, 300, `Base · latest commit · ${count}`, `font-weight: 600; font-size: 11.5px; fill: ${INK}`);
  T(stage, 322, 300, 'read-only', '', 'end');
}

function sheet(stage, r, { opacity = 1, label = true, note = '', body = 'empty' } = {}) {
  const c = 10;
  const { x, y, w, h } = r;
  const g = svg('g', { opacity });
  g.append(svg('path', { d: `M${x} ${y} H${x + w} V${y + h - c} L${x + w - c} ${y + h} H${x} Z`, style: `fill: ${mix(ORANGE, 12)}; stroke: ${ORANGE}; stroke-width: 1.8` }));
  g.append(svg('path', { d: `M${x + w} ${y + h - c} H${x + w - c} V${y + h} Z`, style: `fill: ${ORANGE}; fill-opacity: 0.25; stroke: ${ORANGE}; stroke-width: 1` }));
  if (label) {
    T(g, x + 8, y + 15, 'Notebook · live page', `font-weight: 600; font-size: 11.5px; fill: ${INK}`);
    T(g, x + 8, y + 31, body, '');
    if (note) T(g, x + w - 8, y + 15, note, '', 'end');
  }
  stage.append(g);
}

function ghost(stage, r, text) {
  R(stage, r, `fill: none; stroke: ${RULE}; stroke-width: 1.2; stroke-dasharray: 4 3`, 6);
  T(stage, r.x + r.w / 2, r.y + r.h / 2 + 4, text, '', 'middle');
}

function cache(stage, filled, hot) {
  R(stage, { x: 10, y: CACHE.y, w: 320, h: CACHE.h }, `fill: ${hot ? mix(GREEN, 10) : 'none'}; stroke: ${GREEN}; stroke-width: ${hot ? 2 : 1.2}`, 6);
  T(stage, 18, CACHE.y + 13, 'shared cache · 64 MiB', `font-weight: 600; fill: ${INK}`);
  T(stage, 18, CACHE.y + 27, 'every Workspace on the daemon', '');
  for (let i = 0; i < 5; i += 1) {
    const on = i < filled;
    R(stage, { x: CACHE.slot(i), y: CACHE.y + 8, w: CACHE.s, h: CACHE.s }, `fill: ${on ? mix(GREEN, 35) : FIGURE}; stroke: ${on ? GREEN : RULE}; stroke-width: 1.2${on ? '' : '; stroke-dasharray: 3 2'}`, 2);
  }
}

function strip(stage, opacity) {
  const g = svg('g', { opacity });
  const { y, bx, bw } = STRIP;
  g.append(svg('line', { x1: 10, y1: y - 4, x2: W - 10, y2: y - 4, style: `stroke: ${RULE}; stroke-width: 1` }));
  T(g, 10, y + 10, 'What the mount needs ready', `font-weight: 600; font-size: 11.5px; fill: ${INK}`);
  T(g, 10, y + 27, 'overlayfs, call 130', `font-weight: 600; fill: ${RED}`);
  const u = bw / OV_LOWERS;
  for (let k = 0; k < OV_LOWERS; k += 1) {
    g.append(svg('rect', { x: bx + k * u, y: y + 18, width: Math.max(0.7, u - 0.45), height: 11, style: `fill: ${RED}; stroke: none` }));
  }
  T(g, bx + bw + 6, y + 27, `${OV_LOWERS} dirs`, `font-weight: 600; fill: ${RED}`);
  T(g, 10, y + 42, 'LayerFS', `font-weight: 600; fill: ${TONE}`);
  g.append(svg('rect', { x: bx, y: y + 33, width: 3, height: 11, style: `fill: ${ORANGE}; stroke: none` }));
  g.append(svg('rect', { x: bx + 5, y: y + 33, width: 3, height: 11, style: `fill: ${MUTED}; stroke: none` }));
  T(g, bx + 14, y + 42, 'a template copy and one root', `fill: ${TONE}; font-weight: 600`);
  stage.append(g);
}

// the walk of cat README.md through the Base: [from, to, key reached]
const centre = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const WALK = [
  [[RR.x + RR.w / 2, RR.y + RR.h], [IR.x + IR.w / 2, IR.y], 'ir'],
  [[IR.x + IR.w / 2, IR.y + IR.h], [BR.x(0) + BR.w / 2, BR.y], 'b0'],
  [[BR.x(0) + BR.w / 2, BR.y + BR.h], [LF.x(0) + LF.w / 2, LF.y], 'l0'],
  [[LF.x(0) + LF.w / 2 + 3, LF.y], [NAMES.x + 26, NAMES.y + NAMES.h], 'names'],
];

// one frame of state s at progress q (0 = start of its motion, 1 = still)
function frame(stage, s, q) {
  stage.replaceChildren();
  const e = ease(q);
  T(stage, 10, 17, s.title, `font-size: 13px; font-weight: 700; fill: ${TONE}`);
  phases(stage, s.phases);

  // the template, always there once the daemon runs
  R(stage, TEMPLATE, `fill: ${FIGURE}; stroke: ${MUTED}; stroke-width: 1.2; stroke-dasharray: 4 2`, 5);
  T(stage, TEMPLATE.x + 8, TEMPLATE.y + 15, 'template', `font-weight: 600; fill: ${INK}`);
  T(stage, TEMPLATE.x + 8, TEMPLATE.y + 29, 'empty Notebook file', '');

  // which Base pages are lit
  const hot = {};
  if (s.bind && (s.anim !== 'bind' || q >= 0.7)) hot.rr = 'read';
  let walked = 0;
  let revisit = false;
  if (s.walk) {
    const p = s.anim === 'walk' ? q : 1;
    walked = Math.min(WALK.length, Math.floor(p / 0.2));
    revisit = p >= 0.88;
    for (let i = 0; i < walked; i += 1) hot[WALK[i][2]] = 'read';
    if (revisit) { hot.ir = 'cached'; hot.b0 = 'cached'; hot.l0 = 'cached'; }
  }
  let count = '70,000 files';
  if (s.anim === 'ready' && q < 1) {
    const sizes = ['70 files', '7,000 files', '70,000 files', '7,000,000 files', '70,000 files'];
    count = sizes[Math.min(sizes.length - 1, Math.floor(q * sizes.length))];
  }
  base(stage, hot, count);

  // the Notebook sheet
  if (!s.sheet) ghost(stage, SHEET, 'no Notebook yet: nothing mounted');
  else if (s.anim === 'copy' && q < 1) {
    ghost(stage, SHEET, '');
    const r = { x: lerp(TEMPLATE.x, SHEET.x, e), y: lerp(TEMPLATE.y, SHEET.y, e), w: lerp(TEMPLATE.w, SHEET.w, e), h: lerp(TEMPLATE.h, SHEET.h, e) };
    sheet(stage, r, { opacity: 0.35 + 0.65 * e, label: q > 0.8 });
  } else {
    let body = 'empty';
    if (s.ready) body = 'empty · the view is ready ✓';
    if (s.look) body = 'empty';
    sheet(stage, SHEET, { note: s.look ? '' : 'copied from the template', body });
  }

  // the bind: the Workspace points at the root
  if (s.bind) {
    const p = s.anim === 'bind' ? clamp(q / 0.7) : 1;
    const y1 = SHEET.y + SHEET.h;
    arrow(stage, BIND_X, y1, BIND_X, lerp(y1, RR.y, ease(p)), TONE, 2.2);
    if (p >= 1) T(stage, BIND_X - 6, 165, 'bound to this root', `fill: ${TONE}; font-weight: 600; ${halo}`, 'end');
  }
  if (s.anim === 'bind' && q >= 0.7) T(stage, RR.x + RR.w + 8, RR.y + 13, 'one small record', `fill: ${INK}; ${halo}`);

  // the look: the command, through the empty sheet, to the Base's root
  if (s.look) {
    const g = svg('g', { opacity: s.anim === 'look' ? clamp(q * 3) : 1 });
    R(g, CMD, `fill: ${FIGURE}; stroke: ${INK}; stroke-width: 1.4`, 5);
    T(g, CMD.x + 10, CMD.y + 18, '$ cat README.md', `font-family: var(--font-mono, monospace); font-size: 11.5px; font-weight: 600; fill: ${INK}`);
    stage.append(g);
    const p = s.anim === 'look' ? clamp((q - 0.2) / 0.8) : 1;
    const y0 = CMD.y + CMD.h;
    arrow(stage, LOOK_X, y0, LOOK_X, lerp(y0, RR.y, ease(p)), INK, 2);
    if (p > 0.35) {
      const n = { x: LOOK_X - 116, y: SHEET.y + 19, w: 108, h: 17 };
      R(stage, n, `fill: ${FIGURE}; stroke: ${INK}; stroke-width: 1.2; stroke-dasharray: 2 2`, 3);
      T(stage, n.x + n.w / 2, n.y + 12, 'no row · 3 seeks', `fill: ${INK}; font-weight: 600`, 'middle');
    }
  }

  // the walk down the Base
  if (s.walk) {
    const p = s.anim === 'walk' ? q : 1;
    WALK.forEach(([a, b], i) => {
      const t = clamp((p - i * 0.2) / 0.2);
      if (t <= 0) return;
      arrow(stage, a[0], a[1], lerp(a[0], b[0], ease(t)), lerp(a[1], b[1], ease(t)), INK, 1.8);
    });
    if (revisit) {
      const g = svg('g', { opacity: s.anim === 'walk' ? clamp((p - 0.88) / 0.12) : 1 });
      T(g, NAMES.x, NAMES.y - 6, 'README.md = serial 7', `fill: ${INK}; font-weight: 600; ${halo}`);
      T(g, 18, 287, 'its row: the same 3 pages again, from the cache', `fill: ${GREEN}; font-weight: 600`);
      stage.append(g);
    }
  }

  // the shared cache
  let filled = 0;
  if (hot.rr) filled = 1;
  if (s.walk) filled = 1 + walked;
  cache(stage, filled, s.cacheHot || s.strip);
  if (s.anim === 'walk' && q < 1) {
    // a fetched page flies down into its slot
    for (let i = 0; i < walked; i += 1) {
      const t = clamp((q - (i + 1) * 0.2) / 0.12);
      if (t <= 0 || t >= 1) continue;
      const [x0, y0] = centre(i === 0 ? IR : i === 1 ? { x: BR.x(0), y: BR.y, w: BR.w, h: BR.h } : i === 2 ? { x: LF.x(0), y: LF.y, w: LF.w, h: LF.h } : NAMES);
      const x1 = CACHE.slot(i + 1) + CACHE.s / 2;
      const y1 = CACHE.y + 8 + CACHE.s / 2;
      stage.append(svg('rect', { x: lerp(x0, x1, ease(t)) - 6, y: lerp(y0, y1, ease(t)) - 6, width: 12, height: 12, rx: 2, style: `fill: ${mix(GREEN, 35)}; stroke: ${GREEN}; stroke-width: 1.2` }));
    }
  }
  if (s.strip) strip(stage, s.anim === 'strip' ? e : 1);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'One Bash call mounts its Workspace: an empty Notebook is copied from a template and pointed at the root of a 70,000-file Base; nothing is scanned or copied. The first lookup reads one path of pages, which stay in the shared cache.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [look, text] of [['live', 'Notebook (live page)'], ['base', 'Base page'], ['read', 'read'], ['cache', 'in the shared cache'], ['bind', 'the Workspace’s pointer']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = {
      live: `height: 9px; border: 1.4px solid ${ORANGE}; background: ${mix(ORANGE, 12)}`,
      base: `height: 9px; border: 1.2px solid ${MUTED}; background: ${FIGURE}`,
      read: `border-top: 2px solid ${INK}`,
      cache: `height: 9px; border: 1.4px solid ${GREEN}; background: ${mix(GREEN, 35)}`,
      bind: `border-top: 2px solid ${TONE}`,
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
  const sScanned = stat('Files scanned');
  const sCopied = stat('Tree bytes copied');
  const sFetched = stat('Store fetches');
  const sVisits = stat('Page visits');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let playing = false;
  let timer = 0;
  let raf = 0;
  const length = (s) => (s.anim === 'walk' ? 3200 : s.anim === 'ready' ? 1600 : s.anim === 'look' ? 1300 : 1000);

  function paint(q) {
    const s = STATES[at];
    const prev = STATES[Math.max(0, at - 1)];
    frame(stage, s, q);
    sScanned.textContent = '0';
    sCopied.textContent = '0';
    let fetched = s.fetched;
    let visits = s.visits;
    if (q < 1 && s.anim === 'bind') fetched = q >= 0.7 ? s.fetched : prev.fetched;
    if (q < 1 && s.anim === 'walk') {
      const walked = Math.min(4, Math.floor(q / 0.2));
      fetched = 1 + walked;
      visits = walked + (q >= 0.88 ? 3 : 0);
    }
    sFetched.textContent = String(fetched);
    sVisits.textContent = String(visits);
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

for (const img of document.querySelectorAll('img[data-live="mount"]')) mount(img);
