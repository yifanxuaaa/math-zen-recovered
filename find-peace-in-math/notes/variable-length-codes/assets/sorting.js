// The movable version of sorting.svg, drawn by tools/figures/variable-length-codes.py.
//
// Two short texts are compared the way memcmp compares them: their UTF-8 bytes
// from the left, one pair per step, until two bytes differ (or one text runs
// out). The answer is then checked against the order of the code points of
// the first characters that differ. Four pairs: a 2-byte against a 3-byte
// character, two 2-byte characters with the same lead byte, ASCII against a
// 2-byte character, and a 3-byte against a 4-byte one. Play runs the steps,
// Step runs one, Reset starts over. Nothing moves until a button is pressed;
// with reduced motion Play shows the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const PAIRS = [['Zoë', 'Zo✓'], ['Zoé', 'Zoë'], ['Zoz', 'Zoë'], ['Zo✓', 'Zo🙂']];
const X0 = 62;
const W = 30;
const PITCH = 33;
const ROW_A = 50;
const ROW_B = 104;
const GAP = 1000;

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
const hex = (b) => b.toString(16).padStart(2, '0');
const cpName = (cp) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
const utf8 = (s) => Array.from(new TextEncoder().encode(s));
// Each character with the index of its first byte and its length.
function spans(s) {
  const out = [];
  let i = 0;
  for (const ch of s) {
    const n = utf8(ch).length;
    out.push({ ch, i, n });
    i += n;
  }
  return out;
}

function addStyle() {
  if (document.getElementById('sorting-style')) return;
  const style = document.createElement('style');
  style.id = 'sorting-style';
  style.textContent = `
.live .sorting-tile { fill: var(--color-figure); stroke: var(--color-muted); stroke-width: 1; transition: fill 250ms; }
.live .sorting-tile.is-same { fill: color-mix(in srgb, var(--color-plot-goal) 22%, var(--color-figure)); }
.live .sorting-tile.is-diff { fill: color-mix(in srgb, var(--color-plot-rule) 20%, var(--color-figure)); stroke: var(--color-plot-rule); stroke-width: 1.6; }
.live svg text.sorting-hex { font-family: var(--font-mono); font-size: 12px; }
.live svg text.sorting-hex.is-read { fill: var(--color-ink); }
.live svg text.sorting-text { fill: var(--color-ink); font-size: 13px; }
.live svg text.sorting-char { fill: var(--color-ink); font-size: 11px; }
.live .sorting-bracket { fill: none; stroke: var(--color-muted); stroke-width: 1.2; }
.live svg text.sorting-mark { font-size: 13px; font-weight: 600; transition: opacity 250ms; }
.live svg text.sorting-mark.is-same { fill: var(--color-plot-goal); }
.live svg text.sorting-mark.is-diff { fill: var(--color-plot-rule); }
.live svg text.sorting-verdict { fill: var(--color-ink); font-size: 12px; font-weight: 600; transition: opacity 250ms; }
.live svg text.sorting-agree { fill: var(--color-plot-goal); font-size: 11px; transition: opacity 250ms; }
.live svg text.is-hidden { opacity: 0; }
.live .live-controls.sorting-controls button:disabled { opacity: 0.45; cursor: default; }
@media (prefers-reduced-motion: reduce) {
  .live .sorting-tile, .live svg text.sorting-mark, .live svg text.sorting-verdict, .live svg text.sorting-agree { transition: none; }
}`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 340 214', role: 'img', 'aria-label': 'Two texts as rows of UTF-8 bytes, one above the other, with their characters bracketed over and under the bytes. The bytes are compared column by column from the left until they differ; the smaller byte puts its text first, and the code points of the two characters give the same order.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  const body = view.appendChild(svg('g'));
  const verdict = view.appendChild(svg('text', { x: 170, y: 182, 'text-anchor': 'middle', class: 'sorting-verdict' }));
  const agree = view.appendChild(svg('text', { x: 170, y: 200, 'text-anchor': 'middle', class: 'sorting-agree' }));
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Pair'));
  const choices = PAIRS.map(([a, b], k) => {
    const button = html('button', null, `${a} · ${b}`);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(k === 0));
    choice.append(button);
    return button;
  });
  options.append(choice);

  const controls = html('div', 'live-controls sorting-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, say);

  let which = 0;
  let done = 0;
  let timer = 0;
  let pair = null;

  function build() {
    const [a, b] = PAIRS[which];
    const ab = utf8(a);
    const bb = utf8(b);
    let d = 0;
    while (d < Math.min(ab.length, bb.length) && ab[d] === bb[d]) d += 1;
    const steps = Math.min(d + 1, Math.max(ab.length, bb.length));
    body.replaceChildren();
    const rows = [[a, ab, ROW_A, true], [b, bb, ROW_B, false]].map(([s, bs, y, up]) => {
      body.append(svg('text', { x: 12, y: y + 18, class: 'sorting-text' }, s));
      const tiles = bs.map((byte, i) => {
        const x = X0 + i * PITCH;
        const rect = body.appendChild(svg('rect', { x, y, width: W, height: 26, rx: 3, class: 'sorting-tile' }));
        const text = body.appendChild(svg('text', { x: x + W / 2, y: y + 18, 'text-anchor': 'middle', class: 'sorting-hex' }, hex(byte)));
        return { rect, text };
      });
      for (const { ch, i, n } of spans(s)) {
        const x1 = X0 + i * PITCH;
        const x2 = X0 + (i + n - 1) * PITCH + W;
        const by = up ? y - 4 : y + 30;
        const t = up ? -5 : 5;
        body.append(svg('path', { d: `M${x1} ${by} V${by + t} H${x2} V${by}`, class: 'sorting-bracket' }));
        body.append(svg('text', { x: (x1 + x2) / 2, y: up ? y - 12 : y + 50, 'text-anchor': 'middle', class: 'sorting-char' }, ch));
      }
      return tiles;
    });
    const marks = [];
    for (let i = 0; i < steps; i += 1) {
      marks.push(body.appendChild(svg('text', { x: X0 + i * PITCH + W / 2, y: 94, 'text-anchor': 'middle', class: 'sorting-mark' })));
    }
    // The first characters that differ, for the code-point check.
    const ca = Array.from(a);
    const cb = Array.from(b);
    let c = 0;
    while (c < Math.min(ca.length, cb.length) && ca[c] === cb[c]) c += 1;
    pair = { a, b, ab, bb, d, steps, rows, marks, ca: ca[c], cb: cb[c] };
  }

  function draw() {
    const { a, b, ab, bb, d, steps, rows, marks, ca, cb } = pair;
    title.textContent = `${a} against ${b}, one byte at a time`;
    rows.forEach((tiles, r) => tiles.forEach(({ rect, text }, i) => {
      const read = i < done;
      rect.classList.toggle('is-same', read && i < d);
      rect.classList.toggle('is-diff', read && i === d);
      text.classList.toggle('is-read', read);
    }));
    marks.forEach((mark, i) => {
      const read = i < done;
      mark.classList.toggle('is-hidden', !read);
      mark.classList.toggle('is-same', i < d);
      mark.classList.toggle('is-diff', i === d);
      mark.textContent = i < d ? '=' : ab[d] < bb[d] ? '<' : '>';
    });
    const end = done === steps;
    const first = ab[d] < bb[d] ? a : b;
    verdict.classList.toggle('is-hidden', !end);
    agree.classList.toggle('is-hidden', !end);
    verdict.textContent = `bytes: ${hex(ab[d])} ${ab[d] < bb[d] ? '<' : '>'} ${hex(bb[d])}, so ${first} comes first`;
    const pa = ca.codePointAt(0);
    const pb = cb.codePointAt(0);
    agree.textContent = `code points: ${cpName(pa)} ${pa < pb ? '<' : '>'} ${cpName(pb)}, the same answer`;
    step.disabled = end;
    figure.classList.toggle('is-best', end);
    let text;
    if (done === 0) text = `memcmp compares the bytes from the left and stops at the first pair that differs. It knows nothing about characters. Step compares one pair of bytes.`;
    else {
      const i = done - 1;
      if (i < d) text = `Byte ${i + 1}: ${hex(ab[i])} and ${hex(bb[i])} are equal, so go on.`;
      else {
        text = `Byte ${i + 1}: ${hex(ab[i])} and ${hex(bb[i])} differ, and ${hex(Math.min(ab[i], bb[i]))} is smaller, so ${first} comes first. The characters there are ${ca}, ${cpName(pa)}, and ${cb}, ${cpName(pb)}: by code point the order is the same.`;
        const la = utf8(ca).length;
        const lb = utf8(cb).length;
        if (la !== lb) text += ` A shorter UTF-8 form means a smaller code point, and its first byte is smaller too.`;
        else if (d > 0 && ab[d - 1] >= 0xc0) text += ` Both are ${la}-byte characters with the same lead byte; the continuation byte holds the next bits of the code point, so it decides.`;
      }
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
    if (done < pair.steps) done += 1;
    draw();
    if (done < pair.steps) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === pair.steps) {
      done = 0;
      draw();
    }
    if (reduce) {
      done = pair.steps;
      return draw();
    }
    play.textContent = 'Pause';
    timer = setTimeout(tick, done === 0 ? 350 : 0);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < pair.steps) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  choices.forEach((button, k) => button.addEventListener('click', () => {
    stop();
    which = k;
    choices.forEach((other, j) => other.setAttribute('aria-pressed', String(j === k)));
    build();
    done = 0;
    draw();
  }));

  build();
  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="sorting"]')) mount(img);
