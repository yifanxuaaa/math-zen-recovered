// The movable version of merge.svg: "Listing a directory: an ordered merge in windows".
//
// `ls /` inside one call that has made the story's four changes in one script (as in
// chapter 2): the Base's names of / and the Notebook's rows for /, each sorted by name,
// zip into one list. The smaller head goes next; where both lists hold the same name the
// Notebook's row wins, and a whiteout (the sticker) hides the name instead of listing it.
// Every name taken, listed or hidden, is a visited key. A window holds what one seek and
// one Base page fetch; it ends after its keys (4 here so it can be followed; LayerFS's
// window, PAGE_ROWS, is 1,024) and remembers only the last visited name, after which the
// next window seeks again. This script runs the merge itself, as LayerFS 2.0 does it
// (layerfs-workspace/src/operations/namespace/list.rs, list_from_window, at 8676948f10),
// with one local list where a running commit would add the sealed page as a third.
// The strip compares what `ls /` reads at call 130 of chapter 1's story: overlayfs reads
// / in all 129 layers and keeps the whole merge while the directory is open
// (fs/overlayfs/readdir.c); LayerFS reads one Notebook and the Base, a window at a time.
//
// Colours, shared by the six Overlay chapters: Base = muted on the surface colour; orange
// = a Notebook row; a dashed muted box with a small x = a whiteout; the window (what is
// held) in the Overlay tone; red = overlayfs. Serials match chapter 2's (illustrative).
//
// Nothing moves until Play or Step is pressed; Play pauses and resumes. While playing,
// each step stays up about 60 ms per character of its text (at least 4 s). With reduced
// motion each step appears at once. Without JavaScript the plain picture (the listing
// finished) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 344;
const dwell = (text) => Math.max(4000, 60 * text.length);
const ease = (q) => 1 - (1 - q) ** 3;
const clamp = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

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
const mix = (c, p) => `color-mix(in oklab, ${c} ${p}%, var(--color-figure))`;
const ORANGE = 'var(--color-plot-orange)';
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';
const SURFACE = 'var(--color-surface)';
const FIGURE = 'var(--color-figure)';

// the two sorted lists (ASCII names, so string order is byte order); null = whiteout
const BASE = [['.gitignore', '3'], ['Cargo.toml', '4'], ['README.md', '7'], ['build/', '8'], ['docs/', '5'], ['src/', '2'], ['tests/', '6']];
const NOTE = [['build/', null], ['lib/', '2'], ['notes.md', '70,002'], ['src/', null]];
const WINDOW = 4;
const LAYERS_AT_130 = 129;

// ---------- the merge, as list_from_window does it ----------
function merge() {
  const keys = [];    // { name, b (Base index or -1), n (Notebook index or -1), listed, from, win }
  const windows = []; // { after, b0, n0, first, last }
  let b = 0;
  let n = 0;
  let after = null;
  while (b < BASE.length || n < NOTE.length) {
    const w = { after, b0: b, n0: n, first: keys.length };
    const page = BASE.slice(b, b + WINDOW);
    const more = b + WINDOW < BASE.length;
    const rows = NOTE.slice(n, n + WINDOW);
    let pb = 0;
    let pn = 0;
    let visited = 0;
    while (visited < WINDOW) {
      if (pb === page.length && more) break;
      const heads = [page[pb]?.[0], rows[pn]?.[0]].filter((x) => x != null);
      if (!heads.length) break;
      const name = heads.sort()[0];
      const k = { name, b: -1, n: -1, win: windows.length };
      if (page[pb]?.[0] === name) { k.b = b + pb; pb += 1; }
      if (rows[pn]?.[0] === name) { k.n = n + pn; pn += 1; }
      const serial = k.n >= 0 ? NOTE[k.n][1] : BASE[k.b][1];
      k.listed = serial != null;
      k.from = k.n >= 0 ? 'note' : 'base';
      k.serial = serial;
      keys.push(k);
      visited += 1;
      after = name;
    }
    b += pb;
    n += pn;
    w.last = keys.length;
    windows.push(w);
  }
  return { keys, windows };
}
const { keys: KEYS, windows: WINS } = merge();

// a step: the window it shows, the keys done when it ends, whether it opens with a fetch
const STATES = [
  { win: -1, to: 0, stats: ['—', '0', '0', '0'],
    say: 'ls / zips two sorted lists into one: the Base’s names of / and this call’s Notebook rows for /, two of them stickers. Press Play.' },
  { win: 0, to: 0, fetch: true, anim: true,
    say: 'Window 1: one seek fetches up to 4 Notebook rows, and the Base hands over a page of up to 4 names. Only these are held in memory.' },
  { win: 0, to: 3, anim: true,
    say: 'Take the smaller head each time. .gitignore, Cargo.toml and README.md are only in the Base, so they go straight through to ls.' },
  { win: 0, to: 4, anim: true,
    say: 'Both lists have build/ next. The Notebook’s row wins, and it is a sticker, so build/ is hidden. That is 4 keys: the window ends.' },
  { win: 1, to: 6, fetch: true, anim: true,
    say: 'Window 2 seeks again, after build/. docs/ comes from the Base; lib/ only from the Notebook, a row pointing at serial 2: listed.' },
  { win: 1, to: 8, anim: true,
    say: 'notes.md is new, a Notebook row. Then src/: its sticker hides the Base’s src/. Four keys again; the window remembers “after src/”.' },
  { win: 2, to: 9, fetch: true, anim: true,
    say: 'Window 3: tests/, from the Base, and both lists are used up. 7 names printed, 9 keys visited, 3 windows, nothing kept between them.' },
  { win: 2, to: 9, end: true,
    say: 'LayerFS holds at most 1,024 names per list, whatever the directory’s size. overlayfs reads / in all 129 layers at call 130, and keeps the merge.' },
];

// geometry (merge.svg uses the same numbers)
const COL = { base: 6, out: 120, note: 234, w: 100 };
const TAG = { h: 18, gap: 22, y0: 70 };
const slot = (k) => TAG.y0 + k * TAG.gap;
const STRIP = 270;

// ---------- drawing ----------
const T = (stage, x, y, text, style, anchor = 'start') => {
  const node = svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; fill: ${MUTED}; ${style ?? ''}` }, text);
  stage.append(node);
  return node;
};
const R = (stage, x, y, w, h, style, rx = 3) => stage.append(svg('rect', { x, y, width: w, height: h, rx, style }));

function tag(stage, x, y, item, look, opacity = 1, hot = false) {
  const g = svg('g', { opacity });
  const [name, serial] = item;
  if (look === 'white') {
    R(g, x, y, COL.w, TAG.h, `fill: ${FIGURE}; stroke: ${hot ? INK : MUTED}; stroke-width: ${hot ? 2.2 : 1.4}; stroke-dasharray: 4 3`, 3);
    const cx = x + COL.w - 10;
    const cy = y + TAG.h / 2;
    g.append(svg('path', { d: `M${cx - 3.5} ${cy - 3.5}L${cx + 3.5} ${cy + 3.5}M${cx + 3.5} ${cy - 3.5}L${cx - 3.5} ${cy + 3.5}`, style: `stroke: ${MUTED}; stroke-width: 1.4; fill: none` }));
    T(g, x + 6, y + 13, name, `fill: ${MUTED}`);
  } else {
    const fill = look === 'note' ? mix(ORANGE, 22) : SURFACE;
    const stroke = hot ? INK : look === 'note' ? ORANGE : MUTED;
    R(g, x, y, COL.w, TAG.h, `fill: ${fill}; stroke: ${stroke}; stroke-width: ${hot ? 2.2 : look === 'note' ? 1.4 : 1}`, 3);
    T(g, x + 5, y + 13, name, `fill: ${INK}`);
    T(g, x + COL.w - 5, y + 13, serial, '', 'end');
  }
  stage.append(g);
}

// where everything is after `done` keys, while key `moving` (if any) is at progress p
function frame(stage, s, q, prevTo) {
  stage.replaceChildren();
  T(stage, 6, 16, 'ls / inside one call', `font-size: 12px; font-weight: 700; fill: ${INK}`);
  T(stage, W - 6, 16, `window: ${WINDOW} keys here, 1,024 in LayerFS`, '', 'end');
  T(stage, COL.base, 40, 'Base', `font-size: 11.5px; font-weight: 700; fill: ${MUTED}`);
  T(stage, COL.base, 53, 'names of /');
  T(stage, COL.out, 40, 'ls prints', `font-size: 11.5px; font-weight: 700; fill: ${INK}`);
  T(stage, COL.note, 40, 'Notebook', `font-size: 11.5px; font-weight: 700; fill: ${ORANGE}`);
  T(stage, COL.note, 53, 'rows of /');

  const moving = KEYS.slice(prevTo, s.to);
  const fetchShare = s.fetch ? 0.3 : 0;
  const fetchP = s.fetch ? clamp(q / Math.max(fetchShare, 1e-9)) : 1;
  const span = moving.length ? (1 - fetchShare) / moving.length : 0;
  const progress = (j) => clamp((q - fetchShare - j * span) / span);   // j-th moving key

  // what each key has done by now: 1 = taken
  const taken = (i) => (i < prevTo ? 1 : i < s.to ? progress(i - prevTo) : 0);
  const baseTaken = (i) => { const k = KEYS.find((x) => x.b === i); return k ? taken(KEYS.indexOf(k)) : 0; };
  const noteTaken = (i) => { const k = KEYS.find((x) => x.n === i); return k ? taken(KEYS.indexOf(k)) : 0; };
  // smooth slot of item i: items above it that are (partly) taken pull it up
  const offset = (i, takenOf) => { let o = 0; for (let j = 0; j < i; j += 1) o += ease(clamp((takenOf(j) - 0.5) * 2)); return o; };

  // the window: what is held
  const w = s.win >= 0 ? WINS[s.win] : null;
  const held = (list, i) => {
    if (!w || s.end) return false;
    const start = list === 'base' ? w.b0 : w.n0;
    return i >= start && i < start + WINDOW;
  };
  const listDone = s.to >= KEYS.length && s.win === WINS.length - 1;
  for (const [list, items, x, takenOf] of [['base', BASE, COL.base, baseTaken], ['note', NOTE, COL.note, noteTaken]]) {
    // the bracket around the held part of the list
    if (w && !s.end && !listDone) {
      const start = list === 'base' ? w.b0 : w.n0;
      const count = Math.min(WINDOW, items.length - start);
      if (count > 0) {
        const top = slot(start - offset(start, takenOf)) - 5;
        const a = s.fetch ? fetchP : 1;
        R(stage, x - 3, top, COL.w + 6, (count * TAG.gap + 6) * a, `fill: ${TONE_SOFT}; stroke: ${TONE}; stroke-width: 1.4; opacity: ${a}`, 5);
      }
    }
    items.forEach((item, i) => {
      const t = takenOf(i);
      if (t >= 1 && s.end) {
        // what was merged, faded, for reference
        tag(stage, x, slot(i), item, item[1] == null ? 'white' : list === 'note' ? 'note' : 'base', 0.28);
        return;
      }
      if (t >= 1) return;
      const y = slot(i - offset(i, takenOf));
      const look = item[1] == null ? 'white' : list === 'note' ? 'note' : 'base';
      const k = KEYS.find((x) => (list === 'base' ? x.b : x.n) === i);
      const isMoving = t > 0;
      if (isMoving && k.listed && (list === 'note' || k.n < 0)) {
        // a listed name flies to the output column
        const outIndex = KEYS.slice(0, KEYS.indexOf(k)).filter((x) => x.listed).length;
        const e = ease(t);
        tag(stage, lerp(x, COL.out, e), lerp(y, slot(outIndex), e), item, look, 1, true);
        return;
      }
      if (isMoving && !k.listed) {
        // the sticker slides over the Base's name, and both fade
        const fade = 1 - clamp((t - 0.55) / 0.45);
        if (list === 'note') {
          const e = ease(clamp(t / 0.55));
          tag(stage, lerp(COL.note, COL.base + 6, e), lerp(y, slot(KEYS.find((x) => x === k).b - offset(k.b, baseTaken)) - 3, e), item, look, fade, true);
        } else {
          tag(stage, x, y, item, look, fade, true);
        }
        return;
      }
      const isHeld = held(list, i);
      tag(stage, x, y, item, look, isHeld || (!w && !listDone) ? 1 : 0.35);
    });
  }
  // keys hidden earlier leave a small note in the middle while the step is up
  for (let i = prevTo; i < s.to; i += 1) {
    const k = KEYS[i];
    const t = taken(i);
    if (!k.listed && t > 0.5) {
      const y = slot(KEYS.slice(0, i).filter((x) => x.listed).length);
      T(stage, COL.out + COL.w / 2, y + 13, `${k.name}: hidden`, `fill: ${MUTED}; font-style: italic; opacity: ${clamp((t - 0.5) * 3)}`, 'middle');
    }
  }
  // the output column
  const doneKeys = KEYS.filter((_, i) => taken(i) >= 1 && KEYS[i].listed);
  doneKeys.forEach((k, j) => tag(stage, COL.out, slot(j), [k.name.replace(/\/$/, '/'), k.serial], k.from));
  // the resume point
  const winEnds = w && taken(w.last - 1) >= 1;
  let resume = 'start';
  if (w) resume = winEnds ? (w.last >= KEYS.length ? 'no more names' : `after ${KEYS[w.last - 1].name}`) : (w.after ? `after ${w.after}` : 'start');
  if (s.end) resume = 'no more names';
  T(stage, COL.out, slot(7) + 10, s.end ? '3 windows, 9 keys' : w ? `window ${s.win + 1}` : '', `font-weight: 700; fill: ${TONE}`);
  T(stage, COL.out, slot(7) + 24, s.end ? 'nothing kept between' : w ? (resume === 'no more names' ? 'done: no more names' : `resume: ${resume}`) : '', `fill: ${TONE}`);

  // the strip: what ls / reads at call 130
  const g = svg('g', { opacity: s.end ? 1 : 0.4 });
  g.append(svg('line', { x1: 6, y1: STRIP - 14, x2: W - 6, y2: STRIP - 14, style: `stroke: ${RULE}; stroke-width: 1` }));
  T(g, 6, STRIP + 2, 'Copies of / that ls / reads, at call 130', `font-size: 11.5px; font-weight: 600; fill: ${INK}`);
  T(g, 6, STRIP + 22, 'overlayfs', `font-weight: 600; fill: ${RED}`);
  const bx = 92;
  const bw = 200;
  const u = bw / LAYERS_AT_130;
  let d = '';
  for (let k = 0; k < LAYERS_AT_130; k += 1) d += `M${(bx + k * u).toFixed(2)} ${STRIP + 12}h${Math.max(0.6, u - 0.45).toFixed(2)}v11h-${Math.max(0.6, u - 0.45).toFixed(2)}z`;
  g.append(svg('path', { d, style: `fill: ${RED}; stroke: none` }));
  T(g, bx + bw + 5, STRIP + 22, String(LAYERS_AT_130), `font-weight: 600; fill: ${RED}`);
  T(g, 6, STRIP + 40, 'LayerFS', `font-weight: 600; fill: ${TONE}`);
  R(g, bx, STRIP + 30, 3.4, 11, `fill: ${ORANGE}; stroke: none`, 0);
  R(g, bx + 5, STRIP + 30, 3.4, 11, `fill: ${MUTED}; stroke: none`, 0);
  T(g, bx + 14, STRIP + 40, '2: the Notebook and the Base', `font-weight: 600; fill: ${TONE}`);
  T(g, 6, STRIP + 60, 'held in memory: overlayfs, every name; LayerFS, ≤ 1,024 a list', '');
  stage.append(g);
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'ls / as two sorted lists zipping together: the Base’s names of / and the Notebook’s rows, in windows of 4 keys here (1,024 in LayerFS); stickers hide build/ and src/, and 7 names are printed after 9 keys and 3 windows.' });
  const stage = svg('g');
  view.append(stage);

  const key = html('ul', 'live-key');
  for (const [look, text] of [['base', 'Base name'], ['row', 'Notebook row'], ['white', 'whiteout ×, a sticker'], ['held', 'held: one window']]) {
    const item = html('li');
    const swatch = html('i');
    swatch.style.cssText = {
      base: `height: 9px; border: 1.2px solid ${MUTED}; background: ${SURFACE}`,
      row: `height: 9px; border: 1.4px solid ${ORANGE}; background: ${mix(ORANGE, 22)}`,
      white: `height: 9px; border: 1.4px dashed ${MUTED}; background: ${FIGURE}`,
      held: `height: 9px; border: 1.4px solid ${TONE}; background: ${TONE_SOFT}`,
    }[look];
    item.append(swatch, text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sWin = stat('Window');
  const sKeys = stat('Keys visited');
  const sListed = stat('Names printed');
  const sHeld = stat('Names held now');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let playing = false;
  let timer = 0;
  let raf = 0;
  const length = (s, prevTo) => 700 * (s.to - prevTo) + (s.fetch ? 900 : 0) + 300;
  const prevOf = (i) => (i > 0 ? STATES[i - 1].to : 0);

  function paint(q) {
    const s = STATES[at];
    const prevTo = prevOf(at);
    frame(stage, s, q, prevTo);
    const done = q >= 1 ? s.to : prevTo;
    const w = s.win >= 0 ? WINS[s.win] : null;
    sWin.textContent = w ? `${s.win + 1} of ${WINS.length}` : '—';
    sKeys.textContent = String(done);
    sListed.textContent = String(KEYS.slice(0, done).filter((k) => k.listed).length);
    sHeld.textContent = w && !s.end ? String(Math.min(WINDOW, BASE.length - w.b0) + Math.min(WINDOW, NOTE.length - w.n0)) : '0';
  }
  function show() {
    const s = STATES[at];
    if (say.textContent !== s.say) say.textContent = s.say;
    step.disabled = at >= STATES.length - 1;
  }
  function animate() {
    cancelAnimationFrame(raf);
    const s = STATES[at];
    if (still.matches || !s.anim) { paint(1); return; }
    const start = performance.now();
    const total = length(s, prevOf(at));
    const tick = (now) => {
      if (!figure.isConnected) return;
      const q = Math.min(1, (now - start) / total);
      paint(q);
      if (q < 1) raf = requestAnimationFrame(tick);
    };
    paint(0);
    raf = requestAnimationFrame(tick);
  }
  function advance() {
    if (at >= STATES.length - 1) return false;
    at += 1;
    show();
    animate();
    return true;
  }
  function stop() { playing = false; clearTimeout(timer); play.textContent = 'Play'; }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance() || at >= STATES.length - 1) { stop(); show(); return; }
    timer = setTimeout(next, dwell(STATES[at].say));
  }
  function restart() { stop(); cancelAnimationFrame(raf); at = 0; show(); paint(1); }

  step.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (at >= STATES.length - 1) { cancelAnimationFrame(raf); at = 0; show(); paint(1); }
    playing = true;
    play.textContent = 'Pause';
    timer = setTimeout(next, at === 0 ? 300 : dwell(STATES[at].say));
  });
  reset.addEventListener('click', restart);

  show();
  paint(1);
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="merge"]')) mount(img);
