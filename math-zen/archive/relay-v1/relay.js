// The moving version of relay.svg: the opening picture of the VAE page.
//
// Two characters pass a note. Green Claude is the encoder: it looks at a
// picture and marks a spot on a small map, with a circle for "give or take".
// One spot is drawn from that circle. Orange Claude is the decoder: it sees
// only that spot and paints the picture again. Round by round the copy gets
// closer and Green's circles move into one shared region of the map. At the
// end a spot is picked from that region with no picture behind it, and Orange
// paints a picture that was never shown. The numbers are a storyboard, not a
// computation. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const PICTURE = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000', '0000000'];
const UNSEEN = ['0000000', '0110110', '1111111', '0111110', '0011100', '0001000', '0000000']; // the picture made at the end
// Before each round: how wrong Orange's copy is (the share of cells that are
// flipped), and where Green's circle sits on the 100 × 100 map and how wide it is.
const NOISE = [0.5, 0.38, 0.27, 0.18, 0.11, 0.07, 0.05];
const CLOUD = [[82, 18, 4], [77, 24, 6], [72, 30, 8], [67, 35, 10], [63, 39, 12], [60, 42, 13], [58, 44, 13]];
const ROUNDS = NOISE.length - 1;
const TURNS = 3 * ROUNDS + 2; // each round: Green, the draw, Orange. Then a new picture in two turns.
const TURN_MS = 1100;
const NEW_SPOT = [38, 60]; // the spot picked at the end, inside the dashed region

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

// A character, built from blocks on a grid of step u. It grows a little with
// each level, gets a hat at level 2, blushes at level 3 and sparkles at level 4.
function character(view, cls, tool, dir, level) {
  const u = 9 + level;
  const [cx, y] = [110 - dir * 20, 176];
  const block = (x, w, top, h, kind = cls) => view.append(svg('rect', { x: (cx + x * u).toFixed(1), y: (y - top * u).toFixed(1), width: (w * u).toFixed(1), height: (h * u).toFixed(1), class: kind }));
  view.replaceChildren();
  block(-4.5, 9, 7, 5);
  block(-5.5, 1, 5, 2);
  block(4.5, 1, 5, 2);
  for (const leg of [-3.5, -1.5, 0.5, 2.5]) block(leg, 1, 2, 2);
  block(-2.5 + dir * 0.4, 1, 6, 2, 'duel-dark');
  block(1.5 + dir * 0.4, 1, 6, 2, 'duel-dark');
  if (level >= 3) {
    block(-3.8, 1, 3.6, 0.7, 'duel-blush');
    block(2.8, 1, 3.6, 0.7, 'duel-blush');
  }
  if (level >= 2 && tool === 'brush') { // a beret
    block(-3.5, 6, 8, 1, 'duel-dark');
    block(-2.5, 3, 9, 1, 'duel-dark');
    block(0.5, 1, 10, 1, 'duel-dark');
  }
  if (level >= 2 && tool === 'lens') { // a detective's hat
    block(-5, 10, 8, 1, 'duel-dark');
    block(-3, 6, 10, 2, 'duel-dark');
  }
  if (level >= 4) { // a sparkle
    block(-dir * 6.2 - 0.25, 0.5, 10.6, 1.7);
    block(-dir * 6.2 - 0.85, 1.7, 10, 0.5);
  }
  const [tx, ty] = [dir * 7, 4.6];
  if (tool === 'brush') {
    block(tx - 0.5, 1, ty + 3, 3.2, 'duel-grey');
    block(tx - 0.8, 1.6, ty + 4.6, 1.8);
  } else {
    block(tx - 0.3, 0.6, ty + 0.4, 2, 'duel-grey');
    view.append(svg('circle', { cx: (cx + tx * u).toFixed(1), cy: (y - (ty + 2) * u).toFixed(1), r: ((1.2 + level * 0.3) * u).toFixed(1), class: 'duel-ring', style: `stroke-width:${(0.5 * u).toFixed(1)}px` }));
  }
}

// A picture as 7 × 7 cells. Each cell has its own threshold: it is wrong while
// the noise is above it, so the picture settles cell by cell as the noise falls.
function picture(cls, label) {
  const view = svg('svg', { viewBox: '0 0 70 70', role: 'img', 'aria-label': label });
  const cells = [];
  let seed = 11;
  for (let j = 0; j < 7; j += 1) {
    for (let i = 0; i < 7; i += 1) {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      cells.push({ i, j, threshold: seed / 4294967296, node: view.appendChild(svg('rect', { x: i * 10 + 0.5, y: j * 10 + 0.5, width: 9, height: 9, class: cls })) });
    }
  }
  const draw = (noise, rows = PICTURE) => { for (const cell of cells) cell.node.style.display = ((rows[cell.j][cell.i] === '1') !== (noise > cell.threshold)) ? '' : 'none'; };
  draw(0);
  return { view, draw };
}

// The note: a small map. The dashed circle is the region all notes should
// share; Green's circle says where this picture belongs, give or take; the dot
// is the one spot that Orange gets to see.
function noteMap() {
  const view = svg('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': 'The note: a spot on a small map, drawn from Green’s circle' });
  const cloud = svg('circle', { class: 'relay-cloud' });
  const dot = svg('circle', { r: 4, class: 'relay-dot' });
  view.append(svg('circle', { cx: 50, cy: 50, r: 34, class: 'relay-region' }), cloud, dot);
  return { view, cloud, dot };
}

// Where the spot falls inside Green's circle in each round: a fixed, scattered choice.
const SPOT = Array.from({ length: ROUNDS }, (_, r) => {
  const angle = 2.4 * r + 0.7;
  return [0.55 * Math.cos(angle), 0.55 * Math.sin(angle)];
});

// The relay after t turns.
function stateAt(t) {
  const turn = Math.max(0, Math.min(TURNS - 1, Math.floor(t)));
  const u = Math.max(0, Math.min(1, t - turn));
  if (turn >= 3 * ROUNDS) {
    const painting = turn > 3 * ROUNDS;
    return { fresh: true, beat: painting ? 2 : 1, u, round: ROUNDS, noise: painting ? mix(0.5, 0.05, ease(u)) : 0.5, cloud: null, spot: NEW_SPOT, spotShown: painting ? 1 : ease(Math.min(1, 2 * u)), level: 4, greenLevel: 4 };
  }
  const round = Math.floor(turn / 3);
  const beat = turn % 3; // 0 Green writes, 1 the draw, 2 Orange paints
  const [from, to] = [CLOUD[round], CLOUD[round + 1]];
  const cloud = beat === 0 ? from.map((v, k) => mix(v, to[k], ease(u))) : to;
  const spot = [to[0] + SPOT[round][0] * to[2], to[1] + SPOT[round][1] * to[2]];
  const done = round + (beat === 2 && u >= 0.5 ? 1 : 0); // rounds Orange has finished
  return {
    fresh: false, beat, u, round, cloud, spot,
    noise: beat === 2 ? mix(NOISE[round], NOISE[round + 1], ease(u)) : NOISE[round],
    spotShown: beat === 0 ? 0 : beat === 1 ? ease(Math.min(1, 2 * u)) : 1,
    level: 1 + Math.floor((done * 3) / ROUNDS),
    greenLevel: 1 + Math.floor(((round + (beat > 0 || u >= 0.5 ? 1 : 0)) * 3) / ROUNDS),
  };
}

function mount(img) {
  const figure = html('figure', 'live live-wide duel relay');
  const stage = html('div', 'duel-stage');
  const side = (cls, name, role, job) => {
    const box = html('div', `duel-side ${cls}`);
    const bubble = html('p', 'duel-bubble');
    const view = svg('svg', { viewBox: '0 34 220 152', 'aria-hidden': 'true' });
    const title = html('p', 'duel-name');
    title.append(html('strong', null, name), `, the ${role}`);
    const level = html('p', 'duel-role');
    box.append(bubble, view, title, level);
    return { box, bubble, view, level, job, shown: 0 };
  };
  const green = side('duel-green', 'Green Claude', 'encoder', 'trained to write the note');
  const orange = side('duel-orange', 'Orange Claude', 'decoder', 'trained to paint from the note');

  const table = html('div', 'duel-table');
  const pictures = html('div', 'duel-pictures');
  const original = picture('duel-grey', 'The picture: a heart');
  const note = noteMap();
  const copy = picture('duel-orange', 'Orange’s copy of the picture');
  const frames = [[original.view, 'the picture'], [note.view, 'the note'], [copy.view, 'the copy']].map(([view, name]) => {
    const frame = html('div', 'duel-picture');
    const label = html('span', null, name);
    frame.append(view, label);
    pictures.append(frame);
    return { frame, label };
  });
  table.append(pictures, html('p', 'duel-score-name', 'Dashed: the region all notes should share. Orange sees only the dot.'));
  stage.append(green.box, table, orange.box);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(TURNS * 20), step: '1', value: '0' });
  slider.setAttribute('aria-label', 'Position in the training');
  controls.append(play, slider);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(stage, controls, say);

  let position = 0; // in turns
  let running = false;
  let last = 0;

  function draw() {
    const state = stateAt(position);
    const started = position > 0;
    const done = position >= TURNS;
    const hop = `0 ${(-10 * Math.sin(Math.PI * state.u)).toFixed(1)}px`;
    for (const [who, level, tool, dir, beat] of [[green, state.greenLevel, 'lens', 1, 0], [orange, state.level, 'brush', -1, 2]]) {
      if (who.shown !== level) {
        character(who.view, who === green ? 'duel-green' : 'duel-orange', tool, dir, level);
        who.shown = level;
      }
      who.level.textContent = `${who.job} · level ${level}`;
      const active = started && !done && state.beat === beat && !(state.fresh && who === green);
      who.box.classList.toggle('is-on', active);
      who.view.style.translate = active ? hop : '';
    }
    green.box.classList.toggle('is-resting', state.fresh && started);
    frames[0].frame.classList.toggle('is-off', state.fresh && started);
    frames[0].label.textContent = state.fresh && started ? 'no picture' : 'the picture';
    frames[2].label.textContent = state.fresh && started ? 'a new one' : 'the copy';
    copy.draw(started ? state.noise : NOISE[0], state.fresh ? UNSEEN : PICTURE);
    const cloud = state.cloud ?? CLOUD[0];
    note.cloud.style.display = state.fresh && started ? 'none' : '';
    note.cloud.setAttribute('cx', cloud[0].toFixed(1));
    note.cloud.setAttribute('cy', cloud[1].toFixed(1));
    note.cloud.setAttribute('r', cloud[2].toFixed(1));
    note.dot.style.display = started && state.spotShown > 0 ? '' : 'none';
    note.dot.setAttribute('cx', state.spot[0].toFixed(1));
    note.dot.setAttribute('cy', state.spot[1].toFixed(1));
    note.dot.setAttribute('r', (4 * state.spotShown).toFixed(1));
    note.dot.classList.toggle('is-new', state.fresh);

    green.bubble.textContent = !started ? 'I write the notes.' : state.fresh ? 'No picture this time.' : state.beat === 0 ? 'Let me look…' : state.beat === 1 ? 'About here, give or take.' : 'Your turn.';
    orange.bubble.textContent = !started ? 'I paint from them.' : done ? 'A new one!' : state.fresh ? (state.beat === 1 ? 'A spot from the map…' : 'Never saw this one.') : state.beat === 0 ? 'Waiting for the note.' : state.beat === 1 ? 'Got a spot.' : 'Like this?';
    slider.setAttribute('aria-valuetext', state.fresh ? 'making a new picture' : `round ${state.round + 1}, ${['Green’s turn', 'the draw', 'Orange’s turn'][state.beat]}`);
    figure.classList.toggle('is-best', done);
    const round = `Round ${state.round + 1}`;
    const text = !started
      ? 'Before training: Green’s notes are careless, and Orange paints noise.'
      : done
        ? 'Training made the copies close and packed the notes into one region. Any spot in that region now gives a picture.'
        : state.fresh
          ? (state.beat === 1
            ? 'Now without Green and without a picture: a spot is picked anywhere in the dashed region, where all the notes live.'
            : 'Orange paints from that spot: a picture that was never shown. This is what makes the pair a generator.')
          : state.beat === 0
            ? `${round}, Green’s turn. Green looks at the picture and marks where it belongs on the map, with a circle for “give or take”.`
            : state.beat === 1
              ? `${round}, the draw. One spot is picked at random inside Green’s circle. Orange will see only this spot.`
              : `${round}, Orange’s turn. Orange paints the picture it thinks the spot came from. Both are corrected by how far the copy is from the original.`;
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
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= TURNS) position = 0;
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    position = Number(slider.value) / 20;
    stop();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="relay"]')) mount(img);
