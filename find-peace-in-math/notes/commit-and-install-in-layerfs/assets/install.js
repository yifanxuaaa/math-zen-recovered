// The movable version of install.svg: "Install: a new Base slides under the Notebook".
//
// After a publish the Installer lays the new root under the Workspace as its Base. For a
// call whose command has ended this is a formality before unmount; for a call still
// running (a long call, or a background job left writing) it is what lets the call stand
// on the result while its writes go on. Three stories (buttons):
//   merged    agent B's long call: its commit was merged with call 2's (publish.js), and
//             B's test job keeps writing tests/out.log after the seal. Mutations are held
//             (reads go on) and the live rows are checked against the serials the merge
//             changed against B's own candidate: only serial 1, the root (its listing
//             says lib, not src). tests/out.log is a new serial in tests/, untouched by
//             the merge: no overlap. Publish, then install: base_root := the merged root,
//             installed := 1 (the floor), captured := none, RETIRE 1 queued; the live
//             page is not touched. The kernel is told to forget exactly what changed:
//             an inode notice for / and entry notices for the names src and lib in /
//             (stale_after_install in layerfs-store-service store/commit_merge.rs).
//   own       call 2's own root: it holds exactly what the sealed rows showed, so nothing
//             is held or checked and nothing is sent to the kernel.
//   overlap   suppose B's job had created todo.md in / after the seal: a name under a
//             directory the merge changed. Refused LiveConflict naming /todo.md before
//             anything is published; the head stays c2 and the sealed page folds back
//             (layerfs-store-service store/live.rs, layerfs-overlay lifetime/composition.rs).
// The overlayfs strip: a lower layer must not change while it is mounted (kernel
// overlayfs documentation), so a running mount cannot take in another commit at all.
//
// Colours: live page orange, sealed page blue, the Base grey on the surface (the new one
// flashes green: its pages are shared, nothing is copied), the Installer's move in the
// Overlay tone, a refusal and overlayfs red.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript install.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 352;
const dwell = (text) => Math.max(4000, 60 * text.length);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = (q) => 1 - (1 - q) ** 3;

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
const ORANGE = 'var(--color-plot-orange)';
const BLUE = 'var(--color-plot-blue)';
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

// Geometry.
const SX = 34;            // the stack's left edge
const SW = 172;           // the stack's width
const LIVE_Y = 44;
const SEALED_Y = 84;
const BASE_Y = 124;
const PAGE_H = 34;
const KX = 216;           // the kernel cache box
const KW = W - 6 - KX;
const KROW = (i) => 64 + 19 * i;

const STORIES = {
  merged: {
    who: 'Agent B',
    live: ['tests/out.log'], sealed: ['README.md', 'src/util.rs'],
    oldBase: 'c1’s root', newBase: 'B: merged root',
    cache: ['/ attributes', '/src → 2', '/lib → none', '/README.md', 'src/util.rs'],
    forget: [0, 1, 2],
    ls: [['README.md', 'README.md'], ['build', 'build'], ['docs', 'docs'], ['src', 'lib'], ['tests', 'tests']],
  },
  own: {
    who: 'Call 2',
    live: [], sealed: ['× src', 'lib → 2', '/ row'],
    oldBase: 'c1’s root', newBase: 'c2’s root',
    cache: ['/ attributes', '/lib → 2', '/src → none', 'lib/big.txt', '/README.md'],
    forget: [],
    ls: [['README.md', 'README.md'], ['build', 'build'], ['docs', 'docs'], ['lib', 'lib'], ['tests', 'tests']],
  },
  overlap: {
    who: 'Agent B',
    live: ['/todo.md'], sealed: ['README.md', 'src/util.rs'],
    oldBase: 'c1’s root', newBase: 'B: merged root',
    cache: ['/ attributes', '/src → 2', '/todo.md', '/README.md', 'src/util.rs'],
    forget: [],
    ls: [['README.md', 'README.md'], ['build', 'build'], ['docs', 'docs'], ['src', 'src'], ['tests', 'tests'], ['todo.md', 'todo.md']],
  },
};

function fresh() {
  return {
    head: '', floor: 0, sealed: 1, live: 2, sealedA: 1, slide: 0, held: 0, check: 0, ok: null,
    refuse: 0, fold: 0, forget: 0, after: 0, flash: 0, branchHead: 'c2', notices: '–',
  };
}

function storyOf(kind) {
  const S = STORIES[kind];
  const steps = [];
  const add = (head, say, dur, apply) => steps.push({ head, say, dur, apply });
  const hold = (s, t) => { s.held = ease(seg(t, 0, 0.3)); s.check = ease(seg(t, 0.3, 1)); };
  const slide = (s, t) => { s.slide = ease(t); s.flash = seg(t, 0.6, 1); };
  const floor = (s, t) => {
    s.slide = 1; s.flash = 1 - seg(t, 0, 0.5);
    s.floorMove = ease(t); s.sealedA = 1 - 0.75 * ease(t);
    if (t >= 0.5) { s.floor = 1; s.sealed = null; }
  };
  if (kind === 'own') {
    add('Call 2’s commit, installed',
      'Call 2’s commit just published c2, its own root. The command has ended, so the live page is empty. Press Play or Step.',
      0, (s) => { s.branchHead = 'c2'; });
    add('Install: slide c2 under',
      'Install: c2’s root slides under the Notebook as the new Base. It holds exactly what the sealed rows showed: the view does not change.',
      1800, slide);
    add('Install: the floor rises',
      'The floor rises past the sealed page, whose rows leave the view: the new Base already says the same. They are deleted later.',
      1400, floor);
    add('Nothing to forget',
      'The kernel is told nothing: every name and page it caches is still true. Then call 2 unmounts and its Notebook is deleted.',
      900, (s, t) => { s.notices = '0'; s.after = ease(t); });
    return steps;
  }
  add(kind === 'merged' ? 'Agent B’s long call' : 'Suppose B’s job wrote in /',
    kind === 'merged'
      ? 'Agent B’s call is still running: its test job writes tests/out.log on the live page. B’s merged root is built. Press Play or Step.'
      : 'Suppose instead B’s job had created todo.md in / after the seal. B’s merged root is built, as before. Press Play or Step.',
    0, (s) => { s.branchHead = 'c2'; });
  add('Hold and check',
    'Before publishing a merged root, B’s writes pause (reads go on), and every live row is checked against what the merge changed: serial 1, the root /.',
    2000, hold);
  if (kind === 'overlap') {
    add('Refused: LiveConflict',
      '/todo.md is a name in /, which the merge changed, and its row was worked out against the old Base. The commit is refused: LiveConflict.',
      1400, (s, t) => { s.held = 1; s.check = 1; s.ok = false; s.refuse = ease(t); });
    add('Fold back',
      'Nothing is published; the head stays c2. The sealed page folds back under the live page, and B’s next commit takes both and merges again.',
      1800, (s, t) => {
        s.held = 1 - ease(seg(t, 0.6, 1)); s.check = 1; s.ok = false; s.refuse = 1 - ease(seg(t, 0.7, 1)); s.fold = ease(seg(t, 0, 0.7));
        if (t >= 0.7) s.sealed = null;
        s.notices = '0';
      });
    return steps;
  }
  add('No overlap: publish',
    'tests/out.log is a new file in tests/, which the merge left alone. No overlap, so B publishes: head B where head = c2. Writes stay paused.',
    1400, (s, t) => { s.held = 1; s.check = 1; s.ok = true; if (t > 0.5) s.branchHead = 'B'; });
  add('Install: slide the merged root under',
    'Install: the merged root slides in under the Notebook as B’s new Base. The live page stays on top, untouched, and no byte is copied.',
    1800, (s, t) => { s.held = 1; s.ok = true; s.check = 1; s.branchHead = 'B'; slide(s, t); });
  add('Install: the floor rises',
    'The floor rises past the sealed page: its rows leave the view, since the new Base holds them. They are deleted later, a page at a time.',
    1400, (s, t) => { s.held = 1; s.ok = true; s.check = 1; s.branchHead = 'B'; floor(s, t); });
  add('Tell the kernel what to forget',
    'The kernel still caches the old /. It is told to forget exactly three things: /’s attributes and the names src and lib in it.',
    1600, (s, t) => { s.held = 1; s.ok = true; s.check = 1; s.branchHead = 'B'; s.forget = ease(t); s.notices = '3'; });
  add('Writes resume',
    'B’s writes resume. ls / now shows lib where src was, and lib/util.rs holds B’s edit. Everything else the kernel cached is still true.',
    1600, (s, t) => { s.held = 1 - ease(t); s.ok = true; s.check = 1; s.branchHead = 'B'; s.forget = 1; s.notices = '3'; s.after = ease(t); });
  return steps;
}

function stateAt(steps, k, t) {
  const s = fresh();
  for (let j = 0; j <= k; j += 1) {
    steps[j].apply(s, j === k ? t : 1);
    if (steps[j].head) s.head = steps[j].head;
  }
  return s;
}

function draw(stage, s, S) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
  const rect = (x, y, w, h, style, rx = 3) => add(svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }));
  const line = (x1, y1, x2, y2, style) => add(svg('line', { x1, y1, x2, y2, style }));
  const chips = (g, x0, y, list, col) => {
    let x = x0;
    for (const c of list) {
      const w = c.length * 5.8 + 12;
      g.append(svg('rect', { x, y: y - 11, width: w, height: 16, rx: 3, style: `fill: ${mix(col, 22)}; stroke: ${col}; stroke-width: 1` }));
      g.append(svg('text', { x: x + w / 2, y: y + 1, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${INK}` }, c));
      x += w + 4;
    }
  };

  text(10, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  text(W - 6, 18, `head ${s.branchHead}`, `fill: ${TONE}; font-weight: 700`, 'end');
  text(SX, 38, `${S.who}’s view`, `fill: ${MUTED}; font-style: italic`);

  // live page
  rect(SX, LIVE_Y, SW, PAGE_H, `fill: ${mix(ORANGE, 10)}; stroke: ${ORANGE}; stroke-width: 1.6`, 4);
  text(SX + 6, LIVE_Y + 12, 'page 2, live', `fill: ${ORANGE}; font-weight: 700`);
  const lg = add(svg('g'));
  if (S.live.length) chips(lg, SX + 6, LIVE_Y + 27, S.live, ORANGE);
  else text(SX + 6, LIVE_Y + 27, 'empty: the command ended', `fill: ${MUTED}`);
  if (s.held > 0) {
    const g = add(svg('g', { style: `opacity: ${s.held}` }));
    g.append(svg('rect', { x: SX + SW - 58, y: LIVE_Y + 3, width: 54, height: 15, rx: 7, style: `fill: ${TONE_SOFT}; stroke: ${TONE}; stroke-width: 1` }));
    g.append(svg('text', { x: SX + SW - 31, y: LIVE_Y + 14, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${TONE}` }, 'writes ❚❚'));
  }
  // sealed page (folding back, or retiring under the floor)
  if (s.fold > 0 && s.fold < 1) {
    const y = lerp(SEALED_Y, LIVE_Y, s.fold);
    const g = add(svg('g', { style: `opacity: ${1 - s.fold * 0.8}` }));
    g.append(svg('rect', { x: SX, y, width: SW, height: PAGE_H, rx: 4, style: `fill: ${mix(BLUE, 10)}; stroke: ${BLUE}; stroke-width: 1.4; stroke-dasharray: 4 3` }));
    chips(g, SX + 6, y + 21, S.sealed, BLUE);
  } else if (s.fold >= 1) {
    text(SX + 6, SEALED_Y + 18, 'page 1 folded back into page 2', `fill: ${BLUE}; font-style: italic`);
  } else {
    const retired = s.floor >= 1;
    const g = add(svg('g', { style: `opacity: ${s.sealedA}` }));
    g.append(svg('rect', { x: SX, y: SEALED_Y, width: SW, height: PAGE_H, rx: 4, style: retired ? `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 3 2` : `fill: ${mix(BLUE, 10)}; stroke: ${BLUE}; stroke-width: 1.6` }));
    g.append(svg('text', { x: SX + 6, y: SEALED_Y + 12, style: `font-size: 11px; font-weight: 700; fill: ${retired ? MUTED : BLUE}` }, retired ? 'page 1, under the floor' : 'page 1, sealed'));
    chips(g, SX + 6, SEALED_Y + 27, S.sealed, retired ? MUTED : BLUE);
  }
  // the Base: the old one slides out to the left, the new one in from the right
  const clip = add(svg('g'));
  const baseBox = (x, label, style, a) => {
    clip.append(svg('rect', { x, y: BASE_Y, width: SW, height: PAGE_H, rx: 4, style: `${style}; opacity: ${a}` }));
    clip.append(svg('text', { x: x + SW / 2, y: BASE_Y + 21, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${MUTED}; opacity: ${a}` }, label));
  };
  baseBox(SX - 40 * s.slide, `Base: ${S.oldBase}`, `fill: ${SURFACE}; stroke: ${MUTED}; stroke-width: 1.4`, 1 - s.slide);
  if (s.slide > 0) {
    baseBox(lerp(W + 10, SX, s.slide), `Base: ${S.newBase}`, `fill: ${s.flash > 0 ? mix(GREEN, 6 + 20 * s.flash) : SURFACE}; stroke: ${s.flash > 0.3 ? GREEN : MUTED}; stroke-width: 1.6`, 1);
    if (s.slide < 1) text(lerp(W - 10, SX + SW + 4, s.slide), BASE_Y + 19, '◂', `fill: ${TONE}; font-size: 14px; font-weight: 700`);
  }
  // the floor marker, left of the stack
  const fy = lerp(BASE_Y - 4, SEALED_Y - 4, s.floorMove ?? 0);
  add(svg('path', { d: `M 12 ${fy - 6} L 26 ${fy} L 12 ${fy + 6} Z`, style: `fill: ${MUTED}` }));
  text(4, fy - 9, 'floor', `fill: ${MUTED}; font-weight: 700`);

  // the kernel's cache
  text(KX, 38, 'the kernel’s cache', `fill: ${MUTED}; font-style: italic`);
  rect(KX, 46, KW, 112, `fill: ${FIG}; stroke: ${INK}; stroke-width: 1.2; stroke-dasharray: 4 3`, 4);
  S.cache.forEach((c, i) => {
    const y = KROW(i);
    const gone = S.forget.includes(i);
    const f = gone ? s.forget : 0;
    const style = f > 0 ? `fill: ${mix(TONE, 12 * (1 - f))}` : 'fill: none';
    rect(KX + 3, y - 11, KW - 6, 15, style, 2);
    text(KX + 7, y, c, `fill: ${gone && f > 0.5 ? MUTED : INK}; ${gone && f > 0.5 ? 'text-decoration: line-through;' : ''}`);
    if (gone && f > 0) text(KX + KW - 6, y, 'forget', `fill: ${TONE}; font-weight: 700; opacity: ${f}`, 'end');
    else if (s.after > 0 && !gone) text(KX + KW - 6, y, '✓', `fill: ${GREEN}; font-weight: 700; opacity: ${s.after}`, 'end');
  });
  // the check: arrows from live rows to "serial 1"
  if (s.check > 0) {
    const g = add(svg('g', { style: `opacity: ${s.check}` }));
    const col = s.ok === false ? RED : s.ok ? GREEN : TONE;
    g.append(svg('text', { x: SX, y: 178, style: `font-size: 11px; font-weight: 700; fill: ${col}` }, 'changed by the merge: serial 1 ( / )'));
    const verdict = s.ok == null ? 'checking the live rows…' : s.ok ? 'live rows: no overlap ✓' : `live rows: ${S.live[0]} is in / ✗`;
    g.append(svg('text', { x: SX, y: 194, style: `font-size: 11px; fill: ${col}` }, verdict));
  }

  // what ls / shows
  const ly = 220;
  text(10, ly, 'ls /', `fill: ${INK}; font-weight: 700; font-family: ui-monospace, monospace`);
  let x = 44;
  for (const [before, after] of S.ls) {
    const now = s.after >= 0.5 ? after : before;
    const changed = before !== after && s.after >= 0.5;
    const w = now.length * 6 + 12;
    rect(x, ly - 11, w, 16, changed ? `fill: ${mix(GREEN, 22)}; stroke: ${GREEN}; stroke-width: 1.4` : `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`);
    text(x + w / 2, ly + 1, now, `fill: ${INK}; font-weight: ${changed ? 700 : 400}`, 'middle');
    x += w + 4;
  }

  // the refusal
  if (s.refuse > 0) {
    const g = add(svg('g', { style: `opacity: ${s.refuse}` }));
    g.append(svg('rect', { x: 10, y: 234, width: W - 16, height: 32, rx: 4, style: `fill: ${RED}` }));
    g.append(svg('text', { x: W / 2, y: 248, 'text-anchor': 'middle', style: `font-size: 12px; font-weight: 700; fill: ${FIG}` }, 'refused: LiveConflict, /todo.md'));
    g.append(svg('text', { x: W / 2, y: 261, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${FIG}` }, 'nothing published; the head stays c2'));
  }

  // the strip: overlayfs
  const sy = 290;
  line(10, sy - 10, W - 6, sy - 10, `stroke: ${RULE}; stroke-width: 1`);
  text(10, sy + 4, 'overlayfs at the same moment', `fill: ${RED}; font-weight: 700`);
  text(10, sy + 22, 'a lower layer must not change while it is mounted:', `fill: ${INK}`);
  text(10, sy + 38, 'no new Base under a running mount; unmount, mount again', `fill: ${INK}`);
  text(10, sy + 54, 'over a new stack, and drop every cached page and name', `fill: ${INK}`);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A Workspace’s Notebook, a live page over a sealed page, over its Base. After a merged commit, writes pause, the live rows are checked against what the merge changed, the merged root slides in under the Notebook as the new Base, the floor rises past the sealed page, and the kernel is told to forget exactly the cached entries that changed. In the other stories an own root changes nothing, and an overlapping live row refuses the commit.' });
  const stage = svg('g', { style: 'stroke: none' });
  view.append(stage);
  const controls = html('div', 'live-controls');
  const button = (text, parent = controls) => { const b = html('button', null, text); b.type = 'button'; parent.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Story:'));
  const NAMES = { merged: 'Merged root', own: 'Own root', overlap: 'Live overlap' };
  const pick = {};
  for (const kind of Object.keys(NAMES)) pick[kind] = button(NAMES[kind], choice);
  options.append(choice);
  const stats = html('dl', 'live-stats');
  stats.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sPages = stat('floor · sealed · live');
  const sCopied = stat('rows copied');
  const sNotices = stat('kernel notices');
  const sWrites = stat('writes');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let kind = 'merged';
  let steps = storyOf(kind);
  let k = 0;
  let t = 1;
  let mode = 'idle';
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;

  function render() {
    const s = stateAt(steps, k, t);
    draw(stage, s, STORIES[kind]);
    sPages.textContent = `${s.floor} · ${s.sealed ?? '–'} · ${s.live}`;
    sCopied.textContent = '0';
    sNotices.textContent = s.notices;
    sWrites.textContent = s.held > 0.5 ? 'paused' : 'running';
    if (say.textContent !== steps[k].say) say.textContent = steps[k].say;
    step.disabled = k >= steps.length - 1;
    play.textContent = mode === 'playing' ? 'Pause' : 'Play';
    for (const name of Object.keys(pick)) pick[name].setAttribute('aria-pressed', String(name === kind));
  }
  function tick(now) {
    if (!figure.isConnected || !running) return;
    if (mode === 'paused') return;
    t = Math.min(1, t + Math.max(0, now - last) / steps[k].dur);
    last = now;
    render();
    if (t < 1) { frame = requestAnimationFrame(tick); return; }
    running = false;
    settled();
  }
  function settled() {
    if (mode !== 'playing') return;
    if (k >= steps.length - 1) { mode = 'idle'; render(); return; }
    timer = setTimeout(() => go(k + 1), dwell(steps[k].say));
  }
  function go(next) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    k = next;
    if (still.matches || !steps[k].dur) {
      t = 1; running = false; render(); settled(); return;
    }
    t = 0; running = true; last = performance.now();
    render();
    frame = requestAnimationFrame(tick);
  }
  function stop() { mode = 'idle'; running = false; cancelAnimationFrame(frame); clearTimeout(timer); }

  step.addEventListener('click', () => {
    if (mode !== 'idle') mode = 'idle';
    if (running) { cancelAnimationFrame(frame); running = false; }
    if (k < steps.length - 1) go(k + 1); else render();
  });
  play.addEventListener('click', () => {
    if (mode === 'playing') {
      mode = 'paused'; clearTimeout(timer); cancelAnimationFrame(frame); render(); return;
    }
    if (mode === 'paused') {
      mode = 'playing'; render();
      if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else settled();
      return;
    }
    mode = 'playing';
    if (k >= steps.length - 1) { k = 0; t = 1; }
    render();
    if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else timer = setTimeout(() => go(k + 1), k === 0 ? 300 : 900);
  });
  reset.addEventListener('click', () => { stop(); k = 0; t = 1; render(); });
  for (const name of Object.keys(pick)) {
    pick[name].addEventListener('click', () => { stop(); kind = name; steps = storyOf(name); k = 0; t = 1; render(); });
  }

  render();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="install"]')) mount(img);
