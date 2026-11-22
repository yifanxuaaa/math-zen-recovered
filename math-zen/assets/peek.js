// A link to a note opens the note in a side panel, so the statement can be
// checked without leaving the proof. The link is still an ordinary link: with a
// modifier key, a middle click, or no JavaScript, it simply opens the note page.
// Links to papers are left alone; a paper is too long to read in a panel.
(() => {
  let panel = null;
  let opener = null;

  function close() {
    if (!panel) return;
    panel.remove();
    panel = null;
    opener?.focus();
    opener = null;
  }

  function build() {
    panel = document.createElement('aside');
    panel.className = 'peek';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'peek-title');
    panel.innerHTML = '<div class="peek-bar"><span class="peek-kind">Note</span><button type="button" class="peek-close" aria-label="Close note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><h2 id="peek-title" tabindex="-1"></h2><div class="peek-body prose"></div><a class="peek-open">Open the full note<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>';
    panel.querySelector('.peek-close').addEventListener('click', close);
    document.body.append(panel);
  }

  async function open(link) {
    const url = new URL(link.href);
    let doc;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    } catch {
      location.href = link.href; // could not load it here; go to the page instead
      return;
    }
    const body = doc.querySelector('.prose');
    if (!body) { location.href = link.href; return; }
    // The note's own relative addresses are resolved against the note, not this page.
    for (const node of body.querySelectorAll('[src], [href]')) {
      const attr = node.hasAttribute('src') ? 'src' : 'href';
      const value = node.getAttribute(attr);
      if (value && !value.startsWith('#')) node.setAttribute(attr, new URL(value, url).href);
    }
    for (const node of body.querySelectorAll('[id]')) node.removeAttribute('id');

    if (!panel) build();
    opener = link;
    panel.querySelector('#peek-title').textContent = doc.querySelector('main h1')?.textContent ?? link.textContent;
    panel.querySelector('.peek-body').replaceChildren(...document.importNode(body, true).childNodes);
    panel.querySelector('.peek-open').href = link.href;
    panel.scrollTop = 0;
    panel.querySelector('#peek-title').focus();
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a.note-link');
    if (link && !link.closest('.peek')) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(link);
      return;
    }
    if (panel && !event.target.closest('.peek')) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && panel && !document.querySelector('.voice-editor')) close();
  });
})();
