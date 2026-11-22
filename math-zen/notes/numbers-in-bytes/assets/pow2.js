// The movable version of pow2.svg, drawn by tools/figures/numbers-in-bytes.py.
//
// The test x != 0 && (x & (x - 1)) == 0 on the 16 bits of x, for x = 4,096,
// 6,144, 1 or 0. Step 1 writes x - 1 under x: the borrow turns the lowest 1 of
// x into 0 and every 0 below it into 1. Step 2 ANDs the two rows column by
// column. Step 3 gives the verdict. Play runs the steps, Step runs one, Reset
// starts over. Nothing moves until a button is pressed; with reduced motion the
// rows appear at once.
const NS = 'http://www.w3.org/2000/svg';
const XS = [4096, 6144, 1, 0];
const W = 14;
const H = 24;
const X0 = 92;
const cellX = (c) => X0 + c * W + (c >= 8 ? 6 : 0); // c = 0 is bit 15
const ROWS = [36, 76, 116];
const STEPS = 3;
const GAP = 1600;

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
const fmt = (n) => n.toLocaleString('en-US');
const sup = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

function addStyle() {
  if (document.getElementById('pow2-style')) return;
  const style = document.createElement('style');
  style.id = 'pow2-style';
  style.textContent = `
.live .pow2-cell { fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 0.8; transition: fill 220ms, opacity 220ms; }
.live .pow2-cell.is-one { fill: color-mix(in srgb, var(--color-plot-goal) 22%, var(--color-figure)); }
.live .pow2-cell.is-low { stroke: var(--color-plot-rule); stroke-width: 1.8; }
.live .pow2-cell.is-hidden, .live svg text.pow2-bit.is-hidden { opacity: 0; }
.live svg text.pow2-bit { font-family: var(--font-mono); font-size: 11px; transition: opacity 220ms; }
.live svg text.pow2-bit.is-one { fill: var(--color-ink); }
.live svg text.pow2-name { fill: var(--color-ink); font-family: var(--font-mono); font-size: 11px; transition: opacity 220ms; }
.live svg text.pow2-value { font-size: 10px; transition: opacity 220ms; }
.live svg text.pow2-name.is-hidden, .live svg text.pow2-value.is-hidden { opacity: 0; }
.live svg text.pow2-low { fill: var(--color-plot-rule); font-size: 9px; }
.live svg text.pow2-verdict { font-size: 12px; font-weight: 600; }
.live svg text.pow2-verdict.is-yes { fill: var(--color-plot-goal); }
.live svg text.pow2-verdict.is-no { fill: var(--color-plot-rule); }
.live .pow2-rule { stroke: var(--color-ink); stroke-width: 1; transition: opacity 220ms; }
.live .pow2-rule.is-hidden { opacity: 0; }
.live .live-controls.pow2-controls button:disabled { opacity: 0.45; cursor: default; }
@media (prefers-reduced-motion: reduce) {
  .live .pow2-cell, .live svg text.pow2-bit, .live svg text.pow2-name, .live svg text.pow2-value, .live .pow2-rule { transition: none; }
}`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 186', role: 'img', 'aria-label': 'Three rows of 16 bits: x, then x minus 1, then x AND (x minus 1), with the lowest 1 bit of x marked. A line under them says whether x is a power of two.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  const low = view.appendChild(svg('text', { y: 33, 'text-anchor': 'middle', class: 'pow2-low' }));
  const rows = ROWS.map((y, r) => {
    const name = view.appendChild(svg('text', { x: 12, y: y + 11, class: 'pow2-name' }, ['x', 'x − 1', 'x & (x − 1)'][r]));
    const value = view.appendChild(svg('text', { x: 12, y: y + 25, class: 'pow2-value' }));
    const cells = [];
    for (let c = 0; c < 16; c += 1) {
      const rect = view.appendChild(svg('rect', { x: cellX(c), y, width: W, height: H, rx: 1.5, class: 'pow2-cell' }));
      const text = view.appendChild(svg('text', { x: cellX(c) + W / 2, y: y + 16, 'text-anchor': 'middle', class: 'pow2-bit' }));
      cells.push({ rect, text });
    }
    return { name, value, cells };
  });
  const rule = view.appendChild(svg('line', { x1: X0, y1: 108, x2: cellX(15) + W, y2: 108, class: 'pow2-rule' }));
  const verdict = view.appendChild(svg('text', { x: 170, y: 172, 'text-anchor': 'middle', class: 'pow2-verdict' }));
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'x'));
  const choices = new Map();
  for (const x of XS) {
    const button = html('button', null, fmt(x));
    button.type = 'button';
    button.setAttribute('aria-pressed', String(x === XS[0]));
    choice.append(button);
    choices.set(x, button);
  }
  options.append(choice);

  const controls = html('div', 'live-controls pow2-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueX = stat('x');
  const valueM = stat('x − 1');
  const valueA = stat('x & (x − 1)');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, stats, say);

  let x = XS[0];
  let done = 0;
  let timer = 0;
  let animate = false;

  function draw() {
    const minus = (x - 1) & 0xffff; // 16 bits: 0 - 1 wraps to all ones
    const and = x & minus;
    const lowest = x ? Math.log2(x & -x) : -1; // the bit number of the lowest 1 of x
    const yes = x !== 0 && and === 0;
    title.textContent = `Is ${fmt(x)} a power of two?`;
    const words = [x, minus, and];
    rows.forEach((row, r) => {
      const shown = done >= r;
      row.name.classList.toggle('is-hidden', !shown);
      row.value.classList.toggle('is-hidden', !shown);
      row.value.textContent = fmt(words[r]);
      row.cells.forEach(({ rect, text }, c) => {
        const bit = (words[r] >> (15 - c)) & 1;
        for (const node of [rect, text]) {
          node.classList.toggle('is-hidden', !shown);
          node.classList.toggle('is-one', bit === 1);
        }
        rect.classList.toggle('is-low', r < 2 && done >= 1 && 15 - c === lowest);
        text.textContent = String(bit);
        // The new row fills from the right, as a borrow or a column-by-column AND would.
        const delay = animate && done === r && r > 0 && !reduce ? `${c >= 0 ? (15 - c) * 45 : 0}ms` : '0ms';
        rect.style.transitionDelay = delay;
        text.style.transitionDelay = delay;
      });
    });
    rule.classList.toggle('is-hidden', done < 2);
    if (lowest >= 0 && done >= 1) {
      low.setAttribute('x', String(cellX(15 - lowest) + W / 2));
      low.textContent = `bit ${lowest}`;
    } else low.textContent = '';
    verdict.classList.toggle('is-yes', yes);
    verdict.classList.toggle('is-no', !yes);
    verdict.textContent = done < 3 ? '' : x === 0
      ? 'the AND is 0, but x = 0: not a power of two'
      : yes ? 'x ≠ 0 and the AND is 0: a power of two' : `the AND is ${fmt(and)}, not 0: not a power of two`;
    valueX.textContent = fmt(x);
    valueM.textContent = done >= 1 ? fmt(minus) : '–';
    valueA.textContent = done >= 2 ? fmt(and) : '–';
    step.disabled = done === STEPS;
    figure.classList.toggle('is-best', done === STEPS && yes);
    const ones = x.toString(2).split('').filter((b) => b === '1').length;
    let text;
    if (done === 0) text = `x = ${fmt(x)} in 16 bits has ${ones === 0 ? 'no 1 bit at all' : ones === 1 ? `a single 1, at bit ${lowest}` : `${ones} bits set`}. A power of two has exactly one.`;
    else if (done === 1) text = x === 0
      ? 'x − 1 has nothing to borrow from: in 16 unsigned bits, 0 − 1 wraps around to all ones, 65,535.'
      : `Subtracting 1 borrows from the lowest 1, bit ${lowest}: it becomes 0 and every 0 below it becomes 1. The bits above it stay as they are.`;
    else if (done === 2) text = x === 0
      ? 'x has no 1 bit, so the AND is 0 whatever x − 1 is.'
      : ones === 1 ? 'Column by column, x and x − 1 never both have a 1: the AND is 0.' : `Bit ${lowest} is gone, but the higher 1s of x survive in x − 1, so the AND keeps them: ${fmt(and)}.`;
    else text = x === 0
      ? 'Without the x != 0 part the test would call 0 a power of two. It is not, so the test checks x first.'
      : yes ? `${fmt(x)} = 2${sup(lowest)}. The test took one subtraction, one AND and two comparisons, whatever the value.` : `x & (x − 1) clears only the lowest 1 of x. Something is left, so x had more than one 1.`;
    if (say.textContent !== text) say.textContent = text;
    animate = false;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function advance() {
    if (done < STEPS) done += 1;
    animate = true;
    draw();
  }
  function tick() {
    if (!figure.isConnected) return stop();
    advance();
    if (done < STEPS) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === STEPS) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = STEPS;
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
    done = 0;
    draw();
  });
  for (const [value, button] of choices) {
    button.addEventListener('click', () => {
      stop();
      x = value;
      done = 0;
      for (const [other, b] of choices) b.setAttribute('aria-pressed', String(other === value));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="pow2"]')) mount(img);
