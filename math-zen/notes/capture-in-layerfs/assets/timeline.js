// The movable version of timeline.svg: "Tickets and the rope".
//
// The chapter's call: its script made the four changes and started a build with &; page
// 1 (generation 1) is live and holds them and a.o. The build keeps writing object files
// into a new build/, and the call commits. Across the top are the build's writes in the
// order the kernel sends them. A write is published (its rows on the live page), then
// answered (its reply sent). Between the two it holds a reply ticket, numbered by the
// revision its publication made. The seal waits only for tickets already out; while it
// waits, later writes queue behind a rope (the frontier) before doing anything, so the
// wait can only shrink. When the last ticket is torn off, the seal flips page 1's tab
// from live to sealed and an empty page 2 becomes live; no row is copied. The Commit then
// reads page 1, and either succeeds (the floor rises, maintenance retires page 1) or
// definitely fails (page 1 is folded back into page 2).
//
// Every number (revisions, tickets, the rows the live page gained, steps of the fold and
// of retirement) comes from math-zen/tools/figures/capture-in-layerfs.py --model
// ("Timeline states"), which copies LayerFS 2.0's capture, tickets, frontier, install,
// failure fold and retirement at layerfs_v2_0_0 8676948f10. The rows each change writes
// are illustrative shapes; a create and its write are drawn as one job.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript timeline.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 402;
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
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

// the model's numbers (capture-in-layerfs.py --model)
const RETIRE_STEPS = 12;
const FOLD_STEPS = 225;
const FOLD_RETIRE = 5;

// geometry
const WX = (i) => 10 + i * 54;          // the writes' chips, 50 wide
const WY = 42;
const ROPE_X = WX(3) - 2;
const PX = 10;
const PW = 320;
const PH = 50;
const TAB_W = 82;
const TAB_H = 15;
const LIVE_Y = 132;
const SEALED_Y = 200;
const BASE_Y = 262;
const CW = 60;
const CH = 17;
const RULER_Y = 340;
const gx = (g) => 40 + 64 * g;          // g = 0 is the Base
const slot = (y0, i) => ({ x: PX + 6 + (i % 5) * (CW + 2.5), y: y0 + 7 + Math.floor(i / 5) * 22 });

// the build's writes; rev is the revision its publication makes, its ticket's number
const WRITES = [
  { name: 'a.o', rev: 106 }, { name: 'b.o', rev: 107 }, { name: 'c.o', rev: 108 },
  { name: 'd.o', rev: 109 }, { name: 'b.o', rev: 110 }, { name: 'e.o', rev: 111 },
];
// the call's changes, already answered when the picture starts
const CHANGES = ['big.txt', 'src → lib', 'build ×', 'notes.md', 'build/'];

function fresh() {
  return {
    head: 'Page 1 is live', sealer: 'idle', rope: 0,
    w: ['answered', null, null, null, null, null], wa: [1, 0, 0, 0, 0, 0], tear: [0, 0, 0, 0, 0, 0],
    // chips: label, page (1 or 2), slot, source write (or null), arrival, alpha, crossed
    chips: [...CHANGES.map((label, i) => ({ label, page: 1, i, src: null, a: 1, alpha: 1 })),
      { label: 'a.o', page: 1, i: 5, src: 0, a: 1, alpha: 1 }],
    flip: 0, slide: 0, p2: 0, p1mode: 'live', p1alpha: 1, reading: 0,
    floor: 0, sealedMark: 0, liveG: 1, base: 'commit 0', baseFlash: 0,
    revision: 106, tickets: 0, dirty: [106, 105], queue: 'empty', steps: 0, stepsOf: 0,
  };
}
const write = (s, i, label, slotI, t, page = 1) => {
  s.chips.push({ label, page, i: slotI, src: i, a: ease(t), alpha: 1 });
};

const SHARED = [
  { say: 'Page 1 is live with the call’s changes. The build still writes; each write holds a numbered ticket until its reply is sent. Press Play or Step.',
    dur: 0, apply() {} },
  { head: 'Two tickets out',
    say: 'The build writes b.o and c.o onto page 1. Their replies are not sent yet, so each holds a ticket, numbered 107 and 108.',
    dur: 1600, apply(s, t) {
      s.w[1] = 'out'; s.w[2] = 'out';
      s.wa[1] = seg(t, 0, 0.4); s.wa[2] = seg(t, 0.3, 0.7);
      write(s, 1, 'b.o', 6, seg(t, 0.2, 0.7)); write(s, 2, 'c.o', 7, seg(t, 0.5, 1));
      s.revision = 108; s.tickets = 2; s.dirty = [108, 107];
    } },
  { head: 'The Commit asks to seal',
    say: 'The call commits and asks to seal page 1. Tickets 107 and 108 are still out, so the seal waits, and a rope goes up behind them.',
    dur: 1200, apply(s, t) { s.rope = ease(t); s.sealer = 'the seal waits for tickets 107 and 108'; } },
  { head: 'Later writes queue',
    say: 'd.o and a rewrite of b.o arrive. They queue behind the rope before writing anything, so the seal’s wait can only shrink, never grow.',
    dur: 1400, apply(s, t) {
      s.w[3] = 'waiting'; s.w[4] = 'waiting';
      s.wa[3] = seg(t, 0, 0.5); s.wa[4] = seg(t, 0.4, 0.9);
    } },
  { head: 'Ticket 107 is in',
    say: 'b.o’s reply is sent, so ticket 107 is torn off. One ticket is still out, and nothing new can join page 1 meanwhile.',
    dur: 1200, apply(s, t) {
      s.tear[1] = ease(t); if (t >= 0.5) s.w[1] = 'answered';
      s.tickets = 1; s.sealer = 'the seal waits for ticket 108';
    } },
  { head: 'Ticket 108 is in',
    say: 'c.o’s reply is sent: ticket 108, the last one out, is torn off, and the waiting seal wakes. Every write on page 1 is answered.',
    dur: 1200, apply(s, t) {
      s.tear[2] = ease(t); if (t >= 0.5) s.w[2] = 'answered';
      s.tickets = 0; s.sealer = 'no ticket out: the seal wakes';
    } },
  { head: 'The flip',
    say: 'The seal: page 1’s tab flips from live to sealed and an empty page 2 becomes live. Three numbers change in memory; no row is copied.',
    dur: 1800, apply(s, t) {
      s.flip = seg(t, 0, 0.35); s.slide = ease(seg(t, 0.3, 0.75)); s.p2 = ease(seg(t, 0.6, 1));
      s.sealedMark = seg(t, 0.15, 0.5); s.liveG = lerp(1, 2, ease(seg(t, 0, 0.5)));
      if (t >= 0.5) { s.dirty = [0, 0]; s.p1mode = 'sealed'; }
      s.sealer = 'sealed page 1 at revision 108: 0 rows copied';
    } },
  { head: 'The rope comes down',
    say: 'The rope comes down. d.o and the rewrite of b.o write onto page 2 and are answered. Page 1, sealed, does not change.',
    dur: 1800, apply(s, t) {
      s.rope = 1 - seg(t, 0, 0.25);
      s.w[3] = t < 0.75 ? 'out' : 'answered'; s.w[4] = t < 0.85 ? 'out' : 'answered';
      s.tear[3] = ease(seg(t, 0.6, 0.85)); s.tear[4] = ease(seg(t, 0.7, 0.95));
      write(s, 3, 'd.o', 0, seg(t, 0.15, 0.55), 2); write(s, 4, 'b.o', 1, seg(t, 0.3, 0.7), 2);
      s.revision = 110; s.dirty = [2, 1];
      s.sealer = 'page 1 is sealed; page 2 takes the writes';
    } },
  { head: 'The Commit reads page 1',
    say: 'The Commit reads page 1 in windows of up to 1,024 rows: one of files, one of names, then their bytes. Meanwhile e.o lands on page 2.',
    dur: 1600, apply(s, t) {
      s.reading = seg(t, 0, 0.3);
      s.w[5] = t < 0.8 ? 'out' : 'answered'; s.wa[5] = seg(t, 0.1, 0.4); s.tear[5] = ease(seg(t, 0.75, 1));
      write(s, 5, 'e.o', 2, seg(t, 0.3, 0.75), 2);
      s.revision = 111; s.dirty = [3, 2];
      s.sealer = 'the Commit reads page 1';
    } },
];
const PATHS = {
  ok: [
    { head: 'Success: install',
      say: 'The Commit succeeds. The floor rises to 1: commit 1, which holds page 1’s changes, becomes the Base, and page 1 drops out of view.',
      dur: 1800, apply(s, t) {
        s.reading = 0;
        s.floor = ease(seg(t, 0, 0.6)); s.sealedMark = 1 - seg(t, 0.3, 0.6);
        if (t >= 0.6) { s.p1mode = 'retired'; s.base = 'commit 1'; s.baseFlash = 1 - seg(t, 0.6, 1); }
        s.queue = 'retire page 1, after the Commit answers';
        s.sealer = 'installed: the Base is commit 1';
      } },
    { head: 'Retired',
      say: 'Once the Commit has answered, maintenance deletes page 1’s rows in 12 short steps of at most 14 cells or 64 rows. Page 2 is untouched.',
      dur: 3200, apply(s, t) {
        s.steps = Math.round(RETIRE_STEPS * seg(t, 0, 0.9)); s.stepsOf = RETIRE_STEPS;
        for (const c of s.chips) if (c.page === 1) c.alpha = 1 - seg(t, 0.1 + 0.05 * c.i, 0.5 + 0.05 * c.i);
        s.p1alpha = 1 - seg(t, 0.85, 1);
        s.queue = `retire page 1: ${s.steps} of ${RETIRE_STEPS} steps`;
      } },
  ],
  fail: [
    { head: 'Failure: fold back',
      say: 'The Commit definitely failed: nothing was published. Page 1 must go into the next Commit, so it is queued to fold back into page 2.',
      dur: 1500, apply(s, t) {
        s.reading = 0; s.sealedMark = 0;
        if (t >= 0.3) s.p1mode = 'folding';
        s.queue = 'fold page 1 into page 2';
        s.sealer = 'definite failure: fold page 1 back';
      } },
    { head: 'Folded',
      say: 'The fold moves page 1 into page 2 one row per step: 225 steps. The newer b.o on page 2 wins over the sealed one. Five more steps retire page 1.',
      dur: 4200, apply(s, t) {
        const moving = s.chips.filter((c) => c.page === 1);
        moving.forEach((c, j) => {
          const q = ease(seg(t, 0.05 + j * 0.09, 0.2 + j * 0.09));
          if (c.label === 'b.o') { c.crossed = seg(t, 0.05 + j * 0.09, 0.15 + j * 0.09); c.alpha = 1 - q; return; }
          const to = 3 + moving.filter((d) => d.label !== 'b.o').indexOf(c);
          c.fold = { to, q };
        });
        s.p1alpha = 1 - seg(t, 0.9, 1);
        const fold = Math.round(FOLD_STEPS * seg(t, 0.05, 0.85));
        s.steps = fold + Math.round(FOLD_RETIRE * seg(t, 0.85, 0.95)); s.stepsOf = FOLD_STEPS + FOLD_RETIRE;
        s.queue = t < 0.85 ? `fold page 1: ${fold} of ${FOLD_STEPS} steps` : `fold done; retire page 1: ${s.steps - FOLD_STEPS} of ${FOLD_RETIRE}`;
        s.dirty = [Math.round(lerp(3, 110, seg(t, 0.05, 0.85))), Math.round(lerp(2, 109, seg(t, 0.05, 0.85)))];
        s.sealer = t < 0.95 ? 'folding page 1 back' : 'idle: the next seal may run';
        if (t >= 0.97) s.p1mode = 'gone';
      } },
  ],
};

function stateAt(steps, k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    steps[j].apply(s, j === k ? t : 1);
    if (steps[j].head) s.head = steps[j].head;
  }
  return s;
}

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start', parent = stage) => { const n = svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t); parent.append(n); return n; };
  const rect = (x, y, w, h, style, rx = 3, parent = stage) => { const n = svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }); parent.append(n); return n; };

  // header
  text(10, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  const liveN = Math.round(s.liveG);
  const sealedN = s.p1mode === 'sealed' ? '1' : s.p1mode === 'folding' ? '– (1 folding)' : '–';
  text(W - 8, 18, `floor ${Math.round(s.floor)} · sealed ${sealedN} · live ${liveN}`, `fill: ${MUTED}`, 'end');
  text(10, 35, 'the build’s writes', `fill: ${MUTED}`);

  // the writes and their tickets
  WRITES.forEach((wr, i) => {
    const st = s.w[i];
    const x = WX(i);
    const a = st ? s.wa[i] : 1;
    const g = add(svg('g', { style: `opacity: ${st ? Math.max(0.15, a) : 1}` }));
    const look = st === 'answered' ? `fill: ${mix(ORANGE, 30)}; stroke: ${ORANGE}; stroke-width: 1.3`
      : st === 'out' ? `fill: ${FIG}; stroke: ${ORANGE}; stroke-width: 1.8`
        : st === 'waiting' ? `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 1.2; stroke-dasharray: 3 2`
          : `fill: none; stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 2 3`;
    rect(x, WY, 50, CH, look, 3, g);
    text(x + 25, WY + 12.5, `${wr.name}${st === 'answered' ? ' ✓' : ''}`, `fill: ${st ? INK : MUTED}; font-weight: ${st === 'out' ? 700 : 400}`, 'middle', g);
    if (st === 'waiting') text(x + 25, WY + 32, 'queued', `fill: ${MUTED}`, 'middle', g);
    // the ticket: a tag hanging under the chip, torn off when the reply is sent
    const torn = s.tear[i];
    if ((st === 'out' || (torn > 0 && torn < 1)) && i > 0) {
      const ty = WY + CH + 4 - 18 * torn;
      const tg = add(svg('g', { style: `opacity: ${1 - torn}`, transform: `rotate(${-20 * torn} ${x + 25} ${ty})` }));
      tg.append(svg('rect', { x: x + 7, y: ty, width: 36, height: 16, rx: 2, style: `fill: ${mix(ORANGE, 14)}; stroke: ${ORANGE}; stroke-width: 1.2` }));
      tg.append(svg('line', { x1: x + 7, y1: ty, x2: x + 43, y2: ty, style: `stroke: ${FIG}; stroke-width: 1.4; stroke-dasharray: 2 2` }));
      tg.append(svg('text', { x: x + 25, y: ty + 12, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${ORANGE}` }, String(wr.rev)));
    }
  });
  // the rope (the frontier)
  if (s.rope) {
    const g = add(svg('g', { style: `opacity: ${s.rope}` }));
    g.append(svg('line', { x1: ROPE_X, y1: WY - 8, x2: ROPE_X, y2: WY + 38, style: `stroke: ${TONE}; stroke-width: 2.4; stroke-dasharray: 5 3` }));
    for (const y of [WY - 8, WY + 38]) g.append(svg('circle', { cx: ROPE_X, cy: y, r: 3.2, style: `fill: ${TONE}` }));
  }

  // the Sealer
  const busy = s.sealer !== 'idle';
  rect(10, 88, 58, 20, `fill: ${busy ? TONE_SOFT : FIG}; stroke: ${busy ? TONE : RULE}; stroke-width: ${busy ? 1.5 : 1}`, 10);
  text(39, 102, 'Sealer', `fill: ${busy ? TONE : INK}; font-weight: 700`, 'middle');
  text(76, 102, s.sealer, `fill: ${busy ? TONE : MUTED}; font-weight: ${busy ? 600 : 400}`);

  // a sheet with a tab
  const sheet = (y0, mode, label, alpha = 1) => {
    const color = mode === 'live' ? ORANGE : mode === 'retired' ? MUTED : BLUE;
    const dash = mode === 'folding' || mode === 'retired' ? '5 3' : 'none';
    const g = add(svg('g', { style: `opacity: ${alpha}` }));
    g.append(svg('rect', { x: PX, y: y0, width: PW, height: PH, rx: 4, style: `fill: ${mode === 'retired' ? FIG : mix(color, 12)}; stroke: ${color}; stroke-width: 1.6; stroke-dasharray: ${dash}` }));
    return { g, color };
  };
  const tab = (y0, f, labels, colors) => {
    const second = f >= 0.5;
    const color = second ? colors[1] : colors[0];
    const sy = Math.max(0.02, Math.abs(Math.cos(Math.PI * f)));
    const cy = y0 - TAB_H / 2;
    const g = add(svg('g', { transform: `translate(0 ${cy}) scale(1 ${sy}) translate(0 ${-cy})` }));
    g.append(svg('path', { d: `M ${PX} ${y0} L ${PX} ${y0 - TAB_H + 4} Q ${PX} ${y0 - TAB_H} ${PX + 4} ${y0 - TAB_H} L ${PX + TAB_W - 4} ${y0 - TAB_H} Q ${PX + TAB_W} ${y0 - TAB_H} ${PX + TAB_W} ${y0 - TAB_H + 4} L ${PX + TAB_W} ${y0} Z`, style: `fill: ${color}` }));
    g.append(svg('text', { x: PX + TAB_W / 2, y: y0 - 4, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${FIG}` }, second ? labels[1] : labels[0]));
  };

  // the sealed slot, empty until a seal
  rect(PX, SEALED_Y, PW, PH, `fill: none; stroke: ${RULE}; stroke-width: 1.2; stroke-dasharray: 4 3`, 4);
  if (s.slide < 0.3 || s.p1alpha <= 0) text(PX + PW / 2, SEALED_Y + 30, 'no sealed page', `fill: ${MUTED}`, 'middle');
  // page 2 drops in at the live slot; page 1 slides to the sealed slot
  const y2 = lerp(LIVE_Y - 18, LIVE_Y, s.p2);
  if (s.p2 > 0) {
    sheet(y2, 'live', '', s.p2);
    tab(y2, 0, ['live · 2', 'live · 2'], [ORANGE, ORANGE]);
    if (!s.chips.some((c) => c.page === 2 && c.a > 0.5)) text(PX + PW / 2, y2 + 30, 'empty: nothing written yet', `fill: ${MUTED}; opacity: ${s.p2}`, 'middle');
  }
  const y1 = lerp(LIVE_Y, SEALED_Y, s.slide);
  if (s.p1alpha > 0) {
    const mode = s.p1mode === 'live' && s.flip >= 0.5 ? 'sealed' : s.p1mode;
    sheet(y1, mode, '', s.p1alpha);
    const labels = { folding: 'folding · 1', retired: 'retired · 1' };
    if (labels[s.p1mode]) tab(y1, 1, ['', labels[s.p1mode]], [BLUE, s.p1mode === 'retired' ? MUTED : BLUE]);
    else tab(y1, s.flip, ['live · 1', 'sealed · 1'], [ORANGE, BLUE]);
    if (s.reading) {
      rect(PX - 2, y1 - 2, PW + 4, PH + 4, `fill: none; stroke: ${INK}; stroke-width: 2.2; opacity: ${s.reading}`, 5);
      text(PX + PW, y1 - 4, 'the Commit reads it, window by window', `fill: ${INK}; font-weight: 600; opacity: ${s.reading}`, 'end');
    }
    if (s.p1mode === 'retired') text(PX + PW, y1 - 4, 'below the floor: out of view', `fill: ${MUTED}; opacity: ${s.p1alpha}`, 'end');
  }
  // the Base
  rect(PX, BASE_Y, PW, 40, `fill: ${s.baseFlash ? mix(GREEN, 6 + 20 * s.baseFlash) : SURFACE}; stroke: ${MUTED}; stroke-width: 1.2`, 4);
  text(PX + 8, BASE_Y + 16, `Base · ${s.base}`, `fill: ${INK}; font-weight: 700`);
  text(PX + 8, BASE_Y + 31, s.base === 'commit 1' ? 'holds the call’s changes and a.o, b.o, c.o' : 'the commit this call mounted over', `fill: ${MUTED}`);

  // the chips
  for (const c of s.chips) {
    if (c.alpha <= 0 || c.a <= 0) continue;
    const pageY = c.page === 1 ? y1 : y2;
    const color = c.page === 2 ? ORANGE : s.p1mode === 'live' && s.flip < 0.5 ? ORANGE : s.p1mode === 'retired' ? MUTED : BLUE;
    let to = slot(pageY, c.i);
    if (c.fold) { const t2 = slot(y2, c.fold.to); to = { x: lerp(to.x, t2.x, c.fold.q), y: lerp(to.y, t2.y, c.fold.q) }; }
    const from = c.src == null ? to : { x: WX(c.src) + 25 - CW / 2, y: WY };
    const x = lerp(from.x, to.x, c.a);
    const y = lerp(from.y, to.y, c.a);
    const cc = c.fold && c.fold.q > 0.5 ? ORANGE : color;
    const alpha = c.alpha * (c.page === 1 && !c.fold ? s.p1alpha : 1);
    const g = add(svg('g', { style: `opacity: ${alpha}` }));
    g.append(svg('rect', { x, y, width: CW, height: CH, rx: 3, style: s.p1mode === 'retired' && c.page === 1 ? `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 3 2` : `fill: ${mix(cc, 24)}; stroke: ${cc}; stroke-width: 1.2` }));
    const fit = c.label.length > 8 ? { textLength: CW - 6, lengthAdjust: 'spacingAndGlyphs' } : {};
    g.append(svg('text', { x: x + CW / 2, y: y + 12.5, 'text-anchor': 'middle', ...fit, style: `font-size: 11px; fill: ${s.p1mode === 'retired' && c.page === 1 ? MUTED : INK}` }, c.label));
    if (c.crossed) g.append(svg('line', { x1: x + 4, y1: y + CH / 2, x2: x + 4 + (CW - 8) * c.crossed, y2: y + CH / 2, style: `stroke: ${INK}; stroke-width: 1.6` }));
  }

  // the ruler (chapter 2's): floor, sealed and live markers
  add(svg('line', { x1: 14, y1: RULER_Y, x2: 236, y2: RULER_Y, style: `stroke: ${MUTED}; stroke-width: 1.2` }));
  text(gx(0), RULER_Y + 13, 'Base', `fill: ${MUTED}; font-weight: 700`, 'middle');
  for (let g = 1; g <= 3; g += 1) {
    add(svg('line', { x1: gx(g), y1: RULER_Y - 4, x2: gx(g), y2: RULER_Y + 4, style: `stroke: ${MUTED}; stroke-width: 1.2` }));
    text(gx(g), RULER_Y + 13, String(g), `fill: ${INK}`, 'middle');
  }
  const marker = (x, label, color, alpha = 1, dash = false) => {
    if (alpha <= 0) return;
    const grp = add(svg('g', { style: `opacity: ${alpha}` }));
    grp.append(svg('path', { d: `M ${x - 6} ${RULER_Y - 14} L ${x + 6} ${RULER_Y - 14} L ${x} ${RULER_Y - 3} Z`, style: dash ? `fill: ${FIG}; stroke: ${color}; stroke-width: 1.4; stroke-dasharray: 2 2` : `fill: ${color}` }));
    grp.append(svg('text', { x, y: RULER_Y - 18, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${color}` }, label));
  };
  marker(lerp(gx(0), gx(1), s.floor), 'floor', MUTED);
  if (s.p1mode === 'folding') marker(gx(1), 'folding', BLUE, s.p1alpha, true);
  else marker(gx(1), 'sealed', BLUE, s.sealedMark);
  marker(gx(0) + 64 * s.liveG, 'live', ORANGE);
  text(250, RULER_Y - 2, 'the view: above', `fill: ${MUTED}`);
  text(250, RULER_Y + 11, 'the floor, to live', `fill: ${MUTED}`);

  // maintenance
  text(10, 380, `Maintenance: ${s.queue}`, `fill: ${s.queue === 'empty' ? MUTED : INK}; font-weight: ${s.queue === 'empty' ? 400 : 600}`);
  if (s.stepsOf) {
    rect(10, 388, PW, 8, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 2);
    rect(10, 388, PW * s.steps / s.stepsOf, 8, `fill: ${MUTED}`, 2);
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The build’s writes as chips with numbered reply tickets hanging under them. The seal waits only for tickets already out, while later writes queue behind a rope; when the last ticket is torn off, page 1’s tab flips from live to sealed and an empty page 2 becomes live. Then the Commit either succeeds, the floor rising past page 1, or fails, and page 1 is folded back into page 2.' });
  const stage = svg('g', { style: 'stroke: none' });
  view.append(stage);
  const controls = html('div', 'live-controls');
  const button = (text, parent = controls) => { const b = html('button', null, text); b.type = 'button'; parent.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'The Commit:'));
  const pick = { ok: button('succeeds', choice), fail: button('fails', choice) };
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
  const sTickets = stat('tickets out (the seal waits for these)');
  const sRevision = stat('revision (writes published)');
  const sDirty = stat('rows the live page gained: files · names');
  const sSteps = stat('maintenance steps');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let path = 'ok';
  let steps = [...SHARED, ...PATHS[path]];
  let k = 0;
  let t = 1;
  let mode = 'idle';     // idle | playing | paused
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;

  function render() {
    const s = stateAt(steps, k, t);
    draw(stage, s);
    sTickets.textContent = String(s.tickets);
    sRevision.textContent = String(s.revision);
    sDirty.textContent = `${s.dirty[0]} · ${s.dirty[1]}`;
    sSteps.textContent = s.stepsOf ? `${fmt(s.steps)} of ${fmt(s.stepsOf)}` : '0';
    if (say.textContent !== steps[k].say) say.textContent = steps[k].say;
    step.disabled = k >= steps.length - 1;
    play.textContent = mode === 'playing' ? 'Pause' : 'Play';
    for (const key of Object.keys(pick)) pick[key].setAttribute('aria-pressed', String(key === path));
  }
  function tick(now) {
    if (!figure.isConnected || !running) return;
    if (mode === 'paused') return;
    t = Math.min(1, t + Math.max(0, now - last) / steps[k].dur);
    last = now;
    render();
    if (t < 1) { frame = requestAnimationFrame(tick); return; }
    running = false;
    settled();
  }
  function settled() {
    if (mode !== 'playing') return;
    if (k >= steps.length - 1) { mode = 'idle'; render(); return; }
    timer = setTimeout(() => go(k + 1), dwell(steps[k].say));
  }
  function go(next) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    k = next;
    if (still.matches || !steps[k].dur) {
      t = 1; running = false; render(); settled(); return;
    }
    t = 0; running = true; last = performance.now();
    render();
    frame = requestAnimationFrame(tick);
  }

  step.addEventListener('click', () => {
    if (mode !== 'idle') mode = 'idle';
    if (running) { cancelAnimationFrame(frame); running = false; }
    if (k < steps.length - 1) go(k + 1); else render();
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
    if (k >= steps.length - 1) { k = 0; t = 1; }
    render();
    if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else timer = setTimeout(() => go(k + 1), k === 0 ? 300 : 900);
  });
  reset.addEventListener('click', () => {
    mode = 'idle'; running = false; cancelAnimationFrame(frame); clearTimeout(timer); k = 0; t = 1; render();
  });
  for (const key of Object.keys(pick)) {
    pick[key].addEventListener('click', () => {
      // Switching keeps the shared steps; past them, it goes back to where the paths part.
      path = key;
      steps = [...SHARED, ...PATHS[key]];
      if (k >= SHARED.length) {
        cancelAnimationFrame(frame); clearTimeout(timer); running = false;
        k = SHARED.length; t = 1;
        if (mode === 'playing') { render(); settled(); return; }
      }
      render();
    });
  }

  render();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="timeline"]')) mount(img);
