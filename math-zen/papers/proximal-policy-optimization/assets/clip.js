// The moving version of clip.svg: the paper's Figure 1, one term of the
// clipped objective as a function of the probability ratio r.
//
// For one visit with advantage Â the term is min(r Â, clip(r, 1 − ε, 1 + ε) Â).
// Left Â = +1, right Â = −1 (any other size only stretches the picture). The
// dashed orange line is the unclipped r Â (TRPO's surrogate, L^CPI); the blue
// line is the term PPO uses. Where the min takes the clipped value the term is
// flat: its slope in r is 0, and gradient ascent stops pushing r that way.
// That happens only on the side the advantage pushes towards (r > 1 + ε when
// Â > 0, r < 1 − ε when Â < 0); on the other side the blue line follows the
// orange one, so a move in the wrong direction is always pulled back. The
// handle (or the r slider) moves r in both panels at once; the arrow under
// each axis is the push of gradient ascent at that r. Play sweeps r through
// the three regions; with reduced motion each press moves to the next stop.
// The ε slider sets the band. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const EPSILONS = [0.1, 0.15, 0.2, 0.25, 0.3];
const [RLO, RHI] = [0, 2];
const STOPS = [1, 1.12, 1.5, 1.75, 1.25, 0.9, 0.55, 0.3, 1]; // Play's path through r
const LEG = 1.3; // seconds from one stop to the next
const CLIPPED = 'var(--color-plot-blue)';
const PLAIN = 'var(--color-plot-orange)';
const W = 360;
const PANELS = [
  { adv: 1, x0: 36, x1: 172, y: [-0.25, 2.1], name: 'Â > 0 (looked better)' },
  { adv: -1, x0: 212, x1: 348, y: [-2.1, 0.25], name: 'Â < 0 (looked worse)' },
];
const [Y0, Y1] = [60, 200]; // the plot's top and bottom
let uid = 0;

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
const f1 = (v) => v.toFixed(1);
const minus = (s) => String(s).replace(/-/g, '−');
const num = (v, d = 2) => minus(v.toFixed(d));
const clipR = (r, eps) => Math.max(1 - eps, Math.min(1 + eps, r));
const term = (r, adv, eps) => Math.min(r * adv, clipR(r, eps) * adv);
// The slope in r of the term: Â while the unclipped value is the smaller one, else 0.
const slope = (r, adv, eps) => ((adv > 0 && r > 1 + eps) || (adv < 0 && r < 1 - eps) ? 0 : adv);
const ease = (u) => u * u * (3 - 2 * u);

function mount(img) {
  const id = `clip-${(uid += 1)}`;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} 268`, role: 'img', 'aria-label': 'Two plots of one term of the clipped objective against the ratio r, from 0 to 2: left for a positive advantage, right for a negative one. A dashed line is the unclipped r times A; the solid line is the clipped term, which goes flat beyond 1 + epsilon on the left and below 1 − epsilon on the right; the flat parts are shaded. A handle marks the current r in both, with an arrow for the push of gradient ascent.' });
  const defs = svg('defs');
  const hatch = svg('pattern', { id: `${id}-hatch`, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
  hatch.append(svg('rect', { width: 6, height: 6, style: 'fill: var(--color-surface); stroke: none' }), svg('line', { x1: 0, y1: 0, x2: 0, y2: 6, style: 'stroke: var(--color-rule); stroke-width: 1.5' }));
  const arrowHead = (name, colour) => {
    const m = svg('marker', { id: `${id}-${name}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' });
    m.append(svg('path', { d: 'M0 0L10 5L0 10Z', style: `fill: ${colour}; stroke: none` }));
    return m;
  };
  defs.append(hatch, arrowHead('push', 'var(--color-ink)'));
  view.append(defs, svg('text', { x: 12, y: 18, class: 'live-title' }, 'One term of the objective, against r'));

  const parts = PANELS.map((P) => {
    const X = (r) => P.x0 + ((r - RLO) / (RHI - RLO)) * (P.x1 - P.x0);
    const Y = (v) => Y1 - ((v - P.y[0]) / (P.y[1] - P.y[0])) * (Y1 - Y0);
    const g = svg('g');
    const flat = svg('rect', { y: Y0, height: Y1 - Y0, style: `fill: url(#${id}-hatch); stroke: none` });
    const flatName = svg('text', { y: Y0 + 12, 'text-anchor': 'middle', style: 'font-size: 11px' }, 'flat');
    const band = svg('rect', { y: Y0, height: Y1 - Y0, style: `fill: color-mix(in oklch, ${CLIPPED} 7%, transparent); stroke: none` });
    const zero = svg('line', { x1: P.x0, x2: P.x1, y1: f1(Y(0)), y2: f1(Y(0)), class: 'live-axis' });
    const one = svg('line', { x1: f1(X(1)), x2: f1(X(1)), y1: Y0, y2: Y1, class: 'live-level' });
    const edges = [0, 1].map(() => svg('line', { y1: Y0, y2: Y1, style: `stroke: ${CLIPPED}; stroke-width: 1; stroke-dasharray: 3 3` }));
    const plain = svg('path', { class: 'live-stroke', style: `stroke: ${PLAIN}; stroke-width: 1.8; stroke-dasharray: 6 4`, d: `M${f1(X(RLO))} ${f1(Y(RLO * P.adv))}L${f1(X(RHI))} ${f1(Y(RHI * P.adv))}` });
    const clipped = svg('path', { class: 'live-stroke', style: `stroke: ${CLIPPED}; stroke-width: 2.6; stroke-linejoin: round` });
    const cursor = svg('line', { y1: Y0, y2: Y1, style: 'stroke: var(--color-ink); stroke-width: 1; stroke-dasharray: 2 3' });
    const dot = svg('circle', { r: 5.5, class: 'live-dot' });
    const push = svg('line', { style: 'stroke: var(--color-ink); stroke-width: 2', 'marker-end': `url(#${id}-push)` });
    const pushName = svg('text', { 'text-anchor': 'middle', style: 'font-size: 11px' });
    const ticks = svg('g');
    const title = svg('text', { x: P.x0, y: 38, style: 'font-size: 12px; fill: var(--color-ink)' }, P.name);
    const handle = svg('circle', { r: 18, class: 'live-handle' });
    handle.setAttribute('aria-hidden', 'true');
    g.append(band, flat, flatName, one, zero, ...edges, plain, clipped, cursor, push, dot, pushName, ticks, title, handle);
    view.append(g);
    return { P, X, Y, flat, flatName, band, edges, clipped, cursor, dot, push, pushName, ticks, handle };
  });

  const key = html('ul', 'live-key');
  for (const [colour, label, dash] of [[CLIPPED, 'min(r Â, clip(r) Â), what PPO maximizes', false], [PLAIN, 'r Â, unclipped (TRPO’s surrogate)', true]]) {
    const item = html('li');
    const mark = html('i', dash ? 'live-dash' : null);
    mark.style.borderColor = colour;
    item.append(mark, label);
    key.append(item);
  }
  const flatItem = html('li');
  const flatMark = html('i');
  flatMark.setAttribute('style', 'width: 14px; height: 10px; border: 1px solid var(--color-rule); background: repeating-linear-gradient(45deg, var(--color-surface) 0 2px, var(--color-rule) 2px 3px)');
  flatItem.append(flatMark, 'flat: slope 0, no push');
  key.append(flatItem);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  controls.append(play);
  const slider = (name, min, max, step, value) => {
    const row = html('div', 'live-controls');
    const label = html('label');
    const input = html('input');
    Object.assign(input, { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
    input.id = `${id}-${name}`;
    label.htmlFor = input.id;
    row.append(label, input);
    return { row, label, input };
  };
  const rSlider = slider('r', RLO + 0.05, RHI - 0.05, 0.01, 1);
  const eSlider = slider('eps', 0, EPSILONS.length - 1, 1, EPSILONS.indexOf(0.2));
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, rSlider.row, eSlider.row, say);

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  let eps = 0.2;
  let r = 1;
  let position = 0; // Play's place along STOPS, in legs
  let running = false;
  let last = 0;

  function draw() {
    for (const part of parts) {
      const { P, X, Y } = part;
      const [lo, hi] = [1 - eps, 1 + eps];
      const [f0, f1_] = P.adv > 0 ? [hi, RHI] : [RLO, lo];
      part.flat.setAttribute('x', f1(X(f0)));
      part.flat.setAttribute('width', f1(X(f1_) - X(f0)));
      part.flatName.setAttribute('x', f1((X(f0) + X(f1_)) / 2));
      // Â < 0: the zero line runs along the top, so the name sits under the flat part instead.
      if (P.adv < 0) part.flatName.setAttribute('y', f1(Y((1 - eps) * P.adv) + 16));
      part.band.setAttribute('x', f1(X(lo)));
      part.band.setAttribute('width', f1(X(hi) - X(lo)));
      part.edges.forEach((line, i) => { const x = f1(X(i ? hi : lo)); line.setAttribute('x1', x); line.setAttribute('x2', x); });
      const pts = [RLO, lo, hi, RHI].map((v) => `${f1(X(v))} ${f1(Y(term(v, P.adv, eps)))}`);
      part.clipped.setAttribute('d', `M${pts.join('L')}`);
      part.ticks.replaceChildren();
      for (const v of [0, 1, 2]) part.ticks.append(svg('text', { x: f1(X(v)), y: Y1 + 14, 'text-anchor': 'middle' }, String(v)));
      part.ticks.append(
        svg('text', { x: f1(X(lo) - 2), y: Y0 - 5, 'text-anchor': 'end', style: `fill: ${CLIPPED}; font-size: 11px` }, '1−ε'),
        svg('text', { x: f1(X(hi) + 2), y: Y0 - 5, style: `fill: ${CLIPPED}; font-size: 11px` }, '1+ε'),
      );
      part.ticks.append(svg('text', { x: f1((P.x0 + P.x1) / 2), y: Y1 + 62, 'text-anchor': 'middle' }, 'the ratio r'));
      const v = term(r, P.adv, eps);
      const x = X(r);
      part.cursor.setAttribute('x1', f1(x));
      part.cursor.setAttribute('x2', f1(x));
      part.dot.setAttribute('cx', f1(x));
      part.dot.setAttribute('cy', f1(Y(v)));
      part.handle.setAttribute('cx', f1(x));
      part.handle.setAttribute('cy', f1(Y(v)));
      const s = slope(r, P.adv, eps);
      const ya = Y1 + 30;
      if (s === 0) {
        part.push.style.display = 'none';
        part.pushName.textContent = 'no push';
      } else {
        part.push.style.display = '';
        part.push.setAttribute('x1', f1(x));
        part.push.setAttribute('x2', f1(x + 22 * Math.sign(s)));
        part.push.setAttribute('y1', ya);
        part.push.setAttribute('y2', ya);
        part.pushName.textContent = s > 0 ? 'push: r up' : 'push: r down';
      }
      part.pushName.setAttribute('x', f1(Math.max(P.x0 + 24, Math.min(P.x1 - 24, x))));
      part.pushName.setAttribute('y', ya + 14);
    }
    rSlider.label.textContent = `r = ${r.toFixed(2)}`;
    rSlider.input.value = String(r);
    rSlider.input.setAttribute('aria-valuetext', `r ${r.toFixed(2)}`);
    eSlider.label.textContent = `ε = ${eps}`;
    eSlider.input.setAttribute('aria-valuetext', `epsilon ${eps}`);
    const which = (adv) => {
      const s = slope(r, adv, eps);
      const sign = adv > 0 ? 'Â > 0' : 'Â < 0';
      if (Math.abs(r - 1) < 0.005) return `${sign}: both lines meet at r = 1 with the same slope, so at the old policy PPO’s objective and TRPO’s surrogate agree in value and gradient.`;
      if (s === 0) return `${sign}: the min takes the clipped value ${num(clipR(r, eps) * adv)}, which is flat: no reason to move r further ${adv > 0 ? 'up' : 'down'}.`;
      const inside = r >= 1 - eps && r <= 1 + eps;
      if (inside) return `${sign}: inside the band both terms are r Â = ${num(r * adv)}; slope ${minus(adv)}, so gradient ascent pushes r ${adv > 0 ? 'up' : 'down'}.`;
      return `${sign}: r has moved the wrong way; the min keeps the unclipped r Â = ${num(r * adv)}, lower than the clipped value, so the slope stays ${minus(adv)} and r is pushed back ${adv > 0 ? 'up' : 'down'}.`;
    };
    const text = Math.abs(r - 1) < 0.005 ? 'At r = 1, the old policy, the two lines meet with the same slope in both panels: PPO’s objective and TRPO’s surrogate agree in value and in gradient. Press Play, drag the dot or move r.' : `${which(1)} ${which(-1)}`;
    if (say.textContent !== text) say.textContent = text;
  }

  // Play: r follows STOPS, LEG seconds per leg.
  const legs = STOPS.length - 1;
  const at = (p) => { const k = Math.min(legs - 1, Math.floor(p)); return STOPS[k] + (STOPS[k + 1] - STOPS[k]) * ease(Math.min(1, p - k)); };
  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= legs) play.textContent = 'Play again';
    else if (reduced() && position > 0) play.textContent = 'Next';
    else play.textContent = 'Play';
  }
  function stop() { running = false; caption(); draw(); }
  function tick(now) {
    if (!running || !figure.isConnected) return;
    position = Math.min(legs, position + Math.max(0, Math.min(50, now - last)) / 1000 / LEG);
    last = now;
    r = at(position);
    if (position >= legs) return stop();
    draw();
    requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= legs) position = 0;
    if (reduced()) {
      position = Math.min(legs, Math.floor(position + 1e-9) + 1);
      r = STOPS[position];
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(tick);
  });

  // Dragging or the slider sets r by hand; Play then starts again from the top.
  const byHand = (value) => {
    r = Math.max(RLO + 0.02, Math.min(RHI - 0.02, value));
    running = false;
    position = 0;
    caption();
    draw();
  };
  for (const part of parts) {
    const follow = (event) => {
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
      byHand(RLO + ((p.x - part.P.x0) / (part.P.x1 - part.P.x0)) * (RHI - RLO));
    };
    part.handle.addEventListener('pointerdown', (event) => {
      part.handle.setPointerCapture(event.pointerId);
      figure.classList.add('is-dragging');
      follow(event);
    });
    part.handle.addEventListener('pointermove', (event) => { if (part.handle.hasPointerCapture(event.pointerId)) follow(event); });
    const release = () => figure.classList.remove('is-dragging');
    part.handle.addEventListener('pointerup', release);
    part.handle.addEventListener('pointercancel', release);
  }
  rSlider.input.addEventListener('input', () => byHand(Number(rSlider.input.value)));
  eSlider.input.addEventListener('input', () => { eps = EPSILONS[Number(eSlider.input.value)]; draw(); });

  caption();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="clip"]')) mount(img);
