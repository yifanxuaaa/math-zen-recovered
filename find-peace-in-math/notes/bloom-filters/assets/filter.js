// The movable version of filter.svg.
//
// A Bloom filter of m = 32 bits with k hash functions (k = 3 at first; 1 and 6
// can be chosen). Step runs the next operation: six fruit names are inserted,
// each setting its k bits, then five names are looked up: four that were never
// inserted and one that was. A lookup answers "no" as soon as one of its bits is
// 0, and "maybe" when all k are 1; a "maybe" for a name that was never inserted
// is a false positive. Play runs the operations one after another, Reset empties
// the filter. Nothing moves until a button is pressed, and with reduced motion
// each operation appears at once. The hash is the same as in
// tools/figures/bloom-filters.py, which draws the plain picture.
const NS = 'http://www.w3.org/2000/svg';
const M = 32;
const INSERT = ['apple', 'pear', 'plum', 'fig', 'kiwi', 'lime'];
const QUERY = ['lemon', 'olive', 'orange', 'fig', 'mango'];
const OPS = [...INSERT.map((w) => ['insert', w]), ...QUERY.map((w) => ['query', w])];
const KS = [1, 3, 6];
const COLS = 16;
const CW = 19;
const CH = 22;
const X0 = 18;
const ROWS = [104, 164];
const GAP = 1500; // between operations while playing, ms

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

// FNV-1a of the name, then the i-th hash value mixed from it, modulo m.
function mix(value) {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return x >>> 0;
}
function fnv(word) {
  let h = 0x811c9dc5;
  for (const c of new TextEncoder().encode(word)) h = Math.imul(h ^ c, 0x01000193) >>> 0;
  return h;
}
const positions = (word, k) => Array.from({ length: k }, (_, i) => mix((fnv(word) + Math.imul(i, 0x9e3779b9)) >>> 0) % M);
const cellX = (b) => X0 + (b % COLS) * CW;
const cellY = (b) => ROWS[Math.floor(b / COLS)];

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 222', role: 'img', 'aria-label': 'A Bloom filter of 32 bits in two rows. A name at the top is hashed to k bits, drawn as lines from the name to those bits. Inserting sets the bits to 1; a lookup reads them.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'A Bloom filter, m = 32 bits'));
  const links = view.appendChild(svg('g'));
  const cells = view.appendChild(svg('g'));
  const top = view.appendChild(svg('g'));
  figure.append(view);

  const key = html('ul', 'live-key');
  const swatch = (color, opacity) => {
    const i = html('i');
    i.style.cssText = `width: 12px; height: 10px; border: 1px solid var(--color-rule); background: color-mix(in oklch, ${color} ${opacity}%, transparent);`;
    return i;
  };
  for (const [mark, label] of [
    [swatch('var(--color-plot-goal)', 55), 'bit set to 1'],
    [html('i', 'live-goal'), 'insert'],
    [html('i', 'live-ink'), 'lookup'],
    [swatch('var(--color-plot-rule)', 35), 'a 0 bit: "no"'],
  ]) {
    const item = html('li');
    item.append(mark, label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Hash functions k'));
  const choices = {};
  for (const k of KS) {
    const button = html('button', null, String(k));
    button.type = 'button';
    button.setAttribute('aria-pressed', String(k === 3));
    choice.append(button);
    choices[k] = button;
  }
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueKeys = stat('names n');
  const valueBits = stat('bits set');
  const valueNow = stat('this filter');
  const valueLaw = stat('formula');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  let k = 3;
  let done = 0; // operations applied
  let timer = 0;

  function state() {
    const bits = new Array(M).fill(false);
    const setBy = new Array(M).fill(null); // the first name that set each bit
    let n = 0;
    for (const [op, word] of OPS.slice(0, done)) {
      if (op !== 'insert') continue;
      n += 1;
      for (const b of positions(word, k)) {
        if (!bits[b]) setBy[b] = word;
        bits[b] = true;
      }
    }
    return { bits, setBy, n };
  }

  function draw() {
    const { bits, setBy, n } = state();
    const last = done ? OPS[done - 1] : null;
    const pos = last ? positions(last[1], k) : [];
    const zeros = last && last[0] === 'query' ? pos.filter((b) => !bits[b]) : [];
    cells.replaceChildren();
    links.replaceChildren();
    top.replaceChildren();
    for (let b = 0; b < M; b += 1) {
      const x = cellX(b);
      const y = cellY(b);
      const cell = svg('rect', { x, y, width: CW, height: CH });
      cell.style.stroke = 'var(--color-rule)';
      cell.style.strokeWidth = '0.8';
      if (zeros.includes(b)) {
        cell.style.fill = 'var(--color-plot-rule)';
        cell.style.fillOpacity = '0.35';
      } else if (bits[b]) {
        cell.style.fill = 'var(--color-plot-goal)';
        cell.style.fillOpacity = '0.55';
      } else cell.style.fill = 'var(--color-figure)';
      const digit = svg('text', { x: x + CW / 2, y: y + 15, 'text-anchor': 'middle' }, bits[b] ? '1' : '0');
      digit.style.fill = bits[b] && !zeros.includes(b) ? 'var(--color-figure)' : 'var(--color-muted)';
      digit.style.fontSize = '11px';
      cells.append(cell, digit);
    }
    for (let b = 0; b < M; b += 4) cells.append(svg('text', { x: cellX(b) + CW / 2, y: cellY(b) + CH + 11, 'text-anchor': 'middle', style: 'font-size: 10px' }, String(b)));
    if (!last) top.append(svg('text', { x: 170, y: 62, 'text-anchor': 'middle' }, 'all bits 0: press Step to insert “apple”'));
    if (last) {
      const [op, word] = last;
      const wx = 170;
      const wy = 62;
      const pill = svg('rect', { x: wx - 44, y: wy - 15, width: 88, height: 24, rx: 12 });
      pill.style.fill = 'var(--color-figure)';
      pill.style.stroke = op === 'insert' ? 'var(--color-plot-goal)' : 'var(--color-ink)';
      pill.style.strokeWidth = '1.5';
      const label = svg('text', { x: wx, y: wy + 2, 'text-anchor': 'middle' }, word);
      label.style.fill = 'var(--color-ink)';
      label.style.fontWeight = '600';
      top.append(pill, label, svg('text', { x: wx, y: wy - 22, 'text-anchor': 'middle' }, op === 'insert' ? 'insert' : 'look up'));
      for (const b of new Set(pos)) {
        const x = cellX(b) + CW / 2;
        const y = cellY(b);
        const path = svg('path', { d: `M${wx} ${wy + 9} C${wx} ${wy + 40} ${x} ${y - 30} ${x} ${y - 1}`, class: `live-stroke ${op === 'insert' ? 'live-goal' : zeros.includes(b) ? 'live-rule' : 'live-ink'} live-thin` });
        links.append(path);
        const ring = svg('rect', { x: cellX(b) - 1, y: cellY(b) - 1, width: CW + 2, height: CH + 2, class: `live-stroke ${op === 'insert' ? 'live-goal' : zeros.includes(b) ? 'live-rule' : 'live-ink'}` });
        ring.style.strokeWidth = '1.8';
        top.append(ring);
      }
      // On a lookup, name the insert that set each bit read, so a false positive shows its culprits.
      if (op === 'query') {
        for (const b of new Set(pos)) {
          if (!setBy[b]) continue;
          const who = svg('text', { x: cellX(b) + CW / 2, y: cellY(b) + CH + 23, 'text-anchor': 'middle', style: 'font-size: 10px; font-weight: 600' }, setBy[b]);
          who.style.fill = 'var(--color-ink)';
          top.append(who);
        }
      }
    }
    const set = bits.filter(Boolean).length;
    valueKeys.textContent = String(n);
    valueBits.textContent = `${set}/${M}`;
    valueNow.textContent = `${(100 * (set / M) ** k).toFixed(1)} %`;
    valueLaw.textContent = `${(100 * (1 - Math.exp((-k * n) / M)) ** k).toFixed(1)} %`;
    step.disabled = done === OPS.length;
    figure.classList.toggle('is-best', done === OPS.length);
    let text;
    const list = (xs) => (xs.length === 1 ? `bit ${xs[0]}` : `bits ${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
    const twice = pos.length !== new Set(pos).size ? ' Two hash values landed on the same bit, which can happen: fewer distinct bits are involved.' : '';
    const share = `${set} of ${M} bits are set, so a name never inserted hits a set bit with chance ${set}/${M} each time: “this filter” is (${set}/${M})${{ 1: '', 3: '³', 6: '⁶' }[k]} = ${(100 * (set / M) ** k).toFixed(1)} %. The formula, ${(100 * (1 - Math.exp((-k * n) / M)) ** k).toFixed(1)} %, assumes the expected share of set bits, ${(100 * (1 - Math.exp((-k * n) / M))).toFixed(0)} %.`;
    const one = new Set(pos).size === 1;
    if (!last) text = 'Press Step.';
    else if (last[0] === 'insert') {
      text = `Insert “${last[1]}”: ${list(pos)} ${pos.length === 1 ? 'is' : 'are'} set to 1. Bits are never set back to 0.${twice}`;
      if (done === INSERT.length) text += ` ${share}`;
    } else {
      const stored = INSERT.includes(last[1]);
      if (zeros.length) text = `Look up “${last[1]}”: bit ${zeros[0]} is 0, so “${last[1]}” was never inserted. A “no” is always right.`;
      else if (stored) text = `Look up “${last[1]}”: ${list(pos)} ${one ? 'is' : 'are all'} 1, as ${one ? 'it' : 'they'} must be, since inserting “${last[1]}” set ${one ? 'it' : 'them'}. Answer: maybe, and rightly so.`;
      else text = `Look up “${last[1]}”: ${list(pos)} ${one ? 'is' : 'are all'} 1, set by the name${one ? '' : 's'} shown under ${one ? 'it' : 'them'}. Answer: maybe, but “${last[1]}” was never inserted: a false positive.${twice}`;
      if (done === OPS.length) text += ' Done: press Reset, or choose another k.';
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
    if (done < OPS.length) done += 1;
    draw();
    if (done < OPS.length) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === OPS.length) done = 0;
    if (reduce) {
      done = OPS.length;
      return draw();
    }
    play.textContent = 'Pause';
    tick();
  });
  step.addEventListener('click', () => {
    stop();
    if (done < OPS.length) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  for (const value of KS) {
    choices[value].addEventListener('click', () => {
      stop();
      k = value;
      done = 0;
      for (const other of KS) choices[other].setAttribute('aria-pressed', String(other === value));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="filter"]')) mount(img);
