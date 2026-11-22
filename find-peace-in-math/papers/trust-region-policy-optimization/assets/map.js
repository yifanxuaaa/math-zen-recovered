// The moving version of map.svg: the map of "Why it works".
//
// Seven cards, one for each link of the argument, joined by arrows in the
// order the page proves them. Each card is a real link to its statement on the
// page. Pointing at a card, or moving to it with the keyboard, lights it and the
// arrow into it. Play lights the chain one link at a time with a sentence for
// each; it never starts by itself, and with reduced motion each press shows the
// next link. On a wide column the cards sit in rows of three; on a narrow one,
// in a single column. The dashed arrow is the step from the theory to the
// algorithm, where the guarantee does not carry over. Without JavaScript the
// plain picture, drawn by tools/figures/trpo-argument.py, stays.
const NS = 'http://www.w3.org/2000/svg';
const STEP_MS = 3200;
// Glyphs on a 32 × 32 grid, drawn in the card's colour.
const GLYPHS = {
  sum: '<path d="M4 26.5H28" stroke-opacity="0.45"/><path d="M6.5 25V16.5h4V25M13.5 16.5v4h4v-4M20.5 20.5V8.5h4v12" fill="currentColor" fill-opacity="0.18"/><path d="M10.5 16.5h3M17.5 20.5h3" stroke-dasharray="1.5 1.5"/>',
  touch: '<path d="M4 25Q16 -1 28 25"/><path d="M8 25Q16 1 24 25" stroke-dasharray="2.5 2"/><circle cx="16" cy="12" r="2" fill="currentColor" stroke="none"/>',
  fork: '<path d="M4 16H13"/><path d="M13 16C19 16 20 8 28 8"/><path d="M13 16C19 16 20 24 28 24" stroke-dasharray="2.5 2"/><circle cx="13" cy="16" r="2.4" fill="currentColor" stroke="none"/>',
  square: '<path d="M4 24.5H28" stroke-opacity="0.45"/><path d="M6 6Q16 39 26 6"/><circle cx="16" cy="22.5" r="2" fill="currentColor" stroke="none"/>',
  bumps: '<path d="M3 25C8 25 9 9 13 9S18 25 23 25"/><path d="M9 25C14 25 15 12 19 12S24 25 29 25" stroke-dasharray="2.5 2"/>',
  stairs: '<path d="M4 26H10V20H16V14H22V8H28"/><circle cx="10" cy="20" r="1.8" fill="currentColor" stroke="none"/><circle cx="16" cy="14" r="1.8" fill="currentColor" stroke="none"/><circle cx="22" cy="8" r="1.8" fill="currentColor" stroke="none"/>',
  ball: '<circle cx="16" cy="16" r="11" stroke-dasharray="2.5 2.2"/><path d="M16 16L23.5 8.5M18.6 8.6h4.9v4.9"/><circle cx="16" cy="16" r="2" fill="currentColor" stroke="none"/>',
};
// The chain. _x and ^x (or _{…}, ^{…}) are a subscript and a superscript.
const STEPS = [
  {
    id: 'performance-difference', kicker: '1 · exact', name: 'Performance difference', glyph: 'sum',
    line: 'The new return is the old one plus the old advantages, added up along the new walk.',
    say: 'η(π̃) = η(π) + E_{τ∼π̃}[Σ γ^t A_π(s_t, a_t)]. Exact, but the states come from π̃, which has not been run yet.',
  },
  {
    id: 'surrogate', kicker: '2 · approximation', name: 'Surrogate', glyph: 'touch',
    line: 'The same sum on the old policy’s states: easy to estimate, exact to first order.',
    say: 'L_π(π̃) puts ρ_π where ρ_{π̃} was. It equals η at π̃ = π and has the same gradient there; what it misses is how π̃ changes where the walk goes.',
  },
  {
    id: 'coupling', kicker: '3 · lemma', name: 'Coupling', glyph: 'fork',
    line: 'With shared dice, the two walks stay together until they first disagree.',
    say: 'If P(a ≠ ã | s) ≤ α, the walks agree until their first disagreement, so at step t the state gap is at most P(n_t > 0) · 4αε ≤ (1 − (1 − α)^t) · 4αε.',
  },
  {
    id: 'policy-improvement-bound', kicker: '4 · Theorem 1', name: 'Improvement bound', glyph: 'square',
    line: 'Add up those gaps: the surrogate is off by at most a constant times α².',
    say: 'Summing γ^t times the gaps: η(π̃) ≥ L_π(π̃) − 4εγα² / (1 − γ)², with α the largest total-variation distance between π and π̃.',
  },
  {
    id: 'kl-bound', kicker: '5 · Pinsker', name: 'KL bound', glyph: 'bumps',
    line: 'Total variation squared is at most KL, so the penalty can be paid in KL.',
    say: 'D_{TV}² ≤ D_{KL} gives η(π̃) ≥ L_π(π̃) − C · D_{KL}^{max}(π, π̃), with C = 4εγ / (1 − γ)².',
  },
  {
    id: 'monotonic-improvement', kicker: '6 · guarantee', name: 'Monotonic improvement', glyph: 'stairs',
    line: 'Maximize the surrogate minus the penalty: the return never goes down.',
    say: 'The bound touches η at the current policy and lies below it everywhere else, so the policy that maximizes it has η at least as high: η(π_0) ≤ η(π_1) ≤ η(π_2) ≤ …',
  },
  {
    id: 'trust-region-problem', kicker: 'in practice', name: 'Trust region', glyph: 'ball', practice: true,
    line: 'Swap the penalty for a limit δ on the average KL, and solve it approximately.',
    say: 'With the theory’s C the steps are tiny, so TRPO maximizes L_π(π̃) subject to an average KL ≤ δ. That is fast, and the guarantee no longer holds exactly.',
  },
];
const WIRES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]];

const STYLE = `
.tmap { container-type: inline-size; }
.tmap-board { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px; margin: 2px 0 0; }
@container (min-width: 560px) {
  .tmap-board { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 30px 30px; }
  .tmap-board > .tmap-card:nth-of-type(7) { grid-column: 3; grid-row: 3; }
  .tmap-board > .tmap-legend { grid-column: 1 / span 2; grid-row: 3; }
}
.tmap-wires { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.tmap-wire { fill: none; stroke: var(--color-muted); stroke-opacity: 0.55; stroke-width: 1.25; stroke-linecap: round; stroke-linejoin: round; transition: stroke var(--dur-short), stroke-opacity var(--dur-short), stroke-width var(--dur-short); }
.tmap-wire.is-dashed { stroke-dasharray: 4 4; }
.tmap-wire.is-on { stroke: var(--color-math-ink); stroke-opacity: 1; stroke-width: 1.75; }
.prose a.tmap-card { position: relative; z-index: 1; display: grid; grid-template-columns: 30px minmax(0, 1fr); column-gap: 10px; align-content: start; align-items: center; padding: 12px 14px 14px; border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-sm); background: var(--color-surface); color: var(--color-ink); text-decoration: none; transition: border-color var(--dur-short) var(--ease-out), background-color var(--dur-short) var(--ease-out), box-shadow var(--dur-short) var(--ease-out), opacity var(--dur-medium) var(--ease-out); }
.prose a.tmap-card.is-practice { border-style: dashed; }
.prose a.tmap-card:hover, .prose a.tmap-card:focus-visible, .prose a.tmap-card.is-on { border-color: var(--color-math-ink); background: color-mix(in oklch, var(--color-math-soft) 55%, var(--color-surface)); box-shadow: 0 1px 2px var(--color-shadow), 0 8px 20px var(--color-shadow); }
.prose a.tmap-card:focus-visible { outline: var(--rule-focus) solid var(--color-focus); outline-offset: 2px; }
.tmap.is-playing a.tmap-card:not(.is-on):not(.is-seen) { opacity: 0.42; }
.tmap-glyph { display: grid; place-items: center; width: 30px; height: 30px; border-radius: var(--radius-tile); background: var(--color-paper); color: var(--color-muted); transition: color var(--dur-short), background-color var(--dur-short); }
.tmap-glyph svg { width: 22px; height: 22px; overflow: visible; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.prose a.tmap-card:hover .tmap-glyph, .prose a.tmap-card:focus-visible .tmap-glyph, .prose a.tmap-card.is-on .tmap-glyph, .prose a.tmap-card.is-seen .tmap-glyph { color: var(--color-math-ink); background: var(--color-figure); }
.tmap-kicker { color: var(--color-muted); font-size: var(--text-xs); line-height: 1.4; letter-spacing: 0.02em; }
.tmap-name { grid-column: 1 / -1; margin-top: 8px; font-size: var(--text-md); font-weight: 600; line-height: 1.3; }
.tmap-line { grid-column: 1 / -1; margin-top: 3px; color: var(--color-muted); font-size: var(--text-sm); line-height: 1.5; }
.prose .tmap-legend { display: flex; flex-wrap: wrap; align-content: center; gap: var(--space-2xs) var(--space-md); margin: 0; padding: 0; list-style: none; color: var(--color-muted); font-size: var(--text-xs); }
.prose .tmap-legend li { display: flex; align-items: center; gap: var(--space-xs); margin: 0; }
.tmap-legend i { width: 22px; border-top: 1.5px solid var(--color-muted); }
.tmap-legend i.is-dashed { border-top-style: dashed; }
.tmap .live-controls { margin-top: var(--space-md); }
.tmap .live-say { margin-top: var(--space-xs); }
.tmap sub, .tmap sup { font-size: 0.72em; line-height: 0; }
@container (max-width: 559px) {
  .prose a.tmap-card { grid-template-columns: 30px minmax(0, 1fr); grid-template-rows: auto auto auto; row-gap: 0; padding: 10px 14px 12px 12px; }
  .tmap-glyph { grid-row: 1 / span 2; align-self: center; }
  .tmap-name { grid-column: 2; margin-top: 0; }
}
@media (prefers-reduced-motion: reduce) { .tmap-wire, .prose a.tmap-card, .tmap-glyph { transition: none; } }
`;

const svg = (tag, attrs = {}) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
// Text with _x or _{…} for a subscript and ^x or ^{…} for a superscript.
function rich(node, text) {
  node.replaceChildren();
  for (const part of text.split(/([_^](?:\{[^}]*\}|[^\s{]))/u)) {
    if (!part) continue;
    if ((part[0] === '_' || part[0] === '^') && part.length > 1) {
      node.append(html(part[0] === '_' ? 'sub' : 'sup', null, part.slice(1).replace(/^\{|\}$/g, '')));
    } else node.append(part);
  }
  return node;
}

// An arrow from card a to card b, in the board's coordinates: straight along a
// row or down a column, or down, across and down again to the next row.
function route(a, b) {
  const pad = 5;
  const r = 9;
  const ax = (a.left + a.right) / 2;
  const bx = (b.left + b.right) / 2;
  if (Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < 4 && b.left > a.right) {
    const y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2;
    return { d: `M${a.right + pad} ${y}H${b.left - pad}`, head: [b.left - pad, y, 1, 0] };
  }
  const y0 = a.bottom + pad;
  const y1 = b.top - pad;
  if (Math.abs(ax - bx) < 4) return { d: `M${ax} ${y0}V${y1}`, head: [bx, y1, 0, 1] };
  const mid = (a.bottom + b.top) / 2;
  const s = bx < ax ? -1 : 1;
  return {
    d: `M${ax} ${y0}V${mid - r}Q${ax} ${mid} ${ax + s * r} ${mid}H${bx - s * r}Q${bx} ${mid} ${bx} ${mid + r}V${y1}`,
    head: [bx, y1, 0, 1],
  };
}
const chevron = ([x, y, dx, dy]) => `M${x - 5 * dx - 4 * dy} ${y - 5 * dy - 4 * dx}L${x} ${y}L${x - 5 * dx + 4 * dy} ${y - 5 * dy + 4 * dx}`;

function mount(img) {
  if (!document.getElementById('tmap-style')) {
    const style = html('style');
    style.id = 'tmap-style';
    style.textContent = STYLE;
    document.head.append(style);
  }
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live live-wide tmap');
  const nav = html('nav');
  nav.setAttribute('aria-label', 'The argument of “Why it works”, step by step');
  const board = html('div', 'tmap-board');
  const wires = svg('svg', { class: 'tmap-wires', 'aria-hidden': 'true' });
  board.append(wires);
  const cards = STEPS.map((step) => {
    const card = html('a', `tmap-card${step.practice ? ' is-practice' : ''}`);
    card.href = `#${step.id}`;
    const glyph = html('span', 'tmap-glyph');
    const icon = svg('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true' });
    icon.innerHTML = GLYPHS[step.glyph];
    glyph.append(icon);
    card.append(glyph, html('span', 'tmap-kicker', step.kicker), html('span', 'tmap-name', step.name), html('span', 'tmap-line', step.line));
    board.append(card);
    return card;
  });
  const legend = html('ul', 'tmap-legend');
  for (const [dashed, label] of [[false, 'a proved step'], [true, 'a practical choice: the guarantee does not carry over']]) {
    const li = html('li');
    li.append(html('i', dashed ? 'is-dashed' : null), label);
    legend.append(li);
  }
  board.append(legend);
  nav.append(board);

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play the argument');
  play.type = 'button';
  controls.append(play);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  const idle = 'Seven links from an exact identity to the algorithm. Point at one to see what it rests on; follow it to its proof.';
  say.textContent = idle;
  figure.append(nav, controls, say);

  let paths = [];
  function layout() {
    const box = board.getBoundingClientRect();
    if (!box.width) return;
    const rect = (card) => {
      const r = card.getBoundingClientRect();
      return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top };
    };
    wires.replaceChildren();
    paths = WIRES.map(([i, j]) => {
      const { d, head } = route(rect(cards[i]), rect(cards[j]));
      const path = svg('path', { d: `${d}${chevron(head)}`, class: `tmap-wire${STEPS[j].practice ? ' is-dashed' : ''}` });
      wires.append(path);
      return path;
    });
    paint();
  }

  let hover = -1;
  let at = -1; // the link Play has reached
  let running = false;
  let timer = 0;
  function paint() {
    const lit = hover >= 0 ? hover : at;
    WIRES.forEach(([, j], k) => paths[k]?.classList.toggle('is-on', j === lit));
    cards.forEach((card, i) => {
      card.classList.toggle('is-on', i === at);
      card.classList.toggle('is-seen', at >= 0 && i < at);
    });
    figure.classList.toggle('is-playing', at >= 0);
  }
  function show(i) {
    at = i;
    paint();
    rich(say, `${i + 1} of ${STEPS.length}. ${STEPS[i].say}`);
  }
  function stop(done) {
    running = false;
    clearTimeout(timer);
    play.textContent = done ? 'Replay' : at >= 0 ? 'Play on' : 'Play the argument';
  }
  function advance() {
    if (at + 1 >= STEPS.length) return stop(true);
    show(at + 1);
    if (reduce) {
      play.textContent = at + 1 >= STEPS.length ? 'Replay' : 'Next link';
      return;
    }
    timer = setTimeout(advance, STEP_MS);
  }
  play.addEventListener('click', () => {
    if (running) return stop(false);
    if (at + 1 >= STEPS.length) { at = -1; paint(); }
    if (reduce) return advance();
    running = true;
    play.textContent = 'Pause';
    advance();
  });
  cards.forEach((card, i) => {
    const on = () => { hover = i; paint(); };
    const off = () => { if (hover === i) { hover = -1; paint(); } };
    card.addEventListener('pointerenter', on);
    card.addEventListener('pointerleave', off);
    card.addEventListener('focus', on);
    card.addEventListener('blur', off);
  });

  (img.closest('p') ?? img).replaceWith(figure);
  new ResizeObserver(layout).observe(board);
  layout();
}

for (const img of document.querySelectorAll('img[data-live="map"]')) mount(img);
