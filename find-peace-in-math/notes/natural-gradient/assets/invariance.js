// The moving version of invariance.svg and invariance-natural.svg.
//
// A two-armed bandit: arm 1 pays 1, arm 2 pays 0, and the policy picks arm 1
// with probability p, so the expected reward is f = p. The same policy has two
// coordinates: p itself, and its logit z = log(p / (1 - p)). Each rule takes
// the step theta <- theta + eta * direction in one coordinate, from p = 0.1:
//   plain gradient, in p:      p <- p + eta                (g_p = 1)
//   plain gradient, in z:      z <- z + eta p(1 - p)       (g_z = p(1 - p))
//   natural gradient, in p:    p <- p + eta p(1 - p)       (F_p = 1 / (p(1 - p)))
//   natural gradient, in z:    z <- z + eta                (F_z = p(1 - p))
// Both views plot p after each step. Play adds the steps one at a time; the
// slider changes the step size eta (written α on the page, since η is the return). The numbers and the layout match
// tools/figures/natural-gradient.py.
const NS = 'http://www.w3.org/2000/svg';
const P0 = 0.1;
const N = 16;
const BOX = [46, 44, 322, 244];
const X = (k) => BOX[0] + (k / N) * (BOX[2] - BOX[0]);
const Y = (p) => BOX[3] - p * (BOX[3] - BOX[1]);
const STEP_MS = 420; // per step while playing
const STEP_MS_REDUCED = 800;

const sig = (z) => 1 / (1 + Math.exp(-z));
const logit = (p) => Math.log(p / (1 - p));

// p after each step for one rule; a path that reaches p = 1 ends there.
function run(rule, eta) {
  const out = [P0];
  let p = P0;
  let z = logit(P0);
  for (let k = 0; k < N; k += 1) {
    if (rule === 'plain-p') {
      p += eta;
      out.push(p);
      if (p >= 1 - 1e-9) break;
    } else if (rule === 'plain-z') {
      const q = sig(z);
      z += eta * q * (1 - q);
      out.push(sig(z));
    } else if (rule === 'nat-p') {
      p += eta * p * (1 - p);
      out.push(p);
    } else {
      z += eta;
      out.push(sig(z));
    }
  }
  return out;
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
const HALO = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round;';
const num = (v, n = 3) => v.toFixed(n);
const MUTED = 'var(--color-muted)';
const NAT = 'var(--color-accent)';

// The points of a path up to the (fractional) step t; a path that reaches
// p >= 1 stops where it crosses p = 1.
function upTo(values, t) {
  const pts = [[0, values[0]]];
  for (let k = 1; k < values.length && k - 1 < t; k += 1) {
    const f = Math.min(1, t - (k - 1));
    const a = values[k - 1];
    let b = a + f * (values[k] - a);
    let x = k - 1 + f;
    if (b >= 1) { const s = (1 - a) / (values[k] - a); x = k - 1 + s; b = 1; pts.push([x, b]); return { pts, left: true }; }
    pts.push([x, b]);
  }
  return { pts, left: false };
}

function panel(title, label, color, rules) {
  const root = svg('svg', { viewBox: '0 0 340 306', role: 'img', 'aria-label': label });
  const [x0, y0, x1, y1] = BOX;
  for (const p of [0.25, 0.5, 0.75]) root.append(svg('line', { x1: x0, y1: Y(p), x2: x1, y2: Y(p), class: 'live-level' }));
  root.append(svg('line', { x1: x0, y1: Y(1), x2: x1, y2: Y(1), class: 'live-axis', 'stroke-dasharray': '4 3' }));
  root.append(svg('line', { x1: x0, y1: y1, x2: x1, y2: y1, class: 'live-axis' }), svg('line', { x1: x0, y1: y0, x2: x0, y2: y1, class: 'live-axis' }));
  for (const k of [0, 4, 8, 12, 16]) {
    root.append(svg('line', { x1: X(k), y1: y1, x2: X(k), y2: y1 + 4, class: 'live-axis' }));
    root.append(svg('text', { x: X(k), y: y1 + 16, 'text-anchor': 'middle' }, String(k)));
  }
  for (const p of [0, 0.5, 1]) {
    root.append(svg('line', { x1: x0 - 4, y1: Y(p), x2: x0, y2: Y(p), class: 'live-axis' }));
    root.append(svg('text', { x: x0 - 7, y: Y(p) + 4, 'text-anchor': 'end' }, String(p)));
  }
  const pName = svg('text', { x: 12, y: 150, 'text-anchor': 'middle', class: 'live-name' }, 'p');
  pName.style.fill = 'var(--color-ink)';
  root.append(pName, svg('text', { x: 184, y: 277, 'text-anchor': 'middle' }, 'step k'));
  for (const [cx, filled, text] of [[60, true, 'in p'], [130, false, 'in logit z']]) {
    const dot = svg('circle', { cx, cy: 294, r: 3.5 });
    dot.style.cssText = `fill: ${filled ? color : 'var(--color-figure)'}; stroke: ${color}; stroke-width: 1.4;`;
    root.append(dot, svg('text', { x: cx + 8, y: 298 }, text));
  }
  const lines = rules.map(({ dashed }) => {
    const path = svg('path', { class: 'live-stroke', 'stroke-linejoin': 'round' });
    path.style.stroke = color;
    if (dashed) path.setAttribute('stroke-dasharray', '5 4');
    const dots = svg('g');
    const cross = svg('path', { class: 'live-stroke live-ink', 'stroke-width': 1.8 });
    root.append(path, dots, cross);
    return { path, dots, cross };
  });
  const note = svg('text', { class: 'live-name' });
  note.style.cssText = `${HALO} fill: var(--color-ink); font-weight: 600;`;
  root.append(note, svg('text', { x: 12, y: 20, class: 'live-title' }, title));

  function draw(values, t, filledFor) {
    values.forEach((vals, i) => {
      const { pts, left } = upTo(vals, t);
      const { path, dots, cross } = lines[i];
      path.setAttribute('d', pts.map(([k, p], j) => `${j ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(p).toFixed(1)}`).join(''));
      dots.replaceChildren();
      for (const [k, p] of pts) {
        if (Math.abs(k - Math.round(k)) > 1e-9 || p >= 1) continue;
        const dot = svg('circle', { cx: X(k).toFixed(1), cy: Y(p).toFixed(1), r: 3 });
        dot.style.cssText = `fill: ${filledFor[i] ? color : 'var(--color-figure)'}; stroke: ${color}; stroke-width: 1.4;`;
        dots.append(dot);
      }
      if (left) {
        const [k] = pts[pts.length - 1];
        const x = X(k);
        const y = Y(1);
        cross.setAttribute('d', `M${x - 5} ${y - 5}L${x + 5} ${y + 5}M${x - 5} ${y + 5}L${x + 5} ${y - 5}`);
        note.setAttribute('x', (x + 6).toFixed(1));
        note.setAttribute('y', (y + 16).toFixed(1));
        note.textContent = vals[vals.length - 1] > 1 + 1e-9 ? 'in p: leaves [0, 1]' : 'in p: reaches 1';
      } else cross.setAttribute('d', '');
      if (i === 0 && !left) note.textContent = '';
    });
  }
  return { root, draw };
}

function mount(img) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');
  const plain = panel('Plain gradient', 'Plain gradient ascent on the bandit, in p (solid) and in the logit z (dashed): p after each step. In p the path climbs straight and leaves [0, 1]; in z it barely moves.', MUTED, [{ dashed: false }, { dashed: true }]);
  const natural = panel('Natural gradient', 'Natural gradient ascent on the bandit, in p (solid) and in the logit z (dashed): p after each step. The two paths lie almost on top of each other.', NAT, [{ dashed: false }, { dashed: true }]);
  views.append(plain.root, natural.root);

  const key = html('ul', 'live-key');
  for (const [color, dash, label] of [[MUTED, false, 'plain gradient'], [NAT, false, 'natural gradient'], [MUTED, false, 'solid: steps in p'], [MUTED, true, 'dashed: steps in the logit z']]) {
    const item = html('li');
    const mark = html('i', dash ? 'live-dash' : null);
    mark.style.borderColor = color;
    item.append(mark, label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label', null, 'α');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0.05', max: '0.5', step: '0.05', value: '0.25', id: 'invariance-eta' });
  label.htmlFor = 'invariance-eta';
  slider.setAttribute('aria-label', 'Step size α');
  controls.append(play, label, slider);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const vPP = stat('plain, in p');
  const vPZ = stat('plain, in z');
  const vNP = stat('natural, in p');
  const vNZ = stat('natural, in z');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, stats, say);

  let eta = 0.25;
  let values = null;
  let t = N; // the step shown, fractional while gliding
  let running = false;
  let last = 0;
  let clock = 0;

  const compute = () => { values = { pp: run('plain-p', eta), pz: run('plain-z', eta), np: run('nat-p', eta), nz: run('nat-z', eta) }; };
  const at = (vals, k) => (k < vals.length ? vals[k] : null);

  function draw() {
    plain.draw([values.pp, values.pz], t, [true, false]);
    natural.draw([values.np, values.nz], t, [true, false]);
    const k = Math.floor(t + 1e-9);
    const pp = at(values.pp, k);
    vPP.textContent = pp === null || pp >= 1 - 1e-9 ? (pp !== null && pp < 1 + 1e-9 ? '1.000' : 'left') : num(pp);
    vPZ.textContent = num(values.pz[k]);
    vNP.textContent = num(values.np[k]);
    vNZ.textContent = num(values.nz[k]);
    slider.value = String(eta);
    slider.setAttribute('aria-valuetext', `α = ${eta}, step ${k}`);
    const out = values.pp.length - 1; // the step at which plain-in-p left or reached p = 1, if it did
    const gone = values.pp[out] >= 1 - 1e-9;
    let text;
    if (k === 0) text = `Both rules start at p = ${P0}. Each step is θ ← θ + α × direction, taken in p on the solid paths and in the logit z on the dashed ones, with the same α = ${eta}.`;
    else {
      const plainZ = values.pz[k] - P0;
      const head = gone && k >= out
        ? `Plain gradient in p ${values.pp[out] > 1 + 1e-9 ? `left [0, 1] at step ${out} (p = ${num(values.pp[out], 2)} is not a probability)` : `reached p = 1 at step ${out}, where the next step would leave [0, 1]`}, while in z it has moved by ${num(plainZ)}.`
        : `After ${k} step${k > 1 ? 's' : ''} the plain gradient has moved p by ${num(values.pp[k] - P0)} in p but by ${num(plainZ)} in z.`;
      const gap = Math.abs(values.np[k] - values.nz[k]);
      text = `${head} The natural gradient gives ${num(values.np[k])} in p and ${num(values.nz[k])} in z: the same policy up to ${num(gap)}. That gap is of second order in α: try α = 0.05.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = 'Play';
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.max(0, Math.min(50, now - last));
    last = now;
    if (reduce) {
      clock += dt;
      if (clock >= STEP_MS_REDUCED) {
        clock = 0;
        t = Math.min(N, Math.floor(t) + 1);
        draw();
      }
    } else {
      t = Math.min(N, t + dt / STEP_MS);
      draw();
    }
    if (t >= N) return stop();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    if (t >= N) t = 0;
    clock = 0;
    play.textContent = 'Pause';
    draw();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    eta = Number(slider.value);
    compute();
    stop();
  });

  compute();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="invariance"]')) mount(img);
