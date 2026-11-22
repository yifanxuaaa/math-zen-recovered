// The moving version of hourglass.svg: the opening picture of the VAE page.
//
// The network as an hourglass. The encoder squeezes a shape down to a spot in
// the bottleneck, drawn as a small map: every kind of shape has its own region
// there, and the regions are packed around the dashed circle, the standard
// normal distribution. The decoder draws a shape again from one spot alone.
// The shapes go in two at a time, and the decoder draws from the spot halfway
// between their two: two of a kind give the shape back, two different shapes
// give a blend. Six pairs in all. The positions and the blends are a
// storyboard, not a computation. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
// Each kind of shape: its outline around (0, 0), and the centre of its region
// on the map, measured from the centre of the map.
const KINDS = {
  t: { one: 'a triangle', two: 'Two triangles', many: 'triangles', d: 'M0 -22L25 20H-25Z', at: [-17, -14] },
  r: { one: 'a rectangle', two: 'Two rectangles', many: 'rectangles', d: 'M-23 -18H23V18H-23Z', at: [17, -14] },
  c: { one: 'a circle', two: 'Two circles', many: 'circles', d: 'M-22 0A22 22 0 1 0 22 0A22 22 0 1 0 -22 0Z', at: [0, 18] },
};
// What the decoder draws from the spot halfway between two different kinds.
const BLENDS = {
  tr: 'M-12 -20H12L24 19H-24Z',
  rc: 'M-10 -20H10Q23 -20 23 -7V7Q23 20 10 20H-10Q-23 20 -23 7V-7Q-23 -20 -10 -20Z',
  tc: 'M0 -23Q7 -23 11 -15L23 8Q28 21 15 22H-15Q-28 21 -23 8L-11 -15Q-7 -23 0 -23Z',
};
const PAIRS = ['tt', 'rr', 'cc', 'tr', 'rc', 'tc'];
const POSTER = 3; // the pair shown before Play is pressed
const BEATS = 5; // a pair drops in, is encoded, the halfway spot is taken, it is decoded, and the result rests
const TURNS = PAIRS.length * BEATS;
const TURN_MS = 900;
const SLOTS = [[43, 82], [43, 178]];
const MAP = [280, 130];
const OUT = [514, 130];
const REGION = [25, 23];
const SMALL = 0.14; // the size of a shape when it reaches the bottleneck

const svg = (tag, attrs = {}) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const ease = (u) => u * u * (3 - 2 * u);
const mix = (a, b, u) => a + (b - a) * u;
const unit = (u) => Math.max(0, Math.min(1, u));
const between = (p, q, u) => [mix(p[0], q[0], u), mix(p[1], q[1], u)];
const place = (node, [x, y], scale = 1) => node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)})`);

// The same blocky character as on the GAN page, on a grid of step u, with a
// lens (it looks at the shapes) or a brush (it draws them).
function character(cx, y, u, tool, dir) {
  const group = svg('g');
  const block = (x, w, top, h, kind = 'hourglass-claude') => group.append(svg('rect', { x: (cx + x * u).toFixed(1), y: (y - top * u).toFixed(1), width: (w * u).toFixed(1), height: (h * u).toFixed(1), class: kind }));
  block(-4.5, 9, 7, 5);
  block(-5.5, 1, 5, 2);
  block(4.5, 1, 5, 2);
  for (const leg of [-3.5, -1.5, 0.5, 2.5]) block(leg, 1, 2, 2);
  block(-2.5 + dir * 0.4, 1, 6, 2, 'hourglass-dark');
  block(1.5 + dir * 0.4, 1, 6, 2, 'hourglass-dark');
  const [tx, ty] = [dir * 7, 4.6];
  if (tool === 'brush') {
    block(-3.5, 6, 8, 1, 'hourglass-dark'); // a beret
    block(-2.5, 3, 9, 1, 'hourglass-dark');
    block(0.5, 1, 10, 1, 'hourglass-dark');
    block(tx - 0.5, 1, ty + 3, 3.2, 'hourglass-grey');
    block(tx - 0.8, 1.6, ty + 4.6, 1.8);
  } else {
    block(-5, 10, 8, 1, 'hourglass-dark'); // a detective's hat
    block(-3, 6, 10, 2, 'hourglass-dark');
    block(tx - 0.3, 0.6, ty + 0.4, 2, 'hourglass-grey');
    group.append(svg('circle', { cx: (cx + tx * u).toFixed(1), cy: (y - (ty + 2) * u).toFixed(1), r: (1.8 * u).toFixed(1), class: 'hourglass-ring', style: `stroke-width:${(0.5 * u).toFixed(1)}px` }));
  }
  return group;
}

// A shape that can become any single kind or any blend.
function shape(id) {
  const node = svg('path', { class: 'hourglass-shape' });
  const show = (pair) => {
    const [a, b] = pair;
    const paint = a === b ? null : `url(#${id}-${pair})`;
    node.setAttribute('d', a === b ? KINDS[a].d : BLENDS[pair]);
    node.setAttribute('class', `hourglass-shape${paint ? '' : ` hourglass-${a}`}`);
    for (const name of ['fill', 'stroke']) paint ? node.setAttribute(name, paint) : node.removeAttribute(name);
  };
  return { node, show };
}

// Where the two shapes of a pair land on the map, and the spot halfway between.
function codes([a, b]) {
  const spread = a === b ? [8, 4] : [0, 0];
  const first = [MAP[0] + KINDS[a].at[0] - spread[0], MAP[1] + KINDS[a].at[1] - spread[1]];
  const second = [MAP[0] + KINDS[b].at[0] + spread[0], MAP[1] + KINDS[b].at[1] + spread[1]];
  return { first, second, mid: between(first, second, 0.5) };
}

function mount(img) {
  const id = 'hourglass';
  const figure = html('figure', 'live live-wide hourglass');
  const view = svg('svg', { viewBox: '0 16 560 228', role: 'img', 'aria-label': 'A network shaped like an hourglass: two shapes go in on the left, the encoder squeezes each to a spot in the bottleneck, and the decoder draws a shape from the spot halfway between them.' });

  const defs = svg('defs');
  for (const pair of Object.keys(BLENDS)) {
    const gradient = svg('linearGradient', { id: `${id}-${pair}`, gradientUnits: 'userSpaceOnUse', x1: -24, y1: 0, x2: 24, y2: 0 });
    gradient.append(svg('stop', { offset: 0, class: `hourglass-stop-${pair[0]}` }), svg('stop', { offset: 1, class: `hourglass-stop-${pair[1]}` }));
    defs.append(gradient);
  }
  view.append(defs);

  for (const [x, y] of [...SLOTS, OUT]) view.append(svg('rect', { x: x - 31, y: y - 31, width: 62, height: 62, rx: 6, class: 'hourglass-slot' }));
  for (const x of [82, 470]) view.append(svg('path', { d: `M${x} 130h9m-4 -4l4 4l-4 4`, class: 'hourglass-flow' }));
  const halves = [svg('polygon', { points: '98,30 198,80 198,180 98,230', class: 'hourglass-half' }), svg('polygon', { points: '362,80 462,30 462,230 362,180', class: 'hourglass-half' })];
  view.append(...halves);

  // The bottleneck as a map: two axes, a region for each kind, and the dashed circle.
  view.append(svg('path', { d: `M${MAP[0] - 62} ${MAP[1]}h124M${MAP[0]} ${MAP[1] - 62}v124`, class: 'hourglass-axis' }));
  const regions = {};
  for (const [kind, { at }] of Object.entries(KINDS)) {
    regions[kind] = view.appendChild(svg('ellipse', { cx: MAP[0] + at[0], cy: MAP[1] + at[1], rx: REGION[0], ry: REGION[1], class: `hourglass-region hourglass-${kind}` }));
  }
  view.append(svg('circle', { cx: MAP[0], cy: MAP[1], r: 48, class: 'hourglass-prior' }));

  const movers = [shape(id), shape(id)];
  const result = shape(id);
  const link = svg('line', { class: 'hourglass-link' });
  const halos = [svg('circle', { class: 'hourglass-halo' }), svg('circle', { class: 'hourglass-halo' })];
  const dots = [svg('circle', { class: 'hourglass-dot' }), svg('circle', { class: 'hourglass-dot' })];
  const middle = svg('circle', { class: 'hourglass-middle' });
  const inputs = [shape(id), shape(id)];
  for (const mover of movers) mover.node.style.opacity = '0.7';
  view.append(...movers.map((m) => m.node), result.node, link, ...halos, ...dots, middle, ...inputs.map((m) => m.node));

  const workers = [character(146, 152, 4, 'lens', -1), character(414, 152, 4, 'brush', 1)];
  view.append(...workers);
  for (const [x, y, name] of [[148, 179, 'Encoder'], [412, 179, 'Decoder'], [280, 50, 'Bottleneck']]) {
    const label = svg('text', { x, y, 'text-anchor': 'middle', class: 'hourglass-label' });
    label.textContent = name;
    view.append(label);
  }

  const key = html('p', 'hourglass-key', 'Dashed circle: the standard normal distribution. Each kind of shape has its own region, packed around it.');
  const pairs = html('div', 'hourglass-pairs');
  pairs.setAttribute('role', 'group');
  pairs.setAttribute('aria-label', 'The six pairs');
  const chips = PAIRS.map((pair, index) => {
    const chip = html('button');
    chip.type = 'button';
    chip.setAttribute('aria-label', `Pair ${index + 1}: ${pair[0] === pair[1] ? KINDS[pair[0]].two.toLowerCase() : `${KINDS[pair[0]].one} and ${KINDS[pair[1]].one}`}`);
    const icon = svg('svg', { viewBox: '0 0 124 56', 'aria-hidden': 'true' });
    const times = svg('text', { x: 62, y: 35, 'text-anchor': 'middle' });
    times.textContent = '×';
    icon.append(times);
    [...pair].forEach((kind, k) => icon.append(svg('path', { d: KINDS[kind].d, transform: `translate(${28 + 68 * k} 28)`, class: `hourglass-shape hourglass-${kind}` })));
    chip.append(icon);
    pairs.append(chip);
    return chip;
  });

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(TURNS * 20), step: '1', value: '0' });
  slider.setAttribute('aria-label', 'Position in the six pairs');
  controls.append(play, slider);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, pairs, controls, say);

  let position = 0; // in beats
  let running = false;
  let last = 0;
  let shown = null;

  function draw() {
    const started = running || position > 0;
    const done = position >= TURNS;
    const at = started ? Math.min(position, TURNS - 1e-6) : (POSTER + 1) * BEATS - 1e-6;
    const index = Math.floor(at / BEATS);
    const beat = Math.floor(at) % BEATS;
    const u = at - Math.floor(at);
    const e = ease(u);
    const pair = PAIRS[index];
    const [a, b] = pair;
    const same = a === b;
    const code = codes(pair);
    const spots = [code.first, code.second];
    if (shown !== pair) {
      [a, b].forEach((kind, k) => {
        inputs[k].show(kind + kind);
        movers[k].show(kind + kind);
        dots[k].setAttribute('class', `hourglass-dot hourglass-${kind}`);
        halos[k].setAttribute('class', `hourglass-halo hourglass-${kind}`);
      });
      result.show(pair);
      shown = pair;
    }

    inputs.forEach(({ node }, k) => {
      const fall = beat === 0 ? ease(unit(1.4 * u - 0.4 * k)) : 1; // the second shape drops a little later
      place(node, [SLOTS[k][0], SLOTS[k][1] - 26 * (1 - fall)]);
      node.style.opacity = fall.toFixed(2);
    });
    movers.forEach(({ node }, k) => {
      node.style.display = beat === 1 ? '' : 'none';
      place(node, between(SLOTS[k], spots[k], e), mix(1, SMALL, e));
    });
    const landed = beat === 0 ? 0 : beat === 1 ? unit((u - 0.8) / 0.2) : 1;
    spots.forEach(([x, y], k) => {
      for (const [node, r] of [[halos[k], 8], [dots[k], 3.5]]) {
        node.setAttribute('cx', x.toFixed(1));
        node.setAttribute('cy', y.toFixed(1));
        node.setAttribute('r', (r * landed).toFixed(1));
      }
    });
    const drawn = beat < 2 ? 0 : beat === 2 ? ease(unit(2 * u)) : 1;
    const reach = between(code.first, code.second, drawn);
    link.style.display = drawn > 0 ? '' : 'none';
    for (const [name, value] of [['x1', code.first[0]], ['y1', code.first[1]], ['x2', reach[0]], ['y2', reach[1]]]) link.setAttribute(name, value.toFixed(1));
    middle.setAttribute('cx', code.mid[0].toFixed(1));
    middle.setAttribute('cy', code.mid[1].toFixed(1));
    middle.setAttribute('r', (4.5 * (beat < 2 ? 0 : beat === 2 ? ease(unit(2 * u - 1)) : 1)).toFixed(1));
    result.node.style.display = beat >= 3 ? '' : 'none';
    place(result.node, beat === 3 ? between(code.mid, OUT, e) : OUT, beat === 3 ? mix(SMALL, 1, e) : 1);

    for (const [kind, node] of Object.entries(regions)) node.classList.toggle('is-on', beat >= 1 && pair.includes(kind));
    [1, 3].forEach((turn, k) => {
      const active = started && !done && beat === turn;
      halves[k].classList.toggle('is-on', active);
      workers[k].setAttribute('transform', `translate(0 ${active ? (-6 * Math.sin(Math.PI * u)).toFixed(1) : 0})`);
    });
    chips.forEach((chip, k) => chip.setAttribute('aria-pressed', String(started && k === index)));

    const names = same ? KINDS[a].two.toLowerCase() : `${KINDS[a].one} and ${KINDS[b].one}`;
    slider.setAttribute('aria-valuetext', `pair ${index + 1} of ${PAIRS.length}: ${names}`);
    figure.classList.toggle('is-best', done);
    const lead = `Pair ${index + 1} of ${PAIRS.length}. `;
    const text = !started
      ? 'Shown: a triangle and a rectangle went in, and the decoder drew from the spot halfway between them. Press Play to see all six pairs.'
      : done
        ? 'Two of a kind give the shape back, and two different shapes give a blend. A blend is possible because the regions are packed together around the dashed circle, with no gap between them.'
        : beat === 0
          ? `${lead}${same ? KINDS[a].two : `${KINDS[a].one[0].toUpperCase()}${KINDS[a].one.slice(1)} and ${KINDS[b].one}`} go in.`
          : beat === 1
            ? `${lead}The encoder squeezes each shape down to a spot in the bottleneck. ${same ? `Both land in the region of the ${KINDS[a].many}.` : 'Each lands in the region of its own kind.'}`
            : beat === 2
              ? `${lead}Take the spot halfway between the two. ${same ? `It is still inside the region of the ${KINDS[a].many}.` : 'It lies where the two regions overlap.'}`
              : `${lead}The decoder sees only that spot, and draws ${same ? `${KINDS[a].one} again` : `something between ${KINDS[a].one} and ${KINDS[b].one}`}.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = position >= TURNS ? 'Play again' : 'Play';
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    position = Math.min(TURNS, position + Math.max(0, Math.min(50, now - last)) / TURN_MS);
    last = now;
    slider.value = String(Math.round(position * 20));
    if (position >= TURNS) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  function start() {
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= TURNS) position = 0;
    start();
  });
  slider.addEventListener('input', () => {
    position = Number(slider.value) / 20;
    stop();
  });
  chips.forEach((chip, k) => chip.addEventListener('click', () => {
    position = k * BEATS;
    slider.value = String(position * 20);
    if (!running) start();
  }));

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="hourglass"]')) mount(img);
