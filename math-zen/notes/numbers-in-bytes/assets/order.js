// The movable version of order.svg, drawn by tools/figures/numbers-in-bytes.py.
//
// 3,051,000 = 0x002e8df8, the SQLite version number at offset 96 of a database
// file, written into the four bytes at offsets 96 to 99. A switch chooses
// big-endian or little-endian. Step moves the next byte, most significant
// first, down to its offset; Play moves the four one after another; Reset takes
// them back up. With bytes in place, switching the order slides them to their
// places in the other order. Nothing moves until a button is pressed, and with
// reduced motion the bytes jump instead of sliding.
const NS = 'http://www.w3.org/2000/svg';
const BYTES = [0x00, 0x2e, 0x8d, 0xf8];
const VALUE = 3051000; // 0x002e8df8
const OTHER = 4170001920; // 0xf88d2e00, the same bytes read in the other order
const TINT = [55, 38, 22, 10]; // per cent of plot-goal in each byte's colour, most significant first
const W = 56;
const H = 30;
const X = (i) => 37 + i * 70;
const TOP = 48;
const ROW = 140;
const GAP = 900; // between bytes while playing, ms
const POWERS = ['2²⁴', '2¹⁶', '2⁸', '1'];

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
const hex = (b) => b.toString(16).padStart(2, '0');

function addStyle() {
  if (document.getElementById('order-style')) return;
  const style = document.createElement('style');
  style.id = 'order-style';
  style.textContent = `
.live .order-tile { transition: transform 650ms ease-in-out; }
.live .order-tile rect { stroke: var(--color-muted); stroke-width: 1; }
.live svg text.order-hex { fill: var(--color-ink); font-family: var(--font-mono); font-size: 15px; }
.live svg text.order-small { font-size: 10px; }
.live svg text.order-row { fill: var(--color-ink); font-size: 11px; }
.live .order-slot { fill: var(--color-figure); stroke: var(--color-rule); stroke-dasharray: 4 3; }
.live .live-controls.order-controls button:disabled { opacity: 0.45; cursor: default; }
@media (prefers-reduced-motion: reduce) { .live .order-tile { transition: none; } }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 220', role: 'img', 'aria-label': 'The four bytes of 3,051,000, 00 2e 8d f8, at the top, and four empty places at file offsets 96 to 99 below. Each step moves one byte down to its offset, in the byte order chosen.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, '3,051,000 = 0x002e8df8 in four bytes'));
  view.append(svg('text', { x: X(0), y: 42, class: 'order-small' }, 'most significant'));
  view.append(svg('text', { x: X(3) + W, y: 42, class: 'order-small', 'text-anchor': 'end' }, 'least significant'));
  for (let i = 0; i < 4; i += 1) {
    view.append(svg('rect', { x: X(i), y: TOP, width: W, height: H, rx: 3, class: 'order-slot' }));
    view.append(svg('text', { x: X(i) + W / 2, y: 94, class: 'order-small', 'text-anchor': 'middle' }, `× ${POWERS[i]}`));
    view.append(svg('rect', { x: X(i), y: ROW, width: W, height: H, rx: 3, class: 'order-slot' }));
    view.append(svg('text', { x: X(i) + W / 2, y: ROW + 46, class: 'order-small', 'text-anchor': 'middle' }, `offset ${96 + i}`));
  }
  const rowName = view.appendChild(svg('text', { x: 12, y: ROW - 10, class: 'order-row' }));
  const readBack = view.appendChild(svg('text', { x: 170, y: 212, 'text-anchor': 'middle', class: 'order-row' }));
  const tiles = BYTES.map((b, i) => {
    const g = svg('g', { class: 'order-tile' });
    const rect = svg('rect', { x: X(i), y: TOP, width: W, height: H, rx: 3 });
    rect.style.fill = `color-mix(in srgb, var(--color-plot-goal) ${TINT[i]}%, var(--color-figure))`;
    g.append(rect, svg('text', { x: X(i) + W / 2, y: TOP + 20, 'text-anchor': 'middle', class: 'order-hex' }, hex(b)));
    view.append(g);
    return g;
  });
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Byte order'));
  const choices = {};
  for (const [name, label] of [['big', 'Big-endian'], ['little', 'Little-endian']]) {
    const button = html('button', null, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'big'));
    choice.append(button);
    choices[name] = button;
  }
  options.append(choice);

  const controls = html('div', 'live-controls order-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, say);

  let order = 'big';
  let placed = 0;
  let timer = 0;

  function draw() {
    tiles.forEach((tile, i) => {
      const slot = order === 'big' ? i : 3 - i;
      const dx = i < placed ? X(slot) - X(i) : 0;
      const dy = i < placed ? ROW - TOP : 0;
      tile.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    rowName.textContent = order === 'big' ? 'Big-endian, as in a SQLite file' : 'Little-endian, as in the memory of a Mac or PC';
    const atOffsets = [0, 1, 2, 3].map((slot) => {
      const i = order === 'big' ? slot : 3 - slot;
      return i < placed ? hex(BYTES[i]) : '··';
    });
    readBack.textContent = `offsets 96 to 99: ${atOffsets.join(' ')}`;
    step.disabled = placed === 4;
    figure.classList.toggle('is-best', placed === 4);
    let text;
    if (placed === 0) text = `The number has four bytes, most significant first: 00, 2e, 8d, f8. Step writes them to offsets 96 to 99 in ${order === 'big' ? 'big-endian order: the most significant byte goes to the lowest offset' : 'little-endian order: the least significant byte goes to the lowest offset'}.`;
    else if (placed < 4) {
      const i = placed - 1;
      const slot = order === 'big' ? i : 3 - i;
      text = `Byte ${hex(BYTES[i])}, worth ${BYTES[i]} × ${POWERS[i]}, goes to offset ${96 + slot}.`;
    } else if (order === 'big') text = `Big-endian: the bytes read 00 2e 8d f8, the way the number is written. This is what SQLite writes. A reader that assumes little-endian gets 0xf88d2e00 = ${OTHER.toLocaleString('en-US')} instead of ${VALUE.toLocaleString('en-US')}.`;
    else text = `Little-endian: the same number now reads f8 8d 2e 00, lowest byte first. Read with the big-endian rule, these bytes would be ${OTHER.toLocaleString('en-US')}. Switch the order to watch the bytes trade places.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (placed < 4) placed += 1;
    draw();
    if (placed < 4) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (placed === 4) {
      placed = 0;
      draw();
    }
    if (reduce) {
      placed = 4;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, placed === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (placed < 4) placed += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    placed = 0;
    draw();
  });
  for (const name of ['big', 'little']) {
    choices[name].addEventListener('click', () => {
      order = name;
      for (const other of ['big', 'little']) choices[other].setAttribute('aria-pressed', String(other === name));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="order"]')) mount(img);
