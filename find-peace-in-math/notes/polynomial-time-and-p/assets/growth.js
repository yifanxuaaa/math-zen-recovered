// The moving version of growth.svg: the running times n², n³ and 2ⁿ racing
// against a budget of steps, at 10⁹ steps per second.
//
// Two sets of budgets. "Second, day, year": 10⁹ steps, 86,400 · 10⁹ and
// 365.25 · 86,400 · 10⁹ (a year of 365.25 days, as in the kit's durations).
// "1000 times faster": the chapter's 10¹² steps, and 10¹⁵, the same time on a
// machine 1000 times faster (the budgets of growth.svg). The largest n within a
// budget B is ⌊B^{1/k}⌋ for nᵏ and ⌊log₂ B⌋ for 2ⁿ, computed exactly with
// BigInt below; the chapter's numbers (10⁶, 10⁴, 39; 31,622,776, 10⁵, 49) come
// out of the same code.
//
// The size slider runs over the powers of two (the kit's log2 scale), so n
// doubles at each notch, the way the log axes of the plot are spaced. Step
// doubles n too, moving the slider with it, and says which running time passed
// which budget, and at what exact n. Without JavaScript the plain picture stays.
import { liveAlgo, html, svg, math, svgMath, sup, formatCount, formatDuration } from '../../../assets/algo-kit.js';

const MAX_K = 29; // n up to 2²⁹ = 536,870,912, inside the plot's 10⁹
const STEPS_PER_SECOND = 10n ** 9n;
const DAY = 86400n * STEPS_PER_SECOND;
const YEAR = 31557600n * STEPS_PER_SECOND; // 365.25 days
const LOG2 = Math.log10(2);

// The three running times: exact values as BigInt, log10 for the plot.
const FUNS = [
  { tex: 'n^2', value: (n) => n * n, lg: (k) => 2 * k * LOG2, cls: 'live-goal' },
  { tex: 'n^3', value: (n) => n * n * n, lg: (k) => 3 * k * LOG2, cls: 'live-goal live-dash' },
  { tex: '2^n', value: (n) => 1n << n, lg: (k) => 2 ** k * LOG2, cls: 'live-rule' },
];

// The largest n with nᵏ ≤ B, by binary search; and with 2ⁿ ≤ B.
function root(B, k) {
  let lo = 0n;
  let hi = 1n;
  while (hi ** k <= B) hi *= 2n;
  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n;
    if (mid ** k <= B) lo = mid; else hi = mid;
  }
  return lo;
}
const largest = (B) => [root(B, 2n), root(B, 3n), BigInt(B.toString(2).length - 1)];
const lgBig = (x) => { const s = x.toString(); return s.length - 1 + Math.log10(Number(`${s[0]}.${s.slice(1, 16)}`)); };

const fmt = (x) => formatCount(x);
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const factor = (x) => (x >= 100 ? Math.round(x).toLocaleString('en-US') : String(Number(x.toPrecision(3))));

const SETS = [
  {
    name: 'Second, day, year',
    budgets: [
      { name: 'one second', head: '1 second', sub: `10${sup(9)}`, line: '1 s', B: STEPS_PER_SECOND },
      { name: 'one day', head: '1 day', sub: `8.64 × 10${sup(13)}`, line: '1 day', B: DAY },
      { name: 'one year', head: '1 year', sub: `3.15576 × 10${sup(16)}`, line: '1 year', B: YEAR },
    ],
    intro: 'Step doubles $n$, from 1, and says when each running time passes one second, one day and one year at $10^9$ steps per second. The slider sets $n$ too. Press Play or Step.',
    story: 'From one second to one year the budget grows by a factor of',
  },
  {
    name: '1000 times faster',
    budgets: [
      { name: `10${sup(12)} steps`, head: `10${sup(12)} steps`, sub: 'this machine', line: `10${sup(12)} steps`, B: 10n ** 12n },
      { name: `10${sup(15)} steps`, head: `10${sup(15)} steps`, sub: '1000 times faster', line: `10${sup(15)} steps`, B: 10n ** 15n },
    ],
    intro: `The chapter's budgets: $10^{12}$ steps, and $10^{15}$, what a machine 1000 times faster does in the same time. Step doubles $n$, from 1, and says when each running time passes each budget. Press Play or Step.`,
    story: 'A machine 1000 times faster multiplies the budget by',
  },
];
for (const set of SETS) {
  for (const b of set.budgets) b.fit = largest(b.B); // largest n within b, per running time
  // Every crossing: running time i passes budget j at n = fit + 1.
  set.events = set.budgets.flatMap((b, j) => FUNS.map((_, i) => ({ i, j, at: b.fit[i] + 1n })));
  // The first doubling of n at which every budget is passed.
  const last = set.events.reduce((m, e) => (e.at > m ? e.at : m), 0n);
  set.endK = (last - 1n).toString(2).length;
}

// Plot: steps against n, both on log axes, like growth.svg but to n = 10⁹.
const X0 = 46, X1 = 326, Y0 = 48, Y1 = 224, XD = 9, YD = 18;
const X = (lg) => X0 + ((X1 - X0) * lg) / XD;
const Y = (lg) => Y1 - ((Y1 - Y0) * Math.min(lg, YD)) / YD;

function plotView() {
  const view = svg('svg', { viewBox: '0 0 340 266', role: 'img', 'aria-label': 'Running times n squared, n cubed and 2 to the n on logarithmic axes, with the budgets as dashed lines, a dot where each running time leaves each budget, and a line at the current n.' });
  view.append(svg('path', { d: `M${X0} ${Y0 - 4}V${Y1}H${X1}`, class: 'live-axis' }));
  for (let d = 0; d <= XD; d += 1) {
    view.append(svg('path', { d: `M${X(d)} ${Y1}v4`, class: 'live-axis' }));
    if (d % 3 === 0) view.append(svg('text', { x: X(d), y: Y1 + 16, 'text-anchor': 'middle' }, d ? `10${d > 1 ? sup(d) : ''}` : '1'));
  }
  for (let d = 0; d <= YD; d += 3) {
    view.append(svg('path', { d: `M${X0 - 4} ${Y(d)}h4`, class: 'live-axis' }));
    if (d % 6 === 0) view.append(svg('text', { x: X0 - 7, y: Y(d) + 4, 'text-anchor': 'end' }, d ? `10${sup(d)}` : '1'));
  }
  view.append(svg('text', { x: (X0 + X1) / 2, y: 258, 'text-anchor': 'middle' }, 'input size n'));
  view.append(svg('text', { x: X0 - 7, y: Y0 - 8, 'text-anchor': 'end', class: 'algo-text' }, 'steps'));

  const lines = svg('g');
  view.append(lines);
  // The curves, clipped at 10¹⁸ like the plain picture, labelled where they leave it.
  const polyEnd = [9, 6];
  polyEnd.forEach((end, i) => view.append(svg('path', { d: `M${X(0)} ${Y(0)}L${X(end)} ${Y(YD)}`, class: `live-stroke ${FUNS[i].cls}` })));
  const top = Math.log10(YD / LOG2); // where 2ⁿ reaches 10¹⁸
  const pts = Array.from({ length: 61 }, (_, s) => { const x = (top * s) / 60; return `${X(x).toFixed(1)} ${Y(10 ** x * LOG2).toFixed(1)}`; });
  view.append(svg('path', { d: `M${pts.join('L')}`, class: `live-stroke ${FUNS[2].cls}` }));
  [[X(9) - 6, 'end'], [X(6), 'middle'], [X(top), 'middle']].forEach(([x, anchor], i) => {
    const label = svgMath(FUNS[i].tex, { x, y: Y0 - 8, 'text-anchor': anchor });
    label.classList.add('live-name', ...FUNS[i].cls.split(' ').filter((c) => c !== 'live-dash'));
    view.append(label);
  });

  const cursor = svg('path', { class: 'live-stroke live-thin live-ink' });
  let name = svgMath('', { y: 20, 'text-anchor': 'middle', class: 'algo-text' });
  view.append(cursor, name);
  const dots = svg('g');
  const marks = FUNS.map(() => view.appendChild(svg('circle', { r: 4.5, class: 'algo-box algo-now' })));

  let crossings = [];
  function budgets(set) {
    lines.replaceChildren();
    dots.replaceChildren();
    crossings = set.budgets.map((b) => {
      const y = Y(lgBig(b.B));
      lines.append(svg('path', { d: `M${X0} ${y}H${X1}`, class: 'live-level live-dash' }));
      lines.append(svg('text', { x: 106, y: y - 4 }, b.line));
      return b.fit.map((fit) => dots.appendChild(svg('circle', { cx: X(lgBig(fit)), cy: y, r: 4, class: 'algo-box' })));
    });
    view.insertBefore(dots, cursor);
  }
  function draw(set, k) {
    const n = 1n << BigInt(k);
    const x = X(k * LOG2);
    cursor.setAttribute('d', `M${x} ${Y0 - 4}V${Y1}`);
    const mx = Math.min(Math.max(x, X0 + 34), X1 - 34);
    const next = svgMath(`n = 2^{${k}}`, { x: mx, y: 20, 'text-anchor': 'middle', class: 'algo-text' });
    name.replaceWith(next);
    name = next;
    marks.forEach((m, i) => {
      const lg = FUNS[i].lg(k);
      m.setAttribute('cx', x);
      m.setAttribute('cy', Y(lg));
      m.setAttribute('class', `algo-box ${lg > YD ? 'algo-off' : 'algo-now'}`);
    });
    set.budgets.forEach((b, j) => b.fit.forEach((fit, i) => crossings[j][i].setAttribute('class', `algo-box ${n <= fit ? 'algo-yes' : 'algo-no'}`)));
  }
  return { view, budgets, draw };
}

// The largest n within each budget: one row per running time, one column per budget.
function gridView() {
  const view = svg('svg', { viewBox: '0 0 340 266', role: 'img', 'aria-label': 'The largest input size n within each budget, for each running time; a cell is green while the current n fits and rust once n has passed it.' });
  view.append(svg('text', { x: 12, y: 18, class: 'algo-title' }, 'Largest n within each budget'));
  const body = svg('g');
  const foot = svg('text', { x: 12, y: 252 });
  view.append(body, foot);
  let cells = [];
  function budgets(set) {
    body.replaceChildren();
    const nb = set.budgets.length;
    const gap = 6;
    const w = (330 - 68 - gap * (nb - 1)) / nb;
    const left = (j) => 68 + j * (w + gap);
    set.budgets.forEach((b, j) => {
      body.append(svg('text', { x: left(j) + w / 2, y: 44, 'text-anchor': 'middle', class: 'algo-text', 'font-size': 13 }, b.head));
      body.append(svg('text', { x: left(j) + w / 2, y: 59, 'text-anchor': 'middle', 'font-size': 10.5 }, b.sub));
    });
    cells = FUNS.map((f, i) => {
      const y = 68 + i * 54;
      const label = svgMath(f.tex, { x: 38, y: y + 28, 'text-anchor': 'middle' });
      label.classList.add('live-name', ...f.cls.split(' ').filter((c) => c !== 'live-dash'));
      body.append(label);
      return set.budgets.map((b, j) => {
        const box = svg('rect', { x: left(j), y, width: w, height: 46, rx: 6, class: 'algo-box' });
        const value = svg('text', { x: left(j) + w / 2, y: y + 21, 'text-anchor': 'middle', class: 'algo-text', 'font-size': 13 }, fmt(b.fit[i]));
        const note = svg('text', { x: left(j) + w / 2, y: y + 37, 'text-anchor': 'middle', 'font-size': 10.5 });
        body.append(box, value, note);
        return { box, note };
      });
    });
  }
  function draw(set, k, now = []) {
    const n = 1n << BigInt(k);
    set.budgets.forEach((b, j) => b.fit.forEach((fit, i) => {
      const fits = n <= fit;
      const hit = now.some((e) => e.i === i && e.j === j);
      const { box, note } = cells[i][j];
      box.setAttribute('class', `algo-box ${fits ? 'algo-yes' : 'algo-no'}${hit ? ' algo-now' : ''}`);
      note.textContent = fits ? 'fits' : 'passed';
      note.setAttribute('class', fits ? 'algo-yes' : 'algo-no');
    }));
    foot.textContent = `Colours for the current n = ${fmt(n)}.`;
  }
  return { view, budgets, draw };
}

liveAlgo('growth', ({ kit }) => {
  const plot = plotView();
  const grid = gridView();
  let set = SETS[0];

  // The slider belongs to the kit's Cost part; Step moves it, so the slider,
  // the picture and the counters always show the same n = 2ᵏ.
  const passedAt = (k) => set.events.filter((e) => (1n << BigInt(k)) >= e.at).length;
  function show(k, now) {
    plot.draw(set, k);
    grid.draw(set, k, now);
    kit.setCount({ n: 1n << BigInt(k), passed: passedAt(k) });
  }
  const moveTo = (k) => kit.setSize(2 ** k); // the kit redraws its rows, then onInput shows k
  const currentK = () => Math.round(Math.log2(kit.getSize() ?? 1));

  function* walk() {
    for (;;) {
      const from = currentK();
      const total = set.events.length;
      if (from >= set.endK) {
        yield { say: `$n = 2^{${from}}$: all ${total} budgets are passed. ${summary()}`, count: { n: 1n << BigInt(from), passed: total }, end: true, best: true };
        return;
      }
      const k = from + 1;
      const lo = 1n << BigInt(from);
      const n = 1n << BigInt(k);
      moveTo(k);
      const now = set.events.filter((e) => e.at > lo && e.at <= n);
      grid.draw(set, k, now);
      const head = `$n = 2^{${k}} = ${fmt(n)}$:`;
      let say;
      if (now.length) {
        const parts = FUNS.map((f, i) => {
          const mine = now.filter((e) => e.i === i).sort((a, b) => (a.at < b.at ? -1 : 1));
          if (!mine.length) return '';
          const where = mine.map((e) => `${set.budgets[e.j].name} at $n = ${fmt(e.at)}$ (${fmt(f.value(e.at))} steps)`);
          return `$${f.tex}$ passed ${list(where)}`;
        }).filter(Boolean);
        say = `${head} ${parts.join('; ')}.`;
      } else {
        const lastB = set.budgets.at(-1);
        const left = FUNS.map((f, i) => (n <= lastB.fit[i] ? `$${f.tex}$ takes ${formatDuration(f.value(n))}` : '')).filter(Boolean);
        say = `${head} nothing new passes a budget; ${list(left)}.`;
      }
      const passed = passedAt(k);
      const end = k >= set.endK;
      if (end) say += ` All ${total} budgets are passed. ${summary()}`;
      yield { say, count: { n, passed }, end, best: end };
    }
  }

  // How far the largest n moves from the first budget to the last.
  function summary() {
    const [a, b] = [set.budgets[0], set.budgets.at(-1)];
    const ratio = b.B / a.B;
    const times = (i) => factor(Number(b.fit[i]) / Number(a.fit[i]));
    const lg = Number(Math.log2(Number(ratio)).toPrecision(3));
    return `${set.story} ${fmt(ratio)}. The largest $n$ grows ${times(0)} times for $n^2$ and ${times(1)} times for $n^3$, close to the square and cube roots of ${fmt(ratio)}, but for $2^n$ only from ${fmt(a.fit[2])} to ${fmt(b.fit[2])}: ${fmt(b.fit[2] - a.fit[2])} more, close to $log_2 ${fmt(ratio)} = ${lg}$.`;
  }

  const problem = html('div');
  const p1 = html('p', 'algo-prose');
  p1.append('Three running times, ', math('n^2'), ', ', math('n^3'), ' and ', math('2^n'), ' steps, on a machine that does ', math('10^9'),
    ' steps per second. What is the largest input size ', math('n'), ' that fits in one second (', math('10^9'), ' steps), one day (86,400 seconds, ',
    math('8.64 × 10^{13}'), ' steps) or one year (365.25 days, ', math('3.15576 × 10^{16}'), ' steps)?');
  const p2 = html('p', 'algo-prose algo-faint');
  p2.append('The second set of budgets is the chapter\'s: ', math('10^{12}'), ' steps, and ', math('10^{15}'), ' for a machine 1000 times faster. Within ',
    math('B'), ' steps the largest ', math('n'), ' is ', math('⌊B^{1/k}⌋'), ' for ', math('n^k'), ' and ', math('⌊log_2 B⌋'), ' for ', math('2^n'), '.');
  problem.append(p1, p2);

  const modes = SETS.map((s) => ({
    name: s.name,
    intro: s.intro,
    counters: [
      { id: 'n', label: 'input size $n$', of: 'doubled at each step, from 1' },
      { id: 'passed', label: 'budgets passed', of: `of ${s.events.length} = 3 running times × ${s.budgets.length} budgets` },
    ],
    reset() {
      set = s;
      plot.budgets(s);
      grid.budgets(s);
      moveTo(0);
      return { count: { n: 1, passed: 0 } };
    },
    steps: walk,
  }));

  return {
    label: 'The running times n squared, n cubed and 2 to the n against budgets of a second, a day and a year at 10⁹ steps per second.',
    problem,
    picture: [plot.view, grid.view],
    key: [['algo-yes', 'n is within the budget'], ['algo-no', 'n has passed it'], ['algo-now', 'passed at this step']],
    modeLabel: 'Budgets',
    modes,
    size: {
      name: 'n',
      log2: true, // each notch doubles n
      min: 1,
      max: 2 ** MAX_K,
      value: 1,
      rows: (value) => {
        const k = Math.round(Math.log2(value));
        const n = 1n << BigInt(k);
        const rows = [
          { label: 'Input size', formula: `n = 2^{${k}}`, count: n, time: false },
          { label: '$n^2$', count: n * n, unit: k ? 'steps' : 'step' },
          { label: '$n^3$', count: n * n * n, unit: k ? 'steps' : 'step' },
        ];
        // 2ⁿ exactly while it is small enough to print; beyond n = 1024 its
        // number of digits, ⌊n log₁₀ 2⌋ + 1 (checked exactly for every n = 2ᵏ here).
        if (k <= 10) rows.push({ label: '$2^n$', count: 1n << n, unit: 'steps' });
        else rows.push({ label: 'Length of $2^n$', count: Math.floor(2 ** k * LOG2) + 1, unit: 'digits, so $2^n$ steps take longer than the age of the universe', time: false });
        return rows;
      },
      note: 'Each notch of the slider doubles $n$, as the plot\'s axis does. The dots on the plot and the numbers in the table are the exact largest $n$ within each budget. A year is 365.25 days.',
      onInput(value) { show(Math.round(Math.log2(value))); },
    },
  };
});
