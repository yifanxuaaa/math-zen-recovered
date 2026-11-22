// The movable version of table.svg.
//
// The dynamic-programming table of kitten (rows) and sitting (columns), filled one
// cell per Step (or a row at a time with Fill row) from its three neighbours, then traced back from the bottom-right
// corner to read off an alignment. Two tables: Levenshtein distance and longest
// common subsequence. Play runs the rest; Reset empties the table. Nothing moves
// until a button is pressed; reduced motion changes nothing here, since every step
// is drawn at once. Without JavaScript the plain picture stays.
//
// The strings are those of math-zen/tools/figures/edit-distance-and-lcs.py, which
// draws the same Levenshtein table and path in table.svg.
const NS = 'http://www.w3.org/2000/svg';
const A = 'kitten';
const B = 'sitting';
const n = A.length;
const m = B.length;

const C = 36;
const GX = 44;
const GY = 44;
const GAP = 260; // between fill steps while playing, ms
const GAP_BACK = 750; // between trace-back steps

function compute(mode) {
  const T = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  const from = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  for (let i = 0; i <= n; i += 1) T[i][0] = mode === 'lev' ? i : 0;
  for (let j = 0; j <= m; j += 1) T[0][j] = mode === 'lev' ? j : 0;
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const same = A[i - 1] === B[j - 1];
      if (mode === 'lev') {
        const diag = T[i - 1][j - 1] + (same ? 0 : 1);
        const up = T[i - 1][j] + 1;
        const left = T[i][j - 1] + 1;
        T[i][j] = Math.min(diag, up, left);
        from[i][j] = { diag, up, left };
      } else {
        T[i][j] = same ? T[i - 1][j - 1] + 1 : Math.max(T[i - 1][j], T[i][j - 1]);
        from[i][j] = { same, up: T[i - 1][j], left: T[i][j - 1], diag: T[i - 1][j - 1] };
      }
    }
  }
  // trace back from (n, m), preferring the diagonal
  const path = [[n, m]];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (mode === 'lev') {
      if (i && j && T[i][j] === T[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)) { i -= 1; j -= 1; }
      else if (i && T[i][j] === T[i - 1][j] + 1) i -= 1;
      else j -= 1;
    } else if (i && j && A[i - 1] === B[j - 1]) { i -= 1; j -= 1; }
    else if (i && (!j || T[i - 1][j] >= T[i][j - 1])) i -= 1;
    else j -= 1;
    path.push([i, j]);
  }
  path.reverse();
  return { T, from, path };
}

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
const cx = (j) => GX + C * j + C / 2;
const cy = (i) => GY + C * i + C / 2;

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 372', role: 'img', 'aria-label': 'The table of kitten against sitting, filled one cell at a time from its three neighbours, then traced back to an alignment.' });
  for (let j = 1; j <= m; j += 1) view.append(svg('text', { x: cx(j), y: GY - 9, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 15px; fill: var(--color-ink)' }, B[j - 1]));
  for (let i = 1; i <= n; i += 1) view.append(svg('text', { x: GX - 10, y: cy(i) + 5, 'text-anchor': 'end', style: 'font-family: var(--font-mono); font-size: 15px; fill: var(--color-ink)' }, A[i - 1]));
  const cells = [];
  for (let i = 0; i <= n; i += 1) {
    cells.push([]);
    for (let j = 0; j <= m; j += 1) {
      const rect = svg('rect', { x: GX + C * j, y: GY + C * i, width: C, height: C, style: 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1' });
      const value = svg('text', { x: cx(j), y: cy(i) + 5, 'text-anchor': 'middle', style: 'font-size: 14px; fill: var(--color-ink)' });
      view.append(rect, value);
      cells[i].push({ rect, value });
    }
  }
  const marks = svg('g');
  view.append(marks);
  const lineA = svg('text', { x: GX + C * (m + 1), y: GY + C * (n + 1) + 30, 'text-anchor': 'end', style: 'font-family: var(--font-mono); font-size: 17px; white-space: pre; fill: var(--color-ink)' });
  const lineB = svg('text', { x: GX + C * (m + 1), y: GY + C * (n + 1) + 52, 'text-anchor': 'end', style: 'font-family: var(--font-mono); font-size: 17px; white-space: pre; fill: var(--color-ink)' });
  view.append(lineA, lineB);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Table'));
  const modes = {};
  for (const [name, label] of [['lev', 'Edit distance'], ['lcs', 'LCS']]) {
    const b = html('button', null, label);
    b.type = 'button';
    choice.append(b);
    modes[name] = b;
  }
  options.append(choice);
  const controls = html('div', 'live-controls');
  const button = (label) => { const b = html('button', null, label); b.type = 'button'; controls.append(b); return b; };
  const step = button('Step');
  const rowButton = button('Fill row');
  const play = button('Play');
  const reset = button('Reset');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, controls, say);

  let mode = 'lev';
  let data = compute(mode);
  const FILL = n * m;
  let total = FILL + data.path.length; // fill steps, then trace-back steps
  let at = 0; // steps done
  let playing = false;
  let timer = 0;

  const arrow = (i0, j0, i1, j1, colour) => {
    const dx = Math.sign(j1 - j0) * 9;
    const dy = Math.sign(i1 - i0) * 9;
    marks.append(svg('line', { x1: cx(j0) + dx, y1: cy(i0) + dy, x2: cx(j1) - dx, y2: cy(i1) - dy, style: `stroke: var(--color-plot-${colour}); stroke-width: 2.2; stroke-linecap: round` }));
  };

  function draw() {
    for (const [name, b] of Object.entries(modes)) b.setAttribute('aria-pressed', String(name === mode));
    const { T, from, path } = data;
    const filled = Math.min(at, FILL);
    const traced = Math.max(0, at - FILL);
    marks.replaceChildren();
    for (let i = 0; i <= n; i += 1) {
      for (let j = 0; j <= m; j += 1) {
        const k = i && j ? (i - 1) * m + (j - 1) : -1;
        const shown = k < filled;
        cells[i][j].value.textContent = shown ? String(T[i][j]) : '';
        cells[i][j].rect.style.fill = 'var(--color-figure)';
        cells[i][j].rect.style.fillOpacity = '1';
        cells[i][j].rect.style.stroke = 'var(--color-rule)';
        cells[i][j].rect.style.strokeWidth = '1';
      }
    }
    let words;
    if (at === 0) {
      words = mode === 'lev'
        ? 'Row 0 and column 0 are the distances to the empty string: i deletions, or j insertions. Press Step to fill the next cell from its three neighbours.'
        : 'Row 0 and column 0 are 0: nothing is common with the empty string. Press Step to fill the next cell.';
    } else if (at <= FILL) {
      const i = Math.floor((at - 1) / m) + 1;
      const j = ((at - 1) % m) + 1;
      const f = from[i][j];
      const here = cells[i][j].rect;
      here.style.stroke = 'var(--color-ink)';
      here.style.strokeWidth = '2';
      for (const [di, dj] of [[1, 1], [1, 0], [0, 1]]) {
        cells[i - di][j - dj].rect.style.fill = 'var(--color-plot-goal)';
        cells[i - di][j - dj].rect.style.fillOpacity = '0.1';
      }
      const a = A[i - 1];
      const b = B[j - 1];
      if (mode === 'lev') {
        const best = T[i][j];
        if (f.diag === best) arrow(i - 1, j - 1, i, j, a === b ? 'goal' : 'rule');
        if (f.up === best) arrow(i - 1, j, i, j, 'rule');
        if (f.left === best) arrow(i, j - 1, i, j, 'rule');
        words = `D[${i}][${j}], ${A.slice(0, i)} against ${B.slice(0, j)}: ${a === b ? `keep ${a}` : `substitute ${a} by ${b}`} → ${f.diag}, delete ${a} → ${f.up}, insert ${b} → ${f.left}. The minimum is ${best}.`;
      } else {
        if (f.same) arrow(i - 1, j - 1, i, j, 'goal');
        else {
          if (f.up === T[i][j]) arrow(i - 1, j, i, j, 'rule');
          if (f.left === T[i][j]) arrow(i, j - 1, i, j, 'rule');
        }
        words = f.same
          ? `L[${i}][${j}]: ${a} = ${b}, so this letter extends the common subsequence of the shorter prefixes: ${f.diag} + 1 = ${T[i][j]}.`
          : `L[${i}][${j}]: ${a} ≠ ${b}, so one of them is left out: the larger of ${f.up} (drop ${a}) and ${f.left} (drop ${b}) is ${T[i][j]}.`;
      }
      if (at === FILL) words += ` The corner holds ${mode === 'lev' ? 'the edit distance' : 'the LCS length'}, ${T[n][m]}. Step on to trace an optimal path back.`;
    }
    let top = '';
    let bottom = '';
    if (traced > 0) {
      const first = path.length - traced; // the earliest path cell shown
      const part = path.slice(first);
      for (const [i, j] of part) {
        cells[i][j].rect.style.fill = 'var(--color-plot-goal)';
        cells[i][j].rect.style.fillOpacity = '0.22';
      }
      let kept = '';
      for (let k = first; k + 1 < path.length; k += 1) {
        const [i0, j0] = path[k];
        const [i1, j1] = path[k + 1];
        const keep = i1 > i0 && j1 > j0 && A[i1 - 1] === B[j1 - 1];
        arrow(i0, j0, i1, j1, keep ? 'goal' : 'rule');
        top += i1 > i0 ? A[i1 - 1] : '-';
        bottom += j1 > j0 ? B[j1 - 1] : '-';
        if (keep) kept += A[i1 - 1];
      }
      if (traced === 1) {
        words = `Walk back from the corner, ${mode === 'lev' ? 'D' : 'L'}[${n}][${m}] = ${T[n][m]}, each time to a neighbour this cell was computed from. The line-up grows below, from its last column.`;
      } else {
        const [i0, j0] = path[first];
        const [i1, j1] = path[first + 1];
        const a = A[i1 - 1];
        const b = B[j1 - 1];
        let what;
        if (i1 > i0 && j1 > j0) {
          what = a === b ? (mode === 'lev' ? `diagonal: keep ${a}` : `diagonal: ${a} is in the LCS`) : `diagonal: substitute ${a} by ${b}`;
        } else if (i1 > i0) {
          what = mode === 'lev' ? `up: delete ${a}` : `up: ${a} is left out`;
        } else {
          what = mode === 'lev' ? `left: insert ${b}` : `left: ${b} is left out`;
        }
        words = `${what}.`;
        if (traced === path.length) {
          words += mode === 'lev'
            ? ` Done: an alignment of cost ${T[n][m]}, two substitutions (k→s, e→i) and one insertion (g).`
            : ` Done: the diagonal steps on equal letters spell an LCS, ${kept}, of length ${T[n][m]}.`;
        }
      }
    }
    lineA.textContent = top ? `A  ${top}` : '';
    lineB.textContent = bottom ? `B  ${bottom}` : '';
    if (say.textContent !== words) say.textContent = words;
    step.disabled = at >= total;
    rowButton.disabled = at >= FILL;
  }

  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function tick() {
    if (!playing || !figure.isConnected) return;
    at += 1;
    draw();
    if (at >= total) { stop(); draw(); return; }
    timer = setTimeout(tick, at >= FILL ? GAP_BACK : GAP);
  }
  rowButton.addEventListener('click', () => { stop(); if (at < FILL) at = Math.min(FILL, (Math.floor(at / m) + 1) * m); draw(); });
  step.addEventListener('click', () => { stop(); if (at < total) at += 1; draw(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= total) at = 0;
    playing = true;
    play.textContent = 'Pause';
    tick();
  });
  reset.addEventListener('click', () => { stop(); at = 0; draw(); });
  for (const [name, b] of Object.entries(modes)) {
    b.addEventListener('click', () => {
      stop();
      mode = name;
      data = compute(mode);
      total = FILL + data.path.length;
      at = 0;
      draw();
    });
  }
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="table"]')) mount(img);
