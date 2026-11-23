// The movable version of cycle.svg.
//
// One Bash call, one Workspace. An agent works on a Branch, drawn as a line of commits,
// the newest on the right. Each Bash call it makes gets its own Workspace, which lives
// only while the command runs: (1) mount a fresh, empty overlay over the latest commit,
// (2) run the command, its writes landing in the overlay, (3) commit the overlay as a new
// commit on the Branch, (4) unmount and throw the Workspace away. Call 1 is shown one step
// at a time; calls 2 and 3 play their four steps in one go; between them agent B, on the
// same Branch, commits, and call 3 mounts over B's commit. The last step zooms out to a
// thousand calls: every call mounts again, so mounting must not grow with the tree.
//
// The commands follow the shared story of the six Overlay chapters: call 1 edits a line of
// src/big.txt, call 2 is `mv src lib`, call 3 is `rm -r build`.
//
// Colours, shared by the six Overlay chapters: a mounted Workspace is outlined in the
// Overlay corner's tone, its empty overlay in the tone's soft colour; changes written in it
// are orange (the live, writable layer); commits and the Base are grey on the surface
// colour; agent B's commit is green (shared: it reaches every later call). An unmounted
// Workspace stays as a faint dashed ghost so the repetition shows.
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 60 ms per character of its text (at least 4 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture (call 3 running)
// stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 228;
const dwell = (text) => Math.max(4000, 60 * text.length);
const fmt = (n) => n.toLocaleString('en-US');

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
const mix = (c, p) => `color-mix(in oklab, ${c} ${p}%, var(--color-figure))`;
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const ORANGE = 'var(--color-plot-orange)';
const GREEN = 'var(--color-plot-green)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

const LEGEND = [[8, 18, 'mount over the latest commit'], [212, 18, 'run the command'], [8, 40, 'commit'], [212, 40, 'unmount']];
const BRANCH_Y = 194;
const BUB_Y = 70;
const BUB_H = 60;
const BUB_W = 60;
// commits on the Branch, left to right
const COMMITS = { c0: { x: 24, label: '0' }, c1: { x: 94, label: '1' }, c2: { x: 164, label: '2' }, B: { x: 206, label: 'B' }, c3: { x: 276, label: '3' } };
const CALLS = {
  1: { from: 'c0', to: 'c1', cmd: 'edit big.txt' },
  2: { from: 'c1', to: 'c2', cmd: 'mv src lib' },
  3: { from: 'B', to: 'c3', cmd: 'rm -r build' },
};
// The atomic events, in order; a step plays a range of them.
const EVENTS = [
  [1, 1], [1, 2], [1, 3], [1, 4],
  [2, 1], [2, 2], [2, 3], [2, 4],
  ['B'],
  [3, 1], [3, 2], [3, 3], [3, 4],
];
const STEPS = [
  { upto: 0, ms: 0,
    say: 'One agent, one Branch: a line of commits, the newest on the right. Between commands nothing is mounted. Press Play or Step.' },
  { upto: 1, ms: 800,
    say: 'Call 1. Mount: a fresh Workspace appears, an empty overlay laid over the latest commit, 0.' },
  { upto: 2, ms: 700,
    say: 'Run: the command edits a line of src/big.txt. The writes land in the overlay; commit 0 stays as it was.' },
  { upto: 3, ms: 800,
    say: 'Commit: when the command ends, the overlay’s changes become commit 1 on the Branch.' },
  { upto: 4, ms: 700,
    say: 'Unmount: the Workspace is thrown away. It existed only while the command ran.' },
  { upto: 8, ms: 2600,
    say: 'Call 2, mv src lib: the same four steps. It mounts over commit 1, now the newest, runs, commits 2 and unmounts.' },
  { upto: 9, ms: 700,
    say: 'Meanwhile agent B, on the same Branch, commits a change of its own. B’s commit is now the newest.' },
  { upto: 13, ms: 2600,
    say: 'Call 3, rm -r build, mounts over B’s commit, so it sees B’s change as well as calls 1 and 2. It commits 3 and unmounts.' },
  { upto: 13, ms: 1800, zoom: true,
    say: 'Thousands of calls an hour, and every one mounts again. So the mount must be instant: 70,000 files must mount as fast as 7.' },
];
const ZOOM_CALLS = 1000;

// the world after `done` whole events, plus the event `done` partly played (frac)
function world(done, frac) {
  const calls = { 1: 0, 2: 0, 3: 0 };
  let b = false;
  for (let i = 0; i < done && i < EVENTS.length; i += 1) {
    const [c, ph] = EVENTS[i];
    if (c === 'B') b = true; else calls[c] = ph;
  }
  const cur = frac > 0 && done < EVENTS.length ? EVENTS[done] : null;
  const last = cur ?? (done > 0 ? EVENTS[Math.min(done, EVENTS.length) - 1] : null);  // what the legend shows
  return { calls, b, cur, last, frac };
}

function arrow(stage, x1, y1, x2, y2, colour, width = 1.4, q = 1, dash) {
  const x = x1 + (x2 - x1) * q;
  const y = y1 + (y2 - y1) * q;
  if (Math.hypot(x - x1, y - y1) < 3) return;
  const a = Math.atan2(y - y1, x - x1);
  const h = 6;
  stage.append(svg('line', { x1, y1, x2: x - Math.cos(a) * 2, y2: y - Math.sin(a) * 2, style: `stroke: ${colour}; stroke-width: ${width}${dash ? `; stroke-dasharray: ${dash}` : ''}` }));
  const p = (r) => `${x - h * Math.cos(a + r)} ${y - h * Math.sin(a + r)}`;
  stage.append(svg('path', { d: `M${x} ${y} L${p(0.45)} L${p(-0.45)} Z`, style: `fill: ${colour}; stroke: none` }));
}

function badge(stage, cx, cy, n, on) {
  stage.append(svg('circle', { cx, cy, r: 8, style: `fill: ${on ? TONE : 'var(--color-figure)'}; stroke: ${on ? TONE : RULE}; stroke-width: 1.2` }));
  stage.append(svg('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${on ? 'var(--color-figure)' : MUTED}` }, String(n)));
}

function legend(stage, active) {
  LEGEND.forEach(([x, y, text], j) => {
    const on = active === j + 1;
    const pill = on ? svg('rect', { x: x - 2, y: y - 13, width: 28 + 6.6 * text.length, height: 18, rx: 9, style: `fill: ${TONE_SOFT}; stroke: none` }) : null;
    if (pill) stage.append(pill);
    badge(stage, x + 7, y - 4, j + 1, on);
    const label = svg('text', { x: x + 20, y, style: `font-size: 11.5px; ${on ? 'font-weight: 700; ' : ''}fill: ${on ? TONE : MUTED}` }, text);
    stage.append(label);
    // fit the pill to the drawn text once the figure is on the page
    const len = pill && label.isConnected ? label.getComputedTextLength() : 0;
    if (len > 0) pill.setAttribute('width', String(len + 28));
  });
}

function commit(stage, x, label, kind, scale = 1) {
  const look = kind === 'B'
    ? `fill: ${mix(GREEN, 20)}; stroke: ${GREEN}`
    : `fill: var(--color-surface); stroke: ${MUTED}`;
  stage.append(svg('circle', { cx: x, cy: BRANCH_Y, r: 8 * scale, style: `${look}; stroke-width: 1.6` }));
  if (scale >= 1) stage.append(svg('text', { x, y: BRANCH_Y + 24, 'text-anchor': 'middle', style: `font-size: 11.5px; font-weight: 600; fill: ${kind === 'B' ? GREEN : INK}` }, label));
}

// one Workspace: a box holding its overlay strip above the commit it was mounted over
function bubble(stage, x0, y0, title, cmd, over, ph, opacity, BUB_W = 60) {
  const g = svg('g', { opacity: String(opacity) });
  const ghost = ph >= 4;
  g.append(svg('rect', { x: x0, y: y0, width: BUB_W, height: BUB_H, rx: 6, style: ghost
    ? `fill: none; stroke: ${MUTED}; stroke-width: 1.2; stroke-dasharray: 4 3`
    : `fill: var(--color-figure); stroke: ${TONE}; stroke-width: 1.6` }));
  g.append(svg('text', { x: x0 + BUB_W / 2, y: y0 + 14, 'text-anchor': 'middle', style: `font-size: 11.5px; font-weight: 700; fill: ${ghost ? MUTED : INK}` }, title));
  const ran = ph >= 2;
  g.append(svg('rect', { x: x0 + 5, y: y0 + 20, width: BUB_W - 10, height: 16, rx: 3, style: ran
    ? `fill: ${mix(ORANGE, 22)}; stroke: ${ORANGE}; stroke-width: 1.2`
    : `fill: ${TONE_SOFT}; stroke: ${TONE}; stroke-width: 1` }));
  g.append(svg('text', { x: x0 + BUB_W / 2, y: y0 + 32, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${INK}` }, ran ? 'changes' : 'empty'));
  g.append(svg('rect', { x: x0 + 5, y: y0 + 39, width: BUB_W - 10, height: 16, rx: 3, style: `fill: var(--color-surface); stroke: ${RULE}; stroke-width: 1` }));
  g.append(svg('text', { x: x0 + BUB_W / 2, y: y0 + 51, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${MUTED}` }, over));
  if (ran && !ghost && cmd) g.append(svg('text', { x: x0 + BUB_W / 2, y: y0 - 12, 'text-anchor': 'middle', style: `font-size: 11.5px; font-family: var(--font-mono, monospace); fill: ${ghost ? MUTED : INK}` }, cmd));
  stage.append(g);
}

function branchLine(stage, x1) {
  stage.append(svg('text', { x: W - 8, y: BRANCH_Y - 10, 'text-anchor': 'end', style: `font-size: 11.5px; font-weight: 600; fill: ${MUTED}` }, 'Branch'));
  arrow(stage, 8, BRANCH_Y, x1, BRANCH_Y, RULE, 2);
}

function drawLine(stage, w) {
  stage.replaceChildren();
  const { calls, b, cur, last, frac } = w;
  const active = last && last[0] !== 'B' ? last[1] : 0;
  legend(stage, active);
  branchLine(stage, W - 6);

  // arrows and Workspaces, older first
  for (const c of [1, 2, 3]) {
    const C = CALLS[c];
    const isCur = cur && cur[0] === c;
    const isLast = last && last[0] === c;
    const ph = isCur ? cur[1] : calls[c];
    if (ph < 1) continue;
    const q = isCur ? frac : 1;
    const x0 = (COMMITS[C.from].x + COMMITS[C.to].x) / 2 - BUB_W / 2;
    const fromX = COMMITS[C.from].x;
    const toX = COMMITS[C.to].x;
    const live = isCur || (calls[c] >= 1 && calls[c] <= 3);
    const past = !live;
    const colour = past ? RULE : INK;
    // (1) mount: up from the commit it starts from
    arrow(stage, fromX + 3, BRANCH_Y - 9, x0 + 10, BUB_Y + BUB_H + 1, colour, 1.4, isCur && ph === 1 ? Math.min(1, q * 1.6) : 1);
    // (3) commit: down into the new commit
    if (ph >= 3) arrow(stage, x0 + BUB_W - 10, BUB_Y + BUB_H + 1, toX - 3, BRANCH_Y - 9, colour, 1.4, isCur && ph === 3 ? Math.min(1, q * 1.6) : 1);
    let opacity = past ? 0.5 : 1;
    let shownPh = ph;
    if (isCur && ph === 1) opacity = Math.min(1, q * 1.4);
    if (isCur && ph === 2 && q < 0.4) shownPh = 1;
    if (isCur && ph === 4) { opacity = 1 - 0.5 * q; shownPh = q < 0.5 ? 3 : 4; }
    const rise = isCur && ph === 1 ? (1 - Math.min(1, q * 1.4)) * 24 : 0;
    bubble(stage, x0, BUB_Y + rise, `call ${c}`, C.cmd, `over ${COMMITS[C.from].label}`, shownPh, opacity);
    // the numbered steps, on the call that is playing or just played
    if (isLast) {
      const mx = (fromX + x0 + 10) / 2;
      badge(stage, mx - 9, (BRANCH_Y + BUB_Y + BUB_H) / 2, 1, ph === 1);
      if (ph >= 2) badge(stage, x0, BUB_Y + 2, 2, ph === 2);
      if (ph >= 3) badge(stage, (x0 + BUB_W - 10 + toX) / 2 + 9, (BRANCH_Y + BUB_Y + BUB_H) / 2, 3, ph === 3);
      if (ph >= 4) badge(stage, x0 + BUB_W, BUB_Y + 2, 4, true);
    }
  }

  // commits
  commit(stage, COMMITS.c0.x, '0', 'c');
  for (const c of [1, 2, 3]) {
    const isCur = cur && cur[0] === c;
    const ph = isCur ? cur[1] : calls[c];
    if (ph < 3) continue;
    const s = isCur && ph === 3 ? Math.max(0, Math.min(1, (frac - 0.55) / 0.35)) : 1;
    if (s > 0) commit(stage, COMMITS[CALLS[c].to].x, COMMITS[CALLS[c].to].label, 'c', s);
  }
  const bNow = cur && cur[0] === 'B';
  if (b || bNow) {
    const s = bNow ? Math.min(1, frac * 1.5) : 1;
    commit(stage, COMMITS.B.x, 'agent B', 'B', s);
  }
}

function drawZoom(stage, q) {
  stage.replaceChildren();
  legend(stage, q >= 1 ? 1 : 0);
  branchLine(stage, W - 6);
  const n = 34;
  const shown = Math.max(1, Math.round(n * q));
  for (let i = 0; i < shown; i += 1) {
    const x = 16 + i * 7.6;
    stage.append(svg('circle', { cx: x, cy: BRANCH_Y, r: 2.6, style: `fill: ${MUTED}; stroke: none` }));
  }
  stage.append(svg('text', { x: 16, y: BRANCH_Y + 22, style: `font-size: 11.5px; font-weight: 600; fill: ${INK}` }, '0'));
  if (q >= 1) {
    const lastX = 16 + (n - 1) * 7.6;
    stage.append(svg('text', { x: lastX, y: BRANCH_Y + 22, 'text-anchor': 'middle', style: `font-size: 11.5px; font-weight: 600; fill: ${INK}` }, 'latest'));
    const x0 = W - 8 - 76;
    arrow(stage, lastX + 2, BRANCH_Y - 5, x0 + 10, BUB_Y + BUB_H + 1, INK, 1.4);
    bubble(stage, x0, BUB_Y, `call ${fmt(ZOOM_CALLS)}`, null, 'over latest', 1, 1, 76);
    badge(stage, (lastX + x0 + 10) / 2 - 9, (BRANCH_Y + BUB_Y + BUB_H) / 2, 1, true);
    stage.append(svg('text', { x: 10, y: 86, style: `font-size: 12px; font-weight: 700; fill: ${INK}` }, `mount no. ${fmt(ZOOM_CALLS)}`));
    stage.append(svg('text', { x: 10, y: 104, style: `font-size: 11.5px; fill: ${INK}` }, 'over a tree of 70,000 files:'));
    stage.append(svg('text', { x: 10, y: 120, style: `font-size: 11.5px; fill: ${INK}` }, 'must be as quick as mount no. 1'));
  }
}

function counts(w) {
  const { calls, b, cur, frac } = w;
  // the counters change when the picture does: a commit when its circle appears, an
  // unmount halfway through the fade
  const ph = (c) => {
    if (!(cur && cur[0] === c)) return calls[c];
    if (cur[1] === 3 && frac < 0.55) return 2;
    if (cur[1] === 4 && frac < 0.5) return 3;
    return cur[1];
  };
  const started = [1, 2, 3].filter((c) => ph(c) >= 1).length;
  const committed = [1, 2, 3].filter((c) => ph(c) >= 3).length + (b || (cur && cur[0] === 'B') ? 1 : 0);
  const running = [1, 2, 3].filter((c) => ph(c) >= 1 && ph(c) <= 3).length;
  return { started, committed, running };
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A Branch of commits with one Workspace per Bash call above it: each mounts over the newest commit, runs, commits and is unmounted.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [look, text] of [['ws', 'Workspace, mounted'], ['ghost', 'unmounted'], ['edit', 'changes'], ['b', 'agent B’s commit']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = {
      ws: `height: 9px; border: 1.6px solid ${TONE}; background: var(--color-figure)`,
      ghost: `height: 9px; border: 1.2px dashed ${MUTED}`,
      edit: `height: 9px; border: 1.2px solid ${ORANGE}; background: ${mix(ORANGE, 22)}`,
      b: `width: 10px; height: 10px; border-radius: 50%; border: 1.6px solid ${GREEN}; background: ${mix(GREEN, 20)}`,
    }[look];
    item.append(swatch, text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sCalls = stat('Bash calls');
  const sMounts = stat('mounts');
  const sCommits = stat('new commits');
  const sRunning = stat('Workspaces running');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;

  // t: 0..1 through the current step's motion
  function draw(t = 1) {
    const s = STEPS[at];
    let n;
    if (s.zoom) {
      drawZoom(stage, t);
      // 3 calls and B's commit so far; roll on to call 1,000 mounted, its commit not yet made
      const calls = Math.round(3 + (ZOOM_CALLS - 3) * t);
      n = { started: calls, committed: t >= 1 ? ZOOM_CALLS : Math.round(4 + (ZOOM_CALLS - 4) * t), running: t >= 1 ? 1 : 0 };
    } else {
      const from = STEPS[at - 1]?.upto ?? 0;
      const span = s.upto - from;
      let w;
      if (t >= 1 || span === 0) w = world(s.upto, 0);
      else {
        const pos = t * span;
        const k = Math.floor(pos);
        w = world(from + k, pos - k || 0.0001);
      }
      drawLine(stage, w);
      n = counts(w);
    }
    sCalls.textContent = fmt(n.started);
    sMounts.textContent = fmt(n.started);
    sCommits.textContent = fmt(n.committed);
    sRunning.textContent = String(n.running);
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= STEPS.length - 1;
  }
  function animate() {
    cancelAnimationFrame(frame);
    const ms = STEPS[at].ms;
    if (still.matches || !ms) { draw(1); return; }
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      const q = Math.min(1, (now - start) / ms);
      draw(q);
      if (q < 1) frame = requestAnimationFrame(tick);
    };
    draw(0);
    frame = requestAnimationFrame(tick);
  }
  function advance() {
    if (at >= STEPS.length - 1) return false;
    at += 1;
    animate();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= STEPS.length - 1) { stop(); return; }
    timer = setTimeout(next, STEPS[at].ms + dwell(STEPS[at].say));
  }
  function restart() { stop(); cancelAnimationFrame(frame); at = 0; draw(1); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= STEPS.length - 1) { cancelAnimationFrame(frame); at = 0; draw(1); }
    playing = true;
    play.textContent = 'Pause';
    timer = setTimeout(next, at === 0 ? 300 : dwell(STEPS[at].say));
  });
  reset.addEventListener('click', restart);

  draw(1);
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cycle"]')) mount(img);
