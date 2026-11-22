// The moving version of softmax.svg.
//
// Three scores (cat, dog, fox) on the left become three probabilities on the
// right: exponentiate each score divided by the temperature T, then divide by
// the sum. Drag a bar or use the sliders to change a score; the two buttons add
// 1 to every score or take 1 away, which changes the sum but not one
// probability. Play sweeps the temperature once through 5, where the
// probabilities even out, and 0.2, where the largest score takes nearly
// everything, and stops where it started. With
// reduced motion, Play steps through the temperatures of the note's table
// instead. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const NAMES = ['cat', 'dog', 'fox'];
const ZX = [44, 86, 128];
const PX = [222, 264, 306];
const BAR = 26;
const ZR = [-4, 4];
const ZTOP = 56;
const ZBOT = 200;
const ZERO = (ZTOP + ZBOT) / 2;
const PBASE = 200;
const PTOP = 60;
const START = [2, 1, 0.1];
const TMIN = 0.2;
const TMAX = 5;
const STEPS = [0.25, 0.5, 1, 2, 5]; // the temperatures of the note's table

const Yz = (v) => ZERO - (v * (ZBOT - ZTOP)) / (ZR[1] - ZR[0]);
const zAt = (y) => ((ZERO - y) * (ZR[1] - ZR[0])) / (ZBOT - ZTOP);
const Yp = (v) => PBASE - v * (PBASE - PTOP);
// The temperature slider is on a log scale: 0 is T = 0.2, 50 is T = 1, 100 is T = 5.
const tOf = (v) => TMIN * (TMAX / TMIN) ** (v / 100);
const vOf = (t) => (100 * Math.log(t / TMIN)) / Math.log(TMAX / TMIN);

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
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value); };
const num = (v, d = 2) => v.toFixed(d).replace('-', '−');
const halo = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';
const softmax = (z, t) => {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp((v - m) / t));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
};

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 250', role: 'img', 'aria-label': 'Three scores drawn as bars, and the three probabilities that softmax makes of them.' });
  const ink = 'fill: var(--color-ink); font-weight: 600';
  const frame = svg('g');
  frame.append(svg('line', { x1: 20, y1: ZTOP, x2: 20, y2: ZBOT, class: 'live-axis', style: 'stroke-width: 1' }));
  for (const t of [-4, 0, 4]) {
    frame.append(svg('line', { x1: 16, y1: Yz(t), x2: 20, y2: Yz(t), class: 'live-axis', style: 'stroke-width: 1' }));
    frame.append(svg('text', { x: 13, y: Yz(t) + 4, 'text-anchor': 'end' }, String(t).replace('-', '−')));
  }
  frame.append(svg('line', { x1: 24, y1: ZERO, x2: 150, y2: ZERO, class: 'live-stroke', style: 'stroke: var(--color-rule); stroke-width: 1' }));
  frame.append(svg('path', { d: 'M156 118L196 118M190 113L196 118L190 123', class: 'live-head', style: 'stroke: var(--color-muted); stroke-width: 1.4' }));
  frame.append(svg('text', { x: 176, y: 108, 'text-anchor': 'middle', style: 'fill: var(--color-ink)' }, 'exp'));
  frame.append(svg('text', { x: 176, y: 138, 'text-anchor': 'middle', style: 'fill: var(--color-ink)' }, '÷ sum'));
  frame.append(svg('line', { x1: 202, y1: PBASE, x2: 328, y2: PBASE, class: 'live-axis', style: 'stroke-width: 1' }));
  frame.append(svg('line', { x1: 202, y1: PTOP, x2: 328, y2: PTOP, class: 'live-stroke', style: 'stroke: var(--color-rule); stroke-width: 1; stroke-dasharray: 3 4' }));
  frame.append(svg('text', { x: 330, y: PTOP - 4, 'text-anchor': 'end' }, '1'));
  NAMES.forEach((name, j) => {
    frame.append(svg('text', { x: ZX[j], y: 218, 'text-anchor': 'middle' }, name));
    frame.append(svg('text', { x: PX[j], y: 218, 'text-anchor': 'middle' }, name));
  });
  frame.append(svg('text', { x: 86, y: 238, 'text-anchor': 'middle', style: 'fill: var(--color-ink)' }, 'scores z'));
  frame.append(svg('text', { x: 264, y: 238, 'text-anchor': 'middle', style: 'fill: var(--color-ink)' }, 'probabilities p'));
  const barStyle = (o) => `fill: var(--color-plot-goal); fill-opacity: ${o}; stroke: var(--color-plot-goal); stroke-width: 1.3`;
  const zBars = NAMES.map(() => svg('rect', { width: BAR, style: barStyle(0.22) }));
  const pBars = NAMES.map(() => svg('rect', { width: BAR, style: barStyle(0.55) }));
  const zText = NAMES.map(() => svg('text', { 'text-anchor': 'middle', style: `${ink}; ${halo}` }));
  const pText = NAMES.map(() => svg('text', { 'text-anchor': 'middle', style: `${ink}; ${halo}` }));
  const handles = NAMES.map((_, j) => svg('rect', { x: ZX[j] - 20, width: 40, height: 32, class: 'live-handle' }));
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(frame, ...zBars, ...pBars, ...zText, ...pText, ...handles, title);
  figure.append(view);

  const options = html('div', 'live-options');
  const shift = html('div', 'live-choice');
  shift.append(html('span', null, 'Every score'));
  const shifts = [-1, 1].map((d) => {
    const b = html('button', null, d > 0 ? '+1' : '−1');
    b.type = 'button';
    b.setAttribute('aria-label', d > 0 ? 'Add 1 to every score' : 'Take 1 from every score');
    shift.append(b);
    return [b, d];
  });
  const reset = html('button', null, 'Reset');
  reset.type = 'button';
  shift.append(reset);
  options.append(shift);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  controls.append(play);
  const sliders = html('div');
  sliders.style.cssText = 'display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 var(--space-sm); flex: 1 1 100%; min-width: 0';
  const slider = (caption, min, max, step) => {
    const label = html('label');
    label.style.cssText = 'display: flex; flex-direction: column; font-size: var(--text-xs); min-width: 0';
    const text = html('span', null, caption);
    const range = html('input');
    Object.assign(range, { type: 'range', min: String(min), max: String(max), step: String(step) });
    range.style.cssText = 'flex: none; width: 100%; min-width: 0; height: 28px';
    label.append(text, range);
    sliders.append(label);
    return [range, text];
  };
  const ranges = NAMES.map((name) => slider(`score of ${name}`, ZR[0], ZR[1], 0.1));
  const [tRange, tCaption] = slider('temperature T', 0, 100, 1);
  controls.append(sliders);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const tValue = stat('temperature T');
  const sumValue = stat('Σ exp(z/T)');
  const topValue = stat('largest p');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, stats, say);

  let z = [...START];
  let t = 1;
  let shifted = 0; // the last shift, for the sentence under the picture
  let running = false;
  let clock = 0;
  let last = 0;
  let phase = 0;
  let step = 0;

  function draw() {
    const p = softmax(z, t);
    const sum = z.reduce((s, v) => s + Math.exp(v / t), 0);
    NAMES.forEach((_, j) => {
      const [top, bot] = [Yz(z[j]), ZERO].sort((a, b) => a - b);
      set(zBars[j], { x: ZX[j] - BAR / 2, y: top.toFixed(1), height: Math.max(0.5, bot - top).toFixed(1) });
      set(zText[j], { x: ZX[j], y: (z[j] >= 0 ? Yz(z[j]) - 6 : Yz(z[j]) + 15).toFixed(1) });
      zText[j].textContent = num(z[j], 1);
      set(handles[j], { y: (Yz(z[j]) - 16).toFixed(1) });
      set(pBars[j], { x: PX[j] - BAR / 2, y: Yp(p[j]).toFixed(1), height: Math.max(0.5, PBASE - Yp(p[j])).toFixed(1) });
      set(pText[j], { x: PX[j], y: (Yp(p[j]) - 6).toFixed(1) });
      pText[j].textContent = p[j].toFixed(2);
      ranges[j][0].value = String(z[j]);
      ranges[j][0].setAttribute('aria-valuetext', `${num(z[j], 1)}, probability ${p[j].toFixed(2)}`);
    });
    tRange.value = String(Math.round(vOf(t)));
    tRange.setAttribute('aria-valuetext', `T = ${t.toFixed(2)}`);
    tCaption.textContent = `temperature T = ${t.toFixed(2)}`;
    title.textContent = `Scores to probabilities, T = ${t < 0.995 || t > 1.005 ? t.toFixed(2) : '1'}`;
    tValue.textContent = t.toFixed(2);
    sumValue.textContent = sum < 1000 ? num(sum) : sum.toExponential(1).replace('e+', '·10^');
    topValue.textContent = Math.max(...p).toFixed(2);
    for (const [b, d] of shifts) b.disabled = z.some((v) => v + d > ZR[1] + 1e-9 || v + d < ZR[0] - 1e-9);

    const order = [0, 1, 2].sort((a, b) => z[b] - z[a]);
    const [a, b] = order;
    const ratio = Math.exp((z[a] - z[b]) / t);
    let text;
    if (shifted) {
      text = `Every score moved by ${shifted > 0 ? '+1' : '−1'}, so every exp(z/T) was multiplied by the same factor and the sum changed, but not one probability did. Only differences between scores matter.`;
    } else if (t < 0.4) {
      text = `A low temperature stretches every gap: ${NAMES[a]} takes ${p[a].toFixed(2)} of the probability. As T goes to 0, softmax becomes "pick the largest score".`;
    } else if (t > 2.5) {
      text = `A high temperature shrinks every gap: the probabilities even out towards 1/3 each. As T grows, softmax forgets the scores.`;
    } else {
      const power = t > 0.995 && t < 1.005 ? num(z[a] - z[b], 1) : `${num(z[a] - z[b], 1)}/${t.toFixed(2)}`;
      text = `${NAMES[a]} is ${num(z[a] - z[b], 1)} above ${NAMES[b]}, so its probability is e^(${power}) = ${ratio < 1000 ? ratio.toFixed(2) : ratio.toExponential(1)} times as large: ${p[a].toFixed(2)} against ${p[b].toFixed(2)}. A gap in score is a ratio in probability.`;
    }
    text = text[0].toUpperCase() + text.slice(1);
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
  }
  // Play: log T swings as a sine between log 0.2 and log 5, starting from where it is.
  function sweep(now) {
    if (!running || !figure.isConnected) return;
    clock += Math.max(0, Math.min(50, now - last)) / 1000;
    last = now;
    const done = clock * 0.6 >= 2 * Math.PI; // one full swing
    t = Math.exp(Math.log(TMAX) * Math.sin(phase + Math.min(clock * 0.6, 2 * Math.PI)));
    t = Math.min(TMAX, Math.max(TMIN, t));
    draw();
    if (done) return stop();
    requestAnimationFrame(sweep);
  }
  play.addEventListener('click', () => {
    shifted = 0;
    if (running) return stop();
    if (reduce) {
      t = STEPS[step % STEPS.length];
      step += 1;
      return draw();
    }
    phase = Math.asin(Math.max(-1, Math.min(1, Math.log(t) / Math.log(TMAX))));
    clock = 0;
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(sweep);
  });
  ranges.forEach(([range], j) => range.addEventListener('input', () => {
    stop();
    shifted = 0;
    z[j] = Number(range.value);
    draw();
  }));
  tRange.addEventListener('input', () => {
    stop();
    shifted = 0;
    t = tOf(Number(tRange.value));
    draw();
  });
  for (const [b, d] of shifts) {
    b.addEventListener('click', () => {
      z = z.map((v) => Math.round((v + d) * 10) / 10);
      shifted = d;
      draw();
    });
  }
  reset.addEventListener('click', () => {
    stop();
    z = [...START];
    t = 1;
    shifted = 0;
    draw();
  });
  handles.forEach((handle, j) => {
    const follow = (event) => {
      const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
      z[j] = Math.round(Math.max(ZR[0], Math.min(ZR[1], zAt(pt.y))) * 10) / 10;
      shifted = 0;
      draw();
    };
    handle.addEventListener('pointerdown', (event) => {
      stop();
      handle.setPointerCapture(event.pointerId);
      figure.classList.add('is-dragging');
      follow(event);
    });
    handle.addEventListener('pointermove', (event) => { if (handle.hasPointerCapture(event.pointerId)) follow(event); });
    const release = () => figure.classList.remove('is-dragging');
    handle.addEventListener('pointerup', release);
    handle.addEventListener('pointercancel', release);
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="softmax"]')) mount(img);
