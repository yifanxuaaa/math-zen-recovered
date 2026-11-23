// The movable version of percall.svg: per-call costs against the number of Bash calls N.
//
// Top: the layers call N's mount stands on. overlayfs: every earlier call's upper
// directory has become one more lower layer (a plate); agent B's commit, which overlayfs
// cannot merge, is a merged tree extracted onto local disk as one plate, and the stack
// starts again from it. Docker's overlay2 refuses more than 128 lower layers ("max depth
// exceeded"), so call 131 is refused; the kernel's limit is 500. LayerFS: the Base and at
// most two pages of the Notebook (live, and sealed while a commit reads it), for any N.
// Bottom (linear, so the gap shows as a shape): overlayfs's bytes copied in all (big.txt's 25,165,824 B in every call
// that edits it, src/'s 29,257,728 B for mv src lib, the extracted tree's 311,881,728 B);
// LayerFS's bytes stored by commits, B's merged root included, from chapter 6's model
// [modelled, upper bound]; LayerFS copies none. Past call 130 the overlayfs curves carry the
// same rule on, as the kernel alone would allow.
// overlayfs's numbers are those of stack.js (layerfs-overlay-stack.py --model).
//
// The story is chapter 1's: call 1 edits big.txt, call 2 runs mv src lib, call 3 rm -r
// build, call 4 creates notes.md, calls 5 to 200 each edit one line of lib/big.txt.
// Numbers: math-zen/tools/figures/layerfs-overlay-layerfs.py --model.
//
// The faint curves show all 200 calls; Play draws them call by call and pauses and
// resumes; Step jumps to the next call worth a look; the slider picks any N. With reduced
// motion Play only steps. Without JavaScript the plain picture (N = 200) stays.
const NS = 'http://www.w3.org/2000/svg';
const W = 340;
const H = 372;
const LAST = 200;
const DOCKER_MAX = 128;
const KERNEL_MAX = 500;
const STOPS = [1, 2, 3, 4, 5, 10, 50, 100, 130, 131, 200];
const fmt = (n) => n.toLocaleString('en-US');
const human = (n) => (n < 1e6 ? `${(n / 1e3).toFixed(1)} kB` : n < 1e9 ? `${(n / 1e6).toFixed(1)} MB` : `${(n / 1e9).toFixed(2)} GB`);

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
const RED = 'var(--color-plot-red)';
const TONE = 'var(--color-language-ink)';
const INK = 'var(--color-ink)';
const MUTED = 'var(--color-muted)';
const RULE = 'var(--color-rule)';

// The model's numbers (layerfs-overlay-layerfs.py --model).
const BIG = 25165824;
const SRC = 29257728;
const SMALL = 4096;
const EXTRACT = 311881728;           // B's merged tree, extracted as one plate (other files modelled)
const OV = { 1: BIG, 2: SRC, 3: EXTRACT, 4: 0 };                    // bytes copied by call k (B's tree before 3)
const LF = { 1: 54761, 2: 21860, 3: 29883 + 24692, 4: 36909 };      // stored by call k's commit (B's merged root before 3)
const LF_EDIT = 54761;
const ovKept = [0];
const lfKept = [0];
for (let k = 1; k <= LAST; k += 1) {
  ovKept.push(ovKept[k - 1] + (OV[k] ?? BIG));
  lfKept.push(lfKept[k - 1] + (LF[k] ?? LF_EDIT));
}
const ovCopied = (n) => ovKept[n];
const lowers = (n) => (n <= 2 ? n : n - 2);
const OK = 130;                      // the last call Docker mounts
const LF_LAYERS = 3;

// Geometry
const X0 = 46;
const X1 = 326;
const A = { y0: 46, y1: 166, max: 220 };
const B = { y0: 222, y1: 334, max: 6e9 };                            // bytes, linear
const X = (n) => X0 + (n - 1) / (LAST - 1) * (X1 - X0);
const YA = (v) => A.y1 - v / A.max * (A.y1 - A.y0);
const YB = (v) => B.y1 - v / B.max * (B.y1 - B.y0);
const path = (pts) => pts.map(([x, y], j) => `${j ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, j) => a + j);

function say(n) {
  return {
    1: 'Call 1: overlayfs copies all of big.txt to change 40 bytes; LayerFS’s commit stores a few pages.',
    2: 'Call 2: mv src lib copies src/ again on overlayfs; on LayerFS it is three rows.',
    3: 'Call 3: overlayfs cannot merge agent B’s commit, so the merged tree is extracted as one plate (the jump). LayerFS’s merged root adds 3 pages.',
    4: 'Call 4: notes.md is a new file on both; neither copies anything.',
    5: 'From here every call edits one line of lib/big.txt: overlayfs adds a plate and copies 24 MiB each time.',
    130: `Call 130: overlayfs reaches Docker’s maximum, ${DOCKER_MAX} lower layers.`,
    131: `Call 131: Docker refuses the mount, “max depth exceeded”. The kernel would allow up to ${KERNEL_MAX}.`,
    200: `Past call ${OK} the dashed curves are what the kernel alone would allow. By call 200 overlayfs has copied about ${Math.round(ovKept[n] / lfKept[n])} times what LayerFS stored.`,
  }[n] ?? `Call ${n}: overlayfs stands on ${lowers(n)} lower layers${n > OK ? ' (past Docker’s limit)' : ''}; LayerFS still on 3.`;
}

function draw(stage, n) {
  stage.replaceChildren();
  const t = (x, y, text, style = '', anchor = 'start') => stage.append(svg('text', { x, y, 'text-anchor': anchor, style: `font-size: 11px; fill: ${MUTED}; ${style}` }, text));
  const halo = 'paint-order: stroke; stroke: var(--color-figure); stroke-width: 4px; stroke-linejoin: round';
  const line = (x1, y1, x2, y2, style) => stage.append(svg('line', { x1, y1, x2, y2, style }));
  const curve = (d, style) => stage.append(svg('path', { d, style: `fill: none; ${style}` }));

  // --- top: layers ---
  t(8, 16, 'Layers under call N', `font-size: 12.5px; font-weight: 700; fill: ${INK}`);
  for (const v of [0, 50, 100, 150, 200]) {
    line(X0, YA(v), X1, YA(v), `stroke: ${RULE}; stroke-width: ${v ? 0.8 : 1.2}`);
    t(X0 - 6, YA(v) + 4, String(v), '', 'end');
  }
  line(X0, YA(DOCKER_MAX), X1, YA(DOCKER_MAX), `stroke: ${MUTED}; stroke-width: 1.2; stroke-dasharray: 5 4`);
  t(X0 + 4, YA(DOCKER_MAX) - 5, `Docker’s limit: ${DOCKER_MAX} lower layers`, halo);
  t(X1, 16, `kernel’s limit, ${KERNEL_MAX}: far above ↑`, '', 'end');
  // faint: all calls; solid: up to n
  const ovA = (a, b) => path(range(a, b).map((k) => [X(k), YA(lowers(k))]));
  curve(ovA(1, LAST), `stroke: ${RED}; stroke-width: 1.4; opacity: 0.22`);
  curve(path([[X(1), YA(LF_LAYERS)], [X(LAST), YA(LF_LAYERS)]]), `stroke: ${TONE}; stroke-width: 1.4; opacity: 0.22`);
  curve(ovA(1, Math.min(n, OK)), `stroke: ${RED}; stroke-width: 2.4`);
  if (n > OK) curve(ovA(OK, n), `stroke: ${RED}; stroke-width: 2.4; stroke-dasharray: 5 3`);
  curve(path([[X(1), YA(LF_LAYERS)], [X(n), YA(LF_LAYERS)]]), `stroke: ${TONE}; stroke-width: 2.6`);
  for (const v of [1, 50, 100, 150, 200]) t(X(v), A.y1 + 14, String(v), '', 'middle');
  // --- bottom: bytes, log scale ---
  t(8, B.y0 - 16, 'Bytes after N calls', `font-size: 12.5px; font-weight: 700; fill: ${INK}`);
  t(X1, B.y0 - 16, 'to scale', '', 'end');
  for (const v of [0, 2e9, 4e9, 6e9]) {
    line(X0, YB(v), X1, YB(v), `stroke: ${RULE}; stroke-width: ${v ? 0.8 : 1.2}`);
    t(X0 - 6, YB(v) + 4, v ? `${v / 1e9} GB` : '0', '', 'end');
  }
  const ovB = (b) => path(range(1, b).map((k) => [X(k), YB(ovKept[k])]));
  const lfB = (b) => path(range(1, b).map((k) => [X(k), YB(lfKept[k])]));
  curve(ovB(LAST), `stroke: ${RED}; stroke-width: 1.4; opacity: 0.22`);
  curve(lfB(LAST), `stroke: ${TONE}; stroke-width: 1.4; opacity: 0.22`);
  curve(ovB(n), `stroke: ${RED}; stroke-width: 2.4`);
  curve(lfB(n), `stroke: ${TONE}; stroke-width: 2.6`);
  for (const v of [1, 50, 100, 150, 200]) t(X(v), B.y1 + 14, String(v), '', 'middle');
  t((X0 + X1) / 2, H - 4, 'calls N', '', 'middle');
  // --- the cursor ---
  line(X(n), A.y0 - 2, X(n), A.y1, `stroke: ${INK}; stroke-width: 1; stroke-dasharray: 2 3`);
  line(X(n), B.y0, X(n), B.y1, `stroke: ${INK}; stroke-width: 1; stroke-dasharray: 2 3`);
  for (const [y, c] of [[YA(lowers(n)), RED], [YA(LF_LAYERS), TONE], [YB(ovKept[n]), RED], [YB(lfKept[n]), TONE]]) {
    stage.append(svg('circle', { cx: X(n), cy: y, r: 4, style: `fill: var(--color-figure); stroke: ${c}; stroke-width: 2` }));
  }
  t(X(95), YA(58), 'overlayfs: one plate per call', `fill: ${RED}; font-weight: 600; ${halo}`);
  t(X1, YA(LF_LAYERS) - 6, 'LayerFS: Base + ≤ 2 pages = 3', `fill: ${TONE}; font-weight: 600; ${halo}`, 'end');
  t(X(12), YB(3.6e9), 'overlayfs: bytes copied', `fill: ${RED}; font-weight: 600; ${halo}`);
  t(X1, YB(0) - 6, 'LayerFS: stored (modelled), too thin to see', `fill: ${TONE}; font-weight: 600; ${halo}`, 'end');
  const right = X(n) > X1 - 70;
  t(X(n) + (right ? -6 : 6), A.y0 + 10, `N = ${n}`, `fill: ${INK}; font-weight: 600; ${halo}`, right ? 'end' : 'start');
}

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Layers under each call and bytes copied or stored, against the number of calls, for overlayfs and LayerFS; a cursor marks the chosen call.' });
  const stage = svg('g');
  view.append(stage);
  const key = html('ul', 'live-key');
  for (const [cls, text] of [['live-red', 'overlayfs'], ['live-tone', 'LayerFS'], ['live-dash', 'Docker’s limit']]) {
    const item = html('li');
    const swatch = html('i', cls === 'live-dash' ? 'live-dash' : null);
    swatch.style.borderColor = cls === 'live-red' ? RED : cls === 'live-tone' ? TONE : MUTED;
    item.append(swatch, text);
    key.append(item);
  }
  const controls = html('div', 'live-controls');
  const button = (text) => { const b = html('button', null, text); b.type = 'button'; controls.append(b); return b; };
  const play = button('Play');
  const step = button('Step');
  const reset = button('Reset');
  const label = html('label', null, 'N');
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '1', max: String(LAST), step: '1', value: '1' });
  slider.setAttribute('aria-label', 'number of calls N');
  label.htmlFor = slider.id = `percall-n-${Math.random().toString(36).slice(2, 8)}`;
  const pick = html('div', 'live-controls');
  pick.append(label, slider);
  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const sOvL = stat('overlayfs: lower layers');
  const sLfL = stat('LayerFS: layers');
  const sOvB = stat('overlayfs: bytes copied');
  const sLfB = stat('LayerFS: stored (modelled)');
  const caption = html('p', 'live-say');
  caption.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, pick, stats, caption);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let n = 1;
  let playing = false;
  let timer = 0;
  let raf = 0;

  function show() {
    draw(stage, n);
    slider.value = String(n);
    sOvL.textContent = `${lowers(n)}${lowers(n) > DOCKER_MAX ? ' ✕' : ''}`;
    sLfL.textContent = '1 + ≤ 2';
    sOvB.textContent = human(ovCopied(n));
    sLfB.textContent = human(lfKept[n]);
    const text = say(n);
    if (caption.textContent !== text) caption.textContent = text;
    step.disabled = n >= LAST;
  }
  function stop() { playing = false; clearTimeout(timer); cancelAnimationFrame(raf); play.textContent = 'Play'; }
  function nextStop() { return STOPS.find((s) => s > n) ?? LAST; }
  function run() {
    if (!playing || !figure.isConnected) return;
    if (still.matches) {
      n = nextStop();
      show();
      if (n >= LAST) { stop(); return; }
      timer = setTimeout(run, 2500);
      return;
    }
    // about 30 ms per call, lingering at the calls worth a look
    let last = performance.now();
    const tick = (now) => {
      if (!playing || !figure.isConnected) return;
      if (now - last >= 30) {
        last = now;
        n += 1;
        show();
        if (n >= LAST) { stop(); return; }
        if ([5, OK, OK + 1].includes(n) || n <= 4) { timer = setTimeout(run, n <= 5 ? 1600 : 2200); return; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (n >= LAST) n = 1;
    playing = true;
    play.textContent = 'Pause';
    show();
    timer = setTimeout(run, 400);
  });
  step.addEventListener('click', () => { stop(); n = nextStop(); show(); });
  reset.addEventListener('click', () => { stop(); n = 1; show(); });
  slider.addEventListener('input', () => { stop(); n = Number(slider.value); show(); });

  show();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="percall"]')) mount(img);
