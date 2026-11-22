#!/usr/bin/env node
// Builds the Math Zen site into dist/ from the find-peace-in-math wiki.
//
//   node build.mjs                        content from ../find-peace-in-math
//   MATH_ZEN_CONTENT=/path node build.mjs content from somewhere else
//
// The wiki stays the source of truth: titles, page lists, reading orders and the
// writing itself are read from its Markdown. Nothing in the wiki is modified.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import mdKatex from '@vscode/markdown-it-katex';
import katex from 'katex';
import { site, tiles, topics as topicConfig, series as seriesConfig, gridOrder } from './site.config.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.resolve(ROOT, process.env.MATH_ZEN_CONTENT ?? '../find-peace-in-math');
const OUT = path.join(ROOT, 'dist');
const warnings = [];

// ---------- small helpers ----------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function write(rel, content) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function frontMatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: raw };
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if (/^\[.*\]$/.test(value)) value = JSON.parse(value);
    else value = value.replace(/^"(.*)"$/, '$1');
    data[kv[1]] = value;
  }
  return { data, body: raw.slice(m[0].length) };
}

// Splits a wiki page into its title, the text before the first section, and its
// `##` sections. The recovered writing is lifted out first so that headings
// inside it are never mistaken for page structure.
function parsePage(raw) {
  const { data, body } = frontMatter(raw);
  let recovered = null;
  const rest = body.replace(/<!--\s*recovered:start\s*-->\n?([\s\S]*?)<!--\s*recovered:end\s*-->/, (_, inner) => {
    recovered = inner.trim();
    return '';
  });
  let title = null;
  let fence = false;
  let current = null;
  const lede = [];
  const sections = [];
  for (const line of rest.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (!fence) {
      const h1 = line.match(/^# (.+)/);
      if (h1 && title === null) { title = h1[1].trim(); continue; }
      const h2 = line.match(/^## (.+)/);
      if (h2) { current = { heading: h2[1].trim(), lines: [] }; sections.push(current); continue; }
    }
    (current ? current.lines : lede).push(line);
  }
  return {
    data,
    title,
    recovered,
    lede: lede.join('\n').trim(),
    sections: sections.map((s) => ({ heading: s.heading, body: s.lines.join('\n').trim() })),
  };
}

const section = (page, name) => page.sections.find((s) => s.heading.toLowerCase() === name.toLowerCase());
const links = (text) => [...(text ?? '').matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map((m) => ({ text: m[1], href: m[2] }));
const bullets = (text) => (text ?? '').split('\n').map((l) => l.match(/^\s*[-*]\s+(.*)$/)?.[1]).filter(Boolean);

function pngSize(file) {
  try {
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(24);
    fs.readSync(fd, buf, 0, 24, 0);
    fs.closeSync(fd);
    if (buf.toString('latin1', 1, 4) !== 'PNG') return null;
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  } catch {
    return null;
  }
}

// ---------- load the wiki ----------

const pages = new Map(); // key ("notes/kl-divergence") -> page

function loadDir(kind) {
  const dir = path.join(CONTENT, kind);
  if (!fs.existsSync(dir)) return;
  for (const slug of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, slug, 'index.md');
    if (!fs.existsSync(file)) continue;
    const page = parsePage(read(file));
    pages.set(`${kind}/${slug}`, { ...page, kind, slug, key: `${kind}/${slug}`, title: page.data.title ?? page.title ?? slug });
  }
}
for (const kind of ['topics', 'series', 'notes', 'papers']) loadDir(kind);

// Where a wiki link points on the site: another page, the home page, the
// original repository (for archived files that are not published here), or nowhere.
function resolve(fromKey, href, commit) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return { external: href };
  if (href.startsWith('#')) return { anchor: href };
  const [file, hash] = href.split('#');
  const abs = path.posix.normalize(path.posix.join(fromKey, decodeURI(file)));
  if (abs === 'README.md') return { key: '' };
  const key = abs.replace(/\/index\.md$/, '');
  if (pages.has(key)) return { key, hash };
  const archived = abs.match(/^archive\/ai-study-note\/(.+)$/);
  if (archived) return { external: `${site.sourceRepo}/blob/${commit ?? 'HEAD'}/${encodeURI(archived[1])}` };
  return null;
}

const rootOf = (key) => (key ? '../'.repeat(key.split('/').length) : '');
const urlTo = (fromKey, toKey) => `${rootOf(fromKey)}${toKey ? `${toKey}/` : ''}` || './';

// Links listed in a section, resolved to the pages that exist on the site.
function pageLinks(page, name) {
  const s = section(page, name);
  if (!s) return [];
  return links(s.body)
    .map((l) => resolve(page.key, l.href)?.key)
    .filter((key) => key && pages.has(key))
    .map((key) => pages.get(key));
}

// ---------- markdown ----------

const md = new MarkdownIt({ html: true, linkify: false, typographer: false });
md.use(mdKatex.default ?? mdKatex, {
  katex,
  throwOnError: false,
  strict: (code, msg, token) => {
    if (code !== 'unicodeTextInMathMode') warnings.push(`KaTeX ${code}: ${msg}`);
    return 'ignore';
  },
});

const plainText = (tokens) => tokens.map((t) => (t.children ? plainText(t.children) : t.type === 'text' || t.type === 'code_inline' ? t.content : '')).join('');

md.renderer.rules.heading_open = (tokens, idx, options, env) => {
  const level = Math.min(6, Math.max(2, Number(tokens[idx].tag.slice(1)) + (env.shift ?? 0)));
  const inline = tokens[idx + 1];
  const base = plainText(inline.children ?? []).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
  let id = base;
  for (let n = 2; env.ids.has(id); n += 1) id = `${base}-${n}`;
  env.ids.add(id);
  if (level === 2) {
    const html = md.renderer.renderInline(inline.children ?? [], options, env).replace(/<\/?a\b[^>]*>/g, '').replace(/[:：]\s*$/, '');
    env.toc.push({ id, html });
  }
  env.headingTags.push(`h${level}`);
  return `<h${level} id="${id}">`;
};
md.renderer.rules.heading_close = (tokens, idx, options, env) => `</${env.headingTags.pop()}>\n`;

md.renderer.rules.link_open = (tokens, idx, options, env) => {
  const target = resolve(env.page.key, tokens[idx].attrGet('href') ?? '', env.page.data.source_commit);
  env.linkStack.push(Boolean(target));
  if (!target) return '';
  if (target.external) return `<a href="${esc(target.external)}" target="_blank" rel="noopener noreferrer">`;
  if (target.anchor) return `<a href="${esc(target.anchor)}">`;
  return `<a href="${esc(urlTo(env.page.key, target.key) + (target.hash ? `#${target.hash}` : ''))}">`;
};
md.renderer.rules.link_close = (tokens, idx, options, env) => (env.linkStack.pop() ? '</a>' : '');

md.renderer.rules.image = (tokens, idx, options, env) => {
  const src = tokens[idx].attrGet('src') ?? '';
  let alt = plainText(tokens[idx].children ?? []);
  if (!alt || /^(image-)?[\d-]+$/.test(alt)) alt = 'Figure from the original notes';
  else alt = alt.replace(/[-_]+/g, ' ');
  const local = !/^[a-z][a-z0-9+.-]*:/i.test(src);
  const size = local ? pngSize(path.join(CONTENT, env.page.key, decodeURI(src))) : null;
  if (local && !size) warnings.push(`${env.page.key}: image not found or not a PNG: ${src}`);
  const dims = size ? ` width="${size.width}" height="${size.height}"` : '';
  return `<img src="${esc(src)}" alt="${esc(alt)}"${dims} loading="lazy" decoding="async">`;
};

md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';

function render(page, source, { shift = 0 } = {}) {
  const env = { page, shift, ids: new Set(), toc: [], headingTags: [], linkStack: [] };
  const html = md.render(source, env);
  return { html, toc: env.toc, math: html.includes('class="katex') };
}

// Recovered notes start at whatever heading level they were written at; move the
// shallowest one to <h2> so every article has the same outline under its title.
function headingShift(source) {
  let fence = false;
  let min = 7;
  for (const line of source.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const h = !fence && line.match(/^(#{1,6})\s/);
    if (h) min = Math.min(min, h[1].length);
  }
  return min === 7 ? 0 : 2 - min;
}

// A plain-language opening sentence for listings, when the note has one. Notes
// that open mid-thought ("Thus, ...", "as shown above") are listed by title alone.
function excerpt(source) {
  for (const block of source.split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text || /^#/.test(text)) continue;
    if (/^(!|\$|[-*+]\s|\d+\.\s|\||```|~~~|>|<)/.test(text) || text.includes('$')) return '';
    const clean = text.replace(/\s+/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '');
    if (!/^[A-Z]/.test(clean) || /^(Thus|So|Then|Hence|Therefore|And|But|Here|Based on|Similar)\b/.test(clean)) return '';
    const sentence = clean.match(/^.{48,170}?[.?!](?=\s|$)/)?.[0];
    if (!sentence || /\b(above|below)\b/i.test(sentence)) return '';
    return sentence;
  }
  return '';
}

// ---------- derive the site model ----------

const kindLabel = { notes: 'Note', papers: 'Paper', series: 'Series', topics: 'Topic' };
const kindLong = { notes: 'Standalone note', papers: 'Paper reading' };

// Core question and scope for each topic, from the wiki's own topic table.
const topicTable = new Map();
if (fs.existsSync(path.join(CONTENT, 'topic.md'))) {
  for (const line of read(CONTENT, 'topic.md').split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length >= 5 && cells[2].endsWith('?')) topicTable.set(cells[1], { question: cells[2], scope: cells[3] });
  }
}

const topics = topicConfig.map((config, index) => {
  const page = pages.get(`topics/${config.slug}`);
  if (!page) throw new Error(`No wiki page for topic "${config.slug}" in ${CONTENT}/topics`);
  const notes = pageLinks(page, 'Standalone Notes');
  const papers = pageLinks(page, 'Paper Readings');
  return { ...config, ...(topicTable.get(page.title) ?? {}), index, page, key: page.key, title: page.title, notes, papers, reading: [...notes, ...papers] };
});
const topicBySlug = new Map(topics.map((t) => [t.slug, t]));
const topicOf = (page) => topicBySlug.get(page.data.primary_topic);

const seriesList = seriesConfig.map((config) => {
  const page = pages.get(`series/${config.slug}`);
  if (!page) throw new Error(`No wiki page for series "${config.slug}" in ${CONTENT}/series`);
  const steps = (section(page, 'Reading Order')?.body ?? '')
    .split('\n')
    .map((line) => line.match(/^\s*\d+\.\s+\[([^\]]+)\]\(([^)\s]+)\)\s*(?:[—–-]\s*)?(.*)$/))
    .filter(Boolean)
    .map((m) => ({ target: pages.get(resolve(page.key, m[2])?.key), text: m[1], note: m[3].trim() }));
  const [summary, ...rest] = page.lede.split(/\n\s*\n/);
  return { ...config, page, key: page.key, title: page.title, steps, summary: summary ?? '', rest, questions: bullets(section(page, 'Questions to Follow')?.body), topic: topicOf(page) };
});

for (const page of pages.values()) {
  if (page.kind !== 'notes' && page.kind !== 'papers') continue;
  const source = page.recovered ?? '';
  page.minutes = Math.max(1, Math.round(source.split(/\s+/).filter(Boolean).length / 180));
  page.excerpt = excerpt(source);
  if (!topicOf(page)) warnings.push(`${page.key}: unknown primary_topic "${page.data.primary_topic}"`);
}

const allNotes = [...pages.values()].filter((p) => p.kind === 'notes');
const allPapers = [...pages.values()].filter((p) => p.kind === 'papers');

// ---------- shared markup ----------

const icons = {
  leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4c-8-1-14 3-14 9a5 5 0 0 0 8 4c4-3 6-8 6-13Z"/><path d="M4 21c1-6 5-9 10-12"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v14M3 3h4a5 5 0 0 1 5 4 5 5 0 0 1 5-4h4v16h-4a5 5 0 0 0-5 2 5 5 0 0 0-5-2H3V3Z"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg>',
};

const tileImg = (root, name, { cls = '', alt = tiles[name], lazy = true, size = 324 } = {}) =>
  `<img${cls ? ` class="${cls}"` : ''} src="${root}assets/tiles/${name}.webp" alt="${esc(alt)}" width="${size}" height="${size}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">`;

const countPills = (topic) =>
  [topic.notes.length && plural(topic.notes.length, 'note'), topic.papers.length && plural(topic.papers.length, 'paper reading')]
    .filter(Boolean)
    .map((label) => `<span class="pill">${label}</span>`)
    .join('');

let cssHref = 'assets/site.css';

function layout({ key, title, description, body, math = false, current = '', absolute = false }) {
  const root = absolute ? '/' : rootOf(key);
  const home = absolute ? '/' : key ? root : '';
  const canonical = `${site.url}/${key ? `${key}/` : ''}`;
  const nav = [['topics', 'Topics'], ['series', 'Series'], ['about', 'About']]
    .map(([id, label]) => `<a href="${home}#${id}"${current === id ? ' aria-current="true"' : ''}>${label}</a>`)
    .join('\n        ');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f9f8f1">
    <meta name="description" content="${esc(description)}">
    <title>${esc(title)}</title>${absolute ? '' : `\n    <link rel="canonical" href="${canonical}">`}
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="${site.name}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="${site.url}/assets/share.jpg">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="${root}assets/favicon.png" type="image/png">
    <link rel="apple-touch-icon" href="${root}assets/apple-touch-icon.png">
    <link rel="preload" href="${root}assets/fonts/fraunces-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="${root}assets/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>${math ? `\n    <link rel="stylesheet" href="${root}assets/katex/katex.min.css">` : ''}
    <link rel="stylesheet" href="${root}${cssHref}">
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header container">
      <a class="brand" href="${home || './'}" aria-label="${site.name} home">
        <img class="brand-mark" src="${root}assets/avatar.png" alt="" width="40" height="40">
        <span>Math Zen<span class="brand-dot">.</span></span>
      </a>
      <nav aria-label="Main navigation">
        ${nav}
      </nav>
    </header>

    <main id="main">
${body}
    </main>

    <footer class="site-footer container">
      <a class="footer-brand" href="${home || './'}">Math Zen<span class="brand-dot">.</span></a>
      <p>Made for the joy of figuring it out.</p>
      <div class="footer-links"><span>mathzen.me</span><a href="${site.sourceRepo}" target="_blank" rel="noopener noreferrer">Original notes ${icons.out}</a></div>
    </footer>
  </body>
</html>
`;
}

const crumbs = (items) =>
  `<nav class="crumbs container" aria-label="Breadcrumb">${items
    .map((item) => (item.href ? `<a href="${item.href}">${esc(item.label)}</a>` : `<span aria-current="page">${esc(item.label)}</span>`))
    .join('<span aria-hidden="true">/</span>')}</nav>`;

function entry(fromKey, page) {
  const meta = page.kind === 'series' ? '' : `≈ ${page.minutes} min${page.data.coverage === 'fragment' ? ' · fragment' : ''}`;
  return `<li><a class="entry" href="${urlTo(fromKey, page.key)}"><span class="entry-title">${esc(page.title)}</span>${meta ? `<span class="entry-meta">${meta}</span>` : ''}${page.excerpt ? `<span class="entry-excerpt">${esc(page.excerpt)}</span>` : ''}</a></li>`;
}

const linkList = (fromKey, list) =>
  `<ul class="link-list">${list.map((p) => `<li><a href="${urlTo(fromKey, p.key)}"><span class="kind">${kindLabel[p.kind]}</span><span>${esc(p.title)}</span></a></li>`).join('')}</ul>`;

function pager(root, prev, next) {
  if (!prev && !next) return '';
  const link = (item, cls, label) => {
    if (!item) return '';
    const img = item.tile ? tileImg(root, item.tile, { alt: '', size: 56 }) : '';
    const text = `<span><small>${label}</small><strong>${esc(item.title)}</strong></span>`;
    return `<a class="${cls}${item.tone ? ` ${item.tone}` : ''}" href="${item.href}">${cls === 'next' ? text + img : img + text}</a>`;
  };
  return `<nav class="pager container" aria-label="More to read">${link(prev, 'prev', prev?.label)}${link(next, 'next', next?.label)}</nav>`;
}

// ---------- pages ----------

function homePage() {
  const byTile = new Map([
    ...topics.map((t) => [t.tile, { href: `${t.key}/`, label: t.name, tone: t.tone }]),
    ...seriesList.map((s) => [s.tile, { href: `${s.key}/`, label: s.short ?? s.title, small: 'Reading series' }]),
  ]);
  const grid = gridOrder
    .map((name) => {
      const to = byTile.get(name);
      const img = tileImg('', name, { lazy: false });
      if (!to) return `<span class="tile">${img}</span>`;
      return `<a class="tile${to.tone ? ` ${to.tone}` : ''}" href="${to.href}">${img}<span class="tile-label">${to.small ? `<small>${to.small}</small>` : ''}${esc(to.label)}</span></a>`;
    })
    .join('\n              ');

  const cards = topics
    .map(
      (t) => `<a class="topic-card ${t.tone}" href="${t.key}/">
              ${tileImg('', t.tile, { cls: 'topic-thumb', alt: '' })}
              <div class="topic-body">
                <span class="topic-gesture">${esc(t.gesture)}</span>
                <h3>${esc(t.name)}</h3>
                <p>${esc(t.blurb)}</p>
                <div class="topic-meta">${t.start ? '<span class="pill is-quiet">A good place to start</span>' : ''}${countPills(t)}</div>
              </div>
            </a>`,
    )
    .join('\n            ');

  const paths = seriesList
    .map(
      (s) => `<a class="series-card" href="${s.key}/">
              <div class="series-top">${tileImg('', s.tile, { cls: 'series-thumb', alt: '' })}<span class="series-gesture">${esc(s.gesture)}</span></div>
              <h3>${esc(s.title)}</h3>
              <p>${esc(s.summary)}</p>
              <div class="topic-meta"><span class="pill">${plural(s.steps.length, 'step')}</span>${s.topic ? `<span class="pill is-quiet">${esc(s.topic.name)}</span>` : ''}</div>
            </a>`,
    )
    .join('\n            ');

  const body = `      <section class="hero container" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="welcome">${icons.leaf}A little space to think</p>
          <h1 id="hero-title">Find your calm.<br><span>Follow the math.</span></h1>
          <p class="hero-description">Big ideas can start with small steps. Explore math and AI, one idea, one proof, one little “aha!” at a time.</p>
          <a class="button" href="#topics">Explore the topics ${icons.down}</a>
          <p class="gentle-note">Bring your curiosity. We’ll take it from there.</p>
        </div>
        <figure class="hero-art">
          <div class="art-frame">
            <div class="tile-grid">
              ${grid}
            </div>
          </div>
          <figcaption><span class="caption-line" aria-hidden="true"></span>Nine quiet moments. Nine ways in.<span class="caption-line" aria-hidden="true"></span></figcaption>
        </figure>
      </section>

      <section class="topics-section" id="topics" aria-labelledby="topics-title">
        <div class="container">
          <div class="section-heading">
            <div>
              <h2 id="topics-title">Pick a little rabbit hole.</h2>
              <p>Six corners of the same garden. Start wherever you’re curious.</p>
            </div>
            <span class="section-aside">${plural(topics.length, 'topic')} · ${plural(allNotes.length, 'note')} · ${plural(allPapers.length, 'paper reading')}</span>
          </div>
          <div class="topic-grid">
            ${cards}
          </div>
          <p class="reading-note">${icons.book}Concept notes for the building blocks. Paper readings for the bigger picture.</p>
        </div>
      </section>

      <section class="series-section" id="series" aria-labelledby="series-title">
        <div class="container">
          <div class="section-heading">
            <div>
              <h2 id="series-title">Or follow a path.</h2>
              <p>The same notes, lined up in a reading order, for when you’d like a guide.</p>
            </div>
          </div>
          <div class="series-grid">
            ${paths}
          </div>
        </div>
      </section>

      <section class="about-section container" id="about" aria-labelledby="about-title">
        <div class="about-heading">${tileImg('', 'smile', { alt: '', size: 84 })}<h2 id="about-title">Less rush.<br>More understanding.</h2></div>
        <div class="about-copy">
          <p>AI moves fast. Here, we take our time.</p>
          <p>Math Zen is my little notebook of ideas, proofs, and AI papers. A place to unpack the interesting bits, connect the dots, and enjoy the feeling of finally understanding something.</p>
          <p>Most pages are early drafts from that notebook. Some are only fragments, and each one says what still needs a second look.</p>
          <p class="about-signoff">You don’t need to know everything to begin.</p>
          <div class="about-stats"><span class="pill">${plural(allNotes.length, 'note')}</span><span class="pill">${plural(allPapers.length, 'paper reading')}</span><span class="pill">${plural(seriesList.length, 'reading series', 'reading series')}</span></div>
        </div>
      </section>`;

  return layout({ key: '', title: `${site.name} — A little space to think`, description: site.description, body });
}

function topicPage(topic) {
  const { page, key } = topic;
  const root = rootOf(key);
  const main = [];
  const side = [];

  for (const s of page.sections) {
    const listed = links(s.body).map((l) => pages.get(resolve(key, l.href)?.key)).filter(Boolean);
    const id = s.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (/^(standalone notes|paper readings)$/i.test(s.heading)) {
      main.push(`<section aria-labelledby="${id}">
            <h2 class="listing-title" id="${id}">${esc(s.heading)}${listed.length ? `<span class="count">${listed.length}</span>` : ''}</h2>
            ${listed.length ? `<ul class="entry-list">${listed.map((p) => entry(key, p)).join('')}</ul>` : '<p class="empty">Nothing here yet.</p>'}
          </section>`);
    } else if (listed.length) {
      side.push(`<section class="side-card" aria-labelledby="${id}"><h2 id="${id}">${esc(s.heading)}</h2>${linkList(key, listed)}</section>`);
    } else if (bullets(s.body).length) {
      side.push(`<section class="side-card" aria-labelledby="${id}"><h2 id="${id}">${esc(s.heading)}</h2><ul class="todo-list">${bullets(s.body).map((b) => `<li>${esc(b)}</li>`).join('')}</ul></section>`);
    }
  }

  const neighbour = (t, label) => t && { href: urlTo(key, t.key), title: t.title, tile: t.tile, tone: t.tone, label };
  const body = `      ${crumbs([{ label: 'Home', href: root }, { label: 'Topics', href: `${root}#topics` }, { label: topic.name }])}
      <header class="page-hero container ${topic.tone}">
        <div>
          <p class="eyebrow">Topic ${topic.index + 1} of ${topics.length}</p>
          <h1>${esc(topic.title)}</h1>
          ${topic.question ? `<p class="page-question">${esc(topic.question)}</p>` : ''}
          ${topic.scope ? `<p class="page-scope">${esc(topic.scope)}</p>` : `<p class="page-scope">${esc(topic.blurb)}</p>`}
          <div class="topic-meta">${countPills(topic)}</div>
        </div>
        <figure class="page-tile">
          <div class="art-frame">${tileImg(root, topic.tile, { lazy: false })}</div>
          <figcaption>${esc(topic.gesture)}</figcaption>
        </figure>
      </header>
      <div class="page-body container ${topic.tone}">
        <div class="page-main">
          ${main.join('\n          ')}
        </div>
        <aside class="page-side">
          ${side.join('\n          ')}
        </aside>
      </div>
      ${pager(root, neighbour(topics[topic.index - 1], 'Previous topic'), neighbour(topics[topic.index + 1], 'Next topic'))}`;

  return layout({ key, title: `${topic.title} — ${site.name}`, description: topic.question ? `${topic.question} ${topic.scope}` : topic.blurb, body, current: 'topics' });
}

function seriesPage(s) {
  const { page, key } = s;
  const root = rootOf(key);
  const steps = s.steps
    .map((step) => {
      if (!step.target) return `<li><span>${esc(step.text)}</span>${step.note ? `<p>${esc(step.note)}</p>` : ''}</li>`;
      return `<li><a href="${urlTo(key, step.target.key)}">${esc(step.target.title)}<span class="pill is-quiet">${kindLabel[step.target.kind]} · ≈ ${step.target.minutes} min</span></a>${step.note ? `<p>${esc(step.note)}</p>` : ''}</li>`;
    })
    .join('\n            ');
  const others = seriesList.filter((o) => o !== s);
  const position = seriesList.indexOf(s);
  const neighbour = (o, label) => o && { href: urlTo(key, o.key), title: o.title, tile: o.tile, label };
  const tone = s.topic?.tone ?? '';

  const body = `      ${crumbs([{ label: 'Home', href: root }, { label: 'Reading series', href: `${root}#series` }, { label: s.title }])}
      <header class="page-hero container">
        <div>
          <p class="eyebrow">Reading series · ${plural(s.steps.length, 'step')}</p>
          <h1>${esc(s.title)}</h1>
          <div class="lede">${[s.summary, ...s.rest].filter(Boolean).map((p) => `<p>${esc(p.replace(/\s+/g, ' '))}</p>`).join('')}</div>
        </div>
        <figure class="page-tile">
          <div class="art-frame">${tileImg(root, s.tile, { lazy: false })}</div>
          <figcaption>${esc(s.gesture)}</figcaption>
        </figure>
      </header>
      <div class="page-body container">
        <div class="page-main">
          <section aria-labelledby="reading-order">
            <h2 class="listing-title" id="reading-order">Reading order</h2>
            <ol class="steps">
            ${steps}
            </ol>
          </section>
        </div>
        <aside class="page-side">
          ${s.topic ? `<a class="side-topic ${tone}" href="${urlTo(key, s.topic.key)}">${tileImg(root, s.topic.tile, { alt: '', size: 64 })}<span><small>Part of</small><strong>${esc(s.topic.title)}</strong></span></a>` : ''}
          ${s.questions.length ? `<section class="side-card" aria-labelledby="questions"><h2 id="questions">Questions to follow</h2><ul class="plain-list">${s.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></section>` : ''}
          ${others.length ? `<section class="side-card" aria-labelledby="other-series"><h2 id="other-series">Other reading series</h2>${linkList(key, others.map((o) => o.page))}</section>` : ''}
        </aside>
      </div>
      ${pager(root, neighbour(seriesList[position - 1], 'Previous series'), neighbour(seriesList[position + 1], 'Next series'))}`;

  return layout({ key, title: `${s.title} — ${site.name}`, description: s.summary.replace(/\s+/g, ' '), body, current: 'series' });
}

// Sections of a note or paper that the article template places itself.
const asideSections = [
  ['Prerequisites', 'Read first'],
  ['Related Papers', 'Related papers'],
  ['Used in / Applications', 'Used in'],
  ['Referenced by', 'Referenced by'],
  ['Reading Series', 'Reading series'],
];
const handledSections = new Set(['source', 'topic', 'recovered writing', 'items to recheck', ...asideSections.map(([name]) => name.toLowerCase())]);

function articlePage(page) {
  const { key, data } = page;
  const root = rootOf(key);
  const topic = topicOf(page);
  const tone = topic?.tone ?? '';

  // Anything in the page that is not one of the wiki's standard sections is
  // still writing, so it stays in the article body.
  const extra = page.sections.filter((s) => !handledSections.has(s.heading.toLowerCase())).map((s) => `## ${s.heading}\n\n${s.body}`);
  const source = [page.recovered ?? '', ...extra].join('\n\n');
  const article = render(page, source, { shift: headingShift(source) });
  const lede = page.lede ? render(page, page.lede) : null;
  const recheck = section(page, 'Items to Recheck');
  const recheckHtml = recheck?.body ? render(page, recheck.body) : null;
  const math = article.math || Boolean(lede?.math) || Boolean(recheckHtml?.math);

  const meta = [`<span>≈ ${page.minutes} min read</span>`];
  if (data.paper_url) meta.push(`<a href="${esc(data.paper_url)}" target="_blank" rel="noopener noreferrer">Original paper ${icons.out}</a>`);
  if (data.source_repository && data.source_path) {
    const lines = Array.isArray(data.source_lines) ? `#L${data.source_lines[0]}-L${data.source_lines[1]}` : '';
    meta.push(`<a href="${esc(`${data.source_repository}/blob/${data.source_commit ?? 'HEAD'}/${encodeURI(data.source_path)}${lines}`)}" target="_blank" rel="noopener noreferrer">Original notebook entry ${icons.out}</a>`);
  }

  const aside = [];
  if (topic) aside.push(`<a class="side-topic ${tone}" href="${urlTo(key, topic.key)}">${tileImg(root, topic.tile, { alt: '', size: 64 })}<span><small>Part of</small><strong>${esc(topic.title)}</strong></span></a>`);
  if (article.toc.length >= 3) aside.push(`<nav class="side-card" aria-labelledby="on-this-page"><h2 id="on-this-page">On this page</h2><ol class="toc">${article.toc.map((t) => `<li><a href="#${t.id}">${t.html}</a></li>`).join('')}</ol></nav>`);
  for (const [name, label] of asideSections) {
    const list = pageLinks(page, name);
    const id = label.toLowerCase().replace(/[^a-z]+/g, '-');
    if (list.length) aside.push(`<section class="side-card" aria-labelledby="${id}"><h2 id="${id}">${label}</h2>${linkList(key, list)}</section>`);
  }

  const order = topic?.reading ?? [];
  const at = order.indexOf(page);
  const neighbour = (p, label) => p && { href: urlTo(key, p.key), title: p.title, label };
  const trail = [{ label: 'Home', href: root }];
  if (topic) trail.push({ label: topic.name, href: urlTo(key, topic.key) });
  trail.push({ label: page.title });

  const body = `      ${crumbs(trail)}
      <header class="article-header container ${tone}">
        <p class="eyebrow">${kindLong[page.kind]}</p>
        <h1>${esc(page.title)}</h1>
        <div class="article-meta">${meta.join('')}</div>
        ${lede ? `<div class="draft-note">${icons.pencil}<div>${lede.html.replace(/<\/?blockquote>\n?/g, '')}</div></div>` : ''}
      </header>
      <div class="article-layout container ${tone}">
        <article class="prose">
${article.html || '<p class="empty">This page has no writing yet.</p>'}
          ${recheckHtml ? `<aside class="recheck" aria-labelledby="recheck"><h2 id="recheck">${icons.check}Still to recheck</h2>${recheckHtml.html}</aside>` : ''}
        </article>
        <aside class="article-aside">
          ${aside.join('\n          ')}
        </aside>
      </div>
      ${at >= 0 ? pager(root, neighbour(order[at - 1], `Previous in ${topic.name}`), neighbour(order[at + 1], `Next in ${topic.name}`)) : ''}`;

  const description = page.excerpt || `${kindLong[page.kind]}${topic ? ` in ${topic.title}` : ''}: ${page.title}.`;
  return layout({ key, title: `${page.title} — ${site.name}`, description, body, math, current: 'topics' });
}

function notFoundPage() {
  const body = `      <section class="lost container">
        <figure class="page-tile"><div class="art-frame">${tileImg('/', 'bamboo', { lazy: false })}</div></figure>
        <h1>This path isn’t written yet.</h1>
        <p>The page you were looking for isn’t here. The garden is still growing, so it may turn up later.</p>
        <a class="button" href="/">Back to the garden</a>
      </section>`;
  return layout({ key: '', title: `Page not found — ${site.name}`, description: 'This page does not exist.', body, absolute: true });
}

// ---------- write dist ----------

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });

const css = `${read(ROOT, 'src/tokens.css')}\n${read(ROOT, 'src/styles.css')}`;
write('assets/site.css', css);
cssHref = `assets/site.css?v=${crypto.createHash('sha1').update(css).digest('hex').slice(0, 8)}`;

for (const dir of ['fonts', 'tiles']) fs.cpSync(path.join(ROOT, 'assets', dir), path.join(OUT, 'assets', dir), { recursive: true });
for (const file of ['avatar.png', 'favicon.png', 'apple-touch-icon.png', 'share.jpg']) fs.copyFileSync(path.join(ROOT, 'assets', file), path.join(OUT, 'assets', file));

const katexDist = path.join(ROOT, 'node_modules/katex/dist');
fs.mkdirSync(path.join(OUT, 'assets/katex/fonts'), { recursive: true });
fs.copyFileSync(path.join(katexDist, 'katex.min.css'), path.join(OUT, 'assets/katex/katex.min.css'));
for (const font of fs.readdirSync(path.join(katexDist, 'fonts')).filter((f) => f.endsWith('.woff2'))) {
  fs.copyFileSync(path.join(katexDist, 'fonts', font), path.join(OUT, 'assets/katex/fonts', font));
}

write('index.html', homePage());
write('404.html', notFoundPage());
for (const topic of topics) write(`${topic.key}/index.html`, topicPage(topic));
for (const s of seriesList) write(`${s.key}/index.html`, seriesPage(s));
for (const page of [...allNotes, ...allPapers]) {
  write(`${page.key}/index.html`, articlePage(page));
  const assets = path.join(CONTENT, page.key, 'assets');
  if (fs.existsSync(assets)) fs.cpSync(assets, path.join(OUT, page.key, 'assets'), { recursive: true });
}

const urls = ['', ...topics.map((t) => t.key), ...seriesList.map((s) => s.key), ...allNotes.map((p) => p.key), ...allPapers.map((p) => p.key)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${site.url}/${u ? `${u}/` : ''}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);

for (const w of [...new Set(warnings)]) console.warn(`warning: ${w}`);
console.log(`Built ${urls.length} pages into dist/ — ${topics.length} topics, ${seriesList.length} series, ${allNotes.length} notes, ${allPapers.length} paper readings.`);
