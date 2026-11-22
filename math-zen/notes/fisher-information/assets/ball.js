// The moving version of ball.svg.
//
// A policy over three actions, a softmax of the logits (z1, z2, 0). Around the
// current parameters θ the picture draws the exact KL ball, every d with
// KL(π_θ ‖ π_θ+d) = δ (solid), and the Fisher ellipse ½ dᵀF d = δ (dashed).
// Drag θ (the filled dot) or the open dot θ + d; the bars underneath compare
// the two policies. Play walks θ through four places and back; it never starts
// by itself. With reduced motion, Play jumps from place to place.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 404;
const BOX = [34, 34, 326, 326]; // left, top, right, bottom of the plane
const LO = -3.5;
const HI = 6.5;
const RAYS = 180;
const TOUR = [[0, 0], [3, 0], [3, 3], [-1.5, -1.5], [0, 0]];
const MOVE_MS = 1800;
const HOLD_MS = 900;
const JUMP_MS = 1700; // reduced motion: one place per step
const REIN = 'var(--color-reinforcement-ink)';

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
const halo = (node) => { node.style.cssText = HALO; return node; };
const minus = (s) => String(s).replace(/-/g, '−');
const fix = (v, n = 2) => minus((Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n));

// The model: logits (t1, t2, 0).
const lse = (a, b) => { const m = Math.max(a, b, 0); return m + Math.log(Math.exp(a - m) + Math.exp(b - m) + Math.exp(-m)); };
const probs = (t) => { const l = lse(t[0], t[1]); return [Math.exp(t[0] - l), Math.exp(t[1] - l), Math.exp(-l)]; };
// KL(π_t ‖ π_t+d) = LSE(z + d) − LSE(z) − pᵀd: log-sum-exp minus its tangent plane.
const kl = (t, d, p = probs(t)) => lse(t[0] + d[0], t[1] + d[1]) - lse(t[0], t[1]) - p[0] * d[0] - p[1] * d[1];
// Fisher information in (z1, z2): the top-left block of diag(p) − ppᵀ.
const fisher = (p) => [[p[0] * (1 - p[0]), -p[0] * p[1]], [-p[0] * p[1], p[1] * (1 - p[1])]];
const quad = (F, d) => 0.5 * (d[0] * (F[0][0] * d[0] + F[0][1] * d[1]) + d[1] * (F[1][0] * d[0] + F[1][1] * d[1]));
// Along a ray the KL is convex and 0 at the start, so it crosses δ once.
function rayExact(t, u, delta, p) {
  let lo = 0;
  let hi = 1;
  while (kl(t, [hi * u[0], hi * u[1]], p) < delta && hi < 80) hi *= 2;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (kl(t, [mid * u[0], mid * u[1]], p) < delta) lo = mid; else hi = mid;
  }
  return lo;
}
const rayQuad = (F, u, delta) => Math.sqrt(delta / quad(F, u));

function mount(img) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [x0, y0, x1, y1] = BOX;
  const X = (z) => x0 + ((z - LO) / (HI - LO)) * (x1 - x0);
  const Y = (z) => y1 - ((z - LO) / (HI - LO)) * (y1 - y0);
  const Zx = (px) => LO + ((px - x0) / (x1 - x0)) * (HI - LO);
  const Zy = (py) => LO + ((y1 - py) / (y1 - y0)) * (HI - LO);

  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The plane of two logits of a three-action policy. Around the current parameters, the exact KL ball and the Fisher ellipse of the same radius, and bars comparing the policy at the two dots.' });
  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'fisher-ball-clip' });
  clip.append(svg('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }));
  defs.append(clip);

  // The plane: axes, the borders between the regions where each action is likeliest.
  const plane = svg('g');
  const thin = { class: 'live-level', 'stroke-dasharray': '4 4' };
  plane.append(
    svg('line', { x1: X(0), y1: Y(0), x2: X(HI), y2: Y(HI), ...thin }),
    svg('line', { x1: X(0), y1: Y(0), x2: X(0), y2: Y(LO), ...thin }),
    svg('line', { x1: X(0), y1: Y(0), x2: X(LO), y2: Y(0), ...thin }),
  );
  for (const [zx, zy, name] of [[5.0, 3.6, 'a₁ likely'], [0.3, 5.6, 'a₂ likely'], [-3.3, 0.6, 'a₃ likely']]) {
    plane.append(svg('text', { x: X(zx), y: Y(zy) }, name));
  }
  const axes = svg('g', { opacity: 0.5 });
  axes.append(
    svg('line', { x1: x0, y1: Y(0), x2: x1, y2: Y(0), class: 'live-axis' }),
    svg('line', { x1: X(0), y1: y0, x2: X(0), y2: y1, class: 'live-axis' }),
  );
  const ticks = svg('g');
  for (const t of [-2, 2, 4, 6]) {
    ticks.append(halo(svg('text', { x: X(t), y: Y(0) + 14, 'text-anchor': 'middle' }, minus(t))));
    ticks.append(halo(svg('text', { x: X(0) - 5, y: Y(t) + 4, 'text-anchor': 'end' }, minus(t))));
  }
  ticks.append(halo(svg('text', { x: X(HI) - 2, y: Y(0) - 6, 'text-anchor': 'end', class: 'live-name' }, 'z₁')));
  ticks.append(halo(svg('text', { x: X(0) + 6, y: Y(HI) + 8, class: 'live-name' }, 'z₂')));

  const drawn = svg('g', { 'clip-path': 'url(#fisher-ball-clip)' });
  const exact = svg('path', { class: 'live-stroke live-ink', 'stroke-width': 2.2 });
  const ellipse = svg('path', { class: 'live-stroke live-dash', 'stroke-width': 2 });
  ellipse.style.stroke = REIN;
  const step = svg('line', { class: 'live-axis' });
  drawn.append(exact, ellipse, step);
  const theta = svg('circle', { r: 5.5, class: 'live-dot' });
  theta.style.fill = REIN;
  const probe = svg('circle', { r: 5, class: 'live-dot' });
  const thetaName = halo(svg('text', { class: 'live-name' }, 'θ'));
  const probeName = halo(svg('text', { class: 'live-name' }, 'θ + d'));
  const handle = (label) => {
    const node = svg('circle', { r: 18, class: 'live-handle', tabindex: 0, role: 'slider', 'aria-label': label });
    return node;
  };
  const thetaHandle = handle('θ, the current parameters: arrow keys move it');
  const probeHandle = handle('θ + d, a nearby choice of parameters: arrow keys move it');

  // The bars: π_θ filled, π_θ+d outlined, one pair per action.
  const bars = svg('g');
  const BASE = 384;
  const TALL = 42;
  const barSet = [];
  bars.append(svg('text', { x: 12, y: BASE - 24 }, 'policy'));
  bars.append(svg('text', { x: 12, y: BASE - 10 }, 'at the dots'));
  for (let k = 0; k < 3; k += 1) {
    const cx = 142 + 72 * k;
    const now = svg('rect', { x: cx - 17, width: 16, rx: 2 });
    now.style.fill = REIN;
    now.style.opacity = '0.8';
    const next = svg('rect', { x: cx + 1, width: 16, rx: 2, class: 'live-mark' });
    bars.append(now, next, svg('text', { x: cx, y: BASE + 14, 'text-anchor': 'middle' }, `a${'₁₂₃'[k]}`));
    const value = svg('text', { x: cx, 'text-anchor': 'middle', class: 'live-name' });
    bars.append(value);
    barSet.push({ now, next, value });
  }
  bars.append(svg('line', { x1: 112, y1: BASE, x2: 330, y2: BASE, class: 'live-axis' }));

  const title = svg('text', { x: 12, y: 20, class: 'live-title' }, 'The KL ball around θ');
  view.append(defs, plane, axes, drawn, ticks, theta, probe, thetaName, probeName, thetaHandle, probeHandle, bars, title);

  const key = html('ul', 'live-key');
  const keyItem = (cls, label, style) => {
    const item = html('li');
    const mark = html('i', cls);
    if (style) mark.style.cssText = style;
    item.append(mark, label);
    key.append(item);
  };
  keyItem('live-ink', 'exact: KL = δ');
  keyItem('live-dash', 'Fisher ellipse: ½ dᵀF d = δ', `border-color: ${REIN};`);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const label = html('label', null, 'δ');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0.01', max: '0.2', step: '0.01', value: '0.05' });
  slider.setAttribute('aria-label', 'δ, the radius of the ball in KL');
  label.htmlFor = slider.id = 'fisher-ball-delta';
  controls.append(play, label, slider);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueDelta = stat('δ');
  const valueKl = stat('KL to θ + d');
  const valueQuad = stat('½ dᵀF d');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  let t = [0, 0];
  let d = [0.45, -0.25];
  let delta = 0.05;
  let running = false;
  let paused = false; // stopped by Pause mid-tour: Play resumes from there
  let leg = 0;
  let clock = 0;
  let last = 0;

  const clampZ = (v) => Math.max(LO + 0.2, Math.min(HI - 0.2, v));

  function draw(speak = true) {
    const p = probs(t);
    const F = fisher(p);
    let pathE = '';
    let pathQ = '';
    let gap = 0;
    let longest = 0;
    for (let i = 0; i <= RAYS; i += 1) {
      const a = (2 * Math.PI * i) / RAYS;
      const u = [Math.cos(a), Math.sin(a)];
      const re = rayExact(t, u, delta, p);
      const rq = rayQuad(F, u, delta);
      gap = Math.max(gap, Math.abs(re / rq - 1));
      longest = Math.max(longest, re);
      const cmd = i === 0 ? 'M' : 'L';
      pathE += `${cmd}${X(t[0] + re * u[0]).toFixed(1)} ${Y(t[1] + re * u[1]).toFixed(1)}`;
      pathQ += `${cmd}${X(t[0] + rq * u[0]).toFixed(1)} ${Y(t[1] + rq * u[1]).toFixed(1)}`;
    }
    exact.setAttribute('d', `${pathE}Z`);
    ellipse.setAttribute('d', `${pathQ}Z`);

    const s = [t[0] + d[0], t[1] + d[1]];
    for (const [node, z] of [[theta, t], [thetaHandle, t], [probe, s], [probeHandle, s]]) {
      node.setAttribute('cx', X(z[0]).toFixed(1));
      node.setAttribute('cy', Y(z[1]).toFixed(1));
    }
    step.setAttribute('x1', X(t[0])); step.setAttribute('y1', Y(t[1]));
    step.setAttribute('x2', X(s[0])); step.setAttribute('y2', Y(s[1]));
    thetaName.setAttribute('x', X(t[0]) - 9); thetaName.setAttribute('y', Y(t[1]) - 8);
    thetaName.setAttribute('text-anchor', 'end');
    probeName.setAttribute('x', X(s[0]) + 8); probeName.setAttribute('y', Y(s[1]) + 16);
    thetaHandle.setAttribute('aria-valuetext', `θ = (${fix(t[0], 1)}, ${fix(t[1], 1)})`);
    probeHandle.setAttribute('aria-valuetext', `d = (${fix(d[0], 1)}, ${fix(d[1], 1)})`);

    const q = probs(s);
    barSet.forEach(({ now, next, value }, k) => {
      const hp = TALL * p[k];
      const hq = TALL * q[k];
      now.setAttribute('y', (BASE - hp).toFixed(1)); now.setAttribute('height', hp.toFixed(1));
      next.setAttribute('y', (BASE - hq).toFixed(1)); next.setAttribute('height', hq.toFixed(1));
      value.setAttribute('y', (BASE - Math.max(hp, hq) - 5).toFixed(1));
      value.textContent = p[k].toFixed(2);
    });

    const k = kl(t, d, p);
    valueDelta.textContent = delta.toFixed(2);
    valueKl.textContent = k.toFixed(3);
    valueQuad.textContent = quad(F, d).toFixed(3);
    probe.style.fill = k <= delta ? 'var(--color-figure)' : 'var(--color-rule)';
    slider.value = String(delta);

    if (!speak) return;
    const top = p.indexOf(Math.max(...p));
    const who = `The policy at θ is (${p.map((v) => v.toFixed(2)).join(', ')}).`;
    let shape;
    if (p[top] > 0.8) shape = ` Action ${top + 1} is nearly certain, so the logits can move far before the policy changes much: the ball reaches ${longest.toFixed(1)} logits out.`;
    else if (Math.max(...p) - Math.min(...p) < 0.15) shape = ` The three actions are about equally likely, and almost every move of the logits changes the policy: the ball is small, ${longest.toFixed(1)} logits at its widest.`;
    else if (Math.min(...p) < 0.1) {
      const rare = p.indexOf(Math.min(...p)) + 1;
      shape = ` Action ${rare} is rare, and a move that only takes from it hardly changes the policy: the ball is long that way, ${longest.toFixed(1)} logits out.`;
    } else shape = ` The ball reaches ${longest.toFixed(1)} logits out.`;
    const fit = gap < 0.08
      ? ` The ellipse differs from the exact ball by at most ${Math.round(gap * 100)}% in radius: at this δ the quadratic is a good map.`
      : ` The ellipse differs from the exact ball by up to ${Math.round(gap * 100)}% in radius: the quadratic is the picture up close. Lower δ and they meet.`;
    const text = who + shape + fit;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    paused = leg < TOUR.length - 1;
    play.textContent = paused ? 'Resume' : 'Play';
    draw();
  }
  const ease = (x) => x * x * (3 - 2 * x);
  function frame(now) {
    if (!running || !figure.isConnected) return;
    const dt = Math.min(60, now - last);
    last = now;
    clock += dt;
    const from = TOUR[leg];
    const to = TOUR[leg + 1];
    if (reduce) {
      if (clock >= JUMP_MS) { clock = 0; leg += 1; t = [...TOUR[leg]]; draw(); }
    } else if (clock < MOVE_MS) {
      const s = ease(clock / MOVE_MS);
      t = [from[0] + s * (to[0] - from[0]), from[1] + s * (to[1] - from[1])];
      draw(false);
    } else if (clock < MOVE_MS + HOLD_MS) {
      if (t[0] !== to[0] || t[1] !== to[1]) { t = [...to]; draw(); }
    } else { clock = 0; leg += 1; }
    if (leg >= TOUR.length - 1) { t = [...TOUR[TOUR.length - 1]]; return stop(); }
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    play.textContent = 'Pause';
    if (!paused) {
      leg = 0;
      clock = 0;
      t = [...TOUR[0]];
    }
    paused = false;
    draw();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    delta = Number(slider.value);
    draw(!running);
  });

  // Dragging and the keyboard.
  const at = (event) => new DOMPoint(event.clientX, event.clientY).matrixTransform(view.getScreenCTM().inverse());
  function moveTheta(z) { t = [clampZ(z[0]), clampZ(z[1])]; }
  function moveProbe(z) { d = [clampZ(z[0]) - t[0], clampZ(z[1]) - t[1]]; }
  for (const [node, move, where] of [[thetaHandle, moveTheta, () => t], [probeHandle, moveProbe, () => [t[0] + d[0], t[1] + d[1]]]]) {
    node.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (running || paused) { running = false; paused = false; play.textContent = 'Play'; }
      node.setPointerCapture(event.pointerId);
      figure.classList.add('is-dragging');
    });
    node.addEventListener('pointermove', (event) => {
      if (!node.hasPointerCapture(event.pointerId)) return;
      const pt = at(event);
      move([Zx(pt.x), Zy(pt.y)]);
      draw(false);
    });
    const release = (event) => {
      if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
      figure.classList.remove('is-dragging');
      draw();
    };
    node.addEventListener('pointerup', release);
    node.addEventListener('pointercancel', release);
    node.addEventListener('keydown', (event) => {
      const stepSize = event.shiftKey ? 0.5 : 0.1;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
      if (!dir) return;
      event.preventDefault();
      if (running || paused) { running = false; paused = false; play.textContent = 'Play'; }
      const z = where();
      move([z[0] + stepSize * dir[0], z[1] + stepSize * dir[1]]);
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="ball"]')) mount(img);
