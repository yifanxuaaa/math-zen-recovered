// The movable version of diff3.svg.
//
// diff3 at work, one step at a time: the three versions as columns, the matching
// of O with A, the matching of O with B, the lines sliding into chunks around the
// sync points (lines of O matched in both), then each chunk classified and its
// lines written to the merged file. Two examples: the recipe of the note and the
// warm-up example of Khanna, Kunal and Pierce (2007). Nothing moves until a button
// is pressed; with reduced motion each step appears at once. Without JavaScript the
// plain picture stays.
//
// The data are those printed by math-zen/tools/figures/three-way-merge.py.
const NS = 'http://www.w3.org/2000/svg';
const EXAMPLES = [
  { name: 'Recipe', A: ['eggs 2', 'flour 250', 'milk 300', 'salt', 'bake 25'], O: ['eggs 2', 'flour 200', 'milk 300', 'salt', 'bake 20'], B: ['eggs 2', 'flour 200', 'milk 300', 'sugar 50', 'salt', 'bake 30'], MA: [[1, 1], [3, 3], [4, 4]], MB: [[1, 1], [2, 2], [3, 3], [4, 5]], chunks: [['stable', [0, 1], [0, 1], [0, 1]], ['A', [1, 2], [1, 2], [1, 2]], ['stable', [2, 3], [2, 3], [2, 3]], ['B', [3, 3], [3, 3], [3, 4]], ['stable', [3, 4], [3, 4], [4, 5]], ['conflict', [4, 5], [4, 5], [5, 6]]] },
  { name: 'Khanna et al., Fig. 1', A: ['1', '4', '5', '2', '3', '6'], O: ['1', '2', '3', '4', '5', '6'], B: ['1', '2', '4', '5', '3', '6'], MA: [[1, 1], [2, 4], [3, 5], [6, 6]], MB: [[1, 1], [2, 2], [4, 3], [5, 4], [6, 6]], chunks: [['stable', [0, 1], [0, 1], [0, 1]], ['A', [1, 3], [1, 1], [1, 1]], ['stable', [3, 4], [1, 2], [1, 2]], ['conflict', [4, 5], [2, 5], [2, 5]], ['stable', [5, 6], [5, 6], [5, 6]]] },
];
const KIND = {
  stable: ['muted', 'stable', 'all three agree: copied as it is'],
  A: ['goal', 'changed in A', 'O and B agree, A differs: take A'],
  B: ['blue', 'changed in B', 'O and A agree, B differs: take B'],
  false: ['rule', 'false conflict', 'A and B made the same change'],
  conflict: ['rule', 'conflict', 'A, O and B all differ: keep all three between markers'],
};
const colour = (name) => (name === 'muted' ? 'var(--color-muted)' : `var(--color-plot-${name})`);

const W = 400;
const KX = 10;
const CX = [100, 198, 296];
const CW = 88;
const LH = 18;
const PAD = 6;
const Y0 = 58;
const SLIDE = 700;
const GAP = 1300;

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

function layout(ex) {
  const rows = [];
  let y = Y0;
  for (const [kind, a, o, b] of ex.chunks) {
    const h = Math.max(a[1] - a[0], o[1] - o[0], b[1] - b[0], 1) * LH + 2 * PAD;
    rows.push({ kind, spans: [a, o, b], y, h });
    y += h + 4;
  }
  const merged = [];
  rows.forEach((row, r) => {
    const [a, o, b] = row.spans.map((s, k) => [ex.A, ex.O, ex.B][k].slice(s[0], s[1]));
    const put = (lines, kind) => lines.forEach((text) => merged.push({ text, kind, row: r }));
    if (row.kind === 'stable') put(o, 'stable');
    else if (row.kind === 'A') put(a, 'A');
    else if (row.kind === 'B') put(b, 'B');
    else if (row.kind === 'false') put(a, 'false');
    else {
      put(['<<<<<<< A'], 'mark'); put(a, 'conflict'); put(['||||||| O'], 'mark'); put(o, 'conflict');
      put(['======='], 'mark'); put(b, 'conflict'); put(['>>>>>>> B'], 'mark');
    }
  });
  const outY = y + 34;
  return { rows, merged, outY, height: outY + merged.length * 17 + 12 };
}

function mount(img) {
  const figure = html('figure', 'live');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Example'));
  const picks = EXAMPLES.map((ex, k) => {
    const b = html('button', null, ex.name);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(k === 0));
    choice.append(b);
    return b;
  });
  const options = html('div', 'live-options');
  options.append(choice);

  let view = svg('svg');
  const key = html('ul', 'live-key');
  // grey lines are matches; filled swatches are the kinds of chunk
  const match = html('li');
  const line = html('i');
  line.style.borderColor = 'var(--color-muted)';
  match.append(line, 'equal lines matched');
  key.append(match);
  for (const kind of ['A', 'B', 'conflict']) {
    const item = html('li');
    const swatch = html('i');
    Object.assign(swatch.style, { width: '12px', height: '12px', borderTop: '0', borderRadius: '2px', background: colour(KIND[kind][0]), opacity: '0.55' });
    item.append(swatch, KIND[kind][1]);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const syncOut = stat('sync points');
  const chunkOut = stat('chunks');
  const mergedOut = stat('taken from one side');
  const conflictOut = stat('conflicts');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let ex;
  let lay;
  let parts; // the drawn pieces of the current example
  let stage = 0; // 0 inputs, 1 MA, 2 MB, 3 chunks cut, 3 + r: rows classified
  let slide = 1; // 0 packed, 1 in chunks (during stage 3)
  let playing = false;
  let timer = 0;
  let frame = 0;
  const last = () => 3 + lay.rows.length;

  function build(k) {
    ex = EXAMPLES[k];
    lay = layout(ex);
    picks.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    const next = svg('svg', { viewBox: `0 0 ${W} ${lay.height}`, role: 'img', 'aria-label': `diff3 on ${ex.name}: base O and versions A and B, cut into the chunks ${lay.rows.map((r) => KIND[r.kind][1]).join(', ')}, and the merged file.` });
    next.append(svg('text', { x: KX, y: 22, class: 'live-title' }, 'diff3: matchings, chunks, merge'));
    ['A', 'O (base)', 'B'].forEach((name, c) => next.append(svg('text', { x: CX[c], y: Y0 - 10, style: 'fill: var(--color-ink); font-weight: 600; font-size: 13px' }, name)));
    const bands = lay.rows.map((row) => {
      const g = svg('g');
      const rect = svg('rect', { x: KX - 4, y: row.y, width: W - KX - 4, height: row.h, rx: 4, style: 'stroke-width: 1' });
      const label = svg('text', { x: KX + 2, y: row.y + PAD + 13, style: 'font-size: 13px' }, KIND[row.kind][1]);
      g.append(rect, label);
      next.append(g);
      return { g, rect, label };
    });
    const linesA = svg('g');
    const linesB = svg('g');
    next.append(linesA, linesB);
    // cells: packed position (one after another) and position in its chunk row
    const cells = [[], [], []];
    const lists = [ex.A, ex.O, ex.B];
    lists.forEach((list, c) => list.forEach((text, i) => {
      const r = lay.rows.findIndex((row) => i >= row.spans[c][0] && i < row.spans[c][1]);
      const row = lay.rows[r];
      const parsed = row.y + PAD + (i - row.spans[c][0]) * LH;
      const packed = Y0 + PAD + i * (LH + 4);
      const g = svg('g');
      const rect = svg('rect', { x: CX[c], width: CW, height: LH - 2, rx: 2, style: 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1' });
      const label = svg('text', { x: CX[c] + 5, style: 'font-size: 13.5px; fill: var(--color-ink)' }, text);
      g.append(rect, label);
      next.append(g);
      cells[c].push({ rect, label, packed, parsed });
    }));
    const ma = ex.MA.map(() => linesA.appendChild(svg('line', { style: 'stroke: var(--color-muted); stroke-width: 1.4' })));
    const mb = ex.MB.map(() => linesB.appendChild(svg('line', { style: 'stroke: var(--color-muted); stroke-width: 1.4' })));
    const sync = new Set(ex.MA.map(([o]) => o).filter((o) => ex.MB.some(([p]) => p === o)));
    const heading = svg('text', { x: KX, y: lay.outY - 12, style: 'fill: var(--color-ink); font-weight: 600; font-size: 13px' }, 'merged file');
    next.append(heading);
    const out = lay.merged.map((line, j) => {
      const g = svg('g');
      const y = lay.outY + j * 17;
      const col = KIND[line.kind === 'mark' ? 'conflict' : line.kind][0];
      if (line.kind !== 'stable') g.append(svg('rect', { x: KX, y, width: 3, height: 15, style: `fill: ${colour(col)}` }));
      g.append(svg('text', { x: KX + 12, y: y + 12, style: `font-size: 13.5px; fill: ${line.kind === 'mark' ? colour('rule') : 'var(--color-ink)'}` }, line.text));
      next.append(g);
      return g;
    });
    view.replaceWith(next);
    view = next;
    parts = { bands, cells, ma, mb, sync, out, heading };
  }

  function draw() {
    const { bands, cells, ma, mb, sync, out } = parts;
    const t = stage >= 3 ? slide : 0;
    const y = (cell) => cell.packed + (cell.parsed - cell.packed) * t;
    cells.forEach((col, c) => col.forEach((cell, i) => {
      const top = y(cell);
      cell.rect.setAttribute('y', top + 1);
      cell.label.setAttribute('y', top + 13);
      const isSync = c === 1 && sync.has(i + 1) && stage >= 3;
      cell.rect.style.stroke = isSync ? 'var(--color-ink)' : 'var(--color-rule)';
      cell.rect.style.strokeWidth = isSync ? '1.6' : '1';
    }));
    const join = (lines, pairs, from, to, on) => pairs.forEach(([o, x], k) => {
      const [left, right] = from === 0 ? [cells[0][x - 1], cells[1][o - 1]] : [cells[1][o - 1], cells[2][x - 1]];
      lines[k].setAttribute('x1', CX[from] + CW);
      lines[k].setAttribute('y1', y(left) + LH / 2);
      lines[k].setAttribute('x2', CX[to]);
      lines[k].setAttribute('y2', y(right) + LH / 2);
      lines[k].style.display = on ? '' : 'none';
    });
    join(ma, ex.MA, 0, 1, stage >= 1);
    join(mb, ex.MB, 1, 2, stage >= 2);
    const done = Math.max(0, stage - 3);
    lay.rows.forEach((row, r) => {
      const { g, rect, label } = bands[r];
      const [col] = KIND[row.kind];
      g.style.display = stage >= 3 ? '' : 'none';
      g.style.opacity = String(t);
      const shown = r < done;
      rect.style.fill = shown ? colour(col) : 'none';
      rect.style.fillOpacity = shown ? (row.kind === 'stable' ? '0.05' : '0.13') : '0';
      rect.style.stroke = shown ? colour(col) : 'var(--color-rule)';
      rect.style.strokeOpacity = shown ? '0.55' : '1';
      rect.style.strokeDasharray = shown ? '' : '4 3';
      label.style.display = shown ? '' : 'none';
      label.style.fill = colour(col);
      label.style.fontWeight = row.kind === 'stable' ? '400' : '600';
    });
    out.forEach((g, j) => { g.style.display = lay.merged[j].row < done ? '' : 'none'; });
    // the picture ends under the last merged line shown, so no empty box waits for the end
    const lines = lay.merged.filter((m) => m.row < done).length;
    parts.heading.style.display = stage >= 4 ? '' : 'none';
    const bottom = stage >= 4 ? lay.outY + lines * 17 + 12 : lay.outY - 24;
    view.setAttribute('viewBox', `0 0 ${W} ${bottom}`);

    syncOut.textContent = stage >= 3 ? String(parts.sync.size) : '–';
    chunkOut.textContent = stage >= 3 ? String(lay.rows.length) : '–';
    const seen = lay.rows.slice(0, done);
    mergedOut.textContent = stage > 3 ? String(seen.filter((r) => r.kind === 'A' || r.kind === 'B').length) : '–';
    conflictOut.textContent = stage > 3 ? String(seen.filter((r) => r.kind === 'conflict' || r.kind === 'false').length) : '–';

    let text;
    if (stage === 0) text = `The base O and two versions edited from it, A and B. diff3 never compares A with B directly. Press Step to match O with A, or Play.`;
    else if (stage === 1) text = `A longest common subsequence of O and A: ${ex.MA.length} lines of O are matched to equal lines of A, in order, without crossing.${ex.name !== 'Recipe' ? ' There are two such matchings here; this is the one drawn in the paper’s Figure 1.' : ''}`;
    else if (stage === 2) text = `The same for O and B: ${ex.MB.length} lines matched.`;
    else if (stage === 3) text = `Lines of O matched in both (outlined) are sync points. Runs of consecutive sync points are stable chunks; what lies between two of them is an unstable chunk. The three columns slide into these ${lay.rows.length} chunks.`;
    else {
      const row = lay.rows[done - 1];
      const [, name, why] = KIND[row.kind];
      text = `Chunk ${done}, ${name}: ${why}.`;
      if (done === lay.rows.length) {
        const bad = lay.rows.filter((r) => r.kind === 'conflict' || r.kind === 'false').length;
        const clean = lay.rows.filter((r) => r.kind === 'A' || r.kind === 'B').length;
        text += ` Done: the stable chunks are copied, ${clean} ${clean === 1 ? 'chunk is' : 'chunks are'} taken from one side, and ${bad} ${bad === 1 ? 'conflict is' : 'conflicts are'} left for a person.`;
      }
    }
    if (say.textContent !== text) say.textContent = text;
    step.disabled = stage >= last() && slide >= 1;
  }

  function finish() {
    cancelAnimationFrame(frame);
    slide = 1;
  }
  function advance() {
    finish();
    if (stage >= last()) return false;
    stage += 1;
    if (stage === 3 && !still.matches) {
      slide = 0;
      const start = performance.now();
      const tick = (now) => {
        if (!figure.isConnected) return;
        const p = Math.min(1, (now - start) / SLIDE);
        slide = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
        draw();
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return true;
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance()) { stop(); draw(); return; }
    draw();
    if (stage >= last()) { stop(); draw(); return; }
    timer = setTimeout(next, GAP + (stage === 3 && !still.matches ? SLIDE : 0));
  }
  function restart(k) {
    stop();
    finish();
    stage = 0;
    if (k != null) build(k);
    draw();
  }

  step.addEventListener('click', () => { stop(); advance(); draw(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); finish(); draw(); return; }
    finish();
    if (stage >= last()) stage = 0;
    playing = true;
    play.textContent = 'Pause';
    next();
  });
  reset.addEventListener('click', () => restart());
  picks.forEach((b, k) => b.addEventListener('click', () => restart(k)));

  build(0);
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="diff3"]')) mount(img);
