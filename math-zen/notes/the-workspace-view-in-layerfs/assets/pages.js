// The movable version of pages.svg: "Pages: live, sealed and the floor".
//
// Every Notebook row carries a generation number. Three numbers in the Workspace's memory
// decide which rows count: live (new rows go here), sealed (the page a running Commit
// reads) and the floor (generations at or below it are left to the Base). The picture
// draws them as three markers on a ruler of generations, over the Notebook's rows: one
// line per key (a name in /, or a file's serial), one column per generation, so the rows
// of one key sit side by side, oldest to newest, as in the B-tree. The tinted band is the
// view: every generation above the floor up to live. It is never more than two columns
// wide:
//   seal     the live marker moves on and a fresh empty page starts; no row is copied
//            (LayerFS 2.0, layerfs-overlay src/lifetime/generation.rs, capture)
//   refused  a second seal while one page is sealed (CaptureInFlight, same file), or
//            while a failed Commit's page is folded back (composition.rs)
//   install  the floor rises to exactly the sealed number and that page drops out of the
//            view; maintenance deletes its rows later (install_merged, RETIRE)
// Start: live 1, floor 0, nothing sealed (src/lifetime/workspace.rs).
//
// The story is chapter 2's call: one command edits big.txt, runs mv src lib and
// rm -r build and creates notes.md; the Commit seals while a background process keeps
// appending to notes.md; the Workspace then commits again and again. Not drawn: the rows
// rm -r build leaves for its 100 files and for build/ itself.
//
// The strip at the bottom is overlayfs after as many commits, each kept as one more lower
// layer (a plate), as in chapter 1 (math-zen/tools/figures/layerfs-overlay-stack.py
// --model): H commits make H + 1 plates; Docker refuses a mount over more than 128.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript pages.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 384;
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

// overlayfs (layerfs-overlay-stack.py --model): one plate per commit on the repository's
const DOCKER = 128;           // moby overlay2 maxDepth: lower layers per mount
const FF_END = 128;           // commits installed when the fast-forward stops
const SCALE = 140;            // the strip's bar spans 0..140 plates

// Geometry. Column g (a generation) has its centre at colX(g, w), w = the first column
// shown; the Base column sits where generation w - 1 would.
const LABEL_X = 10;
const BASE_X = 114;           // Base column centre
const COL0 = 134;             // left edge of the first generation column
const COL_W = 40;
const COLS = 5;
const RIGHT = COL0 + COLS * COL_W;   // 334
const CHIP_W = 38;
const RULER_Y = 60;
const GRID_TOP = 78;
const GRID_BOT = 248;
const colX = (g, w) => COL0 + (g - w) * COL_W + COL_W / 2;

const LINES = [
  { id: 'build', label: 'build', y: 106 },
  { id: 'lib', label: 'lib', y: 126 },
  { id: 'nname', label: 'notes.md', y: 146 },
  { id: 'src', label: 'src', y: 166 },
  { id: 'root', label: '/  (1)', y: 200 },
  { id: 'big', label: 'big.txt  (9)', y: 220 },
  { id: 'nfile', label: 'notes.md', y: 240 },
];
const LINE = Object.fromEntries(LINES.map((l) => [l.id, l]));
const BASE0 = ['build', 'src', 'root', 'big'];                     // what commit 0 holds
const BASE1 = ['lib', 'nname', 'root', 'big', 'nfile'];            // after commit 1

const WRITES = [
  ['big', 'edit', 'row'], ['lib', '→2', 'row'], ['src', '×', 'white'], ['build', '×', 'white'],
  ['nname', '70,002', 'row'], ['root', 'dir', 'row'], ['nfile', 'new', 'row'],
];

function fresh() {
  return {
    head: 'A Workspace’s Notebook', floor: 0, sealed: null, live: 1, w: 1,
    fG: 0, sG: null, sA: 0, lG: 1,            // marker positions (continuous) and sealed alpha
    chips: [], base: 0, baseHas: BASE0, baseFlash: 0, commits: 0, plates: 1,
    copied: 0, look: 0, refuse: 0, status: null, ff: null,
  };
}
const chip = (line, gen, text, kind, a = 1) => ({ line, gen, text, kind, a, retired: 0 });
const pages = (s) => 1 + (s.sealed != null ? 1 : 0);

const seal = (s, t, gen) => {
  s.sG = gen; s.sA = ease(seg(t, 0, 0.4));
  s.lG = lerp(gen, gen + 1, ease(t));
  if (t >= 0.5) { s.sealed = gen; s.live = gen + 1; }
};
const install = (s, t, gen) => {
  s.fG = lerp(gen - 1, gen, ease(seg(t, 0, 0.6)));
  if (t >= 0.6) {
    s.floor = gen; s.sealed = null; s.sG = null; s.sA = 0;
    for (const c of s.chips) if (c.gen <= gen) c.retired = 1;
    s.commits = gen; s.plates = gen + 1;
  } else {
    s.sA = 1 - seg(t, 0.3, 0.6);
  }
};

// one step = { head, say, dur, apply(state, t) }
const STEPS = [
  { say: 'Every Notebook row carries a generation number. Three markers on this ruler decide which rows a lookup sees. Press Play or Step.',
    dur: 0, apply() {} },
  { head: 'The command writes',
    say: 'The command writes: the edit, mv src lib, rm -r build, a new notes.md. Every row lands on the live page, generation 1.',
    dur: 2400, apply(s, t) {
      WRITES.forEach(([line, text, kind], j) => {
        const a = seg(t, j / WRITES.length, (j + 1) / WRITES.length);
        if (a > 0) s.chips.push(chip(line, 1, text, kind, ease(a)));
      });
    } },
  { head: 'Commit: seal page 1',
    say: 'The Commit seals page 1: the live marker moves on to 2. Not one row is copied; page 1 is frozen for the Commit to read.',
    dur: 1600, apply(s, t) { seal(s, t, 1); s.status = { text: 'rows copied by the seal: 0', color: GREEN }; } },
  { head: 'Writes go on',
    say: 'A background process keeps appending to notes.md while the Commit runs. Its row lands on the fresh live page 2.',
    dur: 1200, apply(s, t) { s.chips.push(chip('nfile', 2, 'size', 'row', ease(t))); } },
  { head: 'A lookup',
    say: 'A lookup reads one line, from live down to the floor: at most two cells. For big.txt the sealed row answers; the Base is not asked.',
    dur: 1400, apply(s, t) { s.look = t; s.status = { text: 'stat lib/big.txt: two cells read, the sealed row wins', color: INK }; } },
  { head: 'A second seal?',
    say: 'A second Commit asks to seal page 2 now. Refused: page 1 is still sealed, and only one page may be sealed at a time.',
    dur: 900, apply(s, t) { s.refuse = ease(t); } },
  { head: 'Commit 1: install',
    say: 'Commit 1 is installed: the floor rises to 1. Page 1’s rows drop out of view, because the new Base already holds what they said.',
    dur: 2000, apply(s, t) {
      install(s, t, 1);
      if (t >= 0.6) { s.base = 1; s.baseHas = BASE1; s.baseFlash = 1 - seg(t, 0.6, 1); }
    } },
  { head: 'Maintenance',
    say: 'Maintenance deletes the old rows later, a page at a time. No lookup reaches them anyway: every seek stops above the floor.',
    dur: 1400, apply(s, t) {
      for (const c of s.chips) if (c.retired) c.a = 1 - ease(t);
      if (t >= 1) s.chips = s.chips.filter((c) => !c.retired);
      s.status = { text: 'every seek: generation > floor', color: MUTED };
    } },
  { head: 'Commit 2: seal',
    say: 'Now the second Commit seals page 2, and live moves on to 3. Again the view holds two pages, sealed and live, over the Base.',
    dur: 1600, apply(s, t) { seal(s, t, 2); } },
  { head: 'Commit 2: install',
    say: 'Commit 2 is installed and the floor rises to 2. overlayfs, keeping every commit as a plate, would stand on 3 plates by now.',
    dur: 1800, apply(s, t) {
      install(s, t, 2);
      if (t >= 0.6) { s.base = 2; s.baseFlash = 1 - seg(t, 0.6, 1); }
      if (t >= 1) s.chips = s.chips.filter((c) => !c.retired || c.gen === 2);
    } },
  { head: 'Commit after commit',
    say: 'A long call can commit again and again: the three markers march right together. Never more than two pages; overlayfs gains a plate each time.',
    dur: 7000, apply(s, t) {
      const p = t * (FF_END - 2);
      const k = Math.floor(p + 1e-9);
      s.ff = p;
      s.w = 1 + p;
      s.fG = 2 + p; s.lG = 3 + p;
      s.floor = 2 + k; s.live = 3 + k; s.base = 2 + k;
      s.commits = 2 + k; s.plates = 3 + k;
      s.chips = [];
    } },
  { head: 'Commit 129: seal',
    say: 'Commit 129 seals: floor 128, sealed 129, live 130. Two pages and the Base. After as many commits overlayfs needs 129 plates, and Docker refuses.',
    dur: 1600, apply(s, t) {
      s.chips = [chip('nfile', FF_END, 'size', 'row'), chip('nfile', FF_END + 1, 'size', 'row')];
      s.chips[0].retired = 1;
      seal(s, t, FF_END + 1);
      s.chips.push(chip('nfile', FF_END + 2, 'size', 'row', seg(t, 0.6, 1)));
      s.over = ease(t);
    } },
];

// the state after step k at progress t
function stateAt(k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    Object.assign(s, { look: 0, refuse: 0, status: null, baseFlash: 0, ff: null, over: 0 });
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
  const X = (g) => colX(g, s.w);
  const visible = (g) => { const x = X(g); return clamp(Math.min((x - (COL0 + 6)) / 16, (RIGHT - 6 - x) / 16)); };

  // header
  text(LABEL_X, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  text(W - 6, 18, `floor ${s.floor} · sealed ${s.sealed ?? '–'} · live ${s.live}`, `fill: ${MUTED}`, 'end');

  // the band (the view) and the floor's veil
  const bandL = Math.max(COL0, X(s.fG) + COL_W / 2);
  const bandR = Math.min(RIGHT, X(s.lG) + COL_W / 2);
  rect(BASE_X - 20, GRID_TOP, bandL - (BASE_X - 20), GRID_BOT - GRID_TOP + 6, `fill: ${mix(MUTED, 7)}`, 2);
  rect(bandL, GRID_TOP, Math.max(0, bandR - bandL), GRID_BOT - GRID_TOP + 6, `fill: ${TONE_SOFT}; stroke: ${TONE}; stroke-width: 1.2`, 3);
  const inView = text((bandL + bandR) / 2, GRID_TOP + 12, 'in view', `fill: ${TONE}; font-weight: 700`, 'middle');
  if (bandR - bandL < 46) { inView.setAttribute('textLength', Math.max(0, bandR - bandL - 5)); inView.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
  if (bandL - (BASE_X - 20) >= 110) text(bandL - 6, GRID_TOP + 12, 'under the floor', `fill: ${MUTED}`, 'end');

  // the ruler
  add(svg('line', { x1: BASE_X - 20, y1: RULER_Y, x2: RIGHT, y2: RULER_Y, style: `stroke: ${MUTED}; stroke-width: 1.2` }));
  text(BASE_X, 73, 'Base', `fill: ${MUTED}; font-weight: 700`, 'middle');
  for (let g = Math.floor(s.w); g <= Math.ceil(s.w) + COLS; g += 1) {
    const a = visible(g);
    if (a <= 0) continue;
    const x = X(g);
    add(svg('line', { x1: x, y1: RULER_Y - 4, x2: x, y2: RULER_Y + 4, style: `stroke: ${MUTED}; stroke-width: 1.2; opacity: ${a}` }));
    text(x, 73, fmt(g), `fill: ${INK}; opacity: ${a}`, 'middle');
  }
  // the markers
  const marker = (g, label, color, alpha = 1, red = 0) => {
    if (alpha <= 0) return;
    const x = g <= s.w - 1 ? BASE_X : X(g);
    const grp = add(svg('g', { style: `opacity: ${alpha}` }));
    grp.append(svg('path', { d: `M ${x - 7} ${RULER_Y - 15} L ${x + 7} ${RULER_Y - 15} L ${x} ${RULER_Y - 3} Z`, style: `fill: ${color}; stroke: ${red ? RED : 'none'}; stroke-width: 2` }));
    grp.append(svg('text', { x, y: RULER_Y - 20, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${color}` }, label));
  };
  marker(s.fG, 'floor', MUTED);
  if (s.sG != null) marker(s.sG, 'sealed', BLUE, s.sA);
  marker(s.lG, 'live', ORANGE, 1, s.refuse);

  // the lines (keys) and their group headers
  text(LABEL_X, 93, 'names in /', `fill: ${MUTED}; font-style: italic`);
  text(LABEL_X, 187, 'files, by serial', `fill: ${MUTED}; font-style: italic`);
  for (const l of LINES) {
    text(LABEL_X, l.y + 4, l.label, `fill: ${INK}`);
    add(svg('line', { x1: BASE_X - 20, y1: l.y, x2: RIGHT, y2: l.y, style: `stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 2 3` }));
  }
  // the Base column
  for (const l of LINES) {
    const has = s.baseHas.includes(l.id);
    const fill = s.baseFlash ? mix(GREEN, 18 * s.baseFlash + 4) : SURFACE;
    rect(BASE_X - CHIP_W / 2, l.y - 9, CHIP_W, 17, `fill: ${has ? fill : 'none'}; stroke: ${has ? RULE : 'none'}; stroke-width: 1.1`, 3);
    text(BASE_X, l.y + 4, has ? '✓' : '–', `fill: ${MUTED}`, 'middle');
  }
  text(BASE_X, GRID_BOT + 19, `commit ${fmt(s.base)}`, `fill: ${MUTED}`, 'middle');

  // the chips
  const roleColor = (g) => (g === s.live ? ORANGE : g === s.sealed ? BLUE : null);
  for (const c of s.chips) {
    const a = c.a * visible(c.gen);
    if (a <= 0) continue;
    const l = LINE[c.line];
    const x = X(c.gen) - CHIP_W / 2;
    const color = c.retired ? null : roleColor(c.gen);
    const g = add(svg('g', { style: `opacity: ${a}` }));
    let style;
    if (c.retired) style = `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 3 2`;
    else if (c.kind === 'white') style = `fill: ${FIG}; stroke: ${color ?? MUTED}; stroke-width: 1.3; stroke-dasharray: 3 2`;
    else style = `fill: ${mix(color ?? MUTED, 22)}; stroke: ${color ?? MUTED}; stroke-width: 1.3`;
    g.append(svg('rect', { x, y: l.y - 9, width: CHIP_W, height: 17, rx: 3, style }));
    const fit = c.text.length > 5 ? { textLength: CHIP_W - 5, lengthAdjust: 'spacingAndGlyphs' } : {};
    g.append(svg('text', { x: x + CHIP_W / 2, y: l.y + 4, 'text-anchor': 'middle', ...fit, style: `font-size: 11px; fill: ${c.retired || c.kind === 'white' ? MUTED : INK}; font-weight: ${c.retired ? 400 : 500}` }, c.text));
  }
  // the fast-forward's rows: one notes.md row per generation, drawn from the markers
  if (s.ff != null) {
    for (let g = Math.floor(s.w); g <= Math.ceil(s.w) + COLS; g += 1) {
      const a = visible(g);
      if (a <= 0 || g < s.floor || g > s.live) continue;
      const l = LINE.nfile;
      const x = X(g) - CHIP_W / 2;
      const live = g === s.live;
      const style = live ? `fill: ${mix(ORANGE, 22)}; stroke: ${ORANGE}; stroke-width: 1.3` : `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 3 2`;
      const grp = add(svg('g', { style: `opacity: ${a}` }));
      grp.append(svg('rect', { x, y: l.y - 9, width: CHIP_W, height: 17, rx: 3, style }));
      grp.append(svg('text', { x: x + CHIP_W / 2, y: l.y + 4, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${live ? INK : MUTED}; font-weight: ${live ? 600 : 400}` }, 'size'));
    }
  }

  // a lookup: an arrow along big.txt's line, from live down to the sealed row
  if (s.look) {
    const l = LINE.big;
    const xl = X(s.live);
    const xs = X(s.sealed ?? 1);
    rect(xl - CHIP_W / 2, l.y - 9, CHIP_W, 17, `fill: none; stroke: ${INK}; stroke-width: 1.2; stroke-dasharray: 3 2; opacity: ${seg(s.look, 0, 0.3)}`);
    text(xl, l.y + 4, 'none', `fill: ${MUTED}; opacity: ${seg(s.look, 0, 0.3)}`, 'middle');
    const tip = lerp(xl + CHIP_W / 2 + 4, xs + CHIP_W / 2 + 3, ease(seg(s.look, 0.2, 0.8)));
    add(svg('line', { x1: xl + CHIP_W / 2 + 6, y1: l.y - 13, x2: tip, y2: l.y - 13, style: `stroke: ${INK}; stroke-width: 1.6` }));
    add(svg('path', { d: `M ${tip + 6} ${l.y - 17} L ${tip} ${l.y - 13} L ${tip + 6} ${l.y - 9}`, style: `fill: none; stroke: ${INK}; stroke-width: 1.6` }));
    if (s.look > 0.8) rect(xs - CHIP_W / 2 - 2, l.y - 11, CHIP_W + 4, 21, `fill: none; stroke: ${INK}; stroke-width: 2.4`, 4);
  }

  // the status line, or the refusal
  if (s.refuse) {
    const g = add(svg('g', { style: `opacity: ${s.refuse}` }));
    g.append(svg('rect', { x: LABEL_X, y: GRID_BOT + 10, width: RIGHT - LABEL_X, height: 32, rx: 4, style: `fill: ${RED}` }));
    g.append(svg('text', { x: (LABEL_X + RIGHT) / 2, y: GRID_BOT + 24, 'text-anchor': 'middle', style: `font-size: 12px; font-weight: 700; fill: ${FIG}` }, 'seal page 2? refused'));
    g.append(svg('text', { x: (LABEL_X + RIGHT) / 2, y: GRID_BOT + 37, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${FIG}` }, 'page 1 is still sealed: one sealed page at a time'));
  } else if (s.status) {
    text(LABEL_X, GRID_BOT + 35, s.status.text, `fill: ${s.status.color}; font-weight: 600`);
  }

  // the strip: under one lookup, after this many commits
  const sy = 314;
  add(svg('line', { x1: LABEL_X, y1: sy - 12, x2: W - 6, y2: sy - 12, style: `stroke: ${RULE}; stroke-width: 1` }));
  text(LABEL_X, sy + 2, `Under one lookup, after ${fmt(s.commits)} commit${s.commits === 1 ? '' : 's'} installed`, `fill: ${INK}; font-weight: 700`);
  const BX = 80;
  const BW = 130;
  // LayerFS: live, sealed (if any), Base
  text(LABEL_X, sy + 22, 'LayerFS', `fill: ${INK}; font-weight: 600`);
  rect(BX, sy + 12, 22, 13, `fill: ${mix(ORANGE, 30)}; stroke: ${ORANGE}; stroke-width: 1.2`, 2);
  rect(BX + 26, sy + 12, 22, 13, s.sealed != null ? `fill: ${mix(BLUE, 30)}; stroke: ${BLUE}; stroke-width: 1.2` : `fill: none; stroke: ${BLUE}; stroke-width: 1; stroke-dasharray: 2 2`, 2);
  rect(BX + 52, sy + 12, 30, 13, `fill: ${SURFACE}; stroke: ${MUTED}; stroke-width: 1.2`, 2);
  text(W - 6, sy + 22, `${pages(s)} page${pages(s) > 1 ? 's' : ''} + Base`, `fill: ${INK}; font-weight: 700`, 'end');
  // overlayfs: one plate per commit on the repository
  const PX = (v) => BX + BW * Math.min(v, SCALE) / SCALE;
  text(LABEL_X, sy + 44, 'overlayfs', `fill: ${RED}; font-weight: 600`);
  rect(BX, sy + 34, BW, 13, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 2);
  const over = s.plates > DOCKER;
  rect(BX, sy + 34, Math.max(2, PX(s.plates) - BX), 13, `fill: ${over ? RED : mix(RED, 45)}`, 2);
  if (s.plates <= 12) for (let i = 1; i < s.plates; i += 1) add(svg('line', { x1: PX(i), y1: sy + 34, x2: PX(i), y2: sy + 47, style: `stroke: ${FIG}; stroke-width: 1` }));
  text(W - 6, sy + 44, `${fmt(s.plates)} plate${s.plates > 1 ? 's' : ''} + upper${over ? ' ✗' : ''}`, `fill: ${RED}; font-weight: 700`, 'end');
  add(svg('line', { x1: PX(DOCKER), y1: sy + 30, x2: PX(DOCKER), y2: sy + 51, style: `stroke: ${INK}; stroke-width: 1.4` }));
  text(PX(DOCKER), sy + 62, `Docker’s limit, ${DOCKER}`, `fill: ${INK}`, 'middle');
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A ruler of generation numbers with three markers, floor, sealed and live, over the Notebook’s rows; the band between floor and live is the view, never more than two pages wide. A strip below compares overlayfs’s growing pile of plates.' });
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
  const sPages = stat('local pages in view (at most 2)');
  const sCopied = stat('rows copied by seals');
  const sCommits = stat('commits installed');
  const sPlates = stat('overlayfs plates after as many commits');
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
    sPages.textContent = String(pages(s));
    sCopied.textContent = '0';
    sCommits.textContent = fmt(s.commits);
    sPlates.textContent = fmt(s.plates);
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

for (const img of document.querySelectorAll('img[data-live="pages"]')) mount(img);
