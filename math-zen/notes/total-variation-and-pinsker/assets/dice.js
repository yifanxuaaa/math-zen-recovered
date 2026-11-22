// The moving version of dice.svg.
//
// Two dice: P (fair to start with) and Q (loaded). On each face P's bar is on
// the left and Q's on the right; the part both reach is the overlap (green),
// the rest of the higher bar is that die's excess. Drag the top of a bar to
// change a die; the other faces of that die rescale so it still adds up to 1.
//
// The rulers below lay out each die on [0, 1]: first the overlap of every face,
// at the same place on both rulers, then the die's own excess. Maximal
// coupling reads ONE random pointer on both rulers, so the dice differ only
// when it lands in the last stretch, of length D_TV. Independent rolls read a
// separate pointer on each. Play rolls 500 pairs and plots the share of rolls
// where the dice differ; it never starts by itself. With reduced motion, each
// press of Play rolls 100 pairs at once. Without JavaScript the plain picture
// stays.
const NS = 'http://www.w3.org/2000/svg';
const X0 = 40;
const SLOT = 47;
const BASE = 150;
const TOP = 40;
const CAP = 0.45;
const BW = 18;
const RX0 = 76;
const RX1 = 322;
const RYX = 200;
const RYY = 232;
const RH = 20;
const RATE = [40, 306, 322, 386];
const ROLLS = 500;
const START_P = [1, 1, 1, 1, 1, 1].map(() => 1 / 6);
const START_Q = [0.05, 0.1, 0.15, 0.2, 0.2, 0.3];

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
const num = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '∞');
const halo = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';
const COL = { p: 'var(--color-reinforcement-ink)', q: 'var(--color-plot-orange)', goal: 'var(--color-plot-goal)' };
const dtv = (node, after = '', before = '') => {
  node.replaceChildren(`${before}D`, svg('tspan', { 'baseline-shift': 'sub', 'font-size': '9' }, 'TV'), after);
  return node;
};

const barY = (v) => BASE - (v / CAP) * (BASE - TOP);
const vAt = (y) => ((BASE - y) / (BASE - TOP)) * CAP;
const RX = (u) => RX0 + u * (RX1 - RX0);
const RY = (v) => RATE[3] - v * (RATE[3] - RATE[1]);
const RN = (n) => RATE[0] + (n / ROLLS) * (RATE[2] - RATE[0]);

const tv = (p, q) => 0.5 * p.reduce((s, a, i) => s + Math.abs(a - q[i]), 0);
const kl = (p, q) => {
  let s = 0;
  for (let i = 0; i < p.length; i += 1) {
    if (p[i] <= 0) continue;
    if (q[i] <= 0) return Infinity;
    s += p[i] * Math.log(p[i] / q[i]);
  }
  return s;
};
// The pieces of each ruler: the overlap of every face, then the die's excess.
const pieces = (p, q) => {
  const over = p.map((a, i) => [i, Math.min(a, q[i])]);
  return [
    over.concat(p.map((a, i) => [i, a - q[i]]).filter(([, w]) => w > 0)),
    over.concat(q.map((b, i) => [i, b - p[i]]).filter(([, w]) => w > 0)),
  ];
};
const read = (ps, u) => {
  let s = 0;
  for (const [i, w] of ps) {
    s += w;
    if (u < s) return i;
  }
  return ps[ps.length - 1][0];
};

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 420', role: 'img', 'aria-label': 'Two dice drawn as bars side by side on each face, with their overlap shaded; two rulers that lay out each die from 0 to 1, read by a pointer; and the share of rolls where the dice show different faces.' });
  const title = svg('text', { x: 12, y: 20, class: 'live-title' }, 'Two dice rolled together');

  // The bars.
  const grid = svg('g');
  for (const t of [0.2, 0.4]) {
    grid.append(svg('line', { x1: X0 - 4, y1: barY(t), x2: 322, y2: barY(t), class: 'live-level' }));
    grid.append(svg('text', { x: X0 - 7, y: barY(t) + 4, 'text-anchor': 'end' }, String(t)));
  }
  grid.append(svg('line', { x1: X0 - 4, y1: BASE, x2: 322, y2: BASE, class: 'live-axis', style: 'stroke-width: 1' }));
  const bars = [];
  const handles = [];
  for (let i = 0; i < 6; i += 1) {
    const cx = X0 + SLOT * (i + 0.5);
    grid.append(svg('text', { x: cx, y: BASE + 15, 'text-anchor': 'middle', style: 'fill: var(--color-ink)' }, String(i + 1)));
    for (const [who, x] of [['p', cx - BW - 1], ['q', cx + 1]]) {
      const over = svg('rect', { x, width: BW, style: `fill: ${COL.goal}; fill-opacity: 0.3; stroke: none` });
      const extra = svg('rect', { x, width: BW, style: `fill: ${COL[who]}; fill-opacity: 0.35; stroke: none` });
      const edge = svg('rect', { x, width: BW, style: `fill: none; stroke: ${COL[who]}; stroke-width: 1.5` });
      grid.append(over, extra, edge);
      bars.push({ who, i, over, extra, edge });
      handles.push({ who, i, node: svg('rect', { x: x - 3, width: BW + 6, class: 'live-handle', 'aria-hidden': 'true' }) });
    }
  }

  // The rulers, the dice and the pointers.
  const rulerHead = svg('text', { x: 12, y: 186, style: 'fill: var(--color-ink); font-weight: 600' }, 'One pointer reads both rulers');
  const rulers = svg('g');
  const frameX = svg('rect', { x: RX0, y: RYX, width: RX1 - RX0, height: RH, style: `fill: none; stroke: ${COL.p}; stroke-width: 1.5` });
  const frameY = svg('rect', { x: RX0, y: RYY, width: RX1 - RX0, height: RH, style: `fill: none; stroke: ${COL.q}; stroke-width: 1.5` });
  const dieX = svg('rect', { x: 40, y: RYX - 2, width: 24, height: 24, rx: 4, style: `fill: var(--color-figure); stroke: ${COL.p}; stroke-width: 2` });
  const dieY = svg('rect', { x: 40, y: RYY - 2, width: 24, height: 24, rx: 4, style: `fill: var(--color-figure); stroke: ${COL.q}; stroke-width: 2` });
  const faceX = svg('text', { x: 52, y: RYX + 15, 'text-anchor': 'middle', style: 'fill: var(--color-ink); font-size: 14px; font-weight: 600' }, '·');
  const faceY = svg('text', { x: 52, y: RYY + 15, 'text-anchor': 'middle', style: 'fill: var(--color-ink); font-size: 14px; font-weight: 600' }, '·');
  const nameX = svg('text', { x: 30, y: RYX + 14, 'text-anchor': 'end', style: `fill: ${COL.p}; font-weight: 600` }, 'X');
  const nameY = svg('text', { x: 30, y: RYY + 14, 'text-anchor': 'end', style: `fill: ${COL.q}; font-weight: 600` }, 'Y');
  const pointX = svg('line', { y1: RYX - 6, y2: RYX + RH + 3, class: 'live-stroke live-ink' });
  const pointY = svg('line', { y1: RYY - 3, y2: RYY + RH + 3, class: 'live-stroke live-ink' });
  const tip = svg('path', { style: 'fill: var(--color-ink)' });
  const tipY = svg('path', { style: 'fill: var(--color-ink)' });
  const pointers = svg('g', { style: 'display: none' });
  pointers.append(pointX, pointY, tip, tipY);
  const bracket = svg('path', { class: 'live-stroke', style: 'stroke: var(--color-muted); stroke-width: 1.3' });
  const differ = dtv(svg('text', { 'text-anchor': 'middle', style: `fill: var(--color-ink); font-weight: 600; ${halo}` }), '');
  const same = svg('text', { 'text-anchor': 'middle', style: `fill: ${COL.goal}; font-weight: 600; ${halo}` }, 'same face');

  // The share of rolls where the dice differ.
  const rateHead = svg('text', { x: 12, y: 294, style: 'fill: var(--color-ink); font-weight: 600' }, 'Share of rolls where the dice differ');
  const rate = svg('g');
  rate.append(svg('line', { x1: RATE[0], y1: RATE[3], x2: RATE[2], y2: RATE[3], class: 'live-axis', style: 'stroke-width: 1' }));
  rate.append(svg('line', { x1: RATE[0], y1: RATE[1], x2: RATE[0], y2: RATE[3], class: 'live-axis', style: 'stroke-width: 1' }));
  for (const n of [0, 250, 500]) {
    rate.append(svg('line', { x1: RN(n), y1: RATE[3], x2: RN(n), y2: RATE[3] + 4, class: 'live-axis', style: 'stroke-width: 1' }));
    rate.append(svg('text', { x: RN(n), y: RATE[3] + 16, 'text-anchor': 'middle' }, String(n)));
  }
  for (const v of [0.5, 1]) {
    rate.append(svg('line', { x1: RATE[0] - 4, y1: RY(v), x2: RATE[0], y2: RY(v), class: 'live-axis', style: 'stroke-width: 1' }));
    rate.append(svg('text', { x: RATE[0] - 7, y: RY(v) + 4, 'text-anchor': 'end' }, String(v)));
  }
  rate.append(svg('text', { x: RATE[2], y: RATE[3] + 28, 'text-anchor': 'end' }, 'rolls'));
  const tvLine = svg('line', { x1: RATE[0], x2: RATE[2], class: 'live-stroke live-goal live-dash', style: 'stroke-width: 1.5' });
  const tvName = svg('text', { x: RATE[2], 'text-anchor': 'end', style: `fill: ${COL.goal}; font-weight: 600; ${halo}` });
  const indLine = svg('line', { x1: RATE[0], x2: RATE[2], class: 'live-stroke live-dash', style: 'stroke: var(--color-muted); stroke-width: 1.2' });
  const indName = svg('text', { x: RATE[2], 'text-anchor': 'end', style: halo });
  const trace = svg('path', { class: 'live-stroke live-ink', style: 'stroke-width: 1.6' });
  rate.append(indLine, tvLine, trace, indName, tvName);

  view.append(title, grid, rulerHead, rulers, frameX, frameY, bracket, same, differ, dieX, dieY, faceX, faceY, nameX, nameY, pointers, rateHead, rate, ...handles.map((h) => h.node));
  figure.append(view);

  const key = html('ul', 'live-key');
  for (const [style, label] of [[`border-color: ${COL.p}`, 'P'], [`border-color: ${COL.q}`, 'Q'], [`border-color: ${COL.goal}; border-top-width: 8px; opacity: 0.45`, 'overlap']]) {
    const item = html('li');
    const mark = html('i');
    mark.style.cssText = style;
    item.append(mark, label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Rolled'));
  const modes = [['maximal', 'maximal coupling'], ['independent', 'independently']].map(([id, label]) => {
    const b = html('button', null, label);
    b.type = 'button';
    b.dataset.mode = id;
    choice.append(b);
    return b;
  });
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const reset = html('button', null, 'Reset dice');
  reset.type = 'button';
  controls.append(play, reset);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (...name) => {
    const row = html('div');
    const dt = html('dt');
    dt.append(...name);
    const dd = html('dd');
    row.append(dt, dd);
    stats.append(row);
    return [dt, dd];
  };
  const [, vTv] = stat('D', html('sub', null, 'TV'), '(P, Q)');
  const [, vKl] = stat('KL(P‖Q)');
  const [, vRoot] = stat('√(KL / 2)');
  const [nDiff, vDiff] = stat('differ');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  let P = [...START_P];
  let Q = [...START_Q];
  let mode = 'maximal';
  let shares = [];
  let differs = 0;
  let last = null; // the last roll: [u, v, x, y]
  let running = false;
  let wait = 0;
  let then = 0;

  function clear() {
    shares = [];
    differs = 0;
    last = null;
  }
  function roll() {
    const [px, qy] = pieces(P, Q);
    const u = Math.random();
    const v = mode === 'maximal' ? u : Math.random();
    const x = read(px, u);
    const y = read(qy, v);
    if (x !== y) differs += 1;
    shares.push(differs / (shares.length + 1));
    last = [u, v, x, y];
  }

  function draw() {
    const t = tv(P, Q);
    const k = kl(P, Q);
    const over = 1 - t;
    for (const b of bars) {
      const v = (b.who === 'p' ? P : Q)[b.i];
      const lo = Math.min(P[b.i], Q[b.i]);
      set(b.over, { y: barY(lo).toFixed(1), height: Math.max(0, BASE - barY(lo)).toFixed(1) });
      set(b.extra, { y: barY(v).toFixed(1), height: Math.max(0, barY(lo) - barY(v)).toFixed(1) });
      set(b.edge, { y: barY(v).toFixed(1), height: Math.max(0, BASE - barY(v)).toFixed(1) });
    }
    for (const h of handles) {
      const v = (h.who === 'p' ? P : Q)[h.i];
      set(h.node, { y: (barY(v) - 14).toFixed(1), height: '28' });
    }

    const [px, qy] = pieces(P, Q);
    rulers.replaceChildren();
    [[px, RYX, COL.p], [qy, RYY, COL.q]].forEach(([ps, top, col]) => {
      let s = 0;
      ps.forEach(([i, w], n) => {
        if (w <= 1e-9) return;
        const shared = n < 6;
        rulers.append(svg('rect', { x: RX(s).toFixed(1), y: top, width: (RX(s + w) - RX(s)).toFixed(1), height: RH, style: `fill: ${shared ? COL.goal : col}; fill-opacity: ${shared ? 0.3 : 0.35}; stroke: var(--color-figure); stroke-width: 1` }));
        if (RX(s + w) - RX(s) > 11) rulers.append(svg('text', { x: ((RX(s) + RX(s + w)) / 2).toFixed(1), y: top + 14, 'text-anchor': 'middle', style: 'fill: var(--color-ink); font-size: 11px' }, String(i + 1)));
        s += w;
      });
    });
    const yb = RYY + RH + 6;
    bracket.setAttribute('d', t > 0.002 ? `M${RX(over).toFixed(1)} ${yb}V${yb + 5}H${RX(1)}V${yb}` : '');
    const mid = (RX(over) + RX(1)) / 2;
    set(differ, { x: Math.min(mid, 300).toFixed(1), y: yb + 19 });
    dtv(differ, '', 'differ: ');
    differ.style.display = t > 0.02 ? '' : 'none';
    set(same, { x: ((RX(0) + RX(over)) / 2).toFixed(1), y: yb + 19 });
    same.style.display = over > 0.15 ? '' : 'none';

    if (last) {
      const [u, v, x, y] = last;
      pointers.style.display = '';
      set(pointX, { x1: RX(u).toFixed(1), x2: RX(u).toFixed(1) });
      set(pointY, { x1: RX(v).toFixed(1), x2: RX(v).toFixed(1) });
      tip.setAttribute('d', `M${(RX(u) - 5).toFixed(1)} ${RYX - 11}L${(RX(u) + 5).toFixed(1)} ${RYX - 11}L${RX(u).toFixed(1)} ${RYX - 5}Z`);
      tipY.setAttribute('d', mode === 'maximal' ? '' : `M${(RX(v) - 5).toFixed(1)} ${RYY - 8}L${(RX(v) + 5).toFixed(1)} ${RYY - 8}L${RX(v).toFixed(1)} ${RYY - 2}Z`);
      faceX.textContent = String(x + 1);
      faceY.textContent = String(y + 1);
    } else {
      pointers.style.display = 'none';
      faceX.textContent = '·';
      faceY.textContent = '·';
    }
    rulerHead.textContent = mode === 'maximal' ? 'One pointer reads both rulers' : 'Each ruler read by its own pointer';

    const ind = 1 - P.reduce((s, a, i) => s + a * Q[i], 0);
    set(tvLine, { y1: RY(t).toFixed(1), y2: RY(t).toFixed(1) });
    set(tvName, { y: (RY(t) - 9).toFixed(1) }); // clear of the line, subscript included
    dtv(tvName, ` = ${num(t)}`);
    indLine.style.display = mode === 'independent' ? '' : 'none';
    indName.style.display = mode === 'independent' ? '' : 'none';
    set(indLine, { y1: RY(ind).toFixed(1), y2: RY(ind).toFixed(1) });
    set(indName, { y: (RY(ind) + (ind > t + 0.08 ? -6 : 16)).toFixed(1) });
    indName.textContent = `independent: ${num(ind)}`;
    trace.setAttribute('d', shares.length ? `M${shares.map((s, n) => `${RN(n + 1).toFixed(1)} ${RY(s).toFixed(1)}`).join('L')}` : '');

    vTv.textContent = num(t);
    vKl.textContent = num(k, 3);
    vRoot.textContent = num(Math.sqrt(k / 2));
    nDiff.textContent = shares.length ? `differ, ${shares.length} rolls` : 'differ';
    vDiff.textContent = shares.length ? num(shares[shares.length - 1]) : '–';
    for (const b of modes) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));

    let text;
    const n = shares.length;
    const share = n ? shares[n - 1] : 0;
    if (!n) {
      text = `The dice overlap in ${num(over)} of their probability, so however they are rolled together they differ in at least the rest, the total variation distance ${num(t)}. Press Play to roll, or drag the top of a bar.`;
    } else if (mode === 'maximal') {
      text = `${n} rolls: the dice differed in ${num(share)} of them. They differ only when the pointer lands in the last stretch of the rulers, of length ${num(t)}, the total variation distance${n >= ROLLS ? '. No way of rolling them together does better.' : '.'}`;
    } else {
      text = `${n} rolls: the dice differed in ${num(share)} of them. Rolled independently they agree only by chance, ${num(1 - ind)} of the time; the maximal coupling differs in only ${num(t)}.`;
    }
    if (Number.isFinite(k) && n >= ROLLS) text += ` Pinsker: ${num(t)} ≤ √(KL/2) = ${num(Math.sqrt(k / 2))}.`;
    if (!Number.isFinite(k) && !n) text += ' Q gives 0 to a face that P can show, so KL(P‖Q) is infinite, yet the total variation distance stays below 1.';
    figure.classList.toggle('is-best', mode === 'maximal' && n >= ROLLS);
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
  }
  // Slowly at first, so single pairs can be watched, then faster.
  const gap = (n) => (n < 10 ? 400 : Math.max(16, 400 - (n - 10) * 20));
  function tick(now) {
    if (!running || !figure.isConnected) return;
    wait += Math.max(0, Math.min(100, now - then));
    then = now;
    let rolled = false;
    while (wait >= gap(shares.length) && shares.length < ROLLS) {
      wait -= gap(shares.length);
      roll();
      rolled = true;
    }
    if (rolled) draw();
    if (shares.length >= ROLLS) {
      stop();
      draw();
      return;
    }
    requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (shares.length >= ROLLS) clear();
    if (reduce) {
      for (let i = 0; i < 100 && shares.length < ROLLS; i += 1) roll();
      return draw();
    }
    running = true;
    play.textContent = 'Pause';
    wait = gap(shares.length);
    then = performance.now();
    requestAnimationFrame(tick);
  });
  reset.addEventListener('click', () => {
    stop();
    P = [...START_P];
    Q = [...START_Q];
    clear();
    draw();
  });
  for (const b of modes) {
    b.addEventListener('click', () => {
      stop();
      mode = b.dataset.mode;
      clear();
      draw();
    });
  }

  // Dragging a bar sets that face; the die's other faces rescale to keep the
  // sum 1, and no face may go above the top of the picture.
  const setFace = (who, i, value) => {
    const d = who === 'p' ? P : Q;
    const rest = 1 - d[i];
    const most = Math.max(0, ...d.filter((_, j) => j !== i));
    let v = Math.max(0, Math.min(CAP, value));
    if (v < 0.004) v = 0;
    if (rest <= 1e-9) {
      v = Math.max(v, 1 - 5 * CAP);
      const next = d.map((_, j) => (j === i ? v : (1 - v) / 5));
      d.splice(0, 6, ...next);
    } else {
      if (most > 0) v = Math.max(v, 1 - (CAP * rest) / most);
      const next = d.map((a, j) => (j === i ? v : (a * (1 - v)) / rest));
      d.splice(0, 6, ...next);
    }
  };
  for (const h of handles) {
    const follow = (event) => {
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
      setFace(h.who, h.i, vAt(p.y));
      draw();
    };
    h.node.addEventListener('pointerdown', (event) => {
      stop();
      clear();
      h.node.setPointerCapture(event.pointerId);
      figure.classList.add('is-dragging');
      follow(event);
    });
    h.node.addEventListener('pointermove', (event) => { if (h.node.hasPointerCapture(event.pointerId)) follow(event); });
    const release = () => figure.classList.remove('is-dragging');
    h.node.addEventListener('pointerup', release);
    h.node.addEventListener('pointercancel', release);
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="dice"]')) mount(img);
