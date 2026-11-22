// The moving version of run.svg.
//
// One training run in one dimension, computed. The data density is
// p_d = N(1.3, 0.6²); the generator is G(z) = mu + sd z and p_g is the density
// of its samples; D(x) is the discriminator's answer. Each round has a
// discriminator step (G fixed, D goes to its optimum p_d / (p_d + p_g),
// Theorem 1) and a generator step (D fixed, one gradient step on the
// generator's loss). Play runs the rounds; the slider moves through them.
//
// Two switches choose the run. Start "near" with the loss log(1 - D) is the
// ideal run of the two theorems: it ends at p_g = p_d with D = 1/2. Start
// "far" with the same loss shows the two problems at once: D rejects every
// sample, the loss is flat there, the gradient is almost zero and the JS
// divergence stays at log 2. Start "far" with the loss log D is the paper's
// fix. Without JavaScript the plain pictures stay.
const NS = 'http://www.w3.org/2000/svg';
const MU_D = 1.3;
const SD_D = 0.6;
const STARTS = { near: [-1.4, 0.9], far: [-3.2, 0.6] }; // the generator's mean and spread before training
const RATE = [1.4, 0.5]; // its step sizes for the mean and for the log of the spread
const CAP = [0.9, 0.5]; // the most one step may change them, so that a steep loss does not overshoot
const ROUNDS = 15; // generator steps; a last discriminator step closes the run
const PHASES = 2 * ROUNDS + 1;
const PHASE_MS = 800;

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

const normal = (x, mu, sd) => Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
const sigmoid = (s) => 1 / (1 + Math.exp(-s));
const softplus = (s) => Math.max(s, 0) + Math.log1p(Math.exp(-Math.abs(s)));
// The optimal discriminator against the generator (mu, sd), as a logit: log(p_d / p_g).
const logit = (x, [mu, sd]) => Math.log(sd / SD_D) - ((x - MU_D) ** 2) / (2 * SD_D ** 2) + ((x - mu) ** 2) / (2 * sd ** 2);
const ease = (u) => u * u * (3 - 2 * u);

// The gradient of the generator's loss in its mean and in the log of its
// spread, against the discriminator that is optimal for it. The paper's first
// loss is log(1 - D(G(z))); its replacement is -log D(G(z)). Both are minimized.
function gradient([mu, sd], loss) {
  let [gMu, gSd] = [0, 0];
  for (let i = 0; i <= 200; i += 1) {
    const z = -5 + i / 20;
    const x = mu + sd * z;
    const d = sigmoid(logit(x, [mu, sd]));
    // d/dx log(1 - D(x)) = -D(x) logit'(x), and d/dx -log D(x) = -(1 - D(x)) logit'(x)
    const slope = -(loss === 'first' ? d : 1 - d) * (-(x - MU_D) / SD_D ** 2 + (x - mu) / sd ** 2);
    gMu += normal(z, 0, 1) * 0.05 * slope;
    gSd += normal(z, 0, 1) * 0.05 * slope * sd * z;
  }
  return [gMu, gSd];
}
const capped = (step, cap) => Math.max(-cap, Math.min(cap, step));

// The generators of a run: each is one gradient step from the one before,
// taken against the discriminator that is optimal for it. "pull" is the size
// of the gradient in the mean at each of them.
const RUNS = new Map();
function runOf(start, loss) {
  const name = `${start} ${loss}`;
  if (!RUNS.has(name)) {
    const generators = [STARTS[start]];
    const pull = [];
    for (let round = 0; round <= ROUNDS; round += 1) {
      const [mu, sd] = generators[round];
      const [gMu, gSd] = gradient([mu, sd], loss);
      pull.push(Math.abs(gMu));
      if (round < ROUNDS) generators.push([mu + capped(-RATE[0] * gMu, CAP[0]), Math.exp(Math.log(sd) + capped(-RATE[1] * gSd, CAP[1]))]);
    }
    RUNS.set(name, { generators, pull });
  }
  return RUNS.get(name);
}

// Where the run stands at position t, counted in steps: the generator, the
// discriminator's logit, and which of the two is being trained.
function stateAt(t, generators) {
  const phase = Math.max(0, Math.min(PHASES - 1, Math.floor(t)));
  const u = ease(Math.max(0, Math.min(1, t - phase)));
  const round = Math.floor(phase / 2);
  if (phase % 2 === 0) {
    const generator = generators[round];
    const before = round === 0 ? () => 0 : (x) => logit(x, generators[round - 1]);
    return { round, training: 'D', u, generator, logit: (x) => (1 - u) * before(x) + u * logit(x, generator) };
  }
  const [from, to] = [generators[round], generators[round + 1]];
  const generator = [from[0] + u * (to[0] - from[0]), Math.exp(Math.log(from[1]) + u * (Math.log(to[1]) - Math.log(from[1])))];
  return { round, training: 'G', u, generator, logit: (x) => logit(x, from) };
}

// V(D, G) and the JS divergence of p_d and p_g, by a sum over a fine grid.
function measure(state) {
  let [value, js] = [0, 0];
  for (let i = 0; i <= 320; i += 1) {
    const x = -8 + i * 0.05;
    const pd = normal(x, MU_D, SD_D);
    const pg = normal(x, ...state.generator);
    const s = state.logit(x);
    value += 0.05 * (-pd * softplus(-s) - pg * softplus(s));
    const m = (pd + pg) / 2;
    if (pd > 1e-12) js += 0.025 * pd * Math.log(pd / m);
    if (pg > 1e-12) js += 0.025 * pg * Math.log(pg / m);
  }
  return { value, js };
}

function trainingView() {
  const view = svg('svg', { viewBox: '0 0 340 310', role: 'img', 'aria-label': 'One training run in one dimension: the density of the data, the density of the generator’s samples, and above them the discriminator’s answer D of x.' });
  const [X0, X1, LO, HI] = [34, 326, -4.5, 4.5];
  const X = (x) => X0 + ((x - LO) / (HI - LO)) * (X1 - X0);
  const upper = (d) => 118 - d * 70; // D between 0 and 1
  const lower = (p) => 262 - (p / 0.72) * 104; // densities
  for (const [d, name] of [[0, '0'], [0.5, '½'], [1, '1']]) {
    view.append(svg('line', { x1: X0, y1: upper(d), x2: X1, y2: upper(d), class: 'live-level' }), svg('text', { x: X0 - 6, y: upper(d) + 4, 'text-anchor': 'end' }, name));
  }
  view.append(svg('line', { x1: X0, y1: lower(0), x2: X1, y2: lower(0), class: 'live-axis' }));
  for (let x = -4; x <= 4; x += 2) {
    view.append(svg('line', { x1: X(x), y1: lower(0), x2: X(x), y2: lower(0) + 4, class: 'live-axis' }), svg('text', { x: X(x), y: lower(0) + 17, 'text-anchor': 'middle' }, String(x).replace('-', '−')));
  }
  const xs = Array.from({ length: 181 }, (_, i) => LO + (i * (HI - LO)) / 180);
  const data = svg('path', { d: `M${xs.map((x) => `${X(x).toFixed(1)} ${lower(normal(x, MU_D, SD_D)).toFixed(1)}`).join('L')}`, class: 'live-stroke live-ink live-dash live-thin' });
  const fill = svg('path', { class: 'live-area live-red' });
  const samples = svg('path', { class: 'live-stroke live-red' });
  const answer = svg('path', { class: 'live-stroke live-blue' });
  view.append(
    fill, data, samples, answer,
    svg('text', { x: X0 + 4, y: 40, class: 'live-name live-blue' }, 'D(x)'),
    svg('text', { x: X0 + 4, y: 150, class: 'live-name' }, 'densities along x'),
    svg('text', { x: 12, y: 20, class: 'live-title' }, 'One training run'),
  );

  function draw(state) {
    const density = xs.map((x) => `${X(x).toFixed(1)} ${lower(normal(x, ...state.generator)).toFixed(1)}`).join('L');
    samples.setAttribute('d', `M${density}`);
    fill.setAttribute('d', `M${density}L${X1} ${lower(0)}L${X0} ${lower(0)}Z`);
    // D is drawn only where there is data or samples: elsewhere its value does not matter.
    let d = '';
    let pen = false;
    for (const x of xs) {
      const seen = normal(x, MU_D, SD_D) + normal(x, ...state.generator) > 0.004;
      if (seen) d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${upper(sigmoid(state.logit(x))).toFixed(1)}`;
      pen = seen;
    }
    answer.setAttribute('d', d);
  }
  return { view, draw };
}

function mount(img) {
  const figure = html('figure', 'live');
  const training = trainingView();

  const key = html('ul', 'live-key');
  for (const [cls, label, sub] of [['live-ink live-dash', 'data, density p', 'd'], ['live-red', 'generator’s samples, density p', 'g'], ['live-blue', 'discriminator’s answer D(x)', '']]) {
    const item = html('li');
    const name = html('span', null, label);
    if (sub) name.append(html('sub', null, sub));
    item.append(html('i', cls), name);
    key.append(item);
  }

  const controls = html('div', 'live-controls');
  const play = html('button', null, 'Play');
  play.type = 'button';
  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '0', max: String(PHASES * 20), step: '1', value: '0' });
  slider.setAttribute('aria-label', 'Position in the training run');
  controls.append(play, slider);

  // The two switches: where the generator starts, and which loss it follows.
  const choice = { start: 'near', loss: 'first' };
  const options = html('div', 'live-options');
  const choose = (field, label, name, entries) => {
    const group = html('div', 'live-choice');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', name);
    group.append(html('span', null, label));
    for (const [value, text] of entries) {
      const button = html('button', null, text);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(choice[field] === value));
      button.addEventListener('click', () => {
        if (choice[field] === value) return;
        choice[field] = value;
        for (const other of group.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === button));
        position = 0;
        slider.value = '0';
        stop();
      });
      group.append(button);
    }
    options.append(group);
  };
  choose('start', 'Start', 'Where the generator starts', [['near', 'near'], ['far', 'far']]);
  choose('loss', 'Generator’s loss', 'The loss the generator follows', [['first', 'log(1 − D)'], ['second', 'log D']]);

  const stats = html('dl', 'live-stats live-stats-four');
  const stat = (name) => {
    const row = html('div');
    const value = html('dd');
    row.append(html('dt', null, name), value);
    stats.append(row);
    return value;
  };
  const valueRound = stat('round');
  const valueV = stat('V(D, G)');
  const valueJS = stat('JS');
  const valuePull = stat('G’s gradient');
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(training.view, key, controls, options, stats, say);

  let position = 0; // in steps: a discriminator step, a generator step, and so on
  let running = false;
  let last = 0;

  function draw() {
    const run = runOf(choice.start, choice.loss);
    const state = stateAt(position, run.generators);
    const { value, js } = measure(state);
    const pull = run.pull[state.round];
    const apart = js > 0.68; // the data and the samples hardly overlap
    const round = `Round ${state.round + 1}`;
    training.draw(state);
    valueRound.textContent = `${state.round + 1} of ${ROUNDS + 1}`;
    valueV.textContent = (Math.abs(value) < 0.005 ? 0 : value).toFixed(2).replace('-', '−');
    valueJS.textContent = Math.max(0, js).toFixed(2);
    valuePull.textContent = pull.toFixed(2);
    slider.setAttribute('aria-valuetext', `round ${state.round + 1}, ${state.training === 'D' ? 'discriminator' : 'generator'} step`);
    const done = position >= PHASES;
    figure.classList.toggle('is-best', done && js < 0.005);
    let text;
    if (position <= 0) {
      text = choice.start === 'near'
        ? 'Before training: the generator’s samples lie to the left of the data, and the untrained discriminator answers ½ everywhere.'
        : 'Before training: the generator’s samples lie far to the left of the data and hardly overlap it. The untrained discriminator answers ½ everywhere.';
    } else if (done) {
      text = js < 0.005
        ? 'The samples are now distributed like the data. The best the discriminator can do is answer ½ everywhere, and V = −2 log 2 ≈ −1.39.'
        : `After ${ROUNDS} rounds the samples have hardly moved. The JS divergence is still log 2 ≈ 0.69: it does not say how far away the data is.`;
    } else if (state.training === 'D') {
      text = apart
        ? `${round}, discriminator step. G is fixed. The data and the samples hardly overlap, so D separates them almost perfectly: 1 on the data, 0 on the samples.`
        : `${round}, discriminator step. G is fixed. D rises where the data is denser than the samples and falls where it is not, toward its optimum. V goes up.`;
    } else if (pull < 0.005 && apart) {
      text = `${round}, generator step. D(G(z)) ≈ 0 for every sample, and log(1 − D) is flat there. The gradient is 0.00, so the samples stay where they are.`;
    } else if (choice.loss === 'second' && RATE[0] * pull > CAP[0]) {
      text = `${round}, generator step. D is low on the samples, and log D is steep there. The gradient is ${pull.toFixed(2)}, so the samples take the largest step allowed toward the data.`;
    } else {
      text = `${round}, generator step. D is fixed. The samples move to where D is high, where they pass for real.${choice.loss === 'first' ? ' V goes down.' : ''}`;
    }
    if (say.textContent !== text) say.textContent = text;
  }

  function stop() {
    running = false;
    play.textContent = position >= PHASES ? 'Play again' : 'Play';
    draw();
  }
  function frame(now) {
    if (!running || !figure.isConnected) return;
    position = Math.min(PHASES, position + Math.max(0, Math.min(50, now - last)) / PHASE_MS);
    last = now;
    slider.value = String(Math.round(position * 20));
    if (position >= PHASES) return stop();
    draw();
    requestAnimationFrame(frame);
  }
  play.addEventListener('click', () => {
    if (running) return stop();
    if (position >= PHASES) position = 0;
    running = true;
    play.textContent = 'Pause';
    last = performance.now();
    requestAnimationFrame(frame);
  });
  slider.addEventListener('input', () => {
    position = Number(slider.value) / 20;
    stop();
  });

  draw();
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="run"]')) mount(img);
