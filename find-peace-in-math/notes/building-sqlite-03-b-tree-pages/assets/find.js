// The movable version of find.svg: three ways to find the row with rowid r in pets.db.
// The pages, their kinds and the rowids on each leaf come from pets.db (made by the tagged
// make.sh) and from minisql's `.rows 2` trace at tag minisql-03; the directory is page 2, the root,
// with its real child page numbers and dividers. Each step is one page read. Nothing moves
// until Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-03-b-tree-pages.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 336\" width=\"400\" height=\"336\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>pets.db, page by page: where is row 300?</title>\n<desc>The 12 pages of pets.db in file order: page 1 holds the schema, page 2 the root of table pets, pages 3 to 6 and 9 to 12 its leaves, and pages 7 and 8 the overflow pages of row 700, which hold the rest of its photo. Nothing has been read yet.</desc>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">pets.db: 12 pages of 4,096 bytes</text>\n<text x=\"8.0\" y=\"44.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"find-q\" font-size=\"13\">Where is rowid 300?</text>\n<text x=\"392.0\" y=\"44.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"find-reads\" font-size=\"13\" font-weight=\"600\">page reads: 0</text>\n<rect x=\"8.0\" y=\"56.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"find-p1\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"75.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">1 · schema</text>\n<rect x=\"105.0\" y=\"56.0\" width=\"92.0\" height=\"50.0\" fill=\"#e5efe6\" id=\"find-p2\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"75.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">2 · root</text>\n<rect x=\"202.0\" y=\"56.0\" width=\"92.0\" height=\"50.0\" fill=\"#e2e8f3\" id=\"find-p3\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"75.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">3 · leaf</text>\n<text x=\"248.0\" y=\"95.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"find-r3\" font-size=\"13\" opacity=\"0\">1–222</text>\n<rect x=\"299.0\" y=\"56.0\" width=\"92.0\" height=\"50.0\" fill=\"#e2e8f3\" id=\"find-p4\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"75.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">4 · leaf</text>\n<text x=\"345.0\" y=\"95.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"find-r4\" font-size=\"13\" opacity=\"0\">223–437</text>\n<rect x=\"8.0\" y=\"112.0\" width=\"92.0\" height=\"50.0\" fill=\"#e2e8f3\" id=\"find-p5\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">5 · leaf</text>\n<text x=\"54.0\" y=\"151.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"find-r5\" font-size=\"13\" opacity=\"0\">438–653</text>\n<rect x=\"105.0\" y=\"112.0\" width=\"92.0\" height=\"50.0\" fill=\"#e2e8f3\" id=\"find-p6\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">6 · leaf</text>\n<text x=\"151.0\" y=\"151.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"find-r6\" font-size=\"13\" opacity=\"0\">654–771</text>\n<rect x=\"202.0\" y=\"112.0\" width=\"92.0\" height=\"50.0\" fill=\"#f3e6d4\" id=\"find-p7\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">7 · overflow</text>\n<rect x=\"299.0\" y=\"112.0\" width=\"92.0\" height=\"50.0\" fill=\"#f3e6d4\" id=\"find-p8\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">8 · overflow</text>\n<rect x=\"8.0\" y=\"168.0\" width=\"92.0\" height=\"50.0\" fill=\"#e2e8f3\" id=\"find-p9\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"187.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">9 · leaf</text>\n<text x=\"54.0\" y=\"207.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"find-r9\" font-size=\"13\" opacity=\"0\">772–986</text>\n<rect x=\"105.0\" y=\"168.0\" width=\"92.0\" height=\"50.0\" fill=\"#e2e8f3\" id=\"find-p10\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"187.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">10 · leaf</text>\n<text x=\"151.0\" y=\"207.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"find-r10\" font-size=\"13\" opacity=\"0\">987–1201</text>\n<rect x=\"202.0\" y=\"168.0\" width=\"92.0\" height=\"50.0\" fill=\"#e2e8f3\" id=\"find-p11\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"187.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">11 · leaf</text>\n<text x=\"248.0\" y=\"207.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"find-r11\" font-size=\"13\" opacity=\"0\">1202–1416</text>\n<rect x=\"299.0\" y=\"168.0\" width=\"92.0\" height=\"50.0\" fill=\"#e2e8f3\" id=\"find-p12\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"187.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">12 · leaf</text>\n<text x=\"345.0\" y=\"207.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"find-r12\" font-size=\"13\" opacity=\"0\">1417–1600</text>\n<g id=\"find-dir\" opacity=\"0\">\n<text x=\"8.0\" y=\"240.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">Page 2 as a directory: leaf ≤ largest rowid on it</text>\n<rect x=\"8.0\" y=\"252.0\" width=\"92.0\" height=\"22.0\" fill=\"#ffffff\" id=\"find-d0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"268.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">p3 ≤ 222</text>\n<rect x=\"105.0\" y=\"252.0\" width=\"92.0\" height=\"22.0\" fill=\"#ffffff\" id=\"find-d1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"268.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">p4 ≤ 437</text>\n<rect x=\"202.0\" y=\"252.0\" width=\"92.0\" height=\"22.0\" fill=\"#ffffff\" id=\"find-d2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"268.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">p5 ≤ 653</text>\n<rect x=\"299.0\" y=\"252.0\" width=\"92.0\" height=\"22.0\" fill=\"#ffffff\" id=\"find-d3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"268.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">p6 ≤ 771</text>\n<rect x=\"8.0\" y=\"280.0\" width=\"92.0\" height=\"22.0\" fill=\"#ffffff\" id=\"find-d4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"296.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">p9 ≤ 986</text>\n<rect x=\"105.0\" y=\"280.0\" width=\"92.0\" height=\"22.0\" fill=\"#ffffff\" id=\"find-d5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"296.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">p10 ≤ 1,201</text>\n<rect x=\"202.0\" y=\"280.0\" width=\"92.0\" height=\"22.0\" fill=\"#ffffff\" id=\"find-d6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"296.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">p11 ≤ 1,416</text>\n<rect x=\"299.0\" y=\"280.0\" width=\"92.0\" height=\"22.0\" fill=\"#ffffff\" id=\"find-d7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"296.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\">p12: the rest</text>\n</g>\n<text x=\"8.0\" y=\"326.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"find-foot\" font-size=\"13\">Pick a way to look, then Play or Step.</text>\n</svg>\n";
const FIND = {"scan": {"300": [{"read": 2, "found": false, "text": "Read page 2: an interior page. It holds no rows, so read on."}, {"read": 3, "found": false, "text": "Read page 3: rows 1–222. Not here."}, {"read": 4, "found": true, "text": "Read page 4: rows 223–437. Row 300 is here, after 3 page reads. Reading pages until the row turns up can cost a read of every page of the table: on big.db, 11,140 of them."}], "1000": [{"read": 2, "found": false, "text": "Read page 2: an interior page. It holds no rows, so read on."}, {"read": 3, "found": false, "text": "Read page 3: rows 1–222. Not here."}, {"read": 4, "found": false, "text": "Read page 4: rows 223–437. Not here."}, {"read": 5, "found": false, "text": "Read page 5: rows 438–653. Not here."}, {"read": 6, "found": false, "text": "Read page 6: rows 654–771. Not here."}, {"read": 7, "found": false, "text": "Read page 7: an overflow page, part of the photo of row 700. No rows here."}, {"read": 8, "found": false, "text": "Read page 8: an overflow page, part of the photo of row 700. No rows here."}, {"read": 9, "found": false, "text": "Read page 9: rows 772–986. Not here."}, {"read": 10, "found": true, "text": "Read page 10: rows 987–1201. Row 1000 is here, after 9 page reads. Reading pages until the row turns up can cost a read of every page of the table: on big.db, 11,140 of them."}], "1600": [{"read": 2, "found": false, "text": "Read page 2: an interior page. It holds no rows, so read on."}, {"read": 3, "found": false, "text": "Read page 3: rows 1–222. Not here."}, {"read": 4, "found": false, "text": "Read page 4: rows 223–437. Not here."}, {"read": 5, "found": false, "text": "Read page 5: rows 438–653. Not here."}, {"read": 6, "found": false, "text": "Read page 6: rows 654–771. Not here."}, {"read": 7, "found": false, "text": "Read page 7: an overflow page, part of the photo of row 700. No rows here."}, {"read": 8, "found": false, "text": "Read page 8: an overflow page, part of the photo of row 700. No rows here."}, {"read": 9, "found": false, "text": "Read page 9: rows 772–986. Not here."}, {"read": 10, "found": false, "text": "Read page 10: rows 987–1201. Not here."}, {"read": 11, "found": false, "text": "Read page 11: rows 1202–1416. Not here."}, {"read": 12, "found": true, "text": "Read page 12: rows 1417–1600. Row 1600 is here, after 11 page reads. Reading pages until the row turns up can cost a read of every page of the table: on big.db, 11,140 of them."}]}, "guess": {"300": [{"read": 4, "found": true, "text": "The first leaves hold about 215 rows, so row 300 should be on leaf ⌈300 ÷ 215⌉ = 2. If the leaves followed the root in order, that is page 2 + 2 = 4. Read it: rows 223–437. Lucky: 1 read. It worked only because every leaf before it holds about 215 rows."}], "1000": [{"read": 7, "found": false, "text": "The first leaves hold about 215 rows, so row 1000 should be on leaf ⌈1000 ÷ 215⌉ = 5. If the leaves followed the root in order, that is page 2 + 5 = 7. Read it: it is an overflow page, the photo of row 700, not a leaf. Pages are not kept in order in the file, so a page number cannot be worked out."}], "1600": [{"read": 10, "found": false, "text": "The first leaves hold about 215 rows, so row 1600 should be on leaf ⌈1600 ÷ 215⌉ = 8. If the leaves followed the root in order, that is page 2 + 8 = 10. Read it: rows 987–1201: the wrong page. Page 6 holds only 118 rows (the photo takes room) and pages 7 and 8 hold the photo, so every guess after them is off, and nothing says where to look instead."}]}, "directory": {"300": [{"read": 2, "found": false, "dir": true, "text": "Read page 2, the root. It is a directory: for each leaf, its page number and the largest rowid on it. (The last leaf takes everything larger.)"}, {"read": 4, "found": true, "dir": true, "pick": 1, "text": "300 ≤ 437, the first entry at least 300: go to page 4. Read it: rows 223–437, and row 300 is there. 2 page reads, for any row."}], "1000": [{"read": 2, "found": false, "dir": true, "text": "Read page 2, the root. It is a directory: for each leaf, its page number and the largest rowid on it. (The last leaf takes everything larger.)"}, {"read": 10, "found": true, "dir": true, "pick": 5, "text": "1000 ≤ 1201, the first entry at least 1000: go to page 10. Read it: rows 987–1201, and row 1000 is there. 2 page reads, for any row."}], "1600": [{"read": 2, "found": false, "dir": true, "text": "Read page 2, the root. It is a directory: for each leaf, its page number and the largest rowid on it. (The last leaf takes everything larger.)"}, {"read": 12, "found": true, "dir": true, "pick": 7, "text": "1600 is larger than 1416, the last entry: go to page 12. Read it: rows 1417–1600, and row 1600 is there. 2 page reads, for any row."}]}};
const PAGES = 12;
const KINDS = {"1": "schema", "2": "root", "3": "leaf", "4": "leaf", "5": "leaf", "6": "leaf", "7": "overflow", "8": "overflow", "9": "leaf", "10": "leaf", "11": "leaf", "12": "leaf"};
const ROWS = [300, 1000, 1600];
const NDIR = 8;
const NS = 'http://www.w3.org/2000/svg';
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const svgEl = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
const still = matchMedia('(prefers-reduced-motion: reduce)');
const num = (n) => n.toLocaleString('en-US');
const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3; // a frame can come before the step began
function addStyle(id, css) {
  if (document.getElementById(id)) return;
  const style = html('style');
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}
// The same drawing as the plain picture, inline so it can move. The site's .live styles
// colour every text muted; the drawing's own colours are kept as inline styles.
function inline(markup) {
  const box = document.createElement('template');
  box.innerHTML = markup;
  const view = box.content.querySelector('svg');
  view.removeAttribute('width');
  view.removeAttribute('height');
  for (const t of view.querySelectorAll('text')) t.style.fill = t.getAttribute('fill');
  return view;
}
function controls(extra = []) {
  const bar = html('div', 'live-controls');
  const make = (text) => { const b = html('button', null, text); b.type = 'button'; bar.append(b); return b; };
  const out = { bar, play: make('Play'), step: make('Step'), reset: make('Reset') };
  for (const node of extra) bar.append(node);
  return out;
}
// A row of choice buttons (.live-choice): returns the box and the buttons.
function choices(label, names) {
  const box = html('div', 'live-choice');
  box.append(html('span', null, label));
  const buttons = names.map((name) => { const b = html('button', null, name); b.type = 'button'; box.append(b); return b; });
  const options = html('div', 'live-options');
  options.append(box);
  return { options, buttons };
}
// Shows step `at` of `count`. Moving into a step takes dur(at) ms, drawn by render(at, t)
// with t from 0 to 1; with reduced motion every step appears at once. Play runs the steps
// with a pause between them, Step shows the next one, Reset goes back to the start.
function stepper({ count, render, dur = () => 600, gap = () => 1300, ui }) {
  let at = 0;
  let t = 1;
  let playing = false;
  let raf = 0;
  let timer = 0;
  let began = 0;
  const last = () => (typeof count === 'function' ? count() : count) - 1;
  const draw = () => {
    render(at, t);
    ui.step.disabled = at >= last() && t >= 1;
  };
  function halt() {
    playing = false;
    clearTimeout(timer);
    ui.play.textContent = 'Play';
  }
  function settle() {
    cancelAnimationFrame(raf);
    t = 1;
  }
  function frame(now) {
    t = Math.min(1, (now - began) / dur(at));
    draw();
    if (t < 1) raf = requestAnimationFrame(frame);
    else if (playing) timer = setTimeout(next, gap(at));
  }
  function go(i) {
    settle();
    clearTimeout(timer);
    at = i;
    if (still.matches || dur(at) <= 0) {
      t = 1;
      draw();
      if (playing) timer = setTimeout(next, gap(at));
    } else {
      t = 0;
      began = performance.now();
      draw();
      raf = requestAnimationFrame(frame);
    }
  }
  function next() {
    if (at >= last()) { halt(); draw(); return; }
    go(at + 1);
  }
  ui.play.addEventListener('click', () => {
    if (playing) { halt(); return; }
    playing = true;
    ui.play.textContent = 'Pause';
    if (at >= last()) go(0);
    else if (t < 1) { /* the move in progress carries on, then the next step */ } else next();
  });
  ui.step.addEventListener('click', () => {
    halt();
    if (t < 1) { settle(); draw(); } else next();
  });
  ui.reset.addEventListener('click', () => {
    halt();
    settle();
    at = 0;
    draw();
  });
  draw();
  return { jump(i) { halt(); go(i); }, get at() { return at; }, redraw: draw };
}
// Elements drawn with data-at="k" appear at step k (fading in during that step) and stay;
// with data-only they show at step k alone, at the opacity in data-glow.
function reveal(group, at, t) {
  for (const node of group.querySelectorAll('[data-at]')) {
    const k = Number(node.dataset.at);
    const only = node.dataset.only === '1';
    const full = Number(node.dataset.glow ?? 1);
    const on = only ? at === k : at >= k;
    node.setAttribute('opacity', on ? (at === k && k > 0 ? ease(t) : 1) * full : 0);
  }
}

const METHODS = ['scan', 'guess', 'directory'];
const INTRO = {
  scan: (r) => `Read the pages one by one, from page 2, until one holds row ${num(r)}. Press Play or Step.`,
  guess: (r) => `Rows are stored in rowid order. Work out which page row ${num(r)} must be on, and read only that page. Press Play or Step.`,
  directory: (r) => `Keep one page that says where the rows are. Read it first, then the one page it names. Press Play or Step.`,
};
function mount(img) {
  const figure = html('figure', 'live find-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The pages of pets.db, and the pages read while looking for one row.');
  const q = (id) => view.getElementById(id);
  const how = choices('Look', ['Read every page', 'Guess the page', 'Use a directory']);
  const which = choices('Row', ROWS.map(num));
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, how.options, which.options, ui.bar, say);
  let m = 0;
  let r = 0;
  const steps = () => FIND[METHODS[m]][String(ROWS[r])];

  function render(at, t) {
    how.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === m)));
    which.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === r)));
    const list = steps();
    const done = list.slice(0, at);
    const now = at > 0 ? list[at - 1] : null;
    const read = new Set(done.map((s) => s.read));
    for (let n = 1; n <= PAGES; n++) {
      const box = q(`find-p${n}`);
      const current = now && now.read === n;
      box.setAttribute('stroke', current ? (now.found ? '#2d6a4f' : '#b2573f') : read.has(n) ? '#26392f' : '#5d6b60');
      box.setAttribute('stroke-width', current ? 2.6 : read.has(n) ? 1.4 : 1);
      box.setAttribute('opacity', at === 0 || read.has(n) ? 1 : 0.55);
      if (KINDS[n] === 'leaf') {
        const k = read.has(n) ? (current ? ease(t) : 1) : 0;
        q(`find-r${n}`).setAttribute('opacity', k);
      }
    }
    // The directory is drawn only for the way that uses it: faint until page 2 is read.
    const dir = METHODS[m] === 'directory' && at >= 1;
    q('find-dir').setAttribute('opacity', METHODS[m] !== 'directory' ? 0 : dir ? 1 : 0.4);
    for (let i = 0; i < NDIR; i++) {
      const picked = dir && now && now.pick === i;
      q(`find-d${i}`).setAttribute('stroke', picked ? '#2d6a4f' : '#d3d9c6');
      q(`find-d${i}`).setAttribute('stroke-width', picked ? 2.2 : 1);
    }
    q('find-q').textContent = `Where is the row with rowid ${num(ROWS[r])}?`;
    q('find-reads').textContent = `page reads: ${at}`;
    q('find-foot').textContent = now && now.found ? `Found row ${num(ROWS[r])} on page ${now.read}.` : at === list.length ? 'Not found where it was looked for.' : '';
    const text = at === 0 ? INTRO[METHODS[m]](ROWS[r]) : now.text;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => steps().length + 1, render, dur: () => 450, gap: () => 1500, ui });
  how.buttons.forEach((b, i) => b.addEventListener('click', () => { m = i; run.jump(0); }));
  which.buttons.forEach((b, i) => b.addEventListener('click', () => { r = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="find"]')) mount(img);
