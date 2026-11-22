// The moving version of duel.svg: the opening picture of the GAN page.
//
// Two characters play the game. Red Claude is the generator: it paints fakes.
// Blue Claude is the discriminator: it inspects a picture and says how sure it
// is that the picture is fake. They take turns. On Blue's turn Blue gets better
// at telling real from fake; on Red's turn Red's fake gets closer to the real
// picture. Both level up along the way, and the game ends even, with Blue at
// 50%. The numbers are a storyboard, not a computation: the computed run is in
// run.js, further down the page. Without JavaScript the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const PICTURE = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000', '0000000'];
// How wrong Red's picture is before each of its turns (the share of cells that
// are flipped), and how sure Blue is after each of its own turns.
const NOISE = [0.5, 0.4, 0.3, 0.21, 0.13, 0.07, 0.03, 0];
const SURE = [97, 94, 88, 80, 71, 62, 55, 50];
const SLIP = [6, 6, 6, 6, 5, 4, 3]; // how far Red's turn pulls the score back
const TURNS = 2 * SLIP.length + 1; // Blue, Red, Blue, ... and Blue has the last word
const TURN_MS = 1000;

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
  PICTURE.forEach((row, j) => [...row].forEach((bit, i) => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    cells.push({ on: bit === '1', threshold: seed / 4294967296, node: view.appendChild(svg('rect', { x: i * 10 + 0.5, y: j * 10 + 0.5, width: 9, height: 9, class: cls })) });
  }));
  const draw = (noise) => { for (const cell of cells) cell.node.style.display = (noise > cell.threshold ? !cell.on : cell.on) ? '' : 'none'; };
  draw(0);
  return { view, draw };
}

// The game after t turns: whose turn it is, how wrong the fake is, how sure
// Blue is, and the two levels.
function stateAt(t) {
  const turn = Math.max(0, Math.min(TURNS - 1, Math.floor(t)));
  const u = Math.max(0, Math.min(1, t - turn));
  const round = Math.floor(turn / 2);
  const blue = turn % 2 === 0;
  const after = (r) => SURE[r + 1] - SLIP[r]; // the score once Red has answered round r
  const from = blue ? (round === 0 ? 50 : after(round - 1)) : SURE[round];
  const to = blue ? SURE[round] : after(round);
  const turnsOf = (first) => Math.floor((turn + (first ? 1 : 0)) / 2) + ((blue === first && u >= 0.5) ? 1 : 0);
  return {
    round, blue, u,
    noise: blue ? NOISE[round] : NOISE[round] + ease(u) * (NOISE[round + 1] - NOISE[round]),
    sure: from + ease(u) * (to - from),
    blueLevel: 1 + Math.floor((turnsOf(true) * 3) / 8),
    redLevel: 1 + Math.floor((turnsOf(false) * 3) / 7),
  };
}

function mount(img) {
  const figure = html('figure', 'live live-wide duel');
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
  const red = side('duel-red', 'Red Claude', 'generator', 'trained to fake the picture');
  const blue = side('duel-blue', 'Blue Claude', 'discriminator', 'trained to detect the fake');

  const table = html('div', 'duel-table');
  const pictures = html('div', 'duel-pictures');
  const fake = picture('duel-red', 'Red’s fake picture');
  const real = picture('duel-grey', 'A real picture: a heart');
  for (const [pic, name] of [[fake, 'Red’s fake'], [real, 'a real one']]) {
    const frame = html('div', 'duel-picture');
    frame.append(pic.view, html('span', null, name));
    pictures.append(frame);
  }
  const score = html('div', 'duel-score');
  const track = html('div', 'duel-track');
  const marker = html('i', 'duel-marker');
  track.append(marker);
  const ends = html('div', 'duel-ends');
  ends.append(html('span', 'duel-red', 'Red fools Blue'), html('span', null, 'even'), html('span', 'duel-blue', 'Blue catches Red'));
  score.append(html('p', 'duel-score-name', 'One score: Blue pushes it up, Red pulls it down'), track, ends);
  table.append(pictures, score);
  stage.append(red.box, table, blue.box);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(TURNS * 20), step: '1', value: '0' });
  slider.setAttribute('aria-label', 'Position in the game');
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
    for (const [who, level, tool, dir] of [[red, state.redLevel, 'brush', 1], [blue, state.blueLevel, 'lens', -1]]) {
      if (who.shown !== level) {
        character(who.view, who === red ? 'duel-red' : 'duel-blue', tool, dir, level);
        who.shown = level;
      }
      who.level.textContent = `${who.job} · level ${level}`;
      const active = started && !done && (who === blue) === state.blue;
      who.box.classList.toggle('is-on', active);
      who.view.style.translate = active ? `0 ${(-10 * Math.sin(Math.PI * state.u)).toFixed(1)}px` : '';
    }
    fake.draw(state.noise);
    const sure = Math.round(state.sure);
    marker.style.left = `${(50 + 0.96 * (state.sure - 50)).toFixed(1)}%`;
    blue.bubble.textContent = !started ? 'No idea yet.' : sure >= 90 ? `Fake! ${sure}% sure.` : sure >= 62 ? `Fake, I think. ${sure}%.` : sure >= 53 ? `Hmm… ${sure}%?` : done ? 'Can’t tell. 50%.' : 'Can’t tell…';
    red.bubble.textContent = !started ? 'Watch me paint.' : done ? 'Real or fake?' : state.blue ? 'Is this one real?' : 'How about this one?';
    slider.setAttribute('aria-valuetext', `round ${state.round + 1}, ${state.blue ? 'Blue' : 'Red'}’s turn`);
    figure.classList.toggle('is-best', done);
    const text = !started
      ? 'Before training: Red paints noise, and Blue has not yet learned to tell real from fake.'
      : done
        ? 'Both have become much better, and the game is even. Red’s fakes look real, so the best Blue can say is 50%.'
        : state.blue
          ? `Round ${state.round + 1}, Blue’s turn. Blue studies real pictures and Red’s fakes, and gets better at telling them apart.`
          : `Round ${state.round + 1}, Red’s turn. Red changes how it paints, so that Blue is less sure.`;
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

for (const img of document.querySelectorAll('img[data-live="duel"]')) mount(img);
