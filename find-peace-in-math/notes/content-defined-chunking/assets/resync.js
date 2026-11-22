// The moving version of resync.svg.
//
// One sentence is cut two ways: into fixed-size chunks of 8 bytes, and by
// content, with a cut after every byte where a toy hash of the last 3 bytes
// starts with the bits 000 (probability 1/8, so the same mean size). Each cut
// by content shows its 3-byte window and the first bits of the window's hash.
// Play makes an edit one byte at a time: it inserts "calm " before "content",
// or deletes "the ". After each byte both strips are cut again from scratch,
// and a chunk is green when the same bytes were already a chunk before the
// edit. Rows always end at a cut, so a chunk is never split across two rows.
// Nothing moves until the reader asks. The toy hash is the same as in
// tools/figures/content-defined-chunking.py, which draws the plain picture.
const NS = 'http://www.w3.org/2000/svg';
const TEXT = 'cut where the content says so, and the pieces stay put';
const SEED = 3;
const WINDOW = 3;
const FIXED = 8;
const EDITS = {
  insert: { at: 14, text: 'calm ', label: 'Insert “calm ”' },
  delete: { at: 10, length: 4, label: 'Delete “the ”' },
};
const COLS = 20; // cells in a row
const CW = 15.5;
const CH = 20;
const X0 = 15;
const STRIPS = [
  { title: 'Fixed-size, every 8 bytes', y: 20, top: 32, pitch: 28 },
  { title: 'Content-defined, 3-byte window', y: 164, top: 176, pitch: 38 },
];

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

// A 32-bit mixer, and the Gear-style hash of a 3-byte window built from it.
function mix(value) {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return x >>> 0;
}
const gear = (code) => mix(Math.imul(code, 0x9e3779b1) + SEED);
function windowHash(s, end) {
  let h = 0;
  for (let j = end - WINDOW; j < end; j += 1) h = (((h << 1) >>> 0) + gear(s.charCodeAt(j))) >>> 0;
  return h;
}

// Chunk ends cut by content: after the window s[end-3..end-1] when its hash
// starts with 000. The end of the text is always an end.
function contentCuts(s) {
  const ends = [];
  for (let end = WINDOW; end <= s.length; end += 1) if (windowHash(s, end) >>> 29 === 0) ends.push(end);
  if (ends[ends.length - 1] !== s.length) ends.push(s.length);
  return ends;
}
function fixedCuts(s) {
  const ends = [];
  for (let e = FIXED; e < s.length; e += FIXED) ends.push(e);
  ends.push(s.length);
  return ends;
}
// Chunks packed into rows of COLS cells; a chunk is never split.
function layout(s, ends) {
  let start = 0;
  let row = 0;
  let col = 0;
  return ends.map((end) => {
    if (col > 0 && col + (end - start) > COLS) {
      row += 1;
      col = 0;
    }
    const chunk = { start, end, bytes: s.slice(start, end), row, col };
    col += end - start;
    start = end;
    return chunk;
  });
}

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 330', role: 'img', 'aria-label': 'A sentence shown twice as a strip of bytes, cut into fixed-size chunks above and into content-defined chunks below. Each content-defined cut shows the 3-byte window before it and the first bits of that window’s hash. Reused chunks are green, new chunks rust.' });
  for (const strip of STRIPS) view.append(svg('text', { x: 12, y: strip.y, class: 'live-title' }, strip.title));
  const layers = STRIPS.map(() => view.appendChild(svg('g')));
  figure.append(view);

  const key = html('ul', 'live-key');
  const swatch = (css) => {
    const i = html('i');
    i.style.cssText = css;
    return i;
  };
  for (const [mark, label] of [
    [swatch('width: 14px; height: 10px; border: 1px solid var(--color-plot-goal); background: color-mix(in oklch, var(--color-plot-goal) 18%, transparent);'), 'chunk reused'],
    [swatch('width: 14px; height: 10px; border: 1px solid var(--color-plot-rule); background: color-mix(in oklch, var(--color-plot-rule) 26%, transparent);'), 'new chunk'],
    [swatch('width: 0; height: 14px; border-top: 0; border-left: 2px solid var(--color-ink);'), 'cut'],
    [swatch('width: 16px; height: 9px; border: 1.3px solid var(--color-ink); border-radius: 2px;'), 'window of a cut, hash starts 000'],
    [html('i', 'live-rule live-dash'), 'edit plus window'],
  ]) {
    const item = html('li');
    item.append(mark, label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Edit'));
  const choices = {};
  for (const [name, edit] of Object.entries(EDITS)) {
    const button = html('button', null, edit.label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'insert'));
    choice.append(button);
    choices[name] = button;
  }
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueEdit = stat('bytes edited');
  const valueFixed = stat('fixed: new');
  const valueContent = stat('CDC: new');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  const oldContent = contentCuts(TEXT);
  const before = {
    fixed: new Set(layout(TEXT, fixedCuts(TEXT)).map((p) => p.bytes)),
    content: new Set(layout(TEXT, oldContent).map((p) => p.bytes)),
  };
  let kind = 'insert';
  let done = 0; // bytes of the edit applied so far
  let timer = 0;
  const total = () => (kind === 'insert' ? EDITS.insert.text.length : EDITS.delete.length);

  // The text after `done` bytes of the edit, the bytes typed in, the bytes
  // whose cut decision may differ from before (the edit plus one window), and
  // where an old cut lands in the new text (null if its bytes were deleted).
  function state() {
    const edit = EDITS[kind];
    if (kind === 'insert') {
      const text = TEXT.slice(0, edit.at) + edit.text.slice(0, done) + TEXT.slice(edit.at);
      return { text, typed: [edit.at, edit.at + done], zone: done ? [edit.at, edit.at + done + WINDOW - 1] : [0, 0], moved: (c) => (c <= edit.at ? c : c + done) };
    }
    const text = TEXT.slice(0, edit.at) + TEXT.slice(edit.at + done);
    return { text, typed: [0, 0], zone: done ? [edit.at, edit.at + WINDOW - 1] : [0, 0], moved: (c) => (c <= edit.at ? c : c >= edit.at + done ? c - done : null) };
  }

  const at = (strip, chunk, i) => [X0 + (chunk.col + i - chunk.start) * CW, strip.top + chunk.row * strip.pitch];

  function draw1(layer, strip, s, chunks, old, now, windows) {
    layer.replaceChildren();
    let kept = 0;
    for (const chunk of chunks) {
      const reused = old.has(chunk.bytes);
      if (reused) kept += 1;
      for (let i = chunk.start; i < chunk.end; i += 1) {
        const [x, y] = at(strip, chunk, i);
        const cell = svg('rect', { x: x.toFixed(1), y, width: CW, height: CH });
        cell.style.cssText = `fill: ${reused ? 'var(--color-plot-goal)' : 'var(--color-plot-rule)'}; fill-opacity: ${reused ? 0.16 : 0.26}; stroke: var(--color-rule); stroke-width: 0.8;`;
        const ch = s[i];
        const letter = svg('text', { x: (x + CW / 2).toFixed(1), y: y + 14, 'text-anchor': 'middle' }, ch === ' ' ? '·' : ch);
        if (ch !== ' ') letter.style.fill = 'var(--color-ink)';
        if (i >= now.typed[0] && i < now.typed[1]) letter.style.fontWeight = '700';
        layer.append(cell, letter);
        if (i >= now.zone[0] && i < now.zone[1]) {
          layer.append(svg('line', { x1: (x + 1).toFixed(1), y1: y + CH + 2.5, x2: (x + CW - 1).toFixed(1), y2: y + CH + 2.5, class: 'live-stroke live-rule live-dash live-thin' }));
        }
      }
    }
    for (const chunk of chunks.slice(0, -1)) {
      const [x, y] = at(strip, chunk, chunk.end);
      const bar = svg('line', { x1: x.toFixed(1), y1: y - 3, x2: x.toFixed(1), y2: y + CH + 3, class: 'live-stroke live-ink' });
      bar.style.cssText = 'stroke-width: 2.4; stroke-linecap: round;';
      layer.append(bar);
      if (windows && chunk.end - chunk.start >= WINDOW) {
        // The window that chose this cut, and the first 6 bits of its hash.
        const [wx] = at(strip, chunk, chunk.end - WINDOW);
        const box = svg('rect', { x: (wx + 1).toFixed(1), y: y + 1, width: (WINDOW * CW - 2).toFixed(1), height: CH - 2, rx: 2 });
        box.style.cssText = 'fill: none; stroke: var(--color-ink); stroke-width: 1.3;';
        const bits = (windowHash(s, chunk.end) >>> 26).toString(2).padStart(6, '0');
        const label = svg('text', { x: (wx + (WINDOW * CW) / 2).toFixed(1), y: y + CH + 12, 'text-anchor': 'middle' }, bits);
        label.style.fontSize = '9px';
        layer.append(box, label);
      }
    }
    return kept;
  }

  function draw() {
    const now = state();
    const fixed = layout(now.text, fixedCuts(now.text));
    const ends = contentCuts(now.text);
    const content = layout(now.text, ends);
    const keptFixed = draw1(layers[0], STRIPS[0], now.text, fixed, before.fixed, now, false);
    const keptContent = draw1(layers[1], STRIPS[1], now.text, content, before.content, now, true);
    const newFixed = fixed.length - keptFixed;
    const newContent = content.length - keptContent;
    valueEdit.textContent = `${done} of ${total()}`;
    valueFixed.textContent = `${newFixed} of ${fixed.length}`;
    valueContent.textContent = `${newContent} of ${content.length}`;
    const finished = done === total();
    figure.classList.toggle('is-best', finished);
    step.disabled = finished;
    step.style.opacity = finished ? '0.45' : '';
    // Cuts by content that are not old cuts carried over: the bytes inside the
    // edit happened to make a window that hashes to 000.
    const carried = new Set(oldContent.map(now.moved).filter((c) => c != null));
    const fresh = ends.slice(0, -1).filter((e) => !carried.has(e)).map((e) => `“${now.text.slice(e - WINDOW, e)}”`);
    const verb = kind === 'insert' ? 'inserted' : 'deleted';
    const plural = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
    let text;
    if (done === 0) {
      text = `Before the edit: ${fixed.length} fixed-size chunks and ${content.length} content-defined ones. Each content-defined cut sits after a 3-byte window whose hash starts with 000. Press Play or Step to ${kind === 'insert' ? 'insert “calm ”' : 'delete “the ”'} one byte at a time.`;
    } else if (finished) {
      text = `Edit complete: ${plural(done, 'byte')} ${verb}. Fixed-size: ${newFixed} of ${fixed.length} chunks are new, because every chunk after the edit shifted. Content-defined: ${newContent} of ${content.length} ${newContent === 1 ? 'is' : 'are'} new, at the dashed line; every cut after it is an old one with the same window. Reset to replay, or try the other edit.`;
    } else {
      text = `${plural(done, 'byte')} ${verb}. Fixed-size: ${newFixed} of ${fixed.length} chunks are new. Content-defined: ${newContent} of ${content.length}, ${newContent === 1 ? 'at' : 'all at'} the dashed line, where the windows contain edited bytes.${fresh.length ? ` For now the window ${fresh.join(' and ')} hashes to 000, so a cut appears inside the edit; it goes again as more bytes change.` : ''}`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function advance() {
    if (done < total()) done += 1;
    draw();
  }
  function tick() {
    if (!figure.isConnected) return stop();
    advance();
    if (done < total()) timer = setTimeout(tick, 900);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === total()) {
      done = 0;
      draw();
    }
    if (reduce) {
      // Without motion: the whole edit at once.
      done = total();
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, 400);
  });
  step.addEventListener('click', () => {
    stop();
    advance();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  for (const [name, button] of Object.entries(choices)) {
    button.addEventListener('click', () => {
      stop();
      kind = name;
      done = 0;
      for (const [other, b] of Object.entries(choices)) b.setAttribute('aria-pressed', String(other === name));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="resync"]')) mount(img);
