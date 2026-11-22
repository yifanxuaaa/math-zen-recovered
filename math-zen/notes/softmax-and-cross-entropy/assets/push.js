// The moving version of push.svg.
//
// Three scores (cat, dog, fox), their softmax probabilities against the one-hot
// target, and an arrow on each score: the push -dL/dz that a gradient step
// gives it. With cross-entropy the push is y - p, so the true class is pulled
// up by 1 - p and every other class is pushed down by its own probability.
// Play takes gradient steps of size 1 and the arrows carry the scores along;
// the plot below follows p(true class) step by step, for cross-entropy and for
// squared error from the same start. Switch the loss to see the other run in
// the picture. Drag a score, use the sliders or pick another true class to
// start again from there. With reduced motion, Play becomes "Next step" and
// each step appears at once. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const NAMES = ['cat', 'dog', 'fox'];
const X = [80, 175, 270];
const ZR = [-5, 5];
const ZTOP = 56; // low enough that the longest push up stays clear of the title
const ZBOT = 146;
const ZERO = (ZTOP + ZBOT) / 2;
const UNIT = 40; // pixels of arrow per unit of push
const PBASE = 244;
const PTOP = 174;
const BAR = 34;
const PLOT = [40, 288, 324, 352];
const STEPS = 30;
const START = [-2, 3, 0]; // confidently wrong: the true class is cat
const SLIDE = 0.6; // the part of a step spent moving; the rest is a pause
const STEP_MS = 420;

const Yz = (v) => ZERO - (v * (ZBOT - ZTOP)) / (ZR[1] - ZR[0]);
const zAt = (y) => ((ZERO - y) * (ZR[1] - ZR[0])) / (ZBOT - ZTOP);
const Yp = (v) => PBASE - v * (PBASE - PTOP);
const Xs = (k) => PLOT[0] + (k / STEPS) * (PLOT[2] - PLOT[0]);
const Ys = (v) => PLOT[3] - v * (PLOT[3] - PLOT[1]);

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
const signed = (v) => `${v >= 0.005 ? '+' : v <= -0.005 ? '−' : ''}${Math.abs(v).toFixed(2)}`;
const halo = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';

const softmax = (z) => {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
};
const onehot = (c) => [0, 1, 2].map((j) => (j === c ? 1 : 0));
// dL/dz for each loss. Cross-entropy: p - y. Squared error L = sum (p_i - y_i)^2,
// through the softmax: dL/dz_j = 2 p_j [(p_j - y_j) - sum_i p_i (p_i - y_i)].
const GRAD = {
  ce: (z, c) => { const p = softmax(z); const y = onehot(c); return p.map((pj, j) => pj - y[j]); },
  mse: (z, c) => {
    const p = softmax(z);
    const y = onehot(c);
    const s = p.reduce((a, pi, i) => a + pi * (pi - y[i]), 0);
    return p.map((pj, j) => 2 * pj * ((pj - y[j]) - s));
  },
};
const LOSS = {
  ce: (p, c) => -Math.log(p[c]),
  mse: (p, c) => p.reduce((a, pi, i) => a + (pi - (i === c ? 1 : 0)) ** 2, 0),
};
const run = (z0, c, loss) => {
  const zs = [[...z0]];
  for (let k = 0; k < STEPS; k += 1) {
    const z = zs[k];
    const g = GRAD[loss](z, c);
    zs.push(z.map((v, j) => v - g[j]));
  }
  return zs;
};

function mount(img) {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 372', role: 'img', 'aria-label': 'Three scores with an arrow on each for its push, their probabilities against the target, and the probability of the true class over thirty gradient steps.' });
  const ink = 'fill: var(--color-ink); font-weight: 600';
  const frame = svg('g');
  frame.append(svg('line', { x1: 34, y1: ZTOP, x2: 34, y2: ZBOT, class: 'live-axis', style: 'stroke-width: 1' }));
  for (const t of [-4, 0, 4]) {
    frame.append(svg('line', { x1: 30, y1: Yz(t), x2: 34, y2: Yz(t), class: 'live-axis', style: 'stroke-width: 1' }));
    frame.append(svg('text', { x: 27, y: Yz(t) + 4, 'text-anchor': 'end' }, String(t).replace('-', '−')));
  }
  frame.append(svg('line', { x1: 38, y1: ZERO, x2: 324, y2: ZERO, class: 'live-stroke', style: 'stroke: var(--color-rule); stroke-width: 1' }));
  frame.append(svg('line', { x1: 38, y1: PBASE, x2: 324, y2: PBASE, class: 'live-axis', style: 'stroke-width: 1' }));
  frame.append(svg('text', { x: 30, y: PTOP + 4, 'text-anchor': 'end' }, '1'));
  // the plot of p(true) by step
  frame.append(svg('line', { x1: PLOT[0], y1: PLOT[3], x2: PLOT[2], y2: PLOT[3], class: 'live-axis', style: 'stroke-width: 1' }));
  frame.append(svg('line', { x1: PLOT[0], y1: PLOT[1], x2: PLOT[0], y2: PLOT[3], class: 'live-axis', style: 'stroke-width: 1' }));
  frame.append(svg('line', { x1: PLOT[0], y1: PLOT[1], x2: PLOT[2], y2: PLOT[1], class: 'live-stroke', style: 'stroke: var(--color-rule); stroke-width: 1; stroke-dasharray: 3 4' }));
  for (const k of [0, 10, 20, 30]) {
    frame.append(svg('line', { x1: Xs(k), y1: PLOT[3], x2: Xs(k), y2: PLOT[3] + 4, class: 'live-axis', style: 'stroke-width: 1' }));
    frame.append(svg('text', { x: Xs(k), y: PLOT[3] + 16, 'text-anchor': 'middle' }, String(k)));
  }
  for (const v of [0, 1]) frame.append(svg('text', { x: PLOT[0] - 7, y: Ys(v) + 4, 'text-anchor': 'end' }, String(v)));
  frame.append(svg('text', { x: (Xs(20) + Xs(30)) / 2, y: PLOT[3] + 16, 'text-anchor': 'middle' }, 'step'));
  const plotName = svg('text', { x: PLOT[0] + 6, y: PLOT[1] - 6, style: ink });
  const keyCe = svg('text', { x: PLOT[0] + 60, y: PLOT[1] - 6, style: 'fill: var(--color-plot-goal); font-weight: 600' }, 'cross-entropy');
  const keyMse = svg('text', { x: PLOT[0] + 156, y: PLOT[1] - 6, style: 'fill: var(--color-plot-rule); font-weight: 600' }, 'squared error');
  const tracks = {
    mse: svg('path', { class: 'live-stroke live-rule live-dash', style: 'stroke-width: 1.8' }),
    ce: svg('path', { class: 'live-stroke live-goal', style: 'stroke-width: 2.2' }),
  };
  const marker = svg('circle', { r: 4.5, class: 'live-dot' });

  const colour = (j, c) => (j === c ? 'var(--color-plot-goal)' : 'var(--color-plot-rule)');
  const targets = svg('rect', { y: PTOP, width: BAR + 6, height: PBASE - PTOP, class: 'live-stroke live-goal', style: 'stroke-width: 1.3; stroke-dasharray: 4 3' });
  const bars = NAMES.map(() => svg('rect', { width: BAR }));
  const barText = NAMES.map(() => svg('text', { 'text-anchor': 'middle', style: `${ink}; ${halo}` }));
  const names = NAMES.map((_, j) => svg('text', { x: X[j], y: 262, 'text-anchor': 'middle' }));
  const shafts = NAMES.map(() => svg('line', { class: 'live-stroke', style: 'stroke-width: 2.4; stroke-linecap: round' }));
  const heads = NAMES.map(() => svg('path', { class: 'live-head', style: 'stroke-width: 1.8' }));
  const dots = NAMES.map(() => svg('circle', { r: 7, class: 'live-dot' }));
  const pushText = NAMES.map(() => svg('text', { style: `font-weight: 600; ${halo}` }));
  const handles = NAMES.map(() => svg('circle', { r: 20, class: 'live-handle' }));
  const title = svg('text', { x: 12, y: 20, class: 'live-title' });
  view.append(frame, targets, ...bars, ...barText, ...names, ...shafts, ...heads, ...dots, ...pushText,
    tracks.mse, tracks.ce, marker, plotName, keyCe, keyMse, ...handles, title);
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = (label, items) => {
    const row = html('div', 'live-choice');
    row.append(html('span', null, label));
    const buttons = items.map(([value, text]) => {
      const b = html('button', null, text);
      b.type = 'button';
      b.dataset.value = value;
      row.append(b);
      return b;
    });
    options.append(row);
    return buttons;
  };
  const lossButtons = choice('Loss', [['ce', 'cross-entropy'], ['mse', 'squared error']]);
  const classButtons = choice('True class', NAMES.map((n, j) => [String(j), n]));

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const reset = html('button', null, 'Reset');
  reset.type = 'button';
  controls.append(play, reset);
  const sliders = html('div');
  sliders.style.cssText = 'display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 var(--space-sm); flex: 1 1 100%; min-width: 0';
  const ranges = NAMES.map((name) => {
    const label = html('label');
    label.style.cssText = 'display: flex; flex-direction: column; font-size: var(--text-xs); min-width: 0';
    const range = html('input');
    Object.assign(range, { type: 'range', min: '-4', max: '4', step: '0.1' });
    range.style.cssText = 'flex: none; width: 100%; min-width: 0; height: 28px';
    label.append(html('span', null, `score of ${name}`), range);
    sliders.append(label);
    return range;
  });
  controls.append(sliders);

  const stats = html('dl', 'live-stats');
  const stat = () => {
    const row = html('div');
    const name = html('dt');
    const value = html('dd');
    row.append(name, value);
    stats.append(row);
    return [name, value];
  };
  const [pName, pValue] = stat();
  const [lName, lValue] = stat();
  const [sName, sValue] = stat();
  sName.textContent = 'step';
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, stats, say);

  let z0 = [...START];
  let c = 0;
  let loss = 'ce';
  let runs = {};
  let position = 0; // steps taken, with a fraction while a step is moving
  let running = false;
  let last = 0;

  const recompute = () => { runs = { ce: run(z0, c, 'ce'), mse: run(z0, c, 'mse') }; };
  const ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * u);
  const current = () => {
    const zs = runs[loss];
    const k = Math.min(STEPS, Math.floor(position));
    if (k >= STEPS) return zs[STEPS];
    const u = Math.min(1, (position - k) / SLIDE);
    return zs[k].map((v, j) => v + (zs[k + 1][j] - v) * ease(u));
  };

  function drawTracks() {
    for (const key of ['ce', 'mse']) {
      const pts = runs[key].map((z, k) => `${Xs(k).toFixed(1)} ${Ys(softmax(z)[c]).toFixed(1)}`);
      tracks[key].setAttribute('d', `M${pts.join('L')}`);
      const on = key === loss;
      tracks[key].style.opacity = on ? '1' : '0.4';
      tracks[key].classList.toggle('live-dash', !on);
    }
    plotName.textContent = `p(${NAMES[c]})`;
  }

  function draw() {
    const z = current();
    const p = softmax(z);
    const g = GRAD[loss](z, c);
    NAMES.forEach((name, j) => {
      const col = colour(j, c);
      const y = Yz(Math.max(ZR[0], Math.min(ZR[1], z[j])));
      const push = -g[j];
      const dir = push > 0 ? -1 : 1; // up on the screen is a larger score
      const from = y + 9 * dir;
      const to = from + dir * Math.abs(push) * UNIT;
      const show = Math.abs(push) * UNIT >= 8; // shorter would not read as an arrow; the label gives the number
      set(shafts[j], { x1: X[j], y1: from.toFixed(1), x2: X[j], y2: to.toFixed(1) });
      shafts[j].style.stroke = col;
      shafts[j].style.display = show ? '' : 'none';
      set(heads[j], { d: `M${X[j] - 5} ${(to - 6 * dir).toFixed(1)}L${X[j]} ${to.toFixed(1)}L${X[j] + 5} ${(to - 6 * dir).toFixed(1)}` });
      heads[j].style.stroke = col;
      heads[j].style.display = show ? '' : 'none';
      set(dots[j], { cx: X[j], cy: y.toFixed(1) });
      set(handles[j], { cx: X[j], cy: y.toFixed(1) });
      set(pushText[j], { x: X[j] + 12, y: (y + (dir * Math.abs(push) * UNIT) / 2 + (dir < 0 ? -6 : 10)).toFixed(1) });
      pushText[j].textContent = signed(push);
      pushText[j].style.fill = col;
      set(bars[j], { x: X[j] - BAR / 2, y: Yp(p[j]).toFixed(1), height: Math.max(0.5, PBASE - Yp(p[j])).toFixed(1) });
      bars[j].style.cssText = `fill: ${col}; fill-opacity: 0.5; stroke: ${col}; stroke-width: 1.3`;
      set(barText[j], { x: X[j], y: (Yp(p[j]) - 6).toFixed(1) });
      barText[j].textContent = p[j].toFixed(2);
      names[j].textContent = j === c ? `${name} · true` : name;
      names[j].style.cssText = j === c ? 'fill: var(--color-plot-goal); font-weight: 600' : '';
      ranges[j].value = String(Math.max(-4, Math.min(4, z[j])));
      ranges[j].setAttribute('aria-valuetext', `${z[j].toFixed(1)}, probability ${p[j].toFixed(2)}`);
    });
    set(targets, { x: X[c] - BAR / 2 - 3 });
    const k = Math.min(STEPS, position);
    set(marker, { cx: Xs(k).toFixed(1), cy: Ys(p[c]).toFixed(1) });
    marker.style.stroke = loss === 'ce' ? 'var(--color-plot-goal)' : 'var(--color-plot-rule)';
    title.textContent = loss === 'ce' ? 'Cross-entropy: push each score by y − p' : 'Squared error: the push fades';
    pName.textContent = `p(${NAMES[c]})`;
    pValue.textContent = p[c].toFixed(2);
    lName.textContent = loss === 'ce' ? 'cross-entropy' : 'squared error';
    lValue.textContent = LOSS[loss](p, c).toFixed(2);
    sValue.textContent = String(Math.floor(k));
    for (const b of lossButtons) b.setAttribute('aria-pressed', String(b.dataset.value === loss));
    for (const b of classButtons) b.setAttribute('aria-pressed', String(Number(b.dataset.value) === c));

    const truth = NAMES[c];
    const wrong = [0, 1, 2].filter((j) => j !== c);
    const big = wrong.reduce((a, j) => (p[j] > p[a] ? j : a), wrong[0]);
    const pull = -g[c];
    let text;
    if (loss === 'ce') {
      if (p[c] > 0.9) text = `${truth} has p = ${p[c].toFixed(2)} now, so the pull is only 1 − ${p[c].toFixed(2)} = ${pull.toFixed(2)}. Cross-entropy keeps pulling, ever more gently: the scores never stop growing apart, but the steps become small.`;
      else text = `${truth}, the true class, has p = ${p[c].toFixed(2)}, so its score is pulled up by 1 − ${p[c].toFixed(2)} = ${pull.toFixed(2)}. ${NAMES[big][0].toUpperCase()}${NAMES[big].slice(1)} holds ${p[big].toFixed(2)} it should not have and is pushed down by exactly that. The pushes add up to zero.`;
    } else {
      const odd = wrong.find((j) => -g[j] > Math.max(pull, 0.005));
      if (p[c] >= 0.6) text = `${truth} has p = ${p[c].toFixed(2)} and a pull of ${pull.toFixed(2)}. Near the answer squared error works, and its pull fades as the error does.`;
      else if (pull < 0.1) text = `Squared error pulls ${truth} up by only ${pull.toFixed(2)}: through the softmax a probability near 0 barely moves, so the loss sees almost no slope.${odd != null ? ` It even pushes ${NAMES[odd]} up, by ${(-g[odd]).toFixed(2)}.` : ''}`;
      else text = `The pull on ${truth} has grown to ${pull.toFixed(2)}, with its probability at ${p[c].toFixed(2)}. Once the scores leave the confidently wrong corner, squared error pulls well.`;
    }
    text = text[0].toUpperCase() + text.slice(1);
    if (say.textContent !== text) say.textContent = text;
  }

  function label() {
    if (running) play.textContent = 'Pause';
    else if (position >= STEPS) play.textContent = 'Play again';
    else if (reduced()) play.textContent = position > 0 ? 'Next step' : 'Play';
    else play.textContent = 'Play';
  }
  function stop() {
    running = false;
    label();
  }
  function frame_(now) {
    if (!running || !figure.isConnected) return;
    position += Math.max(0, Math.min(50, now - last)) / STEP_MS;
    last = now;
    if (position >= STEPS) {
      position = STEPS;
      draw();
      return stop();
    }
    draw();
    requestAnimationFrame(frame_);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= STEPS) position = 0;
    if (reduced()) {
      position = Math.min(STEPS, Math.floor(position) + 1);
      draw();
      return label();
    }
    running = true;
    label();
    last = performance.now();
    requestAnimationFrame(frame_);
  });
  // Start again from what is shown now.
  const restart = (z) => {
    stop();
    z0 = z.map((v) => Math.round(Math.max(-4, Math.min(4, v)) * 10) / 10);
    position = 0;
    recompute();
    drawTracks();
    draw();
    label();
  };
  reset.addEventListener('click', () => {
    c = 0;
    loss = 'ce';
    restart(START);
  });
  for (const b of lossButtons) {
    b.addEventListener('click', () => {
      stop();
      loss = b.dataset.value;
      drawTracks();
      draw();
    });
  }
  for (const b of classButtons) {
    b.addEventListener('click', () => {
      const z = current();
      c = Number(b.dataset.value);
      restart(z);
    });
  }
  ranges.forEach((range, j) => range.addEventListener('input', () => {
    const z = current();
    z[j] = Number(range.value);
    restart(z);
  }));
  handles.forEach((handle, j) => {
    const follow = (event) => {
      const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
      const z = current();
      z[j] = zAt(pt.y);
      restart(z);
    };
    handle.addEventListener('pointerdown', (event) => {
      handle.setPointerCapture(event.pointerId);
      figure.classList.add('is-dragging');
      follow(event);
    });
    handle.addEventListener('pointermove', (event) => { if (handle.hasPointerCapture(event.pointerId)) follow(event); });
    const release = () => figure.classList.remove('is-dragging');
    handle.addEventListener('pointerup', release);
    handle.addEventListener('pointercancel', release);
  });

  recompute();
  drawTracks();
  draw();
  label();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="push"]')) mount(img);
