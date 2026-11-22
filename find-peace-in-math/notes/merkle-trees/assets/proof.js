// The movable version of proof.svg.
//
// A binary Merkle tree over 8 blocks. The verifier holds only the trusted root r.
// The prover sends one block and its inclusion proof, the three sibling hashes on
// the way up. Step recomputes one label: the two hashes that meet at a node travel
// up to it and its new label appears. After the third level the computed root is
// compared with r. Click a block to prove another one; choose "altered" to send a
// changed block with the same proof and watch the comparison fail. Play steps
// through the rest; Reset starts over. Nothing moves until a button is pressed,
// and with reduced motion each step appears at once. Without JavaScript the plain
// picture stays.
//
// The labels are the first six hex digits of real SHA-256 values: a leaf is
// H(0x00 ‖ block), an inner node H(0x01 ‖ left ‖ right). They are printed by
// math-zen/tools/figures/merkle-trees.py.
const NS = 'http://www.w3.org/2000/svg';
const DATA = {"blocks": ["block 0", "block 1", "block 2", "block 3", "block 4", "block 5", "block 6", "block 7"], "altered": ["block 0*", "block 1*", "block 2*", "block 3*", "block 4*", "block 5*", "block 6*", "block 7*"], "labels": [["2cc1", "ddcd", "452b", "9df0", "749f", "1230", "4c1e", "c3ac"], ["8e2e", "bc73", "4647", "4bc4"], ["9461", "229a"], ["2de6"]], "forged": [["6ce7", "3ce3", "b449", "faf7"], ["be58", "d904", "f507", "b217"], ["a2bc", "59f0", "7b28", "02b8"], ["2af1", "8181", "f094", "1e4f"], ["42ee", "02a8", "4d1a", "dfb6"], ["b2fb", "6036", "af6f", "e38a"], ["4e7f", "5c45", "033a", "7923"], ["32a0", "70d8", "e7d5", "3602"]]};
const H = 3; // levels above the leaves
const LAST = H + 2; // stages: 0 sent, 1 leaf hash, 2..4 inner labels, 5 compare
const BW = 36;
const BH = 22;
const X = (lvl, j) => 20 + 40 * (j * 2 ** lvl + (2 ** lvl - 1) / 2);
const Y = [206, 150, 94, 38];
const BLOCK_Y = Y[0] + 24;
const GAP = 1100; // between steps while playing, ms
const GROW = 500; // how long the hashes take to travel up, ms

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

function mount(img) {
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 254', role: 'img', 'aria-label': 'A binary Merkle tree over 8 blocks with SHA-256 labels. The verifier recomputes the path from one block to the root using the three sibling hashes of its inclusion proof, and compares the result with the trusted root.' });

  const edges = svg('g');
  view.append(edges);
  const edge = {};
  for (let lvl = 1; lvl <= H; lvl += 1) {
    for (let j = 0; j < 2 ** (H - lvl); j += 1) {
      for (const c of [2 * j, 2 * j + 1]) {
        const line = svg('line', { x1: X(lvl, j), y1: Y[lvl] + BH / 2, x2: X(lvl - 1, c), y2: Y[lvl - 1] - BH / 2 });
        edges.append(line);
        edge[`${lvl - 1}:${c}`] = line;
      }
    }
  }
  const stems = [];
  const blocks = DATA.blocks.map((name, j) => {
    const stem = svg('line', { x1: X(0, j), y1: Y[0] + BH / 2, x2: X(0, j), y2: BLOCK_Y });
    edges.append(stem);
    stems.push(stem);
    const g = svg('g', { tabindex: '0', role: 'button', 'aria-label': `Prove ${name}`, style: 'cursor: pointer' });
    const rect = svg('rect', { x: X(0, j) - 15, y: BLOCK_Y, width: 30, height: 22, rx: 3 });
    const text = svg('text', { x: X(0, j), y: BLOCK_Y + 15.5, 'text-anchor': 'middle', style: 'font-size: 12px' }, String(j));
    g.append(rect, text);
    view.append(g);
    return { g, rect, text };
  });
  const nodes = DATA.labels.map((row, lvl) => row.map((label, j) => {
    const rect = svg('rect', { x: X(lvl, j) - BW / 2, y: Y[lvl] - BH / 2, width: BW, height: BH, rx: 4 });
    const text = svg('text', { x: X(lvl, j), y: Y[lvl] + 4, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 11.5px' }, label);
    const was = svg('text', { x: X(lvl, j), y: Y[lvl] + BH / 2 + 12, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 10.5px; text-decoration: line-through; paint-order: stroke; stroke: var(--color-figure); stroke-width: 3px' });
    view.append(rect, text, was);
    return { rect, text, was };
  }));
  view.append(svg('text', { x: X(H, 0) + 24, y: Y[H] + 4, style: 'font-size: 12px; fill: var(--color-ink)' }, 'trusted root r'));
  const mine = svg('g');
  const mineRect = svg('rect', { x: X(H, 0) - 118, y: Y[H] - BH / 2, width: BW, height: BH, rx: 4 });
  const mineText = svg('text', { x: X(H, 0) - 100, y: Y[H] + 4, 'text-anchor': 'middle', style: 'font-family: var(--font-mono); font-size: 11.5px' });
  const mineSign = svg('text', { x: X(H, 0) - 50, y: Y[H] + 5, 'text-anchor': 'middle', style: 'font-size: 16px; font-weight: 600' });
  const mineName = svg('text', { x: X(H, 0) - 100, y: Y[H] - 17, 'text-anchor': 'middle', style: 'font-size: 11px' }, 'computed');
  mine.append(mineRect, mineText, mineSign, mineName);
  view.append(mine);
  const dots = [0, 1].map(() => {
    const dot = svg('circle', { r: 4.5, style: 'fill: var(--color-plot-goal); stroke: var(--color-figure); stroke-width: 1.5' });
    view.append(dot);
    return dot;
  });

  const key = html('ul', 'live-key');
  for (const [cls, label] of [['live-blue', 'sent in the proof π'], ['live-goal', 'recomputed by the verifier'], ['live-red', 'does not match']]) {
    const item = html('li');
    item.append(html('i', cls), label);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const button = (text, parent = controls) => { const b = html('button', null, text); b.type = 'button'; parent.append(b); return b; };
  const step = button('Step');
  const play = button('Play');
  const reset = button('Reset');
  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Block sent:'));
  const honestButton = button('as stored', choice);
  const alteredButton = button('altered', choice);
  options.append(choice);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const leafOut = stat('block');
  const proofOut = stat('proof hashes');
  const hashOut = stat('hashes computed');
  const verdictOut = stat('verdict');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, key, controls, options, stats, say);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let leaf = 5;
  let altered = false;
  let stage = 0;
  let growing = false;
  let progress = 1;
  let playing = false;
  let timer = 0;
  let frame = 0;

  const path = (lvl) => leaf >> lvl;
  const sibling = (lvl) => (leaf >> lvl) ^ 1;
  const computed = (lvl) => (altered ? DATA.forged[leaf][lvl] : DATA.labels[lvl][path(lvl)]);
  const look = (el, fill, stroke, width, opacity = 1) => {
    el.style.fill = fill;
    el.style.stroke = stroke;
    el.style.strokeWidth = String(width);
    el.style.opacity = String(opacity);
  };

  function draw() {
    const shown = stage; // labels a_0 .. a_{shown-1} are known
    const blockName = (altered ? DATA.altered : DATA.blocks)[leaf];
    for (const [id, line] of Object.entries(edge)) {
      const [lvl, c] = id.split(':').map(Number);
      const on = path(lvl) === c && lvl + 1 < shown;
      line.style.stroke = on ? `var(--color-plot-${altered ? 'red' : 'goal'})` : 'var(--color-rule)';
      line.style.strokeWidth = on ? '2' : '1.2';
    }
    blocks.forEach((b, j) => {
      const on = j === leaf;
      look(b.rect, on ? (altered ? 'var(--color-plot-blush)' : 'var(--color-figure)') : 'var(--color-figure)', on ? `var(--color-plot-${altered ? 'red' : 'goal'})` : 'var(--color-rule)', on ? 1.8 : 1);
      b.text.textContent = on ? blockName : DATA.blocks[j];
      b.text.style.fill = on ? 'var(--color-ink)' : 'var(--color-muted)';
      stems[j].style.stroke = on && shown >= 1 ? `var(--color-plot-${altered ? 'red' : 'goal'})` : 'var(--color-rule)';
      stems[j].style.strokeWidth = on && shown >= 1 ? '2' : '1.2';
    });
    nodes.forEach((row, lvl) => row.forEach((n, j) => {
      let text = DATA.labels[lvl][j];
      if (lvl === H) {
        look(n.rect, 'var(--color-figure)', 'var(--color-ink)', 1.6);
        n.text.style.fill = 'var(--color-ink)';
      } else if (lvl < H && j === sibling(lvl)) {
        look(n.rect, 'color-mix(in oklab, var(--color-plot-blue) 16%, var(--color-figure))', 'var(--color-plot-blue)', 1.6);
        n.text.style.fill = 'var(--color-ink)';
      } else if (j === path(lvl)) {
        const known = lvl < shown;
        look(n.rect, known ? `color-mix(in oklab, var(--color-plot-${altered ? 'red' : 'goal'}) 14%, var(--color-figure))` : 'var(--color-figure)', known ? `var(--color-plot-${altered ? 'red' : 'goal'})` : 'var(--color-rule)', known ? 1.8 : 1, 1);
        text = known ? computed(lvl) : '····';
        n.was.textContent = known && altered ? DATA.labels[lvl][j] : '';
        n.text.style.fill = known ? 'var(--color-ink)' : 'var(--color-muted)';
      } else {
        look(n.rect, 'var(--color-figure)', 'var(--color-rule)', 1, 0.35);
        n.text.style.fill = 'var(--color-muted)';
      }
      if (!(lvl < H && j === path(lvl))) n.was.textContent = '';
      n.text.style.opacity = n.rect.style.opacity;
      n.text.textContent = text;
    }));
    const top = shown > H;
    mine.style.display = top ? '' : 'none';
    if (top) {
      const a = computed(H);
      const match = a === DATA.labels[H][0];
      look(mineRect, `color-mix(in oklab, var(--color-plot-${match ? 'goal' : 'red'}) 14%, var(--color-figure))`, `var(--color-plot-${match ? 'goal' : 'red'})`, 1.8);
      mineText.textContent = a;
      mineText.style.fill = 'var(--color-ink)';
      mineSign.textContent = stage >= LAST ? (match ? '=' : '≠') : '?';
      mineSign.style.fill = `var(--color-plot-${stage >= LAST ? (match ? 'goal' : 'red') : 'rule'})`;
    }
    dots.forEach((d) => { d.style.display = 'none'; });
    if (growing && stage >= 2 && stage <= H + 1) {
      const lvl = stage - 1; // the label being computed
      const from = [[X(lvl - 1, path(lvl - 1)), Y[lvl - 1]], [X(lvl - 1, sibling(lvl - 1)), Y[lvl - 1]]];
      const to = [X(lvl, path(lvl)), Y[lvl]];
      from.forEach(([fx, fy], n) => {
        const t = progress;
        dots[n].style.display = '';
        dots[n].setAttribute('cx', String(fx + (to[0] - fx) * t));
        dots[n].setAttribute('cy', String(fy + (to[1] - fy) * t));
        dots[n].style.fill = n === 0 ? `var(--color-plot-${altered ? 'red' : 'goal'})` : 'var(--color-plot-blue)';
      });
    }

    leafOut.textContent = String(leaf);
    proofOut.textContent = String(H);
    hashOut.textContent = `${Math.min(shown, H + 1)} / ${H + 1}`;
    const match = computed(H) === DATA.labels[H][0];
    verdictOut.textContent = stage >= LAST ? (match ? 'accept' : 'reject') : '—';
    verdictOut.style.color = stage >= LAST ? `var(--color-plot-${match ? 'goal' : 'red'})` : '';

    let text;
    if (stage === 0) {
      text = `You trust only the root r = ${DATA.labels[H][0]}. Someone sends “${blockName}” and its proof: the ${H} blue sibling hashes, one per level. Press Step to hash the block, or click another block.`;
    } else if (stage === 1) {
      text = `Hash the block: H(00 ‖ “${blockName}”) = ${computed(0)}.${altered ? ` The block was altered, so this is not the stored label ${DATA.labels[0][leaf]} (struck through below).` : ''}`;
    } else if (stage <= H + 1) {
      const lvl = stage - 1;
      const right = (path(lvl - 1) & 1) === 1;
      const mineLabel = computed(lvl - 1);
      const sib = DATA.labels[lvl - 1][sibling(lvl - 1)];
      text = `Bit ${lvl - 1} of ${leaf} is ${right ? 1 : 0}, so our hash goes on the ${right ? 'right' : 'left'}: H(01 ‖ ${right ? `${sib} ‖ ${mineLabel}` : `${mineLabel} ‖ ${sib}`}) = ${computed(lvl)}.${altered ? ` The tree stores ${DATA.labels[lvl][path(lvl)]} here.` : ''}`;
    } else if (match) {
      text = `The computed root equals r: accept. Four hashes and the three proof hashes showed that “${blockName}” is block ${leaf}, without the other seven blocks.`;
    } else {
      text = `The computed root ${computed(H)} differs from r: reject. To be accepted, the altered block would need two different inputs with the same hash somewhere on the path: a collision.`;
    }
    if (say.textContent !== text) say.textContent = text;
    step.disabled = stage >= LAST && !growing;
    honestButton.setAttribute('aria-pressed', String(!altered));
    alteredButton.setAttribute('aria-pressed', String(altered));
  }

  function finishGrowing() {
    cancelAnimationFrame(frame);
    growing = false;
    progress = 1;
  }
  function advance() {
    finishGrowing();
    if (stage >= LAST) return false;
    stage += 1;
    if (still.matches || stage < 2 || stage > H + 1) { draw(); return true; }
    growing = true;
    progress = 0;
    const start = performance.now();
    const tick = (now) => {
      if (!figure.isConnected) return;
      progress = Math.min(1, (now - start) / GROW);
      if (progress >= 1) finishGrowing();
      draw();
      if (growing) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return true;
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    play.textContent = 'Play';
  }
  function next() {
    if (!playing || !figure.isConnected) return;
    if (!advance()) { stop(); draw(); return; }
    if (stage >= LAST) { timer = setTimeout(() => { stop(); draw(); }, GROW); return; }
    timer = setTimeout(next, GAP);
  }
  function restart() {
    stop();
    finishGrowing();
    stage = 0;
    draw();
  }

  step.addEventListener('click', () => { stop(); advance(); draw(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); finishGrowing(); draw(); return; }
    finishGrowing();
    if (stage >= LAST) stage = 0;
    playing = true;
    play.textContent = 'Pause';
    draw();
    timer = setTimeout(next, stage === 0 ? 300 : 0);
  });
  reset.addEventListener('click', restart);
  honestButton.addEventListener('click', () => { altered = false; restart(); });
  alteredButton.addEventListener('click', () => { altered = true; restart(); });
  blocks.forEach((b, j) => {
    const pick = () => { leaf = j; restart(); };
    b.g.addEventListener('click', pick);
    b.g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="proof"]')) mount(img);
