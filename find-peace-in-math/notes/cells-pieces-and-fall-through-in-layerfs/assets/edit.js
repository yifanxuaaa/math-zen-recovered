// The movable version of edit.svg.
//
// The story of the page: an agent changes one line, 40 bytes at byte 9,000,000, in the
// middle of big.txt, a 24 MiB file (the shared story of the six Overlay chapters). Two ways the change can reach LayerFS:
//   "Write the line"   the tool writes only the 40 bytes where they are (pwrite);
//   "Rewrite the file" the tool opens the file with O_TRUNC and writes all of it again,
//                      192 kernel writes of 128 KiB (the FUSE max_write).
// Across the top stand the parts that take part; each step is a short conversation, who
// asks whom for what and what comes back. Below: the whole file, the 32 KiB slot around
// the line (8 cells of 4 KiB), the cell that holds it, the Notebook's rows for the file,
// and the bytes stored against overlayfs's copy-up.
//
// Colours, shared by the six Overlay pages: orange = the live page's rows (cells and
// dense runs); green = a piece, bytes named in committed content, none copied; grey on
// the surface = the Base; red = overlayfs; the part speaking has the Overlay tone and
// the part spoken to a dashed outline; a solid ink outline is a read.
//
// Every number comes from the model in
// math-zen/tools/figures/cells-pieces-and-fall-through-in-layerfs.py --model, which copies
// LayerFS 2.0's payload code (8676948f10) and checks every composed read against a plain
// byte array. Chunks of the committed file are drawn at exactly 19,418 bytes (the mean of
// LayerFS's 8 MiB test file), so chunk edges are illustrative; cells, slots, masks and the
// statements are the code's.
//
// Nothing moves until Play or Step is pressed; Pause stops and Play resumes from there.
// While playing, a step stays up about 60 ms per character of its text (at least 3 s).
// With reduced motion each step appears at once. Without JavaScript the plain picture
// (the last step of "Write the line") stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 410;
const MOVE = 450;
const ORANGE = 'var(--color-plot-orange)';
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const TONE_SOFT = 'var(--color-language-soft)';
const TONE_INK = 'var(--color-language-ink)';
const BASE_FILL = 'var(--color-surface)';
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
const fmt = (n) => n.toLocaleString('en-US');

const F = 25165824;          // 24 MiB
const AT = 9000000;          // the line
const CELL = 4096;
const SLOT = 8978432;        // slot 274: cells 2,192 to 2,199
const CELL_AT = 8998912;     // cell 2,197
const WIN = [8912896, 9043968]; // the 128 KiB read window that holds the line

const ACTORS = ['Kernel', 'Writer', 'Notebook', 'Lookup', 'Base'];
const [KERNEL, WRITER, NOTEBOOK, LOOKUP, BASE] = [0, 1, 2, 3, 4];

// A view: the file's size, its local regions [from, to, kind] (kind: 'cell', 'run',
// 'piece'), whether the Base still shows through below the cutoff, the cell detail,
// the rows, the window read, the stats.
const INODE = (size, cutoff, epoch, height) => `fs_inode: size ${fmt(size)} · cutoff ${fmt(cutoff)} · epoch ${epoch} · height ${height}`;
const LINE_MODE = {
  name: 'Write the line',
  states: [
    { talk: [], size: F, cutoff: F, regions: [], rows: [], stored: 0, named: 0, read: null, cell: 'base',
      say: 'An agent changes one line, 40 bytes at byte 9,000,000, in the middle of big.txt, a 24 MiB file. Here its tool writes only those 40 bytes. Press Play or Step.' },
    { talk: [[KERNEL, WRITER, 'write 40 B at byte 9,000,000'], [WRITER, NOTEBOOK, 'a first row for this file: size and cutoff 25,165,824']],
      size: F, cutoff: F, regions: [], rows: [INODE(F, F, 0, 0)], stored: 0, named: 0, read: null, cell: 'base',
      say: 'The file has no row yet in this Workspace’s live page, so the Writer starts one. Its cutoff is the length of the view below, the Base’s 25,165,824 bytes: any byte under it that this layer does not hold falls through to the Base.' },
    { talk: [[WRITER, NOTEBOOK, 'who holds cell 2,197 (byte 8,998,912)?'], [NOTEBOOK, WRITER, 'no row']],
      size: F, cutoff: F, regions: [], rows: [INODE(F, F, 0, 0)], stored: 0, named: 0, read: null, cell: 'look',
      say: 'The 40 bytes sit 1,088 bytes into cell 2,197, so they cover part of one cell. A part-cell write is one point read: the last row at or before the cell inside its 32 KiB slot. None holds it.' },
    { talk: [[WRITER, NOTEBOOK, 'put cell 2,197: 1,128 B and a 141 B mask']],
      size: F, cutoff: F, regions: [[CELL_AT, CELL_AT + CELL, 'cell']], rows: [INODE(F, F, 0, 0), 'fs_data cell 2,197: 1,128 B + mask 141 B (bits 1,088–1,127)'],
      stored: 1269, named: 0, read: null, cell: 'masked', bars: true,
      say: 'The Writer fills an empty 4 KiB cell, marks the 40 bytes in a mask of one bit per byte, and trims the row after its last written byte: 1,128 bytes and a 141-byte mask. Bytes 0 to 1,087 are stored as zeros with their bits clear. One row, two statements; overlayfs would first copy all 25,165,824 bytes up.' },
    { talk: [[KERNEL, LOOKUP, 'read 128 KiB at 8,912,896'], [LOOKUP, NOTEBOOK, 'this file’s rows in the window?']],
      size: F, cutoff: F, regions: [[CELL_AT, CELL_AT + CELL, 'cell']], rows: [INODE(F, F, 0, 0), 'fs_data cell 2,197: 1,128 B + mask 141 B (bits 1,088–1,127)'],
      stored: 1269, named: 0, read: 'local', cell: 'masked', bars: true,
      say: 'A read of the 128 KiB window around the line. The Lookup reads the file’s layers (one here) and, with one range query, the rows in the window: one. Its mask decides 40 bytes. The other 131,032 bytes are below the cutoff and decided by no row, so they are marked as inherited.' },
    { talk: [[LOOKUP, BASE, 'bytes 8,912,896–9,043,968, one range'], [BASE, LOOKUP, '131,072 B']],
      size: F, cutoff: F, regions: [[CELL_AT, CELL_AT + CELL, 'cell']], rows: [INODE(F, F, 0, 0), 'fs_data cell 2,197: 1,128 B + mask 141 B (bits 1,088–1,127)'],
      stored: 1269, named: 0, read: 'base', baseRead: 131072, cell: 'masked', bars: true,
      say: 'The inherited bytes come from the Base in one range that spans them all, however scattered: 131,072 bytes read, 131,032 used, the 40 written ones kept. The Base is shared by every Workspace on the Branch and never changes under them.' },
  ],
};
const PIECE1 = (to) => `fs_data_ref 0–${fmt(to)} → committed bytes from 0`;
const REWRITE_MODE = {
  name: 'Rewrite the file',
  states: [
    { talk: [], size: F, cutoff: F, regions: [], rows: [], stored: 0, named: 0, read: null, cell: 'base',
      say: 'The same one-line change, saved the way many tools save: open the file with O_TRUNC, then write all 24 MiB again, 128 KiB at a time. Press Play or Step.' },
    { talk: [[KERNEL, WRITER, 'set the size to 0'], [WRITER, NOTEBOOK, 'shrink to 0: step 1 (boundary 0, epoch 1), cutoff 0']],
      size: 0, cutoff: 0, regions: [], rows: [INODE(0, 0, 1, 1), 'fs_truncate step 1: boundary 0 · epoch 1'], stored: 0, named: 0, read: null, cell: 'gone',
      say: 'Truncating to 0 is a shrink: one step row on the staircase, the epoch raised to 1, and the cutoff lowered to 0. Nothing below falls through any more, and no byte is visited: the payload work is one statement, whatever the file held.' },
    { talk: [[KERNEL, WRITER, 'write 1 of 192: bytes 0–131,072'], [WRITER, BASE, 'are these your chunks? → #1–#6 are; #7 runs on']],
      size: 0, cutoff: 0, regions: [], rows: [INODE(0, 0, 1, 1), 'fs_truncate step 1: boundary 0 · epoch 1'], stored: 0, named: 0, read: null, cell: 'gone',
      say: 'Before the write reaches the Notebook, the Writer compares its bytes with the file’s own committed chunks (it reads the Base’s list of chunks, not their bytes). Chunks #1 to #6 lie wholly inside and match; #7 crosses the end of this write and is carried to the next one.' },
    { talk: [[WRITER, NOTEBOOK, 'piece 0–114,688; cells 114,688–131,072']],
      size: 131072, cutoff: 0, regions: [[0, 114688, 'piece'], [114688, 131072, 'run']],
      rows: [INODE(131072, 0, 1, 1), 'fs_truncate step 1: boundary 0 · epoch 1', PIECE1(114688), 'fs_data run 114,688: 16,384 B'],
      stored: 16384, named: 114688, read: null, cell: 'gone',
      say: 'Whole cells of the matched bytes become one piece: a row that names committed bytes and stores none. The ragged rest, from the last whole cell to the end of the write, is stored as one dense run of 16 KiB.' },
    { talk: [[KERNEL, WRITER, 'writes 2 to 68'], [WRITER, NOTEBOOK, 'each time: drop the carried cells, grow the piece']],
      size: 8912896, cutoff: 0, regions: [[0, 8908800, 'piece'], [8908800, 8912896, 'run']],
      rows: [INODE(8912896, 0, 1, 1), 'fs_data_ref 0–8,908,800 → committed bytes from 0', 'fs_data run 8,908,800: 4,096 B'],
      stored: 4096, named: 8908800, read: null, cell: 'gone',
      say: 'Each write completes the chunk the last one carried; its claim reaches back over the cells stored for it, which are dropped, and the same piece row grows. About nine statements a write, so after 68 writes there is still one piece and at most one short run.' },
    { talk: [[KERNEL, WRITER, 'write 69: bytes 8,912,896–9,043,968'], [WRITER, NOTEBOOK, 'chunk #464 differs: cells 8,986,624–9,011,200']],
      size: 9043968, cutoff: 0, regions: [[0, 8986624, 'piece'], [8986624, 9011200, 'run'], [9011200, 9027584, 'piece'], [9027584, 9043968, 'run']],
      rows: [INODE(9043968, 0, 1, 1), PIECE1(8986624), 'fs_data run 8,986,624: 24,576 B (6 cells)', 'fs_data_ref 9,011,200–9,027,584 → from 9,011,200', 'fs_data run 9,027,584: 16,384 B'],
      stored: 40960, named: 9003008, read: null, cell: 'run',
      say: 'Write 69 holds the line. Chunk #464 (bytes 8,990,534 to 9,009,952) no longer matches, so its bytes, widened to whole cells, are stored: one dense run of 6 cells, 24,576 bytes, inside slot 274. After it a second piece starts at the next whole cell.' },
    { talk: [[KERNEL, WRITER, 'writes 70 to 192'], [WRITER, NOTEBOOK, 'grow the second piece to the end']],
      size: F, cutoff: 0, regions: [[0, 8986624, 'piece'], [8986624, 9011200, 'run'], [9011200, F, 'piece']],
      rows: [INODE(F, 0, 1, 1), PIECE1(8986624), 'fs_data run 8,986,624: 24,576 B (6 cells)', `fs_data_ref 9,011,200–${fmt(F)} → from 9,011,200`],
      stored: 24576, named: 25141248, read: null, cell: 'run', bars: true,
      say: 'The rest of the file matches. At the end the file is two pieces and one run: 24,576 bytes stored for 25,165,824 written. overlayfs keeps all 25,165,824 bytes in the upper file.' },
    { talk: [[KERNEL, LOOKUP, 'read 128 KiB at 8,912,896'], [LOOKUP, NOTEBOOK, 'rows and pieces in the window?']],
      size: F, cutoff: 0, regions: [[0, 8986624, 'piece'], [8986624, 9011200, 'run'], [9011200, F, 'piece']],
      rows: [INODE(F, 0, 1, 1), PIECE1(8986624), 'fs_data run 8,986,624: 24,576 B (6 cells)', `fs_data_ref 9,011,200–${fmt(F)} → from 9,011,200`],
      stored: 24576, named: 25141248, read: 'local', cell: 'run', bars: true,
      say: 'The Lookup reads one range of rows (the run decides 24,576 bytes) and one range of pieces: two pieces give two reference ranges. The cutoff is 0, so no byte is inherited.' },
    { talk: [[LOOKUP, BASE, 'committed bytes: 73,728 at 8,912,896; 32,768 at 9,011,200']],
      size: F, cutoff: 0, regions: [[0, 8986624, 'piece'], [8986624, 9011200, 'run'], [9011200, F, 'piece']],
      rows: [INODE(F, 0, 1, 1), PIECE1(8986624), 'fs_data run 8,986,624: 24,576 B (6 cells)', `fs_data_ref 9,011,200–${fmt(F)} → from 9,011,200`],
      stored: 24576, named: 25141248, read: 'base', baseRead: 106496, cell: 'run', bars: true,
      say: 'The bytes of each reference range are read from the committed content the piece names, at its source offset: here the Base file itself. 106,496 bytes come from there and 24,576 from the run.' },
  ],
};
const MODES = { line: LINE_MODE, rewrite: REWRITE_MODE };

function rect(x, y, w, h, style, rx = 2) {
  return svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style });
}
function label(x, y, text, { size = 11, color = 'var(--color-muted)', anchor = 'start', weight = 400 } = {}) {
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
const KIND = {
  cell: `fill: ${ORANGE}; stroke: var(--color-ink); stroke-width: 0.6`,
  run: `fill: ${ORANGE}; stroke: var(--color-ink); stroke-width: 0.6`,
  piece: `fill: color-mix(in oklab, ${GREEN} 30%, var(--color-figure)); stroke: ${GREEN}; stroke-width: 1`,
};
const BASE_STYLE = `fill: ${BASE_FILL}; stroke: var(--color-rule); stroke-width: 1`;
const GONE_STYLE = 'fill: url(#cp-hatch); stroke: var(--color-rule); stroke-width: 1; stroke-dasharray: 3 2';

const PILL = { y: 6, h: 24, x0: 4, gap: 4 };
PILL.w = (W - 2 * PILL.x0 - PILL.gap * (ACTORS.length - 1)) / ACTORS.length;
const pillX = (j) => PILL.x0 + j * (PILL.w + PILL.gap) + PILL.w / 2;
const TALK_Y = 58;
const A_Y = 132;   // the file
const B_Y = 182;   // the slot
const C_Y = 240;   // the cell
const R_Y = 302;   // the rows
const BAR_Y = 380; // the bars

function drawState(stage, s) {
  stage.replaceChildren();
  const speaking = new Set(s.talk.map(([from]) => from));
  const spoken = new Set(s.talk.map(([, to]) => to));
  ACTORS.forEach((name, j) => {
    const x = pillX(j) - PILL.w / 2;
    const on = speaking.has(j);
    const asked = !on && spoken.has(j);
    const style = on ? `fill: ${TONE_SOFT}; stroke: ${TONE_INK}; stroke-width: 1.6`
      : asked ? 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 1.6; stroke-dasharray: 4 3'
        : 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1';
    stage.append(rect(x, PILL.y, PILL.w, PILL.h, style, 12));
    stage.append(label(pillX(j), PILL.y + 16, name, { anchor: 'middle', weight: 600, size: 11.5, color: on ? TONE_INK : 'var(--color-ink)' }));
  });
  s.talk.forEach(([from, to], m) => {
    const y = 38 + 7 * m;
    const x1 = pillX(from);
    const x2 = pillX(to);
    const dir = Math.sign(x2 - x1);
    const xa = x1 + dir * 6;
    const xb = x2 - dir * 8;
    const style = `fill: none; stroke: ${TONE_INK}; stroke-width: 1.5${m ? '; stroke-dasharray: 4 3' : ''}`;
    stage.append(svg('line', { x1: xa, y1: y, x2: xb, y2: y, style }));
    stage.append(svg('path', { d: `M ${xb - dir * 5} ${y - 3.5} L ${xb} ${y} L ${xb - dir * 5} ${y + 3.5}`, style: `fill: none; stroke: ${TONE_INK}; stroke-width: 1.5` }));
  });
  let line = 0;
  s.talk.forEach(([from, to, text]) => {
    const who = `${ACTORS[from]} → ${ACTORS[to]}:`;
    wrap(`${who} ${text}`, 52).forEach((w, j) => {
      const node = label(4, TALK_Y + 14 * line, '', { color: 'var(--color-ink)' });
      if (j === 0) {
        node.append(svg('tspan', { style: `font-weight: 700; fill: ${TONE_INK}` }, who), document.createTextNode(w.slice(who.length)));
      } else node.textContent = w;
      stage.append(node);
      line += 1;
    });
  });

  // A: the whole file, 24 MiB
  const x0 = 4;
  const xw = W - 8;
  const X = (b) => x0 + (xw * b) / F;
  stage.append(label(x0, A_Y - 6, `the file: ${fmt(s.size)} B`, { color: 'var(--color-ink)' }));
  stage.append(label(W - 4, A_Y - 6, 'line at 9,000,000', { anchor: 'end' }));
  // the Base shows wherever no local region decides, up to the cutoff; above the size
  // there is no file; between the cutoff and the size a byte is a zero
  stage.append(rect(x0, A_Y, xw, 18, s.cutoff > 0 ? BASE_STYLE : GONE_STYLE));
  if (s.size < F) stage.append(rect(X(s.size), A_Y, xw - (X(s.size) - x0), 18, 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1; stroke-dasharray: 2 3; opacity: 0.85'));
  for (const [a, b, kind] of s.regions) {
    const w = Math.max(2.5, X(b) - X(a));
    stage.append(rect(X(a), A_Y + 1, w, 16, KIND[kind], 1));
  }
  stage.append(svg('path', { d: `M ${X(AT)} ${A_Y + 21} l -3.5 5 h 7 z`, style: 'fill: var(--color-ink)' }));
  if (s.read) stage.append(rect(X(WIN[0]) - 1.5, A_Y - 2, Math.max(3, X(WIN[1]) - X(WIN[0])) + 3, 22, 'fill: none; stroke: var(--color-ink); stroke-width: 2', 1));

  // B: slot 274, cells 2,192 to 2,199
  stage.append(label(x0, B_Y - 6, 'slot 274 (32 KiB): cells 2,192–2,199', { color: 'var(--color-ink)' }));
  const cw = xw / 8;
  for (let c = 0; c < 8; c += 1) {
    const a = SLOT + c * CELL;
    const x = x0 + c * cw;
    let style = s.cutoff > a ? BASE_STYLE : GONE_STYLE;
    if (s.size <= a) style = 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1; stroke-dasharray: 2 3';
    const hit = s.regions.find(([p, q]) => p <= a && a < q);
    if (hit && hit[2] !== 'cell') style = KIND[hit[2]];
    stage.append(rect(x + 1, B_Y, cw - 2, 22, style, 1));
    if (hit && hit[2] === 'cell') {
      // only the stored prefix of the masked cell, and the 40 written bytes in it
      const k = (cw - 2) / CELL;
      stage.append(rect(x + 1, B_Y, k * 1128, 22, 'fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 0.8; stroke-dasharray: 2 2', 1));
      stage.append(rect(x + 1 + k * 1088, B_Y, Math.max(2.5, k * 40), 22, KIND.cell, 0));
    }
    stage.append(label(x + cw / 2, B_Y + 34, fmt(2192 + c), { anchor: 'middle', size: 10, color: a === CELL_AT ? 'var(--color-ink)' : 'var(--color-muted)' }));
  }
  if (s.read) stage.append(rect(x0, B_Y - 2, xw, 26, 'fill: none; stroke: var(--color-ink); stroke-width: 2', 1));
  if (s.cell === 'look') stage.append(rect(x0 + 5 * cw - 0.5, B_Y - 3, cw + 1, 28, 'fill: none; stroke: var(--color-ink); stroke-width: 1.4; stroke-dasharray: 4 3', 2));

  // C: cell 2,197
  stage.append(label(x0, C_Y - 6, 'cell 2,197: bytes 8,998,912–9,003,008', { color: 'var(--color-ink)' }));
  const K = (b) => x0 + (xw * b) / CELL;
  if (s.cell === 'masked') {
    stage.append(rect(x0, C_Y, xw, 20, BASE_STYLE));
    stage.append(rect(x0, C_Y, K(1128) - x0, 20, 'fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 0.8; stroke-dasharray: 2 2'));
    stage.append(rect(K(1088), C_Y, K(1128) - K(1088), 20, KIND.cell, 0));
    stage.append(label(x0, C_Y + 33, 'stored 0–1,128 (mask bit clear: falls through) · written 1,088–1,128', { size: 10.5 }));
  } else if (s.cell === 'run') {
    stage.append(rect(x0, C_Y, xw, 20, KIND.run));
    stage.append(label(x0, C_Y + 33, 'a whole cell inside the 24,576-byte run: no mask', { size: 10.5 }));
  } else if (s.cell === 'gone') {
    stage.append(rect(x0, C_Y, xw, 20, GONE_STYLE));
    stage.append(label(x0, C_Y + 33, 'not written yet in this layer; the cutoff hides the Base', { size: 10.5 }));
  } else {
    stage.append(rect(x0, C_Y, xw, 20, BASE_STYLE));
    stage.append(label(x0, C_Y + 33, s.cell === 'look' ? 'no row holds it: every byte falls through' : 'every byte from the Base', { size: 10.5 }));
  }

  // the rows
  stage.append(label(x0, R_Y - 6, 'the Notebook’s rows for this file', { color: 'var(--color-ink)' }));
  if (!s.rows.length) stage.append(label(x0, R_Y + 9, 'none', { size: 10.5 }));
  s.rows.forEach((text, j) => {
    const colour = text.startsWith('fs_data_ref') ? GREEN : text.startsWith('fs_data ') ? 'var(--color-plot-orange)' : 'var(--color-muted)';
    stage.append(rect(x0, R_Y + j * 13 + 1, 3, 10, `fill: ${colour}; stroke: none`, 0));
    stage.append(label(x0 + 7, R_Y + 9 + j * 13, text, { size: 10, color: 'var(--color-ink)' }));
  });

  // the bars
  if (s.bars) {
    const L = (v) => x0 + ((W - 150) * Math.log10(Math.max(1, v))) / Math.log10(F);
    stage.append(label(x0, BAR_Y - 6, 'bytes stored to keep the change (log scale)', { color: 'var(--color-ink)' }));
    stage.append(rect(x0, BAR_Y, L(s.stored) - x0, 9, `fill: ${ORANGE}; stroke: none`, 1));
    stage.append(label(L(s.stored) + 4, BAR_Y + 8.5, `LayerFS ${fmt(s.stored)}`, { size: 10.5, color: 'var(--color-ink)' }));
    stage.append(rect(x0, BAR_Y + 14, L(F) - x0, 9, `fill: ${RED}; stroke: none`, 1));
    stage.append(label(L(F) + 4, BAR_Y + 22.5, `overlayfs ${fmt(F)}`, { size: 10.5, color: 'var(--color-ink)' }));
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A 40-byte line changed in a 24 MiB file. Written in place, it becomes one cell row of 1,128 bytes and a 141-byte mask, and every other byte falls through to the Base. Rewritten whole, the file becomes two pieces that name committed bytes and one run of 24,576 bytes. overlayfs copies all 25,165,824 bytes.' });
  const defs = svg('defs');
  const hatch = svg('pattern', { id: 'cp-hatch', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
  hatch.append(svg('rect', { width: 5, height: 5, style: 'fill: var(--color-figure)' }), svg('line', { x1: 2, y1: 0, x2: 2, y2: 5, style: 'stroke: var(--color-rule); stroke-width: 2' }));
  defs.append(hatch);
  const stage = svg('g');
  view.append(defs, stage);

  const key = html('ul', 'live-key');
  for (const [style, text] of [[`border-color: ${ORANGE}; border-top-width: 6px`, 'cells and runs'], [`border-color: ${GREEN}; border-top-width: 6px`, 'piece: no bytes'], ['border-color: var(--color-rule); border-top-width: 6px', 'Base'], ['border-color: var(--color-rule); border-top-style: dashed', 'cut off or not written'], ['border-color: var(--color-ink); border-top-width: 2px', 'read']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = style;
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
  choice.append(html('span', null, 'Saved by:'));
  const pick = {};
  for (const mode of Object.keys(MODES)) pick[mode] = button(MODES[mode].name, choice);
  options.append(choice);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sRows = stat('payload rows');
  const sStored = stat('bytes stored');
  const sNamed = stat('named by pieces');
  const sBase = stat('Base bytes read');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'line';
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;
  const states = () => MODES[mode].states;
  const textOf = (s) => s.say + s.talk.map((t) => t[2]).join(' ');

  function draw() {
    const s = states()[at];
    drawState(stage, s);
    sRows.textContent = String(s.rows.filter((r) => r.startsWith('fs_data')).length);
    sStored.textContent = fmt(s.stored);
    sNamed.textContent = fmt(s.named);
    sBase.textContent = s.baseRead ? fmt(s.baseRead) : '0';
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= states().length - 1;
    for (const m of Object.keys(pick)) pick[m].setAttribute('aria-pressed', String(m === mode));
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
  for (const m of Object.keys(pick)) pick[m].addEventListener('click', () => { mode = m; restart(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="edit"]')) mount(img);
