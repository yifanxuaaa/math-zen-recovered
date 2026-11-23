// The movable version of printing.svg, drawn by tools/figures/floating-point-numbers.py.
//
// One stored double, chosen from the presets, printed with C's %.15g, %.17g
// and %.20g and in the shortest form that reads back as the same double;
// each text is then read back. Step adds one printer, Play adds them all,
// Reset starts over. The strings are not computed here: the figure script
// writes them into DATA below from Python's printf-style formatting, which
// gives the same digits as C's printf, so they cannot drift from the note.
// Nothing moves until a button is pressed; with reduced motion Play shows
// the last step at once.
const NS = 'http://www.w3.org/2000/svg';
const STEPS = 4;
const GAP = 1300;
// DATA:start
const DATA = [{"label": "0.1", "exact": "0.100000000000000005551115123125…", "rows": [{"name": "%.15g", "text": "0.1", "same": true, "back": "0.1"}, {"name": "%.17g", "text": "0.10000000000000001", "same": true, "back": "0.1"}, {"name": "%.20g", "text": "0.10000000000000000555", "same": true, "back": "0.1"}, {"name": "shortest", "text": "0.1", "same": true, "back": "0.1"}]}, {"label": "0.1 + 0.2", "exact": "0.300000000000000044408920985006…", "rows": [{"name": "%.15g", "text": "0.3", "same": false, "back": "0.3"}, {"name": "%.17g", "text": "0.30000000000000004", "same": true, "back": "0.30000000000000004"}, {"name": "%.20g", "text": "0.30000000000000004441", "same": true, "back": "0.30000000000000004"}, {"name": "shortest", "text": "0.30000000000000004", "same": true, "back": "0.30000000000000004"}]}, {"label": "1.0 / 3", "exact": "0.333333333333333314829616256247…", "rows": [{"name": "%.15g", "text": "0.333333333333333", "same": false, "back": "0.333333333333333"}, {"name": "%.17g", "text": "0.33333333333333331", "same": true, "back": "0.3333333333333333"}, {"name": "%.20g", "text": "0.33333333333333331483", "same": true, "back": "0.3333333333333333"}, {"name": "shortest", "text": "0.3333333333333333", "same": true, "back": "0.3333333333333333"}]}, {"label": "2^53", "exact": "9007199254740992", "rows": [{"name": "%.15g", "text": "9.00719925474099e+15", "same": false, "back": "9007199254740990"}, {"name": "%.17g", "text": "9007199254740992", "same": true, "back": "9007199254740992"}, {"name": "%.20g", "text": "9007199254740992", "same": true, "back": "9007199254740992"}, {"name": "shortest", "text": "9007199254740992", "same": true, "back": "9007199254740992"}]}, {"label": "123456789012345678.0", "exact": "123456789012345680", "rows": [{"name": "%.15g", "text": "1.23456789012346e+17", "same": false, "back": "1.23456789012346e+17"}, {"name": "%.17g", "text": "1.2345678901234568e+17", "same": true, "back": "1.2345678901234568e+17"}, {"name": "%.20g", "text": "123456789012345680", "same": true, "back": "1.2345678901234568e+17"}, {"name": "shortest", "text": "1.2345678901234568e+17", "same": true, "back": "1.2345678901234568e+17"}]}, {"label": "1e100", "exact": "1.00000000000000001590289110975…e+100", "rows": [{"name": "%.15g", "text": "1e+100", "same": true, "back": "1e+100"}, {"name": "%.17g", "text": "1e+100", "same": true, "back": "1e+100"}, {"name": "%.20g", "text": "1.0000000000000000159e+100", "same": true, "back": "1e+100"}, {"name": "shortest", "text": "1e+100", "same": true, "back": "1e+100"}]}];
// DATA:end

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

function addStyle() {
  if (document.getElementById('printing-style')) return;
  const style = document.createElement('style');
  style.id = 'printing-style';
  style.textContent = `
.live svg text.printing-mono { font-family: var(--font-mono); font-size: 12px; }
.live svg text.printing-text { fill: var(--color-ink); font-family: var(--font-mono); font-size: 12px; font-weight: 600; }
.live svg text.printing-same { fill: var(--color-plot-goal); }
.live svg text.printing-other { fill: var(--color-plot-rule); }
.live svg .printing-row { transition: opacity 300ms; }
.live svg .printing-hidden { opacity: 0; }
.live .live-controls.printing-controls button:disabled { opacity: 0.45; cursor: default; }
.live .printing-stats dd { white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .live svg .printing-row { transition: none; } }`;
  document.head.append(style);
}

function mount(img) {
  addStyle();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const figure = html('figure', 'live');
  const view = svg('svg', { viewBox: '0 0 360 262', role: 'img', 'aria-label': 'A stored double with its exact value at the top, and below it the text that four printers give for it, each with what that text reads back as.' });
  const title = view.appendChild(svg('text', { x: 12, y: 20, class: 'live-title' }));
  view.append(svg('text', { x: 16, y: 42 }, 'stored, exactly:'));
  const exact = view.appendChild(svg('text', { x: 16, y: 60, class: 'printing-mono printing-text' }));
  const rows = [0, 1, 2, 3].map((i) => {
    const y = 96 + i * 42;
    const group = view.appendChild(svg('g', { class: 'printing-row printing-hidden' }));
    const name = group.appendChild(svg('text', { x: 16, y, class: 'printing-mono' }));
    const text = group.appendChild(svg('text', { x: 96, y, class: 'printing-text' }));
    const back = group.appendChild(svg('text', { x: 96, y: y + 18 }));
    return { group, name, text, back };
  });
  figure.append(view);

  const options = html('div', 'live-options');
  const choice = html('div', 'live-choice');
  choice.append(html('span', null, 'Value'));
  const buttons = DATA.map((d, k) => {
    const button = html('button', null, d.label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(k === 1));
    choice.append(button);
    return button;
  });
  options.append(choice);
  const controls = html('div', 'live-controls printing-controls');
  const play = html('button', null, 'Play');
  const step = html('button', null, 'Step');
  const reset = html('button', null, 'Reset');
  for (const button of [play, step, reset]) button.type = 'button';
  controls.append(play, step, reset);
  const stats = html('dl', 'live-stats printing-stats');
  const stat = (name) => {
    const row = html('div');
    const dd = html('dd');
    row.append(html('dt', null, name), dd);
    stats.append(row);
    return dd;
  };
  const statShown = stat('printers');
  const statSame = stat('same double');
  const statOther = stat('another');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(options, controls, stats, say);

  let which = 1;
  let done = 0;
  let timer = 0;

  function draw() {
    const d = DATA[which];
    title.textContent = `Printing the double ${d.label}`;
    exact.textContent = d.exact;
    d.rows.forEach((r, i) => {
      const { group, name, text, back } = rows[i];
      group.classList.toggle('printing-hidden', i >= done);
      name.textContent = r.name;
      text.textContent = r.text;
      back.textContent = r.same ? 'reads back as the same double ✓' : `reads back as another double, ${r.back} ✗`;
      back.setAttribute('class', r.same ? 'printing-same' : 'printing-other');
    });
    const shown = d.rows.slice(0, done);
    statShown.textContent = `${done} of 4`;
    statSame.textContent = String(shown.filter((r) => r.same).length);
    statOther.textContent = String(shown.filter((r) => !r.same).length);
    step.disabled = done === STEPS;
    figure.classList.toggle('is-best', done === STEPS);
    let text;
    if (done === 0) text = `The double ${d.label} is stored as 8 bytes whose exact value in decimal starts ${d.exact}; press Step to print it.`;
    else {
      const r = d.rows[done - 1];
      const how = r.name === 'shortest' ? 'The shortest text that reads back as the same double' : `C's ${r.name}, ${r.name.slice(2, 4)} significant digits,`;
      text = `${how} gives ${r.text}. ${r.same ? 'Read back, it is the same double.' : `Read back, it is another double, ${r.back}: the digits printed were too few.`}`;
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
    if (done < STEPS) done += 1;
    draw();
    if (done < STEPS) timer = setTimeout(tick, GAP);
    else stop();
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (done === STEPS) done = 0;
    if (reduce) {
      done = STEPS;
      return draw();
    }
    draw();
    play.textContent = 'Pause';
    timer = setTimeout(tick, 350);
  });
  step.addEventListener('click', () => {
    stop();
    if (done < STEPS) done += 1;
    draw();
  });
  reset.addEventListener('click', () => {
    stop();
    done = 0;
    draw();
  });
  buttons.forEach((button, k) => {
    button.addEventListener('click', () => {
      stop();
      which = k;
      done = 0;
      buttons.forEach((other, j) => other.setAttribute('aria-pressed', String(j === k)));
      draw();
    });
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="printing"]')) mount(img);
