// The moving version of polar.svg.
//
// A grid of equal cells in (r, θ), with two cells marked, is bent into the
// plane by polar coordinates g(r, θ) = (r cos θ, r sin θ). The frames in
// between show the point (1 - t)(r, θ) + t g(r, θ): a way to watch the grid
// bend, not polar coordinates themselves. The numbers are the areas of the two
// marked cells in units of dr dθ, measured on the drawn shapes. Play bends the
// grid; the slider moves it by hand. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const DR = 0.2;
const DT = Math.PI / 16;
const RMAX = 2;
const TMAX = Math.PI / 2;
const CELLS = [[0.4, 4 * DT, 'goal'], [1.4, 4 * DT, 'rule']];
// The drawing: data from -0.1 to 2.15 in both directions.
const OX = 48;
const OY = 262;
const U = 110; // pixels per unit
const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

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
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 296', role: 'img', 'aria-label': 'A grid of equal cells in r and θ bending into a quarter disc of rings and rays. Two marked cells of equal area become pieces of ring, the outer one three times the area of the inner one.' });
  const grid = svg('g');
  const rings = Array.from({ length: RMAX / DR + 1 }, () => grid.appendChild(svg('path', { class: 'live-level' })));
  const rays = Array.from({ length: 9 }, () => grid.appendChild(svg('path', { class: 'live-level' })));
  const cells = CELLS.map(([, , tone]) => grid.appendChild(svg('path', { style: `fill: var(--color-plot-${tone}); fill-opacity: 0.35; stroke: var(--color-plot-${tone}); stroke-width: 1.5; stroke-linejoin: round` })));
  const names = CELLS.map(([, , tone]) => svg('text', { class: `live-name live-${tone}`, style: 'font-weight: 600; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round' }));
  const axisX = svg('text', { x: OX + U * 2.1, y: OY + 18, 'text-anchor': 'end' });
  const axisY = svg('text', { x: OX - 8, y: OY - U * 2.0, 'text-anchor': 'end' });
  view.append(
    grid,
    svg('line', { x1: OX, y1: OY, x2: OX + U * 2.15, y2: OY, class: 'live-axis', style: 'stroke-width: 1' }),
    svg('line', { x1: OX, y1: OY, x2: OX, y2: OY - U * 2.15, class: 'live-axis', style: 'stroke-width: 1' }),
    ...names, axisX, axisY,
    svg('text', { x: 12, y: 20, class: 'live-title' }, 'Bending the (r, θ) grid by polar coordinates'),
  );
  figure.append(view);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: '100', step: '1', value: '0' });
  slider.setAttribute('aria-label', 'How far the grid has bent');
  controls.append(play, slider);
  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueIn = stat('inner, r = 0.5');
  const valueOut = stat('outer, r = 1.5');
  const valueRatio = stat('ratio');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(controls, stats, say);

  let t = 0;
  let running = false;
  let last = 0;

  function draw() {
    const s = ease(t);
    const place = (r, a) => [(1 - s) * r + s * r * Math.cos(a), (1 - s) * a + s * r * Math.sin(a)];
    const px = ([x, y]) => `${(OX + U * x).toFixed(1)} ${(OY - U * y).toFixed(1)}`;
    const path = (list) => `M${list.map(px).join('L')}`;
    const steps = (n, lo, hi) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
    rings.forEach((node, i) => node.setAttribute('d', path(steps(24, 0, TMAX).map((a) => place(i * DR, a)))));
    rays.forEach((node, j) => node.setAttribute('d', path(steps(10, 0, RMAX).map((r) => place(r, j * DT)))));
    const areas = CELLS.map(([r, a], n) => {
      const outline = [...steps(8, a, a + DT).map((b) => place(r, b)), ...steps(8, a + DT, a).map((b) => place(r + DR, b))];
      cells[n].setAttribute('d', `${path(outline)}Z`);
      let twice = 0; // the shoelace formula
      outline.forEach(([x, y], i) => {
        const [u, v] = outline[(i + 1) % outline.length];
        twice += x * v - u * y;
      });
      const [cx, cy] = place(r + DR + 0.06, a + DT / 2);
      const area = Math.abs(twice) / 2 / (DR * DT);
      names[n].setAttribute('x', (OX + U * cx).toFixed(1));
      names[n].setAttribute('y', (OY - U * cy + 4).toFixed(1));
      names[n].textContent = `${area.toFixed(2)} dr dθ`;
      return area;
    });
    axisX.textContent = s < 0.5 ? 'r' : 'x';
    axisY.textContent = s < 0.5 ? 'θ' : 'y';
    valueIn.textContent = areas[0].toFixed(2);
    valueOut.textContent = areas[1].toFixed(2);
    valueRatio.textContent = (areas[1] / areas[0]).toFixed(2);
    slider.setAttribute('aria-valuetext', `${Math.round(t * 100)} percent bent`);
    const text = s < 0.001
      ? 'Equal cells, each dr wide in r and dθ tall in θ: area dr dθ. Press Play to bend the grid.'
      : s > 0.999
        ? 'Polar coordinates: each cell is now a piece of ring, dr thick and r dθ long, so its area is r dr dθ. The outer cell, at r = 1.5, covers three times the area of the inner one, at r = 0.5, so the same mass there is spread three times as thin.'
        : 'The θ lines curl into rays and the r lines into rings. Cells far from the centre spread out; cells near it shrink.';
    if (say.textContent !== text) say.textContent = text;
    figure.classList.toggle('is-best', s > 0.999);
  }

  function stop() {
    running = false;
    play.textContent = t >= 1 ? 'Play again' : 'Play';
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    t = Math.min(1, t + Math.max(0, now - last) / 2400);
    last = now;
    slider.value = String(Math.round(t * 100));
    draw();
    if (t >= 1) return stop();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (t >= 1) t = 0;
    if (reduce) {
      t = 1;
      slider.value = '100';
      draw();
      return stop();
    }
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    t = Number(slider.value) / 100;
    stop();
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="polar"]')) mount(img);
