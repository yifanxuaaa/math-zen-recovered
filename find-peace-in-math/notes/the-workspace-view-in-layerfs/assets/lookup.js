// The movable version of lookup.svg.
//
// The story of the page: an agent's Workspace in the middle of a Commit. The Commit has
// sealed generation 1 (the blue page); changes made since go to generation 2 (the
// orange, live page); the floor is 0, so the Base under them is the committed snapshot
// the Workspace started from. The agent runs four everyday commands and the picture
// follows each question the kernel asks: across the top the parts that take part, under
// them who asks whom what, then the three layers newest first with the rows and pages
// each step reads.
//
// The rows are the ones the story leaves in the Notebook's two tables, fs_entry (names,
// keyed by parent serial, name, generation) and fs_inode (inodes, keyed by serial,
// generation), in key order. A name row with no serial is a whiteout (×). The Base is
// drawn as the pages a lookup touches: the inode table (70,001 serials, three levels:
// root, branch, leaf, at LayerFS's 50 to 100 rows a leaf and 64 to 127 children a
// branch), directory 1 (/, 20 names, one page) and directory 2 (lib, which the Base
// still calls src: 1,000 names, two levels). Page counts are from the page's figure script,
// math-zen/tools/figures/the-workspace-view-in-layerfs.py --model; the algorithm is
// LayerFS 2.0's (layerfs-workspace operations/kernel_read.rs, mutation/eval.rs,
// workspace/view.rs; layerfs-overlay statements INODE_LOOKUP and NAME_LAYERS).
//
// Colours, shared by the six Overlay pages: the part speaking in the Overlay tone
// (language soft and ink), the part spoken to with a dashed ink outline, a row or page
// read with a solid thick ink outline, the live page orange, the sealed page blue, the
// Base muted on the surface colour, a whiteout dashed with a small ×.
//
// Nothing moves until Play or Step is pressed; Pause stops and Play resumes from the same
// step. While playing, each step stays up about 55 ms per character of its text (at least
// 3 s). With reduced motion each step appears at once, without the fade. Without
// JavaScript the plain picture (the answer to `cat README.md`) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 408;
const MOVE = 420;
const ORANGE = 'var(--color-plot-orange)';
const BLUE = 'var(--color-plot-blue)';
const TONE_SOFT = 'var(--color-language-soft)';
const TONE_INK = 'var(--color-language-ink)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const FIGURE = 'var(--color-figure)';
const SURFACE = 'var(--color-surface)';
const dwell = (text) => Math.max(3000, 55 * text.length);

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

// ---------- the parts and the layers ----------
const ACTORS = ['Kernel', 'Lookup', 'Notebook', 'Base'];
const KERNEL = 0;
const LOOKUP = 1;
const NOTEBOOK = 2;
const BASE = 3;
const PILL = { x0: 6, y: 6, h: 24, gap: 6 };
PILL.w = (W - 2 * PILL.x0 - PILL.gap * (ACTORS.length - 1)) / ACTORS.length;
const pillX = (j) => PILL.x0 + j * (PILL.w + PILL.gap) + PILL.w / 2;
const TALK_Y = 60;

// Lanes, top to bottom: live, sealed, the floor, the Base.
const LANE_X = 4;
const LABEL_W = 52;
const COL = [LANE_X + LABEL_W + 4, LANE_X + LABEL_W + 4 + 136]; // names, inodes
const CHIP = { w: 132, h: 15, gap: 3 };
const LIVE = { y: 112, h: 60 };
const SEALED = { y: 178, h: 112 };
const FLOOR_Y = 298;
const BASEL = { y: 306, h: 98 };
const chipY = (lane, k) => lane.y + 20 + k * (CHIP.h + CHIP.gap);

// The Notebook's rows in the story, in key order. [id, lane, column, row, text, whiteout]
const CHIPS = [
  ['l70', LIVE, 1, 0, '70,002 · file · 2', false],
  ['sBuild', SEALED, 0, 0, '1 · build', true],
  ['sLib', SEALED, 0, 1, '1 · lib → 2', false],
  ['sNew', SEALED, 0, 2, '1 · notes.md → 70,002', false],
  ['sSrc', SEALED, 0, 3, '1 · src', true],
  ['s1', SEALED, 1, 0, '1 · dir · born 0', false],
  ['s9', SEALED, 1, 1, '9 · file · born 0', false],
  ['s70', SEALED, 1, 2, '70,002 · file · born 1', false],
];
// The Base's pages a lookup can touch. [id, x, y, w, text]
const PAGES = [
  ['bRoot', 62, BASEL.y + 22, 70, 'root'],
  ['bBranch', 62, BASEL.y + 46, 70, 'branch'],
  ['bLeaf', 62, BASEL.y + 70, 70, 'leaf'],
  ['bD1', 196, BASEL.y + 34, 136, 'dir 1 (/): 20 names'],
  ['bD2', 196, BASEL.y + 64, 136, 'dir 2 (src): 1,000 names'],
];
const INODE_PATH = ['bRoot', 'bBranch', 'bLeaf'];

// ---------- the four commands ----------
// Each step: talk [[from, to, text]], read (rows and pages read this step), miss
// ({lane: [column, text]} for a seek that finds no row), faded (rows in view but not
// used), and the totals after it: seeks (Notebook statements), pages (Base page visits),
// layers asked, the answer so far.
const CASES = {
  readme: {
    name: 'cat README.md',
    steps: [
      { talk: [], seeks: 0, pages: 0, layers: '—', answer: '—',
        say: 'The agent runs cat README.md, a file it never touched, while its Commit is still running: the Commit sealed generation 1 (blue), and changes made since go to generation 2 (orange). Press Play or Step.' },
      { talk: [[KERNEL, LOOKUP, 'what does directory 1 call README.md?']], seeks: 0, pages: 0, layers: '—', answer: '—',
        say: 'To open the path, the kernel first resolves README.md in /, which it knows as serial 1. It asks LayerFS through FUSE: a LOOKUP of one name in one directory.' },
      { talk: [[LOOKUP, NOTEBOOK, 'newest row of serial 1 above the floor?'], [NOTEBOOK, LOOKUP, 'sealed: a directory, born 0']], read: ['s1'], seeks: 1, pages: 0, layers: 'sealed', answer: '—',
        say: 'First the directory itself. Its newest row is in the sealed page, because the rename, the delete and the new notes.md changed its entry count and time. Born 0 means it came from the Base, so the Base may still hold names in it.' },
      { talk: [[LOOKUP, NOTEBOOK, 'row for (1, README.md) in generations 1–2?'], [NOTEBOOK, LOOKUP, 'none']], read: ['s1'], miss: { live: [0, '1 · README.md: no row'], sealed: [0, '1 · README.md: no row'] }, seeks: 2, pages: 0, layers: 'live, sealed', answer: '—',
        say: 'One seek of the name table answers for both pages: its rows are sorted by parent, name and generation, so the rows of one name sit side by side, and the seek starts at generation 2 and stops above the floor. No row: the Notebook has nothing to say about this name.' },
      { talk: [[LOOKUP, BASE, 'what does directory 1 bind README.md to?'], [BASE, LOOKUP, 'serial 7']], read: [...INODE_PATH, 'bD1'], seeks: 2, pages: 7, layers: 'live, sealed, Base', answer: '—',
        say: 'Now the Base. Directory 1’s row in the inode table (root, branch, leaf: 3 pages) names its directory tree; one page holds all 20 names of /, and README.md is bound to serial 7. Serial 7’s own row takes the same 3 pages again, already in the shared cache: 7 page visits.' },
      { talk: [[LOOKUP, NOTEBOOK, 'newest row of serial 7?'], [NOTEBOOK, LOOKUP, 'none']], read: ['bLeaf'], miss: { live: [1, '7: no row'], sealed: [1, '7: no row'] }, seeks: 3, pages: 7, layers: 'live, sealed, Base', answer: '—',
        say: 'Before answering, the Lookup asks the Notebook for serial 7’s own row: none, so the attributes are the Base’s. Kind, mode and time come from the row the Base already read; the length is asked of the Store once and remembered, with the lengths of up to 128 files listed after it.' },
      { talk: [[LOOKUP, KERNEL, 'serial 7: a file; keep the answer 60 s']], seeks: 3, pages: 7, layers: 'live, sealed, Base', answer: 'serial 7',
        say: 'The answer goes back with a 60-second lifetime: for the next minute the kernel answers this lookup itself, unless LayerFS tells it to forget. Two local layers and the Base were asked, the most any lookup asks, however many Commits came before.' },
      { talk: [[KERNEL, LOOKUP, 'OPEN serial 7 for reading'], [LOOKUP, NOTEBOOK, 'record a descriptor']], miss: { live: [1, '7: no row'], sealed: [1, '7: no row'] }, seeks: 4, pages: 7, layers: 'live, sealed, Base', answer: 'open, 0 bytes copied',
        say: 'cat then opens the file. The Lookup checks that serial 7 still exists (no Notebook row; the Base fact it holds says a file) and records a descriptor in the Workspace’s memory in the same job. Nothing is copied and no byte is read: the bytes come from the Base when cat reads them.' },
    ],
  },
  big: {
    name: 'stat lib/big.txt',
    steps: [
      { talk: [], seeks: 0, pages: 0, layers: '—', answer: '—',
        say: 'The agent runs stat on lib/big.txt, the large file whose middle line it changed before the Commit started; lib is the directory it renamed from src. Press Play or Step.' },
      { talk: [[KERNEL, LOOKUP, 'what does directory 1 call lib?']], seeks: 0, pages: 0, layers: '—', answer: '—',
        say: 'The kernel resolves the path one name at a time, starting with lib in /.' },
      { talk: [[LOOKUP, NOTEBOOK, 'serial 1, then (1, lib)?'], [NOTEBOOK, LOOKUP, 'sealed: lib → serial 2']], read: ['s1', 'sLib'], seeks: 2, pages: 0, layers: 'sealed', answer: '—',
        say: 'Two seeks: the directory’s row, then the name’s. The rename wrote a row in the sealed page binding lib to serial 2, the directory the Base still calls src (and a whiteout over src). A row decides, so the Base is not asked about the name.' },
      { talk: [[LOOKUP, NOTEBOOK, 'newest row of serial 2?'], [NOTEBOOK, LOOKUP, 'none']], read: [...INODE_PATH], miss: { live: [1, '2: no row'], sealed: [1, '2: no row'] }, seeks: 3, pages: 3, layers: 'live, sealed, Base', answer: 'lib = serial 2',
        say: 'Serial 2 has no row of its own: a rename writes the two names and the parent’s row, never the moved directory’s. So its attributes come from its row in the Base, 3 inode-table pages. Its link count needs its number of subdirectories, which the Base counts once by listing it and then remembers (not drawn).' },
      { talk: [[KERNEL, LOOKUP, 'what does directory 2 call big.txt?'], [LOOKUP, NOTEBOOK, '(2, big.txt) in generations 1–2?']], miss: { live: [0, '2 · big.txt: no row'], sealed: [0, '2 · big.txt: no row'] }, seeks: 5, pages: 3, layers: 'live, sealed', answer: 'lib = serial 2',
        say: 'Inside lib, names are looked up under serial 2, not under the word lib. Directory 2 came from the Base, and neither page has a row for its own serial or for big.txt: two seeks, two misses.' },
      { talk: [[LOOKUP, BASE, 'what does directory 2 bind big.txt to?'], [BASE, LOOKUP, 'serial 9']], read: [...INODE_PATH, 'bD2'], seeks: 5, pages: 11, layers: 'live, sealed, Base', answer: 'lib = serial 2',
        say: 'The Base finds big.txt in serial 2’s tree, the tree it stored as src: renaming a directory moves none of its children. 3 inode-table pages for directory 2, 2 pages of its 1,000-name tree, and 3 for serial 9’s row.' },
      { talk: [[LOOKUP, NOTEBOOK, 'newest row of serial 9?'], [NOTEBOOK, LOOKUP, 'sealed: its new mtime and size']], read: ['s9'], seeks: 6, pages: 11, layers: 'live, sealed, Base', answer: 'serial 9, new mtime',
        say: 'The edit left a row for serial 9 in the sealed page, and it wins over the Base’s row: stat shows the new time and size, read from one row. No byte of the file is touched, though nearly all of them still live in the Base.' },
    ],
  },
  build: {
    name: 'ls build',
    steps: [
      { talk: [], seeks: 0, pages: 0, layers: '—', answer: '—',
        say: 'The agent runs ls build, the directory it deleted. The Base still holds build/ with everything in it. Press Play or Step.' },
      { talk: [[KERNEL, LOOKUP, 'what does directory 1 call build?']], seeks: 0, pages: 0, layers: '—', answer: '—',
        say: 'The kernel asks for the name build in /.' },
      { talk: [[LOOKUP, NOTEBOOK, 'serial 1, then (1, build)?'], [NOTEBOOK, LOOKUP, 'sealed: a whiteout']], read: ['s1', 'sBuild'], seeks: 2, pages: 0, layers: 'live, sealed', answer: '—',
        say: 'The name has a row, but it binds no serial: a whiteout, written when the agent deleted build/ because the Base still has the name. A row decides, even an empty one, so the Base is never asked.' },
      { talk: [[LOOKUP, KERNEL, 'no such name; keep that 60 s']], read: ['sBuild'], seeks: 2, pages: 0, layers: 'live, sealed', answer: 'ENOENT',
        say: 'The kernel gets “no such file” and remembers the missing name for 60 seconds, until something creates it through the mount. Two seeks, no Base page, and nothing under build/ is ever looked at.' },
    ],
  },
  fresh: {
    name: 'stat notes.md',
    steps: [
      { talk: [], seeks: 0, pages: 0, layers: '—', answer: '—',
        say: 'The agent runs stat on notes.md, the file it created at the top of the repository before the Commit and appended to after the Commit started. Press Play or Step.' },
      { talk: [[KERNEL, LOOKUP, 'what does directory 1 call notes.md?']], seeks: 0, pages: 0, layers: '—', answer: '—',
        say: 'The kernel asks for notes.md in /, serial 1.' },
      { talk: [[LOOKUP, NOTEBOOK, 'serial 1, then (1, notes.md)?'], [NOTEBOOK, LOOKUP, 'sealed: notes.md → 70,002']], read: ['s1', 'sNew'], seeks: 2, pages: 0, layers: 'sealed', answer: '—',
        say: 'The name was bound when the file was created, before the seal, so its row is in the sealed page: serial 70,002, a fresh serial that no Base has used.' },
      { talk: [[LOOKUP, NOTEBOOK, 'newest row of serial 70,002?'], [NOTEBOOK, LOOKUP, 'live: written after the seal']], read: ['l70'], faded: ['s70'], seeks: 3, pages: 0, layers: 'live, sealed', answer: '—',
        say: 'Two rows of serial 70,002 are in view: the sealed one from before the Commit and a live one from the append. The seek starts at the live generation and takes the first row it meets, so the live row wins. The sealed row (faded) is what the Commit is storing.' },
      { talk: [[LOOKUP, KERNEL, 'serial 70,002: a file, its live size']], read: ['l70'], faded: ['s70'], seeks: 3, pages: 0, layers: 'live, sealed', answer: 'serial 70,002',
        say: 'The Base was never asked, and could not have answered: the file was born in generation 1, above the floor, so no Base holds it until this Commit is installed. Three seeks, all in the Notebook.' },
    ],
  },
};

// ---------- drawing ----------
function wrap(text, max) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur && (cur + ' ' + word).length > max) lines.push(word);
    else lines[lines.length - 1] = cur ? `${cur} ${word}` : word;
  }
  return lines;
}
function label(x, y, text, { size = 11.5, color = INK, anchor = 'start', weight = 400, opacity = 1 } = {}) {
  return svg('text', { x, y, 'text-anchor': anchor, style: `font-size: ${size}px; fill: ${color}; font-weight: ${weight}; opacity: ${opacity}` }, text);
}
function box(x, y, w, h, { fill = FIGURE, stroke = RULE, width = 1, dash = '', rx = 3, opacity = 1 } = {}) {
  return svg('rect', { x, y, width: w, height: h, rx, style: `fill: ${fill}; stroke: ${stroke}; stroke-width: ${width}; opacity: ${opacity}${dash ? `; stroke-dasharray: ${dash}` : ''}` });
}
const NAMES = { [KERNEL]: 'Kernel', [LOOKUP]: 'Lookup', [NOTEBOOK]: 'Notebook', [BASE]: 'Base' };

function drawStep(stage, step) {
  stage.replaceChildren();
  const read = new Set(step.read ?? []);
  const faded = new Set(step.faded ?? []);
  // the parts
  const speaking = new Set(step.talk.map(([from]) => from));
  const spoken = new Set(step.talk.map(([, to]) => to));
  ACTORS.forEach((name, j) => {
    const on = speaking.has(j);
    const asked = !on && spoken.has(j);
    stage.append(box(pillX(j) - PILL.w / 2, PILL.y, PILL.w, PILL.h, {
      rx: 12,
      fill: on ? TONE_SOFT : FIGURE,
      stroke: on ? TONE_INK : asked ? INK : RULE,
      width: on ? 1.6 : asked ? 1.6 : 1,
      dash: asked ? '4 3' : '',
    }));
    stage.append(label(pillX(j), PILL.y + 16, name, { anchor: 'middle', weight: 600, size: 12, color: on ? TONE_INK : INK }));
  });
  // the messages: an arrow each, then the words
  step.talk.forEach(([from, to], m) => {
    const y = 37 + 7 * m;
    const dir = Math.sign(pillX(to) - pillX(from));
    const xa = pillX(from) + dir * 8;
    const xb = pillX(to) - dir * 10;
    const style = `fill: none; stroke: ${TONE_INK}; stroke-width: 1.5${m ? '; stroke-dasharray: 4 3' : ''}`;
    stage.append(svg('line', { x1: xa, y1: y, x2: xb, y2: y, style }));
    stage.append(svg('path', { d: `M ${xb - dir * 5} ${y - 3.5} L ${xb} ${y} L ${xb - dir * 5} ${y + 3.5}`, style: `fill: none; stroke: ${TONE_INK}; stroke-width: 1.5` }));
  });
  let line = 0;
  for (const [from, to, text] of step.talk) {
    const who = `${NAMES[from]} → ${NAMES[to]}:`;
    wrap(`${who} ${text}`, 52).forEach((w, j) => {
      const node = label(4, TALK_Y + 14 * line, '', { size: 11.5 });
      if (j === 0) {
        node.append(svg('tspan', { style: `font-weight: 700; fill: ${TONE_INK}` }, who), document.createTextNode(w.slice(who.length)));
      } else node.textContent = w;
      stage.append(node);
      line += 1;
    });
  }
  // the lanes
  const lane = (L, title, sub, tint, edge) => {
    stage.append(box(LANE_X, L.y, W - 2 * LANE_X, L.h, { fill: tint, stroke: edge, width: 1.2, rx: 5 }));
    stage.append(label(LANE_X + 6, L.y + 15, title, { weight: 700, color: edge === RULE ? MUTED : edge, size: 11.5 }));
    sub.forEach((s, k) => stage.append(label(LANE_X + 6, L.y + 29 + 12 * k, s, { color: MUTED, size: 10.5 })));
  };
  lane(LIVE, 'live', ['gen 2'], `color-mix(in oklab, ${ORANGE} 9%, ${FIGURE})`, ORANGE);
  lane(SEALED, 'sealed', ['gen 1'], `color-mix(in oklab, ${BLUE} 8%, ${FIGURE})`, BLUE);
  lane(BASEL, 'Base', ['snapshot', 'read-only'], SURFACE, RULE);
  for (const [L, c] of [[LIVE, 0], [LIVE, 1], [SEALED, 0], [SEALED, 1]]) {
    stage.append(label(COL[c], L.y + 13, c === 0 ? 'names (fs_entry)' : 'inodes (fs_inode)', { color: MUTED, size: 10.5 }));
  }
  stage.append(label(COL[0], chipY(LIVE, 0) + 11, 'none since the seal', { color: MUTED, size: 10.5, opacity: 0.8 }));
  // the floor
  stage.append(svg('line', { x1: LANE_X, y1: FLOOR_Y, x2: W - LANE_X, y2: FLOOR_Y, style: `stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 6 4` }));
  const floorText = label(W / 2, FLOOR_Y + 4, 'floor: installed 0 (rows at or below it are never read)', { anchor: 'middle', color: MUTED, size: 10.5 });
  floorText.style.cssText += `; paint-order: stroke; stroke: ${FIGURE}; stroke-width: 5px; stroke-linejoin: round`;
  stage.append(floorText);
  // the Notebook's rows
  for (const [id, L, c, k, text, whiteout] of CHIPS) {
    const x = COL[c];
    const y = chipY(L, k);
    const edge = L === LIVE ? ORANGE : BLUE;
    const isRead = read.has(id);
    const isFaded = faded.has(id);
    stage.append(box(x, y, CHIP.w, CHIP.h, {
      fill: FIGURE,
      stroke: isRead ? INK : whiteout ? MUTED : edge,
      width: isRead ? 2.4 : 1,
      dash: whiteout && !isRead ? '3 2' : '',
      opacity: isFaded ? 0.45 : 1,
    }));
    stage.append(label(x + 5, y + 11, text, { size: 10.5, opacity: isFaded ? 0.45 : 1, color: whiteout ? MUTED : INK }));
    if (whiteout) stage.append(label(x + CHIP.w - 8, y + 11.5, '×', { size: 12, anchor: 'middle', color: MUTED, weight: 700 }));
  }
  // seeks that found no row
  for (const [which, [c, text]] of Object.entries(step.miss ?? {})) {
    const L = which === 'live' ? LIVE : SEALED;
    const x = COL[c];
    const y = which === 'live' ? chipY(LIVE, 1) : chipY(SEALED, 4);
    stage.append(box(x, y, CHIP.w, CHIP.h, { fill: FIGURE, stroke: INK, width: 1.4, dash: '2 2' }));
    stage.append(label(x + 5, y + 11, text, { size: 10.5, color: INK, weight: 600 }));
  }
  // the Base's pages
  stage.append(label(62, BASEL.y + 14, 'inode table · 70,001', { color: MUTED, size: 10.5 }));
  stage.append(label(196, BASEL.y + 14, 'directory trees', { color: MUTED, size: 10.5 }));
  for (const [a, b] of [['bRoot', 'bBranch'], ['bBranch', 'bLeaf']]) {
    const pa = PAGES.find((p) => p[0] === a);
    stage.append(svg('line', { x1: pa[1] + pa[3] / 2, y1: pa[2] + 16, x2: pa[1] + pa[3] / 2, y2: pa[2] + 24, style: `stroke: ${MUTED}; stroke-width: 1` }));
  }
  for (const [id, x, y, w, text] of PAGES) {
    const isRead = read.has(id);
    stage.append(box(x, y, w, 16, { fill: FIGURE, stroke: isRead ? INK : RULE, width: isRead ? 2.4 : 1 }));
    stage.append(label(x + w / 2, y + 12, text, { anchor: 'middle', size: 10.5, color: isRead ? INK : MUTED }));
  }
  // the leaf names the directory tree: a thin link when both are read
  for (const d of ['bD1', 'bD2']) {
    if (read.has('bLeaf') && read.has(d)) {
      const leaf = PAGES.find((p) => p[0] === 'bLeaf');
      const page = PAGES.find((p) => p[0] === d);
      stage.append(svg('path', { d: `M ${leaf[1] + leaf[3]} ${leaf[2] + 8} C ${leaf[1] + leaf[3] + 30} ${leaf[2] + 8}, ${page[1] - 30} ${page[2] + 8}, ${page[1]} ${page[2] + 8}`, style: `fill: none; stroke: ${INK}; stroke-width: 1.4` }));
    }
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A lookup in an agent’s Workspace while its Commit runs: the kernel asks the Lookup for a name; the Lookup asks the Notebook for the directory’s row and the name’s row in the live and sealed pages, one seek each; only when no row decides does it ask the Base, which reads three inode-table pages, the directory’s pages and three more for the file’s row. A whiteout or a fresh file is answered from the Notebook alone.' });
  const stage = svg('g');
  view.append(stage);
  const key = html('ul', 'live-key');
  for (const [color, text, extra] of [[ORANGE, 'live page', ''], [BLUE, 'sealed page', ''], [RULE, 'Base', ''], [INK, 'read', 'border-top-width: 3px'], [MUTED, 'whiteout', 'border-top-style: dashed']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = `border-color: ${color}; ${extra}`;
    item.append(swatch, text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text, parent = controls) => { const b = html('button', null, text); b.type = 'button'; parent.append(b); return b; };
  const play = button('Play');
  const stepButton = button('Step');
  const reset = button('Reset');
  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Command:'));
  const pick = {};
  for (const id of Object.keys(CASES)) pick[id] = button(CASES[id].name, choice);
  options.append(choice);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sSeeks = stat('Notebook seeks');
  const sPages = stat('Base page visits');
  const sLayers = stat('layers asked');
  const sAnswer = stat('answer');
  for (const dd of [sLayers, sAnswer]) dd.style.fontSize = '0.95rem';
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 'readme';
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;
  const steps = () => CASES[current].steps;
  const textOf = (s) => s.say + s.talk.map((t) => t[2]).join(' ');

  function draw() {
    const s = steps()[at];
    drawStep(stage, s);
    sSeeks.textContent = String(s.seeks);
    sPages.textContent = String(s.pages);
    sLayers.textContent = s.layers;
    sAnswer.textContent = s.answer;
    if (say.textContent !== s.say) say.textContent = s.say;
    stepButton.disabled = at >= steps().length - 1;
    for (const id of Object.keys(pick)) pick[id].setAttribute('aria-pressed', String(id === current));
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
    if (at >= steps().length - 1) return false;
    at += 1;
    draw();
    fadeIn();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= steps().length - 1) { stop(); draw(); return; }
    timer = setTimeout(next, dwell(textOf(steps()[at])));
  }
  function restart() { stop(); cancelAnimationFrame(frame); stage.style.opacity = '1'; at = 0; draw(); }

  stepButton.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= steps().length - 1) at = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, at === 0 ? 300 : dwell(textOf(steps()[at])));
  });
  reset.addEventListener('click', restart);
  for (const id of Object.keys(pick)) {
    pick[id].addEventListener('click', () => { current = id; restart(); });
  }
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="lookup"]')) mount(img);
