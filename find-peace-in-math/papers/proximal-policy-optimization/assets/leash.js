// The moving version of leash.svg: the opening picture of the PPO page.
//
// The same cliff world, Walker and Mapmaker as on the TRPO page. This time the
// Walker may go over the same ten walks many times: each pass reworks its
// habits on the same map. Play tells the story in two acts from the same
// start and the same ten walks. With no leash, the first pass helps, but pass
// after pass keeps pushing the moves the map liked, even ones seen once in the
// fog, until the Walker steps off the top row into the fog and falls; the
// score crashes. With the leash (ε = 0.2), a move stops being pushed once it
// has become 20% more likely (or less likely) than when the walks were taken:
// its bar turns grey. Ten passes are safe, and 16 rounds of them raise the
// score about as far as TRPO's Careful did from the same first walks. A small
// bar in a cell shows the ratio for the move the map liked best there (one
// that was not already the habit): how much more likely that move is now than
// when the walks were taken. Under the grid: the exact score after each pass
// of the first round, and after each round of the leash. Every number is
// computed by gridworld.js (seeded; the settings and how often each outcome
// happens over seeds are in the note at its PPO part). A full play takes about
// 31 s. With reduced motion, Play steps from one key frame to the next, and
// the fast-forward is one step. Without JavaScript the plain picture stays.
import { ROWS, COLS, START, GOAL, MOVES, PPO, isCliff, ends, run, evaluate, policy, logSoftmax } from './gridworld.js';

const NS = 'http://www.w3.org/2000/svg';
const U = 40; // one cell in the grid's own units
const PAD = 4;
const GRID_W = COLS * U + 2 * PAD;
const GRID_H = ROWS * U + 2 * PAD;
const ROUNDS = 16; // the leash's rounds
const K = PPO.epochs;
const EPS = PPO.eps;
const WALKER = 'var(--color-reinforcement-ink)';
const MAPPER = 'var(--color-machine-ink)';
const FREE = 'var(--color-plot-orange)'; // no leash
const LEASH = 'var(--color-plot-blue)';
const GREY = 'var(--color-muted)';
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
const score = (v, d = 2) => v.toFixed(d).replace('-', '−');
const times = (r) => (r >= 9.5 ? `${Math.round(r)}×` : `${r.toFixed(1)}×`);
const cellXY = (s) => [PAD + (s % COLS) * U, PAD + Math.floor(s / COLS) * U];
const centre = (s) => { const [x, y] = cellXY(s); return [x + U / 2, y + U / 2]; };
const fogOf = (n) => 0.92 * Math.max(0, 1 - n / 8) ** 1.4;
const count = (walks, end) => walks.filter((w) => w.end === end).length;
const mix = (a, b, t) => a.map((row, s) => row.map((v, m) => v + (b[s][m] - v) * t));

// The blocky characters of the TRPO page: the Walker with a stick, the
// Mapmaker with a map.
function character(group, cx, y, u, body, tool) {
  const block = (x, w, top, h, fill = body) => group.append(svg('rect', { x: f1(cx + x * u), y: f1(y - top * u), width: f1(w * u), height: f1(h * u), style: `fill: ${fill}` }));
  block(-4.5, 9, 7, 5);
  block(-5.5, 1, 5, 2);
  block(4.5, 1, 5, 2);
  for (const leg of [-3.5, -1.5, 0.5, 2.5]) block(leg, 1, 2, 2);
  block(-2.1, 1, 6, 2, 'var(--color-ink)');
  block(1.9, 1, 6, 2, 'var(--color-ink)');
  if (tool === 'stick') {
    block(-3.5, 7, 8, 1, 'var(--color-ink)');
    block(-1.5, 5, 9, 1, 'var(--color-ink)');
    block(6.6, 0.8, 7.5, 7.5, 'var(--color-muted)');
  } else {
    block(-4.5, 9, 8.6, 0.8, 'var(--color-ink)');
    block(-2.5, 5, 9.6, 1, 'var(--color-ink)');
    block(-9.6, 4.6, 6.6, 4.4, 'var(--color-paper)');
    block(-9.2, 1.2, 6.2, 1, 'var(--color-machine-ink)');
    block(-7.8, 1.2, 4.8, 1, 'var(--color-plot-red)');
    block(-6.4, 1.2, 6.2, 1, 'var(--color-machine-ink)');
  }
}

// The cells that get a bar: in each walked cell, the tried move the map liked
// best, if it looked better than usual and was not already the habit.
function barMoves(est, pi) {
  const out = [];
  for (let s = 0; s < ROWS * COLS; s += 1) {
    let pick = -1;
    for (let a = 0; a < 4; a += 1) if (est.nsa[s][a] && est.x[s][a] > 0.05 && pi[s][a] < 0.5 && (pick < 0 || est.x[s][a] > est.x[s][pick])) pick = a;
    if (pick >= 0) out.push([s, pick]);
  }
  return out;
}

// The story as beats. Times are in seconds.
const PASS = { no: 0.6, leash: 0.5 }; // one pass, passes 2 to 10
const FAST = 0.3; // one fast-forwarded round
function story() {
  const seed = PPO.seed;
  const no = run('noclip', 2, { seed, keep: true });
  const le = run('clip', ROUNDS, { seed, keep: true });
  const careful = run('careful', ROUNDS, { seed });
  const first = le[0];
  const thetas = { no: [no[0].theta, ...no[0].epochs], leash: [le[0].theta, ...le[0].epochs] };
  const passEta = { no: thetas.no.map((th) => evaluate(policy(th)).eta), leash: thetas.leash.map((th) => evaluate(policy(th)).eta) };
  const bars = barMoves(first.est, first.pi);
  const ratio = (th, [s, a]) => Math.exp(logSoftmax(th[s])[a]) / first.pi[s][a];
  const next = { no: no[1].walks, leash: le[1].walks };
  const beats = [{ kind: 'intro', act: 'no', dur: 0 }];
  for (const act of ['no', 'leash']) {
    const a1 = act === 'no';
    beats.push({ kind: 'walk', act, round: 0, dur: a1 ? 2.2 : 1.4, walks: first.walks, theta: thetas[act][0], map: null });
    beats.push({ kind: 'map', act, dur: a1 ? 2.0 : 0.8 });
    beats.push({ kind: 'pass1', act, dur: a1 ? 1.6 : 1.0 });
    beats.push({ kind: 'passes', act, dur: (K - 1) * PASS[act] });
    beats.push({ kind: 'walk', act, round: 1, dur: a1 ? 2.4 : 2.0, walks: next[act], theta: thetas[act][K], map: first.est });
    if (a1) beats.push({ kind: 'rest', act, dur: 2.2 });
  }
  for (let k = 1; k < ROUNDS; k += 1) beats.push({ kind: 'fast', act: 'leash', round: k, dur: FAST });
  beats.push({ kind: 'end', act: 'leash', dur: 1.2 });
  let t = 0;
  for (const beat of beats) { beat.start = t; t += beat.dur; }
  return { no, le, careful, first, thetas, passEta, bars, ratio, next, beats, total: t };
}

function captions(S) {
  const [e0, e1] = [S.passEta.no[0], S.passEta.no[1]];
  const noEnd = S.passEta.no[K];
  const leEnd = S.passEta.leash[K];
  const finals = S.bars.map((b) => [b, S.ratio(S.thetas.no[K], b)]);
  const [bigBar, bigR] = finals.reduce((p, q) => (q[1] > p[1] ? q : p));
  const bigName = Math.floor(bigBar[0] / COLS) === 0 && bigBar[1] === 2 ? 'Stepping down from the top row, tried once,' : 'A move tried once in the fog';
  const lowest = Math.min(...S.passEta.no);
  const lowestPass = S.passEta.no.indexOf(lowest);
  const leashMax = Math.max(...S.thetas.leash.flatMap((th) => S.bars.map((b) => S.ratio(th, b)))); // over all passes
  const C = S.le.map((r) => r.eta);
  let rises = 0;
  let worstDip = 0;
  for (let k = 1; k <= ROUNDS; k += 1) { if (C[k] > C[k - 1]) rises += 1; worstDip = Math.max(worstDip, C[k - 1] - C[k]); }
  const car = S.careful[ROUNDS].eta;
  return (beat) => {
    const { kind, act, round } = beat;
    if (kind === 'intro') return 'The Walker knows one safe way to the goal: the long way round. It takes ten walks, the Mapmaker turns them into a map, and the Walker reworks its habits on that map. Walks are expensive, so this time it goes over the same ten walks again and again. Press Play.';
    if (act === 'no') {
      if (kind === 'walk' && round === 0) return `Act 1, no leash. Ten walks with the old habits: ${count(S.first.walks, 'goal')} reach the goal, ${count(S.first.walks, 'cliff')} fall off the cliff. Score ${score(e0)}, the average a walk is worth.`;
      if (kind === 'map') return 'The Mapmaker shades each move by how it turned out: blue if it went better than usual from that cell, red if worse. A move tried only once is a guess: that is the fog.';
      if (kind === 'pass1') return `Pass 1 over the ten walks: each habit moves a little towards what the map liked. Score ${score(e0)} → ${score(e1)}, better. The small bars show how much more likely the map’s favourite move in a cell has become since the walks.`;
      if (kind === 'passes') return `Passes 2 to ${K}, on the same ten walks. The map has not changed, so it keeps saying “more of that”, long after the habits have moved away from the walks it was drawn from. ${bigName} becomes ${times(bigR)} as likely. The score slides, then crashes: ${score(lowest)} after pass ${lowestPass}.`;
      if (kind === 'walk') return `With its reworked habits the Walker steps into the fog: ${count(S.next.no, 'cliff')} of the next 10 walks fall off the cliff. The score went from ${score(e1)} after one pass to ${score(noEnd)} after ${K}.`;
      return 'The walks were not wrong. Using them again and again was: every pass trusted a map drawn for the old habits.';
    }
    if (kind === 'walk' && round === 0) return 'Act 2, the leash. The same start, the same ten walks, the same map.';
    if (kind === 'map') return 'Same map, same fog.';
    if (kind === 'pass1') return `Pass 1 is the same step as before: ${score(e0)} → ${score(S.passEta.leash[1])}. But now each move is on a short leash.`;
    if (kind === 'passes') return `Once a move has become ${Math.round(EPS * 100)}% more likely than when the walks were taken (or ${Math.round(EPS * 100)}% less likely, for a move the map disliked), the map stops pushing it and its bar turns grey. A bar can still drift a little past the line as the other moves in its cell change (the highest reaches ${times(leashMax)} on the way), but nothing runs away. Ten passes, and the score stays near ${score(leEnd, 1)}.`;
    if (kind === 'walk') return `${count(S.next.leash, 'goal')} of the next 10 walks reach the goal. Score ${score(e0)} → ${score(leEnd)} after ${K} leashed passes.`;
    if (kind === 'fast') return `Fast-forward through rounds 2 to ${ROUNDS}: ten new walks, a new map, ${K} leashed passes, again and again. The score rises in ${rises} of the ${ROUNDS} rounds${worstDip > 0 ? ` and never falls by more than ${worstDip.toFixed(2)}` : ''}: ${score(C[1])} → ${score(C[ROUNDS])}.`;
    return `After ${ROUNDS} rounds the score is ${score(C[ROUNDS])}. TRPO’s Careful, from the same first walks, reached ${score(car)} in ${ROUNDS} rounds: about the same (a little ${car > C[ROUNDS] ? 'higher' : 'lower'}), but each of its updates needed conjugate gradient and a line search. The leash needs only the ratio.`;
  };
}

function bubbles(beat) {
  const { kind, act, round } = beat;
  if (kind === 'intro') return ['I know the long way round.', 'Walk, and I’ll map it.'];
  if (act === 'no') {
    if (kind === 'walk' && round === 0) return ['The usual way…', 'Watching.'];
    if (kind === 'map') return ['Which moves are good?', 'Blue good, red bad.'];
    if (kind === 'pass1') return ['A bit more of the good ones.', 'Fair enough.'];
    if (kind === 'passes') return ['Again! And again!', 'It’s still the old map…'];
    if (kind === 'walk') return ['Whoa!', 'That part was fog.'];
    return ['Ouch.', 'I drew it for your old habits.'];
  }
  if (kind === 'walk' && round === 0) return ['Same walks again.', 'Same map.'];
  if (kind === 'map') return ['Same walks again.', 'Same fog.'];
  if (kind === 'pass1') return ['A bit more of the good ones.', 'Fair enough.'];
  if (kind === 'passes') return ['That’s far enough for that one.', 'The leash holds.'];
  if (kind === 'walk') return ['Still on the clear path.', 'And a bit better.'];
  if (kind === 'fast') return ['A little better each round.', 'Clearer every round.'];
  return ['No line search needed.', 'Just a short leash.'];
}

function mount(img) {
  const S = story();
  const say = captions(S);
  const id = `leash-${(uid += 1)}`;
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

  const heading = html('p', 'display: flex; justify-content: space-between; gap: var(--space-sm); margin: var(--space-md) 0 var(--space-2xs); font-size: var(--text-sm); color: var(--color-muted)');
  const actName = html('span');
  const roundName = html('span', 'font-variant-numeric: tabular-nums; text-align: right');
  heading.append(actName, roundName);

  // The grid.
  const grid = svg('svg', { viewBox: `0 ${-14} ${GRID_W} ${GRID_H + 14}`, role: 'img', 'aria-label': 'A grid of 4 rows and 12 columns. The start is at the bottom left, the goal at the bottom right, and the cliff fills the bottom row between them. Arrows in each cell show the Walker’s habits; dotted trails are ten walks; the shading is the Mapmaker’s map, hazy where there were few footprints. A small bar in some cells shows how much more likely the move the map liked best there has become since the walks.', style: 'display: block; width: 100%; height: auto; overflow: visible' });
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
  const gauges = svg('g');
  const sprite = svg('g');
  grid.append(defs, base, tiles, fog, lines, habits, trails, marks, gauges, sprite);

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
    svg('text', { x: PAD + 6 * U, y: PAD + 3.5 * U + 5, 'text-anchor': 'middle', style: `fill: ${RED}; font-size: 15px; letter-spacing: 0.08em; paint-order: stroke; stroke: color-mix(in oklch, ${RED} 22%, var(--color-figure)); stroke-width: 5px; stroke-linejoin: round` }, 'the cliff'),
  );
  character(sprite, 0, 0, 1.5, WALKER, 'stick');

  // A gauge for each bar move, at the right of its cell: the ratio r, from
  // 0.93 to 1.4 (75 units per unit of r, 1 at y0); the leash line at 1 + ε.
  // A bar above 1.4 stops at the top with a tip and its value.
  const SCALE = 75;
  const gauge = S.bars.map(([s]) => {
    const [x, y] = cellXY(s);
    const gx0 = x + U - 9;
    const y0 = y + 35;
    const g = svg('g');
    const zero = svg('line', { x1: gx0 - 2, x2: gx0 + 7, y1: y0, y2: y0, style: 'stroke: var(--color-muted); stroke-width: 1' });
    const bar = svg('rect', { x: gx0, width: 6, style: 'stroke: none' });
    const ceiling = svg('line', { x1: gx0 - 3, x2: gx0 + 8, y1: f1(y0 - SCALE * EPS), y2: f1(y0 - SCALE * EPS), style: `stroke: ${LEASH}; stroke-width: 1.6` });
    const tip = svg('path', { style: 'stroke: none' });
    const label = svg('text', { x: gx0 + 3, 'text-anchor': 'middle', style: 'font-size: 11px; font-weight: 600; paint-order: stroke; stroke: var(--color-figure); stroke-width: 3px; stroke-linejoin: round' });
    g.append(bar, zero, ceiling, tip, label);
    gauges.append(g);
    return { g, bar, ceiling, tip, label, gx0, y0 };
  });

  // The two charts under the grid: the score after each pass of round 1, and
  // the score after each round of the leash.
  const [AX0, AX1, BX0, BX1, CY0, CY1] = [36, 186, 240, 390, 30, 112];
  const [ALO, AHI] = [-42, -12];
  const [BLO, BHI] = [-18, -12];
  const XA = (k) => AX0 + (k / K) * (AX1 - AX0);
  const YA = (v) => CY1 - ((Math.max(ALO, Math.min(AHI, v)) - ALO) / (AHI - ALO)) * (CY1 - CY0);
  const XB = (k) => BX0 + (k / ROUNDS) * (BX1 - BX0);
  const YB = (v) => CY1 - ((Math.max(BLO, Math.min(BHI, v)) - BLO) / (BHI - BLO)) * (CY1 - CY0);
  const below = svg('svg', { viewBox: '0 0 400 150', role: 'img', 'aria-label': 'Left: the exact score after each of the ten passes over the first ten walks, without and with the leash. Right: the exact score after each round of the leash, with TRPO’s Careful from the same first walks for comparison.', style: 'display: block; width: 100%; max-width: 500px; height: auto; margin: var(--space-sm) auto 0' });
  const minus = (v) => String(v).replace('-', '−');
  below.append(svg('text', { x: 4, y: 14, class: 'live-title' }, 'Score after each pass'));
  for (const v of [-40, -30, -20]) {
    below.append(svg('line', { x1: AX0, x2: AX1, y1: f1(YA(v)), y2: f1(YA(v)), class: 'live-level', 'stroke-width': 0.8 }));
    below.append(svg('text', { x: AX0 - 6, y: f1(YA(v) + 4), 'text-anchor': 'end' }, minus(v)));
  }
  for (const k of [0, 5, 10]) below.append(svg('text', { x: f1(XA(k)), y: CY1 + 16, 'text-anchor': 'middle' }, String(k)));
  below.append(svg('text', { x: f1((AX0 + AX1) / 2), y: CY1 + 32, 'text-anchor': 'middle' }, 'pass, round 1'));
  below.append(svg('text', { x: 236, y: 14, class: 'live-title' }, 'Score after each round'));
  for (const v of [-18, -15, -12]) {
    below.append(svg('line', { x1: BX0, x2: BX1, y1: f1(YB(v)), y2: f1(YB(v)), class: 'live-level', 'stroke-width': 0.8 }));
    below.append(svg('text', { x: BX0 - 6, y: f1(YB(v) + 4), 'text-anchor': 'end' }, minus(v)));
  }
  for (const k of [0, 8, 16]) below.append(svg('text', { x: f1(XB(k)), y: CY1 + 16, 'text-anchor': 'middle' }, String(k)));
  below.append(svg('text', { x: f1((BX0 + BX1) / 2), y: CY1 + 32, 'text-anchor': 'middle' }, 'round, with the leash'));
  const startA = S.passEta.no[0];
  below.append(svg('line', { x1: AX0, x2: AX1, y1: f1(YA(startA)), y2: f1(YA(startA)), style: 'stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 2 4' }));
  below.append(svg('text', { x: AX1, y: f1(YA(startA) + 13), 'text-anchor': 'end' }, 'start'));
  const lineOf = (colour) => svg('path', { class: 'live-stroke', style: `stroke: ${colour}; stroke-width: 2.2` });
  const dotOf = (colour) => svg('circle', { r: 3.6, style: `fill: ${colour}; stroke: var(--color-figure); stroke-width: 1.5` });
  const noLine = lineOf(FREE);
  const leLine = lineOf(LEASH);
  const noDot = dotOf(FREE);
  const leDot = dotOf(LEASH);
  const noName = svg('text', { class: 'live-name', style: `fill: ${FREE}` }, 'no leash');
  const leName = svg('text', { class: 'live-name', 'text-anchor': 'end', style: `fill: ${LEASH}` }, 'leash');
  const roundLine = lineOf(LEASH);
  const roundDot = dotOf(LEASH);
  const carLine = svg('path', { class: 'live-stroke', style: 'stroke: var(--color-muted); stroke-width: 1.6; stroke-dasharray: 5 3' });
  const carName = svg('text', { 'text-anchor': 'end' }, 'TRPO');
  below.append(carLine, noLine, leLine, roundLine, noDot, leDot, roundDot, noName, leName, carName);

  const key = html('ul');
  key.className = 'live-key';
  const swatch = (style, text) => { const li = html('li'); li.append(html('i', `width: 14px; height: 10px; border: none; ${style}`), text); key.append(li); return li; };
  swatch(`border-top: 3px dotted ${WALKER}; height: 0`, 'ten walks');
  swatch(`background: color-mix(in oklch, ${MAPPER} 45%, transparent)`, 'looked better');
  swatch(`background: color-mix(in oklch, ${RED} 40%, transparent)`, 'looked worse');
  swatch(`background: ${FOG}`, 'fog: few footprints');
  swatch(`width: 4px; height: 12px; background: ${LEASH}`, 'bar: how much more likely');
  swatch(`width: 12px; height: 0; border-top: 1.6px solid ${LEASH}`, 'the leash at 1.2×');
  const walkSwatch = key.firstChild.firstChild;

  const words = html('p', 'min-height: 6.6em');
  words.className = 'live-say';
  words.setAttribute('aria-live', 'polite');

  const controls = html('div');
  controls.className = 'live-controls';
  const play = html('button', null, 'Play');
  play.type = 'button';
  const acts = html('div');
  acts.className = 'live-choice';
  acts.setAttribute('role', 'group');
  acts.setAttribute('aria-label', 'Act');
  const actButtons = ['no', 'leash'].map((act) => {
    const button = html('button', null, act === 'no' ? 'No leash' : 'Leash');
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
        if (a === top && p[a] > 0.45) {
          const h = 4.2;
          d += `M${f1(ex - dc * h + dr * h)} ${f1(ey - dr * h + dc * h)}L${f1(ex)} ${f1(ey)}L${f1(ex - dc * h - dr * h)} ${f1(ey - dr * h - dc * h)}`;
        }
        spokes[s][a].setAttribute('d', d);
        spokes[s][a].style.opacity = String(0.35 + 0.65 * Math.min(1, p[a] * 1.6));
      });
    }
  }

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
      if (pts.length > 1) trails.append(svg('path', { d: `M${pts.map(([x, y]) => `${f1(x + ox)} ${f1(y + oy)}`).join('L')}`, style: `fill: none; stroke: ${colour}; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 0.1 6.5; opacity: 0.6` }));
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

  // The bars at pass p (0 to K, fractional between passes), or hidden.
  function drawGauges(act, p) {
    const show = p != null;
    const leash = act === 'leash';
    gauge.forEach((G, i) => {
      G.g.style.display = show ? '' : 'none';
      if (!show) return;
      const k = Math.floor(p);
      const th = k >= K ? S.thetas[act][K] : mix(S.thetas[act][k], S.thetas[act][k + 1], p - k);
      const r = S.ratio(th, S.bars[i]);
      const flat = leash && r > 1 + EPS; // its own push has stopped
      const colour = flat ? GREY : leash ? LEASH : FREE;
      const h = Math.max(-0.07, Math.min(0.4, r - 1)) * SCALE;
      const capped = r > 1.4;
      G.bar.setAttribute('y', f1(h >= 0 ? G.y0 - h : G.y0));
      G.bar.setAttribute('height', f1(Math.max(0.6, Math.abs(h))));
      G.bar.style.fill = colour;
      G.ceiling.style.display = leash ? '' : 'none';
      G.tip.setAttribute('d', capped ? `M${f1(G.gx0 - 2)} ${f1(G.y0 - h)}L${f1(G.gx0 + 3)} ${f1(G.y0 - h - 5)}L${f1(G.gx0 + 8)} ${f1(G.y0 - h)}Z` : '');
      G.tip.style.fill = colour;
      G.label.textContent = capped ? times(r) : '';
      G.label.setAttribute('y', f1(G.y0 - h - 7));
      G.label.style.fill = colour;
    });
  }

  function drawCharts(beat, u) {
    const order = S.beats.indexOf(beat);
    const after = (act, kind) => S.beats.findIndex((b) => b.act === act && b.kind === kind);
    // passes shown on the left: 0 before pass 1, then up to K
    const passesOf = (act) => {
      const i1 = after(act, 'pass1');
      const i2 = after(act, 'passes');
      if (order < i1) return 0;
      if (order === i1) return ease(u);
      if (order === i2) return 1 + (K - 1) * u;
      return K;
    };
    const pathOf = (act, p, X, Y, vals) => {
      const pts = [];
      for (let k = 0; k <= Math.floor(p); k += 1) pts.push([X(k), Y(vals[k])]);
      const k = Math.floor(p);
      if (p > k && k < vals.length - 1) pts.push([X(p), Y(vals[k] + (vals[k + 1] - vals[k]) * (p - k))]);
      return pts;
    };
    const lineD = (pts) => (pts.length > 1 ? `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}` : '');
    const inLeash = beat.act === 'leash';
    const pNo = beat.kind === 'intro' ? 0 : inLeash ? K : passesOf('no');
    const pLe = inLeash ? passesOf('leash') : 0;
    const noPts = pathOf('no', pNo, XA, YA, S.passEta.no);
    const lePts = pathOf('leash', pLe, XA, YA, S.passEta.leash);
    noLine.setAttribute('d', lineD(noPts));
    leLine.setAttribute('d', lineD(lePts));
    noLine.style.opacity = inLeash ? '0.45' : '1';
    const tipNo = noPts.at(-1);
    noDot.setAttribute('cx', f1(tipNo[0]));
    noDot.setAttribute('cy', f1(tipNo[1]));
    noDot.style.display = !inLeash && beat.kind !== 'intro' ? '' : 'none';
    const low = tipNo[1] > YA(-25); // after the crash the name sits up and left of the dot, clear of the falling line
    noName.setAttribute('text-anchor', low ? 'end' : 'start');
    noName.setAttribute('x', f1(low ? tipNo[0] - 44 : Math.min(AX1 - 44, tipNo[0] + 6)));
    noName.setAttribute('y', f1(low ? tipNo[1] - 4 : tipNo[1] + 14));
    noName.style.display = pNo >= 1 ? '' : 'none';
    noName.style.opacity = noLine.style.opacity;
    const tipLe = lePts.at(-1);
    leDot.setAttribute('cx', f1(tipLe[0]));
    leDot.setAttribute('cy', f1(tipLe[1]));
    leDot.style.display = inLeash && pLe > 0 && beat.kind !== 'fast' && beat.kind !== 'end' ? '' : 'none';
    leName.setAttribute('x', f1(Math.min(AX1, tipLe[0])));
    leName.setAttribute('y', f1(tipLe[1] - 8));
    leName.style.display = pLe >= 1 ? '' : 'none';

    // rounds of the leash, on the right
    let r = 0;
    if (inLeash) {
      const iw = S.beats.findIndex((b) => b.act === 'leash' && b.kind === 'walk' && b.round === 1);
      if (order >= iw) r = 1;
      if (beat.kind === 'fast') r = beat.round + u;
      if (beat.kind === 'end') r = ROUNDS;
    }
    const vals = S.le.map((row) => row.eta);
    const rPts = pathOf('leash', r, XB, YB, vals);
    roundLine.setAttribute('d', lineD(rPts));
    const tipR = rPts.at(-1);
    roundDot.setAttribute('cx', f1(tipR[0]));
    roundDot.setAttribute('cy', f1(tipR[1]));
    roundDot.style.display = inLeash && r > 0 ? '' : 'none';
    const showCar = beat.kind === 'end';
    const cars = S.careful.map((row, k) => [XB(k), YB(row.eta)]);
    carLine.setAttribute('d', showCar ? lineD(cars) : '');
    carName.style.display = showCar ? '' : 'none';
    carName.setAttribute('x', f1(BX1));
    carName.setAttribute('y', f1(Math.min(YB(S.careful[ROUNDS].eta), YB(vals[ROUNDS])) - 8));
  }

  function draw() {
    const beat = beatAt(position);
    const u = beat.dur ? clamp((position - beat.start) / beat.dur) : 1;
    const act = beat.act;
    const colour = act === 'no' ? FREE : LEASH;
    const atEnd = position >= S.total - 1e-9;
    const first = S.first;

    // Habits.
    let theta = S.thetas[act][0];
    let pass = null; // the bars' pass
    if (beat.kind === 'pass1') { pass = ease(u); theta = mix(S.thetas[act][0], S.thetas[act][1], pass); }
    else if (beat.kind === 'passes') { pass = 1 + (K - 1) * u; const k = Math.min(K - 1, Math.floor(pass)); theta = mix(S.thetas[act][k], S.thetas[act][k + 1], pass - k); }
    else if (beat.kind === 'walk' && beat.round === 1) { pass = K; theta = S.thetas[act][K]; }
    else if (beat.kind === 'rest') { pass = K; theta = S.thetas.no[K]; }
    else if (beat.kind === 'fast') theta = mix(S.le[beat.round].theta, S.le[beat.round + 1].theta, u);
    else if (beat.kind === 'end') theta = S.le[ROUNDS].theta;
    drawHabits(theta);
    drawGauges(act, pass);

    // The map and the walks on it.
    if (beat.kind === 'intro' || (beat.kind === 'walk' && beat.round === 0)) drawMap(null, null, 1);
    else if (beat.kind === 'map') drawMap(first.est, null, act === 'no' ? ease(u) : 1);
    else if (beat.kind === 'fast') drawMap(S.le[beat.round].est, S.le[beat.round - 1].est, u);
    else if (beat.kind === 'end') drawMap(S.le[ROUNDS - 1].est, null, 1);
    else drawMap(first.est, null, 1);
    const speed = 13; // steps a second
    const walks = beat.kind === 'intro' ? null : beat.kind === 'walk' ? beat.walks : beat.kind === 'rest' ? S.next.no : beat.kind === 'fast' ? S.le[beat.round].walks : beat.kind === 'end' ? S.le[ROUNDS - 1].walks : first.walks;
    const reveal = beat.kind === 'walk' ? (u >= 1 ? 1e9 : Math.max(0, Math.min(position - beat.start, beat.dur)) * speed) : 1e9;
    const trailColour = beat.kind === 'walk' && beat.round === 1 ? colour : beat.kind === 'rest' ? FREE : beat.kind === 'fast' || beat.kind === 'end' ? LEASH : WALKER;
    const lead = drawWalks(walks, trailColour, reveal);
    walkSwatch.style.borderTopColor = trailColour;
    const lw = walks?.[0];
    const fell = lw && lw.end === 'cliff' && (beat.kind !== 'walk' || reveal >= lw.moves.length);
    placeSprite(lead, fell);
    sprite.style.display = beat.kind === 'walk' || beat.kind === 'intro' ? '' : 'none';

    drawCharts(beat, u);

    const [w, m] = bubbles(beat);
    walker.bubble.textContent = w;
    mapper.bubble.textContent = m;
    walker.view.style.translate = beat.kind === 'walk' && u < 1 && running ? `0 ${f1(-3 * Math.abs(Math.sin(position * 9)))}px` : '';
    mapper.view.style.translate = beat.kind === 'map' && u < 1 && running ? `0 ${f1(-3 * Math.abs(Math.sin(position * 7)))}px` : '';

    actName.replaceChildren();
    if (beat.kind === 'intro') actName.append('The old habits, no map yet');
    else actName.append(html('strong', `color: ${colour}; font-weight: 600`, act === 'no' ? 'Act 1 · No leash' : 'Act 2 · Leash'));
    let where = '';
    if (beat.kind === 'walk') where = beat.round === 0 ? 'round 1 · ten walks' : 'the next ten walks';
    else if (beat.kind === 'map') where = 'round 1 · the map';
    else if (beat.kind === 'pass1' || beat.kind === 'passes') where = `round 1 · pass ${Math.max(1, Math.min(K, Math.ceil((pass ?? 0) - 1e-9)))} of ${K}`;
    else if (beat.kind === 'rest') where = `after ${K} passes`;
    else if (beat.kind === 'fast') where = `fast-forward · round ${beat.round + 1} of ${ROUNDS}`;
    else if (beat.kind === 'end') where = `after ${ROUNDS} rounds`;
    roundName.textContent = where;
    for (const [a, button] of actButtons) button.setAttribute('aria-pressed', String(beat.kind !== 'intro' && act === a));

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
    if (reduced()) { // jump to the end of the next beat; the fast-forward is one step
      const lastFast = S.beats.findLast((b) => b.kind === 'fast');
      const key = (b) => b.kind !== 'fast' || b === lastFast;
      const next = S.beats.find((b) => b.start + b.dur > position + 1e-6 && key(b));
      position = next && next.start + next.dur < S.total - 0.05 ? next.start + next.dur - 1e-6 : S.total;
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

for (const img of document.querySelectorAll('img[data-live="leash"]')) mount(img);
