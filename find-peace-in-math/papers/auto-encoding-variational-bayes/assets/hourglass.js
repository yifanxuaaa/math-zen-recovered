// The moving version of hourglass.svg: the opening picture of the VAE page.
//
// The network as an hourglass. The encoder squeezes a shape down to a spot in
// the bottleneck, drawn as a small map: every kind of shape has its own region
// there, and the regions are packed around the dashed circle, the standard
// normal distribution. The decoder draws a shape again from one spot alone.
// The shapes drop in two at a time and go through the encoder one after the
// other, because an encoder takes one picture at a time. The spot halfway
// between their two is then taken by hand, and the decoder draws from it: two of a kind give the shape back, two different shapes
// give a blend. Six pairs, and last all three shapes together. The positions
// and the blends are a storyboard, not a computation. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
// Each kind of shape: its outline around (0, 0), and the centre of its region
// on the map, measured from the centre of the map.
const KINDS = {
  t: { one: 'a triangle', two: 'Two triangles', many: 'triangles', d: 'M0 -22L25 20H-25Z', at: [-20, -17] },
  r: { one: 'a rectangle', two: 'Two rectangles', many: 'rectangles', d: 'M-23 -18H23V18H-23Z', at: [20, -17] },
  c: { one: 'a circle', two: 'Two circles', many: 'circles', d: 'M-22 0A22 22 0 1 0 22 0A22 22 0 1 0 -22 0Z', at: [0, 22] },
};
// What the decoder draws from the spot in the middle of different kinds.
const BLENDS = {
  tr: 'M-12 -20H12L24 19H-24Z',
  rc: 'M-10 -20H10Q23 -20 23 -7V7Q23 20 10 20H-10Q-23 20 -23 7V-7Q-23 -20 -10 -20Z',
  tc: 'M0 -23Q7 -23 11 -15L23 8Q28 21 15 22H-15Q-28 21 -23 8L-11 -15Q-7 -23 0 -23Z',
  trc: 'M-7 -20H7Q14 -20 16 -13L23 10Q26 20 16 20H-16Q-26 20 -23 10L-16 -13Q-14 -20 -7 -20Z',
};
// Two of a kind, then two different kinds, in turn; and last all three.
const CASES = ['tt', 'tr', 'rr', 'rc', 'cc', 'tc', 'trc'];
const POSTER = 1; // the pair shown before Play is pressed
// The steps of a case: the shapes drop in, go through the encoder one at a
// time, the spot in the middle is taken, it is decoded, and the result rests.
const PHASES = ['drop', 'encode', 'mix', 'decode', 'rest'];
const STEPS = CASES.map((kinds) => ['drop', ...[...kinds].map(() => 'encode'), 'mix', 'decode', 'rest']);
const STARTS = STEPS.reduce((starts, steps) => [...starts, starts.at(-1) + steps.length], [0]); // the step at which each case begins
const TURNS = STARTS.at(-1);
const TURN_MS = 800;
const SLOTS = { 2: [[43, 82], [43, 178]], 3: [[43, 62], [43, 130], [43, 198]] }; // where two shapes wait, and where three do
const MAP = [280, 130];
const OUT = [514, 130];
const REGION = [30, 27];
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
// lens (the encoder: it looks at the shapes) or a brush (the decoder: it draws
// them). The two have their own colours.
function character(cx, y, u, tool, dir) {
  const group = svg('g');
  const body = tool === 'lens' ? 'hourglass-encoder' : 'hourglass-decoder';
  const block = (x, w, top, h, kind = body) => group.append(svg('rect', { x: (cx + x * u).toFixed(1), y: (y - top * u).toFixed(1), width: (w * u).toFixed(1), height: (h * u).toFixed(1), class: kind }));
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

// Where the shapes land on the map, and the spot in the middle of them.
function codes(kinds) {
  const spread = kinds[0] === kinds[1] ? [9, 5] : [0, 0]; // two of a kind land a little apart
  const spots = [...kinds].map((kind, k) => [MAP[0] + KINDS[kind].at[0] + (2 * k - 1) * spread[0], MAP[1] + KINDS[kind].at[1] + (2 * k - 1) * spread[1]]);
  return { spots, mid: [0, 1].map((axis) => spots.reduce((sum, spot) => sum + spot[axis], 0) / spots.length) };
}

// "two triangles", "a triangle and a rectangle", "a triangle, a rectangle and a circle".
function named(kinds) {
  if (kinds[0] === kinds[1]) return KINDS[kinds[0]].two.toLowerCase();
  const names = [...kinds].map((kind) => KINDS[kind].one);
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

function mount(img) {
  const id = 'hourglass';
  const figure = html('figure', 'live live-wide hourglass');
  const view = svg('svg', { viewBox: '0 16 560 228', role: 'img', 'aria-label': 'A network shaped like an hourglass: two shapes go in on the left, the encoder squeezes each to a spot in the bottleneck, and the decoder draws a shape from the spot in the middle of them.' });

  const defs = svg('defs');
  for (const pair of Object.keys(BLENDS)) {
    const gradient = svg('linearGradient', { id: `${id}-${pair}`, gradientUnits: 'userSpaceOnUse', x1: -24, y1: 0, x2: 24, y2: 0 });
    [...pair].forEach((kind, k) => gradient.append(svg('stop', { offset: k / (pair.length - 1), class: `hourglass-stop-${kind}` })));
    defs.append(gradient);
  }
  view.append(defs);

  const slot = ([x, y]) => view.appendChild(svg('rect', { x: x - 31, y: y - 31, width: 62, height: 62, rx: 6, class: 'hourglass-slot' }));
  const frames = SLOTS[3].map(slot);
  slot(OUT);
  for (const x of [82, 470]) view.append(svg('path', { d: `M${x} 130h9m-4 -4l4 4l-4 4`, class: 'hourglass-flow' }));
  const halves = [svg('polygon', { points: '98,30 198,80 198,180 98,230', class: 'hourglass-half hourglass-encoder' }), svg('polygon', { points: '362,80 462,30 462,230 362,180', class: 'hourglass-half hourglass-decoder' })];
  view.append(...halves);

  // The bottleneck as a map: two axes, a region for each kind, and the dashed circle.
  view.append(svg('path', { d: `M${MAP[0] - 68} ${MAP[1]}h136M${MAP[0]} ${MAP[1] - 68}v136`, class: 'hourglass-axis' }));
  const regions = {};
  for (const [kind, { at }] of Object.entries(KINDS)) {
    regions[kind] = view.appendChild(svg('ellipse', { cx: MAP[0] + at[0], cy: MAP[1] + at[1], rx: REGION[0], ry: REGION[1], class: `hourglass-region hourglass-${kind}` }));
  }
  view.append(svg('circle', { cx: MAP[0], cy: MAP[1], r: 57, class: 'hourglass-prior' }));

  const three = (make) => [make(), make(), make()]; // up to three shapes go in at once
  const movers = three(() => shape(id));
  const result = shape(id);
  const links = three(() => svg('line', { class: 'hourglass-link' }));
  const halos = three(() => svg('circle', { class: 'hourglass-halo' }));
  const dots = three(() => svg('circle', { class: 'hourglass-dot' }));
  const middle = svg('circle', { class: 'hourglass-middle' });
  const inputs = three(() => shape(id));
  for (const mover of movers) mover.node.style.opacity = '0.7';
  view.append(...movers.map((m) => m.node), result.node, ...links, ...halos, ...dots, middle, ...inputs.map((m) => m.node));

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
  pairs.setAttribute('aria-label', 'The six pairs, and all three shapes together');
  const chips = CASES.map((kinds, index) => {
    const chip = html('button');
    chip.type = 'button';
    chip.setAttribute('aria-label', `${kinds.length === 3 ? 'All three' : `Pair ${index + 1}`}: ${named(kinds)}`);
    const wide = 56 + 68 * (kinds.length - 1);
    const icon = svg('svg', { viewBox: `0 0 ${wide} 56`, 'aria-hidden': 'true' });
    icon.style.width = `${Math.round((58 * wide) / 124)}px`;
    [...kinds].forEach((kind, k) => {
      if (k > 0) icon.appendChild(svg('text', { x: 68 * k - 6, y: 35, 'text-anchor': 'middle' })).textContent = '×';
      icon.append(svg('path', { d: KINDS[kind].d, transform: `translate(${28 + 68 * k} 28)`, class: `hourglass-shape hourglass-${kind}` }));
    });
    chip.append(icon);
    pairs.append(chip);
    return chip;
  });

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(TURNS * 20), step: '1', value: '0' });
  slider.setAttribute('aria-label', 'Position in the six pairs and the last case');
  controls.append(play, slider);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, pairs, controls, say);

  let position = 0; // in steps
  let running = false;
  let last = 0;
  let shown = null;

  function draw() {
    const started = running || position > 0;
    const done = position >= TURNS;
    const at = started ? Math.min(position, TURNS - 1e-6) : STARTS[POSTER + 1] - 1e-6;
    const index = STARTS.findLastIndex((start) => start <= at);
    const step = Math.floor(at) - STARTS[index];
    const beat = PHASES.indexOf(STEPS[index][step]);
    const going = step - 1; // while encoding: which of the shapes is in the encoder
    const u = at - Math.floor(at);
    const e = ease(u);
    const kinds = CASES[index];
    const count = kinds.length;
    const all = count === 3;
    const same = kinds[0] === kinds[1];
    const slots = SLOTS[count];
    const { spots, mid } = codes(kinds);
    if (shown !== kinds) {
      for (let k = 0; k < 3; k += 1) {
        const kind = kinds[k];
        for (const node of [frames[k], inputs[k].node, movers[k].node, halos[k], dots[k], links[k]]) node.style.display = kind ? '' : 'none';
        if (!kind) continue;
        frames[k].setAttribute('y', slots[k][1] - 31);
        inputs[k].show(kind + kind);
        movers[k].show(kind + kind);
        dots[k].setAttribute('class', `hourglass-dot hourglass-${kind}`);
        halos[k].setAttribute('class', `hourglass-halo hourglass-${kind}`);
      }
      result.show(kinds);
      shown = kinds;
    }

    const drawn = beat < 2 ? 0 : beat === 2 ? ease(unit(2 * u)) : 1;
    slots.forEach((slot, k) => {
      const fall = beat === 0 ? ease(unit((u - 0.25 * k) / (1 - 0.25 * (count - 1)))) : 1; // each shape drops a little after the one above it
      place(inputs[k].node, [slot[0], slot[1] - 26 * (1 - fall)]);
      inputs[k].node.style.opacity = beat === 1 && k !== going ? '0.35' : fall.toFixed(2); // the others wait their turn
      movers[k].node.style.display = beat === 1 && k === going ? '' : 'none';
      place(movers[k].node, between(slot, spots[k], e), mix(1, SMALL, e));
      const [x, y] = spots[k];
      const landed = beat === 0 ? 0 : beat > 1 || k < going ? 1 : k === going ? unit((u - 0.8) / 0.2) : 0;
      for (const [node, r] of [[halos[k], 9], [dots[k], 3.5]]) {
        node.setAttribute('cx', x.toFixed(1));
        node.setAttribute('cy', y.toFixed(1));
        node.setAttribute('r', (r * landed).toFixed(1));
      }
      const reach = between(spots[k], mid, drawn); // a line from each spot to the one in the middle
      links[k].style.display = drawn > 0 ? '' : 'none';
      for (const [name, value] of [['x1', x], ['y1', y], ['x2', reach[0]], ['y2', reach[1]]]) links[k].setAttribute(name, value.toFixed(1));
    });
    middle.setAttribute('cx', mid[0].toFixed(1));
    middle.setAttribute('cy', mid[1].toFixed(1));
    middle.setAttribute('r', (4.5 * (beat < 2 ? 0 : beat === 2 ? ease(unit(2 * u - 1)) : 1)).toFixed(1));
    result.node.style.display = beat >= 3 ? '' : 'none';
    place(result.node, beat === 3 ? between(mid, OUT, e) : OUT, beat === 3 ? mix(SMALL, 1, e) : 1);

    for (const [kind, node] of Object.entries(regions)) node.classList.toggle('is-on', kinds.slice(0, beat === 0 ? 0 : beat === 1 ? going + 1 : count).includes(kind));
    [1, 3].forEach((turn, k) => {
      const active = started && !done && beat === turn;
      halves[k].classList.toggle('is-on', active);
      workers[k].setAttribute('transform', `translate(0 ${active ? (-6 * Math.sin(Math.PI * u)).toFixed(1) : 0})`);
    });
    chips.forEach((chip, k) => chip.setAttribute('aria-pressed', String(started && k === index)));

    const names = named(kinds);
    const lead = all ? 'All three. ' : `Pair ${index + 1} of ${CASES.length - 1}. `;
    slider.setAttribute('aria-valuetext', `${lead}${names}`);
    figure.classList.toggle('is-best', done);
    const text = !started
      ? 'Shown: a triangle and a rectangle went in, and the decoder drew from the spot halfway between them. Press Play to see all six pairs, and then all three shapes together.'
      : done
        ? 'Two of a kind give the shape back, two different shapes give a blend, and all three give a shape with a little of each. This is possible because the regions are packed together around the dashed circle, with no gap between them.'
        : beat === 0
          ? `${lead}${names[0].toUpperCase()}${names.slice(1)} go in${all ? ' together' : ''}.`
          : beat === 1
            ? (going === 0
              ? `${lead}The encoder takes one shape at a time. First the ${KINDS[kinds[0]].one.slice(2)}: it is squeezed down to a spot in the region of the ${KINDS[kinds[0]].many}.`
              : `${lead}${all && going === 2 ? 'Last' : 'Then'} the ${same ? 'other ' : ''}${KINDS[kinds[going]].one.slice(2)}, through the same encoder: it lands ${same ? 'in the same region, a little apart' : `in the region of the ${KINDS[kinds[going]].many}`}.`)
            : beat === 2
              ? (all
                ? `${lead}Now, by hand, take the spot in the middle of the three. It lies where all three regions overlap, near the centre of the dashed circle.`
                : `${lead}Now, by hand, take the spot halfway between the two. ${same ? `It is still inside the region of the ${KINDS[kinds[0]].many}.` : 'It lies where the two regions overlap.'}`)
              : `${lead}The decoder sees only that spot, and draws ${same ? `${KINDS[kinds[0]].one} again` : all ? 'a shape with a little of all three' : `something between ${KINDS[kinds[0]].one} and ${KINDS[kinds[1]].one}`}.`;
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
    position = STARTS[k];
    slider.value = String(position * 20);
    if (!running) start();
  }));

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="hourglass"]')) mount(img);
