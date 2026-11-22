// The movable version of kmp.svg.
//
// The pattern under the text, one character comparison per Step. In KMP mode a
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

const X0 = 30;
const CELL = 22;
const CH = 26;
const TY = 34; // top of the text row
const PY = 104; // top of the pattern row
const GAP = 750; // between steps while playing, ms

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
    const glyph = svg('text', { x: x(i) + CELL / 2, y: y + 18, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 15px; fill: var(--color-ink)' }, c);
    parent.append(rect, glyph);
    return rect;
  });
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const view = svg('svg', { viewBox: '0 0 478 196', role: 'img', 'aria-label': `The pattern ${P} under the text ${T}, compared one character at a time, by the Knuth-Morris-Pratt matcher or by the naive matcher.` });

  view.append(svg('text', { x: X0 - 10, y: TY + 18, 'text-anchor': 'end', style: 'fill: var(--color-ink)' }, 'T'));
  for (let i = 0; i < n; i += 5) view.append(svg('text', { x: x(i) + CELL / 2, y: TY - 7, 'text-anchor': 'middle', style: 'font-size: 10px' }, String(i + 1)));
  const found = svg('g');
  view.append(found);
  const text = row(view, TY, T);
  const caret = svg('path', { d: '', style: 'fill: var(--color-ink)' });
  const link = svg('line', { y1: TY + CH, y2: PY, style: 'stroke-width: 2; stroke-dasharray: 3 3' });
  view.append(caret, link);

  const shift = svg('g');
  const pattern = row(shift, PY, P);
  const piRow = svg('g');
  piRow.append(svg('text', { x: x(0) - 8, y: PY + CH + 17, 'text-anchor': 'end', style: 'font-size: 11px' }, 'π'));
  for (let q = 1; q <= m; q += 1) piRow.append(svg('text', { x: x(q - 1) + CELL / 2, y: PY + CH + 17, 'text-anchor': 'middle', style: 'font-size: 11px; font-weight: 600; fill: var(--color-plot-goal)' }, String(PI[q])));
  shift.append(piRow);
  view.append(shift);
  const pLabel = svg('text', { x: X0 - 10, y: PY + 18, 'text-anchor': 'end', style: 'fill: var(--color-ink)' }, 'P');
  view.append(pLabel);
  const shiftLabel = svg('text', { x: X0, y: 186, style: 'font-size: 12px' });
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
  const compOut = stat('comparisons');
  const shiftOut = stat('shift s');
  const posOut = stat('text position');
  const occOut = stat('occurrences');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, options, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'kmp';
  let list = events(mode);
  let at = -1; // the comparison shown, -1 before the first
  let timer = 0;
  let playing = false;

  function place(s) {
    shift.style.transition = still.matches ? 'none' : 'transform 320ms ease';
    shift.style.transform = `translate(${CELL * s}px, 0px)`;
  }

  function draw() {
    for (const [name, b] of Object.entries(modes)) b.setAttribute('aria-pressed', String(name === mode));
    piRow.style.display = mode === 'kmp' ? '' : 'none';
    const e = at >= 0 ? list[at] : null;
    const s = e ? e.s : 0;
    place(s);
    found.replaceChildren();
    let occ = 0;
    for (let k = 0; k <= at; k += 1) {
      if ('found' in list[k]) {
        occ += 1;
        found.append(svg('rect', { x: x(list[k].found), y: TY + CH + 3, width: CELL * m, height: 4, rx: 2, style: 'fill: var(--color-plot-goal)' }));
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
      caret.setAttribute('d', `M${cx - 5} ${TY - 1}L${cx + 5} ${TY - 1}L${cx} ${TY + 5}Z`);
    } else {
      link.style.display = 'none';
      caret.setAttribute('d', '');
    }
    shiftLabel.textContent = e ? `pattern at shift ${s}: P[1..${m}] under T[${s + 1}..${s + m}]` : `pattern at shift 0`;
    compOut.textContent = String(at + 1);
    shiftOut.textContent = String(s);
    posOut.textContent = e ? String(e.i + 1) : '–';
    occOut.textContent = String(occ);

    let words;
    if (!e) {
      words = mode === 'kmp'
        ? `KMP reads the text once, left to right. Press Step for the first comparison, or Play to run them all (${list.length} comparisons).`
        : `The naive matcher tries every shift and compares from P[1] each time. Press Step or Play (${list.length} comparisons).`;
    } else {
      const c = `T[${e.i + 1}] = ${T[e.i]}${e.eq ? ' = ' : ' ≠ '}${P[e.j]} = P[${e.j + 1}]`;
      if ('found' in e) {
        words = `${c}. All ${m} characters match: an occurrence at shift ${e.found}.`;
        if (mode === 'kmp') words += ` Then q ← π(${m}) = ${e.to}: the pattern slides by ${m - e.to}, keeping its border “${P.slice(0, e.to)}” matched.`;
        else words += ' The pattern moves one place and starts again at P[1].';
      } else if (e.eq) {
        words = `${c}: ${e.j + 1} character${e.j ? 's' : ''} of the pattern now match at shift ${e.s}.`;
      } else if (mode === 'kmp') {
        words = e.j > 0
          ? `${c}. q ← π(${e.j}) = ${e.to}: slide by ${e.j - e.to} to shift ${e.s + e.j - e.to}${e.to ? `, where “${P.slice(0, e.to)}” is known to match` : ''}, and compare T[${e.i + 1}] again.`
          : `${c}. No prefix of P ends here, so KMP reads the next text character.`;
      } else {
        words = `${c}. Shift ${e.s} fails after ${e.j + 1} comparison${e.j ? 's' : ''}; the pattern moves to shift ${e.s + 1} and the text position ${e.j ? 'goes back' : 'moves on'} to ${e.s + 2}.`;
      }
      if (at === list.length - 1) words += ` Done: ${list.length} comparisons for n = ${n}, m = ${m}.`;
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
    at += 1;
    draw();
    if (at >= list.length - 1) { stop(); draw(); return; }
    timer = setTimeout(tick, GAP);
  }

  step.addEventListener('click', () => { stop(); if (at < list.length - 1) at += 1; draw(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= list.length - 1) at = -1;
    playing = true;
    play.textContent = 'Pause';
    tick();
  });
  reset.addEventListener('click', () => { stop(); at = -1; draw(); });
  for (const [name, b] of Object.entries(modes)) {
    b.addEventListener('click', () => {
      stop();
      mode = name;
      list = events(mode);
      at = -1;
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="kmp"]')) mount(img);
