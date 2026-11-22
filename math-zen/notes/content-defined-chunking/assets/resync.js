// The moving version of resync.svg.
//
// One sentence is cut two ways: into fixed-size chunks of 8 bytes, and by
// content, with a cut after every byte where a hash of the last 3 bytes has its
// top 3 bits zero (probability 1/8, so the same mean size). Play makes an edit
// one byte at a time: it inserts "calm " before "content", or deletes "the ".
// After each byte both strips are cut again from scratch, and a chunk is green
// when the same bytes were already a chunk before the edit. Nothing moves until
// the reader asks. The toy hash is the same as in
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
const COLS = 20;
const CW = 15.5;
const CH = 20;
const X0 = 15;
const PITCH = 28;
const TOPS = [32, 150]; // the first line of each strip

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

// Chunk ends cut by content: after byte i when the window ending at i hashes
// to a number whose top 3 bits are zero. The end of the text is always an end.
function contentCuts(s) {
  const ends = [];
  for (let i = WINDOW - 1; i < s.length; i += 1) {
    let h = 0;
    for (let j = i - WINDOW + 1; j <= i; j += 1) h = (((h << 1) >>> 0) + gear(s.charCodeAt(j))) >>> 0;
    if (h >>> 29 === 0) ends.push(i + 1);
  }
  if (ends[ends.length - 1] !== s.length) ends.push(s.length);
  return ends;
}
function fixedCuts(s) {
  const ends = [];
  for (let e = FIXED; e < s.length; e += FIXED) ends.push(e);
  ends.push(s.length);
  return ends;
}
function pieces(s, ends) {
  let start = 0;
  return ends.map((end) => {
    const piece = { start, end, bytes: s.slice(start, end) };
    start = end;
    return piece;
  });
}

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 244', role: 'img', 'aria-label': 'A sentence shown twice as a strip of bytes, cut into fixed-size chunks above and into content-defined chunks below. Reused chunks are green, new chunks rust.' });
  view.append(
    svg('text', { x: 12, y: 20, class: 'live-title' }, 'Fixed-size, every 8 bytes'),
    svg('text', { x: 12, y: 138, class: 'live-title' }, 'Content-defined, 3-byte window'),
  );
  const layers = TOPS.map(() => view.appendChild(svg('g')));
  figure.append(view);

  const key = html('ul', 'live-key');
  const swatch = (color, opacity) => {
    const i = html('i');
    i.style.cssText = `width: 14px; height: 10px; border: 1px solid ${color}; background: color-mix(in oklch, ${color} ${opacity}%, transparent);`;
    return i;
  };
  for (const [mark, label] of [
    [swatch('var(--color-plot-goal)', 18), 'chunk reused'],
    [swatch('var(--color-plot-rule)', 26), 'new chunk'],
    [Object.assign(html('i', 'live-ink'), { style: 'width: 0; height: 14px; border-top: 0; border-left: 2px solid var(--color-ink);' }), 'cut'],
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
  const valueFixed = stat('fixed: reused');
  const valueContent = stat('CDC: reused');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  const before = { fixed: new Set(pieces(TEXT, fixedCuts(TEXT)).map((p) => p.bytes)), content: new Set(pieces(TEXT, contentCuts(TEXT)).map((p) => p.bytes)) };
  let kind = 'insert';
  let done = 0; // bytes of the edit applied so far
  let timer = 0;
  const total = () => (kind === 'insert' ? EDITS.insert.text.length : EDITS.delete.length);

  // The text after `done` bytes of the edit, the bytes typed in, and the
  // bytes whose cut decision may differ from before: the edit plus one window.
  function state() {
    const edit = EDITS[kind];
    if (kind === 'insert') {
      const typed = edit.text.slice(0, done);
      const text = TEXT.slice(0, edit.at) + typed + TEXT.slice(edit.at);
      return { text, typed: [edit.at, edit.at + done], zone: done ? [edit.at, edit.at + done + WINDOW - 1] : [0, 0] };
    }
    const text = TEXT.slice(0, edit.at) + TEXT.slice(edit.at + done);
    return { text, typed: [0, 0], zone: done ? [edit.at, edit.at + WINDOW - 1] : [0, 0] };
  }

  function strip(layer, top, s, chunks, old, now) {
    layer.replaceChildren();
    let kept = 0;
    for (const chunk of chunks) {
      const reused = old.has(chunk.bytes);
      if (reused) kept += 1;
      for (let i = chunk.start; i < chunk.end; i += 1) {
        const x = X0 + (i % COLS) * CW;
        const y = top + Math.floor(i / COLS) * PITCH;
        const cell = svg('rect', { x: x.toFixed(1), y, width: CW, height: CH, class: 'live-area' });
        cell.style.fill = reused ? 'var(--color-plot-goal)' : 'var(--color-plot-rule)';
        cell.style.fillOpacity = reused ? '0.16' : '0.26';
        cell.style.stroke = 'var(--color-rule)';
        cell.style.strokeWidth = '0.8';
        const ch = s[i];
        const letter = svg('text', { x: (x + CW / 2).toFixed(1), y: y + 14, 'text-anchor': 'middle' }, ch === ' ' ? '·' : ch);
        if (ch !== ' ') letter.style.fill = 'var(--color-ink)';
        if (i >= now.typed[0] && i < now.typed[1]) letter.style.fontWeight = '700';
        layer.append(cell, letter);
      }
    }
    for (const chunk of chunks.slice(0, -1)) {
      let row = Math.floor(chunk.end / COLS);
      let col = chunk.end % COLS;
      if (col === 0) {
        row -= 1;
        col = COLS;
      }
      const x = (X0 + col * CW).toFixed(1);
      const y = top + row * PITCH;
      const bar = svg('line', { x1: x, y1: y - 3, x2: x, y2: y + CH + 3, class: 'live-stroke live-ink' });
      bar.style.strokeWidth = '2.2';
      bar.style.strokeLinecap = 'round';
      layer.append(bar);
    }
    for (let i = now.zone[0]; i < Math.min(now.zone[1], s.length); i += 1) {
      const x = X0 + (i % COLS) * CW;
      const y = top + Math.floor(i / COLS) * PITCH + CH + 3;
      layer.append(svg('line', { x1: (x + 1).toFixed(1), y1: y, x2: (x + CW - 1).toFixed(1), y2: y, class: 'live-stroke live-rule live-dash live-thin' }));
    }
    return kept;
  }

  function draw() {
    const now = state();
    const fixed = pieces(now.text, fixedCuts(now.text));
    const content = pieces(now.text, contentCuts(now.text));
    const keptFixed = strip(layers[0], TOPS[0], now.text, fixed, before.fixed, now);
    const keptContent = strip(layers[1], TOPS[1], now.text, content, before.content, now);
    valueEdit.textContent = `${done} of ${total()}`;
    valueFixed.textContent = `${keptFixed} of ${fixed.length}`;
    valueContent.textContent = `${keptContent} of ${content.length}`;
    figure.classList.toggle('is-best', done === total());
    step.disabled = done === total();
    const edit = EDITS[kind];
    const where = kind === 'insert' ? `${done} byte${done === 1 ? '' : 's'} inserted at byte ${edit.at}` : `${done} byte${done === 1 ? '' : 's'} deleted at byte ${edit.at}`;
    const text = done === 0
      ? `Before the edit: ${fixed.length} fixed-size chunks and ${content.length} content-defined chunks. Press Play or Step to ${kind === 'insert' ? 'insert “calm ” one byte at a time' : 'delete “the ” one byte at a time'}.`
      : `${where[0].toUpperCase()}${where.slice(1)}. Fixed-size: every chunk after the edit has shifted, so ${fixed.length - keptFixed} of ${fixed.length} are new. Content-defined: only cuts under the dashed line can move, so ${content.length - keptContent} of ${content.length} ${content.length - keptContent === 1 ? 'is' : 'are'} new and the cuts after it are the old ones.`;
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
    if (done < total()) timer = setTimeout(tick, 700);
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
    timer = setTimeout(tick, 350);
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
