// The movable version of scenario.svg.
//
// The shared story of the six Overlay chapters, played on both systems side by side.
// Agent A, in its own mount of a repository of 70,000 files, changes 40 bytes in the
// middle of the 24 MiB src/big.txt, renames src/ (1,000 files) to lib/, deletes build/
// (100 files) and creates notes.md; then it takes a snapshot to commit, while agent B, on
// the same Branch, has committed a change to README.md and one line of src/util.rs first.
//
// Left (or above, on a phone): overlayfs, with its upper directory, a snapshot band (an
// archive of the upper directory, as a container engine makes one) and its lower
// directory. Right (or below): LayerFS, with the Notebook's live page, its sealed page and
// the Base. Each band lists what it holds as small chips.
//
// Colours, shared by the six Overlay chapters: red = overlayfs's copies; orange = rows of
// the live page; blue = rows of the sealed page; green = shared, nothing copied (the
// merged change of agent B); a dashed grey chip with × = a whiteout; the Base and the
// lower directory are grey on the surface colour.
//
// Every number comes from the model in
// math-zen/tools/figures/layerfs-overlay-and-overlayfs.py (--model): overlayfs as its
// kernel documentation describes it, and the Notebook rows LayerFS 2.0 (8676948f10)
// writes for each step. The choice under the picture switches overlayfs between its
// default (a rename of a lower directory fails with EXDEV and mv copies the tree) and
// redirect_dir=on (the directory alone is copied up). Either way the snapshot holds every
// file under lib/: an image layer is a tar archive of paths, and lib/'s paths are new.
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 45 ms per character of its text (at least 3.5 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture (the last step)
// stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 312;
const MOVE = 450;
const BANDS = [[30, 106], [144, 60], [212, 64]];
const dwell = (text) => Math.max(3500, 45 * text.length);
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
const RED = 'var(--color-plot-red)';
const ORANGE = 'var(--color-plot-orange)';
const BLUE = 'var(--color-plot-blue)';
const GREEN = 'var(--color-plot-green)';
const STYLE = {
  lower: { fill: 'var(--color-surface)', stroke: 'var(--color-rule)', ink: 'var(--color-muted)' },
  copy: { fill: mix(RED, 16), stroke: RED, ink: 'var(--color-ink)' },
  new: { fill: 'var(--color-figure)', stroke: 'var(--color-ink)', ink: 'var(--color-ink)' },
  white: { fill: 'var(--color-figure)', stroke: 'var(--color-muted)', ink: 'var(--color-muted)', dash: '3 2' },
  live: { fill: mix(ORANGE, 18), stroke: ORANGE, ink: 'var(--color-ink)' },
  sealed: { fill: mix(BLUE, 16), stroke: BLUE, ink: 'var(--color-ink)' },
  shared: { fill: mix(GREEN, 16), stroke: GREEN, ink: 'var(--color-ink)' },
  ghost: { fill: 'var(--color-figure)', stroke: 'var(--color-rule)', ink: 'var(--color-muted)', dash: '3 2' },
};

// The model's numbers (layerfs-overlay-and-overlayfs.py --model).
const BIG = 25165824;          // src/big.txt, 24 MiB
const SRC = 29257728;          // src/: big.txt and 999 files of 4,096 B
const OVERLAY = {
  default: { copied: [0, BIG, BIG + SRC, BIG + SRC, BIG + SRC], created: [0, 2, 2004, 2106, 2107], snapshot: 29261824 },
  redirect: { copied: [0, BIG, BIG, BIG, BIG], created: [0, 2, 3, 105, 106], snapshot: 29261824 },
};
const ROWS = [0, 2, 5, 207, 210]; // Notebook rows after each change
const CELL_ROW = '1,269 B';        // 1,128 data bytes + 141 mask bytes
const LOWER = [['src/ 1,000 files', 'lower'], ['build/ 100 files', 'lower'], ['README.md', 'lower']];

function statesOf(mode) {
  const o = OVERLAY[mode];
  const red = mode === 'redirect';
  // overlayfs's upper directory after each change
  const up = [
    [['empty', 'ghost']],
    [['src/', 'new'], ['big.txt 24 MiB copy', 'copy']],
  ];
  up[2] = red
    ? [['lib/ → redirect to /src', 'new'], ['big.txt 24 MiB copy', 'copy'], ['× src', 'white']]
    : [['lib/ 1,000 copies, big.txt too', 'copy'], ['× src', 'white']];
  up[3] = [...up[2], ['× build', 'white']];
  up[4] = [...up[3], ['notes.md', 'new']];
  // LayerFS's live page after each change
  const live = [
    [['empty', 'ghost']],
    [['big.txt inode row', 'live'], [`cell row ${CELL_ROW}`, 'live']],
  ];
  live[2] = [...live[1], ['× src', 'white'], ['lib → serial of src', 'live'], ['/ inode row', 'live']];
  live[3] = [...live[2], ['100 × in build/', 'white'], ['101 inode rows', 'live'], ['× build', 'white']];
  live[4] = [...live[3], ['notes.md: 2 rows', 'live'], ['cell row 4,096 B', 'live']];
  const sealedChips = [['big.txt 1,269 B', 'sealed'], ['src → lib', 'sealed'], ['101 ×', 'sealed'], ['notes.md 4,096 B', 'sealed'], ['210 rows', 'sealed']];
  const base = LOWER.map(([t]) => [t, 'lower']);
  const snapEmpty = [['none', 'ghost']];
  const total = o.copied[4] + o.snapshot;
  const s = (k, extra = {}) => ({
    ov: { upper: up[k], snap: snapEmpty, lower: LOWER, copied: o.copied[k], created: o.created[k] },
    lf: { live: live[k], sealed: [['none', 'ghost']], base, rows: ROWS[k], sealedRows: 0 },
    ...extra,
  });
  const st = [];
  st.push({ ...s(0),
    ovSay: ['Mounted: an empty upper dir over the', 'repository as the lower dir.'],
    lfSay: ['Mounted: an empty Notebook over the', 'committed repository as the Base.'],
    say: 'Two agents share one repository of 70,000 files: src/ holds 1,000 of them, among them big.txt, 24 MiB; build/ holds 100. Agent A does the same four things on each system, then commits. Press Play or Step.' });
  st.push({ ...s(1),
    ovSay: ['Open for write → copy-up: the whole', '24 MiB file is copied, then 40 B change.'],
    lfSay: ['The write stores only its own bytes:', `one 4 KiB cell row, trimmed: ${CELL_ROW}.`],
    say: `Agent A changes one line, 40 bytes, in the middle of src/big.txt, writing in place. overlayfs copies the file up before the first write: all ${fmt(BIG)} bytes, and its parent directory. LayerFS writes the 40 bytes into one cell row of the Notebook, ${CELL_ROW} with its mask of written bytes, and one row for the file’s new size and time; every other byte still comes from the Base.` });
  st.push({ ...s(2),
    ovSay: red ? ['redirect_dir: the directory alone is', 'copied up, pointing back at /src.'] : ['rename(2) fails with EXDEV, so mv copies', 'all 1,000 files, big.txt again, to lib/.'],
    lfSay: ['Two names change: src hidden, lib bound', 'to the same serial. Nothing under it.'],
    say: red
      ? 'Agent A renames src/ to lib/. With redirect_dir=on, overlayfs renames the copied-up directory and records where its contents came from: cheap, but the lower may then not change even while unmounted. LayerFS writes two name rows and one row for the parent; the directory keeps its serial, so everything under it is found as before.'
      : `Agent A renames src/ to lib/. By default overlayfs cannot rename a lower directory: rename(2) answers EXDEV, as if lib/ were on another disk, and mv falls back to copying the tree, ${fmt(SRC)} bytes in 1,000 files, the copy of big.txt among them, and deleting src/ name by name. LayerFS writes two name rows and one row for the parent; the directory keeps its serial, so everything under it is found as before.` });
  st.push({ ...s(3),
    ovSay: ['100 whiteouts, then one: removing build/', 'folds them into a whiteout for build.'],
    lfSay: ['One whiteout row per removed name, as', 'in overlayfs: a tree costs its names.'],
    say: 'rm -rf build/ removes each file, then the directory. Both systems answer each removal with a whiteout, a mark that hides a name the layer below still has: overlayfs folds its 100 into one when build/ itself goes, LayerFS keeps its rows until the commit. Here the two cost about the same.' });
  st.push({ ...s(4),
    ovSay: ['A new file is written in the upper dir.', 'Nothing is copied: the same cost.'],
    lfSay: ['A name row, an inode row and one', 'whole cell row of 4,096 B.'],
    say: 'Agent A creates notes.md, 4 KiB. Both systems just write it: overlayfs as a file in the upper directory, LayerFS as a name row, an inode row and one full cell row.' });
  st.push({ ...s(4),
    ov: { ...s(4).ov, snap: [['container paused', 'copy'], [`${fmt(o.snapshot)} B archived`, 'copy']], copied: total },
    lf: { ...s(4).lf, live: [['empty: writes go on here', 'ghost']], sealed: sealedChips, rows: 0, sealedRows: 210 },
    ovSay: ['No snapshot of its own: the engine pauses', 'the container and archives the upper dir.'],
    lfSay: ['Capture: the live page is sealed in place.', '0 rows copied; writes go on meanwhile.'],
    say: `Agent A commits. overlayfs has no snapshot: Docker pauses the container by default and archives the upper directory as a tar of paths, ${fmt(o.snapshot)} bytes, every file under lib/ among them, big.txt whole. LayerFS seals the live page where it is: a generation number moves, no row is copied, and new writes go into a fresh live page while the Commit reads the sealed one.` });
  st.push({ ...st[5],
    ov: { ...st[5].ov, lower: [...LOWER, ['B’s commit', 'ghost']] },
    lf: { ...st[5].lf, base: [...base, ['B: README.md, src/util.rs', 'shared']] },
    ovSay: ['Agent B committed in its own upper dir.', 'Nothing merges the two.'],
    lfSay: ['The head moved. 3-way merge by serial:', 'B’s files are not A’s, no conflict.'],
    say: 'Agent B, in another Workspace on the same Branch, committed first: README.md and one line of src/util.rs. LayerFS’s Commit finds that the Branch head moved and merges three trees, the old Base, A’s and B’s, file by file, each file known by its serial: A touched neither file, so nothing conflicts, and B’s util.rs lands in lib/ because A’s rename moved its directory, not its files. overlayfs has no head and no merge; B’s changes are files in B’s own upper directory.' });
  st.push({ ...st[6],
    lf: { ...st[6].lf, sealed: [['installed, retiring', 'ghost']], sealedRows: 0,
      base: [['lib/ (was src/)', 'lower'], ['lib/big.txt +40 B', 'lower'], ['notes.md', 'lower'], ['README.md by B', 'shared'], ['lib/util.rs by B', 'shared']] },
    ovSay: ['The lower may not change while mounted:', 'to see B’s work, unmount and remount.'],
    lfSay: ['Installed: the merge is the new Base. The kernel', 'forgets 2 files: README.md and lib/util.rs.'],
    say: `LayerFS publishes the merged commit and lays it under the Notebook as the new Base; the kernel is told to forget only README.md and lib/util.rs, the two files that changed under agent A. overlayfs cannot slide a new lower under a live mount. In all, overlayfs copied ${fmt(total)} bytes; LayerFS copied none.` });
  return st;
}

function chips(stage, y0, items) {
  let x = 10;
  let y = y0;
  for (const [text, look] of items) {
    const L = STYLE[look];
    const w = 6.4 * text.length + 12;
    if (x + w > W - 10 && x > 10) { x = 10; y += 22; }
    stage.append(svg('rect', { x, y, width: w, height: 18, rx: 4, style: `fill: ${L.fill}; stroke: ${L.stroke}; stroke-width: 1.4${L.dash ? `; stroke-dasharray: ${L.dash}` : ''}` }));
    stage.append(svg('text', { x: x + w / 2, y: y + 13, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${L.ink}` }, text));
    x += w + 4;
  }
}

function drawPanel(stage, title, colour, names, bands, say) {
  stage.replaceChildren();
  stage.append(svg('text', { x: 10, y: 20, style: `font-size: 13px; font-weight: 700; fill: ${colour}` }, title));
  BANDS.forEach(([top], j) => {
    stage.append(svg('text', { x: 10, y: top + 12, style: 'font-size: 11px; fill: var(--color-muted)' }, names[j]));
    stage.append(svg('line', { x1: 10, y1: top + 16, x2: W - 10, y2: top + 16, style: 'stroke: var(--color-rule); stroke-width: 1' }));
    chips(stage, top + 20, bands[j]);
  });
  say.forEach((line, j) => stage.append(svg('text', { x: 10, y: 290 + 15 * j, style: 'font-size: 11.5px; fill: var(--color-ink)' }, line)));
}

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const views = html('div', 'live-views');
  const make = (label) => {
    const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label });
    const stage = svg('g');
    view.append(stage);
    views.append(view);
    return stage;
  };
  const ovStage = make('overlayfs during the story: the upper directory, a snapshot band and the lower directory, with what each holds after the current step.');
  const lfStage = make('LayerFS during the story: the Notebook’s live page, its sealed page and the Base, with what each holds after the current step.');

  const key = html('ul', 'live-key');
  for (const [look, text] of [['copy', 'copied (overlayfs)'], ['live', 'live page row'], ['sealed', 'sealed row'], ['shared', 'merged, shared'], ['white', 'whiteout ×'], ['lower', 'lower dir / Base']]) {
    const item = html('li');
    const swatch = html('i');
    const L = STYLE[look];
    swatch.style.cssText = `height: 9px; border: 1.4px ${L.dash ? 'dashed' : 'solid'} ${L.stroke}; background: ${L.fill}`;
    item.append(swatch, text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text, parent = controls) => { const b = html('button', null, text); b.type = 'button'; parent.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'overlayfs:'));
  const pick = { default: button('default', choice), redirect: button('redirect_dir=on', choice) };
  options.append(choice);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sOvCopied = stat('overlayfs: bytes copied');
  const sOvMade = stat('overlayfs: upper entries made');
  const sLfCopied = stat('LayerFS: bytes copied');
  const sLfRows = stat('LayerFS: rows live / sealed');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(views, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'default';
  let states = statesOf(mode);
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;

  function draw() {
    const s = states[at];
    drawPanel(ovStage, 'overlayfs', RED, ['upper dir: this mount’s own', 'snapshot', 'lower dir: frozen while mounted'], [s.ov.upper, s.ov.snap, s.ov.lower], s.ovSay);
    drawPanel(lfStage, 'LayerFS', 'var(--color-language-ink)', ['Notebook: live page', 'Notebook: sealed page', 'Base: committed, read-only, shared'], [s.lf.live, s.lf.sealed, s.lf.base], s.lfSay);
    sOvCopied.textContent = fmt(s.ov.copied);
    sOvMade.textContent = fmt(s.ov.created);
    sLfCopied.textContent = '0';
    sLfRows.textContent = `${fmt(s.lf.rows)} / ${fmt(s.lf.sealedRows)}`;
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= states.length - 1;
    for (const m of Object.keys(pick)) pick[m].setAttribute('aria-pressed', String(m === mode));
  }
  function fadeIn() {
    cancelAnimationFrame(frame);
    if (still.matches) { ovStage.style.opacity = '1'; lfStage.style.opacity = '1'; return; }
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      const q = Math.min(1, (now - start) / MOVE);
      const v = String(0.35 + 0.65 * (1 - (1 - q) ** 3));
      ovStage.style.opacity = v;
      lfStage.style.opacity = v;
      if (q < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  function advance() {
    if (at >= states.length - 1) return false;
    at += 1;
    draw();
    fadeIn();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= states.length - 1) { stop(); draw(); return; }
    timer = setTimeout(next, dwell(states[at].say));
  }
  function restart() { stop(); cancelAnimationFrame(frame); ovStage.style.opacity = '1'; lfStage.style.opacity = '1'; at = 0; draw(); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= states.length - 1) at = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, at === 0 ? 300 : dwell(states[at].say));
  });
  reset.addEventListener('click', restart);
  for (const m of Object.keys(pick)) {
    // switching keeps the step, so the two variants can be compared at the same place
    pick[m].addEventListener('click', () => { mode = m; states = statesOf(m); draw(); });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="scenario"]')) mount(img);
