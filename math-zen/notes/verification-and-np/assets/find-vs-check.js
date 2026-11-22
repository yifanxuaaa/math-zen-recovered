// The moving version of find-vs-check.svg: finding a satisfying assignment
// against checking one.
//
// φ = (x₁ ∨ x₂ ∨ ¬x₃) ∧ (x₂ ∨ x₃) ∧ (¬x₂ ∨ x₄) ∧ (¬x₂ ∨ ¬x₄) ∧ (¬x₁ ∨ x₂ ∨ x₄),
// with n = 4 variables, m = 5 clauses and 12 literals. Its only satisfying
// assignment is 1011. Search tries the 2⁴ assignments in binary order, x₁ the
// leading bit, evaluating φ on each and stopping at the first false clause;
// it finds 1011 on try 12. Check is given a = 1011 as its certificate and reads
// φ once, clause by clause, stopping in each clause at the first true literal.
// Every number shown is counted from what the code reads. Without JavaScript
// the plain picture stays.
import { liveAlgo, html, svg, math, svgMath } from '../../../assets/algo-kit.js';

const CLAUSES = [[1, 2, -3], [2, 3], [-2, 4], [-2, -4], [-1, 2, 4]];
const N = 4;
const LITERALS = CLAUSES.flat().length; // 12
const GIVEN = [1, 0, 1, 1];
const lit = (l) => `${l < 0 ? '¬' : ''}x_${Math.abs(l)}`;
const clause = (c) => c.map(lit).join(' ∨ ');
const bitsOf = (i) => Array.from({ length: N }, (_, k) => (i >> (N - 1 - k)) & 1);
const isTrue = (l, a) => (a[Math.abs(l) - 1] === 1) === (l > 0);
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const C = (j) => `$C_${j + 1}$`;

// Evaluate one clause the way both algorithms do: read its literals in order
// and stop at the first true one.
function readClause(c, a) {
  const read = [];
  for (const l of c) {
    read.push(l);
    if (isTrue(l, a)) return { read, value: true };
  }
  return { read, value: false };
}

// φ under one assignment: the four values, then one row per clause, lit green
// when true and rust when false; a literal is coloured once it has been read.
function formulaView() {
  const view = svg('svg', { viewBox: '0 0 340 266', role: 'img', 'aria-label': 'The four variables with their values, and the five clauses of φ, each lit green when true and rust when false.' });
  view.append(svg('text', { x: 12, y: 20, class: 'algo-title' }, 'φ under one assignment'));
  const bits = [];
  for (let k = 0; k < N; k += 1) {
    const x = 18 + k * 78;
    const box = svg('rect', { x, y: 30, width: 66, height: 38, rx: 6, class: 'algo-box' });
    const name = svgMath(`x_${k + 1} =`, { x: x + 27, y: 55, 'text-anchor': 'middle', class: 'algo-text' });
    const value = svg('text', { x: x + 50, y: 55, 'text-anchor': 'middle', class: 'algo-big' });
    view.append(box, name, value);
    bits.push({ box, value });
  }
  const rows = CLAUSES.map((c, j) => {
    const y = 82 + j * 36;
    const box = svg('rect', { x: 10, y, width: 320, height: 30, rx: 6, class: 'algo-box' });
    view.append(box, svgMath(`C_${j + 1}`, { x: 22, y: y + 20, class: 'algo-text' }));
    const literals = c.map((l, i) => {
      if (i) view.append(svgMath('∨', { x: 110 + (i - 1) * 70, y: y + 20, 'text-anchor': 'middle', class: 'algo-faint' }));
      return view.appendChild(svgMath(lit(l), { x: 75 + i * 70, y: y + 20, 'text-anchor': 'middle' }));
    });
    const verdict = view.appendChild(svg('text', { x: 318, y: y + 20, 'text-anchor': 'end' }));
    return { box, literals, verdict };
  });
  const tone = (node, cls) => {
    node.classList.remove('algo-yes', 'algo-no', 'algo-faint');
    if (cls) node.classList.add(cls);
  };

  function draw(a, results = [], now = -1) {
    bits.forEach(({ box, value }, k) => {
      value.textContent = a ? String(a[k]) : '?';
      box.setAttribute('class', a ? 'algo-box algo-now' : 'algo-box');
    });
    rows.forEach((row, j) => {
      const r = results[j];
      const verdict = r ? (r.value ? 'algo-yes' : 'algo-no') : '';
      row.box.setAttribute('class', `algo-box ${verdict} ${j === now ? 'algo-now' : ''}`.trim());
      row.verdict.textContent = r ? (r.value ? 'true' : 'false') : '';
      tone(row.verdict, verdict);
      CLAUSES[j].forEach((l, i) => {
        const read = r && i < r.read.length;
        tone(row.literals[i], !read ? 'algo-faint' : isTrue(l, a) ? 'algo-yes' : 'algo-no');
      });
    });
  }
  return { view, draw };
}

// All 2⁴ assignments in binary order, four to a row; each is marked when tried.
function gridView() {
  const view = svg('svg', { viewBox: '0 0 340 266', role: 'img', 'aria-label': 'The sixteen assignments of x₁x₂x₃x₄ in binary order, each marked when it is tried: rust with the clause it fails, or green when it makes φ true.' });
  const title = svgMath(`All 2^${N} = ${2 ** N} assignments x_1x_2x_3x_4`, { x: 12, y: 20, class: 'algo-title' });
  title.classList.remove('algo-math'); // the title keeps the figure's font
  view.append(title);
  const cells = Array.from({ length: 2 ** N }, (_, i) => {
    const [x, y] = [18 + (i % 4) * 78, 30 + Math.floor(i / 4) * 52];
    const box = svg('rect', { x, y, width: 66, height: 44, rx: 6, class: 'algo-box' });
    const bits = svg('text', { x: x + 33, y: y + 19, 'text-anchor': 'middle', class: 'algo-text', 'font-size': 14 }, bitsOf(i).join(''));
    const note = svg('text', { x: x + 33, y: y + 36, 'text-anchor': 'middle', 'font-size': 11 });
    view.append(box, bits, note);
    return { box, bits, note };
  });
  const foot = view.appendChild(svg('text', { x: 12, y: 256 }));
  function draw(marks, now, off, footText) {
    cells.forEach((cell, i) => {
      const mark = marks[i];
      const faint = off && i !== now ? ' algo-off' : '';
      cell.box.setAttribute('class', `algo-box${mark ? (mark.ok ? ' algo-yes' : ' algo-no') : ''}${i === now ? ' algo-now' : ''}${faint}`);
      cell.bits.setAttribute('class', `algo-text${faint}`);
      cell.note.replaceChildren();
      if (mark?.note) cell.note.append(mark.note);
      else if (mark?.ok) cell.note.append('φ true');
      else if (mark) cell.note.append('fails C', svg('tspan', { 'baseline-shift': '-0.3em', 'font-size': '72%' }, String(mark.clause + 1)));
      cell.note.setAttribute('class', mark ? (mark.ok ? 'algo-yes' : 'algo-no') : '');
    });
    foot.textContent = footText;
  }
  return { view, draw };
}

liveAlgo('find-vs-check', () => {
  const formula = formulaView();
  const grid = gridView();
  const given = GIVEN.join('');
  const givenIndex = parseInt(given, 2);
  const searchFoot = 'Search goes through them in order.';
  const checkFoot = `Check looks only at ${given}, the certificate.`;

  const problem = html('div');
  const phi = html('p', 'algo-prose');
  phi.append(math('φ ='), ' ');
  CLAUSES.forEach((c, j) => {
    const piece = html('span', 'algo-nowrap');
    piece.append(math(`(${clause(c)})`), j < CLAUSES.length - 1 ? ' ' : '');
    if (j < CLAUSES.length - 1) piece.append(math('∧'));
    phi.append(piece, ' ');
  });
  const sizeLine = html('p', 'algo-prose algo-faint');
  sizeLine.append(math(`n = ${N}`), ' variables, ', math(`m = ${CLAUSES.length}`), ` clauses, ${LITERALS} literals. Is there an assignment that makes every clause true?`);
  const givenLine = html('p', 'algo-prose algo-faint');
  givenLine.append('Search is given only ', math('φ'), '. Check is also given a certificate: ', math(`a = ${given}`), ', that is ', math(GIVEN.map((b, k) => `x_${k + 1} = ${b}`).join(', ')), '.');
  problem.append(phi, sizeLine, givenLine);

  const search = {
    name: 'Search',
    intro: `Search tries the ${2 ** N} assignments in binary order, from 0000, and stops at the first that makes $φ$ true. On each it reads the clauses in order and stops at the first false one. Press Play or Step.`,
    counters: [
      { id: 'tried', label: 'assignments tried', of: `of at most $2^${N} = ${2 ** N}$` },
      { id: 'read', label: 'literals read', of: `of at most $2^${N} · ${LITERALS} = ${2 ** N * LITERALS}$` },
    ],
    reset() {
      formula.draw(null);
      grid.draw([], -1, false, searchFoot);
    },
    *steps() {
      const marks = [];
      let read = 0;
      for (let i = 0; i < 2 ** N; i += 1) {
        const a = bitsOf(i);
        const results = [];
        let failed = -1;
        for (const [j, c] of CLAUSES.entries()) {
          const r = readClause(c, a);
          results.push(r);
          read += r.read.length;
          if (!r.value) { failed = j; break; }
        }
        const here = results.reduce((sum, r) => sum + r.read.length, 0);
        const bits = a.join('');
        const tried = i + 1;
        formula.draw(a, results);
        if (failed < 0) {
          marks[i] = { ok: true };
          grid.draw(marks, i, false, `Found on try ${tried}; the other ${2 ** N - tried} are never tried.`);
          yield { say: `Try ${tried}: ${bits} makes all ${CLAUSES.length} clauses true, so Search stops. $φ$ is satisfiable, found after ${tried} of ${2 ** N} assignments and ${read} literals read.`, count: { tried, read }, end: true, best: true };
          return;
        }
        marks[i] = { ok: false, clause: failed };
        grid.draw(marks, i, false, searchFoot);
        const before = results.slice(0, failed).map((_, j) => C(j));
        const why = `${C(failed)} $= ${clause(CLAUSES[failed])}$ is false`;
        const lead = before.length ? `${list(before)} ${before.length > 1 ? 'are' : 'is'} true, but ${why}` : `${why} at once`;
        yield { say: `Try ${tried}: ${bits}. ${lead}, so $φ$ is false (${here} literals read).`, count: { tried, read } };
      }
      yield { say: `No assignment makes $φ$ true: all ${2 ** N} were tried.`, count: {}, end: true };
    },
  };

  const check = {
    name: 'Check',
    intro: `Check is given $a = ${given}$. It reads $φ$ once, clause by clause, and in each clause stops at the first true literal. Press Play or Step.`,
    counters: [
      { id: 'tried', label: 'assignments tried', of: 'of 1: only the one given' },
      { id: 'read', label: 'literals read', of: `of at most the ${LITERALS} in $φ$, so at most $ℓ$` },
    ],
    reset() {
      formula.draw(GIVEN);
      grid.draw([], givenIndex, true, checkFoot);
    },
    *steps() {
      const results = [];
      let read = 0;
      for (const [j, c] of CLAUSES.entries()) {
        const r = readClause(c, GIVEN);
        results.push(r);
        read += r.read.length;
        formula.draw(GIVEN, results, j);
        const label = `${C(j)} $= ${clause(c)}$`;
        if (!r.value) {
          grid.draw({ [givenIndex]: { ok: false, note: 'rejected' } }, givenIndex, true, checkFoot);
          yield { say: `${label} has no true literal, so $V$ rejects $a = ${given}$ (${read} literals read).`, count: { tried: 1, read }, end: true };
          return;
        }
        const missed = r.read.slice(0, -1).map((l) => `$${lit(l)}$`);
        const hit = `$${lit(r.read.at(-1))}$`;
        const how = missed.length ? `${list(missed)} ${missed.length > 1 ? 'are' : 'is'} false, then ${hit} is true` : `${hit} is true at once`;
        yield { say: `${label}: ${how} (${r.read.length} ${r.read.length > 1 ? 'literals' : 'literal'} read).`, count: { tried: 1, read } };
      }
      formula.draw(GIVEN, results);
      grid.draw({ [givenIndex]: { ok: true, note: 'accepted' } }, givenIndex, true, checkFoot);
      yield { say: `Every clause has a true literal, so $V$ accepts: one pass over $φ$, ${read} of its ${LITERALS} literals read, and one assignment instead of up to ${2 ** N}.`, count: { tried: 1, read }, end: true, best: true };
    },
  };

  return {
    label: 'Search against Check on a formula with four variables and five clauses.',
    problem,
    picture: [formula.view, grid.view],
    key: [['algo-yes', 'true, or accepted'], ['algo-no', 'false, or rejected'], ['algo-now', 'being read']],
    modes: [search, check],
    size: {
      name: 'n',
      min: 1,
      max: 100,
      value: N,
      rows: (n) => [
        { label: 'Search, worst case', formula: `2^{${n}}`, count: 2n ** BigInt(n), unit: 'passes over $φ$' },
        { label: 'Check', count: 1, unit: 'pass over $φ$' },
      ],
      note: 'One step here is one pass over $φ$ (one assignment, at most $ℓ$ literals read), the same in both lines; on a real machine a pass takes polynomially many steps in $ℓ$ (Theorem 2), the same factor in both lines; the gap between them is the factor $2^n$. Search meets its worst case when only 11…1 makes $φ$ true, or nothing does.',
    },
  };
});
