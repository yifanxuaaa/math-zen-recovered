// The movable version of timeline.svg.
//
// The story of the note: the agent's changes sit in its live page, a build keeps writing
// object files, and the agent asks for a Commit. Across the top are the build's writes in
// the order the kernel sends them; each is a card that is published (a reply ticket held),
// answered (the ticket settled) or waiting behind the Capture. Under them the Sealer says
// what it is doing; below are the pages: the live page (the active generation, orange),
// the sealed page (the captured generation, blue) and the Base (muted). A number line
// shows the three numbers installed, captured and active; the last line is the
// maintenance queue.
//
// Every number (revisions, dirty counters, tickets, steps of FOLD and RETIRE) comes from
// the model in math-zen/tools/figures/capture-in-layerfs.py (`--model`, "Timeline
// states"), which copies LayerFS 2.0's capture, tickets, frontier, install, failure fold
// and retirement at layerfs_v2_0_0 8676948f10. The rows each change writes are
// illustrative shapes; a create and its write are drawn as one job.
//
// Nothing moves until Play or Step is pressed; while playing, each step stays up about
// 55 ms per character of its text (at least 3 s); Pause stops, Play resumes from there.
// With reduced motion each step appears at once. Without JavaScript the plain picture
// (the last step of the success path) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 404;
const MOVE = 420; // one step's fade, ms
const ORANGE = 'var(--color-plot-orange)';
const BLUE = 'var(--color-plot-blue)';
const GREEN = 'var(--color-plot-green)';
const TONE_SOFT = 'var(--color-language-soft)';
const TONE_INK = 'var(--color-language-ink)';
const MUTED = 'var(--color-muted)';
const INK = 'var(--color-ink)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIGURE = 'var(--color-figure)';
const soft = (c) => `color-mix(in oklab, ${c} 18%, var(--color-figure))`;
const dwell = (text) => Math.max(3000, 55 * text.length);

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
function label(x, y, text, { size = 12, color = INK, anchor = 'middle', weight = 400 } = {}) {
  return svg('text', { x, y, 'text-anchor': anchor, style: `font-size: ${size}px; fill: ${color}; font-weight: ${weight}` }, text);
}
function rect(x, y, w, h, { fill = FIGURE, stroke = MUTED, width = 1, dash = null, rx = 3 } = {}) {
  return svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style: `fill: ${fill}; stroke: ${stroke}; stroke-width: ${width}${dash ? `; stroke-dasharray: ${dash}` : ''}` });
}
function wrap(text, max) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur && (cur + ' ' + word).length > max) lines.push(word);
    else lines[lines.length - 1] = cur ? `${cur} ${word}` : word;
  }
  return lines;
}

// The build's writes, in the order the kernel sends them.
const CARDS = ['a.o', 'b.o', 'c.o', 'd.o', 'b.o²', 'e.o'];
// The agent's changes (published and answered before the story starts) and the build's
// first files: the rows of generation 1.
const AGENT = ['big file', 'src → lib', 'build/ ×', 'notes.md', 'new build/'];
const G1 = [...AGENT, 'a.o', 'b.o', 'c.o'];

// One state per step. cards: card -> 'pending' | 'answered' | 'waiting' (absent: not sent
// yet). live/sealed/base: chips in each page; ghost: chips of a generation that left the
// view and waits for maintenance. n: [active, captured, installed, consolidating,
// revision, tickets, dirty inodes, dirty names], all from the model.
const SHARED = [
  {
    say: 'The agent has made its changes; they sit in its live page, generation 1. A build is writing object files into a new build/, and the agent asks for a Commit. Press Play or Step.',
    sealer: 'idle', cards: { 'a.o': 'answered' }, live: [...AGENT, 'a.o'], sealed: [], base: [],
    n: [1, null, 0, null, 106, 0, 106, 105], queue: 'empty',
  },
  {
    say: 'The two receive workers publish b.o and c.o into generation 1. Their replies are not sent yet, so each still holds a reply ticket.',
    sealer: 'idle', cards: { 'a.o': 'answered', 'b.o': 'pending', 'c.o': 'pending' }, live: G1, sealed: [], base: [],
    n: [1, null, 0, null, 108, 2, 108, 107], queue: 'empty',
  },
  {
    say: 'The Commit asks the Sealer to capture. Two tickets are pending, so it waits, with the lock released. From now on, a later write waits behind it.',
    sealer: 'waiting for 2 replies; later writes wait', frontier: true,
    cards: { 'a.o': 'answered', 'b.o': 'pending', 'c.o': 'pending' }, live: G1, sealed: [], base: [],
    n: [1, null, 0, null, 108, 2, 108, 107], queue: 'empty',
  },
  {
    say: 'd.o and a rewrite of b.o arrive. They wait before doing anything, so nothing they write can join generation 1, and the wait cannot grow.',
    sealer: 'waiting for 2 replies; later writes wait', frontier: true,
    cards: { 'a.o': 'answered', 'b.o': 'pending', 'c.o': 'pending', 'd.o': 'waiting', 'b.o²': 'waiting' }, live: G1, sealed: [], base: [],
    n: [1, null, 0, null, 108, 2, 108, 107], queue: 'empty',
  },
  {
    say: "b.o's reply is sent, so its ticket is settled. One is left.",
    sealer: 'waiting for 1 reply; later writes wait', frontier: true,
    cards: { 'a.o': 'answered', 'b.o': 'answered', 'c.o': 'pending', 'd.o': 'waiting', 'b.o²': 'waiting' }, live: G1, sealed: [], base: [],
    n: [1, null, 0, null, 108, 1, 108, 107], queue: 'empty',
  },
  {
    say: "c.o's reply is sent. That was the last ticket, and a Capture was watching it, so the Sealer is woken.",
    sealer: 'woken: no ticket pending', frontier: true,
    cards: { 'a.o': 'answered', 'b.o': 'answered', 'c.o': 'answered', 'd.o': 'waiting', 'b.o²': 'waiting' }, live: G1, sealed: [], base: [],
    n: [1, null, 0, null, 108, 0, 108, 107], queue: 'empty',
  },
  {
    say: 'Capture: generation 1 becomes the sealed page, generation 2 opens as the live page, and the dirty counters go back to 0. The same rows, in the same place: no row copied, 0 SQL statements.',
    sealer: 'sealed generation 1 at revision 108',
    cards: { 'a.o': 'answered', 'b.o': 'answered', 'c.o': 'answered', 'd.o': 'waiting', 'b.o²': 'waiting' }, live: [], sealed: G1, base: [],
    n: [2, 1, 0, null, 108, 0, 0, 0], queue: 'empty',
  },
  {
    say: 'The two waiting writes run now. They go into generation 2 and are answered; the sealed page does not change.',
    sealer: 'sealed generation 1 at revision 108',
    cards: { 'a.o': 'answered', 'b.o': 'answered', 'c.o': 'answered', 'd.o': 'answered', 'b.o²': 'answered' }, live: ['d.o', 'b.o²'], sealed: G1, base: [],
    n: [2, 1, 0, null, 110, 0, 2, 1], queue: 'empty',
  },
  {
    say: 'The Commit reads generation 1 through a captured reader: one window of inodes and one of names (up to 1,024 rows each), then their bytes. Meanwhile e.o is written into generation 2.',
    sealer: 'the Commit reads generation 1', reading: true,
    cards: { 'a.o': 'answered', 'b.o': 'answered', 'c.o': 'answered', 'd.o': 'answered', 'b.o²': 'answered', 'e.o': 'answered' }, live: ['d.o', 'b.o²', 'e.o'], sealed: G1, base: [],
    n: [2, 1, 0, null, 111, 0, 3, 2], queue: 'empty',
  },
];
const DONE = SHARED[8].cards;
const PATHS = {
  ok: [
    {
      say: 'Published. Install: installed becomes 1 and the Base becomes R1, which holds generation 1. RETIRE 1 is queued, but the captured reader still holds generation 1, so it waits.',
      sealer: 'installed: R1 holds generation 1', cards: DONE, live: ['d.o', 'b.o²', 'e.o'], sealed: [], ghost: G1, base: G1,
      n: [2, null, 1, null, 111, 0, 3, 2], queue: 'RETIRE 1 · held by the reader',
    },
    {
      say: 'After the answer the reader is released, and maintenance retires generation 1 in 12 steps of at most 14 cells or 64 rows each. The live page sits on R1, untouched.',
      sealer: 'installed: R1 holds generation 1', cards: DONE, live: ['d.o', 'b.o²', 'e.o'], sealed: [], base: G1,
      n: [2, null, 1, null, 111, 0, 3, 2], queue: 'RETIRE 1 · done in 12 steps',
    },
  ],
  fail: [
    {
      say: 'The publication definitely failed: nothing was published. Generation 1 becomes the consolidating generation, FOLD 1 is queued, and the Base stays R0.',
      sealer: 'definite failure: fold generation 1 back', folding: true, cards: DONE, live: ['d.o', 'b.o²', 'e.o'], sealed: G1, base: [],
      n: [2, null, 0, 1, 111, 0, 3, 2], queue: 'FOLD 1',
    },
    {
      say: "FOLD moves generation 1 into the live page one name, cell or inode per step: 225 steps. The rewrite of b.o in generation 2 wins over b.o's sealed bytes. RETIRE 1 then clears what is left in 5 steps, and the next Commit can capture.",
      sealer: 'idle: the next Capture may run', cards: DONE, live: [...AGENT, 'a.o', 'c.o', 'd.o', 'b.o²', 'e.o'], sealed: [], base: [],
      n: [2, null, 0, null, 111, 0, 110, 109], queue: 'FOLD 1 · 225 steps, then RETIRE 1 · 5 steps',
    },
  ],
};

const CW = (W - 12 - 5 * 4) / 6;
const cardX = (j) => 6 + j * (CW + 4);
const PAGE_H = 74;
const SLOTS = { live: 104, sealed: 184, base: 264 };
const LINE_Y = 364;

function page(stage, y, title, color, chips, { dash = null, fill = soft(color), chipColor = color, faded = false, empty = '' } = {}) {
  stage.append(rect(6, y, W - 12, PAGE_H, { fill, stroke: color, width: 1.6, dash }));
  stage.append(label(12, y + 15, title, { anchor: 'start', color: color === RULE ? MUTED : color, weight: 600 }));
  const chw = (W - 24 - 4 * 4) / 5;
  if (!chips.length && empty) stage.append(label(W / 2, y + 46, empty, { color: MUTED, size: 11.5 }));
  chips.forEach((c, k) => {
    const x = 12 + (k % 5) * (chw + 4);
    const yy = y + 22 + Math.floor(k / 5) * 25;
    const r = rect(x, yy, chw, 21, { fill: FIGURE, stroke: chipColor, width: 1, dash: faded ? '3 3' : null });
    const t = label(x + chw / 2, yy + 15, c, { size: 11 });
    if (faded) { r.style.opacity = '0.45'; t.style.opacity = '0.45'; }
    stage.append(r, t);
  });
}

function drawState(stage, s) {
  stage.replaceChildren();
  const [active, captured, installed, consolidating, revision] = s.n;
  // the build's writes
  stage.append(label(6, 13, 'build writes, in the order the kernel sends them', { anchor: 'start', color: MUTED, size: 11.5 }));
  CARDS.forEach((name, j) => {
    const x = cardX(j);
    const st = s.cards[name];
    const look = st === 'answered' ? { fill: soft(ORANGE), stroke: ORANGE, width: 1.4 }
      : st === 'pending' ? { fill: FIGURE, stroke: ORANGE, width: 1.8 }
        : st === 'waiting' ? { fill: FIGURE, stroke: MUTED, width: 1.2, dash: '4 3' }
          : { fill: FIGURE, stroke: RULE, width: 1, dash: '2 3' };
    stage.append(rect(x, 20, CW, 26, look));
    stage.append(label(x + CW / 2, 37, name, { size: 11.5, color: st ? INK : MUTED }));
    const word = st === 'answered' ? 'answered' : st === 'pending' ? 'ticket ●' : st === 'waiting' ? 'waits' : '';
    if (word) stage.append(label(x + CW / 2, 58, word, { size: 10.5, color: st === 'pending' ? ORANGE : MUTED, weight: st === 'pending' ? 600 : 400 }));
  });
  if (s.frontier) {
    const x = (cardX(2) + CW + cardX(3)) / 2;
    stage.append(svg('line', { x1: x, y1: 16, x2: x, y2: 64, style: `stroke: ${TONE_INK}; stroke-width: 2; stroke-dasharray: 5 3` }));
  }
  // the Sealer
  const busy = s.sealer !== 'idle' && !s.sealer.startsWith('idle');
  stage.append(rect(6, 70, 64, 22, { fill: busy ? TONE_SOFT : FIGURE, stroke: busy ? TONE_INK : RULE, width: busy ? 1.6 : 1, rx: 11 }));
  stage.append(label(38, 85, 'Sealer', { weight: 600, color: busy ? TONE_INK : INK }));
  wrap(s.sealer, 40).slice(0, 2).forEach((line, j) => stage.append(label(78, 85 + 13 * j - (s.sealer.length > 40 ? 6 : 0), line, { anchor: 'start', size: 11.5, color: busy ? TONE_INK : MUTED })));
  // the pages
  page(stage, SLOTS.live, `Live page · generation ${active}`, ORANGE, s.live, { empty: 'no row yet: every name and byte falls through' });
  if (s.sealed.length) {
    const title = s.folding ? `Folding back · generation ${consolidating}` : `Sealed page · generation ${captured}`;
    page(stage, SLOTS.sealed, title, BLUE, s.sealed, { dash: s.folding ? '5 3' : null, fill: s.reading ? soft(BLUE) : soft(BLUE) });
    if (s.reading) {
      stage.append(svg('path', { d: `M ${W - 18} ${SLOTS.sealed + 8} l 8 0 m -4 -4 l 4 4 l -4 4`, style: `fill: none; stroke: ${INK}; stroke-width: 1.6` }));
      stage.append(rect(5, SLOTS.sealed - 1, W - 10, PAGE_H + 2, { fill: 'none', stroke: INK, width: 2.4 }));
    }
  } else if (s.ghost) {
    page(stage, SLOTS.sealed, 'Retired · generation 1, rows not yet dropped', RULE, s.ghost, { fill: FIGURE, chipColor: MUTED, faded: true, dash: '4 3' });
  } else {
    page(stage, SLOTS.sealed, 'Sealed page: none', RULE, [], { fill: FIGURE, dash: '4 3', empty: captured == null && installed ? 'generation 1 is in the Base now' : 'no Capture in flight' });
  }
  page(stage, SLOTS.base, `Base · committed root ${installed ? 'R1' : 'R0'}`, RULE, s.base, { fill: SURFACE, chipColor: GREEN, empty: 'the committed snapshot this Workspace shows' });
  // the number line: installed, captured, active
  const gx = (g) => 50 + g * 90;
  stage.append(svg('line', { x1: 24, y1: LINE_Y, x2: 320, y2: LINE_Y, style: `stroke: ${MUTED}; stroke-width: 1` }));
  [0, 1, 2, 3].forEach((g) => {
    stage.append(svg('line', { x1: gx(g), y1: LINE_Y - 4, x2: gx(g), y2: LINE_Y + 4, style: `stroke: ${MUTED}; stroke-width: 1` }));
    stage.append(label(gx(g), LINE_Y + 15, String(g), { size: 11.5 }));
  });
  const view0 = gx(installed) + 6;
  const view1 = gx(active) + 6;
  stage.append(svg('path', { d: `M ${view0} ${LINE_Y - 2} L ${view1} ${LINE_Y - 2}`, style: `stroke: ${INK}; stroke-width: 3; opacity: 0.25` }));
  const marks = [[installed, 'installed', MUTED, -1], [active, 'active', ORANGE, 1]];
  if (captured != null) marks.push([captured, 'captured', BLUE, 0]);
  if (consolidating != null) marks.push([consolidating, 'folding', BLUE, 0]);
  for (const [g, word, color] of marks) stage.append(label(gx(g), LINE_Y - 9, word, { size: 11, color, weight: 600 }));
  stage.append(label(6, 398, `queue: ${s.queue} · revision ${revision}`, { anchor: 'start', size: 11.5, color: MUTED }));
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A timeline of one Capture while a build keeps writing: two published writes hold reply tickets; the Capture waits for their replies while later writes wait behind it; when the last ticket settles, the live generation becomes the sealed one and a new live generation opens, copying no rows; the waiting writes then go into the new live page while the Commit reads the sealed one. On success the sealed generation becomes part of the new Base and is retired by maintenance; on a definite failure it is folded back into the live page.' });
  const stage = svg('g');
  view.append(stage);
  const key = html('ul', 'live-key');
  for (const [color, text, extra] of [[ORANGE, 'live page', ''], [BLUE, 'sealed page', ''], [MUTED, 'Base', ''], [ORANGE, 'ticket held', 'border-top-width: 3px'], [MUTED, 'waits behind the Capture', 'border-top-style: dashed'], [TONE_INK, 'the Capture’s frontier', 'border-top-style: dashed; border-top-width: 2px']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = `border-color: ${color}; ${extra}`;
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
  choice.append(html('span', null, 'The Commit:'));
  const pick = { ok: button('succeeds', choice), fail: button('fails', choice) };
  options.append(choice);
  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sActive = stat('active');
  const sCaptured = stat('captured');
  const sInstalled = stat('installed');
  const sRevision = stat('revision');
  const sTickets = stat('tickets pending');
  const sDirty = stat('dirty inodes · names');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let path = 'ok';
  let states = [...SHARED, ...PATHS[path]];
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;

  function draw() {
    const s = states[at];
    drawState(stage, s);
    const [active, captured, installed, consolidating, revision, tickets, di, dn] = s.n;
    sActive.textContent = String(active);
    sCaptured.textContent = captured == null ? (consolidating == null ? '—' : `— (folding ${consolidating})`) : String(captured);
    sInstalled.textContent = String(installed);
    sRevision.textContent = String(revision);
    sTickets.textContent = String(tickets);
    sDirty.textContent = `${di} · ${dn}`;
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= states.length - 1;
    for (const k of Object.keys(pick)) pick[k].setAttribute('aria-pressed', String(k === path));
  }
  function fadeIn() {
    cancelAnimationFrame(frame);
    if (still.matches) { stage.style.opacity = '1'; return; }
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      const q = Math.min(1, (now - start) / MOVE);
      stage.style.opacity = String(0.35 + 0.65 * (1 - (1 - q) ** 3));
      if (q < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  function advance() {
    if (at >= states.length - 1) return false;
    at += 1;
    draw();
    fadeIn();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= states.length - 1) { stop(); draw(); return; }
    timer = setTimeout(next, dwell(states[at].say));
  }
  function restart() { stop(); cancelAnimationFrame(frame); stage.style.opacity = '1'; at = 0; draw(); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= states.length - 1) at = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, at === 0 ? 300 : dwell(states[at].say));
  });
  reset.addEventListener('click', restart);
  for (const k of Object.keys(pick)) {
    pick[k].addEventListener('click', () => {
      // Switching keeps the shared steps where they are; past them, it goes back to the
      // first step where the two paths part.
      path = k;
      states = [...SHARED, ...PATHS[k]];
      if (at >= SHARED.length) at = SHARED.length;
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="timeline"]')) mount(img);
