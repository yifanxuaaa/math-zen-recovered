// The movable version of edit.svg.
//
// The story of the note: you change 40 bytes in the middle of a file and save. Across the
// top stand the parts of LayerFS that take part; each step is a short conversation, who
// asks whom for what and what comes back, written under them. Below is the File tree of
// the file: the file root, its pages level by level (each box shows how many entries it
// lists) and, at the bottom, the pieces around the change.
//
// Colours, shared by the three LayerFS storage pages: amber = the part speaking; a dashed
// dark outline = the part spoken to; a solid, thick dark outline = a page read (and only
// that); orange = new pages and pieces (dashed while built but not yet stored, solid once
// in the Packs); faded = shared, never read; red = a fault only, here a page over its 128
// entries. The edited bytes are ink hatching. Pages and pieces are counted from 1, from
// the left, as drawn.
//
// Three files: 8 MiB, 24 MiB and 1 GiB. Their pages, which pages are
// read, which go over 128 entries and which are new come from the page-counting model in
// math-zen/tools/figures/files-as-ropes-and-trees-in-layerfs.py (its "story" edit), which
// copies LayerFS 2.0's page builder, split and join and gives the counts of LayerFS's own
// test for the edit that test makes. Every piece is drawn at the model's average size,
// 19,418 bytes, so the slices are exact for that size: piece p (from 1) holds bytes
// (p - 1) * 19,418 to p * 19,418, and the 40 changed bytes leave `first` bytes before
// them and `last` after (first + 40 + last = 19,418).
//
// Nothing moves until Play or Step is pressed; while playing, each step stays up about
// 60 ms per character of its text (at least 3 s). With reduced motion each step appears
// at once. Without JavaScript the plain picture (the last step, 24 MiB) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 352;
const MOVE = 450; // one step's fade, ms
const ORANGE = '#c4872f';
const AMBER_SOFT = 'var(--color-generative-soft)';
const AMBER_INK = 'var(--color-generative-ink)';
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

const fill = (n, v) => Array(n).fill(v);
// before/after: entries per page, level by level from the root page down.
// path: the page walked to on each level; seams: neighbours read when joining;
// over: pages that go over 128 entries before the split ([level, page, entries]);
// fresh: new pages after.
const FILES = {
  8: {
    name: '8 MiB', from: '3,000,000', to: '3,000,040', piece: 154, first: '9,628', last: '9,750',
    before: [[4], [128, 128, 88, 88]], after: [[5], [78, 79, 94, 95, 88]],
    path: [0, 1], seams: { 1: [0, 2] }, over: [[1, 1, 130]], fresh: { 0: [0], 1: [0, 1, 2, 3] },
  },
  24: {
    name: '24 MiB', from: '9,000,000', to: '9,000,040', piece: 463, first: '9,466', last: '9,912',
    before: [[11], [...fill(9, 128), 72, 72]], after: [[12], [128, 128, 103, 107, 88, 88, 128, 128, 128, 128, 72, 72]],
    path: [0, 3], seams: { 1: [2, 4] }, over: [[1, 3, 130]], fresh: { 0: [0], 1: [2, 3, 4, 5] },
  },
  1024: {
    name: '1 GiB', from: '384,000,000', to: '384,000,040', piece: 19775, first: '9,050', last: '10,328',
    before: [[4], [128, 128, 88, 88], fill(432, 128)],
    after: [[5], [77, 78, 95, 95, 88], [...fill(153, 128), 95, 99, 96, 96, ...fill(276, 128)]],
    path: [0, 1, 154], seams: { 1: [0, 2], 2: [153, 155] }, over: [[2, 154, 130], [1, 1, 129]],
    fresh: { 0: [0], 1: [0, 1, 2, 3], 2: [153, 154, 155, 156] },
  },
};
// The parts across the top. "You" is not one of LayerFS's eight parts: your edit
// arrives from the left edge.
const ACTORS = ['File tree', 'Chunker', 'Namer', 'Index', 'Packs'];
const YOU = -1;
const TREE = 0;
const CHUNKER = 1;
const NAMER = 2;
const INDEX = 3;
const PACKS = 4;
const NAMES = { [YOU]: 'Your editor' };
ACTORS.forEach((a, j) => { NAMES[j] = a; });
const fmt = (n) => n.toLocaleString('en-US');
const PIECE = '19,418 B';
// Pages and pieces are stored 0-based in the data and shown from 1.
const nth = (k) => fmt(k + 1);

function statesOf(f) {
  const levels = f.before.length;
  const leafLevel = levels - 1;
  const pagesBefore = f.before.reduce((t, row) => t + row.length, 0);
  const pagesAfter = f.after.reduce((t, row) => t + row.length, 0);
  const seamCount = Object.values(f.seams).reduce((t, s) => t + s.length, 0);
  const freshCount = Object.values(f.fresh).reduce((t, s) => t + s.length, 0);
  const freshLeaves = f.fresh[leafLevel].length;
  const names = freshCount + 2; // the new pages, the new piece and the new file root
  const leaf = f.path[leafLevel];
  const walk = ['root page', ...f.path.slice(1).map((p, d) => `${d === levels - 2 ? 'leaf' : 'branch'} page ${nth(p)}`), `piece #${nth(f.piece)}`].join(' → ');
  const [, overPage] = f.over[0];
  const neighbours = f.seams[leafLevel].map((p) => `leaf page ${nth(p)}`).join(' and ');
  const base = { tree: 'before', read: {}, pieces: 'old', pages: pagesBefore, nRead: 0, nWritten: 0, nPieces: 0 };
  const onPath = Object.fromEntries(f.path.map((p, d) => [d, [p]]));
  const withSeams = Object.fromEntries(f.path.map((p, d) => [d, [p, ...(f.seams[d] ?? [])]]));
  const joined = { ...base, tree: 'after', stored: false, read: {}, pieces: 'cut', pages: pagesAfter, nRead: levels + seamCount, nPieces: 1 };
  const parentOver = f.over.length > 1
    ? ` The split adds a leaf page, so its parent, branch page ${nth(f.over[1][1])}, now lists ${f.over[1][2]} leaf pages and goes over too; it is rebalanced the same way.`
    : '';
  return [
    { ...base, talk: [],
      say: `You change one sentence, 40 bytes, at byte ${f.from} of a ${f.name} file, and save. How much does LayerFS touch? Press Play or Step.` },
    { ...base, talk: [[YOU, TREE, `bytes ${f.from}–${f.to} changed; here are the new 40`]],
      say: 'Your editor tells the File tree which bytes changed and hands it the new ones. The File tree is the map from the file’s bytes to its pieces.' },
    { ...base, read: onPath, nRead: levels, talk: [[TREE, TREE, `I read ${walk}`]],
      say: `Every page knows how many bytes lie under each child, so the File tree goes straight down: ${levels} pages read (solid dark outline), one per level. It also reads the old piece once, to check that the 40 bytes really differ; if not, it would stop here and change nothing.` },
    { ...base, read: onPath, nRead: levels, pieces: 'sliced', talk: [[TREE, TREE, `I keep #${nth(f.piece)}’s first ${f.first} B and last ${f.last} B as two slices`]],
      say: `Piece #${nth(f.piece)} holds 19,418 bytes; the 40 changed ones (hatched) sit after its first ${f.first}, and ${f.last} follow them. The piece is neither copied nor cut on disk: the page will list two slices of it, each a start and a length. Only the 40 new bytes are left to store.` },
    { ...base, read: onPath, nRead: levels, pieces: 'cut', nPieces: 1,
      talk: [[TREE, CHUNKER, 'cut these 40 new bytes into pieces'], [CHUNKER, TREE, 'one piece of 40 B']],
      say: 'The File tree hands only the 40 new bytes to the Chunker, and the Chunker answers with one piece of 40 bytes: an edit’s leftover bytes can make a small piece, smaller than the usual 8 to 32 KiB. The rest of the file is not cut again.' },
    { ...base, read: withSeams, over: true, nRead: levels + seamCount, pieces: 'cut', nPieces: 1,
      talk: [[TREE, TREE, `leaf page ${nth(overPage)} now lists 130 entries, over 128`]],
      say: `Leaf page ${nth(overPage)} listed 128 entries. One of them, piece #${nth(f.piece)}, became three: slice, new piece, slice. Now it lists 130, over the limit of 128 (in red), so it must split. The File tree reads its neighbours, ${neighbours}, and rebalances them with it, so every page keeps 64 to 128 entries.${parentOver}` },
    { ...joined,
      talk: [[TREE, TREE, `I built ${freshLeaves} new leaf pages${levels > 2 ? ', 4 new branch pages' : ''} and a new root page, ${freshCount} new pages in all`]],
      say: `The pages that met at the seam are rebuilt as ${freshLeaves} pages of 64 to 128 entries, and the pages above them point to the new ones: ${freshCount} new pages, drawn dashed because they are built but not yet stored. The other ${fmt(pagesAfter - freshCount)} page${pagesAfter - freshCount === 1 ? ' is' : 's are'} untouched.` },
    { ...joined,
      talk: [[TREE, NAMER, `name the ${freshCount} new pages, the 40-byte piece and the new file root`], [NAMER, INDEX, `do you know any of these ${names} names?`]],
      say: `The File tree hands the ${freshCount} new pages, the new piece and the new file root to the Namer, which names each by the hash of its bytes. A page’s bytes include its children’s names, so the file root’s name covers the whole new version. The Namer asks the Index whether any of the ${names} names is already stored.` },
    { ...joined, stored: true, nWritten: freshCount,
      talk: [[INDEX, NAMER, 'no, none is stored and none came earlier in this save'], [NAMER, PACKS, `store all ${names}`]],
      say: `None is stored yet, and none appears earlier in this save’s own batch, so all ${names} are stored, each one alone or as changes against an older one, whichever is smaller (the overview page shows how). The Packs append the records. The Index has not been told yet.` },
    { ...joined, stored: true, nWritten: freshCount, done: true,
      talk: [[PACKS, INDEX, `the save is published, here are ${names} new names and where they live`]],
      say: `At the end of the save, when it is published, the Index records the ${names} new names and where they live: ${freshCount} new pages, the new piece and the new file root. They replace the old path; the other ${fmt(pagesAfter - freshCount)} page${pagesAfter - freshCount === 1 ? ' keeps its name and was' : 's keep their names and were'} never read, and the old version still exists, whole, under its old root.` },
  ];
}

const LOOK = {
  plain: { fill: 'var(--color-figure)', stroke: 'var(--color-muted)', width: 1, opacity: 1 },
  read: { fill: 'var(--color-figure)', stroke: 'var(--color-ink)', width: 2.8, opacity: 1 },
  over: { fill: 'var(--color-figure)', stroke: RED, width: 2.4, opacity: 1, dash: '4 2' },
  built: { fill: 'var(--color-figure)', stroke: ORANGE, width: 1.8, opacity: 1, dash: '4 3' },
  new: { fill: `color-mix(in oklab, ${ORANGE} 24%, var(--color-figure))`, stroke: ORANGE, width: 1.8, opacity: 1 },
  shared: { fill: 'var(--color-figure)', stroke: 'var(--color-muted)', width: 1, opacity: 0.4 },
};
function rect(x, y, w, h, look) {
  const L = LOOK[look];
  return svg('rect', { x, y, width: Math.max(0, w), height: h, rx: 3, style: `fill: ${L.fill}; stroke: ${L.stroke}; stroke-width: ${L.width}; opacity: ${L.opacity}${L.dash ? `; stroke-dasharray: ${L.dash}` : ''}` });
}
function label(x, y, text, { size = 12, color = 'var(--color-ink)', anchor = 'middle', weight = 400, opacity = 1 } = {}) {
  return svg('text', { x, y, 'text-anchor': anchor, style: `font-size: ${size}px; fill: ${color}; font-weight: ${weight}; opacity: ${opacity}` }, text);
}
// Words wrapped to lines of at most `max` characters.
function wrap(text, max) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur && (cur + ' ' + word).length > max) lines.push(word);
    else lines[lines.length - 1] = cur ? `${cur} ${word}` : word;
  }
  return lines;
}
// Slots shown in a row of n pages: all of them when few, otherwise the ones that matter
// with an ellipsis (null) in each gap.
function slots(n, keep) {
  if (n <= 13) return [...Array(n).keys()];
  const want = new Set([0, n - 1]);
  for (const k of keep) for (const d of [-1, 0, 1]) if (k + d >= 0 && k + d < n) want.add(k + d);
  const sorted = [...want].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((k, j) => { if (j && k > sorted[j - 1] + 1) out.push(null); out.push(k); });
  return out;
}

const PILL = { y: 6, h: 24, x0: 22, gap: 4 };
PILL.w = (W - PILL.x0 - PILL.gap * (ACTORS.length - 1)) / ACTORS.length;
const pillX = (j) => (j === YOU ? 4 : PILL.x0 + j * (PILL.w + PILL.gap) + PILL.w / 2);
const TALK_Y = 62;  // first line of the conversation
const TOP = 116;    // the file root
const PY = 304;     // the pieces

function drawState(stage, f, s) {
  stage.replaceChildren();
  // the parts
  const speaking = new Set(s.talk.map(([from]) => from));
  const spoken = new Set(s.talk.map(([, to]) => to));
  ACTORS.forEach((name, j) => {
    const x = pillX(j) - PILL.w / 2;
    const on = speaking.has(j);
    const asked = !on && spoken.has(j);
    const style = on ? `fill: ${AMBER_SOFT}; stroke: ${AMBER_INK}; stroke-width: 1.6`
      : asked ? 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 1.8; stroke-dasharray: 4 3'
        : 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1';
    stage.append(svg('rect', { x, y: PILL.y, width: PILL.w, height: PILL.h, rx: 12, style }));
    stage.append(label(pillX(j), PILL.y + 16, name, { weight: 600, color: on ? AMBER_INK : 'var(--color-ink)' }));
  });
  // the conversation: an arrow per message under the pills, then its words
  s.talk.forEach(([from, to], m) => {
    const y = 38 + 8 * m;
    const x1 = pillX(from);
    const x2 = pillX(to);
    const style = `fill: none; stroke: ${AMBER_INK}; stroke-width: 1.6${m ? '; stroke-dasharray: 4 3' : ''}`;
    if (from === to) {
      stage.append(svg('path', { d: `M ${x1 - 12} ${PILL.y + PILL.h} C ${x1 - 18} ${y + 8}, ${x1 + 18} ${y + 8}, ${x1 + 12} ${PILL.y + PILL.h + 1}`, style }));
      stage.append(svg('path', { d: `M ${x1 + 8} ${PILL.y + PILL.h + 6} L ${x1 + 12} ${PILL.y + PILL.h + 1} L ${x1 + 16} ${PILL.y + PILL.h + 6}`, style: `fill: none; stroke: ${AMBER_INK}; stroke-width: 1.6` }));
      return;
    }
    const dir = Math.sign(x2 - x1);
    const xa = from === YOU ? 2 : x1 + dir * 6;
    const xb = x2 - dir * 8;
    stage.append(svg('line', { x1: xa, y1: y, x2: xb, y2: y, style }));
    stage.append(svg('path', { d: `M ${xb - dir * 6} ${y - 4} L ${xb} ${y} L ${xb - dir * 6} ${y + 4}`, style: `fill: none; stroke: ${AMBER_INK}; stroke-width: 1.6` }));
  });
  let line = 0;
  s.talk.forEach(([from, to, text]) => {
    const who = from === to ? `${NAMES[from]}:` : `${NAMES[from]} → ${NAMES[to]}:`;
    const words = wrap(`${who} ${text}`, 50);
    words.forEach((w, j) => {
      const node = label(6, TALK_Y + 15 * line, '', { anchor: 'start' });
      if (j === 0) {
        const t1 = svg('tspan', { style: `font-weight: 700; fill: ${AMBER_INK}` }, who);
        node.append(t1, document.createTextNode(w.slice(who.length)));
      } else node.textContent = w;
      stage.append(node);
      line += 1;
    });
  });
  // the File tree
  const rows = s.tree === 'before' ? f.before : f.after;
  const levels = rows.length;
  const treeStart = svg('g');
  stage.append(treeStart);
  const freshLook = s.stored ? 'new' : 'built';
  stage.append(rect(130, TOP, 80, 20, s.tree === 'after' ? freshLook : s.nRead ? 'read' : 'plain'));
  stage.append(label(170, TOP + 14, 'file root'));
  const step = levels === 3 ? 46 : 76;
  const rowY = (d) => TOP + 30 + d * step;
  const placed = [];
  const overAt = new Map((s.over ? f.over : []).map(([d, k, n]) => [`${d}:${k}`, n]));
  rows.forEach((row, d) => {
    const keep = [...(f.path[d] != null ? [f.path[d]] : []), ...(f.seams[d] ?? []), ...(s.tree === 'after' ? f.fresh[d] ?? [] : [])];
    const show = d === 0 ? [0] : slots(row.length, keep);
    const n = show.length;
    const gap = 3;
    const w = d === 0 ? 120 : Math.min(48, (W - 12 - gap * (n - 1)) / n);
    const total = d === 0 ? w : n * w + gap * (n - 1);
    const x0 = (W - total) / 2;
    const at = new Map();
    show.forEach((k, j) => {
      const x = x0 + j * (w + gap);
      if (k == null) { stage.append(label(x + w / 2, rowY(d) + 15, '…', { color: 'var(--color-muted)' })); return; }
      let look = 'plain';
      let count = row[k];
      if (s.tree === 'after') look = (f.fresh[d] ?? []).includes(k) ? freshLook : 'shared';
      else if (overAt.has(`${d}:${k}`)) { look = 'over'; count = overAt.get(`${d}:${k}`); }
      else if ((s.read[d] ?? []).includes(k)) look = 'read';
      at.set(k, { x: x + w / 2, look });
      stage.append(rect(x, rowY(d), w, 22, look));
      stage.append(label(x + w / 2, rowY(d) + 15, d === 0 ? `root page · ${count}` : String(count), { size: d === 0 ? 12 : 11.5, opacity: LOOK[look].opacity, color: look === 'over' ? RED : 'var(--color-ink)', weight: look === 'over' ? 700 : 400 }));
    });
    placed.push({ show, at, row });
    if (d > 0) {
      const leafRow = d === levels - 1;
      const what = leafRow ? 'pieces it lists' : 'leaf pages it lists';
      const note = s.over && leafRow ? `over 128 entries: the page must split` : `${fmt(row.length)} ${leafRow ? 'leaf' : 'branch'} pages; each number = ${what}`;
      const t = label(6, rowY(d) + 35, note, { anchor: 'start', color: s.over && leafRow ? RED : 'var(--color-muted)', size: 11.5 });
      // a paper-coloured strip behind the note, so the edges below pass under it
      stage.append(svg('rect', { x: 3, y: rowY(d) + 24, width: Math.min(W - 6, note.length * 6.1 + 6), height: 15, style: 'fill: var(--color-figure); stroke: none' }), t);
    }
  });
  // edges: the file root to the root page, each shown page to its shown parent; drawn
  // behind the pages and their labels
  const edges = svg('g');
  stage.insertBefore(edges, treeStart);
  edges.append(svg('line', { x1: 170, y1: TOP + 20, x2: 170, y2: rowY(0), style: 'stroke: var(--color-muted); stroke-width: 1' }));
  for (let d = 1; d < levels; d += 1) {
    const parents = placed[d - 1];
    const prow = rows[d - 1];
    const ends = [];
    prow.reduce((t, c, j) => { ends[j] = t + c; return t + c; }, 0);
    for (const [k, child] of placed[d].at) {
      const p = ends.findIndex((e) => k < e);
      const parent = parents.at.get(p) ?? (d - 1 === 0 ? parents.at.get(0) : null);
      if (!parent) continue;
      const hot = child.look !== 'plain' && child.look !== 'shared';
      const colour = child.look === 'read' ? 'var(--color-ink)' : child.look === 'new' || child.look === 'built' ? ORANGE : child.look === 'over' ? RED : 'var(--color-muted)';
      edges.append(svg('line', { x1: parent.x, y1: rowY(d - 1) + 22, x2: child.x, y2: rowY(d), style: `stroke: ${colour}; stroke-width: ${hot ? 1.6 : 1}; opacity: ${LOOK[child.look].opacity}` }));
    }
  }
  // the pieces around the change
  stage.append(label(6, PY - 8, `pieces around the change (#${nth(f.piece)} changes)`, { anchor: 'start', color: 'var(--color-muted)', size: 11.5 }));
  const p = f.piece;
  const newLook = s.stored ? 'new' : 'built';
  const pieces = s.pieces === 'old'
    ? [[nth(p - 1), PIECE, 'plain'], [nth(p), PIECE, s.nRead ? 'read' : 'plain'], [nth(p + 1), PIECE, 'plain']]
    : [[nth(p - 1), PIECE, 'plain'], [nth(p), `${f.first} B`, s.tree === 'after' ? 'plain' : 'read'],
      ['new', '40 B', s.pieces === 'sliced' ? 'built' : newLook],
      [nth(p), `${f.last} B`, s.tree === 'after' ? 'plain' : 'read'], [nth(p + 1), PIECE, 'plain']];
  const gap = 4;
  const pw = (W - 12 - gap * (pieces.length - 1)) / pieces.length;
  const halo = '; paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';
  pieces.forEach(([name, size, look], j) => {
    const x = 6 + j * (pw + gap);
    stage.append(rect(x, PY, pw, 38, look));
    // the 40 edited bytes: a hatched tab under the old piece, at their place in it
    // (10 px wide so it can be seen; 40 of 19,418 bytes would be a hairline)
    if (j === 1 && s.pieces === 'old' && s.talk.length) {
      const share = Number(f.first.replace(/,/g, '')) / 19418;
      stage.append(svg('rect', { x: x + 2 + (pw - 4) * share - 5, y: PY + 39, width: 10, height: 8, style: 'fill: url(#ed-hatch); stroke: var(--color-ink); stroke-width: 0.8' }));
    }
    const top = label(x + pw / 2, PY + 16, name === 'new' ? 'new' : `#${name}`);
    const bottom = label(x + pw / 2, PY + 31, size, { color: 'var(--color-muted)' });
    top.style.cssText += halo;
    bottom.style.cssText += halo;
    stage.append(top, bottom);
  });
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Parts of LayerFS talking while 40 bytes of a file change: your editor tells the File tree which bytes changed; it walks down its pages to the piece, keeps the old piece as two slices, has the Chunker cut the new bytes into one piece, splits the page that went over 128 entries and rebalances its neighbours, hands the new pages, the piece and the new file root to the Namer, which checks the Index and stores them in the Packs; the Index learns the names when the save is published. Only a few pages are read or written, whatever the file size.' });
  const defs = svg('defs');
  const hatch = svg('pattern', { id: 'ed-hatch', width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
  hatch.append(svg('rect', { width: 4, height: 4, style: 'fill: var(--color-figure)' }), svg('line', { x1: 2, y1: 0, x2: 2, y2: 4, style: 'stroke: var(--color-ink); stroke-width: 1.6' }));
  defs.append(hatch);
  const stage = svg('g');
  view.append(defs, stage);

  const key = html('ul', 'live-key');
  const HATCH = 'height: 9px; border: 1px solid var(--color-ink); background: repeating-linear-gradient(45deg, var(--color-ink) 0 1.5px, transparent 1.5px 4px)';
  for (const [color, text, extra] of [['var(--color-ink)', 'read', 'border-top-width: 3px'], [ORANGE, 'new', ''], [ORANGE, 'built, not yet stored', 'border-top-style: dashed'], ['var(--color-rule)', 'shared', ''], ['var(--color-ink)', 'edited bytes', HATCH], [RED, 'over-full page', '']]) {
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
  choice.append(html('span', null, 'File:'));
  const pick = {};
  for (const size of ['8', '24', '1024']) pick[size] = button(FILES[size].name, choice);
  options.append(choice);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sPages = stat('pages in the file');
  const sRead = stat('pages read');
  const sWritten = stat('pages stored');
  const sPieces = stat('new pieces');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let file = '24';
  let states = statesOf(FILES[file]);
  let at = 0;
  let playing = false;
  let timer = 0;
  let frame = 0;

  const textOf = (s) => s.say + s.talk.map((t) => t[2]).join(' ');
  function draw() {
    const s = states[at];
    drawState(stage, FILES[file], s);
    sPages.textContent = fmt(s.pages);
    sRead.textContent = String(s.nRead);
    sWritten.textContent = String(s.nWritten);
    sPieces.textContent = String(s.nPieces);
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= states.length - 1;
    for (const size of Object.keys(pick)) pick[size].setAttribute('aria-pressed', String(size === file));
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
  for (const size of Object.keys(pick)) {
    pick[size].addEventListener('click', () => { file = size; states = statesOf(FILES[size]); restart(); });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="edit"]')) mount(img);
