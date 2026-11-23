// The movable version of overlayfs.svg: how one overlayfs mount works.
//
// Four directories: the lower directory (the repository, read-only), the upper directory
// (this mount's writable layer, empty at first), the work directory (scratch space on the
// upper's filesystem, where a copy-up is built before it is moved into the upper) and the
// merged directory the agent sees. Five things happen, one per step: a lookup walks the
// layers top down; a 40-byte edit copies the whole 24 MiB src/big.txt up first; rm -r build
// leaves whiteouts (0/0 character devices), folded into one when build/ goes; mkdir build
// makes an opaque directory; mv src lib answers EXDEV by default, so mv copies all 1,000
// files and deletes src/ name by name, or, with redirect_dir=on, copies up just the
// directory with a redirect xattr. The choice under the picture switches the last step.
//
// Behaviour follows Documentation/filesystems/overlayfs.rst; numbers come from
// math-zen/tools/figures/layerfs-overlay-overlayfs.py --model. The bars at the bottom are
// to scale; the 40 changed bytes are drawn 2 px wide (to scale they would be 0.0004 px).
//
// Nothing moves until Play or Step is pressed; Play pauses (mid-motion too) and resumes.
// With reduced motion each step appears at once. Without JavaScript overlayfs.svg stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 352;
const COLX = [10, 90, 170, 250];
const CW = 78;
const BANDS = { merged: 4, upper: 70, lower: 136, work: 202 };
const CHIP = 18;            // chip top below the band top
const CH = 34;
const BAR = { x: 10, w: 316 };
const dwell = (text) => Math.max(4000, 60 * text.length);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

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
const FIG = 'var(--color-figure)';
const STYLE = {
  lower: { fill: 'var(--color-surface)', stroke: RULE, ink: MUTED },
  copy: { fill: mix(RED, 16), stroke: RED, ink: INK, ink2: RED },
  plain: { fill: FIG, stroke: INK, ink: INK },
  view: { fill: FIG, stroke: INK, ink: INK },
  white: { fill: FIG, stroke: MUTED, ink: MUTED, dash: '3 2' },
  ghost: { fill: 'none', stroke: RULE, ink: MUTED, dash: '3 2' },
};

// The model's numbers (layerfs-overlay-overlayfs.py --model).
const BIG = 25165824;        // src/big.txt, 24 MiB
const SRC = 29257728;        // src/: big.txt and 999 files of 4,096 B
const EDIT_AT = 9000000;     // the 40 bytes change here
const SCALE = SRC;           // full bar width
const chip = (l1, l2, look) => ({ l1, l2, look });
const GHOST = chip('', '', 'ghost');

function fresh() {
  return {
    merged: [chip('README.md', 'from lower', 'view'), chip('src/', 'from lower', 'view'), chip('build/', 'from lower', 'view'), GHOST],
    upper: [GHOST, GHOST, GHOST, GHOST],
    lower: [chip('README.md', '4 KiB', 'lower'), chip('src/', '1,000 files', 'lower'), chip('build/', '100 files', 'lower'), GHOST],
    work: null, look: null, badge: null,
    edit: 0, mark: 0, mv: null,
    bytes: 0, files: 0, whiteouts: 0,
  };
}

const STEPS = [
  { say: 'One mount: the repository is the read-only lower directory, the upper starts empty, the work directory is scratch space. Merged is what the agent sees. Press Play or Step.',
    dur: 0, apply() {} },
  { say: 'Look up README.md: the upper first (not there), then the lower (found). Reading copies nothing.',
    dur: 1800, apply(s, t) { s.look = t; } },
  { say: 'Edit 40 bytes of src/big.txt. First overlayfs copies the whole 24 MiB file up, by way of the work directory. Only then do the 40 bytes change.',
    dur: 3400, apply(s, t) {
      const a = seg(t, 0, 0.7);
      s.edit = a;
      s.bytes += BIG * a;
      s.upper[1] = chip('src/', 'dir copied up', 'plain');
      if (t < 0.7) s.work = { frac: a, text: `copy of big.txt: ${fmt(BIG * a)} B` };
      else {
        s.upper[1] = chip('src/', 'big.txt copy', 'copy');
        s.merged[1] = chip('src/', 'upper+lower', 'view');
        s.files += 1;
      }
      s.mark = seg(t, 0.8, 1);
    } },
  { say: 'rm -r build: each removed name gets a whiteout in the upper, 100 of them; when build/ itself goes, they fold into one.',
    dur: 2600, apply(s, t) {
      const n = Math.round(100 * seg(t, 0, 0.7));
      if (t < 0.7) {
        s.upper[2] = chip('build/', `${n} × inside`, 'plain');
        s.merged[2] = chip('build/', `${100 - n} files left`, 'view');
        s.whiteouts += n;
      } else {
        s.upper[2] = chip('× build', '0/0 char dev', 'white');
        s.merged[2] = chip('build', 'hidden', 'ghost');
        s.whiteouts += 1;
      }
    } },
  { say: 'mkdir build again: the new directory replaces the whiteout and is marked opaque, so the 100 old files below stay hidden.',
    dur: 900, apply(s, t) {
      if (t < 0.3) return;
      s.upper[2] = chip('build/', 'opaque=y', 'plain');
      s.merged[2] = chip('build/', 'empty', 'view');
      s.whiteouts -= 1;
    } },
  { say: 'mv src lib: the kernel refuses to rename a lower directory (EXDEV), so mv copies all 1,000 files, big.txt’s 24 MiB again, and a whiteout hides src.',
    sayRedirect: 'mv src lib with redirect_dir=on: only the directory is copied up, with a note saying it came from /src. No file data moves; a whiteout hides src.',
    dur: 3800, apply(s, t, mode) {
      if (mode === 'redirect') {
        s.mv = { frac: 1, redirect: true };
        if (t < 0.3) return;
        s.upper[3] = chip('lib/', 'redirect /src', 'plain');
        s.upper[1] = chip('× src', '0/0 char dev', 'white');
        s.merged[1] = chip('src', 'hidden', 'ghost');
        s.merged[3] = chip('lib/', 'upper → /src', 'view');
        s.whiteouts += 1;
        return;
      }
      s.badge = t < 0.95 ? seg(t, 0, 0.12) : 0;
      const a = seg(t, 0.15, 0.7);
      s.mv = { frac: a, redirect: false };
      s.bytes += SRC * a;
      const c = Math.round(1000 * a);
      s.files += c;
      if (t > 0.15) {
        s.upper[3] = chip('lib/', `${fmt(c)} copies`, 'copy');
        s.merged[3] = chip('lib/', 'from upper', 'view');
      }
      const b = seg(t, 0.7, 1);
      if (b > 0 && b < 0.8) {
        const n = Math.round(1000 * b / 0.8);
        s.upper[1] = chip('src/', `${fmt(n)} × inside`, 'plain');
        s.merged[1] = chip('src/', `${fmt(1000 - n)} left`, 'view');
        s.whiteouts += n;
      } else if (b >= 0.8) {
        s.upper[1] = chip('× src', '0/0 char dev', 'white');
        s.merged[1] = chip('src', 'hidden', 'ghost');
        s.whiteouts += 1;
      }
    } },
];

function stateAt(k, t, mode) {
  const s = fresh();
  for (let j = 1; j <= k; j += 1) {
    Object.assign(s, { look: null, work: null, badge: null });
    STEPS[j].apply(s, j === k ? t : 1, mode);
  }
  return s;
}

function draw(stage, s) {
  stage.replaceChildren();
  const add = (n) => { stage.append(n); return n; };
  const text = (x, y, t, style = '', anchor = 'start') => add(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; ${style}` }, t));
  const label = (top, name, sub) => {
    const node = text(10, top + 12, '', `fill: ${MUTED}`);
    node.append(svg('tspan', { style: `font-weight: 700; fill: ${INK}` }, name), svg('tspan', {}, `  ${sub}`));
  };
  const drawChip = (x, y, c) => {
    const L = STYLE[c.look];
    add(svg('rect', { x, y, width: CW, height: CH, rx: 4, style: `fill: ${L.fill}; stroke: ${L.stroke}; stroke-width: ${c.look === 'copy' ? 1.6 : 1.2}${L.dash ? `; stroke-dasharray: ${L.dash}` : ''}` }));
    if (c.l1) text(x + CW / 2, y + 14, c.l1, `fill: ${L.ink}; font-weight: 600`, 'middle');
    if (c.l2) text(x + CW / 2, y + 28, c.l2, `fill: ${L.ink2 ?? MUTED}; font-size: 11px`, 'middle');
  };

  label(BANDS.merged, 'merged', 'what the agent sees');
  const empty = s.upper.every((c) => c.look === 'ghost');
  label(BANDS.upper, 'upper', `writable, this mount’s own${empty ? ' · empty' : ''}`);
  label(BANDS.lower, 'lower', 'read-only: the repository');
  label(BANDS.work, 'work', 'scratch, on the upper’s filesystem');
  for (const band of ['merged', 'upper', 'lower']) {
    s[band].forEach((c, j) => drawChip(COLX[j], BANDS[band] + CHIP, c));
  }

  // the work directory: the copy being built
  const wy = BANDS.work + CHIP;
  add(svg('rect', { x: BAR.x, y: wy, width: BAR.w, height: 24, rx: 4, style: `fill: none; stroke: ${RULE}; stroke-dasharray: 3 2` }));
  if (s.work) {
    add(svg('rect', { x: BAR.x, y: wy, width: BAR.w * s.work.frac, height: 24, rx: 4, style: `fill: ${mix(RED, 30)}; stroke: ${RED}; stroke-width: 1.2` }));
    text(BAR.x + 6, wy + 16, s.work.text, `fill: ${INK}; font-weight: 600`);
  } else {
    text(BAR.x + 6, wy + 16, 'empty', `fill: ${MUTED}`);
  }

  // the lookup arrow, in README.md's column
  if (s.look != null) {
    const x = COLX[0] + CW / 2;
    const yU = BANDS.upper + CHIP + CH / 2;
    const yL = BANDS.lower + CHIP + CH / 2;
    const y0 = BANDS.merged + CHIP + CH;
    const q = s.look;
    const tip = q < 0.4 ? lerp(y0, yU - 6, q / 0.4) : q < 0.5 ? yU - 6 : lerp(yU - 6, yL - 8, Math.min(1, (q - 0.5) / 0.4));
    add(svg('line', { x1: x + 30, y1: y0, x2: x + 30, y2: tip, style: `stroke: ${INK}; stroke-width: 1.6` }));
    add(svg('path', { d: `M ${x + 26} ${tip - 6} L ${x + 30} ${tip} L ${x + 34} ${tip - 6}`, style: `fill: none; stroke: ${INK}; stroke-width: 1.6` }));
    if (q >= 0.4) text(x - 9, yU + 4, '1 ✗ not here', `fill: ${INK}; font-weight: 600`, 'middle');
    if (q >= 0.9) {
      add(svg('rect', { x: COLX[0] - 2, y: BANDS.lower + CHIP - 2, width: CW + 4, height: CH + 4, rx: 5, style: `fill: none; stroke: ${INK}; stroke-width: 2` }));
      text(x, BANDS.lower + CHIP + CH + 13, '2 ✓ found', `fill: ${INK}; font-weight: 700`, 'middle');
    }
  }
  if (s.badge) {
    const g = add(svg('g', { style: `opacity: ${s.badge}` }));
    g.append(svg('rect', { x: 210, y: BANDS.upper - 2, width: 118, height: 17, rx: 3, style: `fill: ${RED}` }));
    g.append(svg('text', { x: 269, y: BANDS.upper + 10, 'text-anchor': 'middle', style: `font-size: 11px; font-weight: 700; fill: ${FIG}` }, 'rename → EXDEV'));
  }

  // bytes copied, to scale
  const top = 256;
  text(10, top + 12, `bytes copied, to scale (full width = ${fmt(SCALE)} B)`, `fill: ${MUTED}`);
  const bar = (y, frac, colour) => {
    add(svg('rect', { x: BAR.x, y, width: BAR.w, height: 12, rx: 2, style: `fill: none; stroke: ${RULE}` }));
    if (frac > 0) add(svg('rect', { x: BAR.x, y, width: BAR.w * frac, height: 12, rx: 2, style: `fill: ${colour}` }));
  };
  if (s.edit > 0) {
    text(10, top + 28, `edit big.txt: ${fmt(BIG * s.edit)} B copied to change 40 B`, `fill: ${INK}`);
    bar(top + 33, s.edit * BIG / SCALE, mix(RED, 55));
    if (s.mark > 0) {
      const mx = BAR.x + BAR.w * EDIT_AT / SCALE;
      const g = add(svg('g', { style: `opacity: ${s.mark}` }));
      g.append(svg('rect', { x: mx - 1, y: top + 29, width: 2, height: 20, style: `fill: ${INK}` }));
      g.append(svg('text', { x: mx + 5, y: top + 58, style: `font-size: 11px; fill: ${INK}; font-weight: 700` }, '↑ the 40 bytes (drawn 2 px wide)'));
    }
  }
  if (s.mv) {
    if (s.mv.redirect) {
      text(10, top + 75, 'mv src lib, redirect_dir=on: 0 B copied', `fill: ${INK}`);
      add(svg('rect', { x: BAR.x, y: top + 80, width: BAR.w, height: 12, rx: 2, style: `fill: none; stroke: ${RULE}` }));
      add(svg('rect', { x: BAR.x, y: top + 80, width: 1.5, height: 12, style: `fill: ${INK}` }));
    } else {
      text(10, top + 75, `mv src lib: ${fmt(SRC * s.mv.frac)} B in ${fmt(1000 * s.mv.frac)} files`, `fill: ${INK}`);
      bar(top + 80, s.mv.frac, mix(RED, 55));
    }
  }
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'One overlayfs mount: merged, upper, lower and work directories, the entries each holds after the current step, and bars of the bytes copied so far.' });
  const stage = svg('g', { style: 'stroke: none' });   // fills only, unless a mark sets its own stroke
  view.append(stage);
  const controls = html('div', 'live-controls');
  const button = (text, parent = controls) => { const b = html('button', null, text); b.type = 'button'; parent.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'mv src lib:'));
  const pick = { default: button('default (EXDEV)', choice), redirect: button('redirect_dir=on', choice) };
  options.append(choice);
  const stats = html('dl', 'live-stats');
  stats.style.gridTemplateColumns = 'minmax(0, 1.7fr) minmax(0, 1fr) minmax(0, 1fr)';   // room for 54,423,552 at 375 px
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sBytes = stat('bytes copied');
  const sFiles = stat('files copied');
  const sWhite = stat('whiteouts in upper');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let variant = 'default';
  let k = 0;
  let t = 1;
  let mode = 'idle';     // idle | playing | paused
  let running = false;
  let last = 0;
  let frame = 0;
  let timer = 0;
  const caption = () => (variant === 'redirect' && STEPS[k].sayRedirect) || STEPS[k].say;

  function render() {
    const s = stateAt(k, t, variant);
    draw(stage, s);
    sBytes.textContent = fmt(s.bytes);
    sFiles.textContent = fmt(s.files);
    sWhite.textContent = fmt(s.whiteouts);
    if (say.textContent !== caption()) say.textContent = caption();
    step.disabled = k >= STEPS.length - 1;
    play.textContent = mode === 'playing' ? 'Pause' : 'Play';
    for (const m of Object.keys(pick)) pick[m].setAttribute('aria-pressed', String(m === variant));
  }
  function tick(now) {
    if (!figure.isConnected || !running || mode === 'paused') return;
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
    timer = setTimeout(() => go(k + 1), dwell(caption()));
  }
  function go(next) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    k = next;
    if (still.matches || !STEPS[k].dur) { t = 1; running = false; render(); settled(); return; }
    t = 0; running = true; last = performance.now();
    render();
    frame = requestAnimationFrame(tick);
  }

  step.addEventListener('click', () => {
    mode = 'idle';
    if (k < STEPS.length - 1) go(k + 1); else render();
  });
  play.addEventListener('click', () => {
    if (mode === 'playing') { mode = 'paused'; clearTimeout(timer); cancelAnimationFrame(frame); render(); return; }
    if (mode === 'paused') {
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
  for (const m of Object.keys(pick)) {
    // switching keeps the step, so the two variants can be compared at the same place
    pick[m].addEventListener('click', () => { variant = m; render(); });
  }

  render();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="overlayfs"]')) mount(img);
