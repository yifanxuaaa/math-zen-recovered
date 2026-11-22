// The movable version of greedy.svg.
//
// The greedy cover, one piece at a time. Step grows the next piece one byte at a
// time while the prefix still occurs in the base, then shows the byte that would
// make it fail, and marks the new greedy cut beside the matching cut of the
// word-by-word cover. Play steps through the rest; Reset starts again. Nothing
// moves until a button is pressed, and with reduced motion each piece appears at
// once. Without JavaScript the plain picture stays.
//
// The strings and the pieces are those printed by
// math-zen/tools/figures/delta-compression.py.
const NS = 'http://www.w3.org/2000/svg';
const BASE = 'one fish two fish red fish';
const TARGET = 'two fish red fish one fish';
const GREEDY = [[9, 17], [3, 1], [0, 8]]; // [offset in the base, length]
const WORDS = [8, 17, 18, 26]; // the cuts of the word-by-word cover

const X0 = 16;
const CELL = 18;
const BY = 52;
const TY = 160;
const CH = 24;
const GY = TY + CH + 30; // the row of greedy cuts
const WY = TY + CH + 78; // the row of word-by-word cuts
const GAP = 1500; // between pieces while playing, ms
const PER_BYTE = 90; // how long one byte of growth takes, ms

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
const shown = (c) => (c === ' ' ? '·' : c);
const quote = (s) => `“${s.replace(/ /g, '·')}”`;

const CUTS = [0];
for (const [, n] of GREEDY) CUTS.push(CUTS.at(-1) + n);

function strip(view, y, text) {
  return [...text].map((c, i) => {
    const rect = svg('rect', { x: x(i), y, width: CELL, height: CH, style: 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1' });
    const glyph = svg('text', { x: x(i) + CELL / 2, y: y + 17, 'text-anchor': 'middle', style: `font-family: var(--font-mono); font-size: 15px; fill: var(--color-${c === ' ' ? 'muted' : 'ink'})` }, shown(c));
    view.append(rect, glyph);
    return { rect, glyph };
  });
}

function cutRow(view, y, cuts, name, colour, label) {
  view.append(svg('text', { x: X0, y: y - 12, style: `font-weight: 600; fill: var(--color-plot-${colour})` }, label));
  view.append(svg('line', { x1: x(0), y1: y, x2: x(TARGET.length), y2: y, style: 'stroke: var(--color-rule); stroke-width: 1' }));
  return cuts.map((c, k) => {
    const close = k > 0 && c - cuts[k - 1] < 3;
    const g = svg('g');
    g.append(svg('line', { x1: x(c), y1: y - 6, x2: x(c), y2: y + 6, style: `stroke: var(--color-plot-${colour}); stroke-width: 2` }));
    g.append(svg('text', { x: x(c) + (close ? 8 : 0), y: y + 19, 'text-anchor': close ? 'start' : c > 22 ? 'end' : 'middle', style: `font-size: 11px; fill: var(--color-plot-${colour})` }, `${name}${k + 1} = ${c}`));
    view.append(g);
    return g;
  });
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const view = svg('svg', { viewBox: '0 0 500 310', role: 'img', 'aria-label': `The greedy cover of the target ${TARGET} by the base ${BASE}: ${GREEDY.length} pieces, against ${WORDS.length} for the word-by-word cover.` });

  const ribbons = svg('g');
  view.append(ribbons);
  view.append(svg('text', { x: X0, y: BY - 8, style: 'fill: var(--color-ink)' }, `base B · ${BASE.length} bytes`));
  const base = strip(view, BY, BASE);
  for (let t = 0; t <= BASE.length; t += 5) {
    view.append(svg('text', { x: x(t), y: BY + CH + 13, 'text-anchor': 'middle', style: 'font-size: 10px; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round' }, String(t)));
  }
  const target = strip(view, TY, TARGET);
  const fail = svg('rect', { y: TY - 2, width: CELL, height: CH + 4, rx: 2, style: 'fill: none; stroke: var(--color-plot-rule); stroke-width: 2; display: none' });
  view.append(fail);

  const paths = GREEDY.map(() => {
    const path = svg('path', { style: 'fill: var(--color-plot-goal); stroke: var(--color-plot-goal); stroke-width: 1' });
    ribbons.append(path);
    return path;
  });
  const numbers = GREEDY.map((_, n) => {
    const label = svg('text', { x: (x(CUTS[n]) + x(CUTS[n + 1])) / 2, y: TY - 7, 'text-anchor': 'middle', style: 'font-weight: 600; fill: var(--color-plot-goal)' }, String(n + 1));
    view.append(label);
    return label;
  });
  const gCuts = cutRow(view, GY, CUTS.slice(1), 'g', 'goal', `greedy cuts · ${GREEDY.length} pieces`);
  const wCuts = cutRow(view, WY, WORDS, 'c', 'rule', `word-by-word cuts · ${WORDS.length} pieces`);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'a piece: the longest prefix of the rest of T that occurs in B'], ['live-rule', 'the byte that would make it fail; another cover’s cuts']]) {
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
  const posOut = stat('position in T');
  const lenOut = stat('this piece');
  const piecesOut = stat('greedy pieces');
  const wordsOut = stat('word-by-word');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let done = 0; // pieces fully found
  let growing = -1; // the piece being grown, or -1
  let reach = 0; // bytes of it shown so far
  let playing = false;
  let timer = 0;
  let frame = 0;

  function ribbon(n, len) {
    const [o] = GREEDY[n];
    const a = CUTS[n];
    const m = (BY + CH + TY) / 2;
    const [bx0, bx1, tx0, tx1] = [x(o), x(o + len), x(a), x(a + len)];
    return `M${bx0} ${BY + CH}C${bx0} ${m} ${tx0} ${m} ${tx0} ${TY}L${tx1} ${TY}C${tx1} ${m} ${bx1} ${m} ${bx1} ${BY + CH}Z`;
  }

  function draw() {
    const upto = growing >= 0 ? growing + 1 : done;
    const used = new Array(BASE.length).fill(0);
    for (let n = 0; n < GREEDY.length; n += 1) {
      const on = n < upto;
      const current = n === upto - 1;
      const len = n === growing ? reach : GREEDY[n][1];
      for (let i = CUTS[n]; i < CUTS[n + 1]; i += 1) {
        const visible = on && i < CUTS[n] + len;
        target[i].rect.style.fill = visible ? 'var(--color-plot-goal)' : 'var(--color-figure)';
        target[i].rect.style.fillOpacity = visible ? (current ? '0.3' : '0.16') : '1';
      }
      paths[n].style.display = on && len > 0 ? '' : 'none';
      if (on && len > 0) {
        paths[n].setAttribute('d', ribbon(n, len));
        paths[n].style.fillOpacity = current ? '0.26' : '0.1';
        for (let i = GREEDY[n][0]; i < GREEDY[n][0] + len; i += 1) used[i] = Math.max(used[i], current ? 2 : 1);
      }
      numbers[n].style.display = n < done ? '' : 'none';
      gCuts[n].style.display = n < done ? '' : 'none';
    }
    used.forEach((u, i) => {
      base[i].rect.style.fill = u ? 'var(--color-plot-goal)' : 'var(--color-figure)';
      base[i].rect.style.fillOpacity = u === 2 ? '0.34' : u ? '0.14' : '1';
    });
    wCuts.forEach((g, k) => { g.style.opacity = growing < 0 && done > 0 && k === done - 1 ? '1' : '0.45'; });

    // the byte after a finished piece, which no occurrence in the base continues with
    const end = done > 0 && growing < 0 ? CUTS[done] : -1;
    const failing = end > 0 && end < TARGET.length;
    fail.style.display = failing ? '' : 'none';
    if (failing) fail.setAttribute('x', x(end));

    const pos = growing >= 0 ? CUTS[growing] + reach : CUTS[done];
    posOut.textContent = `${pos} / ${TARGET.length}`;
    lenOut.textContent = growing >= 0 ? String(reach) : done > 0 ? String(GREEDY[done - 1][1]) : '–';
    piecesOut.textContent = String(done);
    wordsOut.textContent = String(WORDS.length);

    let text;
    if (growing >= 0) text = `Piece ${growing + 1} grows from position ${CUTS[growing]}: ${quote(TARGET.slice(CUTS[growing], CUTS[growing] + reach))} occurs in B.`;
    else if (done === 0) text = `The greedy cover starts at position 0 of T and takes the longest prefix of the rest of T that occurs in B, then repeats. Press Step for the first piece, or Play.`;
    else {
      const n = done - 1;
      const [o, len] = GREEDY[n];
      const piece = TARGET.slice(CUTS[n], CUTS[n + 1]);
      text = `Piece ${done} is ${quote(piece)}, COPY ${o},${len}.`;
      if (failing) text += ` One more byte gives ${quote(TARGET.slice(CUTS[n], end + 1))}, which does not occur in B, so the piece stops.`;
      text += ` Greedy cut g${done} = ${CUTS[done]} is not behind the other cover’s c${done} = ${WORDS[n]}.`;
      if (done === GREEDY.length) text += ` Done: ${GREEDY.length} pieces. The word-by-word cover needs ${WORDS.length}, and no cover needs fewer than ${GREEDY.length}.`;
    }
    if (say.textContent !== text) say.textContent = text;
    step.disabled = done >= GREEDY.length && growing < 0;
  }

  function finishGrowing() {
    cancelAnimationFrame(frame);
    if (growing >= 0) {
      done = growing + 1;
      growing = -1;
    }
  }
  function advance() {
    finishGrowing();
    if (done >= GREEDY.length) return false;
    if (still.matches) {
      done += 1;
      draw();
      return true;
    }
    growing = done;
    reach = 0;
    const len = GREEDY[growing][1];
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      reach = Math.min(len, Math.floor((now - start) / PER_BYTE) + 1);
      if (reach >= len && now - start >= len * PER_BYTE) finishGrowing();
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
    const wait = (still.matches ? 0 : GREEDY[done - (growing >= 0 ? 0 : 1)][1] * PER_BYTE) + GAP;
    if (done + (growing >= 0 ? 1 : 0) >= GREEDY.length) {
      timer = setTimeout(() => { stop(); draw(); }, wait - GAP);
      return;
    }
    timer = setTimeout(next, wait);
  }

  step.addEventListener('click', () => {
    stop();
    advance();
    draw();
  });
  play.addEventListener('click', () => {
    if (playing) { stop(); finishGrowing(); draw(); return; }
    finishGrowing();
    if (done >= GREEDY.length) done = 0;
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

for (const img of document.querySelectorAll('img[data-live="greedy"]')) mount(img);
