// Calm background music, made in the browser: a low drone, slow bell notes on a
// five-note scale, and now and then a singing bowl. No audio file is loaded, and
// nothing sounds until the reader presses the Music button this script adds to
// the header. The choice lasts for the visit, so the music carries on from page
// to page; a new visit starts silent.
(() => {
  const nav = document.querySelector('.site-header nav');
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!nav || !AudioContext) return;

  const KEY = 'zen-music';
  const LEVEL = 0.7;
  const PULSE = 0.75; // seconds; notes fall on a loose multiple of this
  // D E G A B from A3 to A5, as MIDI notes. The scale has no semitones, so any
  // two of its notes sit well together and the melody can wander freely.
  const SCALE = [57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81];
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  let ctx = null;
  let master = null;
  let send = null;
  let timer = null;
  let on = false;
  let nextNote = 0;
  let nextBowl = 0;
  let degree = 5;
  let left = 0;

  const wanted = () => { try { return sessionStorage.getItem(KEY) === 'on'; } catch { return false; } };
  const remember = (value) => {
    try {
      if (value) sessionStorage.setItem(KEY, 'on');
      else sessionStorage.removeItem(KEY);
    } catch { /* storage is off; the music just won't follow to the next page */ }
  };

  function build() {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    // A safety net, not an effect: two notes landing together must never clip.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.005;
    limiter.release.value = 0.3;
    master.connect(limiter).connect(ctx.destination);

    // A room for the notes to ring in: five seconds of noise that fades and
    // darkens, used as the echo of every bell and bowl.
    const length = Math.floor(ctx.sampleRate * 5);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < length; i += 1) {
        const fade = (1 - i / length) ** 3;
        smooth += (Math.random() * 2 - 1 - smooth) * (0.06 + 0.5 * fade);
        data[i] = smooth * fade;
      }
    }
    const room = ctx.createConvolver();
    room.buffer = impulse;
    send = ctx.createGain();
    send.gain.value = 0.45;
    send.connect(room).connect(master);

    // The drone: D and A. Each is a pair of sines a fraction of a hertz apart,
    // so it beats slowly, and each swells on its own slow cycle.
    for (const [midi, level] of [[38, 0.05], [50, 0.045], [57, 0.022], [62, 0.012]]) {
      const swell = ctx.createGain();
      swell.gain.value = level;
      const cycle = ctx.createOscillator();
      const depth = ctx.createGain();
      cycle.frequency.value = rand(0.03, 0.08);
      depth.gain.value = level * 0.6;
      cycle.connect(depth).connect(swell.gain);
      cycle.start();
      for (const offset of [-0.15, 0.15]) {
        const osc = ctx.createOscillator();
        osc.frequency.value = hz(midi) + offset;
        osc.connect(swell);
        osc.start();
      }
      swell.connect(master);
    }
  }

  // Where a note sits between the two ears. It is heard directly and in the room.
  function place(pan) {
    const node = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (node.pan) node.pan.value = pan;
    node.connect(master);
    node.connect(send);
    return node;
  }

  // One struck, fading sine: the building block of both the bells and the bowl.
  function ring(out, t, freq, peak, decay, attack = 0.008) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.value = freq;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + decay + 0.05);
  }

  // A soft bell: the note, plus two quieter, shorter overtones for the strike.
  function bell(t, midi, level) {
    const out = place(rand(-0.6, 0.6));
    const f = hz(midi);
    const decay = rand(4, 6) * (midi > 74 ? 0.7 : 1);
    ring(out, t, f, level, decay);
    ring(out, t, f * 2, level * 0.22, decay * 0.35);
    ring(out, t, f * 3.01, level * 0.07, decay * 0.12);
  }

  // A singing bowl: a low note with two high partials, each doubled a little
  // out of tune so the sound slowly turns. The partials are notes of the scale.
  function bowl(t) {
    const out = place(0);
    const f = hz(Math.random() < 0.7 ? 50 : 57);
    for (const [ratio, level, decay] of [[1, 0.15, 14], [8 / 3, 0.045, 9], [4.5, 0.014, 5]]) {
      ring(out, t, f * ratio - 0.4, level, decay, 0.03);
      ring(out, t, f * ratio + 0.4, level, decay, 0.03);
    }
  }

  // Writes the next few seconds of music. A phrase is a handful of notes
  // stepping up or down the scale; between phrases there is a long breath.
  function compose() {
    const now = ctx.currentTime;
    const until = now + 2.5;
    if (nextBowl < until) {
      const t = Math.max(nextBowl, now + 0.05);
      bowl(t);
      nextBowl = t + rand(32, 52);
    }
    while (nextNote < until) {
      const t = Math.max(nextNote, now + 0.05);
      if (!left) {
        left = 2 + Math.floor(rand(0, 5));
        nextNote = t + rand(3.5, 7);
        continue;
      }
      degree += pick([-2, -1, -1, 1, 1, 2]);
      if (degree < 0) degree = 1;
      if (degree >= SCALE.length) degree = SCALE.length - 2;
      bell(t, SCALE[degree], rand(0.09, 0.14));
      // Now and then, a quieter note a fourth or a third below.
      if (degree >= 2 && Math.random() < 0.25) bell(t + 0.04, SCALE[degree - 2], 0.05);
      left -= 1;
      nextNote = t + PULSE * pick([2, 2, 3, 4, 6]);
    }
  }

  function start() {
    if (!ctx) build();
    on = true;
    button.setAttribute('aria-pressed', 'true');
    button.title = 'Stop the music';
    ctx.resume();
    const now = ctx.currentTime;
    nextBowl = now + 0.1;
    nextNote = now + 4;
    left = 0;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(LEVEL, now, 0.6);
    clearInterval(timer);
    timer = setInterval(compose, 500);
    compose();
  }

  function stop() {
    on = false;
    button.setAttribute('aria-pressed', 'false');
    button.title = 'Play calm background music';
    clearInterval(timer);
    if (!ctx) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    setTimeout(() => { if (!on) ctx.suspend(); }, 1500);
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sound';
  button.setAttribute('aria-label', 'Music'); // the word is hidden on small screens
  button.setAttribute('aria-pressed', 'false');
  button.title = 'Play calm background music';
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg><span>Music</span>';
  button.addEventListener('click', () => {
    // On a page reached with the music already on, the browser may still be
    // holding the sound back. Then this press lets it through; it is not a stop.
    if (on && ctx.state !== 'running') { ctx.resume(); return; }
    if (on) stop();
    else start();
    remember(on);
  });
  nav.append(button);

  // The first click or key press anywhere on such a page lets the sound through.
  const wake = (event) => {
    if (on && ctx.state !== 'running' && !event.target.closest?.('.sound')) ctx.resume();
  };
  document.addEventListener('pointerdown', wake);
  document.addEventListener('keydown', wake);

  // Coming back to a page with the Back button: follow the latest choice.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || wanted() === on) return;
    if (wanted()) start();
    else stop();
  });

  if (wanted()) start();
})();
