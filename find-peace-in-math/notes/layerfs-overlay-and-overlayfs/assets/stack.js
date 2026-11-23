// The movable version of stack.svg: overlayfs, call after call.
//
// One Workspace per Bash call: every call mounts overlayfs over the latest commit, runs,
// and commits. overlayfs has no commit of its own, so the call's upper directory becomes
// one more read-only lower directory (a "plate") under the next call, and the stack grows.
// Calls 1 to 4 play the series' story (edit 40 bytes of src/big.txt; mv src lib; rm -r
// build; create notes.md), agent B commits between calls 2 and 3, and calls 5 to 130 each
// edit one 40-byte line of lib/big.txt until Docker refuses call 131 ("max depth
// exceeded": more than 128 lower layers) and the stack must be squashed.
//
// Counters: plates in the stack (Docker's 128 and the kernel's 500 marked on the gauge);
// layers checked to find README.md, which lives in the bottom plate, on the call's fresh
// mount; bytes copied (copy-up, mv's copies, extraction, squash: file data only); and the
// bytes Docker's commits archive (a tar of each upper directory).
//
// Every number comes from math-zen/tools/figures/layerfs-overlay-stack.py --model.
// Modelled there: files other than big.txt are 4 KiB each (so the tree is 311,881,728 B),
// and the merged tree after agent B's commit is extracted as one plate.
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// With reduced motion each step appears at once. Without JavaScript stack.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 402;
const X0 = 10;
const X1 = 200;            // plates span X0..X1; the right column starts at 216
const RX = 216;
const BOT = 300;
const TOP = 84;
const BASE_H = 18;
const UY = 36;             // the upper directory's box
const UH = 34;
const dwell = (text) => Math.max(4000, 60 * text.length);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const ease = (q) => 1 - (1 - q) ** 3;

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
const RED = 'var(--color-plot-red)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';
const SURFACE = 'var(--color-surface)';
const FIG = 'var(--color-figure)';
const TONE = 'var(--color-language-ink)';
const TONE_SOFT = 'var(--color-language-soft)';

// The model's numbers (layerfs-overlay-stack.py --model).
const BIG = 25165824;        // big.txt, 24 MiB
const SRC = 29257728;        // mv src lib: 1,000 files, big.txt among them
const TREE = 311881728;      // the merged tree, 70,000 files [modelled]
const TREE_SQ = 311476224;   // the tree at squash time, 69,901 files [modelled]
const FF = 126;              // calls 5..130
const DOCKER = 128;
const KERNEL = 500;

const plate = (name, note, kind) => ({ text: `${name} · ${note}`, kind });
const BASE = plate('repository', '70,000 files', 'base');

function fresh() {
  return {
    call: 'Before call 1', phase: null, plates: [BASE], upper: null, look: 0, lookOn: false,
    lastLook: 0, found: false, copied: 0, archived: 0, b: null, bPos: 0, wrong: 0, bar: null, banner: 0,
    drop: 0, dim: 0, note: null,
  };
}

// one step = { say, dur, apply(state, t) }; apply turns the previous step's end state
// into this step's state at progress t (0..1)
const mountPart = (s, t) => {
  s.phase = 'mount';
  s.upper = { fill: 0, kind: 'empty' };
  s.lookOn = true;
  s.look = Math.min(s.plates.length + 1, 1 + Math.floor(t * (s.plates.length + 0.999)));
  s.lastLook = s.look;
  s.found = s.look === s.plates.length + 1;
  s.note = ['mount(2) is quick:', 'every plate is local'];
};
const runPart = (s, t, label, bytes, kind, note) => {
  s.phase = 'run';
  s.lookOn = false;
  s.upper = { fill: bytes ? t : 1, kind, label, bytes: bytes * t };
  s.copied += bytes * t;
  s.note = note;
};
const commitPart = (s, t, made, archived) => {
  s.phase = 'commit';
  s.lookOn = false;
  s.archived += archived * t;
  s.note = ['Docker: pause,', 'tar the upper dir'];
  if (t >= 1) { s.plates = [...s.plates, made]; s.upper = null; s.drop = 0; } else { s.drop = ease(t); }
};

const STEPS = [
  { say: 'The repository, 70,000 files, is one plate: a read-only lower directory on local disk. Each Bash call gets a fresh overlayfs mount on top. Press Play or Step.', dur: 0, apply() {} },
  { say: 'Call 1 mounts an empty upper over the one plate. Finding README.md checks 2 layers. The mount itself is quick.',
    dur: 1600, apply(s, t) { s.call = 'Call 1'; mountPart(s, t); } },
  { say: 'Call 1 edits one 40-byte line of src/big.txt. First overlayfs copies the whole 24 MiB file into the upper.',
    dur: 2600, apply(s, t) { runPart(s, t, 'big.txt, whole copy', BIG, 'copy', ['to change 40 B,', 'copy 24 MiB']); } },
  { say: 'Commit: overlayfs has none. For call 2 to start from here, this upper must become a new plate. Docker pauses the container and archives it.',
    dur: 1300, apply(s, t) { commitPart(s, t, plate('call 1', 'big.txt, whole copy', 'copy'), BIG); } },
  { say: 'Call 2 mounts over 2 plates. Finding README.md now takes 3 checks.',
    dur: 1700, apply(s, t) { s.call = 'Call 2'; mountPart(s, t); } },
  { say: 'Call 2 runs mv src lib. The kernel refuses the rename (EXDEV), so mv copies all 1,000 files, big.txt again.',
    dur: 2800, apply(s, t) { runPart(s, t, 'lib/: 1,000 files copied', SRC, 'copy', ['rename → EXDEV:', 'mv copies the tree']); } },
  { say: 'Commit: the upper, 1,000 copied files and a whiteout hiding src, becomes plate 3.',
    dur: 1300, apply(s, t) { commitPart(s, t, plate('call 2', 'lib/ 1,000 copies, × src', 'copy'), SRC); } },
  { say: 'Meanwhile agent B, in its own mount on the same Branch, changes README.md and one line of src/util.rs, and commits a plate of its own.',
    dur: 1000, apply(s, t) { s.call = 'Agent B'; s.phase = null; s.b = 'side'; s.bPos = 0; s.dim = 0; s.bAlpha = t; } },
  { say: 'Stack B’s plate on top? Plates know paths, not files: src/ comes back holding only util.rs, and lib/util.rs misses B’s line.',
    dur: 1400, apply(s, t) { s.b = 'top'; s.bPos = ease(t); s.bAlpha = 1; s.wrong = seg(t, 0.6, 1); } },
  { say: 'overlayfs cannot merge. The merged tree is built elsewhere and written whole to local disk before call 3 can mount.',
    dur: 3200, apply(s, t) {
      s.call = 'Before call 3'; s.b = null;
      s.bar = { label: 'extract the merged tree: 70,000 files', frac: t, bytes: TREE * t };
      s.dim = t; s.copied += TREE * t;
      s.note = ['before the mount', 'can even start'];
      if (t >= 1) { s.ghost = s.plates.length; s.plates = [plate('extracted tree', '70,000 files', 'base')]; s.dim = 0; s.lastLook = 0; }
    } },
  { say: 'Call 3 mounts over that one plate, runs rm -r build and commits a plate holding one whiteout. Nothing copied.',
    dur: 3600, apply(s, t) {
      s.call = 'Call 3';
      mountPart(s, seg(t, 0, 0.3));
      if (t > 0.3) runPart(s, seg(t, 0.3, 0.6), 'rm -r build: × build', 0, 'plain', ['100 whiteouts,', 'folded into one']);
      if (t > 0.6) commitPart(s, seg(t, 0.6, 1), plate('call 3', '× build', 'white'), 0);
    } },
  { say: 'Call 4 creates notes.md, written straight into the upper: nothing copied, a small plate.',
    dur: 3400, apply(s, t) {
      s.call = 'Call 4';
      mountPart(s, seg(t, 0, 0.3));
      if (t > 0.3) runPart(s, seg(t, 0.3, 0.6), 'notes.md, new', 0, 'plain', ['a new file:', 'just written']);
      if (t > 0.6) commitPart(s, seg(t, 0.6, 1), plate('call 4', 'notes.md', 'new'), 4096);
    } },
  { say: 'Calls 5 to 130 each edit one line of lib/big.txt: 24 MiB copied up again, one more plate, README.md one layer deeper.',
    dur: 7000, apply(s, t) {
      const x = t * FF;
      const c = Math.floor(x + 1e-9);
      const extra = [];
      for (let k = 0; k < c; k += 1) extra.push(plate(`call ${5 + k}`, 'big.txt, whole copy', 'copy'));
      s.plates = [...s.plates, ...extra];
      s.call = `Call ${Math.min(130, 5 + c)}`;
      s.phase = c >= FF ? 'commit' : 'run';
      s.copied += c * BIG; s.archived += c * BIG;
      s.upper = c >= FF ? null : { fill: x - c, kind: 'copy', label: 'lib/big.txt, whole copy', bytes: (x - c) * BIG };
      s.lookOn = true; s.look = s.plates.length; s.lastLook = s.look; s.found = true;
      s.note = ['+24 MiB copied', '+1 plate per call'];
    } },
  { say: 'Call 131: 129 plates. Docker refuses more than 128 lower layers, “max depth exceeded”. The kernel stops at 500.',
    dur: 1200, apply(s, t) { s.call = 'Call 131'; s.phase = 'mount'; s.banner = ease(t); s.note = null; } },
  { say: 'The only way back down: squash, copying the whole tree into one plate. Then the pile starts growing again.',
    dur: 3400, apply(s, t) {
      s.call = 'Squash'; s.phase = null;
      s.bar = { label: 'squash: copy the whole tree, 69,901 files', frac: t, bytes: TREE_SQ * t };
      s.dim = t; s.copied += TREE_SQ * t;
      s.note = ['the whole tree,', 'copied again'];
      if (t >= 1) { s.ghost = s.plates.length; s.plates = [plate('squashed tree', '69,901 files', 'base')]; s.dim = 0; s.lookOn = false; s.lastLook = 0; }
    } },
];

// the state after step k at progress t
function stateAt(k, t) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    // fields that belong to one step only
    Object.assign(s, { lookOn: false, bar: null, banner: 0, drop: 0, wrong: 0, note: null, dim: 0, ghost: 0 });
    if (s.b === 'top') s.b = null;
    STEPS[j].apply(s, j === k ? t : 1);
  }
  return s;
}

function plateGeom(n) {
  const rest = n - 1;
  const h = rest ? Math.min(24, (BOT - TOP - BASE_H) / rest) : 0;
  const out = [[BOT - BASE_H, BASE_H]];
  let y = BOT - BASE_H;
  for (let i = 0; i < rest; i += 1) { y -= h; out.push([y, h]); }
  return out;
}

const LOOKS = {
  base: { fill: SURFACE, stroke: RULE, ink: MUTED },
  copy: { fill: mix(RED, 16), stroke: RED, ink: INK },
  white: { fill: FIG, stroke: MUTED, ink: MUTED, dash: '3 2' },
  new: { fill: FIG, stroke: INK, ink: INK },
};

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));

  // header: the call and its phase
  text(X0, 18, s.call, `font-size: 13px; font-weight: 700; fill: ${INK}`);
  ['mount', 'run', 'commit'].forEach((p, j) => {
    const x = 178 + j * 52;
    const on = s.phase === p;
    add(svg('rect', { x, y: 5, width: 48, height: 18, rx: 9, style: `fill: ${on ? TONE_SOFT : 'none'}; stroke: ${on ? TONE : RULE}; stroke-width: ${on ? 1.6 : 1}` }));
    text(x + 24, 18, p, `fill: ${on ? TONE : MUTED}; font-weight: ${on ? 700 : 400}`, 'middle');
  });

  // the plates
  const n = s.plates.length;
  const geo = plateGeom(n + (s.drop ? 1 : 0));
  const thin = geo.length > 1 && geo[1][1] < 13;
  s.plates.forEach((p, i) => {
    const [y, h] = geo[i];
    const L = LOOKS[p.kind];
    const g = add(svg('g', { style: `opacity: ${1 - 0.75 * s.dim}` }));
    if (thin && i > 0) {
      const fill = p.kind === 'copy' ? mix(RED, i % 2 ? 18 : 40) : (p.kind === 'white' ? mix(MUTED, 12) : FIG);
      g.append(svg('rect', { x: X0, y, width: X1 - X0, height: Math.max(h - 0.4, 0.8), style: `fill: ${fill}` }));
    } else {
      g.append(svg('rect', { x: X0, y, width: X1 - X0, height: h - 1.5, rx: 2, style: `fill: ${L.fill}; stroke: ${L.stroke}; stroke-width: 1.2${L.dash ? `; stroke-dasharray: ${L.dash}` : ''}` }));
      g.append(svg('text', { x: X0 + 6, y: y + Math.min(h, 22) / 2 + 3.5, style: `font-size: 11px; fill: ${L.ink}` }, p.text));
    }
  });
  if (thin) {
    const top = geo[n - 1][0];
    text(X0, top - 5, `${s.plates[n - 1].text.split(' · ')[0]}’s plate on top`, `fill: ${MUTED}`);
  }

  // the upper directory (or a plate falling onto the stack)
  // where a pile stood before it was replaced by one plate
  if (s.ghost > 1) {
    const old = plateGeom(s.ghost);
    const y0 = old[old.length - 1][0];
    add(svg('rect', { x: X0, y: y0, width: X1 - X0, height: BOT - BASE_H - y0 - 3, rx: 3, style: `fill: none; stroke: ${RULE}; stroke-width: 1.2; stroke-dasharray: 4 3` }));
    text((X0 + X1) / 2, (y0 + BOT - BASE_H) / 2, `${s.ghost} plates stood here;`, `fill: ${MUTED}`, 'middle');
    text((X0 + X1) / 2, (y0 + BOT - BASE_H) / 2 + 15, 'now one copied tree', `fill: ${MUTED}`, 'middle');
  }
  // the upper rests on the stack, rising as it grows
  const uy = Math.max(UY, geo[n - 1][0] - UH - (thin ? 20 : 10));
  if (s.upper) {
    const target = s.drop ? geo[n] : null;
    const y = target ? lerp(uy, target[0], s.drop) : uy;
    const h = target ? lerp(UH, target[1] - 1.5, s.drop) : UH;
    const u = s.upper;
    const red = u.kind === 'copy';
    add(svg('rect', { x: X0, y, width: X1 - X0, height: h, rx: 3, style: `fill: ${FIG}; stroke: ${red ? RED : INK}; stroke-width: 1.3; stroke-dasharray: ${s.drop ? 'none' : '4 3'}` }));
    if (red && u.fill > 0) add(svg('rect', { x: X0, y, width: (X1 - X0) * u.fill, height: h, rx: 3, style: `fill: ${mix(RED, 30)}` }));
    if (u.kind === 'plain' && u.fill > 0) add(svg('rect', { x: X0, y, width: X1 - X0, height: h, rx: 3, style: `fill: ${mix(INK, 6)}` }));
    if (!s.drop) {
      if (u.kind === 'empty') {
        text(X0 + 6, uy + 21, 'upper: empty, this call’s own', `fill: ${MUTED}`);
      } else {
        text(X0 + 6, uy + 14, `upper · ${u.label}`, `fill: ${INK}; font-weight: 600`);
        if (red) text(X0 + 6, uy + 28, `${fmt(u.bytes)} B copied`, `fill: ${RED}; font-weight: 700`);
        else text(X0 + 6, uy + 28, '0 B copied', `fill: ${MUTED}`);
      }
    }
  }
  if (s.note) s.note.forEach((line, j) => text(RX, uy + 13 + 15 * j, line, `fill: ${j ? MUTED : INK}`));

  // the lookup: an arrow walking down from the upper to the plate it is checking
  const layerY = (i) => (i <= 0 ? uy + UH / 2 : geo[n - i][0] + geo[n - i][1] / 2);
  if (s.lookOn && s.look > 0) {
    const yTip = layerY(s.look - 1);
    add(svg('line', { x1: X1 + 5, y1: uy + 4, x2: X1 + 5, y2: yTip, style: `stroke: ${INK}; stroke-width: 1.4; stroke-dasharray: 2 2` }));
    add(svg('path', { d: `M ${X1 + 1} ${yTip - 6} L ${X1 + 5} ${yTip} L ${X1 + 9} ${yTip - 6}`, style: `fill: none; stroke: ${INK}; stroke-width: 1.6` }));
  }
  if (s.lastLook > 0 && !s.b && !s.bar) {
    text(RX, 98, 'find README.md:', `fill: ${MUTED}`);
    text(RX, 114, `${s.lastLook} layer${s.lastLook > 1 ? 's' : ''} checked${s.found ? ' ✓' : ''}`, `fill: ${INK}; font-weight: 700`);
    text(RX, 129, 'it lives in the', `fill: ${MUTED}`);
    text(RX, 143, 'bottom plate', `fill: ${MUTED}`);
  }
  if (thin) {
    const top = geo[n - 1][0];
    const mid = (top + BOT - BASE_H) / 2;
    text(RX, Math.max(mid, 176), `${n - 1} plates`, `fill: ${INK}; font-weight: 700; font-size: 12px`);
    text(RX, Math.max(mid, 176) + 15, 'above the tree', `fill: ${MUTED}`);
  }

  // agent B's plate
  if (s.b) {
    const side = { x: RX, y: 160, w: 120, h: 50 };
    const topY = (n > 1 ? geo[n - 1][0] : BOT - BASE_H) - 26;
    const x = lerp(side.x, X0, s.bPos);
    const y = lerp(side.y, topY, s.bPos);
    const w = lerp(side.w, X1 - X0, s.bPos);
    const h = lerp(side.h, 24, s.bPos);
    const g = add(svg('g', { style: `opacity: ${s.bAlpha ?? 1}` }));
    g.append(svg('rect', { x, y, width: w, height: h, rx: 3, style: `fill: ${mix(INK, 5)}; stroke: ${s.wrong ? RED : INK}; stroke-width: 1.4${s.wrong ? '; stroke-dasharray: 4 3' : ''}` }));
    if (s.bPos < 0.5) {
      g.append(svg('text', { x: x + 6, y: y + 16, style: `font-size: 11px; fill: ${INK}; font-weight: 600` }, 'agent B’s plate'));
      g.append(svg('text', { x: x + 6, y: y + 31, style: `font-size: 11px; fill: ${MUTED}` }, 'README.md,'));
      g.append(svg('text', { x: x + 6, y: y + 44, style: `font-size: 11px; fill: ${MUTED}` }, 'src/util.rs'));
    } else {
      g.append(svg('text', { x: x + 6, y: y + 16, style: `font-size: 11px; fill: ${INK}; font-weight: 600` }, 'B’s plate: README.md, src/util.rs'));
    }
    if (s.b === 'side') text(RX, 150, 'on B’s own stack:', `fill: ${MUTED}`);
    if (s.wrong) {
      const g2 = add(svg('g', { style: `opacity: ${s.wrong}` }));
      const lines = [['the view shows:', MUTED, 400], ['src/util.rs: back ✗', RED, 700], ['lib/util.rs: old ✗', RED, 700], ['README.md: B’s ✓', INK, 400]];
      lines.forEach(([t, c, wgt], j) => g2.append(svg('text', { x: RX, y: 98 + 16 * j, style: `font-size: 11px; fill: ${c}; font-weight: ${wgt}` }, t)));
    }
  }

  // the refusal
  if (s.banner) {
    const g = add(svg('g', { style: `opacity: ${s.banner}` }));
    g.append(svg('rect', { x: X0, y: UY, width: 320, height: UH, rx: 4, style: `fill: ${RED}` }));
    g.append(svg('text', { x: X0 + 160, y: UY + 15, 'text-anchor': 'middle', style: `font-size: 12.5px; font-weight: 700; fill: ${FIG}` }, 'mount: max depth exceeded'));
    g.append(svg('text', { x: X0 + 160, y: UY + 29, 'text-anchor': 'middle', style: `font-size: 11px; fill: ${FIG}` }, `${n} lower layers needed; Docker stops at ${DOCKER}`));
  }

  // an extraction or squash bar
  if (s.bar) {
    text(X0, 320, s.bar.label, `fill: ${INK}; font-weight: 600`);
    add(svg('rect', { x: X0, y: 326, width: 320, height: 16, rx: 3, style: `fill: ${SURFACE}; stroke: ${RED}; stroke-width: 1.2` }));
    add(svg('rect', { x: X0, y: 326, width: 320 * s.bar.frac, height: 16, rx: 3, style: `fill: ${mix(RED, 45)}` }));
    text(X0 + 6, 338, `${fmt(s.bar.bytes)} B copied to local disk`, `fill: ${INK}; font-weight: 600`);
  }

  // the depth gauge, 0..520 plates
  const gy = 370;
  const X = (v) => 10 + 320 * Math.min(v, 520) / 520;
  text(X0, gy - 8, 'plates in the stack', `fill: ${INK}; font-weight: 600`);
  text(330, gy - 8, `${n}`, `fill: ${n > DOCKER ? RED : INK}; font-weight: 700; font-size: 13px`, 'end');
  add(svg('rect', { x: 10, y: gy, width: 320, height: 12, rx: 2, style: `fill: ${SURFACE}; stroke: ${RULE}` }));
  add(svg('rect', { x: 10, y: gy, width: Math.max(1.5, X(n) - 10), height: 12, rx: 2, style: `fill: ${n > DOCKER ? RED : mix(RED, 35)}` }));
  for (const [v, name] of [[DOCKER, 'Docker 128'], [KERNEL, 'kernel 500']]) {
    add(svg('line', { x1: X(v), y1: gy - 3, x2: X(v), y2: gy + 15, style: `stroke: ${INK}; stroke-width: 1.6` }));
    text(X(v), gy + 26, name, `fill: ${INK}`, v > 400 ? 'end' : 'middle');
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'A stack of overlayfs lower layers, one plate per committed call, with the current call’s upper directory above it, a lookup arrow and a gauge of the stack’s depth.' });
  const stage = svg('g', { style: 'stroke: none' });   // fills only, unless a mark sets its own stroke
  view.append(stage);
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const stats = html('dl', 'live-stats');
  stats.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
  const stat = (name, wide) => {
    const row = html('div');
    if (wide) row.style.gridColumn = '1 / -1';   // room for 3,848,675,328 at 375 px
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sDepth = stat('plates in the stack');
  const sLook = stat('layers checked for README.md');
  const sCopied = stat('bytes copied (copy-up, mv, extraction, squash)', true);
  const sArch = stat('bytes Docker’s commits archive (tar of each upper)', true);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let k = 0;
  let t = 1;
  let mode = 'idle';     // idle | playing | paused
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;

  function render() {
    const s = stateAt(k, t);
    draw(stage, s);
    sDepth.textContent = fmt(s.plates.length);
    sLook.textContent = s.lastLook ? fmt(s.lastLook) : '–';
    sCopied.textContent = fmt(s.copied);
    sArch.textContent = fmt(s.archived);
    if (say.textContent !== STEPS[k].say) say.textContent = STEPS[k].say;
    step.disabled = k >= STEPS.length - 1;
    play.textContent = mode === 'playing' ? 'Pause' : 'Play';
  }
  function tick(now) {
    if (!figure.isConnected || !running) return;
    if (mode === 'paused') return;
    t = Math.min(1, t + Math.max(0, now - last) / STEPS[k].dur);   // a frame time may precede performance.now()
    last = now;
    render();
    if (t < 1) { frame = requestAnimationFrame(tick); return; }
    running = false;
    settled();
  }
  function settled() {
    if (mode !== 'playing') return;
    if (k >= STEPS.length - 1) { mode = 'idle'; render(); return; }
    timer = setTimeout(() => go(k + 1), dwell(STEPS[k].say));
  }
  function go(next) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    k = next;
    if (still.matches || !STEPS[k].dur) {
      t = 1; running = false; render(); settled(); return;
    }
    t = 0; running = true; last = performance.now();
    render();
    frame = requestAnimationFrame(tick);
  }

  step.addEventListener('click', () => {
    if (mode !== 'idle') mode = 'idle';
    if (k < STEPS.length - 1) go(k + 1); else render();
  });
  play.addEventListener('click', () => {
    if (mode === 'playing') {          // pause, mid-motion too
      mode = 'paused'; clearTimeout(timer); cancelAnimationFrame(frame); render(); return;
    }
    if (mode === 'paused') {           // resume where it stopped
      mode = 'playing'; render();
      if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else settled();
      return;
    }
    mode = 'playing';
    if (k >= STEPS.length - 1) { k = 0; t = 1; }
    render();
    if (running) { last = performance.now(); frame = requestAnimationFrame(tick); } else timer = setTimeout(() => go(k + 1), k === 0 ? 300 : 900);
  });
  reset.addEventListener('click', () => {
    mode = 'idle'; running = false; cancelAnimationFrame(frame); clearTimeout(timer); k = 0; t = 1; render();
  });

  render();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="stack"]')) mount(img);
