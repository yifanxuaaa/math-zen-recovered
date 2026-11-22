// Reading aids for a proof written in steps (see "A proof in steps" in the
// README). The build has already made each proof and each of its parts a
// <details>, so folding works without this script. This adds:
//   - a bar that stays in view while the proof is read;
//   - "Step by step": the whole proof becomes one spoiler that is read in
//     order. Steps already read are shown; the next step shows its reason as a
//     hint with its formula covered; everything after it is hidden until it is
//     reached. One step is uncovered at a time, 1, 2, 3, ...;
//   - fold all and unfold all for the parts;
//   - a link to a step ("#theorem-2-step-14") opens whatever is folded around it.
(() => {
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const button = (text) => {
    const node = el('button', null, text);
    node.type = 'button';
    return node;
  };

  for (const proof of document.querySelectorAll('details.proof')) {
    const steps = [...proof.querySelectorAll('ol.steps > li')];
    const parts = [...proof.querySelectorAll('details.proof-part')];
    if (!steps.length) continue;
    const number = (step) => step.id.match(/(\d+)$/)?.[1] ?? '';

    // Each step's formula goes in a frame that can be covered.
    for (const step of steps) {
      const frame = el('div', 'step-result');
      const formulas = [...step.querySelectorAll(':scope > .katex-block')];
      if (!formulas.length) continue;
      formulas[0].before(frame);
      frame.append(...formulas);
      const show = button('Show');
      show.className = 'step-show';
      show.setAttribute('aria-label', `Show the result of step ${number(step)}`);
      show.hidden = true;
      show.addEventListener('click', () => proof.querySelector('.proof-bar button.proof-next')?.click());
      frame.append(show);
    }

    const bar = el('div', 'proof-bar');
    const where = el('span', 'proof-where');
    const start = button('Step by step');
    const back = button('Back');
    const next = button('Next step');
    next.className = 'proof-next';
    const all = button('Show all');
    const fold = button('Fold parts');
    bar.append(where, start, back, next, all);
    if (parts.length > 1) bar.append(fold);
    proof.querySelector(':scope > summary').after(bar);

    let stepping = false;
    let shown = 0; // how many steps have been uncovered, counted from the first

    function draw() {
      proof.classList.toggle('is-stepping', stepping);
      steps.forEach((step, i) => {
        const isNext = stepping && i === shown;
        step.classList.toggle('is-next', isNext);
        step.classList.toggle('is-later', stepping && i > shown);
        const show = step.querySelector('.step-show');
        if (show) show.hidden = !isNext;
        for (const formula of step.querySelectorAll('.katex-block')) formula.toggleAttribute('aria-hidden', isNext);
      });
      // A part appears when its first step is reached.
      for (const part of parts) part.hidden = stepping && steps.indexOf(part.querySelector('ol.steps > li')) > shown;
      const name = proof.dataset.of ? `Proof of ${proof.dataset.of}` : 'Proof';
      where.textContent = stepping ? `${name}: step ${Math.min(shown + 1, steps.length)} of ${steps.length}${shown >= steps.length ? ', done' : ''}` : `${name}: ${steps.length} steps`;
      start.hidden = stepping;
      back.hidden = !stepping || shown === 0;
      next.hidden = !stepping || shown >= steps.length;
      all.hidden = !stepping;
      fold.hidden = stepping;
      fold.textContent = parts.some((part) => part.open) ? 'Fold parts' : 'Unfold parts';
    }

    // Uncover up to and including step number `count`, and bring the step that
    // is now next (or the last one) into view.
    function go(count, scroll = true) {
      shown = Math.max(0, Math.min(steps.length, count));
      const at = steps[Math.min(shown, steps.length - 1)];
      const part = at.closest('details.proof-part');
      if (part) part.open = true;
      proof.open = true;
      draw();
      if (scroll) at.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    function reveal() { go(shown + 1); }
    proof.revealTo = (step) => { if (stepping && steps.indexOf(step) >= shown) go(steps.indexOf(step) + 1, false); };

    start.addEventListener('click', () => {
      stepping = true;
      go(0);
      next.focus();
    });
    next.addEventListener('click', reveal);
    back.addEventListener('click', () => go(shown - 1));
    all.addEventListener('click', () => {
      stepping = false;
      draw();
    });
    fold.addEventListener('click', () => {
      const open = !parts.some((part) => part.open);
      for (const part of parts) part.open = open;
      draw();
    });
    for (const part of parts) part.addEventListener('toggle', draw);
    draw();
  }

  // A link to a step, or to anything else inside a fold, opens the folds around it.
  function open() {
    if (location.hash.length < 2) return;
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target?.closest('details.proof')) return;
    const step = target.closest('ol.steps > li');
    if (step) target.closest('details.proof').revealTo?.(step);
    let closed = false;
    for (let node = target.parentElement; node; node = node.parentElement) {
      if (node.tagName === 'DETAILS' && !node.open) {
        node.open = true;
        closed = true;
      }
    }
    if (closed) target.scrollIntoView({ block: 'start' });
  }
  addEventListener('hashchange', open);
  open();
})();
