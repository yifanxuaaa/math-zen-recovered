// The movable version of doubling.svg, drawn by tools/figures/big-o-and-cost.py.
//
// 33 appends to an array that starts with one slot and doubles when it is
// full. An append costs 1 to write its element, plus 1 for every element
// copied when the array is full and moves to a new one twice the size. Each
// append also pays 3 into a bank; the cheap ones save 2, and a copy spends
// what was saved. The bars are the cost of each append, the line is the bank,
// which never goes below zero, and the row on top is the array itself. Play
// runs the appends, Step one, Reset starts over. Nothing moves until a button
// is pressed; with reduced motion Play shows the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const N = 33;
const CHARGE = 3;
const X0 = 40;
const X1 = 348;
const Y0 = 80;
const Y1 = 232;
const TOP = 36;
const SLOTS = 64;
const GAP = 520;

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
// The appends 1..N: { cost, copied, cap, total, bank } after each.
function appends() {
  let cap = 1;
  let size = 0;
  let total = 0;
  const out = [];
  for (let i = 1; i <= N; i += 1) {
    let copied = 0;
    if (size === cap) {
      copied = size;
      cap *= 2;
    }
    size += 1;
    total += 1 + copied;
    out.push({ cost: 1 + copied, copied, cap, total, bank: CHARGE * i - total });
  }
  return out;
}
const RUN = appends();
const xOf = (i) => X0 + ((i - 0.5) / N) * (X1 - X0);
const yOf = (v) => Y1 - (v / TOP) * (Y1 - Y0);

function addStyle() {
  if (document.getElementById('doubling-style')) return;
  const style = document.createElement('style');
  style.id = 'doubling-style';
  style.textContent = `
.live .doubling-grid { stroke: var(--color-rule); stroke-width: 0.6; }
.live .doubling-slot { fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 0.6; }
.live .doubling-slot.is-used { fill: var(--color-plot-goal); stroke: var(--color-plot-goal); }
.live .doubling-slot.is-copied { fill: var(--color-plot-rule); stroke: var(--color-plot-rule); }
.live .doubling-slot.is-off { visibility: hidden; }
.live .doubling-write { fill: var(--color-plot-goal); stroke: none; }
.live .doubling-copy { fill: var(--color-plot-rule); stroke: none; }
.live .doubling-bar.is-current { stroke: var(--color-ink); stroke-width: 1.2; }
.live .doubling-charge { stroke: var(--color-ink); stroke-width: 1; stroke-dasharray: 4 3; }
.live .doubling-bank { fill: none; stroke: var(--color-plot-blue); stroke-width: 2; stroke-linejoin: round; }
.live .doubling-dot { fill: var(--color-plot-blue); stroke: var(--color-figure); stroke-width: 1.2; }
.live svg text.doubling-text { font-size: 12px; }
.live svg text.doubling-ink { fill: var(--color-ink); font-size: 12px; }
.live .live-controls.doubling-controls button:disabled { opacity: 0.45; cursor: default; }
.live .doubling-stats dd { font-size: 1rem; }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 360 304', role: 'img', 'aria-label': 'Appends to an array that doubles when full. On top, the array\'s slots, used and free. Below, a bar for the cost of each append, 1 for most and a tall bar when the array doubles and copies every element; a line for the bank, which gains 2 on each cheap append and pays for each copy, never going below zero; a dashed line at 3, what each append pays.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'Append to an array that doubles'));
  const arrayText = view.appendChild(svg('text', { x: 12, y: 40, class: 'doubling-ink' }));
  const slot = (X1 - 12) / SLOTS;
  const slots = Array.from({ length: SLOTS }, (_, i) => view.appendChild(svg('rect', { x: 12 + i * slot + 0.4, y: 46, width: slot - 0.8, height: 12, rx: 0.5, class: 'doubling-slot' })));
  for (let v = 0; v <= TOP; v += 10) {
    view.append(svg('line', { x1: X0, y1: yOf(v), x2: X1, y2: yOf(v), class: 'doubling-grid' }));
    view.append(svg('text', { x: X0 - 6, y: yOf(v) + 4, 'text-anchor': 'end', class: 'doubling-text' }, String(v)));
  }
  view.append(svg('text', { x: 12, y: 72, class: 'doubling-text' }, 'cost'));
  const bw = ((X1 - X0) / N) * 0.72;
  const bars = RUN.map((r, k) => view.appendChild(svg('rect', { x: xOf(k + 1) - bw / 2, y: yOf(r.cost), width: bw, height: yOf(0) - yOf(r.cost), rx: 0.5, class: `doubling-bar ${r.copied ? 'doubling-copy' : 'doubling-write'}` })));
  view.append(svg('line', { x1: X0, y1: yOf(CHARGE), x2: X1, y2: yOf(CHARGE), class: 'doubling-charge' }));
  const bank = view.appendChild(svg('polyline', { class: 'doubling-bank' }));
  const dot = view.appendChild(svg('circle', { r: 3.5, class: 'doubling-dot' }));
  for (const i of [1, 9, 17, 25, 33]) view.append(svg('text', { x: xOf(i), y: Y1 + 16, 'text-anchor': 'middle', class: 'doubling-text' }, String(i)));
  view.append(svg('text', { x: (X0 + X1) / 2, y: Y1 + 30, 'text-anchor': 'middle', class: 'doubling-text' }, 'append number'));
  view.append(svg('rect', { x: 12, y: 271, width: 12, height: 10, class: 'doubling-write' }));
  view.append(svg('text', { x: 28, y: 280, class: 'doubling-text' }, 'write: 1'));
  view.append(svg('rect', { x: 98, y: 271, width: 12, height: 10, class: 'doubling-copy' }));
  view.append(svg('text', { x: 114, y: 280, class: 'doubling-text' }, 'write + copy all'));
  view.append(svg('line', { x1: 222, y1: 276, x2: 246, y2: 276, class: 'doubling-bank' }));
  view.append(svg('text', { x: 252, y: 280, class: 'doubling-text' }, 'bank'));
  view.append(svg('line', { x1: 12, y1: 293, x2: 36, y2: 293, class: 'doubling-charge' }));
  view.append(svg('text', { x: 42, y: 297, class: 'doubling-text' }, `paid per append: ${CHARGE}`));
  const totalText = view.appendChild(svg('text', { x: X1, y: 297, 'text-anchor': 'end', class: 'doubling-ink' }));
  figure.append(view);

  const controls = html('div', 'live-controls doubling-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats live-stats-four doubling-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const statN = stat('appends n');
  const statTotal = stat('total cost');
  const statMean = stat('total ÷ n');
  const statBank = stat('bank');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(controls, stats, say);

  let done = 0;
  let timer = 0;

  function draw() {
    const r = RUN[done - 1];
    const cap = r ? r.cap : 1;
    slots.forEach((s, i) => {
      s.classList.toggle('is-off', i >= cap);
      s.classList.toggle('is-copied', !!r && r.copied > 0 && i < r.copied);
      s.classList.toggle('is-used', i < done && !(r && r.copied > 0 && i < r.copied));
    });
    arrayText.textContent = `the array: ${done} of ${cap} slot${cap === 1 ? '' : 's'} used`;
    bars.forEach((b, k) => {
      b.style.visibility = k < done ? 'visible' : 'hidden';
      b.classList.toggle('is-current', k === done - 1);
    });
    const pts = [[xOf(0.5), yOf(0)], ...RUN.slice(0, done).map((s, k) => [xOf(k + 1), yOf(s.bank)])];
    bank.setAttribute('points', pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
    const [dx, dy] = pts[pts.length - 1];
    dot.setAttribute('cx', dx);
    dot.setAttribute('cy', dy);
    const total = r ? r.total : 0;
    totalText.textContent = r ? `total ${total}, ${(total / done).toFixed(2)} per append` : '';
    statN.textContent = String(done);
    statTotal.textContent = String(total);
    statMean.textContent = r ? (total / done).toFixed(2) : '–';
    statBank.textContent = String(r ? r.bank : 0);
    step.disabled = done === N;
    figure.classList.toggle('is-best', done === N);
    let text;
    if (!r) text = `An empty array with room for 1 element. Each append writes one element, cost 1. When the array is full, the append first moves everything to a new array twice the size, cost 1 for each element copied. Every append also pays ${CHARGE} coins into a bank.`;
    else if (r.copied) text = `Append ${done}: the array was full, so it doubles to ${r.cap} slots and copies ${r.copied === 1 ? 'its 1 element' : `all ${r.copied} elements`} (rust), then writes the new one: cost ${r.cost}. The bank paid for it: it had ${r.bank + r.cost - CHARGE}, gets ${CHARGE}, spends ${r.cost}, and keeps ${r.bank}. It never goes below zero.`;
    else text = `Append ${done}: there is room, cost 1. It pays ${CHARGE}, so ${CHARGE - 1} go into the bank, now ${r.bank}, saved for the next copy of ${r.cap} element${r.cap === 1 ? '' : 's'}.`;
    if (done === N) text += ` In all, ${N} appends cost ${total}, ${(total / N).toFixed(2)} each: never more than ${CHARGE}. That is O(1) amortized, though one append can cost O(n).`;
    if (say.textContent !== text) say.textContent = text;
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (done < N) done += 1;
    draw();
    if (done < N) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === N) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = N;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, done === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < N) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="doubling"]')) mount(img);
