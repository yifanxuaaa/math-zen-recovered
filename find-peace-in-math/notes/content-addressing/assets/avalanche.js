// The moving version of avalanche.svg.
//
// A short text is an object; its name is the SHA-256 of its UTF-8 bytes, drawn
// as a 16 × 16 grid of bits. After every change of the bytes, the bits of the
// ID that changed are shown in rust: one flipped input bit changes about half
// of them. A small store maps IDs to bytes: storing bytes that are already
// there writes nothing. Play runs a short tour (store, flip a bit, store, flip
// it back, store again), one step at a time with Step; the reader can also type
// in the field, flip a bit or store at any moment. Nothing moves until asked.
// Without JavaScript, or without crypto.subtle, the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const START = 'hello, world';
const CELL = 12;
const GAP = 2;
const GX = 12;
const GY = 30;
const HX = 254;
const PAUSE = 1900; // between the steps of the tour, in ms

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
const button = (label) => {
  const node = html('button', null, label);
  node.type = 'button';
  return node;
};

const encoder = new TextEncoder();
const hexOf = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const bitOf = (bytes, i) => (bytes[i >> 3] >> (7 - (i & 7))) & 1;
async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}
// Flip the lowest bit of the first character, as long as it is printable ASCII
// and stays printable: 'h' (0x68) becomes 'i' (0x69) and back.
function flipFirst(text) {
  const code = text.charCodeAt(0);
  if (!(code >= 0x20 && code < 0x7e)) return null;
  return String.fromCharCode(code ^ 1) + text.slice(1);
}
const quoted = (text) => `“${text.length > 22 ? `${text.slice(0, 21)}…` : text}”`;

// The four looks of a cell: changed or not, 1 or 0.
const LOOK = {
  changed1: 'fill: var(--color-plot-rule); stroke: var(--color-plot-rule)',
  changed0: 'fill: var(--color-plot-blush); stroke: var(--color-plot-rule)',
  same1: 'fill: var(--color-ink); stroke: var(--color-ink)',
  same0: 'fill: var(--color-figure); stroke: var(--color-rule)',
};

function mount(img) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const figure = html('figure', 'live');

  // The object's bytes.
  const field = html('label');
  field.style.cssText = 'display: grid; gap: var(--space-2xs); color: var(--color-muted); font-size: var(--text-sm);';
  const input = html('input');
  Object.assign(input, { type: 'text', value: START, maxLength: 48, spellcheck: false, autocomplete: 'off' });
  input.style.cssText = 'width: 100%; min-height: 36px; padding: 0 var(--space-sm); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-sm); background: var(--color-paper); color: var(--color-ink); font-family: var(--font-mono); font-size: 0.9375rem;';
  field.append('Object bytes (type to change them)', input);

  // The ID as a grid of bits, and in hex.
  const view = svg('svg', { viewBox: '0 0 416 262', role: 'img', 'aria-label': 'The 256 bits of the SHA-256 ID of the text, as a 16 by 16 grid, with the bits that changed at the last edit in rust, and the ID in hexadecimal.' });
  view.append(svg('text', { x: GX, y: 18, class: 'live-title' }, 'The 256 bits of the ID'));
  const cells = [];
  for (let i = 0; i < 256; i += 1) {
    const cell = svg('rect', { x: GX + (i % 16) * (CELL + GAP), y: GY + Math.floor(i / 16) * (CELL + GAP), width: CELL, height: CELL, rx: 2, style: LOOK.same0 });
    cells.push(cell);
    view.append(cell);
  }
  view.append(svg('text', { x: HX, y: GY + 12 }, 'SHA-256, in hex'));
  const lines = [0, 1, 2, 3].map((n) => view.appendChild(svg('text', { x: HX, y: GY + 34 + 18 * n, style: 'font-family: var(--font-mono); font-size: 12.5px;' })));
  [['changed1', 'changed, now 1'], ['changed0', 'changed, now 0'], ['same1', 'unchanged 1'], ['same0', 'unchanged 0']].forEach(([look, label], n) => {
    const y = GY + 128 + 18 * n;
    view.append(svg('rect', { x: HX, y: y - 10, width: CELL, height: CELL, rx: 2, style: LOOK[look] }), svg('text', { x: HX + 20, y }, label));
  });

  // The counts.
  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueBits = stat('bits changed');
  const valueObjects = stat('objects stored');
  const valueInserts = stat('inserts');

  // The store: one row per ID.
  const table = html('table');
  table.style.cssText = 'display: table; width: 100%; margin-top: var(--space-sm); font-size: var(--text-sm);';
  const head = html('thead');
  const headRow = html('tr');
  for (const name of ['ID (first 64 bits)', 'bytes', 'inserts']) headRow.append(html('th', null, name));
  head.append(headRow);
  const body = html('tbody');
  table.append(head, body);
  const caption = html('caption', null, 'The store: ID → bytes');
  caption.style.cssText = 'caption-side: top; padding-bottom: var(--space-2xs); color: var(--color-ink); font-weight: 600; text-align: left;';
  table.prepend(caption);

  const controls = html('div', 'live-controls');
  const play = button('Play');
  const step = button('Step');
  const flip = button('Flip one bit');
  const store = button('Store');
  const reset = button('Reset');
  controls.append(play, step, flip, store, reset);

  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(field, view, stats, table, controls, say);

  // ---------- state ----------
  let text = START;
  let id = null; // the current ID
  let before = null; // the ID before the last change of the bytes
  let objects = new Map(); // hex ID -> { text, inserts, row }
  let inserts = 0;
  let next = 0; // the next step of the tour
  let running = false;
  let timer = 0;
  let version = 0; // a newer edit wins over an older digest still in flight

  function draw() {
    const changed = [];
    for (let i = 0; i < 256; i += 1) {
      const bit = bitOf(id, i);
      const moved = before && bit !== bitOf(before, i);
      if (moved) changed.push(cells[i]);
      cells[i].setAttribute('style', LOOK[`${moved ? 'changed' : 'same'}${bit}`]);
    }
    if (!reduce.matches) for (const cell of changed) cell.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });
    const now = hexOf(id);
    const was = before ? hexOf(before) : now;
    lines.forEach((line, n) => {
      line.replaceChildren();
      for (let k = n * 16; k < n * 16 + 16; k += 1) {
        line.append(svg('tspan', { style: `fill: var(${now[k] !== was[k] ? '--color-plot-rule' : '--color-ink'})` }, now[k]));
      }
    });
    valueBits.textContent = before ? `${changed.length} of 256` : '—';
    valueObjects.textContent = String(objects.size);
    valueInserts.textContent = String(inserts);
    view.setAttribute('aria-label', `The SHA-256 ID of ${quoted(text)} is ${now}.${before ? ` ${changed.length} of its 256 bits changed at the last edit.` : ''}`);
    figure.classList.toggle('is-best', objects.has(now));
  }

  function drawStore(touched) {
    body.replaceChildren();
    if (!objects.size) {
      const row = html('tr');
      const cell = html('td', null, 'empty');
      cell.colSpan = 3;
      row.append(cell);
      body.append(row);
      return;
    }
    for (const [key, entry] of objects) {
      const row = html('tr');
      const idCell = html('td', null, `${key.slice(0, 16)}…`);
      idCell.style.fontFamily = 'var(--font-mono)';
      row.append(idCell, html('td', null, quoted(entry.text)), html('td', null, String(entry.inserts)));
      if (key === touched) row.style.background = 'var(--color-math-soft)';
      body.append(row);
    }
  }

  // Change the bytes and name them again.
  async function rename(value) {
    const mine = (version += 1);
    const digest = await sha256(value);
    if (mine !== version) return false;
    before = id;
    id = digest;
    text = value;
    if (input.value !== value) input.value = value;
    draw();
    return true;
  }

  function put() {
    const key = hexOf(id);
    inserts += 1;
    const found = objects.get(key);
    if (found) found.inserts += 1;
    else objects.set(key, { text, inserts: 1 });
    drawStore(key);
    draw();
    return Boolean(found);
  }

  // ---------- what the reader can do ----------
  async function doFlip() {
    const value = flipFirst(text);
    if (value == null) {
      say.textContent = 'Flip one bit works on a first character that is a printable ASCII letter or sign.';
      return;
    }
    const from = text[0];
    if (!(await rename(value))) return;
    say.textContent = `One bit of the first byte flipped: ${from} (0x${from.charCodeAt(0).toString(16)}) became ${value[0]} (0x${value.charCodeAt(0).toString(16)}). ${valueBits.textContent} bits of the ID changed.`;
  }
  function doStore() {
    const again = put();
    say.textContent = again
      ? `The ID of ${quoted(text)} is already in the store, so nothing is written: the insert is deduplicated. ${objects.size} object${objects.size === 1 ? '' : 's'}, ${inserts} inserts.`
      : `The ID of ${quoted(text)} is new, so its bytes are written under it. ${objects.size} object${objects.size === 1 ? '' : 's'} stored.`;
  }

  const TOUR = [doStore, doFlip, doStore, doFlip, doStore];
  const TOUR_SAY = [
    null,
    null,
    null,
    () => `The bit is flipped back: the bytes are ${quoted(text)} again, so the ID is the first one again.`,
    null,
  ];
  async function doStep() {
    if (next >= TOUR.length) next = 0; // after the end, or after the reader took over: from the top
    if (next === 0 && (text !== START || objects.size)) await restart(false);
    const n = next;
    next += 1;
    await TOUR[n]();
    if (TOUR_SAY[n]) say.textContent = `${TOUR_SAY[n]()} ${valueBits.textContent} bits changed.`;
    if (next >= TOUR.length) say.textContent += ' That is the whole tour; Play or Step starts it again.';
  }

  function stop() {
    running = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  async function tick() {
    if (!running || !figure.isConnected) return stop();
    await doStep();
    if (next >= TOUR.length) return stop();
    timer = setTimeout(tick, PAUSE);
  }

  async function restart(announce = true) {
    objects = new Map();
    inserts = 0;
    next = 0;
    id = null;
    await rename(START);
    before = null;
    draw();
    drawStore();
    if (announce) say.textContent = `Press Play for the tour, or Step through it. Type in the field, flip a bit or store at any moment. The ID of ${quoted(START)} is ${hexOf(id).slice(0, 16)}….`;
  }

  play.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    play.textContent = 'Pause';
    tick();
  });
  step.addEventListener('click', () => {
    stop();
    doStep();
  });
  flip.addEventListener('click', () => {
    stop();
    doFlip();
  });
  store.addEventListener('click', () => {
    stop();
    doStore();
  });
  reset.addEventListener('click', () => {
    stop();
    restart();
  });
  input.addEventListener('input', async () => {
    stop();
    next = TOUR.length; // the reader has taken over; Step or Play starts the tour again
    const value = input.value;
    if (await rename(value)) say.textContent = `New bytes, new name: ${valueBits.textContent} of the 256 bits of the ID changed${objects.has(hexOf(id)) ? ', and this ID is already in the store' : ''}.`;
  });

  restart().then(() => (img.closest('p') ?? img).replaceWith(figure));
}

if (globalThis.crypto?.subtle) for (const img of document.querySelectorAll('img[data-live="avalanche"]')) mount(img);
