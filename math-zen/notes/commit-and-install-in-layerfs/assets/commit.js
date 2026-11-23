// The movable version of commit.svg: "Commit, the third step of every call".
//
// Every Bash call mounts a Workspace over the latest commit, runs, commits and unmounts
// (chapter 1). This picture follows the commit of each call of the shared story. The tree
// drawn is the Base's inode table, the B+ tree of every file by serial: at 70,000 files,
// 1 root page, 6 branch pages and 700 leaves (12 drawn). A commit rewrites only the pages
// on the paths from the root to the serials the call changed (path copying), and the new
// root points at every other page of the old tree: they are shared, not copied (green).
// Directory listings and file trees are shared the same way (the row under the tree).
//
//   call 1   edit one line of src/big.txt     3 inode pages, 5 file pages + a piece
//   call 2   mv src lib                       3 inode pages, /'s listing
//   agent B  commits, merged by serial        3 new pages (the next picture)
//   call 3   rm -r build (100 files)          4 inode pages (two leaves become one)
//   call 4   create notes.md                  6 inode pages (the last leaf splits)
//   5..130   one line of lib/big.txt each     3 inode pages, as call 1
// Bytes stored per call are modelled upper bounds from
// math-zen/tools/figures/commit-and-install-in-layerfs.py --model (every directory and
// file page counted at 8 KiB). Which leaf holds which serial is chosen there: build/'s
// files at 1 % of N, util.rs at 45 %, big.txt at 60 %, notes.md after the last.
//
// The strip at the bottom is the same call's commit on overlayfs under Docker
// (layerfs-overlay-stack.py --model): the call's upper directory is archived as a tar,
// the container paused, and becomes one more lower layer (a plate) under the next call.
// Agent B's commit cannot be stacked by path, so a merged tree is extracted whole and the
// pile starts again from it. Docker refuses a mount over more than 128 lowers.
//
// Colours, shared by the six Overlay chapters: sealed page blue; a new page a dark
// outline; shared, no bytes copied, green; overlayfs red; the Base grey on the surface.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// While playing, each step stays up about 60 ms per character of its text (at least 4 s).
// With reduced motion each step appears at once. Without JavaScript commit.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 410;
const dwell = (text) => Math.max(4000, 60 * text.length);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = (q) => 1 - (1 - q) ** 3;
const mb = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : b >= 1e3 ? `${(b / 1e3).toFixed(1)} kB` : `${fmt(b)} B`);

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
const BLUE = 'var(--color-plot-blue)';
const GREEN = 'var(--color-plot-green)';
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';

// Per call: bytes stored (modelled upper bound), Docker's layer, new inode pages.
const STORE = { 1: 54761, 2: 21860, 3: 29883, 4: 36909, ff: 54761 };
const MERGE = 24692;                 // B's merged root: 3 new pages, at most
const DOCKER = { 1: 25165824, 2: 29257728, 3: 0, 4: 4096, ff: 25165824 };
const EXTRACT = 311881728;           // B's commit on overlayfs: the merged tree, extracted
const DOCKER_MAX = 128;
const LAST = 130;                    // the last call Docker mounts

// Geometry of the inode table.
const BX = [32, 87, 142, 197, 252, 307];   // branch centres
const ROOT_Y = 84;
const BR_Y = 132;
const LF_Y = 182;
const OLD_X = 116;
const NEW_X = 226;
const leafX = (slot) => { const [k, i] = slot.split('-').map(Number); return BX[k] + (i ? 12 : -12); };
const FILES = [
  { id: 'list', label: '/ listing', x: 112 },
  { id: 'big', label: 'big.txt', x: 172 },
  { id: 'util', label: 'util.rs', x: 232 },
  { id: 'notes', label: 'notes.md', x: 292 },
];

// What each call changes: leaves (slot, and how it is rewritten), branches, files.
const CALLS = {
  1: { leaves: [['3-0', 'edit']], branches: [3], files: { big: '5 pages' }, tag: { '3-0': 'big.txt' },
    rows: ['big.txt inode row', 'cell row 1,269 B'] },
  2: { leaves: [['0-0', 'edit']], branches: [0], files: { list: 'new' }, tag: { '0-0': '/' },
    rows: ['× src', 'lib → serial 2', '/ inode row'] },
  3: { leaves: [['0-0', 'edit'], ['0-1', 'join']], branches: [0], files: { list: 'new' }, tag: { '0-1': 'build/*' },
    rows: ['101 whiteouts', '102 inode rows'] },
  4: { leaves: [['0-0', 'edit'], ['5-1', 'split']], branches: [0, 5], files: { list: 'new', notes: 'new' }, tag: { '5-1': 'notes.md' },
    rows: ['name row', '2 inode rows', 'cell 4,096 B'] },
  ff: { leaves: [['3-0', 'edit']], branches: [3], files: { big: '5 pages' }, tag: { '3-0': 'big.txt' },
    rows: ['big.txt inode row', 'cell ≤ 4,608 B'] },
};
const pagesOf = (c) => CALLS[c].leaves.reduce((n, [, how]) => n + (how === 'split' ? 2 : 1), 0) + CALLS[c].branches.length + 1;

function fresh() {
  return {
    head: 'The Base under call 1', base: 'c0', headName: 'c0', started: false, call: null, label: null,
    sealed: null, sealedA: 0,
    nLeaf: 0, nBranch: 0, nRoot: 0, share: 0, filesA: 0, slide: 0,
    notes: false, stored: 0, docker: 0, sweep: 0, merge: 0,
    plates: 1, lfTotal: 0, dkTotal: 0, extract: 0, newPages: 0, note: null,
  };
}

// The phases of one call's commit, as apply functions on the state.
const begin = (s, call, label) => {
  Object.assign(s, { call, label, nLeaf: 0, nBranch: 0, nRoot: 0, share: 0, filesA: 0, slide: 0, sweep: 0, merge: 0, stored: 0, docker: DOCKER[call] });
};
const sealP = (s, t, call) => { s.sealed = CALLS[call].rows; s.sealedA = ease(t); };
const leafP = (s, t) => { s.nLeaf = ease(t); };
const pathP = (s, t) => { s.nLeaf = 1; s.nBranch = ease(seg(t, 0, 0.5)); s.nRoot = ease(seg(t, 0.5, 1)); };
const shareP = (s, t, call) => {
  Object.assign(s, { nLeaf: 1, nBranch: 1, nRoot: 1 });
  s.share = ease(seg(t, 0, 0.6));
  s.filesA = ease(seg(t, 0.4, 1));
  s.newPages = pagesOf(call);
};
const bytesP = (s, t, call) => {
  Object.assign(s, { nLeaf: 1, nBranch: 1, nRoot: 1, share: 1, filesA: 1 });
  s.stored = STORE[call];
  s.sweep = ease(t);
};
const finishP = (s, t, call, plates) => {
  Object.assign(s, { nLeaf: 1, nBranch: 1, nRoot: 1, share: 1, filesA: 1, sweep: 1, stored: STORE[call] });
  s.slide = ease(t);
  s.sealedA = 1 - ease(seg(t, 0, 0.4));
  if (t >= 0.5) s.headName = s.label;
  if (t >= 1) {
    s.base = s.label; s.sealed = null; s.call = null; s.started = true;
    Object.assign(s, { nLeaf: 0, nBranch: 0, nRoot: 0, share: 0, filesA: 0, slide: 0, sweep: 0 });
    if (call === 4) s.notes = true;
    s.lfTotal += STORE[call]; s.dkTotal += DOCKER[call]; s.plates = plates;
  }
};

// one step = { head, say, dur, apply(state, t) }
const STEPS = [
  { say: 'Each call ends with a commit. Under it lies the Base, the last commit’s inode table: 707 pages in 3 levels, 12 leaves drawn. Press Play or Step.',
    dur: 0, apply() {} },
  { head: 'Call 1 · seal',
    say: 'Call 1 edited one 40-byte line of src/big.txt. Its commit seals the Notebook: two rows, the file’s and a 1,269-byte cell.',
    dur: 900, apply(s, t) { begin(s, 1, 'c1'); sealP(s, t, 1); } },
  { head: 'Call 1 · build a new leaf',
    say: 'Only the leaf holding big.txt’s serial is rewritten, as a new page beside the old one. The other 699 leaves are not even read.',
    dur: 1200, apply(s, t) { leafP(s, t); } },
  { head: 'Call 1 · copy the path up',
    say: 'Its branch and the root are rewritten too, one new page per level: 3 pages in all. The new root is commit 1’s root.',
    dur: 1600, apply(s, t) { pathP(s, t); } },
  { head: 'Call 1 · share the rest',
    say: 'The new root points at every page the edit did not reach: 704 of 707 inode pages are shared, not copied. Green means no byte moved.',
    dur: 1800, apply(s, t) { shareP(s, t, 1); } },
  { head: 'Call 1 · bytes stored',
    say: 'With big.txt’s 5 new file pages it stores 54,761 bytes at most. Docker archives the call’s upper directory instead: 25,165,824 bytes.',
    dur: 2200, apply(s, t) { bytesP(s, t, 1); } },
  { head: 'Call 1 · publish, unmount',
    say: 'The head moves to commit 1 and the Workspace unmounts. The new root becomes the Base call 2 mounts over; overlayfs gains a plate.',
    dur: 1800, apply(s, t) { finishP(s, t, 1, 2); } },
  { head: 'Call 2 · mv src lib',
    say: 'Call 2 renamed src to lib: only /’s row changed, so 3 new pages and a new / listing, 21,860 bytes. Docker’s tar holds all of lib/.',
    dur: 3800, apply(s, t) {
      begin(s, 2, 'c2'); sealP(s, seg(t, 0, 0.15), 2); leafP(s, seg(t, 0.12, 0.3)); pathP(s, seg(t, 0.3, 0.55));
      if (t > 0.55) shareP(s, seg(t, 0.55, 0.75), 2);
      if (t > 0.75) bytesP(s, seg(t, 0.75, 1), 2);
    } },
  { head: 'Call 2 · publish, unmount',
    say: 'The head moves to commit 2. Call 2’s commit is done: three small pages and a listing, everything else of commit 1 shared.',
    dur: 1600, apply(s, t) { finishP(s, t, 2, 3); } },
  { head: 'Agent B’s commit lands',
    say: 'Agent B’s commit lands next, merged by serial (the next picture): 3 new pages. overlayfs cannot merge; it extracts a whole merged tree.',
    dur: 2000, apply(s, t) {
      s.merge = ease(t); s.call = null; s.stored = MERGE; s.sweep = ease(t);
      s.extract = EXTRACT * ease(t);
      if (t >= 0.5) s.headName = 'B';
      if (t >= 1) { s.base = 'B'; s.lfTotal += MERGE; s.plates = 1; }
    } },
  { head: 'Call 3 · rm -r build',
    say: 'Call 3 removed build/ and its 100 files: their two leaves become one, plus /’s leaf, a branch and the root. 4 pages, 29,883 bytes.',
    dur: 3800, apply(s, t) {
      s.merge = 0; s.extract = EXTRACT;
      begin(s, 3, 'c3'); sealP(s, seg(t, 0, 0.15), 3); leafP(s, seg(t, 0.12, 0.3)); pathP(s, seg(t, 0.3, 0.55));
      if (t > 0.55) shareP(s, seg(t, 0.55, 0.75), 3);
      if (t > 0.75) bytesP(s, seg(t, 0.75, 1), 3);
    } },
  { head: 'Call 3 · publish, unmount',
    say: 'Docker’s layer for call 3 holds no file data at all, only a whiteout, yet the next call still stands on one more plate.',
    dur: 1600, apply(s, t) { s.extract = EXTRACT; finishP(s, t, 3, 2); } },
  { head: 'Call 4 · create notes.md',
    say: 'Call 4 adds a 4 KiB file: the last leaf splits in two. 6 pages, 36,909 bytes, more than Docker’s 4,096: a small change still costs a path.',
    dur: 3800, apply(s, t) {
      s.extract = EXTRACT;
      begin(s, 4, 'c4'); sealP(s, seg(t, 0, 0.15), 4); leafP(s, seg(t, 0.12, 0.3)); pathP(s, seg(t, 0.3, 0.55));
      if (t > 0.55) shareP(s, seg(t, 0.55, 0.75), 4);
      if (t > 0.75) bytesP(s, seg(t, 0.75, 1), 4);
    } },
  { head: 'Call 4 · publish, unmount',
    say: 'The head moves on. Four calls and a merge have stored 168,105 bytes in all; Docker has archived 54,427,648 and stacked 3 plates.',
    dur: 1600, apply(s, t) { s.extract = EXTRACT; finishP(s, t, 4, 3); } },
  { head: 'Calls 5 to 130',
    say: 'From call 5 on, each call edits one more line of lib/big.txt: 3 new pages every time, at call 130 as at call 5. Docker tars 24 MiB and adds a plate.',
    dur: 7000, apply(s, t) {
      s.extract = EXTRACT;
      const k = Math.floor((LAST - 4) * t + 1e-9);
      s.ffCall = 4 + Math.max(1, k);
      s.label = `c${s.ffCall}`;
      s.call = 'ff'; s.sealed = CALLS.ff.rows; s.sealedA = 1;
      Object.assign(s, { nLeaf: 1, nBranch: 1, nRoot: 1, share: 1, filesA: 1, slide: 0, sweep: 1, stored: STORE.ff, docker: DOCKER.ff, newPages: 3 });
      s.lfTotal += k * STORE.ff; s.dkTotal += k * DOCKER.ff; s.plates = 3 + k;
      s.headName = s.label; s.base = `c${s.ffCall - 1}`;
    } },
  { head: 'After call 130',
    say: 'By call 130 LayerFS has stored 7.07 MB, its tree still 3 levels deep. Docker archived 3.23 GB, and call 131 would stand on 129 plates: refused.',
    dur: 900, apply(s, t) { s.over = ease(t); s.extract = EXTRACT; } },
];

function stateAt(k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    s.over = 0;
    STEPS[j].apply(s, j === k ? t : 1);
    if (STEPS[j].head) s.head = STEPS[j].head;
  }
  return s;
}

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
  const rect = (x, y, w, h, style, rx = 3) => add(svg('rect', { x, y, width: Math.max(0, w), height: h, rx, style }));
  const line = (x1, y1, x2, y2, style) => add(svg('line', { x1, y1, x2, y2, style }));
  const call = s.call != null ? CALLS[s.call] : null;
  const newBranches = call ? call.branches : [];
  const newLeaves = call ? Object.fromEntries(call.leaves) : {};
  const sharedFill = (a) => (a > 0 ? mix(GREEN, 6 + 20 * a) : SURFACE);
  const sharedStroke = (a) => (a > 0.5 ? GREEN : MUTED);

  // header
  text(10, 18, s.head, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  text(W - 6, 18, `head ${s.headName}`, `fill: ${TONE}; font-weight: 700`, 'end');

  // the Notebook's sealed page
  if (s.sealed && s.sealedA > 0) {
    const g = add(svg('g', { style: `opacity: ${s.sealedA}` }));
    g.append(svg('rect', { x: 10, y: 28, width: W - 16, height: 24, rx: 4, style: `fill: ${mix(BLUE, 10)}; stroke: ${BLUE}; stroke-width: 1.4` }));
    g.append(svg('text', { x: 16, y: 44, style: `font-size: 11px; font-weight: 700; fill: ${BLUE}` }, 'sealed'));
    let x = 62;
    for (const r of s.sealed) {
      const w = Math.max(54, r.length * 5.6 + 10);
      g.append(svg('rect', { x, y: 32, width: w, height: 16, rx: 3, style: `fill: ${mix(BLUE, 22)}; stroke: ${BLUE}; stroke-width: 1` }));
      g.append(svg('text', { x: x + w / 2, y: 44, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${INK}` }, r));
      x += w + 4;
    }
  } else {
    text(10, 44, !s.started ? 'no Workspace mounted yet' : 'Notebook deleted at unmount', `fill: ${MUTED}; font-style: italic`);
  }

  // roots: the old root (the Base), and the new one sliding into its place
  const slide = s.slide;
  const oldA = 1 - slide;
  const newRootX = lerp(NEW_X, OLD_X, slide);
  const rootBox = (x, label, style, a = 1, textStyle = `fill: ${INK}`) => {
    const g = add(svg('g', { style: `opacity: ${a}` }));
    g.append(svg('rect', { x: x - 30, y: ROOT_Y - 10, width: 60, height: 20, rx: 4, style }));
    g.append(svg('text', { x, y: ROOT_Y + 4, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; ${textStyle}` }, label));
  };
  text(10, ROOT_Y + 4, 'root', `fill: ${MUTED}; font-style: italic`);

  // edges of the old tree
  const edgeOld = `stroke: ${RULE}; stroke-width: 1.1`;
  for (let k = 0; k < 6; k += 1) {
    line(OLD_X, ROOT_Y + 10, BX[k], BR_Y - 8, `${edgeOld}; opacity: ${oldA}`);
    line(BX[k], BR_Y + 8, BX[k] - 12, LF_Y - 7, edgeOld);
    line(BX[k], BR_Y + 8, BX[k] + 12, LF_Y - 7, edgeOld);
  }
  // edges of the new tree: green to what it shares, dark to its own new pages
  if (s.nRoot > 0) {
    for (let k = 0; k < 6; k += 1) {
      const mine = newBranches.includes(k);
      const tx = mine ? BX[k] + 5 * (1 - slide) : BX[k];
      const a = mine ? s.nRoot : s.nRoot * s.share;
      if (a <= 0) continue;
      const tip = mine ? 1 : s.share;
      line(newRootX, ROOT_Y + 10, lerp(newRootX, tx, tip), lerp(ROOT_Y + 10, BR_Y - 8 - 5 * (1 - slide) * (mine ? 1 : 0), tip),
        `stroke: ${mine ? INK : GREEN}; stroke-width: ${mine ? 1.6 : 1.5}; opacity: ${a}`);
    }
  }
  if (s.nBranch > 0) {
    for (const k of newBranches) {
      for (const i of [0, 1]) {
        const slot = `${k}-${i}`;
        const mine = slot in newLeaves;
        const a = mine ? s.nBranch : s.nBranch * s.share;
        if (a <= 0) continue;
        const off = 5 * (1 - slide);
        line(BX[k] + off, BR_Y + 8 - off, leafX(slot) + (mine ? off : 0), LF_Y - 7 - (mine ? off : 0),
          `stroke: ${mine ? INK : GREEN}; stroke-width: ${mine ? 1.6 : 1.4}; opacity: ${a}`);
      }
    }
  }

  // branch pages
  for (let k = 0; k < 6; k += 1) {
    const mine = newBranches.includes(k) && s.nBranch > 0;
    const shareA = mine ? 0 : s.share;
    const style = mine
      ? `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 3 2; opacity: ${1 - slide}`
      : `fill: ${sharedFill(shareA)}; stroke: ${sharedStroke(shareA)}; stroke-width: 1.2`;
    rect(BX[k] - 22, BR_Y - 8, 44, 16, style);
  }
  // leaf pages
  text(10, LF_Y + 28, '1 root, 6 branches, 700 leaves (12 drawn)', `fill: ${MUTED}; font-style: italic`);
  for (let k = 0; k < 6; k += 1) {
    for (const i of [0, 1]) {
      const slot = `${k}-${i}`;
      const mine = slot in newLeaves && s.nLeaf > 0;
      const shareA = mine ? 0 : s.share;
      const style = mine
        ? `fill: ${FIG}; stroke: ${MUTED}; stroke-width: 1; stroke-dasharray: 3 2; opacity: ${1 - slide}`
        : `fill: ${sharedFill(shareA)}; stroke: ${sharedStroke(shareA)}; stroke-width: 1.1`;
      if (slot === '5-1' && s.notes) {
        // after call 4 the last leaf is two pages
        rect(leafX(slot) - 10, LF_Y - 7, 9.5, 14, style, 2);
        rect(leafX(slot) + 0.5, LF_Y - 7, 9.5, 14, style, 2);
      } else rect(leafX(slot) - 10, LF_Y - 7, 20, 14, style, 2);
    }
  }
  // new pages, drawn as fresh cards over the ones they replace
  const card = (x, y, w, h, a, label) => {
    if (a <= 0) return;
    const off = 5 * (1 - slide);
    const g = add(svg('g', { style: `opacity: ${a}` }));
    g.append(svg('rect', { x: x + off, y: y - off, width: w, height: h, rx: 3, style: `fill: ${FIG}; stroke: ${INK}; stroke-width: 2` }));
    if (label) g.append(svg('text', { x: x + off + w / 2, y: y - off + h - 4, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${INK}` }, label));
  };
  for (const [slot, how] of call ? call.leaves : []) {
    const x = leafX(slot) - 10;
    if (how === 'split') { card(x - 5, LF_Y - 7, 10, 14, s.nLeaf); card(x + 6, LF_Y - 7, 10, 14, s.nLeaf); } else card(x, LF_Y - 7, 20, 14, s.nLeaf);
    const tag = call.tag[slot];
    if (tag && slide < 1) {
      const g = add(svg('g', { style: `opacity: ${s.nLeaf * (1 - slide)}` }));
      g.append(svg('text', { x: Math.min(leafX(slot) + 3, W - 30), y: LF_Y + 15, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 600; fill: ${INK}` }, how === 'join' ? '2 → 1' : tag));
    }
  }
  for (const k of newBranches) card(BX[k] - 22, BR_Y - 8, 44, 16, s.nBranch, 'new');

  // root boxes
  rootBox(OLD_X, s.base, `fill: ${SURFACE}; stroke: ${MUTED}; stroke-width: 1.4`, oldA, `fill: ${MUTED}`);
  if (oldA > 0) text(OLD_X, ROOT_Y - 15, s.nRoot > 0 && s.started ? 'old root' : 'the Base', `fill: ${MUTED}; opacity: ${oldA}`, 'middle');
  if (s.nRoot > 0 && s.label) {
    const g = add(svg('g', { style: `opacity: ${s.nRoot}` }));
    const x = newRootX + 5 * (1 - slide);
    g.append(svg('rect', { x: x - 30, y: ROOT_Y - 15, width: 60, height: 20, rx: 4, style: `fill: ${FIG}; stroke: ${INK}; stroke-width: 2` }));
    g.append(svg('text', { x, y: ROOT_Y - 1, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${INK}` }, s.label));
    g.append(svg('text', { x: x + 36, y: ROOT_Y - 1, style: `font-size: 11px; fill: ${INK}; opacity: ${1 - slide}` }, 'new root'));
  }
  // the merge note (agent B)
  if (s.merge > 0) {
    const g = add(svg('g', { style: `opacity: ${s.merge}` }));
    g.append(svg('rect', { x: NEW_X - 34, y: ROOT_Y - 15, width: 108, height: 20, rx: 4, style: `fill: ${mix(GREEN, 20)}; stroke: ${GREEN}; stroke-width: 1.6` }));
    g.append(svg('text', { x: NEW_X + 20, y: ROOT_Y - 1, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${INK}` }, 'B merged: 3 pages'));
  }

  // files and listings: shared, or new this call
  text(10, 230, 'files', `fill: ${MUTED}; font-style: italic`);
  for (const f of FILES) {
    const present = f.id !== 'notes' || s.notes || (call && call.files.notes);
    const mine = call && call.files[f.id] && s.filesA > 0;
    let style;
    if (!present) style = `fill: none; stroke: ${RULE}; stroke-width: 1; stroke-dasharray: 3 2`;
    else if (mine) style = `fill: ${FIG}; stroke: ${INK}; stroke-width: 2`;
    else style = `fill: ${sharedFill(s.share)}; stroke: ${sharedStroke(s.share)}; stroke-width: 1.1`;
    rect(f.x - 28, 220, 56, 16, style);
    text(f.x, 232, f.label, `fill: ${present ? INK : MUTED}; font-weight: ${mine ? 700 : 400}`, 'middle');
    if (mine) text(f.x, 249, call.files[f.id], `fill: ${INK}; font-weight: 600; opacity: ${s.filesA}`, 'middle');
  }
  if (s.share > 0) text(10, 249, 'green: shared', `fill: ${GREEN}; font-weight: 600; opacity: ${s.share}`);

  // the strip: the same call's commit, bytes to scale, and the plates under the next call
  const sy = 266;
  line(10, sy, W - 6, sy, `stroke: ${RULE}; stroke-width: 1`);
  const BX0 = 84;
  const BW = 170;
  const SCALE = 30e6;
  const X = (b) => BX0 + BW * Math.min(b, SCALE) / SCALE;
  const callName = s.merge > 0 ? 'agent B’s commit' : s.call === 'ff' ? `call ${s.ffCall}’s commit` : s.call ? `call ${s.call}’s commit` : 'the commit';
  text(10, sy + 16, `What ${callName} writes`, `fill: ${INK}; font-weight: 700`);
  const showing = s.call != null || s.merge > 0;
  text(10, sy + 35, 'LayerFS', `fill: ${INK}; font-weight: 600`);
  rect(BX0, sy + 25, BW, 13, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 2);
  if (showing && s.stored && s.sweep > 0) rect(BX0, sy + 25, Math.max(2.5, X(s.stored * s.sweep) - BX0), 13, `fill: ${INK}`, 2);
  text(W - 6, sy + 35, showing && s.sweep > 0 ? `${fmt(s.stored * s.sweep)} B` : '–', `fill: ${INK}; font-weight: 700`, 'end');
  text(10, sy + 54, 'Docker', `fill: ${RED}; font-weight: 600`);
  rect(BX0, sy + 44, BW, 13, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 2);
  let dk = '–';
  if (s.merge > 0) {
    rect(BX0, sy + 44, BW, 13, `fill: ${RED}; opacity: ${s.merge}`, 2);
    text(BX0 + BW / 2, sy + 54, 'a merged tree, extracted ▸', `fill: ${FIG}; font-weight: 700; opacity: ${s.merge}`, 'middle');
    dk = `${fmt(s.extract)} B`;
  } else if (s.call != null && s.sweep > 0) {
    if (s.docker) rect(BX0, sy + 44, Math.max(2, X(s.docker * s.sweep) - BX0), 13, `fill: ${RED}`, 2);
    dk = `${fmt(s.docker * s.sweep)} B`;
  }
  text(W - 6, sy + 54, dk, `fill: ${RED}; font-weight: 700`, 'end');
  text(BX0, sy + 70, '0', `fill: ${MUTED}`, 'middle');
  line(X(25165824), sy + 58, X(25165824), sy + 61, `stroke: ${MUTED}; stroke-width: 1`);
  text(X(25165824), sy + 70, '24 MiB', `fill: ${MUTED}`, 'middle');
  // plates under the next call
  const PX = (v) => BX0 + BW * Math.min(v, 140) / 140;
  text(10, sy + 90, 'Under the next call’s mount', `fill: ${INK}; font-weight: 700`);
  text(10, sy + 108, 'LayerFS', `fill: ${INK}; font-weight: 600`);
  rect(BX0, sy + 98, BW, 13, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 2);
  rect(BX0, sy + 98, 3, 13, `fill: ${INK}`, 1);
  text(W - 6, sy + 108, '1 root', `fill: ${INK}; font-weight: 700`, 'end');
  text(10, sy + 126, 'overlayfs', `fill: ${RED}; font-weight: 600`);
  rect(BX0, sy + 116, BW, 13, `fill: ${SURFACE}; stroke: ${RULE}; stroke-width: 1`, 2);
  const over = s.plates > DOCKER_MAX;
  rect(BX0, sy + 116, Math.max(2, PX(s.plates) - BX0), 13, `fill: ${over ? RED : mix(RED, 45)}`, 2);
  if (s.plates <= 12) for (let i = 1; i < s.plates; i += 1) line(PX(i), sy + 116, PX(i), sy + 129, `stroke: ${FIG}; stroke-width: 1`);
  line(PX(DOCKER_MAX), sy + 113, PX(DOCKER_MAX), sy + 133, `stroke: ${INK}; stroke-width: 1.4`);
  text(PX(DOCKER_MAX), sy + 143, `Docker’s limit, ${DOCKER_MAX}`, `fill: ${MUTED}`, 'middle');
  text(W - 6, sy + 126, `${fmt(s.plates)} plate${s.plates > 1 ? 's' : ''}${over ? ' ✗' : ''}`, `fill: ${RED}; font-weight: 700`, 'end');
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'The Base’s inode table as a tree of pages. Each call’s commit writes new pages only on the paths to what the call changed, and the new root points at every other page of the old tree, shared, not copied. A strip below sets the bytes against Docker’s archive of the same call and counts the plates overlayfs stacks.' });
  const stage = svg('g', { style: 'stroke: none' });
  view.append(stage);
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats');
  stats.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sPages = stat('new inode pages this call');
  const sPlates = stat('overlayfs plates under the next call');
  const sStored = stat('LayerFS stored so far (modelled)');
  const sDocker = stat('Docker archived so far');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let k = 0;
  let t = 1;
  let mode = 'idle';     // idle | playing | paused
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;

  function render() {
    const s = stateAt(k, t);
    draw(stage, s);
    sPages.textContent = s.call != null && s.nLeaf > 0 ? `${s.newPages || '…'} of 707` : '–';
    sPlates.textContent = fmt(s.plates);
    sStored.textContent = mb(s.lfTotal);
    sDocker.textContent = mb(s.dkTotal);
    if (say.textContent !== STEPS[k].say) say.textContent = STEPS[k].say;
    step.disabled = k >= STEPS.length - 1;
    play.textContent = mode === 'playing' ? 'Pause' : 'Play';
  }
  function tick(now) {
    if (!figure.isConnected || !running) return;
    if (mode === 'paused') return;
    t = Math.min(1, t + Math.max(0, now - last) / STEPS[k].dur);
    last = now;
    render();
    if (t < 1) { frame = requestAnimationFrame(tick); return; }
    running = false;
    settled();
  }
  function settled() {
    if (mode !== 'playing') return;
    if (k >= STEPS.length - 1) { mode = 'idle'; render(); return; }
    timer = setTimeout(() => go(k + 1), dwell(STEPS[k].say));
  }
  function go(next) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    k = next;
    if (still.matches || !STEPS[k].dur) {
      t = 1; running = false; render(); settled(); return;
    }
    t = 0; running = true; last = performance.now();
    render();
    frame = requestAnimationFrame(tick);
  }

  step.addEventListener('click', () => {
    if (mode !== 'idle') mode = 'idle';
    if (running) { cancelAnimationFrame(frame); running = false; }
    if (k < STEPS.length - 1) go(k + 1); else render();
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
    if (k >= STEPS.length - 1) { k = 0; t = 1; }
    render();
    if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else timer = setTimeout(() => go(k + 1), k === 0 ? 300 : 900);
  });
  reset.addEventListener('click', () => {
    mode = 'idle'; running = false; cancelAnimationFrame(frame); clearTimeout(timer); k = 0; t = 1; render();
  });

  render();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="commit"]')) mount(img);
