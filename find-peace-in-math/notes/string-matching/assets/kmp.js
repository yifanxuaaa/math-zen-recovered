// The movable version of kmp.svg.
//
// The pattern under the text, one character comparison per Step. Each matcher
// keeps its own place, so both comparison counters stay visible. In KMP mode a
// mismatch slides the pattern by q - pi(q) and compares the same text character
// again; the text position never moves back. In naive mode a mismatch moves the
// pattern one place and starts again at its first character. Play runs the rest;
// Reset goes back to the start. Nothing moves until a button is pressed, and with
// reduced motion the pattern jumps instead of sliding. Without JavaScript the plain
// picture stays.
//
// The text, pattern and failure function are those of
// math-zen/tools/figures/string-matching.py (KMP makes 23 comparisons, naive 42).
const NS = 'http://www.w3.org/2000/svg';
const T = 'abababcababababcabab';
const P = 'ababcabab';
const PI = [0, 0, 0, 1, 2, 0, 1, 2, 3, 4]; // PI[q] for q = 0..m
const n = T.length;
const m = P.length;

const X0 = 46;
const CELL = 22;
const CH = 28;
const TY = 44; // top of the text row
const PY = 112; // top of the pattern row
const GAP = 750; // between steps while playing, ms
const FULL = { kmp: 0, naive: 0 };

function events(mode) {
  const list = [];
  if (mode === 'kmp') {
    let q = 0;
    let known = 0; // characters known to match when the pattern arrived at this shift
    for (let i = 0; i < n; i += 1) {
      for (;;) {
        const eq = P[q] === T[i];
        const e = { s: i - q, i, j: q, eq, known };
        list.push(e);
        if (eq) { q += 1; break; }
        if (q === 0) { known = 0; break; }
        e.to = PI[q];
        q = PI[q];
        known = q;
      }
      if (q === m) {
        const e = list[list.length - 1];
        e.found = i - m + 1;
        e.to = PI[m];
        q = PI[m];
        known = q;
      }
    }
  } else {
    for (let s = 0; s <= n - m; s += 1) {
      for (let j = 0; j < m; j += 1) {
        const eq = T[s + j] === P[j];
        const e = { s, i: s + j, j, eq, known: 0 };
        list.push(e);
        if (!eq) break;
        if (j === m - 1) e.found = s;
      }
    }
  }
  return list;
}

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

function row(parent, y, text) {
  return [...text].map((c, i) => {
    const rect = svg('rect', { x: x(i), y, width: CELL, height: CH, style: 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1' });
    const glyph = svg('text', { x: x(i) + CELL / 2, y: y + 20, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 18px; fill: var(--color-ink)' }, c);
    parent.append(rect, glyph);
    return rect;
  });
}

function mount(img) {
  const lists = { kmp: events('kmp'), naive: events('naive') };
  FULL.kmp = lists.kmp.length;
  FULL.naive = lists.naive.length;
  const figure = html('figure', 'live live-wide');
  const view = svg('svg', { viewBox: '0 0 494 212', role: 'img', 'aria-label': `The pattern ${P} under the text ${T}, compared one character at a time, by the Knuth-Morris-Pratt matcher (${FULL.kmp} comparisons) or by the naive matcher (${FULL.naive}).` });

  view.append(svg('text', { x: X0 - 10, y: TY + 20, 'text-anchor': 'end', style: 'font-size: 17px; fill: var(--color-ink)' }, 'T'));
  for (let i = 0; i < n; i += 5) view.append(svg('text', { x: x(i) + CELL / 2, y: TY - 8, 'text-anchor': 'middle', style: 'font-size: 16px' }, String(i + 1)));
  const found = svg('g');
  view.append(found);
  const text = row(view, TY, T);
  const caret = svg('path', { d: '', style: 'fill: var(--color-ink)' });
  const link = svg('line', { y1: TY + CH, y2: PY, style: 'stroke-width: 2.4; stroke-dasharray: 4 3' });
  view.append(caret, link);

  const shift = svg('g');
  const pattern = row(shift, PY, P);
  const piRow = svg('g');
  for (let q = 1; q <= m; q += 1) piRow.append(svg('text', { x: x(q - 1) + CELL / 2, y: PY + CH + 20, 'text-anchor': 'middle', style: 'font-size: 16px; font-weight: 600; fill: var(--color-plot-goal)' }, String(PI[q])));
  shift.append(piRow);
  view.append(shift);
  view.append(svg('text', { x: X0 - 10, y: PY + 20, 'text-anchor': 'end', style: 'font-size: 17px; fill: var(--color-ink)' }, 'P'));
  const piLabel = svg('text', { x: X0 - 6, y: PY + CH + 20, 'text-anchor': 'end', style: 'font-size: 16px; fill: var(--color-plot-goal)' }, 'π(q)');
  view.append(piLabel);
  const shiftLabel = svg('text', { x: X0, y: 204, style: 'font-size: 16px' });
  view.append(shiftLabel);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'equal'], ['live-rule', 'not equal'], ['live-goal live-dash', 'known from the border, not compared again']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Matcher'));
  const modes = {};
  for (const [name, label] of [['kmp', 'KMP'], ['naive', 'Naive']]) {
    const b = html('button', null, label);
    b.type = 'button';
    choice.append(b);
    modes[name] = b;
  }
  options.append(choice);

  const controls = html('div', 'live-controls');
  const button = (label) => { const b = html('button', null, label); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const r = html('div');
    const value = html('dd');
    r.append(html('dt', null, name), value);
    stats.append(r);
    return value;
  };
  const kmpOut = stat('KMP comparisons');
  const naiveOut = stat('naive comparisons');
  const shiftOut = stat('shift s');
  const occOut = stat('occurrences');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, options, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'kmp';
  const place = { kmp: -1, naive: -1 }; // the comparison shown in each matcher, -1 before the first
  let timer = 0;
  let playing = false;

  function move(s) {
    shift.style.transition = still.matches ? 'none' : 'transform 320ms ease';
    shift.style.transform = `translate(${CELL * s}px, 0px)`;
  }

  function draw() {
    const list = lists[mode];
    const at = place[mode];
    for (const [name, b] of Object.entries(modes)) b.setAttribute('aria-pressed', String(name === mode));
    piRow.style.display = mode === 'kmp' ? '' : 'none';
    piLabel.style.display = mode === 'kmp' ? '' : 'none';
    const e = at >= 0 ? list[at] : null;
    const s = e ? e.s : 0;
    move(s);
    found.replaceChildren();
    let occ = 0;
    for (let k = 0; k <= at; k += 1) {
      if ('found' in list[k]) {
        occ += 1;
        found.append(svg('rect', { x: x(list[k].found), y: TY + CH + 3, width: CELL * m, height: 5, rx: 2, style: 'fill: var(--color-plot-goal)' }));
      }
    }
    text.forEach((rect, i) => {
      rect.style.fill = e && i === e.i ? `var(--color-plot-${e.eq ? 'goal' : 'rule'})` : 'var(--color-figure)';
      rect.style.fillOpacity = e && i === e.i ? '0.3' : '1';
    });
    pattern.forEach((rect, j) => {
      let fill = 'var(--color-figure)';
      let op = '1';
      let dash = '';
      if (e && j < e.j) {
        fill = 'var(--color-plot-goal)';
        op = j < e.known ? '0.1' : '0.2';
        if (j < e.known) dash = '4 3';
      }
      if (e && j === e.j) { fill = `var(--color-plot-${e.eq ? 'goal' : 'rule'})`; op = '0.3'; }
      rect.style.fill = fill;
      rect.style.fillOpacity = op;
      rect.style.strokeDasharray = dash;
      rect.style.stroke = dash ? 'var(--color-plot-goal)' : 'var(--color-rule)';
    });
    if (e) {
      const cx = x(e.i) + CELL / 2;
      link.setAttribute('x1', cx);
      link.setAttribute('x2', cx);
      link.style.stroke = `var(--color-plot-${e.eq ? 'goal' : 'rule'})`;
      link.style.display = '';
      caret.setAttribute('d', `M${cx - 6} ${TY - 2}L${cx + 6} ${TY - 2}L${cx} ${TY + 5}Z`);
    } else {
      link.style.display = 'none';
      caret.setAttribute('d', '');
    }
    shiftLabel.textContent = `shift ${s}: P under T[${s + 1}..${s + m}]`;
    kmpOut.textContent = `${place.kmp + 1} / ${FULL.kmp}`;
    naiveOut.textContent = `${place.naive + 1} / ${FULL.naive}`;
    shiftOut.textContent = String(s);
    occOut.textContent = String(occ);

    let words;
    if (!e) {
      words = mode === 'kmp'
        ? `KMP reads the text once, left to right. Press Step for the first comparison, or Play to run all ${list.length}.`
        : `The naive matcher tries every shift and starts from P[1] each time. Press Step or Play (${list.length} comparisons).`;
    } else {
      const c = `T[${e.i + 1}] = ${T[e.i]}${e.eq ? ' = ' : ' ≠ '}${P[e.j]} = P[${e.j + 1}]`;
      if ('found' in e) {
        words = `${c}. All ${m} characters match: an occurrence at shift ${e.found}.`;
        if (e.i === n - 1) words += ' The text ends here.';
        else if (mode === 'kmp') words += ` Next, q ← π(${m}) = ${e.to}: the pattern slides by ${m - e.to}, keeping “${P.slice(0, e.to)}” matched.`;
        else words += ' The pattern moves one place and starts again at P[1].';
      } else if (e.eq) {
        words = `${c}: ${e.j + 1} character${e.j ? 's' : ''} of the pattern now match${e.j ? '' : 'es'} at shift ${e.s}.`;
      } else if (mode === 'kmp') {
        words = e.j > 0
          ? `${c}. q ← π(${e.j}) = ${e.to}: slide by ${e.j - e.to} to shift ${e.s + e.j - e.to}${e.to ? `, where “${P.slice(0, e.to)}” is known to match` : ''}, and compare T[${e.i + 1}] again.`
          : `${c}. No beginning of P ends here, so KMP reads the next text character.`;
      } else {
        words = e.s === n - m
          ? `${c}. That was the last shift.`
          : `${c}. Shift ${e.s} fails after ${e.j + 1} comparison${e.j ? 's' : ''}; the pattern moves to shift ${e.s + 1} and the text position ${e.j ? 'goes back' : 'moves on'} to ${e.s + 2}.`;
      }
      if (at === list.length - 1) words += ` Done: ${list.length} comparisons (KMP ${FULL.kmp}, naive ${FULL.naive}).`;
    }
    if (say.textContent !== words) say.textContent = words;
    step.disabled = at >= list.length - 1;
  }

  function stop() {
    playing = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function tick() {
    if (!playing || !figure.isConnected) return;
    place[mode] += 1;
    draw();
    if (place[mode] >= lists[mode].length - 1) { stop(); draw(); return; }
    timer = setTimeout(tick, GAP);
  }

  step.addEventListener('click', () => { stop(); if (place[mode] < lists[mode].length - 1) place[mode] += 1; draw(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (place[mode] >= lists[mode].length - 1) place[mode] = -1;
    playing = true;
    play.textContent = 'Pause';
    tick();
  });
  reset.addEventListener('click', () => { stop(); place[mode] = -1; draw(); });
  for (const [name, b] of Object.entries(modes)) b.addEventListener('click', () => { stop(); mode = name; draw(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="kmp"]')) mount(img);
