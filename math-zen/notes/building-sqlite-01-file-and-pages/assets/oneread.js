// The movable version of oneread.svg: one read, whatever the size.
// Replays the real MINISQL_TRACE output of minisql (tag minisql-01) opening an 8 KB file and a
// 45 MB one, line by line: each opens with one read of 100 bytes at offset 0, then knows P, U and M.
// Nothing moves until Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-01-file-and-pages.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 262\" width=\"400\" height=\"262\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>One read of 100 bytes, for a small file and a large one</title>\n<desc>Two files drawn as bars of the same width: an 8 KB file and a 45 MB file. Opening either reads only its first 100 bytes.</desc>\n<text x=\"20.0\" y=\"18.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"11.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">MINISQL_TRACE=1 ./minisql FILE .dbinfo</text>\n<text x=\"20.0\" y=\"44.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"11.5\" font-weight=\"600\">basic.db · 8,192 bytes · 2 pages</text>\n<rect x=\"20.0\" y=\"52.0\" width=\"360.0\" height=\"24.0\" fill=\"#f2f4ee\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"2\"/>\n<line x1=\"200.0\" y1=\"52\" x2=\"200.0\" y2=\"76\" stroke=\"#5d6b60\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"52.0\" width=\"4.4\" height=\"24.0\" fill=\"#2d6a4f\" id=\"oneread-hit-0\" opacity=\"0\"/>\n<text x=\"20.0\" y=\"92.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"oneread-t0-0\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"104.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"oneread-t0-1\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"116.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"oneread-t0-2\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"142.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"11.5\" font-weight=\"600\">big.db · 45,633,536 bytes · 11,141 pages</text>\n<rect x=\"20.0\" y=\"150.0\" width=\"360.0\" height=\"24.0\" fill=\"#f2f4ee\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"2\"/>\n<rect x=\"20.0\" y=\"150.0\" width=\"3.0\" height=\"24.0\" fill=\"#2d6a4f\" id=\"oneread-hit-1\" opacity=\"0\"/>\n<text x=\"20.0\" y=\"190.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"oneread-t1-0\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"202.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"oneread-t1-1\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"214.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"oneread-t1-2\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"236.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"oneread-count\" font-size=\"12\" font-weight=\"600\">reads: 0</text>\n<text x=\"20.0\" y=\"254.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"9.5\">Each bar is its whole file; the green strip, the 100 bytes read, is drawn at least 3 px wide.</text>\n</svg>\n";
const TRACES = [{"name": "basic.db", "size": 8192, "lines": ["{\"op\":\"read\",\"offset\":0,\"bytes\":100}", "{\"op\":\"open\",\"page_size\":4096,\"usable_size\":4084,\"page_count\":2}"], "open": {"op": "open", "page_size": 4096, "usable_size": 4084, "page_count": 2}}, {"name": "big.db", "size": 45633536, "lines": ["{\"op\":\"read\",\"offset\":0,\"bytes\":100}", "{\"op\":\"open\",\"page_size\":4096,\"usable_size\":4084,\"page_count\":11141}"], "open": {"op": "open", "page_size": 4096, "usable_size": 4084, "page_count": 11141}}];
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
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value); };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const num = (n) => n.toLocaleString('en-US');
const ease = (t) => 1 - (1 - t) ** 3;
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

function mount(img) {
  const figure = html('figure', 'live oneread-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Two files, 8 KB and 45 MB, each opened with one read of its first 100 bytes.');
  const q = (id) => view.getElementById(id);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);
  const split = (line) => {
    if (line.length <= 64) return [line, ''];
    const cut = line.indexOf(',"usable_size"');
    return [line.slice(0, cut + 1), line.slice(cut + 1)];
  };

  function render(at, t) {
    const counts = [];
    TRACES.forEach((tr, k) => {
      const seen = Math.max(0, Math.min(2, at - 2 * k));
      const hit = q(`oneread-hit-${k}`);
      const fresh = seen === 1 && at === 2 * k + 1 && t < 1;
      hit.setAttribute('opacity', seen ? (fresh ? 0.3 + 0.7 * t : 1) : 0);
      const lines = [];
      if (seen >= 1) lines.push(tr.lines[0]);
      if (seen >= 2) lines.push(...split(tr.lines[1]));
      for (let i = 0; i < 3; i += 1) q(`oneread-t${k}-${i}`).textContent = lines[i] ?? '';
      if (seen >= 1) counts.push(`${tr.name}: 1 read, 100 bytes`);
    });
    q('oneread-count').textContent = at === 0 ? 'reads: 0' : counts.join(' · ');
    const [a, b] = TRACES;
    const texts = [
      'MINISQL_TRACE=1 makes minisql print one line for each read of the file. Press Play or Step to replay the traces of opening two files.',
      `${a.name}: one read, 100 bytes at offset 0. That is the whole header.`,
      `From those 100 bytes minisql knows P = ${num(a.open.page_size)}, U = ${num(a.open.usable_size)} and M = ${a.open.page_count}. It reads nothing else to print .dbinfo.`,
      `${b.name}, ${num(b.size)} bytes: the same single read of 100 bytes at offset 0.`,
      `P = ${num(b.open.page_size)}, U = ${num(b.open.usable_size)}, M = ${num(b.open.page_count)}: the file is ${Math.round(b.size / a.size).toLocaleString('en-US')} times larger and the work is the same. Opening costs one read, whatever the size.`,
    ];
    if (say.textContent !== texts[at]) say.textContent = texts[at];
  }

  stepper({ count: 5, render, dur: (at) => (at % 2 ? 500 : 0), gap: () => 1500, ui });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="oneread"]')) mount(img);
