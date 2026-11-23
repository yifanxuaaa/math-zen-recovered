// The movable version of pushpull.svg: take the first 3 rows of pets, by the walk and by the cursor.
// The walk's page reads are those of minisql (tag minisql-05) running `.count pets` with
// MINISQL_TRACE=1: the walk reads every page whatever the function it calls does with them. The
// cursor's are the first reads of `SELECT * FROM pets`, up to its third row. big.db's numbers
// come from the same two runs on big.db. Nothing moves until Play or Step.
// Written by math-zen/tools/figures/building-sqlite-05-full-table-scan.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 250\" width=\"400\" height=\"250\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Stop after 3 rows: the walk against the cursor</title>\n<desc>Left, Lesson 3's walk: it reads the pages of pets, 2, 3, 4, 5, 6, 9, 10, 11, 12, and calls your code with each one. Right, the cursor: your code asks for one row at a time and stops after 3. Below each, the page reads and the rows used.</desc>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">Wanted: the first 3 rows of pets</text>\n<text x=\"8.0\" y=\"48.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">The walk calls you</text>\n<text x=\"8.0\" y=\"66.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">push: its loop, your function</text>\n<rect x=\"8.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"pp-push2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"17.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">2</text>\n<rect x=\"28.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-push3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"37.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">3</text>\n<rect x=\"48.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-push4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"57.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4</text>\n<rect x=\"68.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-push5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"77.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">5</text>\n<rect x=\"88.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-push6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"97.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6</text>\n<rect x=\"108.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-push9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"117.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">9</text>\n<rect x=\"128.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-push10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"137.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">10</text>\n<rect x=\"148.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-push11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"157.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">11</text>\n<rect x=\"168.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-push12\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"177.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">12</text>\n<text x=\"8.0\" y=\"128.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pp-push-reads\" font-size=\"13\" font-weight=\"600\">page reads: 0</text>\n<text x=\"8.0\" y=\"148.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pp-push-rows\" font-size=\"13\">rows you used: 0</text>\n<text x=\"8.0\" y=\"168.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"pp-push-now\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"186.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"pp-push-now2\" font-size=\"13\"></text>\n<text x=\"208.0\" y=\"48.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">You call the cursor</text>\n<text x=\"208.0\" y=\"66.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"13\">pull: your loop, its functions</text>\n<rect x=\"208.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"pp-pull2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"217.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">2</text>\n<rect x=\"228.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-pull3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"237.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">3</text>\n<rect x=\"248.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-pull4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"257.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4</text>\n<rect x=\"268.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-pull5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"277.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">5</text>\n<rect x=\"288.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-pull6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"297.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6</text>\n<rect x=\"308.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-pull9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"317.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">9</text>\n<rect x=\"328.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-pull10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"337.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">10</text>\n<rect x=\"348.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-pull11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"357.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">11</text>\n<rect x=\"368.0\" y=\"78.0\" width=\"18.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"pp-pull12\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\" opacity=\"0.4\"/>\n<text x=\"377.0\" y=\"96.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">12</text>\n<text x=\"208.0\" y=\"128.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pp-pull-reads\" font-size=\"13\" font-weight=\"600\">page reads: 0</text>\n<text x=\"208.0\" y=\"148.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pp-pull-rows\" font-size=\"13\">rows you used: 0</text>\n<text x=\"208.0\" y=\"168.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"pp-pull-now\" font-size=\"13\"></text>\n<text x=\"208.0\" y=\"186.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"pp-pull-now2\" font-size=\"13\"></text>\n<line x1=\"200.0\" y1=\"40.0\" x2=\"200.0\" y2=\"192.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<text x=\"8.0\" y=\"216.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pp-big\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"236.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pp-big2\" font-size=\"13\"></text>\n</svg>\n";
const TREE = [2, 3, 4, 5, 6, 9, 10, 11, 12];
const STEPS = [{"push": 1, "pull": 1, "pullRows": 0}, {"push": 2, "pull": 2, "pullRows": 1}, {"push": 3, "pull": 2, "pullRows": 2}, {"push": 4, "pull": 2, "pullRows": 3}, {"push": 5, "pull": 2, "pullRows": 3}, {"push": 6, "pull": 2, "pullRows": 3}, {"push": 7, "pull": 2, "pullRows": 3}, {"push": 8, "pull": 2, "pullRows": 3}, {"push": 9, "pull": 2, "pullRows": 3}];
const RANGES = {"3": [1, 222], "4": [223, 437], "5": [438, 653], "6": [654, 771], "9": [772, 986], "10": [987, 1201], "11": [1202, 1416], "12": [1417, 1600]};
const BIG = {"walk": 11140, "pull": 3, "rows": 400000};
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
const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };
const MONO = "ui-monospace, 'SF Mono', Menlo, monospace";
function caption(figure) {
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(say);
  return (text) => { if (say.textContent !== text) say.textContent = text; };
}

function mount(img) {
  const figure = html('figure', 'live pushpull-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The first 3 rows of pets, taken through the walk and through the cursor, with the pages each reads.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  figure.append(view, ui.bar);
  const say = caption(figure);
  const last = STEPS.length + 1;

  function render(at, t) {
    const s = at === 0 ? { push: 0, pull: 0, pullRows: 0 } : STEPS[Math.min(at, STEPS.length) - 1];
    TREE.forEach((n, i) => {
      for (const [side, count] of [['push', s.push], ['pull', s.pull]]) {
        const box = q(`pp-${side}${n}`);
        const fresh = i === count - 1 && at <= STEPS.length && (side === 'push' || count > (at > 1 ? STEPS[at - 2].pull : 0));
        box.setAttribute('opacity', i < count ? (fresh && t < 1 ? 0.4 + 0.6 * ease(t) : 1) : 0.4);
        box.setAttribute('stroke', fresh ? '#2d6a4f' : '#d3d9c6');
        box.setAttribute('stroke-width', fresh ? 2.2 : 1);
      }
    });
    q('pp-push-reads').textContent = `page reads: ${s.push}`;
    q('pp-pull-reads').textContent = `page reads: ${s.pull}`;
    q('pp-push-rows').textContent = `rows you used: ${s.push >= 2 ? 3 : 0}`;
    q('pp-pull-rows').textContent = `rows you used: ${s.pullRows}`;
    const page = TREE[s.push - 1];
    q('pp-push-now').textContent = at === 0 ? '' : s.push === 1 ? 'called with page 2: no rows' : s.push === 2 ? 'called with page 3: took 3 rows' : `called with page ${page}: ignored`;
    q('pp-push-now2').textContent = at === 0 ? '' : s.push === 2 ? `of its ${RANGES[3][1]}` : s.push > 2 ? "the walk can't be told to stop" : '';
    q('pp-pull-now').textContent = at === 0 ? '' : s.pullRows < 3 ? (s.pull === 1 ? 'start: reads page 2…' : `row ${s.pullRows}: next, please`) : 'row 3: you stop calling';
    q('pp-pull-now2').textContent = at === 0 ? '' : s.pullRows === 1 ? '…and page 3: row 1' : s.pullRows === 3 ? 'nothing more is read' : '';
    const done = at === last;
    q('pp-big').textContent = done ? `big.db, ${num(BIG.rows)} rows, 3 levels: the walk reads ${num(BIG.walk)} pages,` : '';
    q('pp-big2').textContent = done ? `the cursor ${BIG.pull} (a root, an interior page, a leaf).` : '';
    let text;
    if (at === 0) text = 'You want the first 3 rows of pets, say to show a preview. Lesson 3\'s walk and the cursor read the same tree. Press Play or Step.';
    else if (at === 1) text = 'Both start at the root. The walk reads page 2 and calls your function with it: an interior page, no rows. Starting, the cursor reads page 2 too, on its way down.';
    else if (at === 2) text = `Both read page 3, the first leaf. The walk calls your function with the whole page: you take rows 1 to 3 of its ${RANGES[3][1]}. The cursor stands on row 1, and hands it to your loop.`;
    else if (at === 3) text = 'Your loop asks the cursor for the next row: row 2, no page read. Meanwhile the walk, which has your 3 rows already, reads page 4 and calls your function again; it can only ignore the page.';
    else if (at === 4) text = 'Row 3: your loop stops calling, and the cursor stops reading. The walk goes on: its loop is in charge, and your function has no way to say "enough".';
    else if (at <= STEPS.length) text = `The walk reads page ${page}. 2 reads would have done.`;
    else text = `The walk read all ${TREE.length} pages of pets for 3 rows; the cursor read 2. Only the cursor can also pause, come back later, and take turns with a second scan: the caller holds the loop.`;
    say(text);
  }
  stepper({ count: last + 1, render, dur: () => 450, gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="pushpull"]')) mount(img);
