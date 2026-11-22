// The movable version of where.svg: three ways to find where table pets starts in vet.db.
// The pages, what each holds and the first row printed from each leaf come from vet.db (made by
// the tagged make.sh) and from minisql at tag minisql-04; the last way replays the trace of
// `.count pets`: page 1, then the 9 pages of the tree. Each step is one page read (the header
// way reads only the 100-byte file header). Nothing moves until Play or Step; without
// JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-04-schema-table.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 384\" width=\"400\" height=\"384\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>vet.db, page by page: where does table pets start?</title>\n<desc>The 16 pages of vet.db in file order, not yet read. Page 1 starts with the 100-byte file header. Below, a panel for what the page just read holds.</desc>\n<defs><pattern id=\"where-hatch\" width=\"4\" height=\"4\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"4\" stroke=\"#9aa59b\" stroke-width=\"2\"/></pattern></defs>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">vet.db: 16 pages of 4,096 bytes</text>\n<text x=\"8.0\" y=\"44.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">Where does table pets start?</text>\n<text x=\"392.0\" y=\"44.0\" text-anchor=\"end\" fill=\"#26392f\" id=\"where-reads\" font-size=\"13\" font-weight=\"600\">page reads: 0</text>\n<rect x=\"8.0\" y=\"56.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p1\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"75.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 1</text>\n<text x=\"54.0\" y=\"95.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k1\" font-size=\"13\" opacity=\"0\">schema</text>\n<rect x=\"105.0\" y=\"56.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p2\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"75.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 2</text>\n<text x=\"151.0\" y=\"95.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k2\" font-size=\"13\" opacity=\"0\">interior</text>\n<rect x=\"202.0\" y=\"56.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p3\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"75.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 3</text>\n<text x=\"248.0\" y=\"95.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k3\" font-size=\"13\" opacity=\"0\">leaf · 222</text>\n<rect x=\"299.0\" y=\"56.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p4\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"75.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 4</text>\n<text x=\"345.0\" y=\"95.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k4\" font-size=\"13\" opacity=\"0\">leaf · 215</text>\n<rect x=\"8.0\" y=\"112.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p5\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 5</text>\n<text x=\"54.0\" y=\"151.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k5\" font-size=\"13\" opacity=\"0\">leaf · 216</text>\n<rect x=\"105.0\" y=\"112.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p6\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 6</text>\n<text x=\"151.0\" y=\"151.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k6\" font-size=\"13\" opacity=\"0\">leaf · 118</text>\n<rect x=\"202.0\" y=\"112.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p7\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 7</text>\n<text x=\"248.0\" y=\"151.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k7\" font-size=\"13\" opacity=\"0\">overflow</text>\n<rect x=\"299.0\" y=\"112.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p8\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"131.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 8</text>\n<text x=\"345.0\" y=\"151.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k8\" font-size=\"13\" opacity=\"0\">overflow</text>\n<rect x=\"8.0\" y=\"168.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p9\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"187.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 9</text>\n<text x=\"54.0\" y=\"207.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k9\" font-size=\"13\" opacity=\"0\">leaf · 215</text>\n<rect x=\"105.0\" y=\"168.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p10\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"187.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 10</text>\n<text x=\"151.0\" y=\"207.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k10\" font-size=\"13\" opacity=\"0\">leaf · 215</text>\n<rect x=\"202.0\" y=\"168.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p11\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"187.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 11</text>\n<text x=\"248.0\" y=\"207.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k11\" font-size=\"13\" opacity=\"0\">leaf · 215</text>\n<rect x=\"299.0\" y=\"168.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p12\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"187.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 12</text>\n<text x=\"345.0\" y=\"207.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k12\" font-size=\"13\" opacity=\"0\">leaf · 184</text>\n<rect x=\"8.0\" y=\"224.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p13\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"54.0\" y=\"243.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 13</text>\n<text x=\"54.0\" y=\"263.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k13\" font-size=\"13\" opacity=\"0\">leaf · 12</text>\n<rect x=\"105.0\" y=\"224.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p14\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"151.0\" y=\"243.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 14</text>\n<text x=\"151.0\" y=\"263.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k14\" font-size=\"13\" opacity=\"0\">leaf · 60</text>\n<rect x=\"202.0\" y=\"224.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p15\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"248.0\" y=\"243.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 15</text>\n<text x=\"248.0\" y=\"263.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k15\" font-size=\"13\" opacity=\"0\">leaf · 1</text>\n<rect x=\"299.0\" y=\"224.0\" width=\"92.0\" height=\"50.0\" fill=\"#f2f4ee\" id=\"where-p16\" stroke=\"#5d6b60\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"345.0\" y=\"243.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">page 16</text>\n<text x=\"345.0\" y=\"263.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"where-k16\" font-size=\"13\" opacity=\"0\">index · 60</text>\n<g id=\"where-panel\"></g>\n<text x=\"8.0\" y=\"300.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"where-foot\" font-size=\"13\">Pick a way to look, then Play or Step.</text>\n</svg>\n";
const WHERE = {"scan": [{"read": 2, "text": "Page 2: an interior page. It holds 8 page numbers and no rows. It is the top of some table’s tree, but which table? Nothing on the page says."}, {"read": 3, "text": "Page 3: a leaf with 222 rows. The first is 1,'Rex','dog',3,NULL. They look like pets, but the page never says so."}, {"read": 4, "text": "Page 4: a leaf with 215 rows. The first is 223,'Luna','fish',2,NULL. They look like pets, but the page never says so."}, {"read": 5, "text": "Page 5: a leaf with 216 rows. The first is 438,'Ziggy','fish',13,NULL. They look like pets, but the page never says so."}, {"read": 6, "text": "Page 6: a leaf with 118 rows. The first is 654,'Milo','rabbit',8,NULL. They look like pets, but the page never says so."}, {"read": 7, "text": "Page 7: no page header at all, just bytes: part of a photo, the rest of a row that did not fit its leaf (Lesson 3). Whose? It does not say."}, {"read": 8, "text": "Page 8: no page header at all, just bytes: part of a photo, the rest of a row that did not fit its leaf (Lesson 3). Whose? It does not say."}, {"read": 9, "text": "Page 9: a leaf with 215 rows. The first is 772,'Kiki','bird',7,NULL. They look like pets, but the page never says so."}, {"read": 10, "text": "Page 10: a leaf with 215 rows. The first is 987,'Pip','bird',1,NULL. They look like pets, but the page never says so."}, {"read": 11, "text": "Page 11: a leaf with 215 rows. The first is 1202,'Oscar','bird',12,NULL. They look like pets, but the page never says so."}, {"read": 12, "text": "Page 12: a leaf with 184 rows. The first is 1417,'Max','bird',6,NULL. They look like pets, but the page never says so."}, {"read": 13, "text": "Page 13: a leaf with 12 rows. The first is 1,NULL,'Ana','555-0101'. People and phone numbers: owners? The page does not name its table."}, {"read": 14, "text": "Page 14: a leaf with 60 rows. The first is 1,NULL,38,2,'2026-01-08','vaccine'. Numbers, days and reasons. Which table is this?"}, {"read": 15, "text": "Page 15: a leaf with 1 row. The first is 1,'visits',60. One row, a name and a number. Which table is this?"}, {"read": 16, "text": "Page 16: a page of type 0x0a, an index, 60 entries of two numbers each. An index on which table? It does not say."}, {"read": null, "text": "15 page reads, every page but page 1, and not one page names its table. Rows that look like pets are no proof, and the top of a tree does not say whose tree it is. On a big file this costs a read of every page, and still guesses."}], "header": [{"read": 0, "header": 1, "text": "Read the 100-byte file header at the start of page 1 (Lesson 1). Every byte has a job: the page size, the page count, the encoding… Bytes 72 to 91 are reserved for future use: 20 bytes, all zero."}, {"read": 0, "header": 2, "text": "Could a list of tables fit there? vet.db’s schema is 660 bytes of names and CREATE statements; many.db’s, with 502 tables, is 91,136 bytes. A fixed place cannot hold a list that grows."}, {"read": 0, "header": 3, "text": "Two header fields do concern the schema: the schema cookie at byte 40, a counter that goes up whenever the schema changes, so a program can tell that its copy is out of date, and the schema format at byte 44. The list itself must be somewhere it can grow: in pages."}], "page1": [{"read": 1, "list": 1, "text": "Read page 1, after its 100-byte header. It is a leaf of a table, sqlite_schema, with one row per table, index, view and trigger: pets → 2, owners → 13, visits → 14, sqlite_sequence → 15, visits_pet → 16, checkups → 0, forget_pet → 0."}, {"read": 2, "list": 1, "pick": 0, "text": "The row for pets says its root page is 2. Read page 2: an interior page whose 8 children are pages 3, 4, 5, 6, 9, 10, 11, 12."}, {"read": "leaves", "list": 1, "pick": 0, "text": "Read the 8 leaves, and .count pets has its answer, 1,600. Page reads: page 1, then the 9 pages of the tree, exactly what minisql’s trace shows. One read found where pets starts. A bigger schema takes more pages: many.db’s takes 33, each read once."}]};
const PAGES = 16;
const PANEL = {"rows": [["pets", 2], ["owners", 13], ["visits", 14], ["sqlite_sequence", 15], ["visits_pet", 16], ["checkups", 0], ["forget_pet", 0]], "pets": [2, 3, 4, 5, 6, 9, 10, 11, 12]};
const GEO = {"x": 8, "w": 92, "dx": 97, "y": 56, "h": 50, "dy": 56};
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
// The site's styles colour every SVG text muted; a text drawn here keeps its own colour inline.
const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };

const METHODS = ['scan', 'header', 'page1'];
const INTRO = {
  scan: 'Read the pages that hold data, 2 to 16, one by one, and look for table pets. Press Play or Step.',
  header: 'Perhaps the file header, the first 100 bytes of page 1, lists the tables. Press Play or Step.',
  page1: 'Read page 1, after its 100-byte header. Press Play or Step.',
};
function mount(img) {
  const figure = html('figure', 'live where-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The pages of vet.db, and the pages read while looking for where table pets starts.');
  const q = (id) => view.getElementById(id);
  const how = choices('Look', ['Read every page', 'Look in the header', 'Read page 1']);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, how.options, ui.bar, say);
  let m = 0;
  const steps = () => WHERE[METHODS[m]];
  const panel = q('where-panel');

  function render(at, t) {
    how.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === m)));
    const method = METHODS[m];
    const list = steps();
    const now = at > 0 ? list[at - 1] : null;
    const read = new Set();
    for (const st of list.slice(0, at)) {
      if (st.read === 'leaves') PANEL.pets.forEach((n) => read.add(n));
      else if (st.read) read.add(st.read);
    }
    const pets = method === 'page1' && at >= 2;
    for (let n = 1; n <= PAGES; n++) {
      const box = q(`where-p${n}`);
      const current = now && (now.read === n || (now.read === 'leaves' && PANEL.pets.includes(n) && n !== 2));
      const header = method === 'header' && at > 0 && n === 1;
      box.setAttribute('fill', n === 1 && (read.has(1) || header) ? '#f1edd2' : pets && PANEL.pets.includes(n) && read.has(n) ? '#e2e8f3' : read.has(n) ? '#ffffff' : '#f2f4ee');
      box.setAttribute('stroke', current || header ? (method === 'scan' ? '#b2573f' : '#2d6a4f') : read.has(n) ? '#26392f' : '#5d6b60');
      box.setAttribute('stroke-width', current || header ? 2.6 : read.has(n) ? 1.4 : 1);
      box.setAttribute('opacity', at === 0 || read.has(n) || header ? 1 : 0.55);
      q(`where-k${n}`).setAttribute('opacity', read.has(n) ? (now && now.read === n ? ease(t) : 1) : 0);
    }
    const pageReads = list.slice(0, at).reduce((sum, st) => sum + (st.read === 'leaves' ? PANEL.pets.length - 1 : st.read ? 1 : 0), 0);
    q('where-reads').textContent = method === 'header' && at > 0 ? 'page reads: 0, header only' : `page reads: ${pageReads}`;
    panel.replaceChildren();
    let foot = '';
    if (method === 'header' && at > 0) {
      // The 100 header bytes, two rows of 50: bytes 72-91 are reserved; 40-47 hold the schema cookie and format.
      for (let i = 0; i < 100; i++) {
        const x = 8 + (i % 50) * 7.68;
        const y = 312 + Math.floor(i / 50) * 18;
        const reserved = i >= 72 && i < 92;
        const schema = now.header === 3 && i >= 40 && i < 48;
        panel.append(svgEl('rect', { x, y, width: 6.6, height: 14, rx: 1, fill: schema ? '#b2573f' : reserved ? 'url(#where-hatch)' : '#cfe3d4', stroke: reserved ? '#9aa59b' : 'none', 'stroke-width': 0.6 }));
      }
      panel.append(svgText({ x: 8, y: 366, 'font-size': 13, fill: '#26392f' }, now.header === 3 ? 'bytes 40–47: schema cookie, schema format' : 'bytes 72–91: reserved, all zero'));
      foot = 'the file header, 100 bytes, 50 to a row';
    } else if (method === 'page1' && at > 0) {
      PANEL.rows.forEach(([name, root], i) => {
        const x = i < 4 ? 8 : 204;
        const y = 318 + (i % 4) * 18;
        const picked = now.pick === i;
        panel.append(svgText({ x, y, 'font-size': 13, fill: picked ? '#2d6a4f' : '#26392f', 'font-weight': picked ? 600 : 400 }, `${name} → ${root}`));
      });
      foot = 'page 1 holds the schema: each name, and its root page';
    } else if (method === 'scan' && now && now.read) {
      foot = `page ${now.read}: ${q(`where-k${now.read}`).textContent}`;
    } else if (method === 'scan' && at > 0) {
      foot = 'no page says which table it belongs to';
    }
    q('where-foot').textContent = foot || (at === 0 ? 'Pick a way to look, then Play or Step.' : '');
    const text = at === 0 ? INTRO[method] : now.text;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => steps().length + 1, render, dur: () => 400, gap: () => 1500, ui });
  how.buttons.forEach((b, i) => b.addEventListener('click', () => { m = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="where"]')) mount(img);
