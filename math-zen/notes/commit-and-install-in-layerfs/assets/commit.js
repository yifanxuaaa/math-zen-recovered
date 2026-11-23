// The movable version of commit.svg.
//
// The story of the note, seen from the Workspace: the agent asks for a Commit after its
// changes (one line of the 24 MiB src/big.txt, src/ renamed to lib/, build/ and its 100
// files deleted, notes.md created), and a second agent on the same Branch may have
// committed first.
// Across the top stand the parts that take part; each step is a short conversation, who
// asks whom for what and what comes back, written under them. Below: the Notebook's two
// pages and the Base under them, the Branch row in the Store, the Notebook's install
// fields, the roots built, the set of serials a merge changed and what the kernel is told.
//
// Three stories (buttons): the head did not move; the head moved and the merge is clean;
// the head moved and a row the agent wrote during the Commit overlaps what the merge
// changed, so the Commit is refused and folds back.
//
// Colours, shared by the six Overlay pages: the part speaking in the Overlay corner's tone
// (--color-language-ink on --color-language-soft); a dashed dark outline = the part spoken
// to; a solid thick dark outline = read; orange = the live page; blue = the sealed page;
// green = shared, no bytes copied; red = a refusal; the Base grey on the surface colour.
//
// The counts come from the page-counting model in
// math-zen/tools/figures/commit-and-install-in-layerfs.py --model, for a repository of
// 70,000 files (LayerFS's largest test fixture): 104 changed serials of ours; construction
// stores 9 inode-table pages, the root's listing, the 24 MiB file's 5 pages, its 40-byte
// piece and file root, the new file and a filesystem root (19 objects); the merged root
// adds 3 inode-table pages and its filesystem root (4 objects; its other pages are
// byte-identical to pages already stored, so content addressing stores them once); the
// merge changes 2 serials against our candidate, so the kernel gets 2 inode notices.
//
// Nothing moves until Play or Step is pressed; while playing, each step stays up about
// 60 ms per character of its text (at least 3 s). With reduced motion each step appears
// at once. Without JavaScript the plain picture (the last step of "head moved") stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 360;
const H = 412;
const MOVE = 450;
const TONE_SOFT = 'var(--color-language-soft)';
const TONE_INK = 'var(--color-language-ink)';
const ORANGE = 'var(--color-plot-orange)';
const BLUE = 'var(--color-plot-blue)';
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const dwell = (text) => Math.max(3000, 60 * text.length);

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

const ACTORS = ['Notebook', 'Sealer', 'Publisher', 'Store', 'Installer', 'Kernel'];
const [NOTEBOOK, SEALER, PUBLISHER, STORE, INSTALLER, KERNEL] = ACTORS.keys();
const PILL = { y: 6, h: 24, x0: 4, gap: 3 };
PILL.w = (W - 2 * PILL.x0 - PILL.gap * (ACTORS.length - 1)) / ACTORS.length;
const pillX = (j) => PILL.x0 + j * (PILL.w + PILL.gap) + PILL.w / 2;
const TALK_Y = 62;
const TOP = 114;

// One panel state. sealed: what the old page is ('live' before the capture, 'sealed',
// 'retired', 'fold'); live: the row in G+1 (null before the capture); held: mutations
// held; base, head, expects, fields; roots built; changed serials; kernel line.
const START = {
  sealed: 'live', live: null, held: false, base: 'R0', head: 'C1', expects: 'C0', headNote: 'another agent committed C1',
  fields: ['R0', 'G−1', 'none'], roots: [], changed: null, kernel: '', refused: false,
  ours: 0, objects: 0, nChanged: '—', notices: '—',
};

function storyOf(kind) {
  const moved = kind !== 'unchanged';
  const overlap = kind === 'overlap';
  const live = overlap ? 'lib/util.rs (edited again)' : 'lib/todo.txt (new file)';
  const s0 = moved ? { ...START } : { ...START, head: 'C0', headNote: 'nobody else committed' };
  const steps = [];
  const add = (change, talk, say) => {
    const prev = steps.length ? steps[steps.length - 1] : s0;
    steps.push({ ...prev, ...change, talk, say });
  };
  add({}, [], moved
    ? 'The agent changed one line of the 24 MiB src/big.txt, renamed src/ to lib/, deleted build/ and its 100 files and created notes.md. It asks for a Commit. A second agent on the same Branch committed first: the head is C1, not the C0 this Workspace shows. Press Play or Step.'
    : 'The agent changed one line of the 24 MiB src/big.txt, renamed src/ to lib/, deleted build/ and its 100 files and created notes.md. It asks for a Commit; nobody else has committed, so the head is still C0. Press Play or Step.');
  add({ sealed: 'sealed', live: '(empty)', fields: ['R0', 'G−1', 'G'] },
    [[PUBLISHER, SEALER, 'seal the live page'], [SEALER, NOTEBOOK, 'G is sealed, G+1 is live']],
    'Capture: the live page G becomes the sealed page and an empty G+1 opens for the writes that keep coming. It is a flip of two fields; no row is copied (the Capture page explains it).');
  add({ live, ours: 104, objects: 19, roots: ['R'] },
    [[PUBLISHER, NOTEBOOK, 'sealed rows, 1,024 per page'], [PUBLISHER, STORE, 'store 19 new objects: candidate R']],
    `Construction reads only the sealed rows: 104 serials changed (build/ and its 100 files, the root, big.txt, notes.md). They become stored objects: a 40-byte piece and 5 pages for the big file, 9 inode-table pages, the root’s new listing, notes.md, the roots. Meanwhile the agent keeps writing: ${live} lands in G+1, not in this Commit.`);
  add({},
    [[PUBLISHER, STORE, 'what is the Branch head?'], [STORE, PUBLISHER, moved ? 'C1, not the C0 you bound' : 'C0, as you bound']],
    moved
      ? 'The Publisher reads the head. The Workspace was built on C0, but the head is C1: the other agent’s Commit, which edited README.md and src/util.rs. Publishing R over it would lose that work, so R is merged with C1 first.'
      : 'The Publisher reads the head: still C0, the value it expects. No merge is needed; R itself will be published.');
  if (moved) {
    add({ expects: 'C1', roots: ['R', 'Rm'], objects: 27, changed: ['README.md', 'lib/util.rs'], nChanged: '2' },
      [[PUBLISHER, STORE, 'merge by serial: our 104, read on C1'], [STORE, PUBLISHER, 'Rm built on C1, 4 new objects']],
      'A 3-way merge by serial, base C0: it walks only our 104 changed serials and reads each on C1. C1 left all of them as in C0, so each takes our value; nothing conflicts. util.rs keeps its serial, so the other agent’s edit appears at lib/util.rs. Against R, the merged root Rm differs in 2 serials.');
    add({ held: true },
      [[PUBLISHER, NOTEBOOK, 'hold mutations; any live row on these 2 serials?'], [NOTEBOOK, PUBLISHER, overlap ? 'yes: lib/util.rs' : 'no: lib/todo.txt is a new serial']],
      overlap
        ? 'Rows of G+1 were computed against the old Base. Mutations now wait, and the live rows are checked against the 2 changed serials: the agent edited lib/util.rs after the capture, and the merge changed that same serial. Installing Rm under that row would be wrong.'
        : 'Rows of G+1 were computed against the old Base. Mutations now wait (reads go on), and the live rows are checked against the 2 changed serials by binary search: lib/todo.txt is a new serial in lib/, whose listing the merge did not change. No overlap: the hold lasts until the install.');
  }
  if (overlap) {
    add({ held: false, refused: true, sealed: 'fold', live, fields: ['R0', 'G−1', 'none'], headNote: 'nothing published', kernel: 'nothing to send: the view did not change', notices: '0' },
      [[PUBLISHER, NOTEBOOK, 'refused LiveConflict: lib/util.rs; fold G back']],
      'The Commit is refused, LiveConflict naming lib/util.rs, before anything is published: the head stays C1, the hold is released and the sealed page G folds back under G+1 (FOLD, a definite failure). Nothing is lost; the next Commit takes G and G+1 together and decides lib/util.rs by a 3-way text merge.');
    return steps;
  }
  add({ head: moved ? 'C2' : 'C1', headNote: moved ? 'C2: parent C1, merged from C0' : 'C1: parent C0' },
    [[PUBLISHER, STORE, moved ? 'head := C2 where head = C1' : 'head := C1 where head = C0'], [STORE, PUBLISHER, moved ? '1 row: C2 published' : '1 row: C1 published']],
    moved
      ? 'Publish is one transaction in the Store: it inserts the Commit row and sets the Branch head to C2 only where the head is still C1, the value the merge used. One row changes: C2 exists from here on, whether or not the reply arrives.'
      : 'Publish is one transaction in the Store: it inserts the Commit row and sets the head to C1 only where it is still C0. One row changes: C1 exists from here on, whether or not the reply arrives.');
  add({ sealed: 'retired', base: moved ? 'Rm' : 'R', fields: [moved ? 'Rm' : 'R', 'G', 'none'], held: false },
    [[INSTALLER, NOTEBOOK, `base_root := ${moved ? 'Rm' : 'R'}, installed := G, retire G`]],
    moved
      ? 'Install, in one transaction of the Notebook: the Base becomes Rm, the floor rises to G (so the sealed rows leave the view, retired later in pages), captured clears. G+1, with lib/todo.txt, stays on top, untouched. Then the hold is released.'
      : 'Install, in one transaction of the Notebook: the Base becomes R, the floor rises to G and captured clears. R holds exactly what the sealed rows showed, so the view does not change. G+1 stays on top.');
  add({ kernel: moved ? '2 notices: inode README.md, inode lib/util.rs' : 'nothing to send: the view did not change', notices: moved ? '2' : '0' },
    [[INSTALLER, KERNEL, moved ? 'forget inode README.md, forget inode lib/util.rs' : 'nothing to forget']],
    moved
      ? 'The kernel may cache what the Workspace showed. Rm differs from R in 2 serials and in no listing, so the Installer sends 2 inode notices; every other cached name, page and attribute stays. Then the reply goes back: MergeCommitted, head C2.'
      : 'The installed root is the Workspace’s own, so the kernel is told nothing: everything it caches is still true. The reply goes back: Committed, head C1.');
  return steps;
}

function rect(x, y, w, h, style, rx = 3) {
  return svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style });
}
function label(x, y, text, { size = 11, color = 'var(--color-ink)', anchor = 'start', weight = 400 } = {}) {
  return svg('text', { x, y, 'text-anchor': anchor, style: `font-size: ${size}px; fill: ${color}; font-weight: ${weight}` }, text);
}
function wrap(text, max) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur && (cur + ' ' + word).length > max) lines.push(word);
    else lines[lines.length - 1] = cur ? `${cur} ${word}` : word;
  }
  return lines;
}
const PLAIN = 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 1';
const QUIET = 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1';
const THICK = 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 2.4';

function drawState(stage, s) {
  stage.replaceChildren();
  const speaking = new Set(s.talk.map(([from]) => from));
  const spoken = new Set(s.talk.map(([, to]) => to));
  ACTORS.forEach((name, j) => {
    const on = speaking.has(j);
    const asked = !on && spoken.has(j);
    const style = on ? `fill: ${TONE_SOFT}; stroke: ${TONE_INK}; stroke-width: 1.6`
      : asked ? 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 1.8; stroke-dasharray: 4 3'
        : QUIET;
    stage.append(rect(pillX(j) - PILL.w / 2, PILL.y, PILL.w, PILL.h, style, 12));
    stage.append(label(pillX(j), PILL.y + 16, name, { anchor: 'middle', weight: 600, color: on ? TONE_INK : 'var(--color-ink)' }));
  });
  s.talk.forEach(([from, to], m) => {
    const y = 38 + 8 * m;
    const style = `fill: none; stroke: ${TONE_INK}; stroke-width: 1.6${m ? '; stroke-dasharray: 4 3' : ''}`;
    const x1 = pillX(from);
    const x2 = pillX(to);
    const dir = Math.sign(x2 - x1);
    const xa = x1 + dir * 6;
    const xb = x2 - dir * 8;
    stage.append(svg('line', { x1: xa, y1: y, x2: xb, y2: y, style }));
    stage.append(svg('path', { d: `M ${xb - dir * 6} ${y - 4} L ${xb} ${y} L ${xb - dir * 6} ${y + 4}`, style: `fill: none; stroke: ${TONE_INK}; stroke-width: 1.6` }));
  });
  let line = 0;
  s.talk.forEach(([from, to, text]) => {
    const who = `${ACTORS[from]} → ${ACTORS[to]}:`;
    wrap(`${who} ${text}`, 52).forEach((w, j) => {
      const node = label(6, TALK_Y + 15 * line, '', { size: 12 });
      if (j === 0) {
        node.append(svg('tspan', { style: `font-weight: 700; fill: ${TONE_INK}` }, who), document.createTextNode(w.slice(who.length)));
      } else node.textContent = w;
      stage.append(node);
      line += 1;
    });
  });

  // The Notebook: the old page, the live page, the Base under them.
  stage.append(label(6, TOP + 12, 'Notebook', { size: 12, weight: 600 }));
  const changes = ['big.txt: 1 line · src/ → lib/', 'build/ × · notes.md new'];
  if (s.sealed === 'live' || s.sealed === 'sealed') {
    const colour = s.sealed === 'live' ? ORANGE : BLUE;
    stage.append(rect(6, TOP + 20, 168, 50, `fill: var(--color-figure); stroke: ${colour}; stroke-width: 1.8`));
    stage.append(label(12, TOP + 34, s.sealed === 'live' ? 'live page G' : 'sealed page G', { color: colour, weight: 600 }));
    changes.forEach((c, k) => stage.append(label(12, TOP + 49 + 13 * k, c)));
  } else {
    stage.append(rect(6, TOP + 20, 168, 50, 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1; stroke-dasharray: 4 3'));
    stage.append(label(12, TOP + 34, 'sealed page G', { color: 'var(--color-muted)', weight: 600 }));
    stage.append(label(12, TOP + 49, s.sealed === 'retired' ? 'below the floor: retired' : 'folds back under G+1', { color: 'var(--color-muted)' }));
    stage.append(label(12, TOP + 62, s.sealed === 'retired' ? 'in pages (RETIRE)' : 'in pages (FOLD)', { color: 'var(--color-muted)' }));
  }
  if (s.live != null) {
    const hot = s.refused;
    stage.append(rect(6, TOP + 76, 168, 34, `fill: var(--color-figure); stroke: ${ORANGE}; stroke-width: 1.8`));
    stage.append(label(12, TOP + 89, 'live page G+1', { color: ORANGE, weight: 600 }));
    stage.append(label(12, TOP + 103, s.live, { color: hot ? RED : 'var(--color-ink)', weight: hot ? 700 : 400 }));
    if (s.held) {
      // two bars: mutations wait
      stage.append(rect(156, TOP + 81, 3, 10, `fill: ${TONE_INK}; stroke: none`, 0), rect(162, TOP + 81, 3, 10, `fill: ${TONE_INK}; stroke: none`, 0));
      stage.append(label(166, TOP + 103, 'held', { anchor: 'end', color: TONE_INK, size: 10.5, weight: 600 }));
    }
  }
  stage.append(rect(6, TOP + 116, 168, 26, 'fill: var(--color-surface); stroke: var(--color-rule); stroke-width: 1'));
  stage.append(label(12, TOP + 133, `Base = ${s.base}`, { color: 'var(--color-muted)', weight: 600 }));

  // The Store: the Branch row.
  const x = 186;
  stage.append(label(x, TOP + 12, 'Store: Branch row', { size: 12, weight: 600 }));
  stage.append(rect(x, TOP + 20, 168, 50, PLAIN));
  stage.append(label(x + 6, TOP + 36, `head = ${s.head}`, { weight: 700 }));
  stage.append(label(x + 6, TOP + 50, s.headNote, { color: 'var(--color-muted)', size: 10.5 }));
  stage.append(label(x + 6, TOP + 63, `expected head: ${s.expects}`, { color: 'var(--color-muted)', size: 10.5 }));
  // Install fields.
  stage.append(label(x, TOP + 88, 'Install fields', { size: 12, weight: 600 }));
  stage.append(rect(x, TOP + 94, 168, 48, PLAIN));
  ['base_root', 'installed', 'captured'].forEach((name, k) => {
    stage.append(label(x + 6, TOP + 108 + 13 * k, name, { color: 'var(--color-muted)' }));
    stage.append(label(x + 162, TOP + 108 + 13 * k, s.fields[k], { anchor: 'end', weight: 600 }));
  });

  // Roots built.
  const y1 = TOP + 162;
  stage.append(label(6, y1, 'Roots built', { size: 12, weight: 600 }));
  const rootsText = { R: 'R: our candidate', Rm: 'Rm: merged on C1' };
  if (!s.roots.length) stage.append(label(100, y1, 'none yet', { color: 'var(--color-muted)' }));
  s.roots.forEach((r, k) => {
    stage.append(rect(6 + 176 * k, y1 + 6, 168, 22, `fill: var(--color-figure); stroke: ${GREEN}; stroke-width: 1.6`));
    stage.append(label(14 + 176 * k, y1 + 21, rootsText[r]));
  });

  // Serials the merge changed.
  const y2 = y1 + 50;
  stage.append(label(6, y2, 'Serials the merge changed', { size: 12, weight: 600 }));
  if (s.changed == null) stage.append(label(186, y2, 'no merge', { color: 'var(--color-muted)' }));
  else {
    s.changed.forEach((name, k) => {
      const hit = s.refused && name === 'lib/util.rs';
      stage.append(rect(6 + 116 * k, y2 + 6, 108, 22, hit ? `fill: var(--color-figure); stroke: ${RED}; stroke-width: 2.4` : s.held ? THICK : PLAIN));
      stage.append(label(60 + 116 * k, y2 + 21, name, { anchor: 'middle', color: hit ? RED : 'var(--color-ink)', weight: hit ? 700 : 400 }));
    });
  }

  // The kernel.
  const y3 = y2 + 50;
  stage.append(label(6, y3, 'Kernel caches', { size: 12, weight: 600 }));
  const told = s.kernel !== '';
  stage.append(rect(6, y3 + 6, 348, 26, told ? 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 1.4; stroke-dasharray: 4 3' : QUIET));
  stage.append(label(14, y3 + 23, told ? s.kernel : 'not told anything yet', { color: told ? 'var(--color-ink)' : 'var(--color-muted)' }));
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A Commit seen from the Workspace, as parts talking: the Sealer seals the live page; the Publisher builds stored objects from the sealed rows, reads the Branch head, merges by serial when the head moved, checks that no row written since the capture overlaps what the merge changed, and publishes with a compare-and-set on the head; the Installer lays the new Base under the live page and tells the kernel to forget exactly the inodes the merge changed. In the third story the overlap check refuses the Commit and the sealed page folds back.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [color, text, extra] of [[ORANGE, 'live page', ''], [BLUE, 'sealed page', ''], [GREEN, 'root built', ''], ['var(--color-ink)', 'read', 'border-top-width: 3px'], ['var(--color-ink)', 'spoken to', 'border-top-style: dashed'], [RED, 'refused', '']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = `border-color: ${color}; ${extra}`;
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
  choice.append(html('span', null, 'Story:'));
  const NAMES = { unchanged: 'Head unchanged', moved: 'Head moved', overlap: 'Live overlap' };
  const pick = {};
  for (const kind of Object.keys(NAMES)) pick[kind] = button(NAMES[kind], choice);
  options.append(choice);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sOurs = stat('our changed serials');
  const sObjects = stat('objects stored');
  const sChanged = stat('merge changed');
  const sNotices = stat('kernel notices');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let kind = 'moved';
  let states = storyOf(kind);
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;

  const textOf = (s) => s.say + s.talk.map((t) => t[2]).join(' ');
  function draw() {
    const s = states[at];
    drawState(stage, s);
    sOurs.textContent = String(s.ours);
    sObjects.textContent = String(s.objects);
    sChanged.textContent = s.nChanged;
    sNotices.textContent = s.notices;
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= states.length - 1;
    for (const k of Object.keys(pick)) pick[k].setAttribute('aria-pressed', String(k === kind));
  }
  function fadeIn() {
    cancelAnimationFrame(frame);
    if (still.matches) { stage.style.opacity = '1'; return; }
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      const q = Math.min(1, (now - start) / MOVE);
      stage.style.opacity = String(0.35 + 0.65 * (1 - (1 - q) ** 3));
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
    timer = setTimeout(next, dwell(textOf(states[at])));
  }
  function restart() { stop(); cancelAnimationFrame(frame); stage.style.opacity = '1'; at = 0; draw(); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= states.length - 1) at = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, at === 0 ? 300 : dwell(textOf(states[at])));
  });
  reset.addEventListener('click', restart);
  for (const k of Object.keys(pick)) {
    pick[k].addEventListener('click', () => { kind = k; states = storyOf(k); restart(); });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="commit"]')) mount(img);
