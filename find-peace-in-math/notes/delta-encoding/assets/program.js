// The movable version of program.svg.
//
// A delta of the target against the base, run one instruction at a time. Step
// applies the next instruction: a COPY draws a ribbon from its base range to the
// target and writes those bytes, an INSERT writes new bytes. Play steps through
// the rest; Reset empties the target. The target's bytes are shown faintly from
// the start, so the goal is visible. Nothing moves until a button is pressed, and
// with reduced motion each step appears at once. Without JavaScript the plain
// picture stays.
//
// On a narrow screen the strips are drawn in two rows of 13 bytes with wider
// cells, so the letters stay readable; ribbons then pass behind the cells.
//
// The base, target and program are those printed by
// math-zen/tools/figures/delta-encoding.py (the greedy encoder of
// delta-encoding-stats.py with 4-byte blocks).
const NS = 'http://www.w3.org/2000/svg';
const BASE = 'one fish two fish red fish';
const TARGET = 'red fish one fish new fish';
const PROGRAM = [['C', 18, 8], ['I', ' '], ['C', 0, 9], ['I', 'new'], ['C', 12, 5]];

const X0 = 16;
const CH = 24; // cell height
const NARROW = 480; // below this figure width, two rows
const GAP = 1100; // between instructions while playing, ms
const GROW = 450; // how long one instruction takes to draw, ms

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
const leb = (v) => { let n = 1; while (v >= 128) { v = Math.floor(v / 128); n += 1; } return n; };
const cost = (op) => (op[0] === 'C' ? 1 + leb(op[1]) + leb(op[2]) : 1 + leb(op[1].length) + op[1].length);
const shown = (c) => (c === ' ' ? '·' : c);
const words = (op) => (op[0] === 'C' ? `COPY ${op[1]},${op[2]}` : `INSERT “${op[1].replace(/ /g, '·')}”`);
const tone = (op) => `var(--color-plot-${op[0] === 'C' ? 'goal' : 'rule'})`;

// Where each instruction writes in the target.
const SPANS = [];
{
  let at = 0;
  for (const op of PROGRAM) {
    const n = op[0] === 'C' ? op[2] : op[1].length;
    SPANS.push([at, at + n]);
    at += n;
  }
}

// The geometry of one layout: one row of 26 cells, or two rows of 13.
function geometry(rows) {
  const per = Math.ceil(BASE.length / rows);
  const cell = rows === 1 ? 18 : 22;
  const font = rows === 1 ? 15 : 17;
  const baseRow = (r) => 30 + r * (CH + 18);
  const baseEnd = baseRow(rows - 1) + CH;
  const targetTop = baseEnd + (rows === 1 ? 94 : 104);
  const targetRow = (r) => targetTop + r * (CH + 22);
  const targetEnd = targetRow(rows - 1) + CH;
  const lines = rows === 1 ? [[0, 1, 2, 3, 4]] : [[0, 1, 2], [3, 4]];
  return {
    rows, per, cell, font, baseRow, targetRow, baseEnd, targetEnd, lines,
    width: 2 * X0 + per * cell,
    height: targetEnd + 30 + 18 * lines.length,
    col: (i) => i % per,
    row: (i) => Math.floor(i / per),
    x: (i) => X0 + (i % per) * cell,
  };
}

// A range [a, b) of the strip cut where it changes row.
function pieces(g, a, b) {
  const out = [];
  for (let s = a; s < b;) {
    const e = Math.min(b, (g.row(s) + 1) * g.per);
    out.push([s, e]);
    s = e;
  }
  return out;
}

function build(g) {
  const view = svg('svg', { viewBox: `0 0 ${g.width} ${g.height}`, role: 'img', 'aria-label': `A 26-byte base and a 26-byte target as strips of bytes. Five instructions rebuild the target: ${PROGRAM.map(words).join(', ')}.` });
  const ribbons = svg('g');
  view.append(ribbons);
  // In two rows, ribbons pass behind the strips: cover the gaps between rows too.
  for (let r = 0; r + 1 < g.rows; r += 1) {
    for (const row of [g.baseRow, g.targetRow]) {
      view.append(svg('rect', { x: 0, y: row(r) + CH, width: g.width, height: row(r + 1) - row(r) - CH, style: 'fill: var(--color-figure); stroke: none' }));
    }
  }

  const strip = (text, top) => [...text].map((c, i) => {
    const y = top(g.row(i));
    const back = svg('rect', { x: g.x(i), y, width: g.cell, height: CH, style: 'fill: var(--color-figure)' });
    const rect = svg('rect', { x: g.x(i), y, width: g.cell, height: CH, style: 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1' });
    const glyph = svg('text', { x: g.x(i) + g.cell / 2, y: y + CH / 2 + g.font * 0.36, 'text-anchor': 'middle', style: `font-family: var(--font-mono); font-size: ${g.font}px; fill: var(--color-${c === ' ' ? 'muted' : 'ink'})` }, shown(c));
    view.append(back, rect, glyph);
    return { rect, glyph };
  });

  view.append(svg('text', { x: X0, y: 20, style: 'fill: var(--color-ink); font-size: 13px' }, `base B · ${BASE.length} bytes`));
  const base = strip(BASE, g.baseRow);
  for (let t = 0; t < BASE.length; t += 5) {
    view.append(svg('text', { x: g.x(t) + g.cell / 2, y: g.baseRow(g.row(t)) + CH + 13, 'text-anchor': 'middle', style: 'font-size: 11px; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round' }, String(t)));
  }
  const target = strip(TARGET, g.targetRow);
  view.append(svg('text', { x: X0, y: g.targetEnd + 18, style: 'fill: var(--color-ink); font-size: 13px' }, `target T · ${TARGET.length} bytes`));

  // A COPY is one ribbon per piece that stays within one base row and one target row.
  const paths = PROGRAM.map((op, n) => {
    if (op[0] !== 'C') return [];
    const out = [];
    const [a] = SPANS[n];
    let s = 0;
    while (s < op[2]) {
      const bi = op[1] + s;
      const ti = a + s;
      const run = Math.min(op[2] - s, g.per - g.col(bi), g.per - g.col(ti));
      const yb = g.baseRow(g.row(bi)) + CH;
      const yt = g.targetRow(g.row(ti));
      const m = (yb + yt) / 2;
      const [bx0, bx1, tx0, tx1] = [g.x(bi), g.x(bi) + run * g.cell, g.x(ti), g.x(ti) + run * g.cell];
      const path = svg('path', { d: `M${bx0} ${yb}C${bx0} ${m} ${tx0} ${m} ${tx0} ${yt}L${tx1} ${yt}C${tx1} ${m} ${bx1} ${m} ${bx1} ${yb}Z`, style: 'fill: var(--color-plot-goal); stroke: var(--color-plot-goal); stroke-width: 1' });
      ribbons.append(path);
      out.push(path);
      s += run;
    }
    return out;
  });

  const numbers = PROGRAM.map((op, n) => {
    const [a, b] = pieces(g, ...SPANS[n])[0];
    const label = svg('text', { x: (g.x(a) + g.x(b - 1) + g.cell) / 2, y: g.targetRow(g.row(a)) - 6, 'text-anchor': 'middle', style: `font-weight: 600; font-size: 13px; fill: ${tone(op)}; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round` }, String(n + 1));
    view.append(label);
    return label;
  });

  const items = [];
  g.lines.forEach((ops, k) => {
    const line = svg('text', { x: X0, y: g.targetEnd + 40 + 18 * k, style: 'font-size: 13px' });
    ops.forEach((n, j) => {
      const item = svg('tspan', { dx: j ? 12 : 0 }, `${n + 1} ${words(PROGRAM[n])}`);
      line.append(item);
      items[n] = item;
    });
    view.append(line);
  });
  return { view, base, target, paths, numbers, items };
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  let parts = build(geometry(1));

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'COPY: bytes taken from a range of the base'], ['live-rule', 'INSERT: new bytes, carried in the delta'], [null, '· a space']]) {
    const item = html('li');
    if (cls) item.append(html('i', cls));
    item.append(label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const copiedOut = stat('bytes copied');
  const insertedOut = stat('bytes inserted');
  const deltaOut = stat('delta so far');
  const writtenOut = stat('target written');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(parts.view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let done = 0; // instructions fully applied
  let growing = -1; // the instruction being drawn, or -1
  let progress = 1;
  let playing = false;
  let timer = 0;
  let frame = 0;

  function draw() {
    const { base, target, paths, numbers, items } = parts;
    const upto = growing >= 0 ? growing + 1 : done;
    const used = new Array(BASE.length).fill(0); // 0 unused, 1 copied earlier, 2 the current copy
    let copied = 0;
    let inserted = 0;
    let delta = 0;
    let written = 0;
    for (let n = 0; n < PROGRAM.length; n += 1) {
      const op = PROGRAM[n];
      const on = n < upto;
      const current = n === upto - 1;
      const part = n === growing ? progress : 1;
      const [a, b] = SPANS[n];
      const reach = a + Math.round((b - a) * part);
      for (let i = a; i < b; i += 1) {
        const visible = on && i < reach;
        target[i].rect.style.fill = visible ? tone(op) : 'var(--color-figure)';
        target[i].rect.style.fillOpacity = visible ? (op[0] === 'C' ? '0.2' : '0.24') : '1';
        target[i].glyph.style.opacity = visible ? '1' : '0.25'; // the goal, faint until written
      }
      for (const path of paths[n]) {
        path.style.display = on ? '' : 'none';
        path.style.fillOpacity = String((current ? 0.26 : 0.1) * part);
        path.style.strokeOpacity = String(part);
      }
      if (on && op[0] === 'C') for (let i = op[1]; i < op[1] + op[2]; i += 1) used[i] = Math.max(used[i], current ? 2 : 1);
      numbers[n].style.display = on ? '' : 'none';
      items[n].style.fill = current ? tone(op) : on ? 'var(--color-ink)' : 'var(--color-muted)';
      items[n].style.fontWeight = current ? '600' : '400';
      if (on) {
        if (op[0] === 'C') copied += op[2];
        else inserted += op[1].length;
        delta += cost(op);
        written = b;
      }
    }
    used.forEach((u, i) => {
      base[i].rect.style.fill = u ? 'var(--color-plot-goal)' : 'var(--color-figure)';
      base[i].rect.style.fillOpacity = u === 2 ? '0.34' : u ? '0.16' : '1';
    });
    copiedOut.textContent = String(copied);
    insertedOut.textContent = String(inserted);
    deltaOut.textContent = `${delta} B`;
    writtenOut.textContent = `${written} / ${TARGET.length}`;

    let text;
    if (upto === 0) text = `The target, shown faintly, is still empty. The delta has ${PROGRAM.length} instructions; press Step to apply the first, or Play to run them all.`;
    else {
      const op = PROGRAM[upto - 1];
      const [a, b] = SPANS[upto - 1];
      text = op[0] === 'C'
        ? `${upto}. COPY ${op[1]},${op[2]}: the ${op[2]} bytes of the base from offset ${op[1]} (“${BASE.slice(op[1], op[1] + op[2])}”) become target bytes ${a} to ${b - 1}. It costs ${cost(op)} bytes of delta, however long the range.`
        : `${upto}. INSERT “${op[1]}”: ${op[1].length === 1 ? 'one new byte is' : `${op[1].length} new bytes are`} written at target byte ${a}. It costs ${cost(op)} bytes: the bytes themselves and ${cost(op) - op[1].length} of overhead.`;
      if (upto === PROGRAM.length && growing < 0) text += ` Done: ${copied} bytes copied and ${inserted} inserted, so the delta is ${delta} bytes for a ${TARGET.length}-byte target. The base's “two” was never copied, so it is deleted; the “ fish” after it became the end of “new fish”.`;
    }
    if (say.textContent !== text) say.textContent = text;
    step.disabled = done >= PROGRAM.length && growing < 0;
  }

  function finishGrowing() {
    cancelAnimationFrame(frame);
    if (growing >= 0) {
      done = growing + 1;
      growing = -1;
      progress = 1;
    }
  }
  function advance() {
    finishGrowing();
    if (done >= PROGRAM.length) return false;
    if (still.matches) {
      done += 1;
      draw();
      return true;
    }
    growing = done;
    progress = 0;
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      progress = Math.min(1, (now - start) / GROW);
      if (progress >= 1) finishGrowing();
      draw();
      if (growing >= 0) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return true;
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance()) { stop(); draw(); return; }
    if (done + (growing >= 0 ? 1 : 0) >= PROGRAM.length) {
      timer = setTimeout(() => { stop(); draw(); }, GROW);
      return;
    }
    timer = setTimeout(next, GAP);
  }

  step.addEventListener('click', () => {
    stop();
    advance();
    draw();
  });
  play.addEventListener('click', () => {
    if (playing) { stop(); finishGrowing(); draw(); return; }
    finishGrowing();
    if (done >= PROGRAM.length) done = 0;
    playing = true;
    play.textContent = 'Pause';
    next();
  });
  reset.addEventListener('click', () => {
    stop();
    finishGrowing();
    done = 0;
    draw();
  });

  // Two rows on a narrow figure, one row otherwise; redrawn when that changes.
  function fit() {
    const rows = figure.clientWidth && figure.clientWidth < NARROW ? 2 : 1;
    if (rows === parts.rows) return;
    const next = build(geometry(rows));
    next.rows = rows;
    parts.view.replaceWith(next.view);
    parts = next;
    draw();
  }
  parts.rows = 1;
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(figure);
}

for (const img of document.querySelectorAll('img[data-live="program"]')) mount(img);
