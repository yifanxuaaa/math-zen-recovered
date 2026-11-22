// The movable version of stream.svg, drawn by tools/figures/variable-length-codes.py.
//
// A row of bytes holding several SQLite varints back to back is read from
// left to right, one byte per step. A byte whose high bit is 1 says "more
// follows"; a byte whose high bit is 0, or the 9th byte of a varint, ends it,
// and a bracket with the value appears under the bytes it took. "From a
// SQLite file" is the start of a real table-leaf cell, 0f 82 2c 02 27;
// "Longer ones" adds a 3-byte and a 9-byte varint. Play reads them all, Step
// reads one byte, Reset starts over. Nothing moves until a button is pressed;
// with reduced motion Play shows the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const W = 32;
const PITCH = 35;
const X0 = 14;
const TOP = 52;
const ROW_H = 92;
const GAP = 900;
const STREAMS = {
  file: {
    bytes: [0x0f, 0x82, 0x2c, 0x02, 0x27],
    rows: [[0, 5]],
    meaning: ['the payload size: the record that follows is 15 bytes long', 'the row id', 'the size of the record header: 2 bytes, this varint included', 'the serial type of the one column: an odd number from 13 up is text of (39 − 13) / 2 = 13 bytes'],
    footer: 'payload 15 bytes · row id 300 · header 2 bytes · type 39',
    title: 'Reading 0f 82 2c 02 27 from left to right',
  },
  longer: {
    bytes: [0x05, 0x81, 0x80, 0x00, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff],
    rows: [[0, 5], [5, 14]],
    meaning: [null, null, null, null],
    footer: '5 · 16,384 · 127 · −1, all in 14 bytes',
    title: 'Reading four varints from left to right',
  },
};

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
const signed = (u) => BigInt.asIntN(64, u);

// The decoder's state after reading the first k bytes: the finished varints,
// and the one in progress.
function decode(bytes, k) {
  const done = [];
  let start = 0;
  let count = 0;
  let acc = 0n;
  const roles = [];
  for (let i = 0; i < k; i += 1) {
    const b = bytes[i];
    if (count === 8) {
      acc = (acc << 8n) | BigInt(b);
      roles.push('ninth');
      done.push({ start, n: 9, value: BigInt.asUintN(64, acc) });
      start = i + 1; count = 0; acc = 0n;
      continue;
    }
    acc = (acc << 7n) | BigInt(b & 0x7f);
    count += 1;
    if (b >= 0x80) roles.push('more');
    else {
      roles.push('end');
      done.push({ start, n: count, value: acc });
      start = i + 1; count = 0; acc = 0n;
    }
  }
  return { done, roles, partial: count ? { start, n: count, value: acc } : null };
}

function addStyle() {
  if (document.getElementById('stream-style')) return;
  const style = document.createElement('style');
  style.id = 'stream-style';
  style.textContent = `
.live .stream-tile { fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 1; transition: fill 250ms; }
.live .stream-tile.is-unread { stroke: var(--color-rule); stroke-dasharray: 3 3; }
.live .stream-tile.is-more { fill: color-mix(in srgb, var(--color-plot-rule) 20%, var(--color-figure)); }
.live .stream-tile.is-end { fill: color-mix(in srgb, var(--color-plot-goal) 22%, var(--color-figure)); }
.live svg text.stream-hex { fill: var(--color-ink); font-family: var(--font-mono); font-size: 13px; }
.live svg text.stream-hex.is-unread { fill: var(--color-muted); }
.live svg text.stream-mark { font-size: 9px; transition: opacity 250ms; }
.live svg text.stream-mark.is-more { fill: var(--color-plot-rule); }
.live svg text.stream-mark.is-end { fill: var(--color-plot-goal); }
.live .stream-cursor { fill: none; stroke: var(--color-ink); stroke-width: 2; transition: transform 300ms ease-in-out, opacity 200ms; }
.live .stream-bracket { fill: none; stroke: var(--color-ink); stroke-width: 1.2; transition: opacity 250ms; }
.live svg text.stream-value { fill: var(--color-ink); font-size: 12px; font-weight: 600; transition: opacity 250ms; }
.live svg text.stream-note { font-size: 10px; }
.live .stream-hidden, .live svg text.stream-hidden { opacity: 0; }
.live .live-controls.stream-controls button:disabled { opacity: 0.45; cursor: default; }
.live .stream-stats dd { font-size: 1rem; overflow-wrap: anywhere; }
@media (max-width: 520px) { .live .stream-stats dd { font-size: 0.875rem; } }
@media (prefers-reduced-motion: reduce) {
  .live .stream-tile, .live svg text.stream-mark, .live .stream-cursor, .live .stream-bracket, .live svg text.stream-value { transition: none; }
}`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { role: 'img', 'aria-label': 'A row of bytes holding several varints one after another. A cursor reads them from left to right; bytes whose high bit is 1 are marked more, the last byte of each varint is marked end, and a bracket with the decoded value appears under each varint.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  const body = view.appendChild(svg('g'));
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Bytes'));
  const choices = {};
  for (const [name, label] of [['file', 'From a SQLite file'], ['longer', 'Longer ones']]) {
    const button = html('button', null, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'file'));
    choice.append(button);
    choices[name] = button;
  }
  options.append(choice);

  const controls = html('div', 'live-controls stream-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);

  const stats = html('dl', 'live-stats stream-stats');
  let valueName = null;
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    const term = html('dt', null, name);
    row.append(term, value);
    stats.append(row);
    valueName = term;
    return value;
  };
  const statRead = stat('bytes read');
  const statCount = stat('varints');
  const statValue = stat('value');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, stats, say);

  let which = 'file';
  let read = 0;
  let timer = 0;
  let parts = null;

  const place = (i) => {
    const { rows } = STREAMS[which];
    const r = rows.findIndex(([a, b]) => i >= a && i < b);
    return { x: X0 + (i - rows[r][0]) * PITCH, y: TOP + r * ROW_H };
  };

  function build() {
    const s = STREAMS[which];
    body.replaceChildren();
    const tiles = s.bytes.map((b, i) => {
      const { x, y } = place(i);
      const rect = body.appendChild(svg('rect', { x, y, width: W, height: 28, rx: 3, class: 'stream-tile' }));
      const text = body.appendChild(svg('text', { x: x + W / 2, y: y + 19, 'text-anchor': 'middle', class: 'stream-hex' }, hex(b)));
      const mark = body.appendChild(svg('text', { x: x + W / 2, y: y + 42, 'text-anchor': 'middle', class: 'stream-mark' }));
      return { rect, text, mark };
    });
    const all = decode(s.bytes, s.bytes.length).done;
    const brackets = all.map(({ start, n, value }) => {
      const a = place(start);
      const b = place(start + n - 1);
      const x2 = b.x + W;
      const y = a.y + 50;
      const path = body.appendChild(svg('path', { d: `M${a.x} ${y} V${y + 5} H${x2} V${y}`, class: 'stream-bracket' }));
      const label = body.appendChild(svg('text', { x: (a.x + x2) / 2, y: a.y + 70, 'text-anchor': 'middle', class: 'stream-value' }, fmt(signed(value))));
      return { path, label };
    });
    if (which === 'file') {
      const x = X0 + 5 * PITCH + 4;
      body.append(svg('text', { x, y: TOP + 19, class: 'stream-note' }, 'then 13 bytes'));
      body.append(svg('text', { x, y: TOP + 33, class: 'stream-note' }, 'of text'));
    }
    const footY = TOP + (s.rows.length - 1) * ROW_H + 98;
    const footer = body.appendChild(svg('text', { x: 12, y: footY, class: 'stream-note' }, s.footer));
    const cursor = body.appendChild(svg('rect', { x: X0 - 3, y: TOP - 3, width: W + 6, height: 34, rx: 5, class: 'stream-cursor' }));
    view.setAttribute('viewBox', `0 0 340 ${footY + 18}`);
    parts = { tiles, brackets, footer, cursor, total: all.length };
  }

  function draw() {
    const s = STREAMS[which];
    const total = s.bytes.length;
    const { done, roles, partial } = decode(s.bytes, read);
    title.textContent = s.title;
    parts.tiles.forEach(({ rect, text, mark }, i) => {
      const role = roles[i];
      for (const node of [rect, text]) node.classList.toggle('is-unread', !role);
      rect.classList.toggle('is-more', role === 'more');
      rect.classList.toggle('is-end', role === 'end' || role === 'ninth');
      mark.classList.toggle('is-more', role === 'more');
      mark.classList.toggle('is-end', role === 'end' || role === 'ninth');
      mark.textContent = role === 'more' ? 'more' : role === 'end' ? 'end' : role === 'ninth' ? '8 bits' : '';
    });
    parts.brackets.forEach(({ path, label }, k) => {
      path.classList.toggle('stream-hidden', k >= done.length);
      label.classList.toggle('stream-hidden', k >= done.length);
    });
    parts.footer.classList.toggle('stream-hidden', read < total);
    if (read > 0 && read < total) {
      const { x, y } = place(read - 1);
      parts.cursor.style.transform = `translate(${x - X0}px, ${y - TOP}px)`;
      parts.cursor.classList.remove('stream-hidden');
    } else parts.cursor.classList.add('stream-hidden');
    statRead.textContent = `${read} of ${total}`;
    statCount.textContent = String(done.length);
    valueName.textContent = partial ? 'value so far' : 'last value';
    statValue.textContent = partial ? fmt(partial.value) : done.length ? fmt(signed(done[done.length - 1].value)) : '–';
    step.disabled = read === total;
    figure.classList.toggle('is-best', read === total);

    let text;
    if (read === 0) text = 'The bytes hold several varints back to back, with nothing between them. A reader only knows where one ends by reading it: Step reads one byte at a time from the left.';
    else {
      const i = read - 1;
      const b = s.bytes[i];
      const role = roles[i];
      const low = b & 0x7f;
      if (role === 'more') {
        const before = partial.n > 1 ? `${fmt(partial.value >> 7n)} × 128 + ${low} = ${fmt(partial.value)}` : `${low}`;
        text = `${hex(b)} has its high bit set: more follows. Keep its low 7 bits${partial.n > 1 ? `: the value so far is ${before}` : `, ${low}`}, and read on.`;
      } else {
        const last = done[done.length - 1];
        const k = done.length - 1;
        const meaning = s.meaning[k] ? ` That is ${s.meaning[k]}.` : '';
        if (role === 'ninth') text = `This is the 9th byte of the varint, so all 8 of its bits are data and the varint ends here whatever its high bit says. The 64 bits are all 1s: read as a signed 64-bit integer, ${fmt(signed(last.value))}.`;
        else if (last.n === 1) text = `${hex(b)} has its high bit clear, so it is a whole varint by itself: ${fmt(last.value)}.${meaning}`;
        else text = `${hex(b)} has its high bit clear: the varint ends here, after ${last.n} bytes. Its value is ${fmt(last.value >> 7n)} × 128 + ${low} = ${fmt(last.value)}.${meaning}`;
        if (read === total) text += which === 'file' ? ' The next 13 bytes are the text itself, which the record header says how to read.' : ' Four values, and a reader found every boundary without a length field.';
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
    const total = STREAMS[which].bytes.length;
    if (read < total) read += 1;
    draw();
    if (read < total) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    const total = STREAMS[which].bytes.length;
    if (read === total) {
      read = 0;
      draw();
    }
    if (reduce) {
      read = total;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, read === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (read < STREAMS[which].bytes.length) read += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    read = 0;
    draw();
  });
  for (const name of ['file', 'longer']) {
    choices[name].addEventListener('click', () => {
      stop();
      which = name;
      read = 0;
      for (const other of ['file', 'longer']) choices[other].setAttribute('aria-pressed', String(other === name));
      build();
      draw();
    });
  }

  build();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="stream"]')) mount(img);
