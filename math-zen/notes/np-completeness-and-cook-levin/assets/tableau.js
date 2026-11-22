// The moving version of tableau.svg: the tableau of a one-tape machine, filled
// row by row, and the window of three cells that checks every cell below it.
//
// M is a machine in the chapter's model with Q = {q₀, q₁, q_acc, q_rej} and
// Γ = {0, 1, #, ⊔}, so |Σ| = |Γ|(1 + |Q|) = 20. Its transitions are
// δ(q₀, 1) = (q₁, 1, R), δ(q₁, #) = (q₁, #, R), δ(q₁, 1) = (q_acc, 1, L), and
// every other working pair (q, a) goes to (q_rej, a, R): on x#c with one input
// bit and one certificate bit (n = 1, q(n) = 1) it accepts when both are 1, and
// it halts within 3 = n + 1 + q(n) steps. With T = 4 and W = T + 1 = 5 the
// tableau on 1#1 has rows 0 to 4; row 4 repeats the halting row 3.
//
// "Run and check" runs M step by step (from δ, not from the window rule), one
// new row per step, and after each row slides the window across the columns
// 1..W, comparing g(three cells above) with the cell below: the step rule says
// they always agree. "Wrong cell" checks a grid with one wrong cell; exactly
// one window catches it. The counters count cells filled, windows checked and
// the clauses of steps 7 to 10 that belong to them; at the end they equal the
// chapter's (T + 1)W cells, TW windows and the exact clause total. Without
// JavaScript the plain picture stays.
import { liveAlgo, html, svg, math, svgMath, formatCount } from '../../../assets/algo-kit.js';

const BLANK = '⊔';
const BORDER = '▷';
const GAMMA = ['0', '1', '#', BLANK];
const ACC = 'q_{acc}';
const REJ = 'q_{rej}';
const Q = ['q_0', 'q_1', ACC, REJ];
const HALTING = new Set([ACC, REJ]);
const SIGMA = GAMMA.length * (1 + Q.length); // |Σ| = |Γ ∪ (Q × Γ)| = 20
const CELL_CLAUSES = 1 + (SIGMA * (SIGMA - 1)) / 2; // step 7: one "at least one" and C(|Σ|, 2) "not both"
const DELTA = { 'q_0|1': ['q_1', '1', 'R'], 'q_1|#': ['q_1', '#', 'R'], 'q_1|1': [ACC, '1', 'L'] };
const delta = (q, a) => DELTA[`${q}|${a}`] ?? [REJ, a, 'R'];
const INPUT = ['1', '#', '1']; // x # c, with x = 1 and c = 1
const T = 4;
const W = T + 1;

// Clause counts of steps 7 to 10 for a time bound t (W = t + 1). A window at a
// border column has the one symbol ▷ there, so it has |Σ|² clauses, not |Σ|³.
const width = (j) => (j === 0 || j === W + 1 ? 1 : SIGMA); // |Σ_j|
const moveClauses = (j) => width(j - 1) * SIGMA * width(j + 1);
function sizes(t) {
  const w = t + 1;
  const cell = (t + 1) * w * CELL_CLAUSES;
  const move = t * (2 * SIGMA ** 2 + (w - 2) * SIGMA ** 3);
  return { cells: (t + 1) * w, variables: (t + 1) * w * SIGMA, cell, start: w, move, accept: 1, clauses: cell + w + move + 1 };
}
const TOTAL = sizes(T);

// Symbols: a tape symbol is a string, a pair (q, a) an object.
const isPair = (s) => typeof s === 'object';
const working = (s) => isPair(s) && !HALTING.has(s.q);
const same = (s, t) => (isPair(s) && isPair(t) ? s.q === t.q && s.a === t.a : s === t);
const tex = (s) => (isPair(s) ? `(${s.q}, ${s.a})` : s);
const cellTex = (s) => (isPair(s) ? `${s.q},${s.a}` : s);
const at = (row, j) => (j === 0 || j === W + 1 ? BORDER : row[j - 1]);

// The run of M on 1#1, from δ: rows 0..T and what each step did.
function run() {
  let state = 'q_0';
  let head = 1;
  const tape = Array.from({ length: W }, (_, k) => INPUT[k] ?? BLANK);
  const row = () => tape.map((a, k) => (k + 1 === head ? { q: state, a } : a));
  const rows = [row()];
  const moves = [];
  for (let i = 0; i < T; i += 1) {
    if (HALTING.has(state)) moves.push({ halted: state });
    else {
      const a = tape[head - 1];
      const [q2, b, D] = delta(state, a);
      moves.push({ q: state, a, q2, b, D });
      tape[head - 1] = b;
      state = q2;
      head = D === 'L' ? Math.max(1, head - 1) : head + 1;
    }
    rows.push(row());
  }
  return { rows, moves };
}

// The window rule g, case by case as in the chapter.
function g(s1, s2, s3) {
  if (working(s2)) {
    const [q2, b, D] = delta(s2.q, s2.a);
    if (D === 'L' && s1 === BORDER) return { s: { q: q2, a: b }, why: 'head cell, at the left end it stays' };
    return { s: b, why: 'head cell, the head leaves' };
  }
  if (!isPair(s2) && working(s1) && delta(s1.q, s1.a)[2] === 'R') return { s: { q: delta(s1.q, s1.a)[0], a: s2 }, why: 'the head arrives from the left' };
  if (!isPair(s2) && working(s3) && delta(s3.q, s3.a)[2] === 'L') return { s: { q: delta(s3.q, s3.a)[0], a: s2 }, why: 'the head arrives from the right' };
  return { s: s2, why: isPair(s2) ? 'elsewhere, a halting state stays' : 'elsewhere, nothing changes' };
}

// Direction letters in δ are names, not variables: set them upright.
function upright(node) {
  for (const t of node.querySelectorAll('i, .algo-i')) if (t.textContent === 'R' || t.textContent === 'L') t.replaceWith(t.textContent);
  return node;
}
const m = (source) => upright(math(source));
const nowrap = (node) => { const span = html('span', 'algo-nowrap'); span.append(node); return span; };
const nm = (source) => nowrap(math(source));

// The tableau: rows 0..T, columns 0..W+1 (the border columns hold ▷), with
// the window outlined: three cells of row i and the cell below the middle one.
const CW = 42;
const CH = 30;
const X0 = 50;
const Y0 = 46;
const cx = (j) => X0 + j * CW;
const cy = (i) => Y0 + i * CH;
const HEIGHT = cy(T + 1) + 8;
const show = (node, on) => node.setAttribute('visibility', on ? 'visible' : 'hidden');

function symbolText(s, x, y, size = 12.5) {
  const text = svgMath(cellTex(s), { x, y, 'text-anchor': 'middle', class: s === BORDER ? 'algo-faint' : 'algo-text' });
  if (isPair(s)) text.setAttribute('style', `font-size: ${size}px`);
  return text;
}

function tableauView() {
  const view = svg('svg', { viewBox: `0 0 352 ${HEIGHT}`, role: 'img', 'aria-label': `The tableau of M on 1#1: rows 0 to ${T}, columns 0 to ${W + 1} with the border symbol in columns 0 and ${W + 1}. A window of three cells in one row is outlined with the cell below it, and each checked cell turns green when it is legal and rust when it is not.` });
  view.append(svg('text', { x: 12, y: 16, class: 'algo-title' }, `Tableau of M on 1#1, T = ${T}, W = ${W}`));
  for (let j = 0; j <= W + 1; j += 1) view.append(svg('text', { x: cx(j) + CW / 2, y: Y0 - 7, 'text-anchor': 'middle', 'font-size': 11 }, String(j)));
  const cells = [];
  for (let i = 0; i <= T; i += 1) {
    view.append(svg('text', { x: X0 - 6, y: cy(i) + CH / 2 + 4, 'text-anchor': 'end', class: 'algo-text' }, `row ${i}`));
    cells[i] = [];
    for (let j = 0; j <= W + 1; j += 1) {
      const border = j === 0 || j === W + 1;
      const box = svg('rect', { x: cx(j) + 1, y: cy(i) + 1, width: CW - 2, height: CH - 2, rx: 3, class: 'algo-box' });
      if (border) box.setAttribute('stroke-dasharray', '3 3');
      const label = svg('g');
      view.append(box, label);
      if (border) label.append(symbolText(BORDER, cx(j) + CW / 2, cy(i) + CH / 2 + 5));
      cells[i][j] = { box, label };
    }
  }
  const above = svg('rect', { width: 3 * CW, height: CH, rx: 4, class: 'algo-now', visibility: 'hidden' });
  const below = svg('rect', { width: CW, height: CH, rx: 4, class: 'algo-now', visibility: 'hidden' });
  const band = svg('rect', { x: cx(1), width: W * CW, height: CH, rx: 4, class: 'algo-now', visibility: 'hidden' });
  view.append(above, below, band);

  // grid[i] is row i (an array of W symbols) or missing while it is empty;
  // marks holds 'yes' or 'no' for each checked cell 'i,j'.
  function draw({ grid, marks = {}, window = null, row = null }) {
    for (let i = 0; i <= T; i += 1) {
      for (let j = 1; j <= W; j += 1) {
        const { box, label } = cells[i][j];
        const s = grid[i]?.[j - 1];
        const mark = marks[`${i},${j}`];
        box.setAttribute('class', `algo-box${s == null ? ' algo-off' : ''}${mark ? ` algo-${mark}` : ''}`);
        label.replaceChildren();
        if (s != null) label.append(symbolText(s, cx(j) + CW / 2, cy(i) + CH / 2 + 5));
      }
    }
    show(above, window);
    show(below, window);
    if (window) {
      above.setAttribute('x', cx(window.j - 1));
      above.setAttribute('y', cy(window.i));
      below.setAttribute('x', cx(window.j));
      below.setAttribute('y', cy(window.i + 1));
    }
    show(band, row != null);
    if (row != null) band.setAttribute('y', cy(row));
  }
  return { view, draw };
}

// The window close up: the three cells above, g of them, and the cell below
// with the verdict; or, for a step of M, the move it made.
function windowView() {
  const view = svg('svg', { viewBox: `0 0 340 ${HEIGHT}`, role: 'img', 'aria-label': 'The current window close up: the three cells of row i, the symbol g gives for the cell below, the symbol the grid has there, and whether they agree.' });
  const title = view.appendChild(svg('text', { x: 12, y: 16, class: 'algo-title' }));
  const BW = 66;
  const BX = (340 - 3 * BW) / 2;
  const top = view.appendChild(svg('text', { x: 170, y: 44, 'text-anchor': 'middle', 'font-size': 11 }));
  const boxes = [0, 1, 2].map((k) => view.appendChild(svg('rect', { x: BX + k * BW + 2, y: 52, width: BW - 4, height: 34, rx: 4, class: 'algo-box' })));
  const labels = [0, 1, 2].map(() => view.appendChild(svg('g')));
  const rule = view.appendChild(svg('g'));
  const low = view.appendChild(svg('text', { x: 170, y: 136, 'text-anchor': 'middle', 'font-size': 11 }));
  const cell = view.appendChild(svg('rect', { x: BX + BW + 2, y: 144, width: BW - 4, height: 34, rx: 4, class: 'algo-box' }));
  const cellLabel = view.appendChild(svg('g'));
  const verdict = view.appendChild(svg('text', { x: BX + 2 * BW + 6, y: 166 }));
  const why = view.appendChild(svg('text', { x: 170, y: 198, 'text-anchor': 'middle' }));
  const lines = [view.appendChild(svg('g')), view.appendChild(svg('g'))];
  const windowParts = [top, ...boxes, ...labels, rule, low, cell, cellLabel, verdict, why];

  function draw(panel = { kind: 'text', title: 'The window', lines: ['three cells of row i fix', 'the cell below the middle one'] }) {
    title.textContent = panel.title ?? 'The window';
    const isWindow = panel.kind === 'window';
    for (const part of windowParts) show(part, isWindow);
    lines.forEach((line, k) => {
      line.replaceChildren();
      const text = !isWindow && panel.lines?.[k];
      if (!text) return;
      const node = svgMath(text, { x: 170, y: 82 + k * 34, 'text-anchor': 'middle', class: k ? 'algo-faint' : 'algo-text' }, { words: true });
      line.append(text.startsWith('δ') ? upright(node) : node);
    });
    if (!isWindow) return;
    const { i, j, w, r, below: s, ok } = panel;
    top.textContent = `row ${i}, columns ${j - 1} to ${j + 1}`;
    w.forEach((sym, k) => {
      boxes[k].setAttribute('class', 'algo-box algo-now');
      if (sym === BORDER) boxes[k].setAttribute('stroke-dasharray', '3 3');
      else boxes[k].removeAttribute('stroke-dasharray');
      labels[k].replaceChildren(symbolText(sym, BX + k * BW + BW / 2, 74, 14));
    });
    rule.replaceChildren((svgMath(`g = ${tex(r.s)}`, { x: 170, y: 112, 'text-anchor': 'middle', class: 'algo-text' })));
    low.textContent = `row ${i + 1}, column ${j} holds`;
    cell.setAttribute('class', `algo-box algo-${ok ? 'yes' : 'no'} algo-now`);
    cellLabel.replaceChildren(symbolText(s, 170, 166, 14));
    verdict.textContent = ok ? 'legal' : 'illegal';
    verdict.setAttribute('class', ok ? 'algo-yes' : 'algo-no');
    why.textContent = r.why;
  }
  return { view, draw };
}

liveAlgo('tableau', () => {
  const { rows, moves } = run();
  const tableau = tableauView();
  const panel = windowView();
  const draw = (state, close) => { tableau.draw(state); panel.draw(close); };
  // The wrong grid: in row 3 the cell the head has just left holds 0, not the
  // 1 that M wrote; row 4 repeats row 3, so only one window can see it.
  const WRONG = { i: 3, j: 3, s: '0' };
  const wrongRows = rows.map((r) => r.slice());
  for (let i = WRONG.i; i <= T; i += 1) wrongRows[i][WRONG.j - 1] = WRONG.s;

  const windowAt = (grid, i, j) => [at(grid[i], j - 1), at(grid[i], j), at(grid[i], j + 1)];
  const gTex = (w) => `g(${w.map(tex).join(', ')})`;

  const problem = html('div');
  const p1 = html('p', 'algo-prose');
  p1.append('A one-tape machine ', nm('M'), ' with ', nm(`Q = {q_0, q_1, ${ACC}, ${REJ}}`), ' and ', nm(`Γ = {0, 1, #, ${BLANK}}`), ', so ', nm(`|Σ| = |Γ|(1 + |Q|) = ${SIGMA}`), ' symbols. Its moves: ');
  const rules = Object.entries(DELTA).map(([k, [q2, b, D]]) => {
    const [q, a] = k.split('|');
    const piece = html('span', 'algo-nowrap');
    piece.append(m(`δ(${q}, ${a}) = (${q2}, ${b}, ${D})`));
    return piece;
  });
  rules.forEach((piece, k) => p1.append(piece, k < rules.length - 1 ? ', ' : ''));
  p1.append('; every other working pair ', m('(q, a)'), ' goes to ', nowrap(m(`(${REJ}, a, R)`)), '.');
  const p2 = html('p', 'algo-prose algo-faint');
  p2.append('Input ', nm('x#c = 1#1'), ': one input bit and one certificate bit (', nm('n = 1'), ', ', nm('q(n) = 1'), '). ', nm('M'), ' moves right and accepts when both bits are 1; it halts within ', nm('n + 1 + q(n) = 3'), ` steps, so take `, nm(`T = ${T}`), ' and ', nm(`W = T + 1 = ${W}`), '.');
  problem.append(p1, p2);

  const runMode = {
    name: 'Run and check',
    intro: `$M$ fills one row per step; after each new row the window slides across columns 1 to $W = ${W}$ and checks every cell against $g$ of the three cells above. Press Play or Step.`,
    counters: [
      { id: 'cells', label: 'cells filled', of: `of $(T+1)W = ${TOTAL.cells}$, with $(T+1)W|Σ| = ${TOTAL.variables}$ variables` },
      { id: 'windows', label: 'windows checked', of: `of $T W = ${T * W}$` },
      { id: 'clauses', label: 'clauses for them', of: `of ${formatCount(TOTAL.cell)} + ${TOTAL.start} + ${formatCount(TOTAL.move)} + 1 = ${formatCount(TOTAL.clauses)} (steps 7 to 10)` },
    ],
    reset() {
      draw({ grid: [] });
    },
    *steps() {
      const grid = [];
      const marks = {};
      let cells = 0;
      let windows = 0;
      let clauses = 0;
      grid[0] = rows[0];
      for (let j = 1; j <= W; j += 1) { cells += 1; clauses += CELL_CLAUSES + 1; } // its cell clauses and its start clause
      draw({ grid, row: 0 }, { kind: 'text', title: 'The start row', lines: [`R^{0} = ${rows[0].map(tex).join(' ')}`, 'fixed by φ_{start}, one clause per column'] });
      yield { say: `Row 0 is the start row on $x#c = 1#1$: the head on column 1 in state $q_0$, then #, the certificate bit 1, and blanks up to column $W = ${W}$.`, count: { cells, windows, clauses } };
      for (let i = 0; i < T; i += 1) {
        grid[i + 1] = rows[i + 1];
        for (let j = 1; j <= W; j += 1) { cells += 1; clauses += CELL_CLAUSES; }
        const mv = moves[i];
        if (mv.halted) {
          draw({ grid, marks, row: i + 1 }, { kind: 'text', title: `Step ${i + 1} of M`, lines: [`${mv.halted} is a halting state`, `so R^{${i + 1}} = R^{${i}}`] });
          yield { say: `Step ${i + 1}: $M$ has halted in $${mv.halted}$, so row ${i + 1} repeats row ${i}.`, count: { cells, windows, clauses } };
        } else {
          const where = mv.D === 'R' ? 'right' : 'left';
          draw({ grid, marks, row: i + 1 }, { kind: 'text', title: `Step ${i + 1} of M`, lines: [`δ(${mv.q}, ${mv.a}) = (${mv.q2}, ${mv.b}, ${mv.D})`, `write ${mv.b}, enter ${mv.q2}, move ${where}`] });
          yield { say: `Step ${i + 1}: in state $${mv.q}$ reading ${mv.a}, $M$ writes ${mv.b}, enters $${mv.q2}$ and moves ${where}. Row ${i + 1} is the new configuration.`, count: { cells, windows, clauses } };
        }
        for (let j = 1; j <= W; j += 1) {
          const w = windowAt(grid, i, j);
          const r = g(...w);
          const below = at(grid[i + 1], j);
          const ok = same(r.s, below);
          marks[`${i + 1},${j}`] = ok ? 'yes' : 'no';
          windows += 1;
          clauses += moveClauses(j);
          draw({ grid, marks, window: { i, j } }, { kind: 'window', i, j, w, r, below, ok });
          const first = windows === 1 ? ` Of the ${formatCount(moveClauses(j))} move clauses for this position, only the one for this triple has all its negated literals false, and it asks for this cell.` : '';
          yield { say: `Window over row ${i}, columns ${j - 1} to ${j + 1}: $${gTex(w)} = ${tex(r.s)}$ (${r.why}), and row ${i + 1} holds $${tex(below)}$ in column ${j}: ${ok ? 'legal' : 'illegal'}.${first}`, count: { cells, windows, clauses } };
        }
      }
      clauses += 1; // the accept clause
      const acc = rows[T].findIndex((s) => isPair(s) && s.q === ACC);
      draw({ grid, marks, row: T }, { kind: 'text', title: 'Accept', lines: [`R^{${T}}_{${acc + 1}} = ${tex(rows[T][acc])}`, `φ_{accept}: row T holds ${ACC}`] });
      yield { say: `Row $T = ${T}$ holds $${tex(rows[T][acc])}$, so the accept clause is true too. The start row is right and every window is legal: this grid satisfies all ${formatCount(clauses)} clauses of $φ_x$, and its certificate bit $c = 1$ makes $M$ accept.`, count: { cells, windows, clauses }, end: true, best: true };
    },
  };

  const wrongMode = {
    name: 'Wrong cell',
    intro: `The same grid, but one cell is wrong. Its start row is right and row $T$ holds $${ACC}$, so only a window can catch it. Press Play or Step.`,
    counters: [
      { id: 'windows', label: 'windows checked', of: `of $T W = ${T * W}$` },
      { id: 'illegal', label: 'illegal windows', of: 'one false move clause is enough to fail $φ_x$' },
    ],
    reset() {
      draw({ grid: wrongRows });
    },
    *steps() {
      const marks = {};
      let windows = 0;
      let illegal = 0;
      const caught = [];
      for (let i = 0; i < T; i += 1) {
        for (let j = 1; j <= W; j += 1) {
          const w = windowAt(wrongRows, i, j);
          const r = g(...w);
          const below = at(wrongRows[i + 1], j);
          const ok = same(r.s, below);
          marks[`${i + 1},${j}`] = ok ? 'yes' : 'no';
          windows += 1;
          if (!ok) { illegal += 1; caught.push({ i, j, w, r, below }); }
          const last = windows === T * W;
          draw({ grid: wrongRows, marks, window: { i, j } }, { kind: 'window', i, j, w, r, below, ok });
          let say = `Row ${i}, columns ${j - 1} to ${j + 1}: $g = ${tex(r.s)}$ and row ${i + 1} holds $${tex(below)}$: ${ok ? 'legal' : 'illegal'}.`;
          if (!ok) say = `Row ${i}, columns ${j - 1} to ${j + 1}: $${gTex(w)} = ${tex(r.s)}$ (${r.why}), but row ${i + 1} holds $${tex(below)}$ in column ${j}: illegal. The move clause $¬z_{${i},${j - 1},${tex(w[0])}} ∨ ¬z_{${i},${j},s} ∨ ¬z_{${i},${j + 1},${tex(w[2])}} ∨ z_{${i + 1},${j},${tex(r.s)}}$ with $s = ${tex(w[1])}$ has all four literals false.`;
          if (last) {
            const c = caught[0];
            say = c
              ? `${say} All ${windows} windows checked: ${windows - illegal} legal, ${illegal} illegal. Every cell clause, the start row and the accept clause hold; the one false move clause, for row ${c.i}, column ${c.j}, is enough: this grid does not satisfy $φ_x$.`
              : `${say} All ${windows} windows are legal.`;
          }
          yield { say, count: { windows, illegal }, end: last };
        }
      }
    },
  };

  return {
    label: `The tableau of a one-tape machine on the input 1#1 for T = ${T} steps, filled row by row and checked window by window.`,
    problem,
    picture: [tableau.view, panel.view],
    key: [['algo-yes', 'legal: the cell is g of the three above'], ['algo-no', 'illegal'], ['algo-now', 'the window, or the row just written']],
    modes: [runMode, wrongMode],
    size: {
      name: 'T',
      min: 3,
      max: 10000,
      value: T,
      rows: (t) => {
        const s = sizes(t);
        return [
          { label: 'Run of $M$', formula: 'T', count: t, unit: 'steps' },
          { label: 'Cells', formula: '(T+1)W', count: s.cells, unit: 'cells', time: false },
          { label: 'Variables (step 6)', formula: '(T+1)W|Σ|', count: s.variables, unit: 'variables', time: false },
          { label: 'Clauses (steps 7 to 10)', formula: `${CELL_CLAUSES}(T+1)W + W + T(2·${SIGMA}^2 + (W−2)·${SIGMA}^3) + 1`, count: s.clauses, unit: 'clauses' },
        ];
      },
      note: `Here $W = T + 1$ and $|Σ| = ${SIGMA}$: each cell has $1 + ${SIGMA}·${SIGMA - 1}/2 = ${CELL_CLAUSES}$ clauses (step 7), $φ_{start}$ has $W$, a window has $${SIGMA}^3$ move clauses but only $${SIGMA}^2$ next to a border column (step 9 bounds them by $T W|Σ|^3$), and $φ_{accept}$ is one clause. All of it is $O(T^2)$; the time line writes one clause per step.`,
    },
  };
});
