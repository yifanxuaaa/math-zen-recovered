// The movable version of utf8.svg, drawn by tools/figures/variable-length-codes.py.
//
// A short text, "Zoë ✓ 🙂" or one the reader types (up to 16 bytes), is
// encoded in UTF-8 one character per step, one row per byte. The marker bits
// of a lead byte (0, 110, 1110 or 11110) are rust, the 10 of a continuation
// byte blue, and the 1 bits of the code point green. Play encodes the whole
// text, Step one character, Reset clears the bytes. Typed text is shown at
// once; nothing moves until a button is pressed, and with reduced motion Play
// shows the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const TOP = 52;
const ROW = 20;
const BITS = 118;
const CELL = 14;
const PITCH = 15;
const GAP = 1300;
const MAX_BYTES = 16;
const START = 'Zoë ✓ 🙂';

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
const bin = (b, width) => b.toString(2).padStart(width, '0');
const cpName = (cp) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;

// The UTF-8 bytes of one code point, with the number of data bits each holds.
function encode(cp) {
  if (cp < 0x80) return [cp];
  if (cp < 0x800) return [0xc0 | (cp >> 6), 0x80 | (cp & 0x3f)];
  if (cp < 0x10000) return [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)];
  return [0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)];
}
const CAPACITY = [0, 7, 11, 16, 21];
const LEAD = ['', '0', '110', '1110', '11110'];

// Characters of the text, each with its bytes, until MAX_BYTES is reached.
function characters(text) {
  const out = [];
  let used = 0;
  let cut = false;
  for (const ch of text) {
    let cp = ch.codePointAt(0);
    if (cp >= 0xd800 && cp <= 0xdfff) cp = 0xfffd; // a lone surrogate cannot be encoded
    const bytes = encode(cp);
    if (used + bytes.length > MAX_BYTES) { cut = true; break; }
    out.push({ ch: String.fromCodePoint(cp), cp, bytes });
    used += bytes.length;
  }
  return { chars: out, cut };
}

function addStyle() {
  if (document.getElementById('utf8-style')) return;
  const style = document.createElement('style');
  style.id = 'utf8-style';
  style.textContent = `
.live .utf8-cell { fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 0.8; transition: fill 250ms; }
.live .utf8-cell.is-one { fill: color-mix(in srgb, var(--color-plot-goal) 22%, var(--color-figure)); }
.live .utf8-cell.is-lead { fill: color-mix(in srgb, var(--color-plot-rule) 20%, var(--color-figure)); }
.live .utf8-cell.is-cont { fill: color-mix(in srgb, var(--color-plot-blue) 18%, var(--color-figure)); }
.live .utf8-cell.is-empty { fill: var(--color-figure); stroke-dasharray: 2 2; }
.live svg text.utf8-bit { font-family: var(--font-mono); font-size: 9px; transition: opacity 250ms; }
.live svg text.utf8-bit.is-ink { fill: var(--color-ink); }
.live svg text.utf8-hex { fill: var(--color-ink); font-family: var(--font-mono); font-size: 12px; font-weight: 600; transition: opacity 250ms; }
.live svg text.utf8-char { fill: var(--color-ink); font-size: 13px; }
.live svg text.utf8-char.is-space { font-size: 9px; fill: var(--color-muted); }
.live svg text.utf8-cp { font-family: var(--font-mono); font-size: 10px; }
.live svg text.utf8-small { font-size: 9px; }
.live svg text.utf8-kind { font-size: 9px; transition: opacity 250ms; }
.live svg text.utf8-kind.is-lead { fill: var(--color-plot-rule); }
.live svg text.utf8-kind.is-cont { fill: var(--color-plot-blue); }
.live svg text.utf8-total { fill: var(--color-ink); font-size: 11px; font-weight: 600; transition: opacity 250ms; }
.live svg text.is-empty { opacity: 0; }
.live .utf8-sep { stroke: var(--color-rule); stroke-width: 0.8; }
.live .utf8-key-lead { fill: color-mix(in srgb, var(--color-plot-rule) 20%, var(--color-figure)); stroke: var(--color-rule); stroke-width: 0.8; }
.live .utf8-key-cont { fill: color-mix(in srgb, var(--color-plot-blue) 18%, var(--color-figure)); stroke: var(--color-rule); stroke-width: 0.8; }
.live .utf8-key-one { fill: color-mix(in srgb, var(--color-plot-goal) 22%, var(--color-figure)); stroke: var(--color-rule); stroke-width: 0.8; }
.live .utf8-type { display: flex; align-items: center; gap: var(--space-2xs); color: var(--color-muted); }
.live .utf8-type input { width: 16ch; min-height: 32px; padding: 0 var(--space-xs); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-pill); background: var(--color-surface); color: var(--color-ink); font: inherit; }
.live .utf8-type input:focus-visible { outline: var(--rule-focus) solid var(--color-focus); outline-offset: 2px; }
.live .live-controls.utf8-controls button:disabled { opacity: 0.45; cursor: default; }
@media (prefers-reduced-motion: reduce) {
  .live .utf8-cell, .live svg text.utf8-bit, .live svg text.utf8-hex, .live svg text.utf8-kind, .live svg text.utf8-total { transition: none; }
}`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { role: 'img', 'aria-label': 'A text in UTF-8, one row per byte: the character and its code point on the row of its first byte, then the eight bits of the byte, its hexadecimal value and whether it is a lead byte or a continuation byte. Marker bits are coloured.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  view.append(svg('text', { x: 24, y: 42, 'text-anchor': 'middle', class: 'utf8-small' }, 'char'));
  view.append(svg('text', { x: 44, y: 42, class: 'utf8-small' }, 'code point'));
  view.append(svg('text', { x: BITS + 4 * PITCH, y: 42, 'text-anchor': 'middle', class: 'utf8-small' }, 'the byte’s bits'));
  view.append(svg('text', { x: 262, y: 42, 'text-anchor': 'middle', class: 'utf8-small' }, 'hex'));
  view.append(svg('text', { x: 284, y: 42, class: 'utf8-small' }, 'kind'));
  const body = view.appendChild(svg('g'));
  figure.append(view);

  const options = html('div', 'live-options');
  const typed = html('label', 'utf8-type', 'Text ');
  const input = html('input');
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.value = START;
  typed.append(input);
  options.append(typed);

  const controls = html('div', 'live-controls utf8-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, say);

  let text = START;
  let chars = [];
  let cut = false;
  let rows = [];
  let total = null;
  let done = 0;
  let timer = 0;

  function build() {
    ({ chars, cut } = characters(text));
    body.replaceChildren();
    rows = [];
    let r = 0;
    chars.forEach((c, ci) => {
      const n = c.bytes.length;
      c.bytes.forEach((b, k) => {
        const y = TOP + r * ROW;
        if (k === 0) {
          if (r) body.append(svg('line', { x1: 12, y1: y - 2, x2: 328, y2: y - 2, class: 'utf8-sep' }));
          const space = c.ch === ' ';
          body.append(svg('text', { x: 24, y: y + 12, 'text-anchor': 'middle', class: `utf8-char${space ? ' is-space' : ''}` }, space ? 'space' : c.ch));
          body.append(svg('text', { x: 44, y: y + 12, class: 'utf8-cp' }, cpName(c.cp)));
        }
        const marks = k === 0 ? (n === 1 ? 1 : n + 1) : 2;
        const kind = k > 0 ? 'cont' : n === 1 ? 'ascii' : 'lead';
        const bits = bin(b, 8);
        const cells = [];
        for (let j = 0; j < 8; j += 1) {
          const x = BITS + j * PITCH;
          const rect = body.appendChild(svg('rect', { x, y, width: CELL, height: 16, rx: 1.5, class: 'utf8-cell' }));
          const t = body.appendChild(svg('text', { x: x + CELL / 2, y: y + 11.5, 'text-anchor': 'middle', class: 'utf8-bit' }, bits[j]));
          cells.push({ rect, t, mark: j < marks, one: bits[j] === '1' });
        }
        const hexText = body.appendChild(svg('text', { x: 262, y: y + 12, 'text-anchor': 'middle', class: 'utf8-hex' }, hex(b)));
        const kindText = body.appendChild(svg('text', { x: 284, y: y + 12, class: `utf8-kind${kind === 'lead' ? ' is-lead' : kind === 'cont' ? ' is-cont' : ''}` }, kind === 'cont' ? 'cont.' : kind === 'lead' ? `lead, ${n}` : 'ASCII'));
        rows.push({ ci, kind, cells, hexText, kindText });
        r += 1;
      });
    });
    const y = TOP + r * ROW + 10;
    for (const [x, cls, label] of [[12, 'utf8-key-lead', 'length marker'], [114, 'utf8-key-cont', 'continuation 10'], [230, 'utf8-key-one', 'code-point bit 1']]) {
      body.append(svg('rect', { x, y, width: 10, height: 10, rx: 1.5, class: cls }));
      body.append(svg('text', { x: x + 14, y: y + 9, class: 'utf8-small' }, label));
    }
    const bytes = rows.length;
    total = body.appendChild(svg('text', { x: 170, y: y + 28, 'text-anchor': 'middle', class: 'utf8-total' }, `${chars.length} character${chars.length === 1 ? '' : 's'}, ${bytes} byte${bytes === 1 ? '' : 's'}`));
    view.setAttribute('viewBox', `0 0 340 ${y + 40}`);
  }

  function draw() {
    title.textContent = `“${chars.map((c) => c.ch).join('')}” in UTF-8`;
    for (const row of rows) {
      const shown = row.ci < done;
      for (const { rect, t, mark, one } of row.cells) {
        rect.classList.toggle('is-empty', !shown);
        rect.classList.toggle('is-lead', shown && mark && row.kind !== 'cont');
        rect.classList.toggle('is-cont', shown && mark && row.kind === 'cont');
        rect.classList.toggle('is-one', shown && !mark && one);
        t.classList.toggle('is-empty', !shown);
        t.classList.toggle('is-ink', mark || one);
      }
      row.hexText.classList.toggle('is-empty', !shown);
      row.kindText.classList.toggle('is-empty', !shown);
    }
    total.classList.toggle('is-empty', done < chars.length);
    step.disabled = done === chars.length;
    figure.classList.toggle('is-best', done === chars.length && chars.length > 0);
    let message;
    if (chars.length === 0) message = 'Type some text to see its bytes.';
    else if (done === 0) message = 'Each character is a code point, a number from 0 to 1,114,111 written U+…. UTF-8 stores small code points in fewer bytes. Press Step to encode one character at a time.';
    else {
      const c = chars[done - 1];
      const n = c.bytes.length;
      const name = c.ch === ' ' ? 'A space' : c.ch;
      const need = c.cp.toString(2).length;
      if (n === 1) message = `${name} is ${cpName(c.cp)} = ${bin(c.cp, 7)}: it fits in 7 bits, so it is one byte, 0 then the 7 bits: ${hex(c.bytes[0])}, the same byte as in ASCII.`;
      else {
        const all = bin(c.cp, CAPACITY[n]);
        const leadBits = 7 - n;
        const pieces = [`${LEAD[n]} ${all.slice(0, leadBits)}`];
        for (let k = 0; k < n - 1; k += 1) pieces.push(`10 ${all.slice(leadBits + 6 * k, leadBits + 6 * k + 6)}`);
        message = `${name} is ${cpName(c.cp)}, ${need} bits. ${n - 1 === 1 ? 'One byte holds 7' : `${n - 1} bytes hold ${CAPACITY[n - 1]}`}, ${n} bytes hold ${CAPACITY[n]}, so it takes ${n}: ${pieces.join(', ')} = ${c.bytes.map(hex).join(' ')}. The lead byte says how many bytes follow; each follower starts 10.`;
      }
      if (done === chars.length) message += ` In all, ${chars.length} character${chars.length === 1 ? '' : 's'} in ${rows.length} byte${rows.length === 1 ? '' : 's'}.${cut ? ' (The picture stops at 16 bytes.)' : ''}`;
    }
    if (say.textContent !== message) say.textContent = message;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (done < chars.length) done += 1;
    draw();
    if (done < chars.length) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === chars.length) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = chars.length;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, done === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < chars.length) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  input.addEventListener('input', () => {
    stop();
    text = input.value;
    build();
    done = chars.length;
    draw();
  });

  build();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="utf8"]')) mount(img);
