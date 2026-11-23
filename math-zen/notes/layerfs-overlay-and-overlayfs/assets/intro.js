// The movable version of intro.svg.
//
// Base and overlay, before either system is named. A read-only base holds a small project
// (README.md, src/big.txt, src/util.rs, a build/ folder). On top lies an overlay, drawn as
// a clear sheet of tracing paper, empty at first. You look down through both; the top row
// is what you see, and a line from each name shows where the answer comes from.
//
// Steps: read README.md (the look passes through the empty sheet to the base); write to
// src/big.txt (the change lands on the sheet, the base never changes); delete build/ (a
// "gone" sticker, a whiteout, on the sheet hides it); create notes.md (only on the sheet);
// and the sum: what you see = the sheet on top of the base. Nothing here is overlayfs- or
// LayerFS-specific: no copy-up, no rows. Those come later on the page.
//
// Colours, shared by the six Overlay chapters: the base is grey on the surface colour; the
// sheet is the Overlay corner's tone; marks written on it are orange (the live, writable
// layer); a whiteout is a dashed grey outline with ×; a read is a solid ink line.
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 60 ms per character of its text (at least 4 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture (the last step)
// stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 270;
const MOVE = 900; // one step's motion, ms
const dwell = (text) => Math.max(4000, 60 * text.length);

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
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const ORANGE = 'var(--color-plot-orange)';
const GREEN = 'var(--color-plot-green)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

// Columns: one per name, as the tree lists them.
const COLS = [
  { key: 'readme', name: 'README.md', sub: '', w: 74 },
  { key: 'big', name: 'big.txt', sub: 'in src/', w: 60 },
  { key: 'util', name: 'util.rs', sub: 'in src/', w: 60 },
  { key: 'build', name: 'build/', sub: 'folder', w: 60 },
  { key: 'notes', name: 'notes.md', sub: '', w: 60 },
];
const BASE = new Set(['readme', 'big', 'util', 'build']);
const GAP = 3.5;
const X = (j) => 5 + COLS.slice(0, j).reduce((a, c) => a + c.w + GAP, 0); // tile left edge
const TH = 38;
const VIEW_Y = 30;
const SHEET_Y = 102;
const SHEET_H = 56;
const BASE_Y = 190;
const TILE = { view: VIEW_Y, sheet: SHEET_Y + 6, base: BASE_Y + 6 };

const STEPS = [
  { marks: {}, act: null, kind: null,
    say: 'A read-only base holds a small project. On top lies the overlay, a clear sheet of tracing paper, still empty. You look down through both. Press Play or Step.' },
  { marks: {}, act: 'readme', kind: 'read',
    say: 'Read README.md. The sheet has nothing at that spot, so your look passes straight through it and you read the base’s copy.' },
  { marks: { big: 'edit' }, act: 'big', kind: 'write',
    say: 'Write to src/big.txt. The change is drawn on the sheet; you now see the sheet’s version, and the base copy underneath stays as it was.' },
  { marks: { big: 'edit', build: 'gone' }, act: 'build', kind: 'write',
    say: 'Delete build/. The base cannot be erased, so a “gone” sticker, called a whiteout, goes on the sheet and hides the folder.' },
  { marks: { big: 'edit', build: 'gone', notes: 'new' }, act: 'notes', kind: 'write',
    say: 'Create notes.md. It is drawn only on the sheet; the base has nothing at that spot and never will.' },
  { marks: { big: 'edit', build: 'gone', notes: 'new' }, act: null, kind: 'all',
    say: 'Where the sheet has a mark, the mark wins; everywhere else the base shows through. overlayfs and LayerFS are two ways to build this sheet.' },
];
const seen = (marks) => COLS.filter((c) => (marks[c.key] ? marks[c.key] !== 'gone' : BASE.has(c.key))).length;

function tile(stage, x, y, TW, look, name, sub, opacity = 1) {
  const L = {
    base: { fill: 'var(--color-surface)', stroke: RULE, sw: 1.2, ink: INK, subInk: MUTED },
    hot: { fill: 'var(--color-surface)', stroke: INK, sw: 2, ink: INK, subInk: MUTED },
    edit: { fill: mix(ORANGE, 20), stroke: ORANGE, sw: 1.6, ink: INK, subInk: INK },
    gone: { fill: 'var(--color-figure)', stroke: MUTED, sw: 1.4, ink: MUTED, subInk: MUTED, dash: '4 3' },
    view: { fill: 'var(--color-figure)', stroke: INK, sw: 1.2, ink: INK, subInk: MUTED },
    viewHot: { fill: 'var(--color-figure)', stroke: INK, sw: 2.2, ink: INK, subInk: MUTED },
    hidden: { fill: 'none', stroke: RULE, sw: 1.2, ink: MUTED, subInk: MUTED, dash: '4 3' },
  }[look];
  const g = svg('g', { opacity: String(opacity) });
  g.append(svg('rect', { x, y, width: TW, height: TH, rx: 4, style: `fill: ${L.fill}; stroke: ${L.stroke}; stroke-width: ${L.sw}${L.dash ? `; stroke-dasharray: ${L.dash}` : ''}` }));
  g.append(svg('text', { x: x + TW / 2, y: y + (sub ? 16 : 23), 'text-anchor': 'middle', style: `font-size: 11.5px; font-weight: 600; fill: ${L.ink}` }, name));
  if (sub) g.append(svg('text', { x: x + TW / 2, y: y + 31, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${L.subInk}` }, sub));
  stage.append(g);
  return g;
}

function arrow(stage, x, y1, y2, style) {
  if (y2 - y1 < 2) return;
  stage.append(svg('line', { x1: x, y1, x2: x, y2: y2 - 1, style: `stroke: ${style.colour}; stroke-width: ${style.width}${style.dash ? `; stroke-dasharray: ${style.dash}` : ''}` }));
  stage.append(svg('path', { d: `M${x - 4} ${y2 - 6} L${x} ${y2} L${x + 4} ${y2 - 6} Z`, style: `fill: ${style.colour}; stroke: none` }));
}

function sheet(stage) {
  // a clear sheet of tracing paper with a turned-up corner
  const x0 = 2; const x1 = W - 2; const y0 = SHEET_Y; const y1 = SHEET_Y + SHEET_H; const c = 11;
  stage.append(svg('path', { d: `M${x0} ${y0} H${x1} V${y1 - c} L${x1 - c} ${y1} H${x0} Z`, style: `fill: ${TONE_SOFT}; fill-opacity: 0.55; stroke: ${TONE}; stroke-width: 1.2` }));
  stage.append(svg('path', { d: `M${x1} ${y1 - c} H${x1 - c} V${y1} Z`, style: `fill: ${TONE}; fill-opacity: 0.22; stroke: ${TONE}; stroke-width: 1` }));
}

function eye(stage) {
  stage.append(svg('path', { d: 'M8 16 Q20 5 32 16 Q20 27 8 16 Z', style: `fill: var(--color-figure); stroke: ${INK}; stroke-width: 1.5` }));
  stage.append(svg('circle', { cx: 20, cy: 16, r: 4.2, style: `fill: ${INK}; stroke: none` }));
}

// t: 0..1, how far the current step's motion has gone; prev: the state before it
function drawScene(stage, s, prev, t) {
  stage.replaceChildren();
  const lineQ = Math.min(1, t / 0.6);                    // the look or the pen travels down
  const landed = t >= 0.62;                              // ... and arrives
  const fade = Math.max(0, Math.min(1, (t - 0.62) / 0.3));
  const marks = landed ? s.marks : prev.marks;

  eye(stage);
  stage.append(svg('text', { x: 38, y: 21, style: `font-size: 13px; font-weight: 700; fill: ${INK}` }, 'What you see'));

  // the base
  stage.append(svg('rect', { x: 2, y: BASE_Y, width: W - 4, height: 50, rx: 4, style: `fill: var(--color-surface); stroke: ${RULE}; stroke-width: 1.2` }));
  COLS.forEach((c, j) => {
    if (!BASE.has(c.key)) return;
    const hot = landed && s.kind === 'read' && s.act === c.key;
    let sub = c.sub;
    let subNode = null;
    if (landed && s.act === c.key && s.kind === 'write') sub = c.key === 'build' ? 'still here' : 'unchanged';
    const g = tile(stage, X(j), TILE.base, c.w, hot ? 'hot' : 'base', c.name, sub);
    if (sub !== c.sub) { subNode = g.lastChild; subNode.style.fill = GREEN; subNode.style.fontWeight = '600'; }
  });

  // the sheet and its marks
  sheet(stage);
  if (!Object.keys(marks).length) {
    stage.append(svg('text', { x: X(1) + (X(4) + 60 - X(1)) / 2, y: SHEET_Y + 32, 'text-anchor': 'middle', style: `font-size: 11.5px; font-style: italic; fill: ${TONE}` }, 'empty: you see straight through'));
  }
  COLS.forEach((c, j) => {
    const m = marks[c.key];
    if (!m) return;
    const fresh = !prev.marks[c.key];
    const o = fresh ? fade : 1;
    if (m === 'edit') tile(stage, X(j), TILE.sheet, c.w, 'edit', c.name, 'edited', o);
    if (m === 'gone') tile(stage, X(j), TILE.sheet, c.w, 'gone', `× ${c.name}`, 'gone', o);
    if (m === 'new') tile(stage, X(j), TILE.sheet, c.w, 'edit', c.name, 'new', o);
  });

  // lines of sight: from what you see down to where it comes from
  const target = (key, mk) => (mk[key] ? TILE.sheet : BASE.has(key) ? TILE.base : null);
  COLS.forEach((c, j) => {
    const cx = X(j) + c.w / 2;
    const y1 = VIEW_Y + TH;
    if (s.kind === 'all') {
      const y2 = target(c.key, s.marks);
      if (y2 != null) arrow(stage, cx, y1, y1 + (y2 - y1) * lineQ, { colour: INK, width: 1.4 });
    } else if (s.act === c.key) {
      const y2 = target(c.key, s.marks);
      arrow(stage, cx, y1, y1 + (y2 - y1) * lineQ, { colour: INK, width: 2 });
    }
  });

  // what you see
  COLS.forEach((c, j) => {
    const m = marks[c.key];
    const hot = landed && s.act === c.key;
    if (m === 'gone') { tile(stage, X(j), VIEW_Y, c.w, 'hidden', c.name, 'hidden'); return; }
    if (!m && !BASE.has(c.key)) return;
    const g = tile(stage, X(j), VIEW_Y, c.w, hot ? 'viewHot' : 'view', c.name, m ? 'from sheet' : 'from base', m && !prev.marks[c.key] ? Math.max(0.25, fade) : 1);
    // a stripe that says which layer answered
    g.insertBefore(svg('rect', { x: X(j) + 1, y: VIEW_Y + TH - 5, width: c.w - 2, height: 4, rx: 1.5, style: `fill: ${m ? ORANGE : RULE}; stroke: none` }), g.children[1]);
    if (m) g.lastChild.style.fill = INK;
  });

  // layer names, last, with a halo so lines of sight pass behind them
  const label = (y, text, fill) => stage.append(svg('text', { x: 8, y, style: `font-size: 11.5px; font-weight: 600; fill: ${fill}; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round` }, text));
  label(SHEET_Y - 6, 'Overlay: a clear sheet, writable', TONE);
  label(BASE_Y - 6, 'Base: read-only, never changes', MUTED);

  // the sum
  if (s.kind === 'all') {
    const g = svg('g', { opacity: String(fade) });
    g.append(svg('text', { x: W / 2, y: 262, 'text-anchor': 'middle', style: `font-size: 13px; font-weight: 700; fill: ${INK}` }, 'what you see  =  sheet on top of base'));
    stage.append(g);
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A read-only base of four names under a clear overlay sheet, with what you see on top; the current step changes the sheet, never the base.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [look, text] of [['base', 'base (read-only)'], ['edit', 'written on the sheet'], ['gone', 'whiteout ×'], ['read', 'where you read from']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = {
      base: `height: 9px; border: 1.2px solid ${RULE}; background: var(--color-surface)`,
      edit: `height: 9px; border: 1.4px solid ${ORANGE}; background: ${mix(ORANGE, 20)}`,
      gone: `height: 9px; border: 1.4px dashed ${MUTED}; background: var(--color-figure)`,
      read: `border-top: 2px solid ${INK}`,
    }[look];
    item.append(swatch, text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sMarks = stat('sheet marks');
  const sBase = stat('base changes');
  const sSeen = stat('names seen');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;

  function draw(t = 1) {
    const s = STEPS[at];
    drawScene(stage, s, STEPS[Math.max(0, at - 1)], t);
    sMarks.textContent = String(Object.keys(t >= 0.62 ? s.marks : STEPS[Math.max(0, at - 1)].marks).length);
    sBase.textContent = '0';
    sSeen.textContent = String(seen(t >= 0.62 ? s.marks : STEPS[Math.max(0, at - 1)].marks));
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= STEPS.length - 1;
  }
  function animate() {
    cancelAnimationFrame(frame);
    if (still.matches) { draw(1); return; }
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      const q = Math.min(1, (now - start) / MOVE);
      draw(q);
      if (q < 1) frame = requestAnimationFrame(tick);
    };
    draw(0);
    frame = requestAnimationFrame(tick);
  }
  function advance() {
    if (at >= STEPS.length - 1) return false;
    at += 1;
    animate();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= STEPS.length - 1) { stop(); return; }
    timer = setTimeout(next, dwell(STEPS[at].say));
  }
  function restart() { stop(); cancelAnimationFrame(frame); at = 0; draw(1); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= STEPS.length - 1) { cancelAnimationFrame(frame); at = 0; draw(1); }
    playing = true;
    play.textContent = 'Pause';
    timer = setTimeout(next, at === 0 ? 300 : dwell(STEPS[at].say));
  });
  reset.addEventListener('click', restart);

  draw(1);
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="intro"]')) mount(img);
