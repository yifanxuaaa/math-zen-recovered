// The movable version of program.svg.
//
// A delta of the target against the base, run one instruction at a time. Step
// applies the next instruction: a COPY draws a ribbon from its base range to the
// target and writes those bytes, an INSERT writes new bytes. Play steps through
// the rest; Reset empties the target. Nothing moves until a button is pressed,
// and with reduced motion each step appears at once. Without JavaScript the plain
// picture stays.
//
// The base, target and program are those printed by
// math-zen/tools/figures/delta-encoding.py (the greedy encoder of
// delta-encoding-stats.py with 4-byte blocks).
const NS = 'http://www.w3.org/2000/svg';
const BASE = 'one fish two fish red fish';
const TARGET = 'red fish one fish new fish';
const PROGRAM = [['C', 18, 8], ['I', ' '], ['C', 0, 9], ['I', 'new'], ['C', 12, 5]];

const X0 = 16;
const CELL = 18;
const BY = 30; // top of the base strip
const TY = 148; // top of the target strip
const CH = 24;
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
const x = (i) => X0 + CELL * i;
const leb = (v) => { let n = 1; while (v >= 128) { v = Math.floor(v / 128); n += 1; } return n; };
const cost = (op) => (op[0] === 'C' ? 1 + leb(op[1]) + leb(op[2]) : 1 + leb(op[1].length) + op[1].length);
const shown = (c) => (c === ' ' ? '·' : c);
const words = (op) => (op[0] === 'C' ? `COPY ${op[1]},${op[2]}` : `INSERT “${shown(op[1]).replace(/ /g, '·')}”`);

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

function strip(view, y, text, label) {
  if (label) view.append(svg('text', { x: X0, y: y - 8, style: 'fill: var(--color-ink)' }, label));
  return [...text].map((c, i) => {
    const rect = svg('rect', { x: x(i), y, width: CELL, height: CH, style: 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1' });
    const glyph = svg('text', { x: x(i) + CELL / 2, y: y + 17, 'text-anchor': 'middle', style: `font-family: var(--font-mono); font-size: 15px; fill: var(--color-${c === ' ' ? 'muted' : 'ink'})` }, shown(c));
    view.append(rect, glyph);
    return { rect, glyph };
  });
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const view = svg('svg', { viewBox: '0 0 500 232', role: 'img', 'aria-label': `A 26-byte base and a 26-byte target as strips of bytes. Five instructions rebuild the target: ${PROGRAM.map(words).join(', ')}.` });

  const ribbons = svg('g');
  view.append(ribbons);
  const base = strip(view, BY, BASE, `base B · ${BASE.length} bytes`);
  for (let t = 0; t <= BASE.length; t += 5) {
    view.append(svg('text', { x: x(t), y: BY + CH + 13, 'text-anchor': 'middle', style: 'font-size: 10px; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round' }, String(t)));
  }
  const target = strip(view, TY, TARGET, null);
  view.append(svg('text', { x: X0, y: TY + CH + 18, style: 'fill: var(--color-ink)' }, `target T · ${TARGET.length} bytes`));

  const paths = PROGRAM.map((op, n) => {
    if (op[0] !== 'C') return null;
    const [a, b] = SPANS[n];
    const m = (BY + CH + TY) / 2;
    const [bx0, bx1, tx0, tx1] = [x(op[1]), x(op[1] + op[2]), x(a), x(b)];
    const path = svg('path', { d: `M${bx0} ${BY + CH}C${bx0} ${m} ${tx0} ${m} ${tx0} ${TY}L${tx1} ${TY}C${tx1} ${m} ${bx1} ${m} ${bx1} ${BY + CH}Z`, style: 'fill: var(--color-plot-goal); stroke: var(--color-plot-goal); stroke-width: 1' });
    ribbons.append(path);
    return path;
  });
  const numbers = PROGRAM.map((op, n) => {
    const [a, b] = SPANS[n];
    const label = svg('text', { x: (x(a) + x(b)) / 2, y: TY - 7, 'text-anchor': 'middle', style: `font-weight: 600; fill: var(--color-plot-${op[0] === 'C' ? 'goal' : 'rule'})` }, String(n + 1));
    view.append(label);
    return label;
  });
  const line = svg('text', { x: X0, y: 222, style: 'font-size: 13px' });
  const items = PROGRAM.map((op, n) => {
    const item = svg('tspan', { dx: n ? 14 : 0 }, `${n + 1} ${words(op)}`);
    line.append(item);
    return item;
  });
  view.append(line);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'COPY: bytes taken from a range of the base'], ['live-rule', 'INSERT: new bytes, carried in the delta']]) {
    const item = html('li');
    item.append(html('i', cls), label);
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
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let done = 0; // instructions fully applied
  let growing = -1; // the instruction being drawn, or -1
  let progress = 1;
  let playing = false;
  let timer = 0;
  let frame = 0;

  function draw() {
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
        target[i].rect.style.fill = visible ? `var(--color-plot-${op[0] === 'C' ? 'goal' : 'rule'})` : 'var(--color-figure)';
        target[i].rect.style.fillOpacity = visible ? (op[0] === 'C' ? '0.2' : '0.24') : '1';
        target[i].glyph.style.opacity = visible ? '1' : '0';
      }
      if (paths[n]) {
        paths[n].style.display = on ? '' : 'none';
        paths[n].style.fillOpacity = String((current ? 0.26 : 0.1) * part);
        paths[n].style.strokeOpacity = String(part);
        if (on) for (let i = op[1]; i < op[1] + op[2]; i += 1) used[i] = Math.max(used[i], current ? 2 : 1);
      }
      numbers[n].style.display = on ? '' : 'none';
      items[n].style.fill = current ? `var(--color-plot-${op[0] === 'C' ? 'goal' : 'rule'})` : on ? 'var(--color-ink)' : 'var(--color-muted)';
      items[n].style.fontWeight = current ? '600' : '400';
      items[n].style.opacity = on ? '1' : '0.6';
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
    if (upto === 0) text = `The target is empty. The delta has ${PROGRAM.length} instructions; press Step to apply the first, or Play to run them all.`;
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

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="program"]')) mount(img);
