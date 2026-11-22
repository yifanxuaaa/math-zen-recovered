// The moving version of chaining.svg.
//
// Sixteen keys, all multiples of 8, go one by one into a hash table with
// chaining. The table starts with m = 1 bucket and doubles before an insert
// that would find n = m; a resize allocates the new buckets and moves every key.
// With the universal family, each table draws a new h(x) = ((ax + b) mod 131) mod m;
// the draws are fixed, so the plain picture shows the same end state
// (tools/figures/hash-tables-and-universal-hashing.py draws it). With h(x) = x mod m
// the same keys pile up in a few buckets. Work counts 1 per insert and 2m + n per
// resize to 2m buckets. Nothing moves until the reader asks.
const NS = 'http://www.w3.org/2000/svg';
const P = 131;
const KEYS = [5, 12, 3, 9, 14, 1, 7, 16, 10, 2, 13, 6, 11, 4, 15, 8].map((k) => 8 * k);
const DRAWS = [[37, 121], [31, 15], [84, 123], [28, 14], [64, 48]]; // (a, b) for m = 1, 2, 4, 8, 16
const CW = 20;
const X0 = 10;
const TOP = 72;
const PITCH = 19;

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

// The whole run as a list of states, one per Step: a resize or an insert.
function runOf(universal) {
  const states = [];
  let m = 1;
  let draw = 0;
  let [a, b] = DRAWS[0];
  let table = [[]];
  let n = 0;
  let work = 0;
  const h = (x) => (universal ? ((a * x + b) % P) % m : x % m);
  const snap = (extra) => states.push({ m, a, b, n, work, table: table.map((c) => c.slice()), ...extra });
  snap({ kind: 'start' });
  for (const x of KEYS) {
    if (n === m) {
      const old = table.flat();
      m *= 2;
      draw += 1;
      [a, b] = DRAWS[draw];
      table = Array.from({ length: m }, () => []);
      for (const y of old) table[h(y)].push(y);
      work += m + n;
      snap({ kind: 'resize', moved: n, alloc: m });
    }
    const r = (a * x + b) % P;
    table[h(x)].push(x);
    n += 1;
    work += 1;
    snap({ kind: 'insert', key: x, r, slot: h(x) });
  }
  return states;
}

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 260', role: 'img', 'aria-label': 'A hash table with chaining: a row of buckets, and under each bucket the chain of keys that hash to it. Keys are inserted one at a time and the table doubles when it is full.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  const formula = view.appendChild(svg('text', { x: 12, y: 40 }));
  formula.style.fill = 'var(--color-ink)';
  const line = view.appendChild(svg('text', { x: 12, y: 58 }));
  const layer = view.appendChild(svg('g'));
  figure.append(view);

  const key = html('ul', 'live-key');
  const swatch = (color, opacity) => {
    const i = html('i');
    i.style.cssText = `width: 14px; height: 10px; border: 1px solid ${color}; border-radius: 3px; background: color-mix(in oklch, ${color} ${opacity}%, transparent);`;
    return i;
  };
  for (const [mark, label] of [[swatch('var(--color-plot-goal)', 18), 'key just inserted'], [swatch('var(--color-plot-rule)', 22), 'key moved by a resize']]) {
    const item = html('li');
    item.append(mark, label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Hash'));
  const choices = {};
  for (const [name, label] of [['universal', '((ax + b) mod p) mod m'], ['plain', 'x mod m']]) {
    const button = html('button', null, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'universal'));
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

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueN = stat('n / m');
  const valueAlpha = stat('α');
  const valueLongest = stat('longest chain');
  const valueWork = stat('work per insert');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  const runs = { universal: runOf(true), plain: runOf(false) };
  let kind = 'universal';
  let at = 0;
  let timer = 0;

  function draw() {
    const states = runs[kind];
    const s = states[at];
    const deepest = Math.max(...states.map((t) => Math.max(...t.table.map((c) => c.length))));
    view.setAttribute('viewBox', `0 0 340 ${TOP + 30 + deepest * PITCH}`);
    title.textContent = `Chaining, m = ${s.m} bucket${s.m === 1 ? '' : 's'}`;
    formula.textContent = kind === 'universal' ? `h(x) = ((${s.a}x + ${s.b}) mod ${P}) mod ${s.m}` : `h(x) = x mod ${s.m}`;
    if (s.kind === 'insert') line.textContent = kind === 'universal' ? `h(${s.key}) = ${s.r} mod ${s.m} = ${s.slot}` : `h(${s.key}) = ${s.key} mod ${s.m} = ${s.slot}`;
    else if (s.kind === 'resize') line.textContent = `n = m: resize to ${s.m} buckets${kind === 'universal' ? ', draw a new (a, b)' : ''}, move ${s.moved} key${s.moved === 1 ? '' : 's'}`;
    else line.textContent = 'An empty table of one bucket';
    layer.replaceChildren();
    const cw = Math.min(2 * CW, 320 / s.m);
    for (let i = 0; i < s.m; i += 1) {
      const x = X0 + i * cw;
      const cell = svg('rect', { x, y: TOP, width: cw, height: 16 });
      cell.style.fill = 'var(--color-figure)';
      cell.style.stroke = 'var(--color-rule)';
      const label = svg('text', { x: x + cw / 2, y: TOP + 12, 'text-anchor': 'middle' }, String(i));
      label.style.fontSize = '9px';
      layer.append(cell, label);
      s.table[i].forEach((k, j) => {
        const y = TOP + 22 + j * PITCH;
        const fresh = s.kind === 'insert' && k === s.key;
        const moved = s.kind === 'resize';
        const stem = svg('line', { x1: x + cw / 2, y1: y - 6, x2: x + cw / 2, y2: y });
        stem.style.stroke = 'var(--color-muted)';
        const box = svg('rect', { x: x + 1, y, width: cw - 2, height: 15, rx: 3 });
        const color = fresh ? 'var(--color-plot-goal)' : moved ? 'var(--color-plot-rule)' : null;
        box.style.fill = color ?? 'var(--color-figure)';
        box.style.fillOpacity = color ? (fresh ? '0.18' : '0.22') : '1';
        box.style.stroke = color ?? 'var(--color-ink)';
        box.style.strokeWidth = color ? '1.4' : '1';
        const text = svg('text', { x: x + cw / 2, y: y + 11, 'text-anchor': 'middle' }, String(k));
        text.style.fill = 'var(--color-ink)';
        text.style.fontSize = '9.5px';
        if (fresh) text.style.fontWeight = '700';
        layer.append(stem, box, text);
      });
    }
    const longest = Math.max(...s.table.map((c) => c.length));
    valueN.textContent = `${s.n} / ${s.m}`;
    valueAlpha.textContent = (s.n / s.m).toFixed(2);
    valueLongest.textContent = String(longest);
    valueWork.textContent = s.n ? (s.work / s.n).toFixed(2) : '–';
    const last = at === states.length - 1;
    figure.classList.toggle('is-best', last);
    step.disabled = last;
    let text;
    if (s.kind === 'start') text = `Sixteen keys, all multiples of 8, will be inserted. Press Play or Step. The table doubles before an insert that finds n = m, so α never passes 1.`;
    else if (s.kind === 'resize') text = `Resize: ${s.alloc} new buckets are allocated and all ${s.moved} keys are moved, ${s.alloc + s.moved} units of work. Work so far: ${s.work} for ${s.n} inserts.`;
    else if (last) text = `All ${s.n} keys are in. Total work ${s.work}, so ${(s.work / s.n).toFixed(2)} per insert, under the bound 7. ${kind === 'universal' ? `The longest chain has ${longest} keys.` : `x mod m sees only the low bits, which are the same for all these keys: the longest chain has ${longest} keys.`}`;
    else text = `Insert ${s.key} into bucket ${s.slot}: 1 unit of work. Its chain now has ${s.table[s.slot].length} key${s.table[s.slot].length === 1 ? '' : 's'}.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function advance() {
    if (at < runs[kind].length - 1) at += 1;
    draw();
  }
  function tick() {
    if (!figure.isConnected) return stop();
    advance();
    if (at < runs[kind].length - 1) timer = setTimeout(tick, runs[kind][at].kind === 'resize' ? 1300 : 700);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (at === runs[kind].length - 1) {
      at = 0;
      draw();
    }
    if (reduce) {
      // Without motion: the end state at once.
      at = runs[kind].length - 1;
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
    at = 0;
    draw();
  });
  for (const [name, button] of Object.entries(choices)) {
    button.addEventListener('click', () => {
      stop();
      kind = name;
      at = 0;
      for (const [other, b] of Object.entries(choices)) b.setAttribute('aria-pressed', String(other === name));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="chaining"]')) mount(img);
