// The movable version of copying.svg.
//
// Node copying on a doubly linked list, one step at a time. Each node is a card:
// its version stamp, its value, its original next and prev pointers, and e = 2
// extra fields. Every node has at most p = 2 predecessors. Updates 1 to 3 insert
// X, Y and Z, and their pointer changes fill extra fields. Update 4 changes the
// value in Y: Y is copied, and the copying spreads to its full predecessors B
// and X, while A and Z take one extra entry each. The readout keeps the
// potential of the paper's analysis (used extra fields in live nodes) and the
// amortized cost of the update (nodes made plus the change in potential). The
// "Read version" buttons follow the next pointers from A as that version sees
// them. Nothing moves until a button is pressed, and with reduced motion
// nothing fades. Without JavaScript the plain picture stays.
//
// The final state is the one drawn by
// math-zen/tools/figures/making-data-structures-persistent.py.
const NS = 'http://www.w3.org/2000/svg';
const CW = 74;
const LH = 14;
const ROWY = [52, 178, 304];
const COLX = (c) => 14 + 80 * c;
// One row of seven cards on a wide screen; on a phone the list wraps after X,
// so that the cards stay readable. The copies sit under their originals.
const WIDE = { box: '0 0 584 286', place: { A: [0, 0], B: [1, 0], Y: [2, 0], X: [3, 0], Z: [4, 0], C: [5, 0], D: [6, 0], 'B′': [1, 1], 'Y′': [2, 1], 'X′': [3, 1] } };
const NARROW = { box: '0 0 344 412', place: { A: [0, 0], B: [1, 0], Y: [2, 0], X: [3, 0], 'B′': [1, 1], 'Y′': [2, 1], 'X′': [3, 1], Z: [0, 2], C: [1, 2], D: [2, 2] } };
const GAP = 1500; // between steps while playing, ms

const START = {
  A: { stamp: 0, val: 1, next: 'B', prev: null },
  B: { stamp: 0, val: 2, next: 'C', prev: 'A' },
  C: { stamp: 0, val: 3, next: 'D', prev: 'B' },
  D: { stamp: 0, val: 4, next: null, prev: 'C' },
};
// Each step: the version it builds, what it does, and what to say.
const STEPS = [
  { v: 1, create: 'X', val: 5, next: 'C', prev: 'B', say: 'Update 1 inserts X between B and C. X is a new node, so its fields are written in place, and it is stamped 1.' },
  { v: 1, entry: 'B', f: 'next', t: 'X', say: 'B.next must point to X from version 1 on. B belongs to version 0, so the change goes into one of its two extra fields, stamped 1. A reader of version 0 skips it.' },
  { v: 1, entry: 'C', f: 'prev', t: 'X', say: 'C.prev → X goes into an extra field of C in the same way. Update 1 made one node and used two extra fields.' },
  { v: 2, create: 'Y', val: 6, next: 'X', prev: 'B', say: 'Update 2 inserts Y between B and X.' },
  { v: 2, entry: 'B', f: 'next', t: 'Y', say: 'B.next → Y takes B’s second extra field. B is now full.' },
  { v: 2, entry: 'X', f: 'prev', t: 'Y', say: 'X was made in version 1, not 2, so X.prev → Y also goes into an extra field.' },
  { v: 3, create: 'Z', val: 7, next: 'C', prev: 'X', say: 'Update 3 inserts Z between X and C.' },
  { v: 3, entry: 'X', f: 'next', t: 'Z', say: 'X.next → Z fills X.' },
  { v: 3, entry: 'C', f: 'prev', t: 'Z', say: 'C.prev → Z fills C. Three nodes are full now, B, X and C, and the potential is 6: six used extra fields in live nodes.' },
  { v: 4, copy: 'Y', as: 'Y′', set: { val: 8 }, say: 'Update 4 changes the value in Y to 8. A node holds one version of each value, so Y is copied: Y′, stamped 4, takes Y’s newest fields with the new value. Y is dead now, and every pointer to Y in version 4 must move to Y′.' },
  { v: 4, copy: 'B', as: 'B′', set: { next: 'Y′' }, say: 'B points to Y. Moving that pointer needs an extra field, but B is full, so B is copied too. B′ holds next → Y′ in an original field and starts with empty extra fields.' },
  { v: 4, copy: 'X', as: 'X′', set: { prev: 'Y′' }, say: 'X points back to Y, and X is full as well: X is copied to X′, with prev → Y′.' },
  { v: 4, entry: 'A', f: 'next', t: 'B′', say: 'A pointed to B, which now has a copy. A has a free extra field: one entry, stamped 4, and the copying stops here.' },
  { v: 4, fix: 'Y′', set: { prev: 'B′', next: 'X′' }, say: 'Y′ was made in this update, so its pointers to B and X are simply overwritten to B′ and X′.' },
  { v: 4, entry: 'Z', f: 'prev', t: 'X′', say: 'Z.prev moves to X′ in a free extra field of Z. Update 4 made 3 nodes, but the potential fell from 6 to 4: B and X died with 4 used fields, and A and Z used 2. Its amortized cost is 3 − 2 = 1.' },
];

// Replay the steps once: STATES[n] is the structure after n steps.
const STATES = [];
{
  const clone = (s) => JSON.parse(JSON.stringify(s));
  let s = { nodes: Object.fromEntries(Object.entries(START).map(([k, n]) => [k, { ...n, extra: [], copy: null }])) };
  STATES.push(clone(s));
  for (const st of STEPS) {
    s = clone(s);
    const n = s.nodes;
    if (st.create) n[st.create] = { stamp: st.v, val: st.val, next: st.next, prev: st.prev, extra: [], copy: null };
    if (st.entry) n[st.entry].extra.push([st.v, st.f, st.t]);
    if (st.copy) {
      const old = n[st.copy];
      const newest = (f) => old.extra.filter((e) => e[1] === f).reduce((v, e) => e[2], old[f]);
      n[st.as] = { stamp: st.v, val: old.val, next: newest('next'), prev: newest('prev'), extra: [], copy: null, ...st.set };
      old.copy = st.as;
    }
    if (st.fix) Object.assign(n[st.fix], st.set);
    STATES.push(s);
  }
}
const LAST = {}; // version -> index of the state that completes it
STEPS.forEach((st, i) => { LAST[st.v] = i + 1; });
LAST[0] = 0;

const potential = (s) => Object.values(s.nodes).filter((n) => !n.copy).reduce((sum, n) => sum + n.extra.length, 0);
const count = (s) => Object.keys(s.nodes).length;
// The list of a version, read forward from A. Also says, for each card on the
// way, which next entry it used: -1 for the original pointer, else the index
// of the extra field.
function readWith(s, version) {
  const out = [];
  const used = {};
  for (let k = 'A'; k && out.length < 12;) {
    const node = s.nodes[k];
    let best = node.stamp;
    let val = node.next;
    let at = -1;
    node.extra.forEach(([stamp, g, t], i) => { if (g === 'next' && stamp > best && stamp <= version) { best = stamp; val = t; at = i; } });
    out.push(k);
    used[k] = at;
    k = val;
  }
  return { out, used };
}
const read = (s, version) => readWith(s, version).out;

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
const MONO = 'font-family: var(--font-mono); font-size: 11.5px';

function mount(img) {
  const figure = html('figure', 'live live-wide');
  const { box: viewBox, place: PLACE } = (img.parentElement?.clientWidth ?? 600) < 520 ? NARROW : WIDE;
  const view = svg('svg', { viewBox, role: 'img', 'aria-label': 'Node copying on a doubly linked list of four nodes with two extra fields per node: three insertions fill extra fields, and a change of value copies a node and then its two full predecessors.' });
  const readLine = svg('text', { x: 14, y: 24, style: 'fill: var(--color-ink); font-size: 12.5px' });
  view.append(readLine);

  const cards = {};
  for (const [k, [c, r]] of Object.entries(PLACE)) {
    const x = COLX(c);
    const y = ROWY[r];
    const g = svg('g');
    const ring = svg('rect', { x: x - 4, y: y - 4, width: CW + 8, height: LH * 6 + 16, rx: 8, style: 'fill: none; stroke: var(--color-accent); stroke-width: 2' });
    const box = svg('rect', { x, y, width: CW, height: LH * 6 + 8, rx: 5, style: 'stroke-width: 1.3' });
    const tint = svg('rect', { x, y, width: CW, height: LH * 6 + 8, rx: 5, style: 'stroke: none' });
    const name = svg('text', { x: x + 6, y: y + 15, style: 'fill: var(--color-ink); font-weight: 600; font-size: 12px' }, k);
    const stamp = svg('text', { x: x + CW - 6, y: y + 15, 'text-anchor': 'end', style: 'font-size: 11px' });
    const rows = [1, 2, 3].map((n) => svg('text', { x: x + 6, y: y + 15 + LH * n, style: `${MONO}; fill: var(--color-ink)` }));
    const slots = [4, 5].map((n) => {
      const yy = y + 15 + LH * n;
      g.append(svg('line', { x1: x + 4, y1: yy + 3, x2: x + CW - 4, y2: yy + 3, style: 'stroke: var(--color-rule); stroke-dasharray: 2 2' }));
      return svg('text', { x: x + 6, y: yy, style: MONO });
    });
    const badge = svg('g', { style: 'color: var(--color-plot-blue)' });
    const badgeNum = svg('text', { x: x + CW, y: y + 4.5, 'text-anchor': 'middle', style: 'fill: var(--color-figure); font-size: 12px; font-weight: 600' });
    badge.append(svg('circle', { cx: x + CW, cy: y, r: 9, style: 'fill: currentColor' }), badgeNum);
    g.append(ring, box, tint, name, stamp, ...rows, ...slots, badge);
    let arrow = null;
    if (r === 0 && PLACE[`${k}′`]) {
      const cx = x + CW / 2;
      arrow = svg('g', { style: 'color: var(--color-plot-rule)' });
      arrow.append(
        svg('line', { x1: cx, y1: y + LH * 6 + 8, x2: cx, y2: ROWY[1] - 7, style: 'stroke: currentColor; stroke-width: 1.3; stroke-dasharray: 4 3' }),
        svg('path', { d: `M${cx} ${ROWY[1] - 1}L${cx - 3.5} ${ROWY[1] - 7}L${cx + 3.5} ${ROWY[1] - 7}Z`, style: 'fill: currentColor' }),
      );
      view.append(arrow);
    }
    view.append(g);
    cards[k] = { g, ring, box, tint, stamp, rows, slots, arrow, badge, badgeNum };
  }

  const key = html('ul', 'live-key');
  for (const [cls, words] of [['live-goal', 'made or written in the version being built'], ['live-rule', 'full or dead: copied, with a dashed copy pointer']]) {
    const item = html('li');
    item.append(html('i', cls), words);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Read version'));
  const pick = [0, 1, 2, 3, 4].map((v) => {
    const b = html('button', null, String(v));
    b.type = 'button';
    b.addEventListener('click', () => { reading = reading === v ? null : v; draw(); });
    choice.append(b);
    return b;
  });
  options.append(choice);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const versionOut = stat('update');
  const madeOut = stat('nodes made');
  const phiOut = stat('potential Φ');
  const amortOut = stat('amortized cost');
  const amortName = amortOut.previousSibling;
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let done = 0;
  let reading = null; // a version whose read path is shown
  let playing = false;
  let timer = 0;

  function draw() {
    const s = STATES[done];
    const st = done ? STEPS[done - 1] : null;
    const v = st ? st.v : 0;
    const complete = Object.entries(LAST).filter(([, i]) => i <= done).map(([k]) => Number(k));
    const newest = Math.max(...complete);
    if (reading != null && !complete.includes(reading)) reading = null;
    const shownVersion = reading ?? newest;
    const { out: path, used } = readWith(s, shownVersion);
    const building = st && LAST[v] > done;
    const touched = new Set(st ? [st.create, st.entry, st.as, st.copy, st.fix].filter(Boolean) : []);

    for (const [k, card] of Object.entries(cards)) {
      const n = s.nodes[k];
      card.g.style.transition = still.matches ? 'none' : 'opacity 0.4s ease';
      card.g.style.visibility = n ? 'visible' : 'hidden';
      card.g.style.opacity = n ? (n.copy ? '0.6' : '1') : '0';
      if (card.arrow) card.arrow.style.display = n && n.copy ? '' : 'none';
      if (!n) continue;
      const fresh = n.stamp === v && done > 0 && v > 0 && !n.copy;
      const full = n.extra.length >= 2 || n.copy;
      card.box.style.fill = 'var(--color-figure)';
      card.box.style.stroke = fresh ? 'var(--color-plot-goal)' : full ? 'var(--color-plot-rule)' : 'var(--color-ink)';
      card.tint.style.fill = fresh ? 'var(--color-plot-goal)' : full ? 'var(--color-plot-rule)' : 'none';
      card.tint.style.fillOpacity = fresh ? '0.14' : full ? '0.14' : '0';
      card.stamp.textContent = `v${n.stamp}`;
      const vals = [`val ${n.val}`, `next ${n.next ?? '—'}`, `prev ${n.prev ?? '—'}`];
      const onPath = reading != null && k in used;
      card.badge.style.display = onPath ? '' : 'none';
      card.badgeNum.textContent = onPath ? String(path.indexOf(k) + 1) : '';
      card.rows.forEach((t, i) => {
        t.textContent = vals[i];
        const lit = onPath && i === 1 && used[k] === -1;
        t.style.fill = lit ? 'var(--color-plot-blue)' : 'var(--color-ink)';
        t.style.fontWeight = lit ? '600' : '400';
      });
      card.slots.forEach((t, i) => {
        const e = n.extra[i];
        t.textContent = e ? `${e[0]} ${e[1]} ${e[2]}` : '';
        const lit = onPath && used[k] === i;
        t.style.fill = lit ? 'var(--color-plot-blue)' : e && e[0] === v && done > 0 ? 'var(--color-plot-goal)' : 'var(--color-ink)';
        t.style.fontWeight = lit || (e && st && st.entry === k && i === n.extra.length - 1) ? '600' : '400';
      });
      card.ring.style.display = (reading == null ? touched.has(k) : path.includes(k)) ? '' : 'none';
      card.ring.style.stroke = reading != null ? 'var(--color-plot-blue)' : 'var(--color-accent)';
    }
    readLine.textContent = `${building && reading == null ? 'last finished ' : ''}version ${shownVersion}:  ${path.join(' → ')}`;
    pick.forEach((b, i) => {
      b.disabled = !complete.includes(i);
      b.setAttribute('aria-pressed', String(i === reading));
    });

    const first = STEPS.findIndex((x) => x.v === v); // the state before this update is STATES[first]
    const before = v ? STATES[first] : s;
    const made = count(s) - count(before);
    const dphi = potential(s) - potential(before);
    versionOut.textContent = v ? `${v} of 4` : '—';
    madeOut.textContent = String(made);
    phiOut.textContent = String(potential(s));
    const minus = (x) => (x < 0 ? `−${-x}` : String(x));
    amortOut.textContent = v && !building ? `${made} ${dphi < 0 ? '−' : '+'} ${Math.abs(dphi)} = ${minus(made + dphi)}` : '…';
    amortName.textContent = v && !building ? 'amortized cost' : 'amortized, at the end';

    let text = st ? st.say : 'Version 0 is the list A, B, C, D. Each card has two extra fields, still empty. Press Step for one step, or Play to run four updates.';
    if (reading != null) text = `Reading version ${reading}: start at A; on each card take the next entry with the largest stamp up to ${reading}, or the original pointer if there is none (in blue). The cards are numbered in reading order: ${path.join(', ')}.`;
    if (say.textContent !== text) say.textContent = text;
    step.disabled = done >= STEPS.length;
  }

  function advance() {
    if (done >= STEPS.length) return false;
    done += 1;
    reading = null;
    draw();
    return true;
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || done >= STEPS.length) { stop(); draw(); return; }
    timer = setTimeout(next, GAP);
  }
  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (done >= STEPS.length) done = 0;
    playing = true;
    play.textContent = 'Pause';
    next();
  });
  reset.addEventListener('click', () => { stop(); done = 0; reading = null; draw(); });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="copying"]')) mount(img);
