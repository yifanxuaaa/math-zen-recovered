// The movable version of real.svg: five values of scan.db's table reals, from the file to the
// screen. The bytes are read from scan.db (made by the tagged make.sh); the exact value is the
// double's own decimal expansion (Python's decimal module); list mode is minisql's SELECT * at
// tag minisql-05, checked against sqlite3 3.51.0; quote mode is sqlite3's; C's %.15g is Python's,
// which rounds as C does. Nothing moves until Play or Step.
// Written by math-zen/tools/figures/building-sqlite-05-full-table-scan.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 384 252\" width=\"384\" height=\"252\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>A real in the file and on the screen</title>\n<desc>For one stored value: its 8 bytes, its exact value, its first 15 significant digits, and what sqlite3 prints: 0.1 in list mode (%!.15g), 0.1000000000000000055 in quote mode (%!.20g). Four more values to choose from: 1.0/3, 1e100, 1234567890123445.0 and 100 in a REAL column.</desc>\n<text x=\"8.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-title\" font-size=\"15\" font-weight=\"600\">stored as</text>\n<text x=\"8.0\" y=\"50.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-n0\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">the bytes</text>\n<text x=\"8.0\" y=\"66.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"real-s0\" font-size=\"13\"></text>\n<text x=\"108.0\" y=\"50.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-v0\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"84.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-n1\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">exact value</text>\n<text x=\"8.0\" y=\"100.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"real-s1\" font-size=\"13\"></text>\n<text x=\"108.0\" y=\"84.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-v1\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"118.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-n2\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">15 digits</text>\n<text x=\"8.0\" y=\"134.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"real-s2\" font-size=\"13\"></text>\n<text x=\"108.0\" y=\"118.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-v2\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"152.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-n3\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">list mode</text>\n<text x=\"8.0\" y=\"168.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"real-s3\" font-size=\"13\"></text>\n<text x=\"108.0\" y=\"152.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-v3\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"186.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-n4\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">quote mode</text>\n<text x=\"8.0\" y=\"202.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"real-s4\" font-size=\"13\"></text>\n<text x=\"108.0\" y=\"186.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-v4\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"8.0\" y=\"220.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-n5\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">C's %.15g</text>\n<text x=\"8.0\" y=\"236.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"real-s5\" font-size=\"13\"></text>\n<text x=\"108.0\" y=\"220.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"real-v5\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n</svg>\n";
const REALS = [{"label": "0.1", "type": 7, "bytes": [63, 185, 153, 153, 153, 153, 153, 154], "exact": "0.1000000000000000055511151231257827021181583404541015625", "c15": "0.1", "quote": "0.1000000000000000055", "list": "0.1", "col": "x", "exactNote": "Its exact value. 0.1 is not a double: the file holds the nearest one, which has many more digits."}, {"label": "1.0 / 3", "type": 7, "bytes": [63, 213, 85, 85, 85, 85, 85, 85], "exact": "0.333333333333333314829616256247390992939472198486328125", "c15": "0.333333333333333", "quote": "0.3333333333333333148", "list": "0.333333333333333", "col": "x", "exactNote": "Its exact value: the double nearest 1/3, whose digits stop after 54 decimals instead of repeating."}, {"label": "1e100", "type": 7, "bytes": [84, 178, 73, 173, 37, 148, 195, 125], "exact": "1.0000000000000000159028911097599180468361E+100", "c15": "1e+100", "quote": "1.000000000000000015e+100", "list": "1.0e+100", "col": "x", "exactNote": "Its exact value. 1e100 is not a double either: the nearest one is a whole number of 101 digits."}, {"label": "1234567890123445.0", "type": 7, "bytes": [67, 17, 139, 84, 242, 42, 234, 212], "exact": "1234567890123445", "c15": "1.23456789012344e+15", "quote": "1234567890123445.0", "list": "1.23456789012345e+15", "col": "x", "exactNote": "Its exact value: this whole number is below 2^53, so it is a double exactly. Nothing is lost."}, {"label": "100 in a REAL column", "type": 1, "bytes": [100], "exact": "100", "c15": "100", "quote": "100.0", "list": "100.0", "col": "r", "exactNote": "As a real: 100, exactly."}];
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
  const figure = html('figure', 'live real-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'A real value: its stored bytes, its exact value, and how sqlite3 prints it.');
  const q = (id) => view.getElementById(id);
  const pick = choices('Value', REALS.map((r) => r.label));
  const ui = controls();
  figure.append(view, pick.options, ui.bar);
  const say = caption(figure);
  let v = 0;
  const hex = (b) => b.map((x) => x.toString(16).padStart(2, '0')).join(' ');
  const sig = (s) => { const m = s.replace('-', '').match(/[1-9][0-9.]*/); return m ? m[0].replace('.', '').replace(/[^0-9]/g, '') : '0'; };
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  function render(at, t) {
    const r = REALS[v];
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === v)));
    q('real-title').textContent = `${r.label}, column ${r.col}`;
    const digits = sig(r.exact);
    const vals = [
      [r.type === 7 ? hex(r.bytes) : hex(r.bytes), r.type === 7 ? 'serial type 7: 8 bytes, a double' : `serial type ${r.type}: a 1-byte whole number`],
      [cut(r.exact, 34), r.type === 7 ? 'what the 8 bytes mean, every digit' : 'a whole number, but the column is REAL'],
      [digits.length > 15 ? `${digits.slice(0, 15)} | ${digits[15]}…` : digits, digits.length > 15 ? `16th digit ${digits[15]}: ${digits[15] >= '5' ? 'round up' : 'round down'}` : 'no more than 15: nothing to round'],
      [r.list, 'SELECT *: %!.15g, always a point'],
      [r.quote, "sqlite3's quote mode: %!.20g"],
      [r.c15, r.c15 === r.list.replace(/\.0(e|$)/, '$1') ? 'the same digits, no point' : 'differs: C rounds a tie to even'],
    ];
    vals.forEach(([value, note], k) => {
      const on = at > k;
      q(`real-n${k}`).setAttribute('opacity', on ? 1 : 0.35);
      q(`real-v${k}`).textContent = on ? value : '';
      q(`real-s${k}`).textContent = on ? note : '';
      q(`real-v${k}`).setAttribute('opacity', on && at === k + 1 && t < 1 ? ease(t) : 1);
      q(`real-v${k}`).style.fill = k === 3 ? '#2d6a4f' : '#26392f';
    });
    const texts = [
      `Pick a value of table reals in scan.db, and Step from its bytes to the screen. Press Play or Step.`,
      r.type === 7 ? 'A real is stored as 8 bytes, a double: sign, exponent and fraction, most significant byte first.' : 'The REAL column holds 100 as a 1-byte whole number: SQLite stores a whole real that way to save room, and turns it back into a real when it reads it. minisql does the same for a column whose type says REAL.',
      r.exactNote,
      'sqlite3 keeps 15 significant digits and looks at the 16th: 5 or more rounds up, a tie too. (SQLite computes these digits its own way, and minisql copies it.)',
      `List mode, sqlite3's default and SELECT *'s: ${r.list}. The ! in %!.15g keeps a point and a digit after it: 100.0, 1.0e+100.`,
      `sqlite3's quote mode asks for 20 digits (%!.20g), but SQLite computes at most 19: ${r.quote}.`,
      r.c15 === r.list.replace(/\.0(e|$)/, '$1') ? `C's printf gives the same digits without the point: ${r.c15}. So C alone is not enough, but close.` : `C's printf gives ${r.c15}: on an exact tie it rounds to the even digit, and sqlite3 rounds up. minisql follows sqlite3.`,
    ];
    say(texts[at]);
  }
  const run = stepper({ count: 7, render, dur: () => 400, gap: () => 1900, ui });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { v = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="real"]')) mount(img);
