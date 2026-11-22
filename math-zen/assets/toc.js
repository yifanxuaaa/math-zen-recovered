// The contents list on a topic page arranged in parts (topics/algorithms/).
// Fills in how many pages each part and group has, marks the group being read,
// and opens the list on wide screens; on narrow ones it is a "Contents" bar
// that closes again after a link is chosen. Nothing here moves on its own.
(() => {
  const toc = document.querySelector('details.toc');
  if (!toc) return;
  const wide = window.matchMedia('(min-width: 1001px)');
  const fit = () => { toc.open = wide.matches; };
  fit();
  wide.addEventListener('change', fit);
  toc.addEventListener('click', (event) => { if (event.target.closest('a') && !wide.matches) toc.open = false; });

  // Pages written so far in each part and group (a planned row does not count).
  const links = [...toc.querySelectorAll('a[href^="#"]')];
  for (const link of links) {
    const section = document.getElementById(link.hash.slice(1))?.closest('section');
    if (!section) continue;
    const rows = [...section.querySelectorAll('.rows > li')];
    const written = rows.filter((row) => !row.querySelector('.tag-planned')).length;
    const count = document.createElement('span');
    count.className = 'toc-count';
    count.textContent = written ? String(written) : 'planned';
    count.setAttribute('aria-label', written ? `${written} ${written === 1 ? 'page' : 'pages'}` : 'planned');
    link.append(count);
  }

  // The group whose title was passed last is the one being read.
  const groups = links.filter((link) => !link.classList.contains('toc-part'))
    .map((link) => ({ link, title: document.getElementById(link.hash.slice(1)) }))
    .filter((group) => group.title);
  let current = null;
  const mark = () => {
    const line = wide.matches ? 120 : 140;
    let next = null;
    for (const group of groups) if (group.title.getBoundingClientRect().top < line) next = group;
    if (next === current) return;
    for (const link of links) link.removeAttribute('aria-current');
    current = next;
    if (!current) return;
    current.link.setAttribute('aria-current', 'location');
    current.link.closest('.toc-parts > li')?.querySelector('.toc-part')?.setAttribute('aria-current', 'true');
  };
  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; mark(); });
  }, { passive: true });
  mark();
})();
