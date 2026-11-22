// The moving version of birthday.svg.
//
// A generic collision search on an 8-bit hash: the messages "file r-1",
// "file r-2", ... are hashed with SHA-256 and cut to their first byte, one of
// N = 256 IDs, and each ID lights its cell, until a cell is hit twice. Beside the
// grid (under it on a narrow screen), the exact probability of a collision among
// n messages, with the upper bound n(n−1)/2N (capped at 1) and the lower bound
// 1 − exp(−n(n−1)/2N), which lies almost on the exact curve; a dot follows n.
// "New run" starts fresh messages (r + 1); the tally keeps where each run's first
// collision came. Run 1 is the plain picture, drawn by
// tools/figures/cryptographic-hash-functions.py. Nothing moves until the reader asks.
const NS = 'http://www.w3.org/2000/svg';
const N = 256;
const NMAX = 64;
const HALF = 20; // the first n with P(collision) >= 1/2 for N = 256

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

// SHA-256 (FIPS 180-4) of a short string, as hex.
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const bits = bytes.length * 8;
  const total = Math.ceil((bytes.length + 9) / 64) * 64;
  const m = new Uint8Array(total);
  m.set(bytes);
  m[bytes.length] = 0x80;
  const view = new DataView(m.buffer);
  view.setUint32(total - 8, Math.floor(bits / 2 ** 32));
  view.setUint32(total - 4, bits >>> 0);
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let t = 0; t < 16; t += 1) w[t] = view.getUint32(off + 4 * t);
    for (let t = 16; t < 64; t += 1) {
      const s0 = rot(w[t - 15], 7) ^ rot(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rot(w[t - 2], 17) ^ rot(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let t = 0; t < 64; t += 1) {
      const t1 = (k + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) >>> 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      k = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, k].forEach((v, i) => { h[i] = (h[i] + v) >>> 0; });
  }
  return h.map((v) => v.toString(16).padStart(8, '0')).join('');
}

function exact(n) {
  let keep = 1;
  for (let i = 0; i < n; i += 1) keep *= 1 - i / N;
  return 1 - keep;
}
const upper = (n) => Math.min(1, (n * (n - 1)) / (2 * N));
const lower = (n) => 1 - Math.exp((-n * (n - 1)) / (2 * N));

// Two layouts: grid and plot side by side, or (narrow screens) the plot under the grid.
const LAYOUTS = {
  wide: { w: 340, h: 296, cs: 12, gx: 12, gy: 72, plot: { x0: 236, y0: 72, x1: 330, y1: 264 } },
  narrow: { w: 340, h: 500, cs: 19, gx: 18, gy: 72, plot: { x0: 40, y0: 392, x1: 326, y1: 466 } },
};

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const narrowQuery = window.matchMedia?.('(max-width: 520px)');
  const figure = html('figure', 'live');
  const view = svg('svg', { role: 'img', 'aria-label': 'A grid of 256 cells, one per 8-bit ID. Messages are hashed one at a time and light the cell of their ID, until one cell is hit twice. Beside it, the probability of a collision against the number of messages.' });
  figure.append(view);
  let parts = null;

  function build() {
    const L = narrowQuery?.matches ? LAYOUTS.narrow : LAYOUTS.wide;
    view.replaceChildren();
    view.setAttribute('viewBox', `0 0 ${L.w} ${L.h}`);
    view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, '8-bit IDs: the first byte of SHA-256'));
    const line = view.appendChild(svg('text', { x: 12, y: 40 }));
    line.style.fontFamily = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
    line.style.fontSize = '11px';
    line.style.fill = 'var(--color-ink)';
    const note = view.appendChild(svg('text', { x: 12, y: 58 }));
    note.style.fontSize = '11px';
    const cells = [];
    for (let v = 0; v < N; v += 1) {
      const cell = svg('rect', { x: L.gx + (v % 16) * L.cs + 0.5, y: L.gy + Math.floor(v / 16) * L.cs + 0.5, width: L.cs - 1, height: L.cs - 1, rx: 1.5 });
      cell.style.strokeWidth = '0.8';
      view.append(cell);
      cells.push(cell);
    }
    const Pl = L.plot;
    const X = (n) => Pl.x0 + (n / NMAX) * (Pl.x1 - Pl.x0);
    const Y = (p) => Pl.y1 - p * (Pl.y1 - Pl.y0);
    const frame = svg('rect', { x: Pl.x0, y: Pl.y0, width: Pl.x1 - Pl.x0, height: Pl.y1 - Pl.y0 });
    frame.style.fill = 'var(--color-figure)';
    frame.style.stroke = 'var(--color-rule)';
    view.append(frame, svg('line', { x1: Pl.x0, y1: Y(0.5), x2: Pl.x1, y2: Y(0.5), class: 'live-level' }));
    const half = svg('line', { x1: X(HALF), y1: Y(0), x2: X(HALF), y2: Y(0.5), class: 'live-level' });
    half.style.strokeDasharray = '3 3';
    view.append(half);
    const path = (f) => Array.from({ length: NMAX + 1 }, (_, n) => `${n ? 'L' : 'M'}${X(n).toFixed(1)} ${Y(f(n)).toFixed(1)}`).join('');
    view.append(
      svg('path', { d: path(upper), class: 'live-stroke live-rule live-thin' }),
      svg('path', { d: path(exact), class: 'live-stroke live-goal live-curve' }),
      svg('path', { d: path(lower), class: 'live-stroke live-ink live-thin live-dash' }),
    );
    for (const [t, label] of [[0, '0'], [0.5, '½'], [1, '1']]) view.append(svg('text', { x: Pl.x0 - 4, y: Y(t) + 4, 'text-anchor': 'end' }, label));
    for (const t of [0, HALF, 64]) view.append(svg('text', { x: X(t), y: Pl.y1 + 13, 'text-anchor': 'middle' }, String(t)));
    view.append(svg('text', { x: (Pl.x0 + Pl.x1) / 2, y: Pl.y1 + 26, 'text-anchor': 'middle' }, 'messages n'));
    const dot = view.appendChild(svg('circle', { r: 3.5, class: 'live-dot' }));
    parts = { line, note, cells, dot, X, Y };
  }

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-goal', 'exact P(collision)'], ['live-rule', 'upper bound, capped at 1'], ['live-ink live-dash', 'lower bound, almost on the exact curve']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  const fresh = html('button', null, 'New run');
  for (const button of [play, step, reset, fresh]) button.type = 'button';
  controls.append(play, step, reset, fresh);

  const stats = html('dl', 'live-stats');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueN = stat('messages n');
  const valueP = stat('P(collision)');
  const valueRuns = stat('runs, mean n');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, controls, stats, say);

  let run = 1;
  let seen = new Map(); // ID -> message number
  let order = [];
  let hit = null;
  const tally = new Map(); // run -> message number of its first collision
  let timer = 0;

  function draw() {
    const { line, note, cells, dot, X, Y } = parts;
    const n = order.length;
    for (let v = 0; v < N; v += 1) {
      const cell = cells[v];
      const twice = hit && hit.id === v;
      const once = seen.has(v);
      cell.style.fill = twice ? 'var(--color-plot-rule)' : once ? 'var(--color-plot-goal)' : 'var(--color-figure)';
      cell.style.fillOpacity = twice || once ? '0.85' : '1';
      cell.style.stroke = twice ? 'var(--color-plot-rule)' : once ? 'var(--color-plot-goal)' : 'var(--color-rule)';
    }
    if (n) {
      const { msg, hex } = order[n - 1];
      line.replaceChildren(document.createTextNode(`SHA-256("${msg}") = `));
      const head = svg('tspan', {}, hex.slice(0, 2));
      head.style.fontWeight = '700';
      head.style.fill = hit ? 'var(--color-plot-rule)' : 'var(--color-plot-goal)';
      line.append(head, document.createTextNode(`${hex.slice(2, 10)}…`));
    } else line.textContent = `Messages "file ${run}-1", "file ${run}-2", …`;
    note.textContent = hit ? `collision: “${order[hit.first - 1].msg}” and “${order[n - 1].msg}” both start with ${order[n - 1].hex.slice(0, 2)}` : n ? `${seen.size} different IDs so far` : 'Each message lights the cell of its first byte.';
    note.style.fill = hit ? 'var(--color-plot-rule)' : 'var(--color-muted)';
    const shown = Math.min(n, NMAX);
    dot.setAttribute('cx', X(shown).toFixed(1));
    dot.setAttribute('cy', Y(exact(shown)).toFixed(1));
    dot.style.fill = hit ? 'var(--color-plot-rule)' : 'var(--color-figure)';
    valueN.textContent = String(n);
    valueP.textContent = exact(n).toFixed(2);
    const runs = [...tally.values()];
    valueRuns.textContent = runs.length ? `${runs.length}, ${(runs.reduce((s, t) => s + t, 0) / runs.length).toFixed(1)}` : '–';
    figure.classList.toggle('is-best', Boolean(hit));
    step.disabled = Boolean(hit);
    const text = hit
      ? `Two of ${n} messages share an ID, although there are ${N} IDs. The chance of that by n = ${n} was ${exact(n).toFixed(2)}, between the bounds ${lower(n).toFixed(2)} and ${upper(n).toFixed(2)}. On average the first collision comes at message 20.7. Press Play or New run for fresh messages.`
      : n
        ? `${n} message${n === 1 ? '' : 's'}, ${n * (n - 1) / 2} pair${n * (n - 1) / 2 === 1 ? '' : 's'}, each equal with chance 1/256. P(collision by now) = ${exact(n).toFixed(3)}${n >= HALF ? ', past ½' : ''}.`
        : 'Press Play or Step to hash messages until two land on the same ID. The chance passes ½ at n = 20, the dashed mark on the plot.';
    if (say.textContent !== text) say.textContent = text;
  }

  function advance() {
    if (hit) return;
    const i = order.length + 1;
    const msg = `file ${run}-${i}`;
    const hex = sha256(msg);
    const id = parseInt(hex.slice(0, 2), 16);
    order.push({ msg, hex });
    if (seen.has(id)) {
      hit = { id, first: seen.get(id) };
      tally.set(run, i);
    } else seen.set(id, i);
    draw();
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    advance();
    if (!hit) timer = setTimeout(tick, 450);
    else stop();
  }
  function clear() {
    seen = new Map();
    order = [];
    hit = null;
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (hit) {
      // A finished run: start a new one.
      run += 1;
      clear();
    }
    if (reduce) {
      // Without motion: the whole run at once.
      while (!hit) advance();
      return;
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, 300);
  });
  step.addEventListener('click', () => {
    stop();
    advance();
  });
  reset.addEventListener('click', () => {
    // Back to the start of the same run; a run that ends again counts once.
    stop();
    clear();
    draw();
  });
  fresh.addEventListener('click', () => {
    stop();
    run += 1;
    clear();
    draw();
  });
  narrowQuery?.addEventListener?.('change', () => {
    build();
    draw();
  });

  build();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="birthday"]')) mount(img);
