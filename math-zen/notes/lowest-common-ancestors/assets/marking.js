// The movable version of marking.svg.
//
// A small commit graph with a criss-cross merge: A and B are each merged into
// the other, as M1 and M2. Step runs the lowest-common-ancestor search one move
// at a time: a breadth-first walk from x along parent edges marks the ancestors
// of x (green ring), a second walk from y marks the ancestors of y (rust fill),
// and a scan over the common ancestors strikes out every parent of one, since a
// parent of a common ancestor is never lowest. What is left are the lowest
// common ancestors. Two pairs can be chosen: X and Y (two answers, A and B) and
// A and B (one answer, R). Play runs the moves, Reset starts again. Nothing
// moves until a button is pressed, and with reduced motion Play shows the end
// at once. tools/figures/lowest-common-ancestors.py draws the plain picture.
const NS = 'http://www.w3.org/2000/svg';
const NODES = {
  R: [30, 100], a1: [92, 55], b1: [92, 145], A: [154, 55], B: [154, 145],
  M1: [222, 55], M2: [222, 145], X: [296, 55], Y: [296, 145],
};
const PARENTS = {
  R: [], a1: ['R'], b1: ['R'], A: ['a1'], B: ['b1'],
  M1: ['A', 'B'], M2: ['B', 'A'], X: ['M1'], Y: ['M2'],
};
const PAIRS = { XY: ['X', 'Y'], AB: ['A', 'B'] };
const GAP = 750; // between moves while playing, ms
const RADIUS = 14;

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

// The moves of the search for a pair, worked out in advance.
function moves(x, y) {
  const list = [];
  const marks = { x: new Set(), y: new Set() };
  for (const [side, start] of [['x', x], ['y', y]]) {
    const queue = [start];
    marks[side].add(start);
    while (queue.length) {
      const node = queue.shift();
      const added = [];
      for (const p of PARENTS[node]) {
        if (!marks[side].has(p)) {
          marks[side].add(p);
          queue.push(p);
          added.push(p);
        }
      }
      list.push({ kind: 'visit', side, node, added, queue: [...queue] });
    }
  }
  const common = Object.keys(NODES).filter((n) => marks.x.has(n) && marks.y.has(n));
  list.push({ kind: 'common', common });
  for (const c of common) list.push({ kind: 'scan', node: c, struck: PARENTS[c] });
  const struck = new Set(common.flatMap((c) => PARENTS[c]));
  list.push({ kind: 'done', lowest: common.filter((c) => !struck.has(c)) });
  return list;
}

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 200', role: 'img', 'aria-label': 'A commit graph with a criss-cross merge, oldest commit R on the left. Two walks mark the ancestors of two commits; the common ancestors that are no parent of another common ancestor are the lowest common ancestors.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'Lowest common ancestors, two walks'));
  const edges = view.appendChild(svg('g'));
  const nodes = view.appendChild(svg('g'));
  figure.append(view);

  const key = html('ul', 'live-key');
  const swatch = (css) => {
    const i = html('i');
    i.style.cssText = `width: 12px; height: 12px; border-radius: 50%; ${css}`;
    return i;
  };
  for (const [mark, label] of [
    [swatch('border: 2.5px solid var(--color-plot-goal);'), 'ancestor of x'],
    [swatch('border: 1px solid var(--color-rule); background: color-mix(in oklch, var(--color-plot-rule) 35%, transparent);'), 'ancestor of y'],
    [swatch('border: 1px solid var(--color-rule); background: var(--color-rule);'), 'parent of a common one'],
    [swatch('border: 1px solid var(--color-ink); background: var(--color-plot-goal);'), 'lowest'],
  ]) {
    const item = html('li');
    item.append(mark, label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Pair'));
  const choices = {};
  for (const [name, [x, y]] of Object.entries(PAIRS)) {
    const button = html('button', null, `${x} and ${y}`);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'XY'));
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
  const valueMoves = stat('moves');
  const valueCommon = stat('common ancestors');
  const valueLowest = stat('lowest');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  let pair = 'XY';
  let list = moves(...PAIRS[pair]);
  let done = 0;
  let timer = 0;

  function draw() {
    const [x, y] = PAIRS[pair];
    const seen = { x: new Set(), y: new Set() };
    const walked = new Set();
    let common = null;
    const struck = new Set();
    let lowest = null;
    for (const move of list.slice(0, done)) {
      if (move.kind === 'visit') {
        seen[move.side].add(move.node);
        for (const p of move.added) seen[move.side].add(p);
        for (const p of PARENTS[move.node]) walked.add(`${move.side}:${p}>${move.node}`);
      } else if (move.kind === 'common') common = new Set(move.common);
      else if (move.kind === 'scan') for (const p of move.struck) struck.add(p);
      else lowest = new Set(move.lowest);
    }
    const last = done ? list[done - 1] : null;

    edges.replaceChildren();
    for (const [child, parents] of Object.entries(PARENTS)) {
      for (const p of parents) {
        const [x1, y1] = NODES[p];
        const [x2, y2] = NODES[child];
        const line = svg('line', { x1, y1, x2, y2, class: 'live-level' });
        edges.append(line);
        for (const [side, cls, dy] of [['x', 'live-goal', -2], ['y', 'live-rule', 2]]) {
          if (!walked.has(`${side}:${p}>${child}`)) continue;
          edges.append(svg('line', { x1, y1: y1 + dy, x2, y2: y2 + dy, class: `live-stroke ${cls} live-thin` }));
        }
      }
    }
    nodes.replaceChildren();
    for (const [name, [cx, cy]] of Object.entries(NODES)) {
      const isLowest = lowest?.has(name);
      const circle = svg('circle', { cx, cy, r: RADIUS });
      circle.style.fill = isLowest ? 'var(--color-plot-goal)' : struck.has(name) ? 'var(--color-rule)' : seen.y.has(name) ? 'color-mix(in oklch, var(--color-plot-rule) 35%, var(--color-figure))' : 'var(--color-figure)';
      circle.style.stroke = isLowest ? 'var(--color-ink)' : seen.x.has(name) ? 'var(--color-plot-goal)' : 'var(--color-rule)';
      circle.style.strokeWidth = seen.x.has(name) || isLowest ? '2.6' : '1';
      const label = svg('text', { x: cx, y: cy + 4, 'text-anchor': 'middle' }, name);
      label.style.fill = isLowest ? 'var(--color-figure)' : struck.has(name) ? 'var(--color-muted)' : 'var(--color-ink)';
      label.style.fontWeight = '600';
      label.style.fontSize = name.length > 1 ? '11px' : '12px';
      nodes.append(circle, label);
      if (name === x || name === y) nodes.append(svg('text', { x: cx, y: cy + (cy < 100 ? -20 : 30), 'text-anchor': 'middle', style: 'font-size: 11px' }, name === x ? 'x' : 'y'));
      if (last && (last.node === name) && last.kind !== 'done') {
        const ring = svg('circle', { cx, cy, r: RADIUS + 4, class: 'live-stroke live-ink live-dash live-thin' });
        nodes.append(ring);
      }
    }

    valueMoves.textContent = `${done} of ${list.length}`;
    valueCommon.textContent = common ? [...common].join(', ') : '–';
    valueLowest.textContent = lowest ? [...lowest].join(', ') : '–';
    step.disabled = done === list.length;
    figure.classList.toggle('is-best', done === list.length);
    let text;
    if (!last) text = `Find the lowest common ancestors of x = ${x} and y = ${y}. Edges go from a parent (left) to a child (right). Press Play or Step.`;
    else if (last.kind === 'visit') {
      const who = last.side === 'x' ? x : y;
      text = `Walk from ${who}: take ${last.node} from the queue, ${last.added.length ? `mark its parent${last.added.length > 1 ? 's' : ''} ${last.added.join(' and ')}` : 'no new parents'}. Queue: ${last.queue.length ? last.queue.join(', ') : 'empty'}.`;
    } else if (last.kind === 'common') text = `Both walks are done. The common ancestors, marked by both, are ${last.common.join(', ')}. Every ancestor of a common ancestor is common too.`;
    else if (last.kind === 'scan') text = `${last.node} is common, so ${last.struck.length ? `its parent${last.struck.length > 1 ? 's' : ''} ${last.struck.join(' and ')} ${last.struck.length > 1 ? 'are' : 'is'} not lowest: ${last.node} lies below` : 'it has no parent to strike'}.`;
    else text = last.lowest.length > 1
      ? `Left over: ${last.lowest.join(' and ')}. Neither is an ancestor of the other, so the pair has ${last.lowest.length} lowest common ancestors. This is the criss-cross merge.`
      : `Left over: ${last.lowest.join(', ')}, the one lowest common ancestor of ${x} and ${y}.`;
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
  }
  function tick() {
    if (!figure.isConnected) return stop();
    if (done < list.length) done += 1;
    draw();
    if (done < list.length) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === list.length) done = 0;
    if (reduce) {
      done = list.length;
      return draw();
    }
    play.textContent = 'Pause';
    tick();
  });
  step.addEventListener('click', () => {
    stop();
    if (done < list.length) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  for (const name of Object.keys(PAIRS)) {
    choices[name].addEventListener('click', () => {
      stop();
      pair = name;
      list = moves(...PAIRS[pair]);
      done = 0;
      for (const other of Object.keys(PAIRS)) choices[other].setAttribute('aria-pressed', String(other === name));
      draw();
    });
  }

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="marking"]')) mount(img);
