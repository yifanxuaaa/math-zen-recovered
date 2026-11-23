// The movable version of numberline.svg, drawn by tools/figures/floating-point-numbers.py.
//
// Steps 0 to 4 show a toy floating-point format with 3 fraction bits instead
// of 52, so that each power of two holds 8 values and the dots can be seen:
// the values 2^i × (1 + m/8), for m = 0..7 and i from −4 to 4, and 32. The
// axis is a true number line from 0 to R, with R = 2, 4, 8, 16, 32: each Step
// zooms out by a factor of 2, the old dots slide towards 0 and the next power
// of two comes in from the right with its values twice as far apart. At R = 32
// the gap is 2 and the odd integers 17 to 31, which have no value, are open
// dots. Step 5 shows the real doubles near 2^53, where the same happens. Play
// runs the steps, Step runs one, Reset starts over. Nothing moves until a
// button is pressed; with reduced motion the zoom jumps instead of sliding.
const NS = 'http://www.w3.org/2000/svg';
const X0 = 18;
const X1 = 342;
const Y = 112;
const RS = [2, 4, 8, 16, 32];
const STEPS = 5;
const GAP = 1700;
const ZOOM = 700;
const VALUES = [];
for (let i = -4; i <= 4; i += 1) for (let m = 0; m < 8; m += 1) VALUES.push(2 ** i * (1 + m / 8));
VALUES.push(32);
const ODD = [17, 19, 21, 23, 25, 27, 29, 31];
const frac = (v) => (v >= 1 ? String(v) : `1/${1 / v}`);
const tick = (v) => String(Math.round(v * 100) / 100);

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

function addStyle() {
  if (document.getElementById('numberline-style')) return;
  const style = document.createElement('style');
  style.id = 'numberline-style';
  style.textContent = `
.live .numberline-dot { fill: var(--color-plot-goal); stroke: var(--color-plot-goal); stroke-width: 1; }
.live .numberline-hole { fill: var(--color-figure); stroke: var(--color-plot-rule); stroke-width: 1.4; }
.live .numberline-bracket { fill: none; stroke: var(--color-muted); stroke-width: 1.2; }
.live .numberline-mark { fill: none; stroke: var(--color-plot-rule); stroke-width: 1.2; stroke-dasharray: 3 3; }
.live svg text.numberline-gap { fill: var(--color-plot-goal); font-size: 13px; }
.live svg text.numberline-power { fill: var(--color-plot-rule); font-size: 13px; font-weight: 600; }
.live svg text.numberline-value { fill: var(--color-ink); font-size: 13px; }
.live svg .numberline-fade { transition: opacity 300ms; }
.live svg .numberline-hidden { opacity: 0; }
.live .live-controls.numberline-controls button:disabled { opacity: 0.45; cursor: default; }
.live .numberline-stats dd { white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .live svg .numberline-fade { transition: none; } }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 360 214', role: 'img', 'aria-label': 'A number line from 0 with the values of a toy floating-point format as dots; each step zooms out by a factor of 2. The last step shows the real doubles near 2^53.' });
  const clipId = `numberline-clip-${Math.random().toString(36).slice(2, 8)}`;
  const defs = view.appendChild(svg('defs'));
  const clip = defs.appendChild(svg('clipPath', { id: clipId }));
  clip.append(svg('rect', { x: X0 - 6, y: 0, width: X1 - X0 + 12, height: 214 }));
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));

  // The toy scene.
  const toy = view.appendChild(svg('g', { class: 'numberline-fade' }));
  toy.append(svg('line', { x1: X0 - 6, y1: Y, x2: X1 + 6, y2: Y, class: 'live-axis' }));
  const toyBrackets = toy.appendChild(svg('g', { class: 'numberline-fade' }));
  const bx = (q) => X0 + q * (X1 - X0);
  for (const [a, b] of [[0.25, 0.5], [0.5, 1]]) toyBrackets.append(svg('path', { d: `M${bx(a) + 2} ${Y - 21}V${Y - 26}H${bx(b) - 2}V${Y - 21}`, class: 'numberline-bracket' }));
  const gapLeft = toyBrackets.appendChild(svg('text', { x: (bx(0.25) + bx(0.5)) / 2, y: Y - 32, 'text-anchor': 'middle', class: 'numberline-gap' }));
  const gapRight = toyBrackets.appendChild(svg('text', { x: (bx(0.5) + bx(1)) / 2, y: Y - 32, 'text-anchor': 'middle', class: 'numberline-gap' }));
  const dotsGroup = toy.appendChild(svg('g', { 'clip-path': `url(#${clipId})` }));
  const holes = ODD.map((v) => ({ v, node: dotsGroup.appendChild(svg('circle', { cy: Y, r: 3.2, class: 'numberline-hole' })) }));
  const dots = VALUES.map((v) => ({ v, node: dotsGroup.appendChild(svg('circle', { cy: Y, r: 3.2, class: 'numberline-dot' })) }));
  const ticks = toy.appendChild(svg('g', { class: 'numberline-fade' }));
  const tickLabels = [0, 1, 2, 3, 4].map((q) => {
    ticks.append(svg('line', { x1: bx(q / 4), y1: Y + 5, x2: bx(q / 4), y2: Y + 9, class: 'live-axis' }));
    return ticks.appendChild(svg('text', { x: bx(q / 4), y: Y + 25, 'text-anchor': 'middle' }));
  });
  const toyNote = toy.appendChild(svg('text', { x: 180, y: Y + 50, 'text-anchor': 'middle' }));
  toy.append(svg('circle', { cx: 28, cy: Y + 82, r: 4, class: 'numberline-dot' }));
  toy.append(svg('text', { x: 38, y: Y + 86 }, 'a value'));
  const toyHoleKey = toy.appendChild(svg('g', { class: 'numberline-fade' }));
  toyHoleKey.append(svg('circle', { cx: 118, cy: Y + 82, r: 3.5, class: 'numberline-hole' }));
  toyHoleKey.append(svg('text', { x: 128, y: Y + 86 }, 'an integer with no value'));

  // The real scene: the doubles near 2^53, offsets −8 to +8.
  const real = view.appendChild(svg('g', { class: 'numberline-fade numberline-hidden' }));
  const unit = (X1 - X0) / 16;
  const RX = (off) => X0 + (off + 8) * unit;
  real.append(svg('line', { x1: X0 - 6, y1: Y, x2: X1 + 6, y2: Y, class: 'live-axis' }));
  real.append(svg('line', { x1: RX(0), y1: Y - 40, x2: RX(0), y2: Y + 6, class: 'numberline-mark' }));
  real.append(svg('text', { x: RX(0), y: Y - 46, 'text-anchor': 'middle', class: 'numberline-power' }, '2^53'));
  for (const [a, b, label] of [[-8, -1, 'gap 1'], [2, 8, 'gap 2']]) {
    real.append(svg('path', { d: `M${RX(a)} ${Y - 19}V${Y - 24}H${RX(b)}V${Y - 19}`, class: 'numberline-bracket' }));
    real.append(svg('text', { x: (RX(a) + RX(b)) / 2, y: Y - 30, 'text-anchor': 'middle', class: 'numberline-gap' }, label));
  }
  for (const off of [-8, -7, -6, -5, -4, -3, -2, -1, 0, 2, 4, 6, 8]) real.append(svg('circle', { cx: RX(off), cy: Y, r: 4, class: 'numberline-dot' }));
  for (const off of [1, 3, 5, 7]) real.append(svg('circle', { cx: RX(off), cy: Y, r: 3.5, class: 'numberline-hole' }));
  for (let off = -8; off <= 8; off += 2) real.append(svg('text', { x: RX(off), y: Y + 22, 'text-anchor': 'middle' }, off === 0 ? '0' : off > 0 ? `+${off}` : `−${-off}`));
  real.append(svg('text', { x: 180, y: Y + 42, 'text-anchor': 'middle' }, 'distance from 2^53'));
  real.append(svg('text', { x: 180, y: Y + 64, 'text-anchor': 'middle', class: 'numberline-value' }, '2^53 = 9,007,199,254,740,992'));
  real.append(svg('circle', { cx: 28, cy: Y + 82, r: 4, class: 'numberline-dot' }));
  real.append(svg('text', { x: 38, y: Y + 86 }, 'a double'));
  real.append(svg('circle', { cx: 118, cy: Y + 82, r: 3.5, class: 'numberline-hole' }));
  real.append(svg('text', { x: 128, y: Y + 86 }, 'an integer with no double'));
  figure.append(view);

  const controls = html('div', 'live-controls numberline-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats numberline-stats');
  const stat = (name) => {
    const row = html('div');
    const dd = html('dd');
    row.append(html('dt', null, name), dd);
    stats.append(row);
    return dd;
  };
  const statWindow = stat('line');
  const statLeft = stat('left gap');
  const statRight = stat('right gap');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(controls, stats, say);

  let done = 0;
  let shownR = RS[0];
  let timer = 0;
  let frame = 0;

  function place(R) {
    shownR = R;
    const x = (v) => X0 + (v / R) * (X1 - X0);
    for (const { v, node } of dots) {
      node.setAttribute('cx', x(v).toFixed(2));
      node.style.opacity = v <= R * 1.0001 ? '1' : '0';
    }
    for (const { v, node } of holes) {
      node.setAttribute('cx', x(v).toFixed(2));
      node.style.opacity = R >= 32 ? '1' : '0';
    }
  }
  function zoomTo(R) {
    cancelAnimationFrame(frame);
    const from = shownR;
    if (reduce || from === R) return place(R);
    const start = performance.now();
    const move = (now) => {
      const t = Math.min(1, (now - start) / ZOOM);
      const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      place(from * (R / from) ** ease); // even in log scale, so each half of the zoom looks alike
      if (t < 1) frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
  }

  function draw() {
    const isReal = done === STEPS;
    toy.classList.toggle('numberline-hidden', isReal);
    real.classList.toggle('numberline-hidden', !isReal);
    step.disabled = done === STEPS;
    figure.classList.toggle('is-best', isReal);
    let text;
    if (isReal) {
      title.textContent = 'A double: the same at 2^53';
      statWindow.textContent = '2^53 ± 8';
      statLeft.textContent = '1';
      statRight.textContent = '2';
      text = 'A double has 52 fraction bits instead of 3, so the same happens at 2^53 = 9,007,199,254,740,992 instead of 16. Below it the doubles are 1 apart and every integer is one; above it they are 2 apart, and 2^53 + 1 has no double.';
    } else {
      const R = RS[done];
      title.textContent = `A toy format with 3 fraction bits, 0 to ${R}`;
      zoomTo(R);
      tickLabels.forEach((node, q) => { node.textContent = tick((R * q) / 4); });
      gapLeft.textContent = `gap ${frac(R / 32)}`;
      gapRight.textContent = `gap ${frac(R / 16)}`;
      toyNote.textContent = `8 values from ${tick(R / 4)} to ${tick(R / 2)}, 8 from ${tick(R / 2)} to ${R}`;
      toyHoleKey.classList.toggle('numberline-hidden', R < 32);
      statWindow.textContent = `0 to ${R}`;
      statLeft.textContent = frac(R / 32);
      statRight.textContent = frac(R / 16);
      if (done === 0) text = 'A toy format that keeps 3 fraction bits holds 8 values in each power of two: from 1 up to 2 they are 1/8 apart, from 1/2 up to 1 they are 1/16 apart, and below that they crowd towards 0. Press Step to zoom out by 2.';
      else if (R < 16) text = `Zoomed out to 0–${R}, on a true scale: the old dots slid towards 0, and the 8 values from ${R / 2} up to ${R} came in ${frac(R / 16)} apart, twice the gap of those just below.`;
      else if (R === 16) text = 'Zoomed out to 0–16: from 8 up to 16 the gap is 1, so these 8 values are exactly the integers 8 to 15.';
      else text = 'Zoomed out to 0–32: from 16 up to 32 the gap is 2, and the odd integers 17, 19, …, 31 have no value. In this toy format 16 plays the part of 2^53. Step once more to see a real double.';
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tickPlay() {
    if (!figure.isConnected) return stop();
    if (done < STEPS) done += 1;
    draw();
    if (done < STEPS) timer = setTimeout(tickPlay, GAP);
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
    timer = setTimeout(tickPlay, 500);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < STEPS) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });

  place(RS[0]);
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="numberline"]')) mount(img);
