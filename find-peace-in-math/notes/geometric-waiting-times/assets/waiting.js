// The movable version of waiting.svg.
//
// Independent trials with success probability p = 1/8, drawn one at a time from
// a seeded generator, are cut into chunks. Under the plain rule a chunk ends at
// its first success. Under the bounded rule (minimum 4, maximum 16) successes in
// the first 3 positions of a chunk are not counted, and a chunk that reaches
// position 16 is cut there. The tape shows the trials of the current page, the
// histogram the lengths of all chunks so far against the law. Step adds one
// trial, Play keeps adding them, "+100 chunks" adds a hundred chunks at once,
// Reset starts again from the same seed. Nothing moves until a button is
// pressed; with reduced motion Play completes one chunk at a time without
// animation. tools/figures/geometric-waiting-times.py runs the same generator
// and rule to draw the plain picture.
const NS = 'http://www.w3.org/2000/svg';
const P = 1 / 8;
const SEED = 249; // chosen so that the first chunks are typical under both rules
const RULES = {
  plain: { m: 1, M: Infinity, label: 'Plain rule' },
  bounded: { m: 4, M: 16, label: 'Minimum 4, maximum 16' },
};
const COLS = 20;
const PAGE = 40;
const CW = 15.5;
const CH = 20;
const X0 = 15;
const TOPS = [32, 60];
// The histogram runs to M under the bounded rule, and to 32 ("32 or more") under the plain rule.
const topOf = (rule) => (Number.isFinite(rule.M) ? rule.M : 32);
const PX0 = 40;
const PX1 = 328;
const PY0 = 112;
const PY1 = 222;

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

// mulberry32: a small seeded generator, the same as in the figure script.
function generator(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The law of the chunk length L for a rule: P(L = l) for l < M, and the mass at M.
function law(rule, l) {
  const { m, M } = rule;
  if (l < m || l > M) return 0;
  if (l === M) return (1 - P) ** (M - m);
  return (1 - P) ** (l - m) * P;
}
const lawMean = (rule) => rule.m + ((1 - P) / P) * (1 - (Number.isFinite(rule.M) ? (1 - P) ** (rule.M - rule.m) : 0));
const lawAtMax = (rule) => (Number.isFinite(rule.M) ? (1 - P) ** (rule.M - rule.m) : 0);

function mount(img) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 250', role: 'img', 'aria-label': 'A tape of trials, each a success or a failure, cut into chunks at the first counted success, and below it a histogram of chunk lengths with the expected counts of the law drawn as a line.' });
  view.append(svg('text', { x: 12, y: 20, class: 'live-title' }, 'Trials with p = 1/8, cut into chunks'));
  const tape = view.appendChild(svg('g'));
  const plot = view.appendChild(svg('g'));
  figure.append(view);

  const key = html('ul', 'live-key');
  const swatch = (color, opacity) => {
    const i = html('i');
    i.style.cssText = `width: 12px; height: 10px; border: 1px solid var(--color-rule); background: color-mix(in oklch, ${color} ${opacity}%, transparent);`;
    return i;
  };
  for (const [mark, label] of [
    [swatch('var(--color-plot-goal)', 60), 'success'],
    [swatch('var(--color-ink)', 10), 'not counted'],
    [Object.assign(html('i'), { style: 'width: 0; height: 14px; border-top: 0; border-left: 2px solid var(--color-ink);' }), 'cut'],
    [Object.assign(html('i'), { style: 'width: 0; height: 14px; border-top: 0; border-left: 2px solid var(--color-plot-rule);' }), 'cut at the maximum'],
    [html('i', 'live-rule'), 'law'],
  ]) {
    const item = html('li');
    item.append(mark, label);
    key.append(item);
  }

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Rule'));
  const choices = {};
  for (const [name, rule] of Object.entries(RULES)) {
    const button = html('button', null, rule.label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === 'plain'));
    choice.append(button);
    choices[name] = button;
  }
  options.append(choice);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const many = html('button', null, '+100 chunks');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, many, reset]) button.type = 'button';
  controls.append(play, step, many, reset);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueChunks = stat('chunks');
  const valueMean = stat('mean length');
  const valueLaw = stat('law: mean');
  const valueMax = stat('at the max');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(key, options, controls, stats, say);

  let kind = 'plain';
  let rand;
  let trials; // all trials so far: { win, counted, cut: '' | 'content' | 'forced', pos }
  let pos; // position of the next trial in its chunk
  let lengths;
  let timer = 0;

  function start() {
    rand = generator(SEED);
    trials = [];
    pos = 1;
    lengths = [];
  }

  // One trial. Returns true when it ended a chunk.
  function trial() {
    const rule = RULES[kind];
    const win = rand() < P;
    const counted = pos >= rule.m;
    let cut = '';
    if (counted && win) cut = 'content';
    else if (pos === rule.M) cut = 'forced';
    trials.push({ win, counted, cut, pos });
    if (cut) {
      lengths.push(pos);
      pos = 1;
      return true;
    }
    pos += 1;
    return false;
  }
  function chunk() {
    while (!trial());
  }

  function drawTape() {
    tape.replaceChildren();
    const first = trials.length === 0 ? 0 : Math.floor((trials.length - 1) / PAGE) * PAGE;
    for (let k = 0; k < PAGE; k += 1) {
      const x = X0 + (k % COLS) * CW;
      const y = TOPS[Math.floor(k / COLS)];
      const t = trials[first + k];
      const cell = svg('rect', { x: x.toFixed(1), y, width: CW, height: CH });
      cell.style.stroke = 'var(--color-rule)';
      cell.style.strokeWidth = '0.8';
      if (!t) cell.style.fill = 'var(--color-figure)';
      else if (t.win && t.counted) {
        cell.style.fill = 'var(--color-plot-goal)';
        cell.style.fillOpacity = '0.6';
      } else if (!t.counted) {
        cell.style.fill = 'var(--color-ink)';
        cell.style.fillOpacity = t.win ? '0.22' : '0.1';
      } else cell.style.fill = 'var(--color-figure)';
      tape.append(cell);
      if (t) {
        const label = svg('text', { x: (x + CW / 2).toFixed(1), y: y + 14, 'text-anchor': 'middle' }, t.win ? '1' : '0');
        label.style.fill = t.win && t.counted ? 'var(--color-figure)' : 'var(--color-muted)';
        label.style.fontSize = '11px';
        tape.append(label);
        if (t.cut) {
          const bx = (x + CW).toFixed(1);
          const bar = svg('line', { x1: bx, y1: y - 3, x2: bx, y2: y + CH + 3, class: `live-stroke ${t.cut === 'forced' ? 'live-rule' : 'live-ink'}` });
          bar.style.strokeWidth = '2.4';
          bar.style.strokeLinecap = 'round';
          tape.append(bar);
        }
      }
    }
    if (trials.length) {
      const k = trials.length - 1 - first;
      const x = X0 + (k % COLS) * CW;
      const y = TOPS[Math.floor(k / COLS)];
      const ring = svg('rect', { x: (x - 1).toFixed(1), y: y - 1, width: CW + 2, height: CH + 2, class: 'live-stroke live-ink' });
      ring.style.strokeWidth = '1.6';
      tape.append(ring);
    }
  }

  function drawPlot() {
    plot.replaceChildren();
    const rule = RULES[kind];
    const n = lengths.length;
    const TOP = topOf(rule);
    const open = !Number.isFinite(rule.M); // the last bin holds the tail
    const counts = new Array(TOP + 1).fill(0);
    for (const l of lengths) counts[Math.min(l, TOP)] += 1;
    const expect = (l) => {
      if (l < TOP || !open) return n * law(rule, l);
      let tail = 1;
      for (let j = 1; j < TOP; j += 1) tail -= law(rule, j);
      return n * Math.max(tail, 0);
    };
    let ymax = 10;
    for (let l = 1; l <= TOP; l += 1) ymax = Math.max(ymax, counts[l], expect(l));
    ymax *= 1.08;
    const bw = (PX1 - PX0) / TOP;
    const X = (l) => PX0 + (l - 1) * bw;
    const Y = (c) => PY1 - (c / ymax) * (PY1 - PY0);
    for (let l = 1; l <= TOP; l += 1) {
      if (!counts[l]) continue;
      const bar = svg('rect', { x: (X(l) + 0.8).toFixed(1), y: Y(counts[l]).toFixed(1), width: (bw - 1.6).toFixed(1), height: (PY1 - Y(counts[l])).toFixed(1) });
      const atMax = Number.isFinite(rule.M) && l === rule.M;
      bar.style.fill = atMax ? 'var(--color-plot-rule)' : 'var(--color-plot-goal)';
      bar.style.fillOpacity = atMax ? '0.45' : '0.25';
      bar.style.stroke = atMax ? 'var(--color-plot-rule)' : 'var(--color-plot-goal)';
      bar.style.strokeWidth = '0.8';
      plot.append(bar);
    }
    if (n) {
      const pts = [];
      for (let l = 1; l <= TOP; l += 1) {
        const e = expect(l);
        if (e > 0) pts.push(`${(X(l) + bw / 2).toFixed(1)} ${Y(e).toFixed(1)}`);
      }
      // Draw the law as dots joined by a line, so the spike at M stays visible.
      plot.append(svg('path', { d: `M${pts.join('L')}`, class: 'live-stroke live-rule live-thin' }));
      for (let l = 1; l <= TOP; l += 1) {
        const e = expect(l);
        if (e <= 0) continue;
        const dot = svg('circle', { cx: (X(l) + bw / 2).toFixed(1), cy: Y(e).toFixed(1), r: 1.8 });
        dot.style.fill = 'var(--color-plot-rule)';
        plot.append(dot);
      }
    }
    plot.append(svg('line', { x1: PX0, y1: PY1, x2: PX1, y2: PY1, class: 'live-axis' }));
    for (const l of open ? [1, 4, 8, 12, 16, 20, 24, 28, 32] : [1, 4, 8, 12, 16]) {
      plot.append(svg('text', { x: (X(l) + bw / 2).toFixed(1), y: PY1 + 14, 'text-anchor': 'middle' }, open && l === TOP ? '32+' : String(l)));
    }
    plot.append(svg('text', { x: PX1, y: PY1 + 27, 'text-anchor': 'end' }, 'chunk length'));
    plot.append(svg('text', { x: PX0 - 6, y: PY0 + 4, 'text-anchor': 'end' }, String(Math.round(ymax))));
    plot.append(svg('text', { x: PX0 - 6, y: PY1 + 4, 'text-anchor': 'end' }, '0'));
    plot.append(svg('text', { x: PX0, y: PY0 - 8 }, 'chunks of each length'));
  }

  function draw() {
    const rule = RULES[kind];
    drawTape();
    drawPlot();
    const n = lengths.length;
    valueChunks.textContent = n.toLocaleString('en');
    valueMean.textContent = n ? (lengths.reduce((a, b) => a + b, 0) / n).toFixed(2) : '–';
    valueLaw.textContent = lawMean(rule).toFixed(2);
    if (Number.isFinite(rule.M)) {
      const hit = lengths.filter((l) => l === rule.M).length;
      valueMax.textContent = n ? `${((100 * hit) / n).toFixed(1)} %` : '–';
    } else valueMax.textContent = 'none';
    figure.classList.toggle('is-best', n >= 100);
    let text;
    if (!trials.length) {
      text = rule.m > 1
        ? `Each trial succeeds with probability 1/8. Successes in the first ${rule.m - 1} positions of a chunk are not counted, and a chunk that reaches position ${rule.M} is cut there. The law: mean ${lawMean(rule).toFixed(2)}, and ${(100 * lawAtMax(rule)).toFixed(1)} % of chunks at the maximum. Press Play or Step.`
        : 'Each trial succeeds with probability 1/8, and a chunk ends at its first success. The law: geometric, mean 8. Press Play or Step.';
    } else {
      const t = trials[trials.length - 1];
      let what;
      if (!t.counted) what = t.win ? `a success, but position ${t.pos} is before the minimum ${rule.m}, so it does not count` : `a failure in position ${t.pos}, before the minimum ${rule.m}`;
      else if (t.win) what = `a success in position ${t.pos}: the chunk ends here, length ${t.pos}`;
      else if (t.cut === 'forced') what = `a failure in position ${t.pos}; that is the maximum, and no counted success came, so the chunk is cut here by position`;
      else what = `a failure in position ${t.pos}: keep waiting`;
      text = `Trial ${trials.length.toLocaleString('en')}: ${what}. ${n ? `After ${n.toLocaleString('en')} chunk${n === 1 ? '' : 's'} the mean length is ${(lengths.reduce((a, b) => a + b, 0) / n).toFixed(2)}, against ${lawMean(rule).toFixed(2)} for the law.` : 'No chunk has ended yet.'}`;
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
    const ended = trial();
    draw();
    timer = setTimeout(tick, ended ? 420 : 140);
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (reduce) {
      chunk();
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, 200);
  });
  step.addEventListener('click', () => {
    stop();
    trial();
    draw();
  });
  many.addEventListener('click', () => {
    for (let i = 0; i < 100; i += 1) chunk();
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    start();
    draw();
  });
  for (const [name, button] of Object.entries(choices)) {
    button.addEventListener('click', () => {
      stop();
      kind = name;
      for (const [other, b] of Object.entries(choices)) b.setAttribute('aria-pressed', String(other === name));
      start();
      draw();
    });
  }

  start();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="waiting"]')) mount(img);
