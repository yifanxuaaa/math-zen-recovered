// The moving version of coupling.svg: the coupling in the proof of Theorem 1.
//
// Two walkers share one stream of random numbers. Each step draws u, then v.
// The Walker (π) steps up when v < p(s) and down otherwise; π̃ uses the same v
// at its own state, and takes the other step when its coin, u < α, comes up.
// So while the two stand on the same state their actions differ with
// probability α exactly, and until the first coin comes up they are on the
// same state: the gap term of the proof is zero for them. n_t counts the coins
// that came up before step t, and P(n_t > 0) = 1 − (1 − α)ᵗ. Below, that curve
// is drawn beside the share of 400 coupled pairs that have disagreed by step t;
// its right-hand scale is the proof's bound on the gap at step t,
// P(n_t > 0) · 2 · 2αε. The slider changes α and keeps the random numbers, so
// coins come up or go down where u crosses α. Play walks the run; it never
// starts by itself, and with reduced motion each press takes one step. The
// default run (seed 198, α = 0.1) is coupling.svg, drawn by
// tools/figures/trpo-argument.py; keep the two in step.
const NS = 'http://www.w3.org/2000/svg';
const T = 24;
const LEVELS = 9;
const START = 4;
const PAIRS = 400;
const SEED = 198;
const STEP_MS = 640;
const [X0, X1] = [40, 306];
const XT = (t) => X0 + (t * (X1 - X0)) / T;
const YS = (s) => 152 - s * 11;
const YP = (q) => 276 - q * 72;

const lcg = (seed) => {
  let s = seed % 4294967296;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
};
const pUp = (s) => Math.min(0.9, Math.max(0.1, 0.5 + 0.07 * (START - s)));
function coupled(seed, alpha) {
  const r = lcg(seed);
  let [s, st] = [START, START];
  const a = [s];
  const b = [st];
  const coins = [];
  for (let t = 0; t < T; t += 1) {
    const u = r();
    const v = r();
    const up = v < pUp(s) ? 1 : -1;
    let upT = v < pUp(st) ? 1 : -1;
    if (u < alpha) upT = -upT;
    coins.push(u < alpha);
    s = Math.min(LEVELS - 1, Math.max(0, s + up));
    st = Math.min(LEVELS - 1, Math.max(0, st + upT));
    a.push(s);
    b.push(st);
  }
  return { a, b, coins, first: coins.indexOf(true) };
}
// The share of PAIRS coupled pairs (seeds seed + 7919 k) with n_t > 0, t = 0..T.
function shareDisagreed(seed, alpha) {
  const count = new Array(T + 1).fill(0);
  for (let k = 0; k < PAIRS; k += 1) {
    const r = lcg(seed + 7919 * (k + 1));
    let hit = false;
    for (let t = 0; t < T; t += 1) {
      const u = r();
      r();
      hit = hit || u < alpha;
      if (hit) count[t + 1] += 1;
    }
  }
  return count.map((c) => c / PAIRS);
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
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value); };
// Text with _x for a subscript and ^x for a superscript, as HTML or SVG.
function rich(node, text, inSvg = false) {
  node.replaceChildren();
  for (const part of text.split(/([_^][\w]+)/)) {
    if (!part) continue;
    if (part[0] === '_' || part[0] === '^') {
      const sub = part[0] === '_';
      if (inSvg) node.append(svg('tspan', { 'baseline-shift': sub ? 'sub' : 'super', 'font-size': '75%' }, part.slice(1)));
      else node.append(html(sub ? 'sub' : 'sup', null, part.slice(1)));
    } else node.append(part);
  }
  return node;
}
const fix = (v, d = 2) => v.toFixed(d);
const ease = (u) => u * u * (3 - 2 * u);
const halo = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';

// A small character in the style of duel.js, looking right; π̃ wears its tilde as a hat.
function walker(color, tilde) {
  const g = svg('g');
  const u = 1.9;
  const block = (x, w, top, h, fill = color) => g.append(svg('rect', { x: x * u, y: -top * u, width: w * u, height: h * u, style: `fill: ${fill}; stroke: none` }));
  block(-4.5, 9, 7, 5);
  block(-5.5, 1, 5, 2);
  block(4.5, 1, 5, 2);
  for (const leg of [-3.5, -1.5, 0.5, 2.5]) block(leg, 1, 2, 2);
  block(-2.1, 1, 6, 2, 'var(--color-ink)');
  block(1.9, 1, 6, 2, 'var(--color-ink)');
  if (tilde) for (const [x, top] of [[-3.5, 8.6], [-2, 9.6], [-0.5, 9.1], [1, 8.6], [2.5, 9.6]]) block(x, 1.5, top, 1);
  return g;
}

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const WALK = 'var(--color-reinforcement-ink)';
  const BOLD = 'var(--color-plot-orange)';
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 296', role: 'img', 'aria-label': 'Two walkers stepping through 24 steps side by side, a row of coins above them, and below the chance that a coin has come up by step t.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'Two walkers, one set of coins'));
  view.append(svg('text', { x: 8, y: 48, style: 'font-size: 11px' }, 'coins'));
  view.append(svg('text', { x: 8, y: 68, style: 'font-size: 11px' }, 'state'));
  const shade = view.appendChild(svg('rect', { y: 56, height: 104, style: `fill: ${BOLD}; fill-opacity: 0.07; stroke: none` }));
  const split = view.appendChild(svg('line', { y1: 52, y2: 160, style: `stroke: ${BOLD}; stroke-width: 1; stroke-dasharray: 2 3` }));
  for (let s = 0; s < LEVELS; s += 1) view.append(svg('line', { x1: X0, y1: YS(s), x2: X1, y2: YS(s), class: 'live-level' }));
  const coins = Array.from({ length: T }, (_, t) => view.appendChild(svg('circle', { cx: XT(t + 0.5).toFixed(1), cy: 44, r: 4.2, style: 'stroke-width: 1.2' })));
  const pathB = view.appendChild(svg('path', { style: `fill: none; stroke: ${BOLD}; stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round` }));
  const pathA = view.appendChild(svg('path', { style: `fill: none; stroke: ${WALK}; stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round` }));
  const walkerB = view.appendChild(walker(BOLD, true));
  const walkerA = view.appendChild(walker(WALK, false));
  const sameName = view.appendChild(svg('text', { y: 174, 'text-anchor': 'middle' }, 'same state'));
  const apartName = view.appendChild(rich(svg('text', { y: 174, 'text-anchor': 'middle', style: `fill: ${BOLD}` }), 'n_t > 0: they may differ', true));
  // The chance that a coin has come up, and the gap bound it gives (right-hand scale).
  const rightTicks = [];
  for (const q of [0, 0.5, 1]) {
    view.append(svg('line', { x1: X0, y1: YP(q), x2: X1, y2: YP(q), class: q ? 'live-level' : 'live-axis', style: 'stroke-width: 1' }));
    view.append(svg('text', { x: X0 - 6, y: YP(q) + 4, 'text-anchor': 'end' }, String(q)));
    rightTicks.push([q, view.appendChild(svg('text', { x: X1 + 5, y: YP(q) + 4, style: 'font-size: 10px' }))]);
  }
  view.append(rich(svg('text', { x: X0, y: YP(1) - 10, style: `fill: ${BOLD}; font-weight: 600` }), 'P(n_t > 0) = 1 − (1 − α)^t', true));
  view.append(svg('text', { x: 334, y: YP(1) - 10, 'text-anchor': 'end' }, 'gap ≤'));
  const curve = view.appendChild(svg('path', { style: `fill: none; stroke: ${BOLD}; stroke-width: 2; stroke-linejoin: round` }));
  const dots = Array.from({ length: T }, () => view.appendChild(svg('circle', { r: 1.9, style: 'fill: var(--color-ink)' })));
  const now = view.appendChild(svg('path', { style: 'fill: none; stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 1 3' }));
  const nowDot = view.appendChild(svg('circle', { r: 4, class: 'live-dot', style: `stroke: ${BOLD}; stroke-width: 2` }));
  for (let t = 0; t <= T; t += 6) view.append(svg('text', { x: XT(t), y: 292, 'text-anchor': 'middle' }, (t ? '' : 't = ') + t));
  figure.append(view);

  const key = html('ul', 'live-key');
  const item = (mark, label) => {
    const li = html('li');
    li.append(mark);
    rich(li.appendChild(html('span')), label);
    key.append(li);
  };
  const stroke = (color) => { const i = html('i'); i.style.borderColor = color; i.style.borderTopWidth = '2.2px'; return i; };
  item(stroke(WALK), 'π, the Walker');
  item(stroke(BOLD), 'π̃');
  const coinMark = html('i', 'live-pip');
  coinMark.style.cssText = `width: 9px; height: 9px; border: none; border-radius: 50%; background: ${BOLD}`;
  item(coinMark, 'a coin came up: their actions differ');
  const dotMark = html('i');
  dotMark.style.cssText = 'width: 4px; height: 4px; border: none; border-radius: 50%; background: var(--color-ink)';
  item(dotMark, `share of ${PAIRS} coupled pairs with n_t > 0`);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const fresh = html('button', null, 'New coins');
  for (const b of [play, step, fresh]) b.type = 'button';
  const range = html('input');
  Object.assign(range, { type: 'range', min: '0.02', max: '0.3', step: '0.01', value: '0.1' });
  const alphaName = html('label', null, 'α = 0.10');
  range.id = `coupling-alpha-${Math.random().toString(36).slice(2, 8)}`;
  alphaName.htmlFor = range.id;
  controls.append(play, step, fresh, alphaName, range);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    row.append(rich(html('dt'), name));
    const value = row.appendChild(html('dd'));
    stats.append(row);
    return value;
  };
  const statT = stat('step t');
  const statN = stat('n_t, this pair');
  const statP = stat('P(n_t > 0)');
  const statGap = stat('gap ≤');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, controls, stats, say);

  let seed = SEED;
  let alpha = 0.1;
  let run = coupled(seed, alpha);
  let share = shareDisagreed(seed, alpha);
  let p = T; // how far the run is shown, in steps
  let running = false;
  let last = 0;
  let played = false;
  let said = '';

  const at = (path, q) => {
    const i = Math.min(T - 1, Math.floor(q));
    const f = q >= T ? 1 : ease(q - i);
    return path[i] + (path[i + 1] - path[i]) * f;
  };
  const trace = (path, q, off) => {
    const pts = [];
    for (let t = 0; t <= Math.floor(q) && t <= T; t += 1) pts.push([XT(t), YS(path[t]) + off]);
    if (q < T && q > Math.floor(q)) pts.push([XT(q), YS(at(path, q)) + off]);
    return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
  };

  function draw() {
    const t = Math.min(T, Math.floor(p + 1e-9));
    const { a, b, coins: hits, first } = run;
    hits.forEach((hit, i) => {
      const shown = i < p - 1e-9;
      coins[i].style.fill = hit && shown ? BOLD : 'var(--color-figure)';
      coins[i].style.stroke = hit && shown ? BOLD : 'var(--color-rule)';
    });
    const parted = first >= 0 && p > first;
    const xs = parted ? XT(first + 0.5) : X1 + 14;
    set(shade, { x: xs.toFixed(1), width: Math.max(0, X1 + 14 - xs).toFixed(1) });
    split.style.display = parted ? '' : 'none';
    set(split, { x1: xs.toFixed(1), x2: xs.toFixed(1) });
    sameName.style.display = xs - X0 >= 70 ? '' : 'none';
    set(sameName, { x: ((X0 + Math.min(xs, X1)) / 2).toFixed(1) });
    apartName.style.display = parted && X1 - xs >= 150 ? '' : 'none';
    set(apartName, { x: ((xs + X1) / 2).toFixed(1) });
    pathA.setAttribute('d', trace(a, p, -1.7));
    pathB.setAttribute('d', trace(b, p, 1.7));
    const ya = at(a, p);
    const yb = at(b, p);
    // Side by side when up to two states apart, where they would overlap.
    const close = Math.abs(ya - yb) < 2.5;
    walkerA.setAttribute('transform', `translate(${(XT(p) - (close ? 11 : 0)).toFixed(1)} ${(YS(ya) - 4).toFixed(1)})`);
    walkerB.setAttribute('transform', `translate(${(XT(p) + (close ? 11 : 0)).toFixed(1)} ${(YS(yb) - 4).toFixed(1)})`);
    for (const [q, node] of rightTicks) node.textContent = q ? `${fix(4 * alpha * q)}ε` : '0';
    const n = Math.max(2, Math.ceil(p * 8));
    curve.setAttribute('d', `M${Array.from({ length: n + 1 }, (_, i) => { const q = (p * i) / n; return `${XT(q).toFixed(1)} ${YP(1 - (1 - alpha) ** q).toFixed(1)}`; }).join('L')}`);
    dots.forEach((dot, i) => {
      set(dot, { cx: XT(i + 1).toFixed(1), cy: YP(share[i + 1]).toFixed(1) });
      dot.style.display = i + 1 <= p + 1e-9 ? '' : 'none';
    });
    const P = 1 - (1 - alpha) ** p;
    const atEnd = p >= T && !running;
    now.style.display = atEnd ? 'none' : '';
    nowDot.style.display = atEnd ? 'none' : '';
    now.setAttribute('d', `M${XT(p).toFixed(1)} 52V160M${XT(p).toFixed(1)} ${YP(1) - 4}V${YP(0)}`);
    set(nowDot, { cx: XT(p).toFixed(1), cy: YP(P).toFixed(1) });

    const nt = hits.slice(0, t).filter(Boolean).length;
    const Pt = 1 - (1 - alpha) ** t;
    statT.textContent = String(t);
    statN.textContent = String(nt);
    statP.textContent = fix(Pt);
    statGap.textContent = `${fix(4 * alpha * Pt, 3)}ε`;
    alphaName.textContent = `α = ${fix(alpha)}`;
    range.setAttribute('aria-valuetext', `alpha ${fix(alpha)}`);
    let text;
    if (t === 0) text = `Both walkers start on the same state. At every step one shared coin decides: with probability α = ${fix(alpha)} it comes up, and π̃ takes the other step.`;
    else if (nt === 0) text = `Step ${t}: no coin has come up yet (n_t = 0), so both took the same ${t === 1 ? 'step' : `${t} steps`} and stand on the same state: this pair adds nothing to the gap. Over all coins that happens with probability (1 − α)^t = ${fix(1 - Pt)}.`;
    else if (a[t] !== b[t]) text = `Step ${t}: the coin of step ${first} came up${nt > 1 ? ` (and ${nt - 1} more since)` : ''}, so π̃ went the other way and they stand on different states. For such a pair the proof only has |Ā(s̃_t) − Ā(s_t)| ≤ 2 · 2αε. Averaged over the coins, the gap at step ${t} is at most P(n_t > 0) · 4αε = ${fix(4 * alpha * Pt, 3)}ε.`;
    else text = `Step ${t}: ${nt === 1 ? 'a coin came up once' : `coins came up ${nt} times`}, yet the walkers happen to share a state again. The proof does not count on that: once n_t > 0 it uses only the bound 2 · 2αε for the pair, so the gap at step ${t} is at most ${fix(4 * alpha * Pt, 3)}ε.`;
    if (text !== said) {
      said = text;
      rich(say, text);
    }
    play.textContent = running ? 'Pause' : p >= T && played ? 'Replay' : reduce && played ? 'Next' : 'Play';
  }

  function tick(time) {
    if (!running || !figure.isConnected) return;
    p = Math.min(T, p + Math.max(0, Math.min(60, time - last)) / STEP_MS);
    last = time;
    if (p >= T) running = false;
    draw();
    if (running) requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
    draw();
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (p >= T) p = 0;
    if (reduce) {
      p = Math.min(T, Math.floor(p) + 1);
      played = true;
      return draw();
    }
    running = true;
    played = true;
    last = performance.now();
    draw();
    requestAnimationFrame(tick);
  });
  step.addEventListener('click', () => {
    running = false;
    p = p >= T ? 0 : Math.min(T, Math.floor(p + 1e-9) + 1);
    played = true;
    draw();
  });
  const recompute = () => {
    run = coupled(seed, alpha);
    share = shareDisagreed(seed, alpha);
    draw();
  };
  fresh.addEventListener('click', () => {
    seed = (seed * 69069 + 1) % 4294967296;
    recompute();
  });
  range.addEventListener('input', () => {
    alpha = Number(range.value);
    recompute();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="coupling"]')) mount(img);
