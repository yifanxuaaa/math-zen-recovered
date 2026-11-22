// The moving version of avalanche.svg.
//
// A short text is an object; its name is the SHA-256 of its UTF-8 bytes, drawn
// as a 16 × 16 grid of bits (filled = 1). After a change of the bytes, the bits
// of the ID that changed are drawn in rust: one flipped input bit changes about
// half of them. A small store maps IDs to bytes; storing bytes that are already
// there writes nothing, and the ID is then compared with the stored row, not
// with the previous edit. Play runs a short tour (store, flip a bit, store,
// flip it back, store again); Step goes one step at a time. The reader can also
// type, flip a bit or store at any moment. Nothing moves until asked. Without
// JavaScript, or without crypto.subtle, the plain picture stays.
const NS = 'http://www.w3.org/2000/svg';
const START = 'hello, world';
const CELL = 13;
const PITCH = 15;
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

// Two colours: rust for a bit that changed, ink for an unchanged 1; an unchanged 0 is empty.
const LOOK = {
  changed: 'fill: var(--color-plot-rule); stroke: var(--color-plot-rule)',
  one: 'fill: var(--color-ink); stroke: var(--color-ink)',
  zero: 'fill: var(--color-figure); stroke: var(--color-rule)',
};
const SMALL = 'color: var(--color-muted); font-size: var(--text-sm);';

function mount(img) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const figure = html('figure', 'live');

  const field = html('label');
  field.style.cssText = `display: grid; gap: var(--space-2xs); ${SMALL}`;
  const input = html('input');
  Object.assign(input, { type: 'text', value: START, maxLength: 48, spellcheck: false, autocomplete: 'off' });
  input.style.cssText = 'width: 100%; min-height: 36px; padding: 0 var(--space-sm); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-sm); background: var(--color-paper); color: var(--color-ink); font-family: var(--font-mono); font-size: 0.9375rem;';
  field.append('Object bytes (type to change them)', input);

  const heading = html('p', null, 'The 256 bits of the ID');
  heading.style.cssText = 'margin: var(--space-sm) 0 var(--space-2xs); color: var(--color-ink); font-size: var(--text-sm); font-weight: 600;';
  const view = svg('svg', { viewBox: `0 0 ${16 * PITCH - 2} ${16 * PITCH - 2}`, role: 'img' });
  view.style.cssText = 'max-width: 240px; margin: 0 auto;';
  const cells = [];
  for (let i = 0; i < 256; i += 1) {
    const cell = svg('rect', { x: (i % 16) * PITCH, y: Math.floor(i / 16) * PITCH, width: CELL, height: CELL, rx: 2, style: LOOK.zero });
    cells.push(cell);
    view.append(cell);
  }
  const hexLine = html('p');
  hexLine.style.cssText = 'margin: var(--space-xs) 0 0; font-family: var(--font-mono); font-size: var(--text-sm); line-height: 1.5; text-align: center; overflow-wrap: anywhere; color: var(--color-ink);';

  const key = html('ul', 'live-key');
  for (const [look, label] of [['changed', 'changed at the last edit'], ['one', 'unchanged 1 (empty: 0)']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = `width: 12px; height: 12px; border: 0; border-radius: 2px; background: var(${look === 'changed' ? '--color-plot-rule' : '--color-ink'});`;
    item.append(swatch, label);
    key.append(item);
  }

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

  const table = html('table');
  table.style.cssText = 'display: table; width: 100%; margin-top: var(--space-sm); font-size: var(--text-sm);';
  const caption = html('caption', null, 'The store: ID → bytes');
  caption.style.cssText = 'caption-side: top; padding-bottom: var(--space-2xs); color: var(--color-ink); font-weight: 600; text-align: left;';
  const head = html('thead');
  const headRow = html('tr');
  for (const name of ['row', 'ID (first 64 bits)', 'bytes', 'inserts']) headRow.append(html('th', null, name));
  head.append(headRow);
  const body = html('tbody');
  table.append(caption, head, body);

  const controls = html('div', 'live-controls');
  const play = button('Play');
  const step = button('Step');
  const flip = button('Flip one bit');
  const store = button('Store');
  const reset = button('Reset');
  controls.append(play, step, flip, store, reset);

  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(field, heading, view, hexLine, key, stats, table, controls, say);

  // ---------- state ----------
  let text = START;
  let id = null; // the current ID
  let against = null; // the ID the grid compares with: the one before the last edit, or the stored row
  let note = '—'; // what the "bits changed" tile says
  let objects = new Map(); // hex ID -> { text, inserts, row }
  let inserts = 0;
  let next = 0; // the next step of the tour
  let running = false;
  let timer = 0;
  let version = 0; // a newer edit wins over an older digest still in flight

  function draw(fade) {
    const changed = [];
    for (let i = 0; i < 256; i += 1) {
      const bit = bitOf(id, i);
      const moved = against && bit !== bitOf(against, i);
      if (moved) changed.push(cells[i]);
      cells[i].setAttribute('style', LOOK[moved ? 'changed' : bit ? 'one' : 'zero']);
    }
    if (fade && !reduce.matches) for (const cell of changed) cell.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });
    const now = hexOf(id);
    const was = against ? hexOf(against) : now;
    hexLine.replaceChildren();
    for (let k = 0; k < 64; k += 1) {
      const digit = html('span', null, now[k]);
      if (now[k] !== was[k]) digit.style.color = 'var(--color-plot-rule)';
      hexLine.append(digit);
      if (k === 31) hexLine.append(html('wbr'));
    }
    valueBits.textContent = note;
    valueObjects.textContent = String(objects.size);
    valueInserts.textContent = String(inserts);
    view.setAttribute('aria-label', `The SHA-256 ID of ${quoted(text)}, ${now}, as a grid of bits.${changed.length ? ` ${changed.length} of the 256 bits changed at the last edit.` : ''}`);
    figure.classList.toggle('is-best', objects.has(now));
  }

  function drawStore(touched) {
    body.replaceChildren();
    if (!objects.size) {
      const row = html('tr');
      const cell = html('td', null, 'empty');
      cell.colSpan = 4;
      row.append(cell);
      body.append(row);
      return;
    }
    for (const [hex, entry] of objects) {
      const row = html('tr');
      const idCell = html('td', null, `${hex.slice(0, 16)}…`);
      idCell.style.fontFamily = 'var(--font-mono)';
      row.append(html('td', null, String(entry.row)), idCell, html('td', null, quoted(entry.text)), html('td', null, String(entry.inserts)));
      if (hex === touched) row.style.background = 'var(--color-math-soft)';
      body.append(row);
    }
  }

  // Change the bytes and name them again; the grid compares with the old name.
  async function rename(value) {
    const mine = (version += 1);
    const digest = await sha256(value);
    if (mine !== version) return false;
    const changed = id ? Array.from({ length: 256 }, (_, i) => bitOf(id, i) !== bitOf(digest, i)).filter(Boolean).length : 0;
    against = id;
    id = digest;
    text = value;
    note = against ? `${changed} of 256` : '—';
    if (input.value !== value) input.value = value;
    draw(true);
    return true;
  }

  // Store the bytes; the grid now compares with the stored row, which has this very ID.
  function put() {
    const hex = hexOf(id);
    inserts += 1;
    let entry = objects.get(hex);
    const again = Boolean(entry);
    if (entry) entry.inserts += 1;
    else objects.set(hex, (entry = { text, inserts: 1, row: objects.size + 1 }));
    against = id;
    note = `0, row ${entry.row}`;
    drawStore(hex);
    draw(false);
    return { again, row: entry.row };
  }

  // ---------- what the reader can do ----------
  async function doFlip() {
    const value = flipFirst(text);
    if (value == null) {
      say.textContent = 'Flip one bit works when the first character is a printable ASCII letter or sign.';
      return;
    }
    const from = text[0];
    if (!(await rename(value))) return;
    say.textContent = `One bit of the first byte flipped: ${from} (0x${from.charCodeAt(0).toString(16)}) became ${value[0]} (0x${value.charCodeAt(0).toString(16)}). ${note} bits of the ID changed.`;
  }
  function doStore() {
    const { again, row } = put();
    say.textContent = again
      ? `Same bytes, same ID: it matches row ${row}, so nothing is written and the insert is deduplicated. ${objects.size} object${objects.size === 1 ? '' : 's'}, ${inserts} inserts.`
      : `A new ID, so the bytes are written under it as row ${row}. ${objects.size} object${objects.size === 1 ? '' : 's'} stored.`;
  }
  async function doFlipBack() {
    await doFlip();
    say.textContent = `The bit is flipped back: the bytes are ${quoted(text)} again, so the ID is row 1's again; ${note} bits changed from the previous ID.`;
  }

  const TOUR = [doStore, doFlip, doStore, doFlipBack, doStore];
  async function doStep() {
    if (next >= TOUR.length) next = 0; // after the end, or after the reader took over: from the top
    if (next === 0 && (text !== START || objects.size)) await restart(false);
    const n = next;
    next += 1;
    await TOUR[n]();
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
    drawStore();
    if (announce) say.textContent = `Press Play for the tour, or Step through it. Type in the field, flip a bit or store at any moment.`;
  }

  play.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    play.textContent = 'Pause';
    tick();
  });
  step.addEventListener('click', () => { stop(); doStep(); });
  flip.addEventListener('click', () => { stop(); doFlip(); });
  store.addEventListener('click', () => { stop(); doStore(); });
  reset.addEventListener('click', () => { stop(); restart(); });
  input.addEventListener('input', async () => {
    stop();
    next = TOUR.length; // the reader has taken over; Step or Play starts the tour again
    if (await rename(input.value)) {
      const row = objects.get(hexOf(id))?.row;
      say.textContent = `New bytes, new name: ${note} bits of the ID changed${row ? `, and this ID is already row ${row} of the store` : ''}.`;
    }
  });

  restart().then(() => (img.closest('p') ?? img).replaceWith(figure));
}

if (globalThis.crypto?.subtle) for (const img of document.querySelectorAll('img[data-live="avalanche"]')) mount(img);
