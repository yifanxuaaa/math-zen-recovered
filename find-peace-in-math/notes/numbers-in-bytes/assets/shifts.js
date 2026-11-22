// The movable version of shifts.svg, drawn by tools/figures/numbers-in-bytes.py.
//
// The four bytes p[0..3] = 00 2e 8d f8 at offset 96 of a SQLite file become
// a uint32_t v, which starts at 0. With "Shifts", each step runs one term of
//   v = (uint32_t)p[0] << 24 | (uint32_t)p[1] << 16 | (uint32_t)p[2] << 8 | p[3]
// and the byte drops into the byte of v its shift names: 3,051,000. With
// "memcpy on a Mac", each step copies one byte as memcpy(&v, p, 4) does, and
// the byte lands where a little-endian processor reads it: p[0] at the lowest
// address, which holds bits 7 to 0. The result is 4,170,001,920. Play runs the
// four steps, Step runs one, Reset sets v back to 0. Nothing moves until a
// button is pressed; with reduced motion the bytes jump.
const NS = 'http://www.w3.org/2000/svg';
const P = [0x00, 0x2e, 0x8d, 0xf8];
const TINT = [55, 38, 22, 10];
const W = 56;
const H = 30;
const X = (i) => 37 + i * 70;
const TOP = 50;
const ROW = 150;
const GAP = 1100;
const BITS = ['bits 31–24', '23–16', '15–8', '7–0'];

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
const tint = (i) => `color-mix(in srgb, var(--color-plot-goal) ${TINT[i]}%, var(--color-figure))`;

function addStyle() {
  if (document.getElementById('shifts-style')) return;
  const style = document.createElement('style');
  style.id = 'shifts-style';
  style.textContent = `
.live .shifts-copy { transition: transform 700ms ease-in-out, opacity 300ms; }
.live .shifts-copy.is-home { opacity: 0; }
.live .shifts-tile rect { stroke: var(--color-muted); stroke-width: 1; }
.live .shifts-zero rect { fill: var(--color-figure); stroke: var(--color-rule); stroke-dasharray: 4 3; }
.live svg .shifts-zero text { fill: var(--color-muted); opacity: 0.7; }
.live svg text.shifts-hex { fill: var(--color-ink); font-family: var(--font-mono); font-size: 15px; }
.live svg text.shifts-code { fill: var(--color-ink); font-family: var(--font-mono); font-size: 11px; }
.live svg text.shifts-value { fill: var(--color-ink); font-family: var(--font-mono); font-size: 13px; font-weight: 600; }
.live svg text.shifts-small { font-size: 10px; }
.live svg text.shifts-shift { fill: var(--color-plot-goal); font-family: var(--font-mono); font-size: 11px; }
.live .live-controls.shifts-controls button:disabled { opacity: 0.45; cursor: default; }
@media (prefers-reduced-motion: reduce) { .live .shifts-copy { transition: none; } }`;
  document.head.append(style);
}

// Where byte i of the file ends up in v, counted from the left (bits 31–24).
const slotOf = (mode, i) => (mode === 'shifts' ? i : 3 - i);
// The value of v after the first k bytes are in.
function valueAfter(mode, k) {
  let v = 0;
  for (let i = 0; i < k; i += 1) v += P[i] * 2 ** (8 * (3 - slotOf(mode, i)));
  return v;
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 252', role: 'img', 'aria-label': 'The bytes p[0] to p[3] of the file at the top, and the four bytes of a 32-bit number v below, from bits 31–24 on the left to bits 7–0 on the right. Each step moves one byte of the file into a byte of v.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  const arrows = [];
  for (let i = 0; i < 4; i += 1) {
    view.append(svg('text', { x: X(i) + W / 2, y: 44, 'text-anchor': 'middle', class: 'shifts-small' }, `p[${i}]`));
    const g = svg('g', { class: 'shifts-tile' });
    const rect = svg('rect', { x: X(i), y: TOP, width: W, height: H, rx: 3 });
    rect.style.fill = tint(i);
    g.append(rect, svg('text', { x: X(i) + W / 2, y: TOP + 20, 'text-anchor': 'middle', class: 'shifts-hex' }, hex(P[i])));
    view.append(g);
    view.append(svg('text', { x: X(i) + W / 2, y: ROW - 6, 'text-anchor': 'middle', class: 'shifts-small' }, BITS[i]));
    // A byte of v shows 00 until a byte of the file arrives and covers it.
    const slot = svg('g', { class: 'shifts-tile shifts-zero' });
    slot.append(svg('rect', { x: X(i), y: ROW, width: W, height: H, rx: 3 }), svg('text', { x: X(i) + W / 2, y: ROW + 20, 'text-anchor': 'middle', class: 'shifts-hex' }, '00'));
    view.append(slot);
    arrows.push(view.appendChild(svg('text', { x: X(i) + W / 2 + 5, y: 118, class: 'shifts-shift' })));
  }
  // The moving copies, drawn last so they pass over everything.
  const copies = P.map((b, i) => {
    const g = svg('g', { class: 'shifts-tile shifts-copy is-home' });
    const rect = svg('rect', { x: X(i), y: TOP, width: W, height: H, rx: 3 });
    rect.style.fill = tint(i);
    g.append(rect, svg('text', { x: X(i) + W / 2, y: TOP + 20, 'text-anchor': 'middle', class: 'shifts-hex' }, hex(b)));
    view.append(g);
    return g;
  });
  const code = view.appendChild(svg('text', { x: 170, y: 212, 'text-anchor': 'middle', class: 'shifts-code' }));
  const value = view.appendChild(svg('text', { x: 170, y: 238, 'text-anchor': 'middle', class: 'shifts-value' }));
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Read with'));
  const choices = {};
  for (const [name, label] of [['shifts', 'Shifts'], ['memcpy', 'memcpy on a Mac']]) {
    const button = html('button', null, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'shifts'));
    choice.append(button);
    choices[name] = button;
  }
  options.append(choice);

  const controls = html('div', 'live-controls shifts-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, say);

  let mode = 'shifts';
  let done = 0;
  let timer = 0;

  function draw() {
    title.textContent = mode === 'shifts' ? 'Reading p[0..3] with shifts' : 'memcpy(&v, p, 4) on a little-endian Mac';
    for (let i = 0; i < 4; i += 1) {
      const slot = slotOf(mode, i);
      const moved = i < done;
      copies[i].style.transform = moved ? `translate(${X(slot) - X(i)}px, ${ROW - TOP}px)` : 'translate(0px, 0px)';
      copies[i].classList.toggle('is-home', !moved);
      arrows[i].textContent = mode === 'shifts' && i < done ? `<< ${24 - 8 * i}` : '';
    }
    const v = valueAfter(mode, done);
    value.textContent = `v = 0x${v.toString(16).padStart(8, '0')} = ${v.toLocaleString('en-US')}`;
    if (done === 0) code.textContent = mode === 'shifts' ? 'uint32_t v = 0;' : 'uint32_t v;  memcpy(&v, p, 4);';
    else if (mode === 'shifts') code.textContent = `v |= (uint32_t)p[${done - 1}] << ${24 - 8 * (done - 1)};`;
    else code.textContent = `p[${done - 1}] → address ${done - 1} of v = bits ${BITS[3 - (done - 1)].replace('bits ', '')}`;
    step.disabled = done === 4;
    figure.classList.toggle('is-best', done === 4 && mode === 'shifts');
    let text;
    if (done === 0) {
      text = mode === 'shifts'
        ? 'v starts at 0. Each step shifts one byte of the file left to its place and ORs it in: p[0] by 24 bits, since it is the most significant byte of a big-endian field.'
        : 'memcpy copies the four bytes into v as they are, p[0] to v’s lowest address. A little-endian processor reads the lowest address as the least significant byte.';
    } else if (mode === 'shifts') {
      const i = done - 1;
      text = i === 3
        ? 'p[3] needs no shift. v = 3,051,000: the bytes were read as big-endian, as SQLite wrote them, on any machine.'
        : `(uint32_t)p[${i}] << ${24 - 8 * i} moves ${hex(P[i])} into ${BITS[i].startsWith('bits') ? BITS[i] : `bits ${BITS[i]}`}${i === 0 ? '. It is 00 here, but the cast keeps a byte of 0x80 or more from overflowing an int' : ''}.`;
    } else {
      const i = done - 1;
      text = i === 3
        ? 'p[3] = f8 lands in the most significant byte. v = 4,170,001,920: the right bytes in the wrong order. The same code on a big-endian machine would give 3,051,000.'
        : `p[${i}] = ${hex(P[i])} lands at address ${i} of v, which a little-endian processor reads as bits ${BITS[3 - i].replace('bits ', '')}.`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (done < 4) done += 1;
    draw();
    if (done < 4) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === 4) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = 4;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, 350);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < 4) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  for (const name of ['shifts', 'memcpy']) {
    choices[name].addEventListener('click', () => {
      stop();
      mode = name;
      done = 0;
      for (const other of ['shifts', 'memcpy']) choices[other].setAttribute('aria-pressed', String(other === name));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="shifts"]')) mount(img);
