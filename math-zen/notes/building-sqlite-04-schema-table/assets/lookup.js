// The movable version of lookup.svg: finding a table by name in vet.db.
// The rows and the hash table are those minisql builds at tag minisql-04: SQLite's strHash (each byte
// with bit 0x20 cleared, then a multiplication by 2654435761), 16 slots, linear probing. For each
// name, the first slot and the number of names compared are those of minisql's trace ("find"
// events of `.count NAME`), checked against this script's own copy of the hash. The linear
// search compares the rows in rowid order. The slider shows minisql/bench/results.csv: 10,000
// lookups among E table names inside one process, by each way. Nothing moves until Play or Step; without
// JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-04-schema-table.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 504\" width=\"400\" height=\"504\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Finding a table by name in vet.db: a linear search over the rows, or a hash table of 16 slots</title>\n<desc>Left, the 7 schema rows in rowid order. Right, the hash table minisql builds from them: 16 slots, 5 of them holding a table or view name (slot 2: visits, slot 6: checkups, slot 10: sqlite_sequence, slot 12: pets, slot 14: owners). Below, the names compared so far, and how the two ways grow with E tables and views.</desc>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">Find a name in the schema</text>\n<text x=\"8.0\" y=\"42.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">rows, in rowid order</text>\n<rect x=\"8.0\" y=\"52.0\" width=\"200.0\" height=\"24.0\" fill=\"#ffffff\" id=\"lk-r0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"69.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">1 table pets</text>\n<rect x=\"8.0\" y=\"80.0\" width=\"200.0\" height=\"24.0\" fill=\"#ffffff\" id=\"lk-r1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"97.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">2 table owners</text>\n<rect x=\"8.0\" y=\"108.0\" width=\"200.0\" height=\"24.0\" fill=\"#ffffff\" id=\"lk-r2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"125.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">3 table visits</text>\n<rect x=\"8.0\" y=\"136.0\" width=\"200.0\" height=\"24.0\" fill=\"#ffffff\" id=\"lk-r3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"153.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">4 table sqlite_sequence</text>\n<rect x=\"8.0\" y=\"164.0\" width=\"200.0\" height=\"24.0\" fill=\"#ffffff\" id=\"lk-r4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"181.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">5 index visits_pet</text>\n<rect x=\"8.0\" y=\"192.0\" width=\"200.0\" height=\"24.0\" fill=\"#ffffff\" id=\"lk-r5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"209.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">6 view checkups</text>\n<rect x=\"8.0\" y=\"220.0\" width=\"200.0\" height=\"24.0\" fill=\"#ffffff\" id=\"lk-r6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"14.0\" y=\"237.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">7 trigger forget_pet</text>\n<text x=\"232.0\" y=\"34.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">hash table, 16 slots</text>\n<rect x=\"232.0\" y=\"40.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s0\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"52.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">0</text>\n<text x=\"260.0\" y=\"52.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"57.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s1\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"69.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">1</text>\n<text x=\"260.0\" y=\"69.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"74.0\" width=\"160.0\" height=\"16.0\" fill=\"#e5efe6\" id=\"lk-s2\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"86.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">2</text>\n<text x=\"260.0\" y=\"86.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">visits</text>\n<rect x=\"232.0\" y=\"91.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s3\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"103.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">3</text>\n<text x=\"260.0\" y=\"103.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"108.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s4\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"120.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">4</text>\n<text x=\"260.0\" y=\"120.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"125.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s5\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"137.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">5</text>\n<text x=\"260.0\" y=\"137.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"142.0\" width=\"160.0\" height=\"16.0\" fill=\"#e5efe6\" id=\"lk-s6\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"154.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">6</text>\n<text x=\"260.0\" y=\"154.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">checkups</text>\n<rect x=\"232.0\" y=\"159.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s7\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"171.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">7</text>\n<text x=\"260.0\" y=\"171.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"176.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s8\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"188.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">8</text>\n<text x=\"260.0\" y=\"188.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"193.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s9\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"205.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">9</text>\n<text x=\"260.0\" y=\"205.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"210.0\" width=\"160.0\" height=\"16.0\" fill=\"#e5efe6\" id=\"lk-s10\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"222.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">10</text>\n<text x=\"260.0\" y=\"222.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">sqlite_sequence</text>\n<rect x=\"232.0\" y=\"227.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s11\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"239.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">11</text>\n<text x=\"260.0\" y=\"239.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"244.0\" width=\"160.0\" height=\"16.0\" fill=\"#e5efe6\" id=\"lk-s12\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"256.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">12</text>\n<text x=\"260.0\" y=\"256.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">pets</text>\n<rect x=\"232.0\" y=\"261.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s13\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"273.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">13</text>\n<text x=\"260.0\" y=\"273.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<rect x=\"232.0\" y=\"278.0\" width=\"160.0\" height=\"16.0\" fill=\"#e5efe6\" id=\"lk-s14\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"290.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">14</text>\n<text x=\"260.0\" y=\"290.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">owners</text>\n<rect x=\"232.0\" y=\"295.0\" width=\"160.0\" height=\"16.0\" fill=\"#ffffff\" id=\"lk-s15\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<text x=\"252.0\" y=\"307.5\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"13\">15</text>\n<text x=\"260.0\" y=\"307.5\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"326.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"lk-calc1\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"346.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"lk-calc2\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"372.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"lk-count\" font-size=\"13\" font-weight=\"600\">names compared: 0</text>\n<text x=\"392.0\" y=\"372.0\" text-anchor=\"end\" fill=\"#2d6a4f\" id=\"lk-result\" font-size=\"13\" font-weight=\"600\"></text>\n<line x1=\"8.0\" y1=\"388.0\" x2=\"392.0\" y2=\"388.0\" stroke=\"#d3d9c6\" stroke-width=\"1\"/>\n<text x=\"8.0\" y=\"410.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"lk-k\" font-size=\"13\" font-weight=\"600\"></text>\n<text x=\"8.0\" y=\"436.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">linear</text>\n<rect x=\"64.0\" y=\"424.0\" width=\"0.0\" height=\"16.0\" fill=\"#d9bfd2\" id=\"lk-bar0\" stroke=\"none\" rx=\"2\"/>\n<text x=\"64.0\" y=\"454.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"lk-bt0\" font-size=\"13\"></text>\n<text x=\"8.0\" y=\"476.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">hash</text>\n<rect x=\"64.0\" y=\"464.0\" width=\"0.0\" height=\"16.0\" fill=\"#2d6a4f\" id=\"lk-bar1\" stroke=\"none\" rx=\"2\"/>\n<text x=\"64.0\" y=\"494.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"lk-bt1\" font-size=\"13\"></text>\n</svg>\n";
const ROWS = [["table", "pets"], ["table", "owners"], ["table", "visits"], ["table", "sqlite_sequence"], ["index", "visits_pet"], ["view", "checkups"], ["trigger", "forget_pet"]];
const SLOTS = [null, null, "visits", null, null, null, "checkups", null, null, null, "sqlite_sequence", null, "pets", null, "owners", null];
const ASK = ["pets", "PETS", "Visits", "checkups", "vaccines", "forget_pet"];
const LOOK = {"pets": {"slot": 12, "compared": 1, "at": 12, "linear": 1, "hash": "15f14d1c", "folded": "50 45 54 53", "bytes": "70 65 74 73", "found": "pets", "root": 2, "type": "table", "out": "1600"}, "PETS": {"slot": 12, "compared": 1, "at": 12, "linear": 1, "hash": "15f14d1c", "folded": "50 45 54 53", "bytes": "50 45 54 53", "found": "pets", "root": 2, "type": "table", "out": "1600"}, "Visits": {"slot": 2, "compared": 1, "at": 2, "linear": 3, "hash": "590a8ef2", "folded": "56 49 53 49 54 53", "bytes": "56 69 73 69 74 73", "found": "visits", "root": 14, "type": "table", "out": "60"}, "checkups": {"slot": 6, "compared": 1, "at": 6, "linear": 6, "hash": "f73ccde6", "folded": "43 48 45 43 4b 55 50 53", "bytes": "63 68 65 63 6b 75 70 73", "found": "checkups", "root": 0, "type": "view", "out": "error: checkups is a view: it has no b-tree in this file (its root page is 0)"}, "vaccines": {"slot": 12, "compared": 1, "at": null, "linear": 7, "hash": "42b4b05c", "folded": "56 41 43 43 49 4e 45 53", "bytes": "76 61 63 63 69 6e 65 73", "found": null, "root": null, "type": null, "out": "error: no such table: vaccines"}, "forget_pet": {"slot": 15, "compared": 0, "at": null, "linear": 7, "hash": "accd850f", "folded": "46 4f 52 47 45 54 5f 50 45 54", "bytes": "66 6f 72 67 65 74 5f 70 65 74", "found": null, "root": null, "type": null, "out": "error: no such table: forget_pet"}};
const SLIDE = [{"k": 10, "linear_ms": 0.237, "linear_compared": 5.51, "hash_ms": 0.071, "hash_compared": 1.1}, {"k": 100, "linear_ms": 1.521, "linear_compared": 51.04, "hash_ms": 0.086, "hash_compared": 1.05}, {"k": 1000, "linear_ms": 12.902, "linear_compared": 499.75, "hash_ms": 0.137, "hash_compared": 1.18}, {"k": 10000, "linear_ms": 125.951, "linear_compared": 4978.85, "hash_ms": 0.202, "hash_compared": 1.13}];
const GEO = {"rowY": 52, "rowDY": 28, "slotY": 40, "slotH": 17};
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

const fold = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
function mount(img) {
  const figure = html('figure', 'live lookup-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Looking up a table name in the schema of vet.db, row by row or with a hash table.');
  const q = (id) => view.getElementById(id);
  const names = choices('Name', ASK);
  const ways = choices('Way', ['Linear search', 'Hash table']);
  const slider = html('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(SLIDE.length - 1);
  slider.value = '0';
  slider.setAttribute('aria-label', 'Number of tables E: 10, 100, 1,000 or 10,000');
  const label = html('label', null, 'E');
  const ui = controls([label, slider]);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, names.options, ways.options, ui.bar, say);
  ways.options.firstChild.style.marginTop = '0';
  let ni = 0, wi = 0;
  const look = () => LOOK[ASK[ni]];
  // The slots a hash lookup visits: from the first slot, every taken one it compares, then the empty one or the match.
  const probes = () => { const l = look(); return Array.from({ length: l.compared }, (_, j) => (l.slot + j) % SLOTS.length); };
  const count = () => (wi === 0 ? look().linear + 2 : 3 + look().compared + 1);

  function drawSlide() {
    const s = SLIDE[Number(slider.value)];
    q('lk-k').textContent = `E = ${num(s.k)} tables, 10,000 lookups · bars: log scale`;
    const scale = (c) => 320 * Math.log10(1 + c) / Math.log10(1 + SLIDE[SLIDE.length - 1].linear_compared);
    [['linear', 0], ['hash', 1]].forEach(([h, j]) => {
      q(`lk-bar${j}`).setAttribute('width', Math.max(2, scale(s[`${h}_compared`])).toFixed(1));
      q(`lk-bt${j}`).textContent = `${s[`${h}_compared`].toLocaleString('en-US', { maximumFractionDigits: 2 })} names compared · ${s[`${h}_ms`]} ms in all`;
    });
  }

  function render(at, t) {
    names.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === ni)));
    ways.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === wi)));
    const l = look();
    const name = ASK[ni];
    const end = count() - 1;
    let compared = 0, row = -1, slot = -1, calc1 = '', calc2 = '', result = '', text = '';
    if (wi === 0) {
      compared = Math.min(at, l.linear);
      row = at >= 1 && at <= l.linear ? at - 1 : -1;
      if (at === 0) text = `Look for “${name}” row by row, in rowid order, comparing names without regard to the case of ASCII letters. Press Play or Step.`;
      else if (at <= l.linear) {
        const [type, rn] = ROWS[at - 1];
        const same = fold(rn) === fold(name);
        text = `Row ${at}: ${type} ${rn}. ` + (same && (type === 'table' || type === 'view') ? `The same name: found, after ${at} comparison${at === 1 ? '' : 's'}.` : same ? `The same name, but a ${type}, not a table: go on.` : 'Not it: the next row.');
      } else text = l.found ? '' : `No table or view is called “${name}”: all ${ROWS.length} rows compared, as many as the schema has. With E rows, a name that is missing costs E comparisons, and one that is there E/2 on average.`;
    } else {
      const ps = probes();
      if (at === 1) { calc1 = `“${name}”: ${l.bytes}`; calc2 = `& df: ${l.folded}`; }
      if (at >= 2) { calc1 = `h = 0x${l.hash}`; calc2 = `h mod 16 = ${l.slot}`; }
      const k = at - 2;
      compared = Math.max(0, Math.min(k, l.compared));
      slot = at === 2 ? l.slot : k >= 1 && k <= l.compared ? ps[k - 1] : -1;
      if (at === 0) text = `Look for “${name}” in the hash table: work out a slot from the name, and look only there. Press Play or Step.`;
      else if (at === 1) text = `Each byte of “${name}” loses bit 0x20 (AND with df), the only bit in which a lower-case ASCII letter differs from its capital, so “${fold(name)}” and “${name.toUpperCase()}” become the same bytes.`;
      else if (at === 2) text = `Hash those bytes as SQLite does: h = (h + byte) × 2654435761 for each byte, in 32 bits. The slot is h modulo the 16 slots: ${l.slot}. ` + (SLOTS[l.slot] ? `It holds ${SLOTS[l.slot]}.` : 'It is empty.');
      else if (k >= 1 && k <= l.compared) {
        const s = ps[k - 1];
        const same = fold(SLOTS[s]) === fold(name);
        text = `Compare “${name}” with ${SLOTS[s]}: ` + (same ? `the same name, whatever the case. Found, after ${k} comparison${k === 1 ? '' : 's'}.` : `another name that landed here. Try the next slot, ${(s + 1) % SLOTS.length}.`);
        if (!same && k === l.compared) text += ` It is empty: the name is not in the table.`;
      } else text = '';
    }
    if (at === end) {
      result = l.found ? `${l.found}: root page ${l.root}` : 'no such table';
      const out = l.out.replace('error: ', '');
      text = (text ? text + ' ' : '') + (l.found
        ? (l.type === 'view' ? `minisql: “${out}”.` : `.count ${name} then walks the tree from page ${l.root}: ${num(Number(out))} rows.`)
        : `minisql says “${out}”, as sqlite3 does.` + (name === 'forget_pet' ? ' forget_pet is a trigger: triggers are not in the table of names, as in SQLite.' : ''));
    }
    ROWS.forEach((_, i) => {
      q(`lk-r${i}`).setAttribute('stroke', i === row ? '#b2573f' : '#d3d9c6');
      q(`lk-r${i}`).setAttribute('stroke-width', i === row ? 2.2 : 1);
      q(`lk-r${i}`).setAttribute('fill', wi === 0 && i < compared && i !== row ? '#f2f4ee' : '#ffffff');
    });
    SLOTS.forEach((n, i) => {
      q(`lk-s${i}`).setAttribute('stroke', i === slot ? '#b2573f' : '#d3d9c6');
      q(`lk-s${i}`).setAttribute('stroke-width', i === slot ? 2.2 : 0.8);
    });
    q('lk-calc1').textContent = calc1;
    q('lk-calc2').textContent = calc2;
    q('lk-count').textContent = `names compared: ${compared}`;
    q('lk-result').textContent = result;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count, render, dur: () => 300, gap: () => 1500, ui });
  names.buttons.forEach((b, i) => b.addEventListener('click', () => { ni = i; run.jump(0); }));
  ways.buttons.forEach((b, i) => b.addEventListener('click', () => { wi = i; run.jump(0); }));
  slider.addEventListener('input', drawSlide);
  drawSlide();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="lookup"]')) mount(img);
