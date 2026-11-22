// The moving version of cliff.svg: the opening picture of the TRPO page.
//
// The Walker (the policy) crosses a small world with a cliff along the bottom.
// Its habits are the little arrows in each cell: a long arrow is a strong
// habit, a small cross means no habit yet. The Mapmaker (the advantage
// estimate) shades each move by how it turned out in the Walker's last ten
// walks, blue for better than usual and red for worse; where the Walker has
// left few footprints the map is fog. Play tells the story in two acts from
// the same start and the same first ten walks. Bold trusts the map everywhere,
// fog and all, changes its habits a lot, heads along the edge and falls; its
// score crashes. Careful changes its habits only a little each round, inside
// its circle of trust, stays where the map is clear and scores better every
// round. All 16 of Careful's rounds are computed, but only the first and the
// last are played in full; the 14 between them are fast-forwarded, one short
// beat each (the walks, the map and the small change at once), while the score
// line grows under the grid. A full play takes about 29 s. Every walk, map and
// score is computed by gridworld.js (seeded; the settings and how often each
// outcome happens are in the note at its top). With reduced motion, Play steps
// from one key frame to the next, and the fast-forward is one step. Without
// JavaScript the plain picture stays.
import { ROWS, COLS, START, GOAL, MOVES, SETTINGS, isCliff, ends, run, best, logSoftmax } from './gridworld.js';

const NS = 'http://www.w3.org/2000/svg';
const U = 40; // one cell in the grid's own units
const PAD = 4;
const GRID_W = COLS * U + 2 * PAD;
const GRID_H = ROWS * U + 2 * PAD;
const ROUNDS = 16; // Careful's rounds
const WALKER = 'var(--color-reinforcement-ink)';
const MAPPER = 'var(--color-machine-ink)';
const BOLD = 'var(--color-plot-orange)';
const RED = 'var(--color-plot-red)';
const FOG = 'color-mix(in oklch, var(--color-surface) 45%, var(--color-rule))';
let uid = 0;

const svg = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
const html = (tag, style, text) => {
  const node = document.createElement(tag);
  if (style) node.style.cssText = style;
  if (text != null) node.textContent = text;
  return node;
};
const f1 = (v) => v.toFixed(1);
const ease = (u) => u * u * (3 - 2 * u);
const clamp = (u) => Math.max(0, Math.min(1, u));
const score = (v, d = 1) => v.toFixed(d).replace('-', '−');
const score2 = (v) => score(v, 2); // Careful's rounds can differ by less than 0.05
const cellXY = (s) => [PAD + (s % COLS) * U, PAD + Math.floor(s / COLS) * U];
const centre = (s) => { const [x, y] = cellXY(s); return [x + U / 2, y + U / 2]; };
const fogOf = (n) => 0.92 * Math.max(0, 1 - n / 8) ** 1.4; // few footprints, thick fog
const count = (walks, end) => walks.filter((w) => w.end === end).length;

// A blocky character in the style of the GAN page's duel.js, on a grid of
// step u around (cx, y): the Walker with a stick, the Mapmaker with a map.
function character(group, cx, y, u, body, tool) {
  const block = (x, w, top, h, fill = body) => group.append(svg('rect', { x: f1(cx + x * u), y: f1(y - top * u), width: f1(w * u), height: f1(h * u), style: `fill: ${fill}` }));
  block(-4.5, 9, 7, 5);
  block(-5.5, 1, 5, 2);
  block(4.5, 1, 5, 2);
  for (const leg of [-3.5, -1.5, 0.5, 2.5]) block(leg, 1, 2, 2);
  block(-2.1, 1, 6, 2, 'var(--color-ink)');
  block(1.9, 1, 6, 2, 'var(--color-ink)');
  if (tool === 'stick') {
    block(-3.5, 7, 8, 1, 'var(--color-ink)'); // a cap
    block(-1.5, 5, 9, 1, 'var(--color-ink)');
    block(6.6, 0.8, 7.5, 7.5, 'var(--color-muted)'); // a walking stick
  } else if (tool === 'map') {
    block(-4.5, 9, 8.6, 0.8, 'var(--color-ink)'); // a flat hat
    block(-2.5, 5, 9.6, 1, 'var(--color-ink)');
    block(-9.6, 4.6, 6.6, 4.4, 'var(--color-paper)'); // the map it holds
    block(-9.2, 1.2, 6.2, 1, 'var(--color-machine-ink)');
    block(-7.8, 1.2, 4.8, 1, 'var(--color-plot-red)');
    block(-6.4, 1.2, 6.2, 1, 'var(--color-machine-ink)');
  }
}

// The story as beats. Each beat is one thing happening: walks, the map being
// drawn, the habits changing, a rest, or (in Careful's middle rounds) a whole
// round fast-forwarded. Times are in seconds.
const FAST = 0.4; // one fast-forwarded round
function story() {
  const bold = run('bold', 2, { keep: true });
  const careful = run('careful', ROUNDS + 1, { keep: true });
  const beats = [{ kind: 'intro', act: 'bold', round: 0, dur: 0, at: bold[0] }];
  beats.push({ kind: 'walk', act: 'bold', round: 0, dur: 2.2, at: bold[0] });
  beats.push({ kind: 'map', act: 'bold', round: 0, dur: 2.2, at: bold[0] });
  beats.push({ kind: 'step', act: 'bold', round: 0, dur: 2.4, at: bold[0], to: bold[1] });
  beats.push({ kind: 'walk', act: 'bold', round: 1, dur: 2.4, at: bold[1], map: bold[0] });
  beats.push({ kind: 'rest', act: 'bold', round: 1, dur: 2.6, at: bold[1], map: bold[0] });
  // A round in full: the walks on the old map, the new map, the small change.
  const full = (k, [walk, map, step]) => {
    const old = k ? careful[k - 1] : null;
    beats.push({ kind: 'walk', act: 'careful', round: k, dur: walk, at: careful[k], map: old });
    beats.push({ kind: 'map', act: 'careful', round: k, dur: map, at: careful[k], from: old });
    beats.push({ kind: 'step', act: 'careful', round: k, dur: step, at: careful[k], to: careful[k + 1] });
  };
  full(0, [2.0, 1.6, 2.4]);
  for (let k = 1; k < ROUNDS - 1; k += 1) beats.push({ kind: 'fast', act: 'careful', round: k, dur: FAST, at: careful[k], from: careful[k - 1], to: careful[k + 1] });
  full(ROUNDS - 1, [1.6, 0.8, 1.4]);
  beats.push({ kind: 'walk', act: 'careful', round: ROUNDS, dur: 2.2, at: careful[ROUNDS], map: careful[ROUNDS - 1] });
  beats.push({ kind: 'rest', act: 'careful', round: ROUNDS, dur: 0.01, at: careful[ROUNDS], map: careful[ROUNDS - 1] });
  let t = 0;
  for (const beat of beats) { beat.start = t; t += beat.dur; }
  return { bold, careful, beats, total: t, best: best() };
}

function captions(S) {
  const [b0, b1] = S.bold;
  const C = S.careful;
  const rises = C.slice(0, ROUNDS + 1).every((r, k) => k === 0 || r.eta > C[k - 1].eta);
  const midRises = C.slice(1, ROUNDS).every((r, k) => k === 0 || r.eta > C[k].eta); // rounds 2 to 15, the fast-forward
  const once = b0.changed.filter(([s, a]) => b0.est.nsa[s][a] === 1).length;
  const near = b0.changed.find(([s, a]) => s === START - COLS && a === 1 && b0.est.nsa[s][a] === 1);
  return (beat) => {
    const { kind, act, round } = beat;
    if (kind === 'intro') return 'The Walker knows one safe way to the goal: the long way round, up, along the top and down. It would like a shorter one. All it has to go on is the map the Mapmaker draws from its walks, and away from its footprints that map is fog. Press Play.';
    if (act === 'bold') {
      if (kind === 'walk' && round === 0) return `Act 1, Bold. Ten walks with the old habits: ${count(b0.walks, 'goal')} reach the goal, ${count(b0.walks, 'cliff')} falls off the cliff. Score ${score(b0.eta)}, the average a walk is worth.`;
      if (kind === 'map') return 'The Mapmaker shades each move by how it turned out: blue if it went better than usual from that cell, red if worse. Where the Walker went only once or twice, one lucky walk decides the colour. That is the fog.';
      if (kind === 'step') return `Bold trusts the map everywhere, fog and all, and in ${b0.changed.length} cells makes the best-looking move its new habit; ${once} of those moves were seen only once.${near ? ' Just above the start, one walk stepped right along the edge and did well, so stepping right becomes the habit there.' : ''} The change lands far outside the circle of trust.`;
      if (kind === 'walk') return `With its new habits the Walker heads along the edge, where it has no habits yet: ${count(b1.walks, 'cliff')} of 10 walks fall off the cliff. The score crashes from ${score(b0.eta)} to ${score(b1.eta)}.`;
      return `Bold is not always this unlucky, but nothing in its rule stops a jump like this one. Score ${score(b1.eta)}.`;
    }
    const r = C[round];
    if (round === 0 && kind === 'walk') return 'Act 2, Careful. It starts again from the old habits, with the same ten walks and the same map.';
    if (round === 0 && kind === 'map') return 'Same map, same fog. Blue looked better than usual, red worse.';
    if (round === 0) return `Careful changes its habits only a little, so that the change stays inside its circle of trust and its next walks stay where the map is clear. Score ${score2(r.eta)} → ${score2(C[1].eta)}.`;
    if (kind === 'fast') {
      const [a, b] = [C[1].eta, C[ROUNDS - 1].eta];
      const trend = midRises ? 'rises in every one' : b > a ? 'rises overall' : 'goes';
      return `Fast-forward through rounds 2 to ${ROUNDS - 1}: walk, map, a small change inside the circle of trust, again and again. The score ${trend}, ${score2(a)} → ${score2(b)}.`;
    }
    if (round < ROUNDS) {
      const next = C[round + 1].eta;
      const change = score2(next) === score2(r.eta) ? `Score ${score2(next)}, ${next > r.eta ? 'a hair higher' : 'a hair lower'}` : `Score ${score2(r.eta)} → ${score2(next)}, ${next > r.eta ? 'higher again' : 'lower this time'}`;
      const which = round === ROUNDS - 1 ? `The last round, ${round + 1} of ${ROUNDS}, in full again` : `Round ${round + 1} of ${ROUNDS}`;
      return `${which}: ${count(r.walks, 'goal')} of 10 walks reach the goal. ${change}.`;
    }
    return `After ${ROUNDS} small changes the score is ${score2(r.eta)}, ${rises ? 'higher after every round' : `up from ${score2(C[0].eta)}`}, and ${count(r.walks, 'goal')} of 10 walks reach the goal along the clear path. The shortest path, right along the edge, would score ${score(S.best)}; Careful never had a clear map of it.`;
  };
}

function bubbles(S, beat) {
  const { kind, act, round } = beat;
  if (kind === 'intro') return ['I know the long way round.', 'Walk, and I’ll map it.'];
  if (act === 'bold') {
    if (kind === 'walk' && round === 0) return ['The usual way…', 'Watching.'];
    if (kind === 'map') return ['Which moves are good?', 'Blue good, red bad.'];
    if (kind === 'step') return ['I’ll follow the map everywhere!', 'Even in the fog?'];
    if (kind === 'walk') return ['Whoa!', 'That part was fog.'];
    return ['Ouch.', 'My map was a guess there.'];
  }
  if (round === 0) return kind === 'step' ? ['Just a small change.', 'Stay where I can see.'] : ['The usual way, again.', 'Same walks, same map.'];
  if (round < ROUNDS) return ['A little better each time.', 'Clearer every round.'];
  return ['Not once worse.', 'Clear all the way.'];
}

function mount(img) {
  const S = story();
  const say = captions(S);
  const id = `cliff-${(uid += 1)}`;
  const figure = html('figure', 'width: min(100%, 660px)');
  figure.className = 'live';

  // The two characters and what they say.
  const stage = html('div', 'display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-md)');
  const side = (name, job, body, tool, dir) => {
    const box = html('div', `flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: ${dir < 0 ? 'flex-start' : 'flex-end'}; gap: var(--space-xs)`);
    const bubble = html('p', `display: flex; align-items: center; margin: 0; min-height: calc(2.8em + 10px); max-width: 100%; padding: 4px var(--space-sm); border: var(--rule-hair) solid ${body}; border-radius: var(--radius-card); background: var(--color-paper); color: var(--color-ink); font-size: var(--text-sm); line-height: 1.4; text-align: ${dir < 0 ? 'left' : 'right'}`);
    const row = html('div', `display: flex; align-items: flex-end; gap: var(--space-xs); flex-direction: ${dir < 0 ? 'row' : 'row-reverse'}`);
    const view = svg('svg', { viewBox: '-62 -64 124 70', 'aria-hidden': 'true', style: 'display: block; width: 54px; height: auto; overflow: visible; flex: none' });
    const g = svg('g');
    if (dir > 0) g.setAttribute('transform', 'scale(-1 1)');
    character(g, 0, 0, 5.6, body, tool);
    view.append(g);
    const label = html('p', `margin: 0; font-size: var(--text-sm); line-height: 1.35; color: var(--color-muted); text-align: ${dir < 0 ? 'left' : 'right'}`);
    label.append(html('strong', `color: ${body}; font-weight: 600; white-space: nowrap`, name), html('br'), job);
    row.append(view, label);
    box.append(bubble, row);
    return { box, bubble, view };
  };
  const walker = side('The Walker', 'its habits', WALKER, 'stick', -1);
  const mapper = side('The Mapmaker', 'its map', MAPPER, 'map', 1);
  stage.append(walker.box, mapper.box);

  // The act and the round, above the grid.
  const heading = html('p', 'display: flex; justify-content: space-between; gap: var(--space-sm); margin: var(--space-md) 0 var(--space-2xs); font-size: var(--text-sm); color: var(--color-muted)');
  const actName = html('span');
  const roundName = html('span', 'font-variant-numeric: tabular-nums');
  heading.append(actName, roundName);

  // The grid.
  const grid = svg('svg', { viewBox: `0 0 ${GRID_W} ${GRID_H}`, role: 'img', 'aria-label': 'A grid of 4 rows and 12 columns. The start is at the bottom left, the goal at the bottom right, and the cliff fills the bottom row between them. Arrows in each cell show the Walker’s habits; dotted trails are its last ten walks; the shading is the Mapmaker’s map, hazy where there were few footprints.', style: 'display: block; width: 100%; height: auto; overflow: visible' });
  const defs = svg('defs');
  const blur = svg('filter', { id: `${id}-blur`, x: '-5%', y: '-20%', width: '110%', height: '140%' });
  blur.append(svg('feGaussianBlur', { stdDeviation: '4.5' }));
  const clip = svg('clipPath', { id: `${id}-clip` });
  clip.append(svg('rect', { x: PAD, y: PAD, width: COLS * U, height: ROWS * U }));
  defs.append(blur, clip);
  const base = svg('g');
  const tiles = svg('g');
  const fog = svg('g', { filter: `url(#${id}-blur)`, 'clip-path': `url(#${id}-clip)` });
  const lines = svg('g');
  const habits = svg('g');
  const trails = svg('g');
  const marks = svg('g');
  const sprite = svg('g');
  grid.append(defs, base, tiles, fog, lines, habits, trails, marks, sprite);

  const tileOf = [];
  const fogCell = [];
  const spokes = [];
  for (let s = 0; s < ROWS * COLS; s += 1) {
    const [x, y] = cellXY(s);
    const fill = isCliff(s) ? `color-mix(in oklch, ${RED} 22%, var(--color-figure))` : s === GOAL ? 'color-mix(in oklch, var(--color-accent) 24%, var(--color-figure))' : 'var(--color-figure)';
    base.append(svg('rect', { x, y, width: U, height: U, style: `fill: ${fill}` }));
    if (ends(s)) continue;
    const [cx, cy] = [x + U / 2, y + U / 2];
    const corners = [[[x + 1, y + 1], [x + U - 1, y + 1]], [[x + U - 1, y + 1], [x + U - 1, y + U - 1]], [[x + U - 1, y + U - 1], [x + 1, y + U - 1]], [[x + 1, y + U - 1], [x + 1, y + 1]]];
    tileOf[s] = corners.map(([p, q]) => tiles.appendChild(svg('path', { d: `M${cx} ${cy}L${p[0]} ${p[1]}L${q[0]} ${q[1]}Z`, style: 'fill-opacity: 0; stroke: none' })));
    fogCell[s] = fog.appendChild(svg('rect', { x: x - 2, y: y - 2, width: U + 4, height: U + 4, style: `fill: ${FOG}` }));
    spokes[s] = MOVES.map(() => habits.appendChild(svg('path', { style: `fill: none; stroke: ${WALKER}; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round` })));
  }
  for (let c = 0; c <= COLS; c += 1) lines.append(svg('line', { x1: PAD + c * U, x2: PAD + c * U, y1: PAD, y2: PAD + ROWS * U, style: 'stroke: var(--color-rule); stroke-width: 1' }));
  for (let r = 0; r <= ROWS; r += 1) lines.append(svg('line', { x1: PAD, x2: PAD + COLS * U, y1: PAD + r * U, y2: PAD + r * U, style: 'stroke: var(--color-rule); stroke-width: 1' }));
  const [sx, sy] = cellXY(START);
  const [gx, gy] = cellXY(GOAL);
  lines.append(
    svg('text', { x: sx + 5, y: sy + 15, style: 'fill: var(--color-ink); font-size: 14px; font-weight: 600' }, 'S'),
    svg('text', { x: gx + U / 2, y: gy + U / 2 + 6, 'text-anchor': 'middle', style: 'fill: var(--color-accent); font-size: 17px; font-weight: 700' }, 'G'),
    svg('text', { x: PAD + 8.5 * U, y: PAD + 3.5 * U + 5, 'text-anchor': 'middle', style: `fill: ${RED}; font-size: 15px; letter-spacing: 0.08em` }, 'the cliff'), // right of Bold's falls
  );
  character(sprite, 0, 0, 1.5, WALKER, 'stick');

  // The score chart and the circle of trust, under the grid, in one picture.
  const [CX0, CX1, CY0, CY1] = [34, 244, 32, 116];
  const [LO, HI] = [-30, -10]; // a crash below −30 runs off the floor, with its value written there
  const X = (k) => CX0 + (k / ROUNDS) * (CX1 - CX0);
  const Y = (v) => CY1 - ((Math.max(LO, v) - LO) / (HI - LO)) * (CY1 - CY0);
  const below = svg('svg', { viewBox: '0 0 372 150', role: 'img', 'aria-label': 'Left: the score of the Walker’s habits after each round, computed exactly, for Bold and for Careful. Right: the circle of trust, and how far the last change of habits went.', style: 'display: block; width: 100%; max-width: 460px; height: auto; margin: var(--space-sm) auto 0' });
  const chart = svg('g');
  chart.append(svg('text', { x: 4, y: 14, class: 'live-title' }, 'Score after each round'));
  for (const v of [-30, -20, -10]) {
    chart.append(svg('line', { x1: CX0, x2: CX1, y1: f1(Y(v)), y2: f1(Y(v)), class: 'live-level', 'stroke-width': 0.8 }));
    chart.append(svg('text', { x: CX0 - 6, y: f1(Y(v) + 4), 'text-anchor': 'end' }, String(v).replace('-', '−')));
  }
  for (const k of [0, 4, 8, 12, 16]) chart.append(svg('text', { x: f1(X(k)), y: CY1 + 28, 'text-anchor': 'middle' }, String(k)));
  chart.append(svg('line', { x1: CX0, x2: CX1, y1: f1(Y(S.bold[0].eta)), y2: f1(Y(S.bold[0].eta)), style: 'stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 2 4' }));
  chart.append(svg('text', { x: CX1, y: f1(Y(S.bold[0].eta) - 5), 'text-anchor': 'end' }, 'start'));
  const boldLine = svg('path', { class: 'live-stroke', style: `stroke: ${BOLD}; stroke-width: 2.2` });
  const carefulLine = svg('path', { class: 'live-stroke', style: `stroke: ${WALKER}; stroke-width: 2.2` });
  const boldDot = svg('circle', { r: 4, style: `fill: ${BOLD}; stroke: var(--color-figure); stroke-width: 1.5` });
  const carefulDot = svg('circle', { r: 4, style: `fill: ${WALKER}; stroke: var(--color-figure); stroke-width: 1.5` });
  const boldName = svg('text', { class: 'live-name', style: `fill: ${BOLD}` });
  const boldFloor = svg('path', { style: `fill: none; stroke: ${BOLD}; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round` });
  const carefulName = svg('text', { class: 'live-name', 'text-anchor': 'end', style: `fill: ${WALKER}` }, 'Careful');
  chart.append(boldLine, boldFloor, carefulLine, boldDot, carefulDot, boldName, carefulName);

  const R = 25;
  const [TX, TY] = [56, 74];
  const trust = svg('g', { transform: 'translate(262 0)' });
  const reach = svg('g');
  const arrow = svg('path', { style: 'fill: none; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round' });
  const trustName = svg('text', { x: TX, y: 144, 'text-anchor': 'middle' });
  trust.append(
    svg('text', { x: 4, y: 14, class: 'live-title' }, 'Last change'),
    svg('circle', { cx: TX, cy: TY, r: R, style: `fill: color-mix(in oklch, ${WALKER} 7%, transparent); stroke: ${WALKER}; stroke-width: 1.4; stroke-dasharray: 4 3` }),
    reach, arrow,
    svg('circle', { cx: TX, cy: TY, r: 3, style: 'fill: var(--color-ink)' }),
    svg('text', { x: TX, y: TY + R + 15, 'text-anchor': 'middle' }, 'circle of trust'),
    trustName,
  );
  below.append(chart, trust);

  const key = html('ul');
  key.className = 'live-key';
  const swatch = (style, text) => { const li = html('li'); li.append(html('i', `width: 14px; height: 10px; border: none; ${style}`), text); key.append(li); };
  swatch(`border-top: 3px dotted ${WALKER}; height: 0`, 'last ten walks');
  swatch(`background: color-mix(in oklch, ${MAPPER} 45%, transparent)`, 'looked better');
  swatch(`background: color-mix(in oklch, ${RED} 40%, transparent)`, 'looked worse');
  swatch(`background: ${FOG}`, 'fog: few footprints');

  const words = html('p', 'min-height: 6.6em');
  words.className = 'live-say';
  words.setAttribute('aria-live', 'polite');

  const controls = html('div');
  controls.className = 'live-controls';
  const play = html('button', null, 'Play'); // also Pause, Next (reduced motion) and, at the end, Play again
  play.type = 'button';
  const acts = html('div');
  acts.className = 'live-choice';
  acts.setAttribute('role', 'group');
  acts.setAttribute('aria-label', 'Act');
  const actButtons = ['bold', 'careful'].map((act) => {
    const button = html('button', null, act === 'bold' ? 'Bold' : 'Careful');
    button.type = 'button';
    button.addEventListener('click', () => { position = S.beats.find((b) => b.act === act && b.kind === 'walk').start + 1e-6; draw(); if (!running) caption(); });
    acts.append(button);
    return [act, button];
  });
  const mapToggle = html('button', null, 'Show the map');
  mapToggle.type = 'button';
  mapToggle.setAttribute('aria-pressed', 'true');
  const toggles = html('div');
  toggles.className = 'live-choice';
  toggles.append(mapToggle);
  controls.append(play, acts, toggles);
  figure.append(stage, heading, grid, key, below, words, controls);

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => Boolean(still?.matches);
  let position = 0;
  let running = false;
  let last = 0;
  let showMap = true;

  const beatAt = (p) => {
    if (p <= 0) return S.beats[0];
    let found = S.beats[0];
    for (const beat of S.beats) if (beat.start <= p + 1e-9 && beat.dur > 0) found = beat;
    return found;
  };

  function drawHabits(theta) {
    for (let s = 0; s < ROWS * COLS; s += 1) {
      if (!spokes[s]) continue;
      const p = logSoftmax(theta[s]).map(Math.exp);
      const [cx, cy] = centre(s);
      const top = p.indexOf(Math.max(...p));
      MOVES.forEach(([dr, dc], a) => {
        const len = 3 + 14 * p[a];
        const [ex, ey] = [cx + dc * len, cy + dr * len];
        let d = `M${cx} ${cy}L${f1(ex)} ${f1(ey)}`;
        if (a === top && p[a] > 0.45) { // an arrow head on a strong habit
          const h = 4.2;
          d += `M${f1(ex - dc * h + dr * h)} ${f1(ey - dr * h + dc * h)}L${f1(ex)} ${f1(ey)}L${f1(ex - dc * h - dr * h)} ${f1(ey - dr * h - dc * h)}`;
        }
        spokes[s][a].setAttribute('d', d);
        spokes[s][a].style.opacity = String(0.35 + 0.65 * Math.min(1, p[a] * 1.6));
      });
    }
  }

  // The map: each tried move shaded by how much better or worse than usual it
  // went from its cell (x[s][a], in score units); the fog by visit counts.
  function drawMap(est, from, u) {
    for (let s = 0; s < ROWS * COLS; s += 1) {
      if (!tileOf[s]) continue;
      const fogNow = est ? fogOf(est.n[s]) : fogOf(0);
      const fogThen = from ? fogOf(from.n[s]) : fogOf(0);
      fogCell[s].style.opacity = showMap ? String(fogThen + (fogNow - fogThen) * u) : '0';
      tileOf[s].forEach((tile, a) => {
        const value = (e) => (e && e.nsa[s][a] > 0 ? e.x[s][a] : 0);
        const v = value(from) + (value(est) - value(from)) * u;
        const strength = Math.min(1, Math.abs(v) / 12);
        tile.style.fill = v >= 0 ? MAPPER : RED;
        tile.style.fillOpacity = showMap && Math.abs(v) > 0.05 ? String(0.1 + 0.42 * strength) : '0';
      });
    }
  }

  function drawWalks(walks, colour, reveal) {
    trails.replaceChildren();
    marks.replaceChildren();
    if (!walks) return null;
    let lead = null;
    walks.forEach((walk, i) => {
      const [ox, oy] = [((i % 5) - 2) * 2.6, (Math.floor(i / 5) - 0.5) * 3.2];
      const steps = walk.moves.length;
      const k = Math.min(steps, reveal);
      const whole = Math.floor(k);
      const pts = walk.cells.slice(0, whole + 1).map(centre);
      if (whole < steps) {
        const [a, b] = [centre(walk.cells[whole]), centre(walk.cells[whole + 1])];
        const u = k - whole;
        pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
      }
      if (i === 0) lead = pts.at(-1);
      if (pts.length > 1) trails.append(svg('path', { d: `M${pts.map(([x, y]) => `${f1(x + ox)} ${f1(y + oy)}`).join('L')}`, style: `fill: none; stroke: ${colour}; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 0.1 6.5; opacity: 0.55` }));
      if (walk.end === 'cliff' && k >= steps) {
        const [cx, cy] = centre(walk.cells[steps]);
        const [x, y] = [cx + ox * 2.4, cy + oy * 1.6];
        marks.append(svg('path', { d: `M${f1(x - 4)} ${f1(y - 4)}L${f1(x + 4)} ${f1(y + 4)}M${f1(x + 4)} ${f1(y - 4)}L${f1(x - 4)} ${f1(y + 4)}`, style: `stroke: ${RED}; stroke-width: 2; stroke-linecap: round` }));
      }
    });
    return lead;
  }

  function placeSprite(at, fallen) {
    const [x, y] = at ?? centre(START);
    sprite.setAttribute('transform', `translate(${f1(x + 3)} ${f1(y + 10)})`);
    sprite.style.opacity = fallen ? '0.25' : '1';
  }

  function drawChart(beat, u) {
    const boldDone = beat.act === 'careful' || beat.kind === 'rest' || (beat.kind === 'walk' && beat.round === 1);
    const boldShown = beat.act === 'bold' && beat.kind === 'step' ? ease(u) : boldDone ? 1 : 0;
    const b = S.bold.map((r) => r.eta);
    const v1 = b[0] + (b[1] - b[0]) * boldShown;
    const under = v1 < LO; // the crash runs off the floor
    const t = under ? (LO - b[0]) / (b[1] - b[0]) : boldShown;
    const edge = [X(t), Y(under ? LO : v1)];
    boldLine.setAttribute('d', `M${f1(X(0))} ${f1(Y(b[0]))}L${f1(edge[0])} ${f1(edge[1])}`);
    boldLine.style.display = boldShown > 0 ? '' : 'none';
    boldLine.style.opacity = beat.act === 'careful' ? '0.45' : '1';
    boldFloor.setAttribute('d', under ? `M${f1(edge[0])} ${f1(edge[1])}V${f1(edge[1] + 12)}M${f1(edge[0] - 3.5)} ${f1(edge[1] + 8.5)}L${f1(edge[0])} ${f1(edge[1] + 12)}L${f1(edge[0] + 3.5)} ${f1(edge[1] + 8.5)}` : '');
    boldFloor.style.opacity = boldLine.style.opacity;
    boldDot.setAttribute('cx', f1(edge[0]));
    boldDot.setAttribute('cy', f1(edge[1]));
    boldDot.style.display = beat.act === 'bold' && !under ? '' : 'none';
    boldName.textContent = under ? `Bold ${score(v1)}` : 'Bold';
    boldName.setAttribute('x', f1(edge[0] + 8));
    boldName.setAttribute('y', f1(edge[1] + (under ? 13 : -5)));
    boldName.style.display = boldShown > 0 ? '' : 'none';
    boldName.style.opacity = boldLine.style.opacity;

    let done = 0;
    if (beat.act === 'careful') done = beat.round + (beat.kind === 'step' ? ease(u) : beat.kind === 'fast' ? u : 0);
    const c = S.careful.map((r) => r.eta);
    const pts = [];
    for (let k = 0; k <= Math.floor(done); k += 1) pts.push([X(k), Y(c[k])]);
    const k = Math.floor(done);
    if (done > k && k < ROUNDS) pts.push([X(k + (done - k)), Y(c[k] + (c[k + 1] - c[k]) * (done - k))]);
    carefulLine.setAttribute('d', pts.length > 1 ? `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}` : '');
    const tip = pts.at(-1) ?? [X(0), Y(c[0])];
    carefulDot.setAttribute('cx', f1(tip[0]));
    carefulDot.setAttribute('cy', f1(tip[1]));
    carefulDot.style.display = beat.act === 'careful' ? '' : 'none';
    carefulName.setAttribute('x', f1(Math.min(CX1, tip[0])));
    carefulName.setAttribute('y', f1(tip[1] - 9));
    carefulName.style.display = beat.act === 'careful' && done >= 1 ? '' : 'none';
  }

  // The last change of habits, as an arrow from the old habits (the centre):
  // its length is √(KL / δ) times the radius, so the circle is KL = δ.
  function drawTrust(beat, u) {
    let kl = null;
    let grow = 1;
    if (beat.kind === 'step') { kl = beat.at.kl; grow = ease(u); }
    else if (beat.kind === 'fast') kl = beat.at.kl; // this round's change, at full length
    else if (beat.act === 'bold' && beat.round === 1) kl = S.bold[0].kl;
    else if (beat.act === 'careful' && beat.round > 0) kl = S.careful[beat.round - 1].kl;
    reach.replaceChildren();
    if (kl == null) { arrow.setAttribute('d', ''); trustName.textContent = 'no change yet'; return; }
    const colour = beat.act === 'bold' ? BOLD : WALKER;
    const want = R * Math.sqrt(kl / SETTINGS.delta) * grow;
    const len = Math.min(want, 46);
    const [dx, dy] = [Math.cos(-0.75), Math.sin(-0.75)];
    const [ex, ey] = [TX + dx * len, TY + dy * len];
    const h = Math.min(5, 0.45 * len); // a short change keeps its head in proportion
    arrow.setAttribute('d', len < 1 ? '' : `M${TX} ${TY}L${f1(ex)} ${f1(ey)}M${f1(ex - h * (dx + dy * 0.7))} ${f1(ey - h * (dy - dx * 0.7))}L${f1(ex)} ${f1(ey)}L${f1(ex - h * (dx - dy * 0.7))} ${f1(ey - h * (dy + dx * 0.7))}`);
    arrow.style.stroke = colour;
    const ratio = kl / SETTINGS.delta;
    trustName.textContent = grow < 0.99 ? '' : ratio > 1 ? `${Math.round(ratio)}× too far` : 'inside';
    trustName.style.fill = ratio > 1 ? BOLD : 'var(--color-muted)';
  }

  function draw() {
    const beat = beatAt(position);
    const u = beat.dur ? clamp((position - beat.start) / beat.dur) : 1;
    const bold = beat.act === 'bold';
    const colour = bold ? BOLD : WALKER;
    const atEnd = position >= S.total - 1e-9;

    // Habits.
    // A fast-forwarded round moves the habits and the map evenly, so the
    // fourteen rounds run together as one motion.
    if (beat.kind === 'step' || beat.kind === 'fast') {
      const [a, b] = [beat.at.theta, beat.to.theta];
      const t = beat.kind === 'fast' ? u : ease(clamp(u * 1.25));
      drawHabits(a.map((row, s) => row.map((v, m) => v + (b[s][m] - v) * t)));
    } else drawHabits(beat.at.theta);

    // The map and the walks on it.
    if (beat.kind === 'intro') drawMap(null, null, 1);
    else if (beat.kind === 'walk' || beat.kind === 'rest') drawMap(beat.map?.est ?? null, null, 1);
    else if (beat.kind === 'map') drawMap(beat.at.est, beat.from?.est ?? null, ease(u));
    else if (beat.kind === 'fast') drawMap(beat.at.est, beat.from.est, u);
    else drawMap(beat.at.est, null, 1);
    const speed = 13; // steps a second
    // position can sit a hair before the beat's start (beatAt allows 1e-9): never reveal a negative number of steps
    const reveal = beat.kind === 'walk' ? (u >= 1 ? 1e9 : Math.max(0, Math.min(position - beat.start, beat.dur)) * speed) : 1e9;
    const lead = beat.kind === 'intro' ? null : drawWalks(beat.at.walks, colour, beat.kind === 'walk' ? reveal : 1e9);
    const first = beat.at.walks?.[0];
    const fell = first && first.end === 'cliff' && (beat.kind !== 'walk' || reveal >= first.moves.length);
    placeSprite(beat.kind === 'walk' ? lead : beat.kind === 'intro' ? null : lead, fell);
    sprite.style.display = beat.kind === 'walk' || beat.kind === 'intro' ? '' : 'none';

    drawChart(beat, u);
    drawTrust(beat, u);

    const [w, m] = bubbles(S, beat);
    walker.bubble.textContent = w;
    mapper.bubble.textContent = m;
    walker.view.style.translate = beat.kind === 'walk' && u < 1 && running ? `0 ${f1(-3 * Math.abs(Math.sin(position * 9)))}px` : '';
    mapper.view.style.translate = beat.kind === 'map' && u < 1 && running ? `0 ${f1(-3 * Math.abs(Math.sin(position * 7)))}px` : '';

    actName.replaceChildren();
    if (beat.kind === 'intro') actName.append('The old habits, no map yet');
    else actName.append(html('strong', `color: ${colour}; font-weight: 600`, bold ? 'Act 1 · Bold' : 'Act 2 · Careful'));
    roundName.textContent = beat.kind === 'intro' ? '' : bold ? (beat.round === 0 ? 'round 1' : 'after one bold change') : beat.kind === 'fast' ? `fast-forward · round ${beat.round + 1} of ${ROUNDS}` : beat.round < ROUNDS ? `round ${beat.round + 1} of ${ROUNDS}` : `after ${ROUNDS} careful changes`;
    for (const [act, button] of actButtons) button.setAttribute('aria-pressed', String(beat.kind !== 'intro' && beat.act === act));

    const text = say(atEnd ? S.beats.at(-1) : beat);
    if (words.textContent !== text) words.textContent = text;
  }

  function caption() {
    if (running) play.textContent = 'Pause';
    else if (position >= S.total - 1e-9) play.textContent = 'Play again';
    else if (reduced() && position > 0) play.textContent = 'Next';
    else play.textContent = 'Play';
  }
  function stop() {
    running = false;
    caption();
    draw();
  }
  function tick(now) {
    if (!running || !figure.isConnected) return;
    position = Math.min(S.total, position + Math.max(0, Math.min(50, now - last)) / 1000);
    last = now;
    if (position >= S.total) return stop();
    draw();
    requestAnimationFrame(tick);
  }
  function start() {
    if (reduced()) { // jump to the end of the next beat; the fast-forward is one step, to its end
      const lastFast = S.beats.findLast((b) => b.kind === 'fast');
      const key = (b) => b.kind !== 'fast' || b === lastFast;
      const next = S.beats.find((b) => b.start + b.dur > position + 1e-6 && key(b));
      position = next && next.start + next.dur < S.total - 0.05 ? next.start + next.dur - 1e-6 : S.total; // the last walk lands on the end
      return stop();
    }
    running = true;
    caption();
    last = performance.now();
    requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= S.total - 1e-9) position = 0;
    start();
  });
  mapToggle.addEventListener('click', () => {
    showMap = !showMap;
    mapToggle.setAttribute('aria-pressed', String(showMap));
    draw();
  });

  caption();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cliff"]')) mount(img);
