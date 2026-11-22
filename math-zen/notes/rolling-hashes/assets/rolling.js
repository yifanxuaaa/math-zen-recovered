// The moving version of rolling.svg.
//
// A window of 6 bytes slides over a sentence, one byte per Step. Its hash is
// the polynomial hash H = Σ x_j B^(w−1−j) mod 257, kept up to date by the rolling
// update: drop the byte that leaves, (H − x_out·B^(w−1)) mod p, then shift and add
// the byte that enters, (H·B + x_in) mod p. A window whose hash equals the hash of
// the pattern "window" is underlined: green when its bytes really are "window",
// rust when they are not (a false match). Base 34 and base 7 each give false
// matches; base 35 gives none. Multiplications are counted for the rolling update
// and for hashing every window from scratch. The plain picture, drawn by
// tools/figures/rolling-hashes.py, is base 34 at the false match "de the".
// Nothing moves until the reader asks.
const NS = 'http://www.w3.org/2000/svg';
const TEXT = 'hash the window, slide the window, hash again';
const PATTERN = 'window';
const P = 257;
const W = PATTERN.length;
const BASES = [34, 7, 35];
const COLS = 16;
const CW = 20;
const X0 = 10;
const TOP = 72;
const PITCH = 34;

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
const code = (ch) => ch.charCodeAt(0);
const show = (ch) => (ch === ' ' ? '·' : ch);
function hashOf(s, base) {
  let h = 0;
  for (const ch of s) h = (h * base + code(ch)) % P;
  return h;
}
function power(base, e) {
  let r = 1;
  for (let k = 0; k < e; k += 1) r = (r * base) % P;
  return r;
}

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const rows = Math.ceil(TEXT.length / COLS);
  const view = svg('svg', { viewBox: `0 0 340 ${TOP + rows * PITCH + 4}`, role: 'img', 'aria-label': 'A sentence as a strip of byte cells with a window of six cells highlighted. Above it, the two steps of the rolling update with numbers. Windows whose hash equals the pattern hash are underlined.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  const lineA = view.appendChild(svg('text', { x: 12, y: 40 }));
  const lineB = view.appendChild(svg('text', { x: 12, y: 56 }));
  for (const t of [lineA, lineB]) {
    t.style.fill = 'var(--color-ink)';
    t.style.fontSize = '11px';
  }
  const cells = [];
  const marks = [];
  const fakes = [];
  for (let k = 0; k < TEXT.length; k += 1) {
    const x = X0 + (k % COLS) * CW;
    const y = TOP + Math.floor(k / COLS) * PITCH;
    const cell = svg('rect', { x, y, width: CW, height: 20 });
    const letter = svg('text', { x: x + CW / 2, y: y + 14, 'text-anchor': 'middle' }, show(TEXT[k]));
    letter.style.fill = 'var(--color-ink)';
    letter.style.fontFamily = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
    // Real matches are underlined just below the cell, false ones a little lower,
    // so that overlapping real and false matches both stay visible.
    const mark = svg('line', { x1: x + 2, y1: y + 23, x2: x + CW - 2, y2: y + 23 });
    const fake = svg('line', { x1: x + 2, y1: y + 28, x2: x + CW - 2, y2: y + 28 });
    mark.style.strokeWidth = '2.4';
    fake.style.strokeWidth = '2.4';
    view.append(cell, letter, mark, fake);
    cells.push(cell);
    marks.push(mark);
    fakes.push(fake);
  }
  figure.append(view);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'hash and bytes match'], ['live-rule', 'hash matches, bytes do not']]) {
    const item = html('li');
    const i = html('i', cls);
    i.style.borderTopWidth = '3px';
    item.append(i, label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Base B'));
  const choices = new Map();
  for (const base of BASES) {
    const button = html('button', null, String(base));
    button.type = 'button';
    button.setAttribute('aria-pressed', String(base === BASES[0]));
    choice.append(button);
    choices.set(base, button);
  }
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueAt = stat('window at');
  const valueH = stat('hash H');
  const valueHits = stat('real / false');
  const valueMul = stat('mults: roll / redo');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  const last = TEXT.length - W;
  let base = BASES[0];
  let at = 0;
  let timer = 0;

  function draw() {
    const top = power(base, W - 1);
    const target = hashOf(PATTERN, base);
    const h = hashOf(TEXT.slice(at, at + W), base);
    title.textContent = `Window of ${W} bytes, mod ${P}, base ${base}, c = ${top}`;
    if (at === 0) {
      lineA.textContent = `pattern “${PATTERN}” hashes to ${target}; c = ${base}⁵ mod ${P} = ${top}`;
      lineB.textContent = `first window, by Horner: H = ${h}`;
    } else {
      const prev = hashOf(TEXT.slice(at - 1, at - 1 + W), base);
      const out = TEXT[at - 1];
      const inn = TEXT[at + W - 1];
      const t1 = (((prev - code(out) * top) % P) + P) % P;
      lineA.textContent = `drop “${show(out)}”: (${prev} − ${code(out)}·${top}) mod ${P} = ${t1}`;
      lineB.textContent = `add “${show(inn)}”: (${t1}·${base} + ${code(inn)}) mod ${P} = ${h}`;
    }
    let real = 0;
    let fake = 0;
    for (let k = 0; k < TEXT.length; k += 1) {
      const inwin = k >= at && k < at + W;
      cells[k].style.fill = inwin ? 'var(--color-ink)' : 'var(--color-figure)';
      cells[k].style.fillOpacity = inwin ? '0.1' : '1';
      cells[k].style.stroke = inwin ? 'var(--color-ink)' : 'var(--color-rule)';
      cells[k].style.strokeWidth = inwin ? '1.4' : '0.8';
      marks[k].style.stroke = 'none';
      fakes[k].style.stroke = 'none';
    }
    for (let j = 0; j <= at; j += 1) {
      if (hashOf(TEXT.slice(j, j + W), base) !== target) continue;
      const ok = TEXT.slice(j, j + W) === PATTERN;
      if (ok) real += 1;
      else fake += 1;
      for (let k = j; k < j + W; k += 1) (ok ? marks : fakes)[k].style.stroke = ok ? 'var(--color-plot-goal)' : 'var(--color-plot-rule)';
    }
    valueAt.textContent = String(at);
    valueH.textContent = String(h);
    valueHits.textContent = `${real} / ${fake}`;
    valueMul.textContent = `${W + 2 * at} / ${W * (at + 1)}`;
    figure.classList.toggle('is-best', at === last);
    step.disabled = at === last;
    const bytes = TEXT.slice(at, at + W);
    let text;
    if (h === target && bytes === PATTERN) text = `Window ${at} hashes to ${h}, the pattern's hash, and its bytes are “${PATTERN}”: a real match.`;
    else if (h === target) text = `Window ${at}, “${bytes}”, hashes to ${h} like “${PATTERN}”, but its bytes differ: a false match. Base ${base} is a root of the difference of the two polynomials, one of at most ${W - 1} bad bases out of ${P}. Checking the bytes catches it.`;
    else if (at === 0) text = `Press Play or Step to slide the window one byte at a time. Each step costs two multiplications, whatever the window length.`;
    else if (at === last) text = `Done: ${real} real and ${fake} false match${fake === 1 ? '' : 'es'} for base ${base}. Rolling cost ${W + 2 * at} multiplications, hashing every window afresh ${W * (at + 1)}; the gap grows with the window length. ${base === 34 ? 'Try base 7, which matches “he win” twice, or 35, which has no false match.' : base === 7 ? '“he win” occurs twice, so a bad base for it fails twice.' : 'No false match: for any given pair of windows, almost every base is good.'}`;
    else text = `Window ${at}: H = ${h}, not ${target}, so no byte comparison is needed.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function advance() {
    if (at < last) at += 1;
    draw();
  }
  function tick() {
    if (!figure.isConnected) return stop();
    advance();
    if (at < last) timer = setTimeout(tick, hashOf(TEXT.slice(at, at + W), base) === hashOf(PATTERN, base) ? 1600 : 550);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (at === last) {
      at = 0;
      draw();
    }
    if (reduce) {
      // Without motion: the whole slide at once.
      at = last;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, 350);
  });
  step.addEventListener('click', () => {
    stop();
    advance();
  });
  reset.addEventListener('click', () => {
    stop();
    at = 0;
    draw();
  });
  for (const [b, button] of choices) {
    button.addEventListener('click', () => {
      stop();
      base = b;
      at = 0;
      for (const [other, o] of choices) o.setAttribute('aria-pressed', String(other === b));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="rolling"]')) mount(img);
