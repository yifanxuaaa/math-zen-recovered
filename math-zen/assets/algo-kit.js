// algo-kit.js: the shared frame of the algorithm pictures (the P vs NP chapters).
//
// An algorithm picture is a figure in three labelled parts, the same in every
// animation:
//
//   Problem    the instance (a formula, a graph, a list of cities)
//   Algorithm  the picture the steps change, a one-line caption saying what
//              the algorithm just did, and the controls: Play/Pause, Step,
//              Reset and a speed choice
//   Cost       counters of the operations so far, each beside the formula it
//              should match, and an optional size slider that gives the exact
//              count for any n and how long it takes at 10⁹ steps per second
//
// Nothing moves until the reader presses Play or Step. With
// prefers-reduced-motion: reduce, Play takes one step every 2 seconds and the
// kit's colour changes do not fade. The figure is keyboard operable: every
// control is a button or a slider, and inside the figure → steps, K plays or
// pauses and R resets.
//
// An animation is a list of steps. A mode's steps() is a generator: each
// `yield` is one step, after the generator has changed the picture. It yields
// { say, count, end, best }:
//   say    the caption, one sentence on what the algorithm just did; formulas
//          go between dollar signs, 'Try 3: $x_1 = 0$' (see rich() below)
//   count  the counters' values after this step, e.g. { tried: 3, read: 14 };
//          count what the code really did, never a number typed in
//   end    true on the last step (Step is then disabled, Play reads "Play again")
//   best   true to mark the final state as the result (the caption turns green)
// reset() draws the starting picture; the kit calls it on load, on Reset, on a
// change of mode and before Play again. It may return { say, count } to replace
// the mode's intro caption and the zero counters.
//
// Usage, from wiki/notes/<slug>/assets/<name>.js:
//
//   import { liveAlgo, html, svg, sup, toggles } from '../../../assets/algo-kit.js';
//
//   liveAlgo('count-up', ({ reduced, kit }) => {
//     const view = svg('svg', { viewBox: '0 0 340 80', role: 'img', 'aria-label': 'Cells lit one by one' });
//     const cells = Array.from({ length: 8 }, (_, i) =>
//       view.appendChild(svg('rect', { x: 10 + 40 * i, y: 20, width: 34, height: 34, rx: 4, class: 'algo-box' })));
//     const skip = [false, false];             // reader's choices, as toggle buttons
//     const problem = html('div');
//     const pick = html('div', 'live-controls');
//     pick.append(toggles('Cells to skip', skip.map((on, k) => ({ on, text: `skip $c_${k + 1}$` })),
//       (k, on) => { skip[k] = on; kit.reset(); }));
//     problem.append(html('p', 'algo-prose', 'Eight cells, all dark.'), pick);
//     return {
//       label: 'A counter that lights eight cells, one per step.',
//       problem,                             // a string with $formulas$, or a node
//       picture: view,                       // a node, or an array of nodes shown side by side
//       modes: [{
//         name: 'Light',                     // two or more modes get a choice of buttons
//         intro: 'Press Play or Step to light the first cell.',
//         counters: [{ id: 'lit', label: 'cells lit', of: 'of $n = 8$' }],
//         reset() { for (const c of cells) c.setAttribute('class', 'algo-box'); },
//         *steps() {
//           let lit = 0;
//           for (let i = 0; i < 8; i += 1) {
//             if (!skip[i]) { cells[i].setAttribute('class', 'algo-box algo-yes'); lit += 1; }
//             yield { say: `Cell ${i + 1}.`, count: { lit }, end: i === 7, best: i === 7 };
//           }
//         },
//       }],
//       size: {                              // optional
//         name: 'n', min: 1, max: 60, value: 8,
//         rows: (n) => [{ label: 'Cells', formula: 'n', count: n, unit: n === 1 ? 'cell' : 'cells' }],
//         note: 'One step per cell.',        // optional, under the rows
//         onInput(n) {},                     // optional, when the picture follows the slider
//       },
//     };
//   });
//
// The size slider. The form above is one parameter in whole steps (add
// step: k for steps of k). Two more scales, each giving the value itself to
// rows, onInput, the label and the controller:
//   log2: true      min and max are powers of two and each notch doubles the
//                   value: { name: 'n', log2: true, min: 1, max: 2 ** 29, value: 1 }
//   values: [...]   any increasing list of values, one per notch
// format(value) sets the label after 'n = ' (default: the number, with commas
// for log2 and values). Several parameters, one slider each, share the rows:
//   size: { params: [{ name: 'n', min: 3, max: 1000, value: 3 },
//                    { name: 'm', min: 1, max: 1000, value: 2 }],
//           rows: ({ n, m }) => [...], onInput({ n, m }, changedName) {} }
//
// The controller. build() gets { reduced, kit }; kit drives the figure from
// script, so an animation never reaches into the kit's markup. Its calls work
// once the figure is made (in reset(), steps() and event handlers; while
// build() runs they do nothing):
//   kit.setCount({ id: value })  write counters now, as a step's count does
//   kit.setSize(value)           move the (first) slider to value; for several
//   kit.setSize({ m: 4 })        parameters, the named ones. As a move by the
//                                reader: the rows are redrawn, onInput runs once
//   kit.getSize(name)            a slider's current value (default: the first)
//   kit.sizes()                  all of them, { n, m }
//   kit.reset()                  what the Reset button does
//   kit.figure                   the <figure>
//
// Buttons of your own, in the look of the mode and speed buttons:
//   choice(label, names, current, onPick, { text })
//                one of several pressed; onPick(name) after it repaints
//   toggles(label, items, onFlip, { text })
//                items [{ on, text }], each button on or off by itself; text a
//                string or (on) => string; onFlip(index, on) after it repaints
// Both return a div.live-choice (put it in a div.live-controls); label is its
// accessible name, text the visible label before the buttons (default label,
// false for none). Button texts may hold $formulas$, which keep the button's
// colour when it is pressed.
//
// liveAlgo replaces every img[data-live="<name>"] (and the paragraph it is in)
// with the figure; the plain picture stays as the version without JavaScript.
// The figure carries the live classes of styles.css (.live, .live-wide,
// .live-controls, .live-stats, .live-say, .live-choice, .live-key) and the
// algo-* classes of algo-kit.css, which this module loads itself.
//
// Classes for the picture, in algo-kit.css (SVG shapes and text):
//   algo-box    a cell or node outline, paper fill       algo-yes  true, accepted, chosen (green)
//   algo-edge   a line between nodes                     algo-no   false, rejected (rust)
//   algo-text   ink text; algo-faint muted text          algo-now  the item being looked at (ink outline)
//   algo-big    larger figure text (a bit, a digit)      algo-off  not reached yet (faint)
//   algo-title  the small title of a view
//
// Formulas: every text the kit shows (problem string, caption, counter label
// and `of`, size rows and note) may hold formulas between dollar signs, so
// 'C_3 is false' is written '$C_3$ is false'; rich(text) gives the same nodes
// for your own HTML. A size row's `formula` is a formula already ('2^{n}').
// math('x_1 ∨ ¬x_3') gives an HTML span and svgMath('x_1 ∨ ¬x_3',
// { x, y }) an SVG <text>, in the page's KaTeX fonts: letters italic, a run of
// letters a product as in KaTeX ('6mn' is 6·m·n, 'dg' the edge d, g), but
// log, ln, exp, min, max, sin, cos, tan, gcd, lim and OPT upright; words go in
// \text{…} or \mathrm{…} ('a_1\\text{ again}'); _1 or _{12} a subscript, ^n or
// ^{n-1} a superscript, operators as Unicode. For a line that mixes words and
// formulas, svgMath(line, attrs, { words: true }) (or math(line, { words:
// true })) sets every run of two or more letters upright as a word.
// Keep 'algo-math' when changing such a text's class (use classList). Wrap a
// piece of a long formula in a span.algo-nowrap so the formula breaks between
// pieces at phone width.
//
// Other exports: html(tag, cls, text), svg(tag, attrs, text), sup(n) and
// sub(n) (Unicode digits, sup(4) is '⁴'), formatCount(x) (exact, with commas;
// above 33 digits '≈ 4.16 × 10⁸⁰'), formatDuration(steps) (the time at 10⁹ steps
// per second, from ns to "longer than the age of the universe"), RATE_TEXT,
// and choice() and toggles() (above).

const NS = 'http://www.w3.org/2000/svg';
const SPEEDS = [['slow', 1600], ['normal', 850], ['fast', 320]]; // ms per step
const STILL_MS = 2000; // the fixed pace of Play with reduced motion
const PER_SECOND = 1e9;
export const RATE_TEXT = 'at 10⁹ steps per second';

export const svg = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
export const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

// A formula in the page's math fonts: letters (and Greek) italic, a run of
// letters being a product of single letters as in KaTeX ('mn' is m times n),
// except the names in MATH_NAMES, which stay upright; \text{…} and \mathrm{…}
// upright as written; x_1 or x_{12} a subscript, 2^n or 2^{n-1} a superscript;
// everything else as written, so operators are typed as Unicode (¬ ∨ ∧ ≤ ·).
// math() gives an HTML span, svgMath() an SVG <text> (attrs as for svg()).
// With { words: true } every run of two or more letters is a word set upright,
// for a line that mixes words and formulas ('tour 3: r a b c').
const MATH_NAMES = new Set(['log', 'ln', 'exp', 'min', 'max', 'sin', 'cos', 'tan', 'gcd', 'lim', 'OPT']);
function parseMath(source, { words = false } = {}) {
  const out = []; // [kind, text] with kind '' | 'i' | 'sub' | 'sup'
  let plain = '';
  const flush = () => { if (plain) out.push(['', plain]); plain = ''; };
  for (let i = 0; i < source.length;) {
    const c = source[i];
    const upright = /^\\(?:text|mathrm)\{/.exec(source.slice(i));
    if (upright) {
      const close = source.indexOf('}', i + upright[0].length);
      plain += source.slice(i + upright[0].length, close < 0 ? source.length : close);
      i = close < 0 ? source.length : close + 1;
      continue;
    }
    if ((c === '_' || c === '^') && i + 1 < source.length) {
      flush();
      let body;
      if (source[i + 1] === '{') {
        const close = source.indexOf('}', i + 2);
        body = source.slice(i + 2, close < 0 ? source.length : close);
        i = close < 0 ? source.length : close + 1;
      } else {
        const run = /^\d+|^./u.exec(source.slice(i + 1))[0];
        body = run;
        i += 1 + run.length;
      }
      out.push([c === '_' ? 'sub' : 'sup', body]);
      continue;
    }
    const word = /^[A-Za-z\u03b1-\u03c9\u03d5]+/u.exec(source.slice(i));
    if (word) {
      const run = word[0];
      if (run.length > 1 && (words || MATH_NAMES.has(run))) plain += run;
      else { flush(); for (const letter of run) out.push(['i', letter]); }
      i += run.length;
      continue;
    }
    plain += c;
    i += 1;
  }
  flush();
  return out;
}
export function math(source, options) {
  const span = html('span', 'algo-math');
  for (const [kind, text] of parseMath(source, options)) span.append(kind ? html(kind, null, text) : text);
  return span;
}
export function svgMath(source, attrs = {}, options) {
  const text = svg('text', attrs);
  text.classList.add('algo-math');
  for (const [kind, body] of parseMath(source, options)) {
    if (!kind) { text.append(body); continue; }
    const t = svg('tspan', kind === 'i' ? { class: 'algo-i' } : { 'baseline-shift': kind === 'sub' ? '-0.3em' : '0.6em', 'font-size': '72%' }, body);
    text.append(t);
  }
  return text;
}

// Text with formulas between dollar signs, as nodes: 'Try $x_1 = 0$ first'.
// Captions, the problem, counters, size rows and notes are all read this way.
export function rich(text) {
  return String(text).split('$').map((piece, i) => (i % 2 ? math(piece) : piece)).filter((p) => p !== '');
}
const fill = (node, text) => { node.replaceChildren(...rich(text)); return node; };

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const digits = (n, set) => String(n).replace(/\d/g, (d) => set[d]).replace('-', set === SUP ? '⁻' : '₋');
export const sup = (n) => digits(n, SUP);
export const sub = (n) => digits(n, SUB);

// log10 of a count given as a number or a BigInt of any size.
function log10(x) {
  if (typeof x === 'bigint') {
    const s = x.toString();
    if (s.length < 16) return Math.log10(Number(x));
    return s.length - 1 + Math.log10(Number(`${s[0]}.${s.slice(1, 16)}`));
  }
  return Math.log10(x);
}

// m × 10^k with three significant digits.
function science(lg) {
  let k = Math.floor(lg);
  let m = Number((10 ** (lg - k)).toPrecision(3));
  if (m >= 10) { m /= 10; k += 1; }
  return `${m} × 10${sup(k)}`;
}
const three = (x) => (x >= 1e6 ? science(Math.log10(x)) : Number(x.toPrecision(3)).toLocaleString('en-US'));

export function formatCount(x) {
  if (typeof x === 'number' && !Number.isSafeInteger(x)) return `≈ ${science(log10(x))}`;
  const s = BigInt(x).toString();
  if (s.length > 33) return `≈ ${science(log10(BigInt(x)))}`;
  return BigInt(x).toLocaleString('en-US');
}

const UNITS = [
  [1e-6, 1e-9, 'ns'], [1e-3, 1e-6, 'µs'], [1, 1e-3, 'ms'], [60, 1, 's'],
  [3600, 60, 'minutes'], [86400, 3600, 'hours'], [365.25 * 86400, 86400, 'days'],
];
const YEAR = 365.25 * 86400;
const UNIVERSE = 13.8e9; // years

// How long `steps` steps take at 10⁹ steps per second.
export function formatDuration(steps) {
  const lg = log10(steps) - Math.log10(PER_SECOND); // log10 of the seconds
  if (!Number.isFinite(lg)) return '0 ns';
  const seconds = 10 ** lg;
  for (const [below, size, unit] of UNITS) {
    if (seconds < below) {
      const value = Number((seconds / size).toPrecision(3));
      return `${value.toLocaleString('en-US')} ${value === 1 && unit.length > 2 ? unit.slice(0, -1) : unit}`;
    }
  }
  const years = lg - Math.log10(YEAR);
  const text = years < 6 ? `${three(10 ** years)} ${three(10 ** years) === '1' ? 'year' : 'years'}` : `${science(years)} years`;
  return years > Math.log10(UNIVERSE) ? `${text}, longer than the age of the universe (13.8 × 10⁹ years)` : text;
}

// The stylesheet, once per page; figures wait for it so they never flash unstyled.
const styled = new Promise((resolve) => {
  const href = new URL('./algo-kit.css', import.meta.url).href;
  if (document.querySelector(`link[href="${href}"]`)) return resolve();
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
  link.addEventListener('load', resolve);
  link.addEventListener('error', resolve);
  setTimeout(resolve, 1500);
  document.head.append(link);
});

const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');

export function liveAlgo(name, build) {
  const imgs = document.querySelectorAll(`img[data-live="${name}"]`);
  if (!imgs.length) return;
  styled.then(() => { for (const img of imgs) mount(img, build); });
}

// One of several, as the mode and speed buttons: a group of buttons of which
// exactly one is pressed. names may hold formulas between dollar signs.
// onPick(name) runs after the buttons are repainted. text is the visible
// label (false for none); label is always the group's accessible name.
export function choice(label, names, current, onPick, { text = label } = {}) {
  const group = group_(label, text);
  const buttons = names.map((name) => {
    const button = fill(html('button'), name);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === current));
    button.addEventListener('click', () => {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
      onPick(name);
    });
    return button;
  });
  group.append(...buttons);
  return group;
}

// Buttons that each switch on and off by themselves, as the values of the
// variables of an assignment. items: [{ on, text }], text a string or
// (on) => string, either holding formulas between dollar signs. A press
// flips that item, repaints its button, then calls onFlip(index, on).
export function toggles(label, items, onFlip, { text = label } = {}) {
  const group = group_(label, text);
  const state = items.map((item) => Boolean(item.on));
  const paint = (b, k) => {
    const t = items[k].text;
    fill(b, typeof t === 'function' ? t(state[k]) : t);
    b.setAttribute('aria-pressed', String(state[k]));
  };
  group.append(...items.map((_, k) => {
    const b = html('button');
    b.type = 'button';
    paint(b, k);
    b.addEventListener('click', () => {
      state[k] = !state[k];
      paint(b, k);
      onFlip(k, state[k]);
    });
    return b;
  }));
  return group;
}

function group_(label, text) {
  const group = html('div', 'live-choice');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  if (text) group.append(fill(html('span'), text));
  return group;
}

function part(title) {
  const box = html('section', `algo-part algo-${title.toLowerCase()}`);
  const label = html('p', 'algo-label', title);
  label.id = `algo-${Math.random().toString(36).slice(2, 9)}`;
  box.setAttribute('aria-labelledby', label.id);
  box.append(label);
  return box;
}

function mount(img, build) {
  // The controller the animation gets: filled in below, once the parts exist.
  // They do nothing while build() runs, before the figure is made.
  let slider = null;
  let ready = false;
  const kit = {
    get figure() { return ready ? figure : null; },
    reset() { if (ready) reset(); },
    setCount(count) { if (ready) show({ count }); },
    setSize(value) { if (ready) slider?.set(value); },
    getSize: (name) => slider?.get(name),
    sizes: () => slider?.all() ?? {},
  };
  const spec = build({ reduced: reducedQuery.matches, kit });
  const modes = spec.modes;
  const figure = html('figure', 'live live-wide algo');
  if (spec.label) figure.setAttribute('aria-label', spec.label);

  // Problem
  const problem = part('Problem');
  const content = typeof spec.problem === 'string' ? fill(html('p', 'algo-prose'), spec.problem) : spec.problem;
  if (content) problem.append(...[].concat(content));

  // Algorithm
  const algorithm = part('Algorithm');
  const head = algorithm.firstChild;
  let mode = modes[0];
  if (modes.length > 1) {
    const top = html('div', 'algo-head');
    head.replaceWith(top);
    top.append(head, choice(spec.modeLabel ?? 'Algorithm', modes.map((m) => m.name), mode.name, (name) => {
      mode = modes.find((m) => m.name === name);
      counters();
      reset();
    }, { text: false }));
  }
  const pictures = [].concat(spec.picture);
  let views = pictures[0];
  if (pictures.length > 1) {
    views = html('div', 'live-views');
    views.append(...pictures);
  }
  algorithm.append(views);
  if (spec.key) {
    const key = html('ul', 'live-key');
    for (const [cls, text] of spec.key) {
      const item = html('li');
      item.append(html('i', cls), text);
      key.append(item);
    }
    algorithm.append(key);
  }
  const say = html('p', 'live-say');
  let said = '';
  say.setAttribute('aria-live', 'polite');
  const controls = html('div', 'live-controls');
  const button = (text, keys) => {
    const b = html('button', null, text);
    b.type = 'button';
    if (keys) b.setAttribute('aria-keyshortcuts', keys);
    return b;
  };
  const play = button('Play', 'K');
  const step = button('Step', 'ArrowRight');
  const again = button('Reset', 'R');
  let wait = SPEEDS[1][1];
  const speed = choice('Speed', SPEEDS.map(([n]) => n), SPEEDS[1][0], (n) => { wait = SPEEDS.find(([m]) => m === n)[1]; });
  speed.classList.add('algo-speed');
  speed.hidden = reducedQuery.matches; // with reduced motion Play has one slow pace
  controls.append(play, step, again, speed);
  algorithm.append(say, controls);

  // Cost
  const cost = part('Cost');
  const stats = html('dl', 'live-stats algo-stats');
  cost.append(stats);
  let values = {};
  function counters() {
    stats.replaceChildren();
    values = {};
    for (const c of mode.counters ?? []) {
      const row = html('div');
      const value = html('dd', null, '0');
      row.append(fill(html('dt'), c.label), value);
      if (c.of) row.append(fill(html('dd', 'algo-of'), c.of));
      stats.append(row);
      values[c.id] = value;
    }
  }
  if (spec.size) {
    slider = sizeSlider(spec.size);
    cost.append(slider.node);
  }

  figure.append(problem, algorithm, cost);

  // The stepper.
  let steps = null;
  let finished = false;
  let timer = 0;
  const show = (s = {}) => {
    if (s.say != null && said !== s.say) fill(say, (said = s.say));
    for (const [id, v] of Object.entries(s.count ?? {})) if (values[id]) values[id].textContent = formatCount(v);
  };
  function reset() {
    pause();
    finished = false;
    figure.classList.remove('is-best', 'is-done');
    for (const v of Object.values(values)) v.textContent = '0';
    fill(say, (said = mode.intro ?? ''));
    show(mode.reset?.() ?? {});
    steps = mode.steps();
    step.disabled = false;
    play.textContent = 'Play';
  }
  function advance() {
    if (finished) return false;
    const next = steps.next();
    if (!next.done) show(next.value);
    if (next.done || next.value.end) {
      finished = true;
      figure.classList.add('is-done');
      figure.classList.toggle('is-best', Boolean(!next.done && next.value.best));
      if (document.activeElement === step) play.focus(); // keep the keyboard in the figure
      step.disabled = true;
      pause();
      play.textContent = 'Play again';
    }
    return !finished;
  }
  function pause() {
    clearTimeout(timer);
    timer = 0;
    if (!finished) play.textContent = 'Play';
    figure.classList.remove('is-playing');
  }
  function tick() {
    if (!figure.isConnected) return pause();
    if (advance()) timer = setTimeout(tick, reducedQuery.matches ? STILL_MS : wait);
  }
  function toggle() {
    if (timer) return pause();
    if (finished) reset();
    play.textContent = 'Pause';
    figure.classList.add('is-playing');
    tick();
  }
  play.addEventListener('click', toggle);
  step.addEventListener('click', () => { pause(); advance(); });
  again.addEventListener('click', reset);
  figure.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input, select, textarea')) return;
    const key = event.key.toLowerCase();
    if (key === 'arrowright') { pause(); advance(); }
    else if (key === 'k') toggle();
    else if (key === 'r') reset();
    else return;
    event.preventDefault();
  });

  ready = true;
  counters();
  reset();
  (img.closest('p') ?? img).replaceWith(figure);
}

// The size slider(s). A parameter is { name, min, max, value } in whole steps
// (step, default 1); with log2: true, powers of two from min to max, each
// notch doubling the value; with values: [...], any list of values in order.
// The label shows the value itself, as format(value) gives it (default: the
// number, with commas when the scale is not whole steps). Everything outside
// this function sees values, never slider positions.
function sizeSlider(size) {
  const multi = Array.isArray(size.params);
  const box = html('div', 'algo-size');
  const rows = html('ul', 'algo-rows');
  const params = (multi ? size.params : [size]).map((p) => {
    let values = p.values ? [...p.values] : null;
    if (!values && p.log2) {
      values = [];
      for (let v = p.min; v <= p.max; v *= 2) values.push(v);
    }
    const step = p.step ?? 1;
    const lo = values ? 0 : p.min;
    const hi = values ? values.length - 1 : p.max;
    const at = (pos) => (values ? values[pos] : pos);
    const gap = (x, v) => (p.log2 ? Math.abs(Math.log2(Number(x)) - Math.log2(Number(v))) : Math.abs(Number(x) - Number(v)));
    const nearest = (v) => {
      if (!values) return Math.min(hi, Math.max(lo, lo + Math.round((Number(v) - lo) / step) * step));
      let best = 0;
      values.forEach((x, k) => { if (gap(x, v) < gap(values[best], v)) best = k; });
      return best;
    };
    const text = (v) => String(p.format ? p.format(v) : values ? formatCount(v) : v);
    const line = html('div', 'live-controls');
    const label = html('label');
    const out = html('output');
    const range = html('input');
    Object.assign(range, { type: 'range', min: String(lo), max: String(hi), step: String(values ? 1 : step) });
    range.value = String(nearest(p.value ?? at(lo)));
    label.append(math(p.name), ' = ', out);
    range.id = `algo-${p.name.replace(/\W/g, '') || 'n'}-${Math.random().toString(36).slice(2, 9)}`;
    label.htmlFor = range.id;
    line.append(label, range);
    box.append(line);
    return { name: p.name, range, out, text, value: () => at(Number(range.value)), move: (v) => { range.value = String(nearest(v)); } };
  });
  box.append(rows);
  if (size.note) box.append(fill(html('p', 'algo-note'), size.note));
  const all = () => Object.fromEntries(params.map((p) => [p.name, p.value()]));
  const arg = () => (multi ? all() : params[0].value());
  function draw() {
    for (const p of params) {
      const t = p.text(p.value());
      fill(p.out, t);
      p.range.setAttribute('aria-valuetext', `${p.name} = ${t.replaceAll('$', '')}`);
    }
    rows.replaceChildren();
    for (const row of size.rows(arg())) {
      const item = html('li');
      const exact = formatCount(row.count);
      const amount = row.formula && row.formula !== exact ? `$${row.formula}$ = ${exact}` : exact;
      item.append(fill(html('span', 'algo-row-label'), `${row.label}: `), fill(html('span', 'algo-row-count'), `${amount}${row.unit ? ` ${row.unit}` : ''}`));
      if (row.time !== false) item.append(html('span', 'algo-time', `${RATE_TEXT}: ${formatDuration(row.count)}`));
      rows.append(item);
    }
  }
  const changed = (name) => {
    draw();
    size.onInput?.(arg(), name);
  };
  for (const p of params) p.range.addEventListener('input', () => changed(p.name));
  draw();
  return {
    node: box,
    // set(value) moves the first slider, set({ m: 4 }) the named ones; as a
    // move by the reader, the rows are redrawn and onInput runs once.
    set(value) {
      const named = value !== null && typeof value === 'object';
      for (const p of params) if (named ? p.name in value : p === params[0]) p.move(named ? value[p.name] : value);
      changed(named ? Object.keys(value)[0] : params[0].name);
    },
    get: (name) => (params.find((p) => p.name === name) ?? params[0]).value(),
    all,
  };
}
