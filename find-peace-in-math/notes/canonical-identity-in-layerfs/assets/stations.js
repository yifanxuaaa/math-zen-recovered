// The moving version of stations.svg.
//
// Four parts of LayerFS pass one name between them, one message per step, shown as a
// speech bubble at the part that speaks. A 2,144-byte file is saved: the Namer computes
// its label from the canonical bytes and asks the Index whether it is known; it is not,
// so the Packs keep a record (raw, compressed, or as changes against an older version).
// Only when the save is published, at its end, does the Index record the name and its
// place. Later the Reader, given the label by the file's row (or, for a chunk, by the
// File tree of the bigger file), asks the Index where it
// lives, fetches the records from the Packs, rebuilds the bytes and checks the label.
// Choices: how the record is kept, whether the bytes are filed as a whole file or as a
// chunk of a bigger file, and whether one byte of the stored record is damaged. Every
// label, size and damage outcome below was printed by
// tools/figures/canonical-identity-in-layerfs.py (real BLAKE3, zstd level 3 frames); the
// pack and record numbers are made up.
//
// Colours, shared by the three LayerFS storage pages: amber = the part that speaks;
// a dashed dark outline = the part spoken to (a solid one means a read); blue = stored as
// changes; orange = stored on its own; red = a fault only, here a refused read. Nothing moves until Play or Step is pressed; each step stays up
// about 60 ms per character of its caption (at least 3 s); with reduced motion nothing
// fades.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 322;
const TOP = 26;      // first row
const RH = 74;       // row height
const BX = 14;       // station box
const BW = 74;
const BH = 44;
const TX = 100;      // bubbles and notes
const TW = W - TX;
const CHARS = 34;    // characters per line at 12px in TW
const AMBER_SOFT = 'var(--color-generative-soft)';
const AMBER_INK = 'var(--color-generative-ink)';
const BLUE = '#3275b4';
const ORANGE = '#c4872f';
const RED = 'var(--color-plot-red)';
const STATIONS = ['Namer', 'Index', 'Packs', 'Reader'];
const NAMER = 0;
const INDEX = 1;
const PACKS = 2;
const READER = 3;

const KINDS = {
  whole: { label: 'whole file', canonical: 2167, marker: 10, id: '92c94fcb', base: 'cec1d99a', sizes: { raw: 2145, compressed: 260, changes: 75 }, damagedHash: '9886485c' },
  chunk: { label: 'chunk', canonical: 2165, marker: 8, id: '15790292', base: '4152816f', sizes: { raw: 2149, compressed: 264, changes: 79 }, damagedHash: '5c896a08' },
};
const BOXES = { raw: 'kept raw', compressed: 'kept compressed', changes: 'kept as changes' };
const fmt = (n) => n.toLocaleString('en-US');
const TAG = 18; // the fixed tag "layerfs/object/v2\0", hashed in front of the canonical bytes
const dwell = (text) => Math.max(3000, 60 * text.length);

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
function wrap(text, max) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur && (cur + ' ' + word).length > max) lines.push(word);
    else lines[lines.length - 1] = cur ? `${cur} ${word}` : word;
  }
  return lines;
}

// The story. Each step: who speaks (from), to whom (to, or null), the bubble, the notes
// each station keeps afterwards (lines, with a colour), and the caption.
function story(s) {
  const k = KINDS[s.kind];
  const size = k.sizes[s.box];
  const bad = s.damage;
  const changes = s.box === 'changes';
  const recColour = changes ? BLUE : ORANGE;
  const kept = changes ? `changes against ${k.base}` : BOXES[s.box];
  const intro = s.kind === 'chunk'
    ? 'Imagine these 2,144 bytes of plan.md as a chunk of a bigger file (real chunks are 8 to 32 KiB; a file this small would be kept whole). An older version, one line different, was saved before. Press Step to follow its name.'
    : 'A 2,144-byte file, plan.md, is being saved; an older version, one line different, was saved before. Press Step to follow its name.';
  const fetched = changes ? `record 7 (${fmt(size)} B) and the record of its base ${k.base}` : `record 7 (${fmt(size)} B)`;
  let result;
  let why;
  if (!bad) {
    result = changes
      ? `Base: rebuilt, hash ${k.base} ✓. Apply the changes, put header and marker back: ${fmt(k.canonical)} B, hash ${k.id} ✓ matches.`
      : `${s.box === 'raw' ? 'Put' : 'Unpack, put'} header and marker back: ${fmt(k.canonical)} B, hash ${k.id} ✓ matches.`;
    why = `The Reader ${changes ? `rebuilds the base first and checks its label, then applies the changes, ` : s.box === 'compressed' ? 'unpacks the record, ' : ''}puts the 13-byte header and the ${k.marker}-byte kind marker back and hashes them after the fixed tag: ${k.id}, the very label it asked for. Only now are the bytes handed out. The box never mattered to the label.`;
  } else if (s.box === 'raw') {
    result = `Header and marker back: ${fmt(k.canonical)} B, hash ${k.damagedHash} ≠ ${k.id} ✗ refused, no bytes out.`;
    why = `One flipped byte, and the rebuilt bytes hash to ${k.damagedHash}, not ${k.id}. The Reader refuses the read: damage can stop a read, but it can never hand out wrong bytes.`;
  } else if (s.box === 'compressed') {
    result = 'Record 7 fails its own checksum while unpacking ✗ refused, no bytes out.';
    why = 'One flipped byte, and the compressed record no longer unpacks: its own checksum fails before the label is even computed. The Reader refuses the read; wrong bytes are never handed out.';
  } else {
    result = `Base: rebuilt, hash ${k.base} ✓. Record 7 no longer unpacks ✗ refused, no bytes out.`;
    why = `The base is intact and checks out as ${k.base}, but record 7, the changes, has the flipped byte and no longer unpacks. The Reader refuses the read; wrong bytes are never handed out.`;
  }
  return [
    { from: null, to: null, notes: {}, say: intro },
    { from: NAMER, to: INDEX, bubble: `Label ${k.id}. Do you know it?`,
      notes: { [NAMER]: [[`label ${k.id}`, null], [`(${TAG} + ${fmt(k.canonical)} = ${fmt(TAG + k.canonical)} B hashed)`, null]] },
      say: `The Namer writes the bytes out with a 13-byte header and a ${k.marker}-byte kind marker in front (it says “${k.label}”), ${fmt(k.canonical)} bytes, and hashes them after the ${TAG}-byte fixed tag: ${fmt(TAG + k.canonical)} bytes give the label ${k.id}. It asks the Index whether that name is already stored. The same bytes filed the same way always get this label.` },
    { from: INDEX, to: NAMER, bubble: 'No, and it is not earlier in this save either. It is new.',
      notes: { [INDEX]: [[`${k.id}: not stored yet`, null]] },
      say: `The Index has never seen ${k.id}, and the save's own batch has no earlier copy, so the piece must be stored. Had the Index known it, the piece would cost 0 bytes and stop here.` },
    { from: PACKS, to: null, bubble: `Record 7 in pack 3: ${fmt(size)} B, ${kept}. Pack sealed.`,
      notes: { [PACKS]: [[`record 7 in pack 3, ${fmt(size)} B,`, recColour], [kept, recColour]] },
      say: `The Encoder (see CAS, CDC and Delta Encoding Together) chose the box: ${kept}, ${fmt(size)} bytes. The Packs append the record to pack 3 and seal it. The box is not part of the label, so choosing it changed nothing upstream. The Index has not been told yet.` },
    { from: PACKS, to: INDEX, bubble: `Save published: ${k.id} is record 7 in pack 3.`,
      notes: { [INDEX]: [[`${k.id} → pack 3, record 7`, null]] },
      say: `Only when the whole save is published, at its end, does the Index record the new name and where it lives. Its rows are insert-only: the first save to publish a name wins.` },
    { from: READER, to: INDEX, bubble: `Where does ${k.id} live?`,
      notes: { [READER]: [[`asked for ${k.id}`, null]] },
      say: s.kind === 'chunk'
        ? `Later someone opens the bigger file. Its File tree lists its pieces by label, and the Reader got ${k.id} from there; the label is all it knows. It asks the Index where that name lives.`
        : `Later someone opens the file. plan.md is a small whole file, so its row in the table of files names its one piece by label; the Reader got ${k.id} from there, and the label is all it knows. It asks the Index where that name lives.` },
    { from: INDEX, to: READER, bubble: `Pack 3, record 7, ${kept}.`,
      say: `The Index answers with the place and the box${changes ? `: the record holds changes against ${k.base}, so the Reader will need that base too` : ''}.` },
    { from: READER, to: PACKS, bubble: changes ? 'Send record 7, and the record of its base.' : 'Send record 7.',
      say: `The Reader asks the Packs for the record${changes ? 's' : ''}.` },
    { from: PACKS, to: READER, bubble: `Here: ${fetched}.`,
      notes: bad ? { [PACKS]: [[`record 7 in pack 3, ${fmt(size)} B,`, recColour], ['one stored byte flipped', RED]] } : {},
      say: `The Packs hand over bytes but vouch for nothing${bad ? `: this time one stored byte of record 7 has been damaged${changes ? '; the base record is intact' : ''}` : ''}.` },
    { from: READER, to: null, check: true, bubble: result, say: why },
  ];
}

function mount(img) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Four parts of LayerFS, Namer, Index, Packs and Reader, passing one name, one message at a time: the file is named, checked against the Index, stored in a pack, recorded in the Index when the save is published, then located, fetched, rebuilt and checked.' });
  const defs = svg('defs');
  const marker = svg('marker', { id: 'st-head', viewBox: '0 0 8 8', refX: 7, refY: 4, markerUnits: 'userSpaceOnUse', markerWidth: 7, markerHeight: 7, orient: 'auto' });
  marker.append(svg('path', { d: 'M0 0L8 4L0 8Z', style: `fill: ${AMBER_INK}` }));
  defs.append(marker);
  const layer = svg('g');
  view.append(defs, layer);

  const settings = { box: 'changes', kind: 'whole', damage: false };
  const options = html('div', 'live-options');
  const choose = (title, key, values) => {
    const row = html('div', 'live-choice');
    row.append(html('span', null, title));
    const buttons = {};
    for (const [value, label] of values) {
      const b = button(label);
      b.setAttribute('aria-pressed', String(settings[key] === value));
      b.addEventListener('click', () => {
        settings[key] = value;
        for (const [v, other] of Object.entries(buttons)) other.setAttribute('aria-pressed', String(String(settings[key]) === v));
        stop();
        at = Math.min(at, lastStep());
        draw(false);
      });
      buttons[String(value)] = b;
      row.append(b);
    }
    options.append(row);
  };
  choose('Box', 'box', [['raw', 'Raw'], ['compressed', 'Compressed'], ['changes', 'Changes']]);
  choose('Filed as', 'kind', [['whole', 'Whole file'], ['chunk', 'Chunk of a bigger file']]);
  choose('Stored byte', 'damage', [[false, 'Intact'], [true, 'Damaged']]);

  const stats = html('dl', 'live-stats');
  const stat = (name, mono = true) => {
    const row = html('div');
    const value = html('dd');
    value.style.cssText = `${mono ? 'font-family: var(--font-mono); ' : ''}font-size: 0.95rem; line-height: 2; white-space: nowrap`;
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueAsked = stat('label asked');
  const valueGot = stat('label rebuilt');
  const valueRead = stat('read', false);
  const controls = html('div', 'live-controls');
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  controls.append(play, step, reset);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, view, stats, controls, say);

  let at = 0;
  let running = false;
  let timer = 0;

  const text = (x, y, s, style) => {
    const node = svg('text', { x, y, style }, s);
    layer.append(node);
    return node;
  };
  const rowMid = (i) => TOP + i * RH + RH / 2;

  function bubble(i, lines, failed) {
    const m = rowMid(i);
    const h = 8 + 15 * lines.length;
    const y = Math.max(TOP + i * RH + 2, Math.min(m - h / 2, TOP + (i + 1) * RH - h - 2));
    const x0 = TX;
    const edge = failed ? RED : AMBER_INK;
    const g = svg('g');
    const tail = svg('path', { d: `M${x0} ${m - 5}L${BX + BW + 2} ${m}L${x0} ${m + 5}`, style: `fill: var(--color-figure); stroke: ${edge}; stroke-width: 1.2` });
    const box = svg('rect', { x: x0, y, width: TW - 1, height: h, rx: 7, style: `fill: var(--color-figure); stroke: ${edge}; stroke-width: 1.2` });
    const cover = svg('line', { x1: x0, y1: m - 4.2, x2: x0, y2: m + 4.2, style: 'stroke: var(--color-figure); stroke-width: 2.4' });
    g.append(tail, box, cover);
    lines.forEach((l, j) => g.append(svg('text', { x: x0 + 8, y: y + 17 + 15 * j, style: 'font-size: 12px; fill: var(--color-ink)' }, l)));
    layer.append(g);
    if (!reduce.matches) g.animate([{ opacity: 0, transform: 'translateX(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
  }

  function draw(fade) {
    const steps = story(settings);
    const k = KINDS[settings.kind];
    layer.replaceChildren();
    text(0, 14, `plan.md, 2,144 B · ${settings.kind === 'chunk' ? 'as a chunk' : k.label} · ${BOXES[settings.box]}`, 'font-size: 12px; font-weight: 600; fill: var(--color-ink)');
    const notes = {};
    for (const s of steps.slice(0, at + 1)) Object.assign(notes, s.notes ?? {});
    const now = steps[at];
    const failed = Boolean(now.check) && settings.damage;
    STATIONS.forEach((name, i) => {
      const y = TOP + i * RH + (RH - BH) / 2;
      const speaking = now.from === i;
      const spoken = now.to === i;
      const look = speaking
        ? `fill: ${AMBER_SOFT}; stroke: ${AMBER_INK}; stroke-width: 1.8`
        : spoken ? 'fill: var(--color-figure); stroke: var(--color-ink); stroke-width: 1.8; stroke-dasharray: 5 3'
          : 'fill: var(--color-figure); stroke: var(--color-rule); stroke-width: 1.2';
      layer.append(svg('rect', { x: BX, y, width: BW, height: BH, rx: 7, style: look }));
      text(BX + BW / 2, y + BH / 2 + 4, name, `font-size: 12px; font-weight: 600; text-anchor: middle; fill: ${speaking ? AMBER_INK : 'var(--color-ink)'}`);
      if (speaking && now.bubble) return;
      const lines = notes[i] ?? [];
      const y0 = rowMid(i) - (lines.length - 1) * 7.5 + 4;
      lines.forEach(([line, colour], j) => {
        const swatch = colour && colour !== RED && j === 0;
        if (swatch) layer.append(svg('rect', { x: TX + 4, y: y0 + 15 * j - 9, width: 10, height: 10, rx: 2, style: `fill: ${colour}` }));
        const node = text(TX + (colour && colour !== RED ? 20 : 4), y0 + 15 * j, line, `font-size: 12px; fill: ${colour === RED ? RED : 'var(--color-muted)'}`);
        if (fade && now.notes?.[i] && !reduce.matches) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
      });
    });
    if (now.bubble) bubble(now.from, wrap(now.bubble, CHARS), failed);
    // The current message only: a line on the left from the speaker to the listener.
    if (now.from != null && now.to != null) {
      const ya = rowMid(now.from) + (now.to > now.from ? 6 : -6);
      const yb = rowMid(now.to) + (now.to > now.from ? -6 : 6);
      const path = svg('path', { d: `M${BX} ${ya} H5 V${yb} H${BX - 1}`, style: `fill: none; stroke: ${AMBER_INK}; stroke-width: 1.8`, 'marker-end': 'url(#st-head)' });
      layer.append(path);
      if (fade && !reduce.matches) {
        const length = path.getTotalLength();
        path.animate([{ strokeDasharray: `${length}`, strokeDashoffset: `${length}` }, { strokeDasharray: `${length}`, strokeDashoffset: '0' }], { duration: 480, easing: 'ease-out' });
      }
    }
    valueAsked.textContent = at >= 5 ? k.id : '—';
    valueGot.textContent = now.check ? (failed ? (settings.box === 'raw' ? k.damagedHash : 'none') : k.id) : '—';
    valueRead.textContent = now.check ? (failed ? '✗ refused' : '✓ bytes out') : '—';
    say.textContent = now.say + (at === steps.length - 1 ? ' Play or Step starts again; or change a choice above.' : '');
    figure.classList.toggle('is-best', Boolean(now.check) && !failed);
  }
  const lastStep = () => story(settings).length - 1;
  function advance() {
    at = at >= lastStep() ? 0 : at + 1;
    draw(true);
  }
  function stop() {
    running = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function schedule() { timer = setTimeout(tick, dwell(say.textContent)); }
  function tick() {
    if (!running || !figure.isConnected) return stop();
    advance();
    if (at >= lastStep()) return stop();
    schedule();
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    play.textContent = 'Pause';
    if (at >= lastStep()) { at = 0; draw(true); schedule(); } else tick();
  });
  step.addEventListener('click', () => { stop(); advance(); });
  reset.addEventListener('click', () => { stop(); at = 0; draw(false); });

  draw(false);
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="stations"]')) mount(img);
