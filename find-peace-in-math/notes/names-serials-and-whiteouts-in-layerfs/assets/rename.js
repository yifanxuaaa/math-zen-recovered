// The movable version of rename.svg.
//
// The story of the note: the agent runs `mv src lib`, and src/ holds files and a
// subdirectory. Three runs of the same command, chosen with the buttons:
//   LayerFS                  two name rows and the parent's row; nothing under lib/ moves;
//                            then a lookup under lib/ and a move of lib/ into itself,
//                            refused by the cycle check;
//   overlayfs                rename(2) fails with EXDEV, and mv copies every file, then
//                            removes the old tree (whiteouts while it empties);
//   overlayfs, redirect_dir  src/ itself is copied up (not its contents), marked with a
//                            redirect xattr, moved, and a whiteout hides the old name.
// Across the top stand the parts that take part; each step is a short conversation. Below,
// left: the directory tree as the agent sees it; right: what was written (the Notebook's
// live page for LayerFS, the upper directory for overlayfs).
//
// Colours, shared by the six Overlay chapters: the part speaking is in the Overlay tone
// (language ink on language soft); a dashed dark outline = the part spoken to; a solid,
// thick dark outline = a read; orange = a row in the live page (dashed while built); green
// = shared, untouched, no byte copied; red = overlayfs's copies and the refusal; a dashed
// muted outline with a small x = a whiteout.
//
// Serials are illustrative (root 1, src 7, files from 12); the row counts are the model's
// (math-zen/tools/figures/names-serials-and-whiteouts-in-layerfs.py --model), which copies
// LayerFS 2.0's rename (layerfs-workspace/src/operations/namespace/rename.rs) and the
// overlay's name rows (layerfs-overlay/src/namespace). overlayfs follows
// Documentation/filesystems/overlayfs.rst.
//
// Nothing moves until Play or Step is pressed; while playing, each step stays up about
// 60 ms per character of its text (at least 3 s). With reduced motion each step appears at
// once. Without JavaScript the plain picture (LayerFS, its last rename step) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 290;
const MOVE = 450;
const TONE_SOFT = 'var(--color-language-soft)';
const TONE_INK = 'var(--color-language-ink)';
const ORANGE = 'var(--color-plot-orange)';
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

// The tree, one row per name. `id` names the row for the states below.
const TREE = [
  { id: 'root', label: '/', serial: 1, depth: 0 },
  { id: 'build', label: 'build/', serial: 8, depth: 1 },
  { id: 'src', label: 'src/', serial: 7, depth: 1 },
  { id: 'main', label: 'main.rs', serial: 12, depth: 2 },
  { id: 'parse', label: 'parse.rs', serial: 13, depth: 2 },
  { id: 'net', label: 'net/', serial: 14, depth: 2 },
  { id: 'http', label: 'http.rs', serial: 15, depth: 3 },
  { id: 'tcp', label: 'tcp.rs', serial: 16, depth: 3 },
];
const UNDER = ['main', 'parse', 'net', 'http', 'tcp'];
const all = (look) => Object.fromEntries(UNDER.map((id) => [id, look]));

// A state: talk [[from, to, text]], tree {id: look}, moved (the src row shows lib/ and a
// whiteout of src beside it), panel [[text, look]], stats, say.
const SYSTEMS = {
  layerfs: {
    name: 'LayerFS',
    actors: ['Kernel', 'Lookup', 'Writer', 'Notebook'],
    panel: 'live page of the Notebook',
    stats: ['rows written', 'rows under lib/', 'files copied', 'serials kept'],
    states: [
      { talk: [], tree: {}, panel: [], stats: [0, 0, 0, '—'],
        say: 'The agent runs mv src lib. The story’s src/ holds 1,000 files; the picture draws four, two of them in a subdirectory. What does the rename cost? Press Play or Step.' },
      { talk: [[0, 1, 'RENAME in 1: "src" → "lib"']], tree: {}, panel: [], stats: [0, 0, 0, '—'],
        say: 'The kernel names directories by serial, the number each file keeps for life: the root is serial 1. It asks to rename the name "src" in directory 1 to "lib" in directory 1.' },
      { talk: [[1, 3, 'rows for (1, "src") and (1, "lib")?'], [3, 1, 'none: the Base decides']],
        tree: { root: 'read', src: 'read' }, panel: [], stats: [0, 0, 0, '—'],
        say: 'The Lookup asks the Notebook for the rows keyed (1, "src") and (1, "lib"): one index seek each. There are none, so the Base decides: it binds src to serial 7, a directory, and has no lib. Same parent, so no cycle check is needed.' },
      { talk: [[1, 2, '7 moves from "src" to "lib" in 1'], [2, 3, 'one job: 2 names, 1 directory row']],
        tree: { root: 'read', src: 'read' },
        panel: [['(1, "src")  whiteout, inh. 1', 'built-white'], ['(1, "lib")  → 7, inh. 0', 'built'], ['inode 1: 7 entries, 4 subdirs', 'built']],
        stats: [0, 0, 0, '—'],
        say: 'The Writer computes the final rows. "src" becomes a whiteout, a row with no serial, because the Base below still binds it ("inherited" 1). "lib" binds 7. The root keeps 7 names and 4 subdirectories; only its time changes. Nothing is written for serial 7 or anything under it.' },
      { talk: [[3, 2, 'stored in one transaction']], tree: { src: 'live', ...all('shared') }, moved: true, gone: true,
        panel: [['(1, "src")  whiteout, inh. 1', 'white'], ['(1, "lib")  → 7, inh. 0', 'live'], ['inode 1: 7 entries, 4 subdirs', 'live']],
        stats: [3, 0, 0, '5 of 5'],
        say: 'Three rows, one transaction, one reply. lib/ is serial 7, the same directory: its files keep their serials and their bytes (green), and no row names them. With 1,000 files or 25,000 under src/, the rename still writes these three rows.' },
      { talk: [[0, 1, 'LOOKUP "lib" in 1, then "net" in 7'], [1, 3, 'rows for (1, "lib") and (7, "net")?']],
        tree: { src: 'read', net: 'read', main: 'shared', parse: 'shared', http: 'shared', tcp: 'shared' }, moved: true, gone: true,
        panel: [['(1, "src")  whiteout, inh. 1', 'white'], ['(1, "lib")  → 7, inh. 0', 'read'], ['inode 1: 7 entries, 4 subdirs', 'live']],
        stats: [3, 0, 0, '5 of 5'],
        say: 'Later, ls lib/net. (1, "lib") is the live row: serial 7. (7, "net") has no row, so the Base answers from directory 7, unchanged: serial 14. A name points at a serial, never at a path, so nothing below a moved directory needs rewriting.' },
      { talk: [[0, 1, 'RENAME "lib" in 1 → "old" in 14'], [1, 1, '14 is in "net" of 7, 7 in "lib" of 1: 7 is the one moving']],
        tree: { root: 'read', src: 'refused', net: 'read', main: 'shared', parse: 'shared', http: 'shared', tcp: 'shared' }, moved: true, gone: true,
        panel: [['(1, "src")  whiteout, inh. 1', 'white'], ['(1, "lib")  → 7, inh. 0', 'live'], ['inode 1: 7 entries, 4 subdirs', 'live']],
        stats: [3, 0, 0, '5 of 5'], refused: true,
        say: 'A move of lib/ into its own subdirectory, lib/net/old, must be refused. The Lookup walks up from the destination, one link per level (at most 256), checking each against the current rows. It meets 7, the directory being moved: EINVAL, nothing written. No subtree is ever walked.' },
    ],
  },
  exdev: {
    name: 'overlayfs',
    actors: ['mv', 'overlayfs', 'upper', 'lower'],
    panel: 'upper directory',
    stats: ['files copied', 'whiteouts made', 'whiteouts left', 'st_ino kept'],
    states: [
      { talk: [], tree: {}, panel: [], stats: [0, 0, 0, '—'],
        say: 'The same mv src lib on overlayfs with its default options. src/ is in the lower layer, read-only. Press Play or Step.' },
      { talk: [[0, 1, 'rename("src", "lib")'], [1, 0, 'EXDEV']], tree: { src: 'refused' }, panel: [], stats: [0, 0, 0, '—'],
        say: 'rename(2) of a lower or merged directory fails with EXDEV, the error for a move across filesystems: redirect_dir is off by default. mv takes that as "copy, then delete".' },
      { talk: [[0, 2, 'mkdir lib; copy every file of src/']], tree: all('copied'), moved: 'copy',
        panel: [['lib/', 'copied'], ['lib/main.rs  (copy)', 'copied'], ['lib/parse.rs  (copy)', 'copied'], ['lib/net/http.rs  (copy)', 'copied'], ['lib/net/tcp.rs  (copy)', 'copied']],
        stats: [4, 0, 0, '0 of 5'],
        say: 'mv makes lib/ and lib/net/ in the upper directory and copies the files into them, every byte: the four drawn here, all 1,000 in the story. The copies are new files with new inode numbers.' },
      { talk: [[0, 1, 'unlink each file of src/'], [1, 2, 'copy up src/ and src/net/, whiteout each name']], tree: all('copied'), moved: 'copy',
        panel: [['lib/ … 4 copies', 'copied'], ['src/  (copied up)', 'plain'], ['src/main.rs, parse.rs', 'white'], ['src/net/  (copied up)', 'plain'], ['src/net/http.rs, tcp.rs', 'white']],
        stats: [4, 4, 4, '0 of 5'],
        say: 'Then mv removes the old tree. Each lower file needs a whiteout in an upper copy of its directory, so overlayfs copies up src/ and src/net/ (the directories, not their files) and makes four whiteouts.' },
      { talk: [[0, 1, 'rmdir src/net, rmdir src'], [1, 3, 'read the merged list: empty?']], tree: all('copied'), moved: 'copy', gone: true,
        panel: [['lib/ … 4 copies', 'copied'], ['src  whiteout', 'white']],
        stats: [4, 6, 1, '0 of 5'],
        say: 'Each rmdir reads its directory’s merged listing, lower names and upper whiteouts, to prove it empty, deletes the whiteouts and leaves one in the parent. In the end one whiteout hides src, and lib/ is a full copy: the cost grows with every file and byte of src/.' },
    ],
  },
  redirect: {
    name: 'overlayfs, redirect_dir',
    actors: ['mv', 'overlayfs', 'upper', 'lower'],
    panel: 'upper directory',
    stats: ['files copied', 'dirs copied up', 'whiteouts left', 'st_ino kept'],
    states: [
      { talk: [], tree: {}, panel: [], stats: [0, 0, 0, '—'],
        say: 'overlayfs mounted with redirect_dir=on. Press Play or Step.' },
      { talk: [[0, 1, 'rename("src", "lib")'], [1, 2, 'copy up src/ itself, not its contents']], tree: { src: 'read' },
        panel: [['src/  (copied up, empty)', 'copied']], stats: [0, 1, 0, '—'],
        say: 'The rename is allowed. overlayfs first copies up the directory src/ (its metadata, not the files in it) into the upper directory.' },
      { talk: [[1, 2, 'xattr redirect = "/src"; move to lib; whiteout src']], tree: all('shared'), moved: true, gone: true,
        panel: [['lib/  redirect → /src', 'copied'], ['src  whiteout', 'white']], stats: [0, 1, 1, '5 of 5'],
        say: 'It sets the xattr trusted.overlay.redirect to "/src", the old path from the overlay’s root, moves the upper copy to lib, and a whiteout hides the lower src. No file is copied: as cheap in files as LayerFS.' },
      { talk: [[0, 1, 'lookup lib/net'], [1, 3, 'lib redirects: find "net" in /src']], tree: { src: 'read', net: 'read', main: 'shared', parse: 'shared', http: 'shared', tcp: 'shared' }, moved: true, gone: true,
        panel: [['lib/  redirect → /src', 'read'], ['src  whiteout', 'white']], stats: [0, 1, 1, '5 of 5'],
        say: 'Lookups under lib/ follow the redirect into the lower layers, so the directory now lives in two places, joined by a path. A file under it that is opened for writing is still copied up whole first (chapter 4).' },
    ],
  },
};

const LOOK = {
  plain: { fill: 'var(--color-figure)', stroke: 'var(--color-muted)', width: 1 },
  read: { fill: 'var(--color-figure)', stroke: 'var(--color-ink)', width: 2.6 },
  live: { fill: `color-mix(in oklab, ${ORANGE} 22%, var(--color-figure))`, stroke: ORANGE, width: 1.8 },
  built: { fill: 'var(--color-figure)', stroke: ORANGE, width: 1.8, dash: '4 3' },
  'built-white': { fill: 'var(--color-figure)', stroke: ORANGE, width: 1.8, dash: '4 3' },
  white: { fill: 'var(--color-figure)', stroke: 'var(--color-muted)', width: 1.2, dash: '4 3' },
  shared: { fill: 'var(--color-figure)', stroke: GREEN, width: 1.6 },
  copied: { fill: `color-mix(in oklab, ${RED} 14%, var(--color-figure))`, stroke: RED, width: 1.6 },
  refused: { fill: 'var(--color-figure)', stroke: RED, width: 2.2, dash: '4 2' },
};
function rect(x, y, w, h, look, rx = 3) {
  const L = LOOK[look];
  return svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style: `fill: ${L.fill}; stroke: ${L.stroke}; stroke-width: ${L.width}${L.dash ? `; stroke-dasharray: ${L.dash}` : ''}` });
}
function label(x, y, text, { size = 12, color = 'var(--color-ink)', anchor = 'start', weight = 400 } = {}) {
  return svg('text', { x, y, 'text-anchor': anchor, style: `font-size: ${size}px; fill: ${color}; font-weight: ${weight}` }, text);
}
function cross(x, y, s = 3.5) {
  return svg('path', { d: `M ${x - s} ${y - s} L ${x + s} ${y + s} M ${x + s} ${y - s} L ${x - s} ${y + s}`, style: 'fill: none; stroke: var(--color-muted); stroke-width: 1.3' });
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

const PILL = { y: 6, h: 24, x0: 4, gap: 4 };
const TALK_Y = 62;
const TREE_Y = 118;
const ROW = 19;
const PANEL_X = 132;

function drawState(stage, sys, s) {
  stage.replaceChildren();
  const n = sys.actors.length;
  const pw = (W - PILL.x0 * 2 - PILL.gap * (n - 1)) / n;
  const px = (j) => PILL.x0 + j * (pw + PILL.gap) + pw / 2;
  const speaking = new Set(s.talk.map(([from]) => from));
  const spoken = new Set(s.talk.map(([, to]) => to));
  sys.actors.forEach((name, j) => {
    const on = speaking.has(j);
    const asked = !on && spoken.has(j);
    const style = on ? `fill: ${TONE_SOFT}; stroke: ${TONE_INK}; stroke-width: 1.6`
      : asked ? 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 1.8; stroke-dasharray: 4 3'
        : 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1';
    stage.append(svg('rect', { x: px(j) - pw / 2, y: PILL.y, width: pw, height: PILL.h, rx: 12, style }));
    stage.append(label(px(j), PILL.y + 16, name, { anchor: 'middle', weight: 600, color: on ? TONE_INK : 'var(--color-ink)' }));
  });
  s.talk.forEach(([from, to], m) => {
    const y = 38 + 8 * m;
    const x1 = px(from);
    const x2 = px(to);
    const style = `fill: none; stroke: ${TONE_INK}; stroke-width: 1.6${m ? '; stroke-dasharray: 4 3' : ''}`;
    if (from === to) {
      stage.append(svg('path', { d: `M ${x1 - 12} ${PILL.y + PILL.h} C ${x1 - 18} ${y + 8}, ${x1 + 18} ${y + 8}, ${x1 + 12} ${PILL.y + PILL.h + 1}`, style }));
      return;
    }
    const dir = Math.sign(x2 - x1);
    const xb = x2 - dir * 8;
    stage.append(svg('line', { x1: x1 + dir * 6, y1: y, x2: xb, y2: y, style }));
    stage.append(svg('path', { d: `M ${xb - dir * 6} ${y - 4} L ${xb} ${y} L ${xb - dir * 6} ${y + 4}`, style: `fill: none; stroke: ${TONE_INK}; stroke-width: 1.6` }));
  });
  let line = 0;
  s.talk.forEach(([from, to, text]) => {
    const who = from === to ? `${sys.actors[from]}:` : `${sys.actors[from]} → ${sys.actors[to]}:`;
    wrap(`${who} ${text}`, 52).forEach((w, j) => {
      const node = label(6, TALK_Y + 14 * line, '');
      if (j === 0) {
        node.append(svg('tspan', { style: `font-weight: 700; fill: ${TONE_INK}` }, who), document.createTextNode(w.slice(who.length)));
      } else node.textContent = w;
      stage.append(node);
      line += 1;
    });
  });
  // the tree
  stage.append(label(6, TREE_Y - 6, 'the view', { size: 11.5, color: 'var(--color-muted)' }));
  const edges = svg('g');
  stage.append(edges);
  const rowY = (k) => TREE_Y + k * ROW;
  TREE.forEach((row, k) => {
    const x = 6 + row.depth * 14;
    let text = row.label;
    let serial = row.serial;
    let look = s.tree[row.id] ?? 'plain';
    if (row.id === 'src' && s.moved) text = 'lib/';
    if (s.moved === 'copy' && row.id === 'src') { look = 'copied'; serial = 'new'; }
    if (s.moved === 'copy' && UNDER.includes(row.id)) serial = 'new';
    const w = 14 + 6.6 * text.length + 6.6 * String(serial).length;
    if (row.depth > 0) {
      const px0 = 6 + (row.depth - 1) * 14 + 7;
      edges.append(svg('path', { d: `M ${px0} ${rowY(k) - ROW + 17} V ${rowY(k) + 8} H ${x}`, style: 'fill: none; stroke: var(--color-rule); stroke-width: 1' }));
    }
    stage.append(rect(x, rowY(k), w, 16, look));
    stage.append(label(x + 4, rowY(k) + 12, text, { size: 11.5 }));
    stage.append(label(x + w - 4, rowY(k) + 12, String(serial), { size: 10.5, anchor: 'end', color: 'var(--color-muted)' }));
    if (row.id === 'src' && s.gone) {
      const wx = x + w + 6;
      stage.append(rect(wx, rowY(k), 40, 16, 'white'));
      stage.append(label(wx + 4, rowY(k) + 12, 'src', { size: 11.5, color: 'var(--color-muted)' }));
      stage.append(cross(wx + 32, rowY(k) + 8, 3));
    } else if (row.id === 'src' && s.moved) {
      // the copy is made, but src/ and its files are still there, in the lower layer
      const wx = x + w + 6;
      stage.append(rect(wx, rowY(k), 46, 16, 'plain'));
      stage.append(label(wx + 4, rowY(k) + 12, 'src/', { size: 11.5 }));
      stage.append(label(wx + 42, rowY(k) + 12, '7', { size: 10.5, anchor: 'end', color: 'var(--color-muted)' }));
    }
  });
  if (s.refused) {
    stage.append(label(6, rowY(TREE.length) + 10, 'refused: EINVAL, nothing written', { size: 11.5, color: RED, weight: 600 }));
  }
  // what was written
  stage.append(label(PANEL_X, TREE_Y - 6, sys.panel, { size: 11.5, color: 'var(--color-muted)' }));
  if (!s.panel.length) stage.append(label(PANEL_X, TREE_Y + 12, 'nothing yet', { size: 11.5, color: 'var(--color-muted)' }));
  s.panel.forEach(([text, look], k) => {
    const y = TREE_Y + k * 22;
    stage.append(rect(PANEL_X, y, W - PANEL_X - 4, 18, look));
    stage.append(label(PANEL_X + 5, y + 13, text, { size: 10.8 }));
    if (look === 'white' || look === 'built-white') stage.append(cross(W - 14, y + 9, 3));
  });
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'mv src lib in three runs. LayerFS writes two name rows and the root row and nothing under the directory, which keeps its serial; a later lookup under lib reads the unchanged Base, and a move of lib into itself is refused by walking up from the destination. overlayfs fails with EXDEV by default, so mv copies every file and leaves whiteouts; with redirect_dir it copies up only the directory, sets a redirect xattr and leaves one whiteout.' });
  const stage = svg('g');
  view.append(stage);
  const key = html('ul', 'live-key');
  for (const [color, text, extra] of [['var(--color-ink)', 'read', 'border-top-width: 3px'], [ORANGE, 'live row', ''], [ORANGE, 'built, not yet stored', 'border-top-style: dashed'], [GREEN, 'shared, untouched', ''], ['var(--color-muted)', 'whiteout', 'border-top-style: dashed'], [RED, 'overlayfs copy, or refused', '']]) {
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
  choice.append(html('span', null, 'Run on:'));
  const pick = {};
  for (const k of Object.keys(SYSTEMS)) pick[k] = button(SYSTEMS[k].name, choice);
  options.append(choice);
  const stats = html('dl', 'live-stats live-stats-four');
  const values = [];
  const names = [];
  for (let j = 0; j < 4; j += 1) {
    const row = html('div');
    const dt = html('dt');
    const dd = html('dd');
    row.append(dt, dd);
    stats.append(row);
    names.push(dt);
    values.push(dd);
  }
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let sys = 'layerfs';
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;
  const states = () => SYSTEMS[sys].states;
  const textOf = (s) => s.say + s.talk.map((t) => t[2]).join(' ');

  function draw() {
    const s = states()[at];
    drawState(stage, SYSTEMS[sys], s);
    SYSTEMS[sys].stats.forEach((name, j) => {
      names[j].textContent = name;
      const v = s.stats[j];
      values[j].textContent = typeof v === 'number' ? v.toLocaleString('en-US') : String(v);
    });
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= states().length - 1;
    for (const k of Object.keys(pick)) pick[k].setAttribute('aria-pressed', String(k === sys));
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
    if (at >= states().length - 1) return false;
    at += 1;
    draw();
    fadeIn();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= states().length - 1) { stop(); draw(); return; }
    timer = setTimeout(next, dwell(textOf(states()[at])));
  }
  function restart() { stop(); cancelAnimationFrame(frame); stage.style.opacity = '1'; at = 0; draw(); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= states().length - 1) at = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, at === 0 ? 300 : dwell(textOf(states()[at])));
  });
  reset.addEventListener('click', restart);
  for (const k of Object.keys(pick)) pick[k].addEventListener('click', () => { sys = k; restart(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="rename"]')) mount(img);
