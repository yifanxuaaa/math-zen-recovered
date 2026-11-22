// The movable version of snakes.svg.
//
// Myers' greedy search on the edit graph of A = abcabba (across) and B = cbabac
// (down), one furthest-reaching D-path per Step: one edit from the furthest point
// on a neighbouring diagonal, then the longest run of diagonals (the snake). The
// rounds D = 0, 1, 2, ... spread out like a wavefront until one reaches the far
// corner; earlier rounds fade, and the row of V for the current round is written
// under the grid. The last Step traces the shortest edit script back. Play runs the
// rest; Reset starts again. Nothing moves until a button is pressed; with reduced
// motion each snake appears at once instead of growing. Without JavaScript the
// plain picture stays. Points that fall below the grid are not drawn.
//
// The strings are Myers' own example (Figure 1 of the 1986 paper), also used by
// math-zen/tools/figures/myers-diff.py, which draws snakes.svg.
const NS = 'http://www.w3.org/2000/svg';
const A = 'abcabba';
const B = 'cbabac';
const N = A.length;
const M = B.length;

const C = 42;
const GX = 40;
const GY = 56;
const GAP = 900;
const GROW = 380;
const X = (x) => GX + C * x;
const Y = (y) => GY + C * y;
const inside = ([x, y]) => x >= 0 && y >= 0 && x <= N && y <= M;

function search() {
  const V = { 1: 0 };
  const history = [];
  const steps = [];
  for (let D = 0; D <= N + M; D += 1) {
    const cur = {};
    for (let k = -D; k <= D; k += 2) {
      let x;
      let fk;
      if (k === -D || (k !== D && V[k - 1] < V[k + 1])) { x = V[k + 1]; fk = k + 1; } else { x = V[k - 1] + 1; fk = k - 1; }
      const start = [x, x - k];
      let y = x - k;
      while (x < N && y < M && A[x] === B[y]) { x += 1; y += 1; }
      cur[k] = x;
      const prev = D > 0 ? [V[fk], V[fk] - fk] : null;
      steps.push({ D, k, prev, start, end: [x, y], down: fk === k + 1 });
      if (x >= N && y >= M) {
        Object.assign(V, cur);
        history.push({ ...cur });
        return { D, history, steps };
      }
    }
    Object.assign(V, cur);
    history.push({ ...cur });
  }
  return null;
}

function trace(D, history) {
  let x = N;
  let y = M;
  const pts = [[x, y]];
  for (let d = D; d > 0; d -= 1) {
    const k = x - y;
    const prev = history[d - 1];
    const down = k === -d || (k !== d && (prev[k - 1] ?? -1) < (prev[k + 1] ?? -1));
    const pk = down ? k + 1 : k - 1;
    const px = prev[pk];
    const py = px - pk;
    const sx = down ? px : px + 1;
    while (x > sx) { x -= 1; y -= 1; pts.push([x, y]); }
    pts.push([px, py]);
    x = px;
    y = py;
  }
  while (x > 0) { x -= 1; y -= 1; pts.push([x, y]); }
  return pts.reverse();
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

function mount(img) {
  const { D: best, history, steps } = search();
  const path = trace(best, history);
  const lines = [];
  for (let i = 0; i + 1 < path.length; i += 1) {
    const [x0, y0] = path[i];
    const [x1, y1] = path[i + 1];
    if (x1 > x0 && y1 > y0) lines.push(`= ${A[x0]}`);
    else if (x1 > x0) lines.push(`− ${A[x0]}`);
    else lines.push(`+ ${B[y0]}`);
  }
  const total = steps.length + 1;

  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${X(N) + 44} ${Y(M) + 64}`, role: 'img', 'aria-label': 'The edit graph of abcabba and cbabac. The greedy search draws, round by round, the furthest point each D-path reaches on each diagonal, until one reaches the far corner with D = 5.' });
  for (let x = 1; x <= N; x += 1) view.append(svg('text', { x: (X(x - 1) + X(x)) / 2, y: GY - 12, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 18px; fill: var(--color-ink)' }, A[x - 1]));
  for (let y = 1; y <= M; y += 1) view.append(svg('text', { x: GX - 12, y: (Y(y - 1) + Y(y)) / 2 + 6, 'text-anchor': 'end', style: 'font-family: var(--font-mono); font-size: 18px; fill: var(--color-ink)' }, B[y - 1]));
  for (let x = 0; x <= N; x += 1) view.append(svg('line', { x1: X(x), y1: Y(0), x2: X(x), y2: Y(M), style: 'stroke: var(--color-rule)' }));
  for (let y = 0; y <= M; y += 1) view.append(svg('line', { x1: X(0), y1: Y(y), x2: X(N), y2: Y(y), style: 'stroke: var(--color-rule)' }));
  for (let x = 1; x <= N; x += 1) {
    for (let y = 1; y <= M; y += 1) {
      if (A[x - 1] === B[y - 1]) view.append(svg('line', { x1: X(x - 1), y1: Y(y - 1), x2: X(x), y2: Y(y), style: 'stroke: var(--color-muted); stroke-dasharray: 3 3' }));
    }
  }
  // diagonal numbers k = x - y where each diagonal leaves the grid (bottom or right edge)
  const kLabels = {};
  for (let k = -5; k <= 5; k += 1) {
    const end = k >= N - M ? [N, N - k] : [M + k, M];
    if (!inside(end) || (end[0] === 0 && end[1] === 0)) continue;
    const pos = k >= N - M ? { x: X(end[0]) + 16, y: Y(end[1]) + 5, a: 'start' } : { x: X(end[0]), y: Y(end[1]) + 26, a: 'middle' };
    const label = svg('text', { x: pos.x, y: pos.y, 'text-anchor': pos.a, style: 'font-size: 13px' }, String(k));
    kLabels[k] = label;
    view.append(label);
  }
  view.append(svg('text', { x: X(0) - 6, y: Y(M) + 26, 'text-anchor': 'middle', style: 'font-size: 13px; font-style: italic' }, 'k'));
  const band = svg('line', { style: 'stroke: var(--color-plot-goal); stroke-width: 14; stroke-opacity: 0.08; stroke-linecap: round' });
  const drawn = svg('g');
  const final = svg('path', { fill: 'none', style: 'stroke: var(--color-ink); stroke-width: 4; stroke-linejoin: round; stroke-linecap: round' });
  const dots = svg('g');
  const vLine = svg('text', { x: GX - 30, y: Y(M) + 58, style: 'font-size: 15px; fill: var(--color-ink)' });
  view.append(band, drawn, final, dots, vLine);

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-rule', 'one edit'], ['live-goal', 'snake: free diagonals'], ['live-goal live-dash', 'equal lines']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (label) => { const b = html('button', null, label); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const r = html('div');
    const value = html('dd');
    r.append(html('dt', null, name), value);
    stats.append(r);
    return value;
  };
  const dOut = stat('edits D');
  const kOut = stat('diagonal k = x − y');
  const xOut = stat('furthest point');
  const sOut = stat('snake length');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0; // steps shown
  let progress = 1; // of the newest snake
  let frame = 0;
  let timer = 0;
  let playing = false;

  const seg = (a, b, style) => svg('line', { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), style });

  function draw() {
    drawn.replaceChildren();
    dots.replaceChildren();
    const shown = Math.min(at, steps.length);
    const current = shown ? steps[shown - 1] : null;
    const done = at > steps.length;
    for (let i = 0; i < shown; i += 1) {
      const s = steps[i];
      const fresh = current && s.D === current.D && !done;
      const last = i === shown - 1;
      const op = fresh ? 1 : 0.22;
      if (s.prev && inside(s.prev) && inside(s.start)) drawn.append(seg(s.prev, s.start, `stroke: var(--color-plot-rule); stroke-width: 2.4; stroke-opacity: ${op}`));
      if (s.end[0] > s.start[0] && inside(s.end)) {
        const p = last ? progress : 1;
        const end = [s.start[0] + (s.end[0] - s.start[0]) * p, s.start[1] + (s.end[1] - s.start[1]) * p];
        drawn.append(seg(s.start, end, `stroke: var(--color-plot-goal); stroke-width: 5; stroke-linecap: round; stroke-opacity: ${fresh ? 0.85 : 0.2}`));
      }
      if ((!last || progress >= 1) && inside(s.end)) {
        dots.append(svg('circle', { cx: X(s.end[0]), cy: Y(s.end[1]), r: 12, style: `fill: var(--color-figure); stroke: var(--color-plot-goal); stroke-width: 1.6; opacity: ${fresh ? 1 : 0.4}` }));
        dots.append(svg('text', { x: X(s.end[0]), y: Y(s.end[1]) + 5, 'text-anchor': 'middle', style: `font-size: 14px; font-weight: 600; fill: var(--color-plot-goal); opacity: ${fresh ? 1 : 0.4}` }, String(s.D)));
      }
    }
    for (const [k, label] of Object.entries(kLabels)) {
      label.style.fill = current && !done && Number(k) === current.k ? 'var(--color-plot-goal)' : 'var(--color-muted)';
      label.style.fontWeight = current && !done && Number(k) === current.k ? '700' : '400';
    }
    if (current && !done) {
      const k = current.k;
      const a = [Math.max(0, k), Math.max(0, k) - k];
      const len = Math.min(N - a[0], M - a[1]);
      band.setAttribute('x1', X(a[0]));
      band.setAttribute('y1', Y(a[1]));
      band.setAttribute('x2', X(a[0] + len));
      band.setAttribute('y2', Y(a[1] + len));
      band.style.display = '';
    } else band.style.display = 'none';
    final.setAttribute('d', done ? `M${path.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L')}` : '');
    // the row of V for the current round, as far as it is computed
    if (current && !done) {
      const row = steps.slice(0, shown).filter((s) => s.D === current.D).map((s) => `${s.k}:${s.end[0]}`);
      vLine.textContent = `V, round ${current.D}:  ${row.join('  ')}`;
    } else vLine.textContent = done ? lines.map((l) => l.replace(' ', '')).join(' ') : '';

    let words;
    if (!current) {
      words = 'Each round D finds, on every diagonal a D-path can reach, the point furthest along it. Press Step for the first one.';
      dOut.textContent = '–'; kOut.textContent = '–'; xOut.textContent = '–'; sOut.textContent = '–';
    } else {
      const s = current;
      const snake = s.end[0] - s.start[0];
      dOut.textContent = String(s.D);
      kOut.textContent = String(s.k);
      xOut.textContent = inside(s.end) ? `(${s.end[0]}, ${s.end[1]})` : 'off grid';
      sOut.textContent = String(snake);
      if (!s.prev) words = 'D = 0: from (0, 0) follow diagonals while the lines agree. a ≠ c, so the 0-path stops at once.';
      else if (!inside(s.end)) {
        words = `D = ${s.D}, diagonal ${s.k}: this furthest point lies below the last line of B, off the grid. A path out there can never come back to the corner, so it is not drawn.`;
      } else {
        const edit = s.down ? `step down (insert ${B[s.start[1] - 1]})` : `step right (delete ${A[s.start[0] - 1]})`;
        words = `D = ${s.D}, diagonal ${s.k}: from the furthest ${s.D - 1}-edit point on diagonal ${s.down ? s.k + 1 : s.k - 1}, ${edit}, then ${snake ? `slide ${snake} diagonal${snake > 1 ? 's' : ''} for free` : 'no free slide'}.`;
      }
      if (at === steps.length) words += ` It reaches (${N}, ${M}): the shortest edit script has ${best} edits. Step once more to trace it back.`;
      if (done) words = `The shortest edit script, along the black path: ${lines.join(', ')}. Right deletes, down inserts, a diagonal keeps a line.`;
    }
    if (say.textContent !== words) say.textContent = words;
    step.disabled = at >= total && progress >= 1;
  }

  function grow() {
    cancelAnimationFrame(frame);
    if (still.matches || at > steps.length) { progress = 1; draw(); return; }
    progress = 0;
    draw();
    const t0 = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      progress = Math.min(1, (now - t0) / GROW);
      draw();
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  function advance() {
    if (at >= total) return false;
    at += 1;
    grow();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= total) { stop(); return; }
    timer = setTimeout(next, GAP);
  }
  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= total) { at = 0; progress = 1; draw(); }
    playing = true;
    play.textContent = 'Pause';
    next();
  });
  reset.addEventListener('click', () => { stop(); cancelAnimationFrame(frame); at = 0; progress = 1; draw(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="snakes"]')) mount(img);
