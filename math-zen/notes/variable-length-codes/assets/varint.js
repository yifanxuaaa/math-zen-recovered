// The movable version of varint.svg, drawn by tools/figures/variable-length-codes.py.
//
// Pick or type a whole number and see it written as a varint, one row per
// byte: the high bit ("more follows"), then 7 bits of the number. "SQLite"
// writes the groups most significant first, and a 9th byte, if needed, holds
// 8 bits with no flag; "LEB128" (Protocol Buffers) writes them least
// significant first and may need 10 bytes. Step writes the next byte, Play
// writes them all one after another, Reset clears them. A new number or form
// is shown at once; nothing moves until a button is pressed, and with reduced
// motion Play shows the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const TOP = 66;
const ROW = 26;
const FLAG = 58;
const DATA = 80;
const CELL = 15;
const PITCH = 16;
const GAP = 1100;
const M64 = (1n << 64n) - 1n;
const MIN = -(1n << 63n);
const PRESETS = [1n, 300n, 16384n, -1n];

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
const fmt = (n) => n.toLocaleString('en-US').replace('-', '−');
const bin = (b, width) => b.toString(2).padStart(width, '0');

// SQLite's varint: 7-bit groups, most significant first; above 56 bits,
// 8 groups of 7 and a 9th byte of 8 bits.
function sqliteRows(u) {
  if (u >> 56n) {
    const rows = [];
    let v = u >> 8n;
    for (let i = 7; i >= 0; i -= 1) {
      const lo = 8 + 7 * (7 - i);
      rows[i] = { byte: Number((v & 0x7fn) | 0x80n), hi: lo + 6, lo, flag: true };
      v >>= 7n;
    }
    rows[8] = { byte: Number(u & 0xffn), hi: 7, lo: 0, flag: false };
    return rows;
  }
  const groups = [];
  let v = u;
  do {
    groups.push(Number(v & 0x7fn));
    v >>= 7n;
  } while (v);
  const n = groups.length;
  return groups.reverse().map((g, i) => ({ byte: g | (i < n - 1 ? 0x80 : 0), hi: 7 * (n - 1 - i) + 6, lo: 7 * (n - 1 - i), flag: true }));
}
// Unsigned LEB128, as Protocol Buffers writes int64 and uint64.
function lebRows(u) {
  const rows = [];
  let v = u;
  let i = 0;
  do {
    const g = Number(v & 0x7fn);
    v >>= 7n;
    rows.push({ byte: g | (v ? 0x80 : 0), hi: Math.min(7 * i + 6, 63), lo: 7 * i, flag: true });
    i += 1;
  } while (v);
  return rows;
}
function parse(text) {
  const t = text.replace(/[\s,_]/g, '').replace('−', '-');
  if (!/^-?\d+$/.test(t)) return null;
  const v = BigInt(t);
  return v < MIN || v > M64 ? null : v;
}

function addStyle() {
  if (document.getElementById('varint-style')) return;
  const style = document.createElement('style');
  style.id = 'varint-style';
  style.textContent = `
.live .varint-cell { fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 0.8; transition: fill 250ms; }
.live .varint-cell.is-one { fill: color-mix(in srgb, var(--color-plot-goal) 22%, var(--color-figure)); }
.live .varint-cell.is-more { fill: color-mix(in srgb, var(--color-plot-rule) 20%, var(--color-figure)); }
.live .varint-cell.is-empty { fill: var(--color-figure); stroke-dasharray: 2 2; }
.live svg text.varint-bit { font-family: var(--font-mono); font-size: 10px; transition: opacity 250ms; }
.live svg text.varint-bit.is-one { fill: var(--color-ink); }
.live svg text.varint-hex { fill: var(--color-ink); font-family: var(--font-mono); font-size: 14px; font-weight: 600; transition: opacity 250ms; }
.live svg text.varint-small { font-size: 9px; }
.live svg text.varint-label { font-size: 10px; }
.live svg text.varint-binary { fill: var(--color-ink); font-size: 11px; }
.live svg text.varint-total { fill: var(--color-plot-goal); font-size: 13px; font-weight: 600; transition: opacity 250ms; }
.live svg text.is-empty { opacity: 0; }
.live .varint-type { display: flex; align-items: center; gap: var(--space-2xs); color: var(--color-muted); }
.live .varint-type input { width: 14ch; min-height: 32px; padding: 0 var(--space-xs); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-pill); background: var(--color-surface); color: var(--color-ink); font: inherit; font-family: var(--font-mono); }
.live .varint-type input:focus-visible { outline: var(--rule-focus) solid var(--color-focus); outline-offset: 2px; }
.live .varint-type input[aria-invalid="true"] { border-color: var(--color-plot-rule); }
.live .live-controls.varint-controls button:disabled { opacity: 0.45; cursor: default; }
@media (prefers-reduced-motion: reduce) {
  .live .varint-cell, .live svg text.varint-bit, .live svg text.varint-hex, .live svg text.varint-total { transition: none; }
}`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { role: 'img', 'aria-label': 'A number written as a varint, one row per byte. Each row shows the high bit, which is 1 when another byte follows, then 7 bits of the number, the byte in hexadecimal and which bits of the number it holds.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  const binary = view.appendChild(svg('text', { x: 12, y: 38, class: 'varint-binary' }));
  view.append(svg('text', { x: FLAG + CELL / 2, y: 58, 'text-anchor': 'middle', class: 'varint-small' }, 'more?'));
  view.append(svg('text', { x: DATA + 3.5 * PITCH, y: 58, 'text-anchor': 'middle', class: 'varint-small' }, '7 bits of the number'));
  view.append(svg('text', { x: 214, y: 58, 'text-anchor': 'middle', class: 'varint-small' }, 'hex'));
  view.append(svg('text', { x: 240, y: 58, class: 'varint-small' }, 'holds'));
  const rowsGroup = view.appendChild(svg('g'));
  const total = view.appendChild(svg('text', { x: 170, 'text-anchor': 'middle', class: 'varint-total' }));
  figure.append(view);

  const options = html('div', 'live-options');
  const pick = html('div', 'live-choice');
  pick.append(html('span', null, 'Number'));
  const presets = PRESETS.map((v) => {
    const button = html('button', null, fmt(v));
    button.type = 'button';
    pick.append(button);
    return button;
  });
  const typed = html('label', 'varint-type', 'or type one ');
  const input = html('input');
  input.type = 'text';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.value = '300';
  typed.append(input);
  pick.append(typed);
  const formChoice = html('div', 'live-choice');
  formChoice.append(html('span', null, 'Form'));
  const forms = {};
  for (const [name, label] of [['sqlite', 'SQLite'], ['leb', 'LEB128']]) {
    const button = html('button', null, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'sqlite'));
    formChoice.append(button);
    forms[name] = button;
  }
  options.append(pick, formChoice);

  const controls = html('div', 'live-controls varint-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, say);

  let value = 300n;
  let form = 'sqlite';
  let rows = [];
  let cells = [];
  let done = 0;
  let timer = 0;
  let error = '';

  const unsigned = () => value & M64;
  const bitCount = () => Math.max(1, unsigned().toString(2).length);

  function build() {
    rows = form === 'sqlite' ? sqliteRows(unsigned()) : lebRows(unsigned());
    rowsGroup.replaceChildren();
    cells = rows.map((row, i) => {
      const y = TOP + i * ROW;
      rowsGroup.append(svg('text', { x: 12, y: y + 14, class: 'varint-label' }, `byte ${i + 1}`));
      const bits = [];
      for (let k = 0; k < 8; k += 1) {
        const x = k === 0 ? FLAG : DATA + (k - 1) * PITCH;
        const rect = rowsGroup.appendChild(svg('rect', { x, y, width: CELL, height: 20, rx: 1.5, class: 'varint-cell' }));
        const text = rowsGroup.appendChild(svg('text', { x: x + CELL / 2, y: y + 14, 'text-anchor': 'middle', class: 'varint-bit' }));
        bits.push({ rect, text });
      }
      const hexText = rowsGroup.appendChild(svg('text', { x: 214, y: y + 15, 'text-anchor': 'middle', class: 'varint-hex' }, hex(row.byte)));
      const holds = row.hi === row.lo ? `bit ${row.hi}` : `bits ${row.hi}–${row.lo}`;
      rowsGroup.append(svg('text', { x: 240, y: y + 14, class: 'varint-label' }, row.flag ? holds : `${holds}, all 8`));
      return { bits, hexText };
    });
    const height = TOP + rows.length * ROW + 30;
    view.setAttribute('viewBox', `0 0 340 ${height}`);
    total.setAttribute('y', TOP + rows.length * ROW + 16);
  }

  function describeNumber() {
    const n = rows.length;
    const bits = bitCount();
    if (value < 0n) return `negative: stored as 64-bit two’s complement, all 64 bits count`;
    if (bits <= 21) {
      const b = unsigned().toString(2);
      const groups = [];
      for (let end = b.length; end > 0; end -= 7) groups.unshift(b.slice(Math.max(0, end - 7), end));
      return `${fmt(value)} = ${groups.join(' ')} in binary: ${bits} bit${bits > 1 ? 's' : ''}, so ${n} group${n > 1 ? 's' : ''} of 7`;
    }
    if (form === 'sqlite' && n === 9) return `${bits} bits: more than 8 × 7 = 56, so 9 bytes`;
    return `${bits} bits, so ${n} groups of 7`;
  }

  function draw() {
    const n = rows.length;
    title.textContent = form === 'sqlite' ? `${fmt(value)} as a SQLite varint` : `${fmt(value)} in LEB128 (Protocol Buffers)`;
    binary.textContent = describeNumber();
    rows.forEach((row, i) => {
      const shown = i < done;
      const bits = bin(row.byte, 8);
      cells[i].bits.forEach(({ rect, text }, k) => {
        const b = bits[k];
        const flagCell = k === 0 && row.flag;
        rect.classList.toggle('is-empty', !shown);
        rect.classList.toggle('is-more', shown && flagCell && b === '1');
        rect.classList.toggle('is-one', shown && !flagCell && b === '1');
        text.classList.toggle('is-empty', !shown);
        text.classList.toggle('is-one', b === '1');
        text.textContent = b;
      });
      cells[i].hexText.classList.toggle('is-empty', !shown);
    });
    total.classList.toggle('is-empty', done < n);
    total.textContent = n <= 8 ? `${n} byte${n > 1 ? 's' : ''} instead of 8` : `${n} bytes: ${n - 8} more than a fixed 8`;
    step.disabled = false;
    figure.classList.toggle('is-best', done === n);
    let text;
    if (error) text = error;
    else if (done === 0) text = `${value < 0n ? `${fmt(value)} is negative, so its varint holds the 64-bit two’s complement, ${[...Array(8)].map((_, k) => hex(Number((unsigned() >> BigInt(56 - 8 * k)) & 0xffn))).join(' ')}, and its top bit is 1.` : `${fmt(value)} needs ${bitCount()} bit${bitCount() > 1 ? 's' : ''}.`} Press Step to write its ${n} byte${n > 1 ? 's' : ''} one at a time.`;
    else if (done < n || done === n) {
      const i = done - 1;
      const row = rows[i];
      const bits = bin(row.byte, 8);
      const holds = row.hi === row.lo ? `bit ${row.hi}` : `bits ${row.hi} to ${row.lo}`;
      if (!row.flag) text = `Byte 9 is the last a SQLite varint can have, so it needs no flag: all 8 bits are data, ${holds}: ${bits} = ${hex(row.byte)}.`;
      else {
        const order = form === 'leb' && i === 0 && n > 1 ? ' LEB128 starts with the low group.' : form === 'sqlite' && i === 0 && n > 1 ? ' SQLite starts with the high group.' : '';
        const more = i < n - 1 ? 'another byte follows, so the high bit is 1' : 'it is the last byte, so the high bit is 0';
        text = `Byte ${i + 1} holds ${holds} of the number, ${bits.slice(1)}; ${more}: ${bits[0]} ${bits.slice(1)} = ${hex(row.byte)}.${order}`;
      }
      if (done === n) {
        const all = rows.map((r) => hex(r.byte)).join(' ');
        if (form === 'leb' && n === 10) text += ` In all: ${all}. Bit 63 alone needs a 10th byte; SQLite’s 8-bit 9th byte avoids it.`;
        else text += ` In all: ${all}, ${n} byte${n > 1 ? 's' : ''}.`;
      }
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
    if (done < rows.length) done += 1;
    draw();
    if (done < rows.length) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    error = '';
    if (done === rows.length) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = rows.length;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, done === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    error = '';
    done = done === rows.length ? 1 : done + 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    error = '';
    done = 0;
    draw();
  });
  function show(v) {
    stop();
    error = '';
    value = v;
    presets.forEach((button, k) => button.setAttribute('aria-pressed', String(PRESETS[k] === v)));
    build();
    done = rows.length;
    draw();
  }
  presets.forEach((button, k) => button.addEventListener('click', () => {
    input.value = PRESETS[k].toString();
    input.removeAttribute('aria-invalid');
    show(PRESETS[k]);
  }));
  input.addEventListener('input', () => {
    const v = parse(input.value);
    if (v === null) {
      if (input.value.trim() === '' || input.value.trim() === '-') return;
      input.setAttribute('aria-invalid', 'true');
      stop();
      error = 'Type a whole number from −9,223,372,036,854,775,808 to 18,446,744,073,709,551,615.';
      draw();
      return;
    }
    input.removeAttribute('aria-invalid');
    show(v);
  });
  for (const name of ['sqlite', 'leb']) {
    forms[name].addEventListener('click', () => {
      form = name;
      for (const other of ['sqlite', 'leb']) forms[other].setAttribute('aria-pressed', String(other === name));
      stop();
      error = '';
      build();
      done = rows.length;
      draw();
    });
  }

  presets.forEach((button, k) => button.setAttribute('aria-pressed', String(PRESETS[k] === value)));
  build();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="varint"]')) mount(img);
