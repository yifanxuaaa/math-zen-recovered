// The movable version of publish.svg: "A race for the head, and a merge by serial".
//
// Two commits want to move the same Branch head at the same moment, both made over c1:
// call 2's (mv src lib) and agent B's (README.md and one line of src/util.rs, from a long
// call of B's). The head moves only by a compare-and-set: one transaction that sets
//   head := new  where  head = expected
// and changes one row or none. The Store's publication lane lets one Commit through at a
// time across all Workspaces; inside it each re-reads the head before publishing.
//
//   race      call 2 reaches the lane first; its head is still c1: c1 -> c2, 1 row
//   lost      B re-reads the head: c2, not c1; its update where head = c1 would change
//             no row (in code B does not try it: the re-read inside the lane sees c2)
//   merge     B merges by serial: what landed (c1 -> c2: serial 1, the root, whose
//             listing now says lib) and B's own changes (serials 7 and 31,500) are two
//             lists sorted by serial; no serial is on both, so each side's value is taken
//             (layerfs-content merge/serial.rs; here the in-lane step, merge_in_lane in
//             layerfs-store-service store/commit_merge.rs, at most 1,024 serials)
//   result    util.rs keeps serial 31,500 inside directory serial 2, which / now names
//             lib, so B's edit shows at lib/util.rs; the merged root's own new pages are
//             the 3 where both sides' changes share a page, at most 24,692 B (modelled,
//             commit-and-install-in-layerfs.py --model)
//   publish   B's compare-and-set: B where head = c2, 1 row
// The serial of util.rs (45 % of 70,000) is the model's choice, as in chapter 1.
//
// The strip is overlayfs at the same moment (layerfs-overlay-stack.py --model): B's
// plate, stacked over call 2's by path, would bring back src/ holding only util.rs while
// lib/util.rs keeps the old line; so the merged tree is built elsewhere and extracted,
// 311,881,728 B.
//
// Colours: the head and the part acting in the Overlay tone; call 2's change orange-free
// ink; B's changes green (B's commit reaches every later call, as in chapter 1); a
// refused update red; shared pages green; overlayfs red.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript publish.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 404;
const dwell = (text) => Math.max(4000, 60 * text.length);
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
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

// Geometry of the race.
const LANE_A = 56;       // call 2's track (card centre y)
const LANE_B = 92;       // agent B's track
const CARD_W = 74;
const GATE_X = 150;
const BRANCH = { x: 240, y: 44, w: 94, h: 60 };
const START_X = 10;
const WAIT_X = GATE_X - CARD_W - 4;
const IN_X = BRANCH.x - CARD_W - 6;

// The two change lists, in serial order.
const ROWS = [
  { serial: '1', side: 'a', what: '/  (src → lib)' },
  { serial: '7', side: 'b', what: 'README.md' },
  { serial: '31,500', side: 'b', what: 'src/util.rs' },
];
const ZIP_TOP = 184;
const ROW_Y = (i) => ZIP_TOP + 14 + 22 * i;

function fresh() {
  return {
    head: 'Two commits, one head', branchHead: 'c1', ax: START_X, bx: START_X, aA: 1,
    cas: null, won: 0, lost: 0, lists: 0, zip: 0, merged: 0, landed: 0, pages: 0, bWin: 0,
    plate: 0, extract: 0, decisions: '–', newPages: '–',
  };
}

const STEPS = [
  { say: 'Call 2 (mv src lib) and agent B (README.md, src/util.rs) both commit over c1. Each may move the head only if it still says c1. Press Play or Step.',
    dur: 0, apply() {} },
  { head: 'The race to the lane',
    say: 'Both race for the publication lane, which lets one Commit through at a time across all Workspaces. Call 2’s gets there first.',
    dur: 1800, apply(s, t) { s.ax = lerp(START_X, WAIT_X, ease(seg(t, 0, 0.7))); s.bx = lerp(START_X, WAIT_X - 30, ease(seg(t, 0.1, 1))); } },
  { head: 'Call 2 publishes',
    say: 'Call 2 reads the head again: c1, as expected. One transaction sets head to c2 where head = c1. One row changes: call 2 wins.',
    dur: 1800, apply(s, t) {
      s.ax = lerp(WAIT_X, IN_X, ease(seg(t, 0, 0.45))); s.bx = WAIT_X - 30;
      if (t > 0.45) s.cas = { text: 'c2 where head = c1', ok: true, a: seg(t, 0.45, 0.6) };
      if (t > 0.65) { s.branchHead = 'c2'; s.won = ease(seg(t, 0.65, 1)); }
    } },
  { head: 'B finds the head moved',
    say: 'B goes through next and reads the head: c2, not c1. Its update where head = c1 would change no row; published as is, it would undo the rename.',
    dur: 2000, apply(s, t) {
      s.aA = 1 - ease(seg(t, 0, 0.4)); s.won = 1;
      s.bx = lerp(WAIT_X - 30, IN_X, ease(seg(t, 0.2, 0.6)));
      if (t > 0.6) { s.cas = { text: 'B where head = c1', ok: false, a: seg(t, 0.6, 0.75) }; s.lost = ease(seg(t, 0.6, 1)); }
      s.plate = ease(seg(t, 0.5, 1));
    } },
  { head: 'Merge by serial',
    say: 'So B merges by serial, not by path. What landed and what B changed are two short lists, each sorted by the serial of the file touched.',
    dur: 1400, apply(s, t) { s.aA = 0; s.won = 1; s.bx = IN_X; s.lost = 1; s.plate = 1; s.cas = null; s.lists = ease(t); } },
  { head: 'The zipper',
    say: 'The zipper walks both lists in serial order. Serial 1, the root, only call 2 changed: take it. Serials 7 and 31,500 only B changed: take them.',
    dur: 3600, apply(s, t) { s.zip = t; s.decisions = `${Math.min(3, Math.floor(t * 3.2))} taken`; } },
  { head: 'No conflict',
    say: 'No serial is on both lists, so nothing conflicts. util.rs keeps serial 31,500 inside directory 2, which / now calls lib: B’s edit is at lib/util.rs.',
    dur: 1600, apply(s, t) { s.zip = 1; s.landed = ease(t); s.decisions = '3 taken, 0 conflicts'; } },
  { head: 'The merged root',
    say: 'The merged root writes only the 3 pages where both sides’ changes meet: at most 24,692 bytes. Every other page is shared.',
    dur: 1800, apply(s, t) { s.pages = ease(t); s.newPages = '3, ≤ 24,692 B'; s.extract = ease(t); } },
  { head: 'B publishes',
    say: 'B ends with its own compare-and-set: head = B where head = c2. One row changes. Call 3 will mount over B’s merged commit.',
    dur: 1800, apply(s, t) {
      s.lost = 1 - ease(seg(t, 0, 0.3));
      if (t > 0.2) s.cas = { text: 'B where head = c2', ok: true, a: seg(t, 0.2, 0.4) };
      if (t > 0.5) { s.branchHead = 'B'; s.bWin = ease(seg(t, 0.5, 1)); }
    } },
];

function stateAt(k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    STEPS[j].apply(s, j === k ? t : 1);
    if (STEPS[j].head) s.head = STEPS[j].head;
  }
  return s;
}

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
  const rect = (x, y, w, h, style, rx = 3) => add(svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }));
  const line = (x1, y1, x2, y2, style) => add(svg('line', { x1, y1, x2, y2, style }));

  text(10, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);

  // the tracks, the lane's gate and the Branch row
  for (const y of [LANE_A, LANE_B]) line(START_X, y + 13, BRANCH.x - 4, y + 13, `stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 2 3`);
  line(GATE_X, LANE_A - 20, GATE_X, LANE_B + 20, `stroke: ${TONE}; stroke-width: 2.4; stroke-dasharray: 5 3`);
  text(GATE_X, LANE_B + 33, 'the lane: one Commit at a time', `fill: ${TONE}`, 'middle');
  const b = BRANCH;
  rect(b.x, b.y, b.w, b.h, `fill: ${TONE_SOFT}; stroke: ${TONE}; stroke-width: 1.6`, 5);
  text(b.x + b.w / 2, b.y + 15, 'Branch head', `fill: ${TONE}; font-weight: 600`, 'middle');
  text(b.x + b.w / 2, b.y + 42, s.branchHead, `font-size: 22px; font-weight: 700; fill: ${s.branchHead === 'B' ? GREEN : INK}`, 'middle');

  // the runners
  const runner = (x, y, title, sub, stroke, fill, a = 1) => {
    if (a <= 0) return;
    const g = add(svg('g', { style: `opacity: ${a}` }));
    g.append(svg('rect', { x, y: y - 12, width: CARD_W, height: 26, rx: 5, style: `fill: ${fill}; stroke: ${stroke}; stroke-width: 1.6` }));
    g.append(svg('text', { x: x + CARD_W / 2, y: y - 1, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${INK}` }, title));
    g.append(svg('text', { x: x + CARD_W / 2, y: y + 11, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${MUTED}` }, sub));
  };
  runner(s.ax, LANE_A, 'call 2', 'expects c1', INK, FIG, s.aA);
  const bStroke = s.lost > 0.5 ? RED : GREEN;
  const bFill = s.lost > 0 ? mix(RED, 14 * s.lost) : mix(GREEN, 12);
  runner(s.bx, LANE_B, 'agent B', s.branchHead === 'B' || s.zip > 0 ? 'expects c2' : 'expects c1', bStroke, bFill);
  if (s.won > 0) {
    const g = add(svg('g', { style: `opacity: ${s.won * Math.max(s.aA, 0.0)}` }));
    g.append(svg('text', { x: IN_X + CARD_W / 2, y: LANE_A - 17, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${TONE}` }, 'won: 1 row'));
  }
  if (s.won >= 1 && s.aA < 1) text(START_X, LANE_A + 4, 'call 2: published c2 ✓', `fill: ${TONE}; font-weight: 600; opacity: ${1 - s.aA}`);
  if (s.bWin > 0) text(s.bx + CARD_W / 2, LANE_B - 17, 'published ✓', `fill: ${GREEN}; font-weight: 700; opacity: ${s.bWin}`, 'middle');
  // the compare-and-set being tried
  if (s.cas) {
    const g = add(svg('g', { style: `opacity: ${s.cas.a}` }));
    g.append(svg('text', { x: W - 6, y: LANE_B + 33, 'text-anchor': 'end', style: `font-size: 11px; font-weight: 700; fill: ${s.cas.ok ? TONE : RED}` }, s.cas.ok ? '1 row ✓' : '0 rows ✗'));
    g.append(svg('text', { x: W / 2, y: LANE_B + 52, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 600; fill: ${s.cas.ok ? TONE : RED}` }, `UPDATE: head := ${s.cas.text}`));
  }

  // the two change lists and the zipper
  const z0 = ZIP_TOP;
  line(10, z0 - 22, W - 6, z0 - 22, `stroke: ${RULE}; stroke-width: 1`);
  if (s.lists < 1) text(W / 2, ROW_Y(1), 'if the head has moved, the merge happens here', `fill: ${MUTED}; font-style: italic; opacity: ${1 - s.lists}`, 'middle');
  if (s.lists > 0) {
    const g = add(svg('g', { style: `opacity: ${s.lists}` }));
    const tt = (x, y, t, style, anchor = 'start') => g.append(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
    tt(10, z0 - 6, 'landed: c1 → c2 (call 2)', `fill: ${INK}; font-weight: 700`);
    tt(W - 6, z0 - 6, 'B: c1 → B', `fill: ${GREEN}; font-weight: 700`, 'end');
    tt(W / 2, z0 + 2, 'serial', `fill: ${MUTED}`, 'middle');
    ROWS.forEach((r, i) => {
      const y = ROW_Y(i);
      const passed = s.zip * (ROWS.length + 0.4) > i + 0.6;
      g.append(svg('line', { x1: 10, y1: y + 9, x2: W - 6, y2: y + 9, style: `stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 2 3` }));
      tt(W / 2, y + 4, r.serial, `fill: ${INK}; font-weight: 700`, 'middle');
      const left = r.side === 'a';
      const cx = left ? 10 : W - 6 - 112;
      const col = left ? INK : GREEN;
      g.append(svg('rect', { x: cx, y: y - 8, width: 112, height: 16, rx: 3, style: `fill: ${passed ? mix(col, 16) : FIG}; stroke: ${col}; stroke-width: ${passed ? 1.8 : 1.2}` }));
      g.append(svg('text', { x: cx + 56, y: y + 4, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${INK}` }, r.what));
      const ex = left ? W - 6 - 112 : 10;
      g.append(svg('text', { x: ex + 56, y: y + 4, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${MUTED}` }, '— unchanged —'));
      if (passed) {
        const ax = left ? 128 : W - 6 - 118;
        const dir = left ? 1 : -1;
        g.append(svg('path', { d: `M ${ax} ${y} L ${ax + dir * 14} ${y}`, style: `stroke: ${col}; stroke-width: 2` }));
        g.append(svg('path', { d: `M ${ax + dir * 14 - dir * 5} ${y - 4} L ${ax + dir * 14} ${y} L ${ax + dir * 14 - dir * 5} ${y + 4}`, style: `fill: none; stroke: ${col}; stroke-width: 2` }));
      }
    });
    // the zipper's slider
    if (s.zip > 0 && s.zip < 1) {
      const y = lerp(z0 + 4, ROW_Y(ROWS.length - 1) + 14, s.zip);
      g.append(svg('rect', { x: W / 2 - 26, y: y - 3, width: 52, height: 6, rx: 3, style: `fill: ${TONE}` }));
    }
    if (s.landed > 0) tt(W / 2, ROW_Y(ROWS.length - 1) + 26, 'no serial on both lists: no conflict', `fill: ${TONE}; font-weight: 600`, 'middle');
  }

  // where util.rs lands, and the merged root's pages
  const ry = ROW_Y(ROWS.length - 1) + 44;
  if (s.landed > 0) {
    const g = add(svg('g', { style: `opacity: ${s.landed}` }));
    const chip = (x, w, label, col, fill) => {
      g.append(svg('rect', { x, y: ry - 11, width: w, height: 18, rx: 3, style: `fill: ${fill}; stroke: ${col}; stroke-width: 1.4` }));
      g.append(svg('text', { x: x + w / 2, y: ry + 2, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 600; fill: ${INK}` }, label));
    };
    g.append(svg('text', { x: 10, y: ry + 2, style: `font-size: 11px; fill: ${MUTED}` }, 'merged:'));
    chip(58, 22, '/', INK, mix(INK, 8));
    chip(90, 62, 'lib (2)', INK, mix(INK, 8));
    chip(162, 96, 'util.rs (31,500)', GREEN, mix(GREEN, 18));
    for (const [x1, x2] of [[80, 90], [152, 162]]) g.append(svg('line', { x1, y1: ry - 2, x2, y2: ry - 2, style: `stroke: ${INK}; stroke-width: 1.2` }));
    g.append(svg('text', { x: W - 6, y: ry + 2, 'text-anchor': 'end', style: `font-size: 11px; font-weight: 700; fill: ${GREEN}` }, 'B’s edit'));
  }
  if (s.pages > 0) {
    const py = ry + 24;
    const g = add(svg('g', { style: `opacity: ${s.pages}` }));
    g.append(svg('text', { x: 10, y: py + 4, style: `font-size: 11px; fill: ${MUTED}` }, 'pages:'));
    for (let i = 0; i < 3; i += 1) g.append(svg('rect', { x: 58 + 13 * i, y: py - 7, width: 10, height: 14, rx: 2, style: `fill: ${FIG}; stroke: ${INK}; stroke-width: 2` }));
    const gw = (W - 6 - 100) * s.pages;
    g.append(svg('rect', { x: 100, y: py - 7, width: gw, height: 14, rx: 2, style: `fill: ${mix(GREEN, 26)}; stroke: ${GREEN}; stroke-width: 1.2` }));
    g.append(svg('text', { x: 100 + gw / 2, y: py + 4, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 600; fill: ${INK}` }, '704 shared with c2 and B’s own'));
  }

  // the strip: overlayfs at the same moment
  const sy = 352;
  line(10, sy - 10, W - 6, sy - 10, `stroke: ${RULE}; stroke-width: 1`);
  text(10, sy + 4, 'overlayfs at the same moment', `fill: ${RED}; font-weight: 700`);
  if (s.plate > 0) {
    const g = add(svg('g', { style: `opacity: ${s.plate}` }));
    g.append(svg('text', { x: 10, y: sy + 22, style: `font-size: 11px; fill: ${INK}` }, 'B’s plate stacked by path:'));
    const chip = (x, w, label) => {
      g.append(svg('rect', { x, y: sy + 12, width: w, height: 16, rx: 3, style: `fill: ${mix(RED, 10)}; stroke: ${RED}; stroke-width: 1.2` }));
      g.append(svg('text', { x: x + w / 2, y: sy + 24, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${INK}` }, label));
    };
    chip(150, 86, 'src/: util.rs only');
    chip(240, 94, 'lib/util.rs: old');
  } else {
    text(10, sy + 22, 'two plates, call 2’s and B’s, each a directory of paths', `fill: ${MUTED}`);
  }
  const ex = s.extract;
  text(10, sy + 46, 'so: extract a merged tree', `fill: ${INK}`);
  rect(150, sy + 36, W - 6 - 150, 13, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 2);
  if (ex > 0) {
    rect(150, sy + 36, (W - 6 - 150) * ex, 13, `fill: ${RED}`, 2);
    text(150 + (W - 6 - 150) / 2, sy + 46, '311,881,728 B', `fill: ${FIG}; font-weight: 700; opacity: ${ex}`, 'middle');
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Two commits race for one Branch head. Call 2 gets through the lane first and moves the head from c1 to c2 by compare-and-set; agent B then finds c2, merges by serial, two sorted change lists zipped with no serial in common, so util.rs lands at lib/util.rs, and publishes over c2. A strip below shows that overlayfs, matching by path, would have to extract a whole merged tree.' });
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
  const sHead = stat('Branch head');
  const sDecide = stat('serials merged');
  const sPages = stat('new pages in the merged root');
  const sExtract = stat('overlayfs extracts (modelled)');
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
    sHead.textContent = s.branchHead;
    sDecide.textContent = s.decisions;
    sPages.textContent = s.newPages;
    sExtract.textContent = s.extract > 0 ? '311.9 MB' : '–';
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

for (const img of document.querySelectorAll('img[data-live="publish"]')) mount(img);
