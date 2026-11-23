#!/usr/bin/env node
// Turns wiki pages into Math Zen article pages.
//
//   node tools/build.mjs
//
// Which pages are published is listed in tools/pages.json. For each one this
// reads the wiki Markdown plus the page's comments.json (thoughts and comments
// written in local dev mode) and writes <kind>/<slug>/index.html.
// The main page and the topic pages are written by hand and are not touched.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import mdKatex from '@vscode/markdown-it-katex';
import katex from 'katex';
import { installCode } from './code.mjs';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(TOOLS, '..');
export const config = JSON.parse(fs.readFileSync(path.join(TOOLS, 'pages.json'), 'utf8'));
export const WIKI = path.resolve(ROOT, process.env.MATH_ZEN_CONTENT ?? config.wiki);

// The site has four corners (topics/<corner>/): Deep Learning, Algorithms &
// Data Structures, Databases and LayerFS. A wiki page's `primary_topic` is a
// subject; the subject decides the page's colour, its corner decides where the
// breadcrumb and the "All of" link go. New subjects for the other corners go here.
const CORNERS = {
  'deep-learning': 'Deep Learning',
  algorithms: 'Algorithms & Data Structures',
  databases: 'Databases',
  layerfs: 'LayerFS',
};
const TOPICS = {
  mathematics: { corner: 'deep-learning', tone: 'math' },
  'machine-learning': { corner: 'deep-learning', tone: 'machine' },
  'deep-learning': { corner: 'deep-learning', tone: 'machine' },
  'generative-models': { corner: 'deep-learning', tone: 'generative' },
  'language-models': { corner: 'deep-learning', tone: 'language' },
  'reinforcement-learning': { corner: 'deep-learning', tone: 'reinforcement' },
  complexity: { corner: 'algorithms', tone: 'math' },
  'building-sqlite': { corner: 'databases', tone: 'language' },
  foundations: { corner: 'algorithms', tone: 'math' },
  'memory-and-disk': { corner: 'algorithms', tone: 'math' },
  parsing: { corner: 'algorithms', tone: 'math' },
  'layerfs-storage': { corner: 'layerfs', tone: 'math' },
  'layerfs-overlay': { corner: 'layerfs', tone: 'language' },
  hashing: { corner: 'algorithms', tone: 'math' },
  trees: { corner: 'algorithms', tone: 'math' },
  strings: { corner: 'algorithms', tone: 'math' },
  persistence: { corner: 'algorithms', tone: 'math' },
  probability: { corner: 'algorithms', tone: 'math' },
};
// One mascot gesture per page; the gesture depends on the kind of page.
const MASCOT = {
  papers: { tile: 'tea', alt: 'A boy and his panda sitting together, each holding a cup of tea.' },
  notes: { tile: 'bamboo', alt: 'A boy holding a bamboo stalk with his eyes closed, his panda leaning in beside him.' },
};
const KIND = { papers: 'Paper', notes: 'Note' };
// A page has one status, from `status:` in its wiki front matter. A page that
// is named on a topic page but not published yet counts as planned.
const STATUS = { planned: 'Planned', reading: 'Reading', draft: 'Draft', formula: 'Formula only', complete: 'Complete' };
const statusOf = (data) => (STATUS[data?.status] ? data.status : 'draft');
const statusTag = (status) => `<span class="tag tag-${status}">${STATUS[status]}</span>`;
// The author's own tags for a page, written as they should read:
// `tags: ["Adversarial", "Minimax game"]` in the front matter.
const pageTags = (data) => (Array.isArray(data?.tags) ? data.tags : []).map((name) => `<span class="tag tag-word">${esc(name)}</span>`).join('');
const USED = 'where-it-is-used'; // the id of a note's "Where it is used" section
export const VOICES = {
  thought: { label: 'Thinking out loud', icon: '<path d="M7 17a5 5 0 0 1-1-9.9A6 6 0 0 1 17.7 8 4.5 4.5 0 0 1 17 17H7Z"/><circle cx="6" cy="20.5" r="1"/>' },
  comment: { label: 'Author’s note', icon: '<path d="M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4"/>' },
};
const EXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const indent = (html, n) => html.trim().split('\n').map((l) => (l ? ' '.repeat(n) + l : l)).join('\n');
// The words of a run of Markdown, for ids and labels. A formula is kept as
// readable text ("V(D^*, G)" becomes "V(D*, G)"); rich() draws it instead.
const plain = (tokens) => tokens.map((t) => (t.children ? plain(t.children) : t.type === 'text' || t.type === 'code_inline' ? t.content : t.type === 'math_inline' ? t.content.replace(/[\\^_{}]/g, '') : '')).join('');
const rich = (tokens) => tokens.map((t) => (t.children ? rich(t.children) : t.type === 'text' || t.type === 'code_inline' ? esc(t.content) : t.type === 'math_inline' ? katex.renderToString(t.content, { throwOnError: false, strict: 'ignore' }) : '')).join('');
// A heading or lead-in is named by what comes before its colon:
// "Theorem 1: For any generator ..." is listed as "Theorem 1".
function named(tokens) {
  const out = [];
  for (const t of tokens) {
    const cut = t.type === 'text' ? t.content.search(/[:：]/) : -1;
    if (cut >= 0) { out.push({ type: 'text', content: t.content.slice(0, cut) }); break; }
    out.push(t);
  }
  return { text: plain(out).trim(), html: rich(out).trim() };
}

// ---------- reading the wiki ----------

function loadWikiPage(key) {
  const file = path.join(WIKI, key, 'index.md');
  const raw = fs.readFileSync(file, 'utf8');
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  const data = {};
  for (const line of (fm?.[1] ?? '').split('\n')) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!kv) continue;
    const value = kv[2].trim();
    data[kv[1]] = /^\[.*\]$/.test(value) ? JSON.parse(value) : value.replace(/^"(.*)"$/, '$1');
  }
  const body = raw.slice(fm?.[0].length ?? 0);
  const marked = body.match(/<!--\s*recovered:start\s*-->\n?([\s\S]*?)<!--\s*recovered:end\s*-->/);
  const source = (marked ? marked[1] : '').trimEnd();
  // Line number (1-based) of the first line of the article text inside the file.
  const sections = {};
  for (const part of body.replace(marked?.[0] ?? '', '').split(/^## /m).slice(1)) {
    const [heading, ...rest] = part.split('\n');
    sections[heading.trim().toLowerCase()] = rest.join('\n').trim();
  }
  const lede = body.match(/^# .+\n+((?:>.*\n?)+)/m)?.[1].replace(/^>\s?/gm, '').trim() ?? '';
  const [kind, slug] = key.split('/');
  return { key, kind, slug, file, data, title: data.title ?? slug, source, sections, lede };
}

const linksIn = (text) => [...(text ?? '').matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map((m) => ({ text: m[1], href: m[2] }));
const wikiTarget = (fromKey, href) => path.posix.normalize(path.posix.join(fromKey, decodeURI(href.split('#')[0]))).replace(/\/index\.md$/, '');
const yearOf = (data) => {
  if (data.paper_year) return String(data.paper_year);
  const m = (data.paper_url ?? '').match(/arxiv\.org\/abs\/(\d{2})\d{2}\./);
  return m ? `20${m[1]}` : '';
};

function imageSize(file) {
  try {
    if (file.endsWith('.svg')) {
      const box = fs.readFileSync(file, 'utf8').match(/viewBox="\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/);
      return box ? { width: Number(box[1]), height: Number(box[2]) } : null;
    }
    const buf = Buffer.alloc(24);
    const fd = fs.openSync(file, 'r');
    fs.readSync(fd, buf, 0, 24, 0);
    fs.closeSync(fd);
    return buf.toString('latin1', 1, 4) === 'PNG' ? { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) } : null;
  } catch {
    return null;
  }
}

// ---------- Markdown ----------

function withMath(md) {
  md.use(mdKatex.default ?? mdKatex, { katex, throwOnError: false, strict: 'ignore' });
  return md;
}

// Thoughts and comments: Markdown and math, but no raw HTML.
const voiceMd = withMath(new MarkdownIt({ html: false, linkify: true, breaks: true }));
const defaultLink = voiceMd.renderer.rules.link_open ?? ((tokens, i, options, env, self) => self.renderToken(tokens, i, options));
voiceMd.renderer.rules.link_open = (tokens, i, options, env, self) => {
  if (/^https?:/.test(tokens[i].attrGet('href') ?? '')) {
    tokens[i].attrSet('target', '_blank');
    tokens[i].attrSet('rel', 'noopener noreferrer');
  }
  return defaultLink(tokens, i, options, env, self);
};

export function renderVoice(entry, { open = false } = {}) {
  const voice = VOICES[entry.kind] ?? VOICES.thought;
  const kind = VOICES[entry.kind] ? entry.kind : 'thought';
  const first = entry.text.split('\n').find((l) => l.trim())?.replace(/^\s*(#+|[-*+>]|\d+\.)\s+/, '') ?? '';
  return `<details class="voice ${kind}" data-id="${esc(entry.id ?? '')}"${open ? ' open' : ''}>
  <summary><span class="voice-label"><svg viewBox="0 0 24 24" aria-hidden="true">${voice.icon}</svg>${voice.label}</span><span class="voice-peek">${voiceMd.renderInline(first)}</span></summary>
  <div class="voice-body">
${indent(voiceMd.render(entry.text), 4)}
  </div>
</details>`;
}

const voiceSlot = (entries) => (entries?.length ? `<div class="voice-slot">\n${entries.map((e) => renderVoice(e)).join('\n')}\n</div>\n` : '');

// Articles: the author's own wiki text, so raw HTML is allowed. It is how a
// named point is written: <a id="elbo"></a> on the line before a bold lead-in.
function articleMd() {
  const md = withMath(new MarkdownIt({ html: true }));

  md.core.ruler.push('points', (state) => {
    const tokens = state.tokens;
    for (let i = 1; i < tokens.length; i += 1) {
      if (tokens[i].type !== 'inline' || tokens[i - 1].type !== 'paragraph_open') continue;
      const kids = tokens[i].children ?? [];
      const anchor = kids[0]?.type === 'html_inline' && kids[0].content.match(/^<a id="([^"]+)">$/);
      if (!anchor || kids[1]?.content !== '</a>') continue;
      const rest = kids.slice(kids[2]?.type === 'softbreak' ? 3 : 2);
      tokens[i].children = rest;
      tokens[i - 1].attrSet('id', anchor[1]);
      tokens[i - 1].attrJoin('class', 'point');
      tokens[i - 1].meta = { point: named(rest) };
    }
  });

  // A proof in steps is a numbered list whose items carry a formula. Lists
  // that follow one another are the parts of one proof. A bold line that starts
  // with "Steps" before a list is that part's title ("Steps 5 to 9: solve it.");
  // a line that opens with bold words containing "proof" before the first part
  // gives the proof its own title ("Second proof: by Lagrange multipliers."),
  // and without one the proof is titled "Proof". The proof and its titled parts become <details>, open by
  // default, so they fold without any script, and every step gets an id to
  // link to: "theorem-2-step-4", or "theorem-2-proof-2-step-3" in a second
  // proof of the same statement. assets/proof.js adds the reading aids.
  md.core.ruler.push('proofs', (state) => {
    const tokens = state.tokens;
    const block = (content) => Object.assign(new state.Token('html_block', '', 0), { content });
    // The bold words that open the paragraph ending just before token i, if it has any.
    const boldBefore = (i) => {
      if (tokens[i - 1]?.type !== 'paragraph_close' || tokens[i - 3]?.type !== 'paragraph_open' || tokens[i - 3].level !== 0 || tokens[i - 3].meta?.point) return '';
      const kids = (tokens[i - 2].children ?? []).filter((t) => t.type !== 'text' || t.content);
      return kids[0]?.type === 'strong_open' ? plain(kids.slice(1, kids.findIndex((t) => t.type === 'strong_close'))) : '';
    };
    const parts = [];
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i].type !== 'ordered_list_open' || tokens[i].level !== 0) continue;
      let end = i;
      while (!(tokens[end].type === 'ordered_list_close' && tokens[end].level === 0)) end += 1;
      const inside = tokens.slice(i, end);
      if (inside.some((t) => t.type === 'math_block')) {
        const led = /^steps?\b/i.test(boldBefore(i));
        parts.push({ start: led ? i - 3 : i, led, list: i, end, steps: inside.filter((t) => t.type === 'list_item_open' && t.level === 1) });
      }
      i = end;
    }
    const proofs = [];
    for (const part of parts) {
      const last = proofs.at(-1);
      if (last && last.at(-1).end + 1 === part.start) last.push(part);
      else proofs.push([part]);
    }
    const seen = new Map();
    // [index, tokens to put there, how many tokens they replace, rank]. At one
    // index the higher rank is applied first and so ends up last: closing tags,
    // then the proof's opening, then the part's.
    const edits = [];
    proofs.forEach((proof, n) => {
      const titled = /\bproof\b/i.test(boldBefore(proof[0].start));
      const begin = titled ? proof[0].start - 3 : proof[0].start;
      let of = null; // the statement this proves: the nearest named point above it
      for (let i = begin; i >= 0 && !of; i -= 1) if (tokens[i].meta?.point) of = { id: tokens[i].attrGet('id'), name: tokens[i].meta.point.text };
      const turn = (seen.get(of?.id) ?? 0) + 1;
      seen.set(of?.id, turn);
      const base = `${of?.id ?? `proof-${n + 1}`}${turn > 1 ? `-proof-${turn}` : ''}`;
      let count = 0;
      for (const part of proof) {
        const first = Number(tokens[part.list].attrGet('start') ?? 1);
        tokens[part.list].attrJoin('class', 'steps');
        part.steps.forEach((step, k) => step.attrSet('id', `${base}-step-${first + k}`));
        count += part.steps.length;
      }
      const open = `<details class="proof" open id="${esc(turn > 1 || !of ? base : `${base}-proof`)}"${of ? ` data-of="${esc(of.name)}"` : ''} data-steps="${count}">\n`;
      if (titled) {
        // The bold words are the title; what follows them in the paragraph stays a paragraph, inside the proof.
        const line = tokens[begin + 1];
        const cut = line.children.findIndex((t) => t.type === 'strong_close') + 1;
        const inline = (children) => Object.assign(new state.Token('inline', '', 0), { children, content: '', level: line.level });
        const rest = line.children.slice(cut);
        if (rest[0]?.type === 'text') rest[0].content = rest[0].content.trimStart();
        const after = rest.some((t) => t.type !== 'text' || t.content) ? [tokens[begin], inline(rest), tokens[begin + 2]] : [];
        edits.push([begin, [block(`${open}<summary class="proof-title"><span>`), inline(line.children.slice(0, cut)), block('</span></summary>\n'), ...after], 3, 3]);
      }
      else edits.push([begin, [block(`${open}<summary class="proof-title"><strong>Proof</strong></summary>\n`)], 0, 2]);
      const folds = proof.length > 1 || proof[0].led; // one untitled list needs no fold of its own
      proof.forEach((part, k) => {
        if (folds && part.led) edits.push([part.start, [block('<details class="proof-part" open>\n<summary><span>')], 1, 3], [part.start + 2, [block('</span></summary>\n')], 1, 3]);
        else if (folds) edits.push([part.start, [block('<details class="proof-part" open>\n<summary><strong>Steps</strong></summary>\n')], 0, 3]);
        edits.push([part.end + 1, [block(`${folds ? '</details>\n' : ''}${k === proof.length - 1 ? '</details>\n' : ''}`)], 0, 1]);
      });
    });
    for (const [index, put, drop] of edits.sort((x, y) => y[0] - x[0] || y[3] - x[3])) tokens.splice(index, drop, ...put);
  });

  // A statement in a box (a quote that holds a named point) and what belongs to
  // it, its Idea, its proofs and its "So" line, are one result, and are drawn
  // as one bounded block. The block ends after the paragraph that starts with a
  // bold "So", or else at the next statement, the next heading or the end.
  md.core.ruler.push('results', (state) => {
    const tokens = state.tokens;
    const block = (content) => Object.assign(new state.Token('html_block', '', 0), { content });
    const closeOf = (i) => {
      let end = i + 1;
      while (!(tokens[end].type === 'blockquote_close' && tokens[end].level === 0)) end += 1;
      return end;
    };
    const statement = (i) => {
      if (tokens[i].type !== 'blockquote_open' || tokens[i].level !== 0) return null;
      return tokens.slice(i, closeOf(i)).find((t) => t.meta?.point)?.attrGet('id') ?? null;
    };
    const lead = (i) => tokens[i].type === 'paragraph_open' && tokens[i].level === 0 ? plain((tokens[i + 1].children ?? []).slice(0, (tokens[i + 1].children ?? []).findIndex((t) => t.type === 'strong_close') + 1)) : '';
    const edits = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const id = statement(i);
      if (!id) continue;
      let end = closeOf(i) + 1;
      while (end < tokens.length) {
        if (tokens[end].type === 'heading_open' || statement(end)) break;
        if (/^So\b/.test(lead(end))) { end += 3; break; }
        end += 1;
      }
      edits.push([i, `<section class="result" aria-labelledby="${esc(id)}">\n`], [end, '</section>\n']);
      i = end - 1;
    }
    // From the end backwards. Where one result closes and the next opens at the
    // same place, the opening tag goes in first so that the closing tag lands before it.
    for (const [index, content] of edits.sort((x, y) => y[0] - x[0] || (x[1].startsWith('</') ? 1 : -1))) tokens.splice(index, 0, block(content));
  });

  md.renderer.rules.paragraph_open = (tokens, i, options, env, self) => {
    const point = tokens[i].meta?.point;
    if (point) {
      env.where.point = point.text;
      env.toc.at(-1)?.points.push({ id: tokens[i].attrGet('id'), html: point.html });
    }
    return self.renderToken(tokens, i, options);
  };

  md.renderer.rules.heading_open = (tokens, i, options, env) => {
    const level = Math.min(6, Math.max(2, Number(tokens[i].tag.slice(1)) + env.shift));
    const text = plain(tokens[i + 1].children ?? []);
    let id = slugify(text) || 'section';
    for (let n = 2; env.ids.has(id); n += 1) id = `${slugify(text)}-${n}`;
    env.ids.add(id);
    const key = level === 2 || !env.section ? id : `${env.section}.${id}`;
    if (level === 2) {
      env.section = id;
      const name = named(tokens[i + 1].children ?? []);
      env.where = { heading: name.text, point: null };
      env.toc.push({ id, html: name.html, points: [] });
    }
    env.lines[key] = env.page.firstLine + tokens[i].map[0];
    env.open.push({ tag: `h${level}`, key });
    return `<h${level} id="${id}">`;
  };
  md.renderer.rules.heading_close = (tokens, i, options, env) => {
    const { tag, key } = env.open.pop();
    env.placed.add(key);
    return `</${tag}>\n${voiceSlot(env.voices[key])}`;
  };

  md.renderer.rules.link_open = (tokens, i, options, env) => {
    const href = tokens[i].attrGet('href') ?? '';
    env.links.push(true);
    if (href.startsWith('#')) return `<a class="self-link" href="${esc(href)}">`;
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">`;
    const target = wikiTarget(env.page.key, href);
    // A note's own "Where it is used" section names the pages that use it:
    // those links are remembered, and are not uses of the pages they point to.
    const naming = env.section === USED;
    if (naming) env.named.add(target);
    if (!env.published.has(target)) {
      env.links[env.links.length - 1] = false; // not on the site yet: keep the words, drop the link
      return '';
    }
    const first = !naming && !env.uses.some((u) => u.target === target);
    const id = `uses-${target.split('/')[1]}`;
    if (first) env.uses.push({ target, id, where: [env.where.heading, env.where.point].filter(Boolean).join(' › ') });
    const hash = href.includes('#') ? `#${href.split('#')[1]}` : '';
    return `<a class="${target.startsWith('notes/') ? 'note-link' : 'paper-link'}"${first ? ` id="${id}"` : ''} href="../../${target}/${hash}">`;
  };
  md.renderer.rules.link_close = (tokens, i, options, env) => (env.links.pop() ? '</a>' : '');

  md.renderer.rules.image = (tokens, i, options, env) => {
    const src = tokens[i].attrGet('src') ?? '';
    const file = path.join(WIKI, env.page.key, decodeURI(src));
    const size = imageSize(file);
    if (!size) env.warnings.push(`${env.page.key}: image missing, or not a PNG or SVG: ${src}`);
    // A picture with a script of the same name beside it (fence.svg, fence.js)
    // is one the reader can move: the page loads the script, which takes the
    // picture's place. The picture stays as the version without JavaScript.
    const script = src.replace(/\.[a-z]+$/i, '.js');
    const live = fs.existsSync(file.replace(/\.[a-z]+$/i, '.js')) ? path.posix.basename(script, '.js') : null;
    if (live) env.scripts.add(script);
    const alt = plain(tokens[i].children ?? []);
    return `<img src="${esc(src)}" alt="${esc(/^(image-)?[\d-]+$/.test(alt) ? 'Figure from the original notes' : alt)}"${size ? ` width="${size.width}" height="${size.height}"` : ''}${live ? ` data-live="${esc(live)}"` : ' loading="lazy"'} decoding="async">`;
  };
  // Code blocks, filled in from a tagged project in this repository (tools/code.mjs).
  installCode(md, path.resolve(ROOT, '..'));
  return md;
}

// The notebook's top heading level becomes <h2>, whatever it was written as.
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

// ---------- pages ----------

function layout({ page, topic, crumbs, hero, main, scripts }) {
  const description = `${KIND[page.kind]} on Math Zen: ${page.title}.`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f9f8f1">
    <meta name="description" content="${esc(description)}">
    <title>${esc(page.title)} — Math Zen</title>
    <link rel="icon" href="../../assets/favicon.png" type="image/png">
    <link rel="apple-touch-icon" href="../../assets/apple-touch-icon.png">
    <link rel="preload" href="../../assets/fonts/fraunces-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="../../assets/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="../../assets/katex/katex.min.css">
    <link rel="stylesheet" href="../../styles.css">
    <script src="../../assets/peek.js" defer></script>${main.includes('class="proof"') ? '\n    <script src="../../assets/proof.js" defer></script>' : ''}
    <script src="../../assets/zen.js" defer></script>${scripts.map((src) => `\n    <script type="module" src="${esc(src)}"></script>`).join('')}
  </head>
  <body class="${topic.tone}">
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header container">
      <a class="brand" href="../../" aria-label="Math Zen home">
        <img class="brand-mark" src="../../assets/avatar.png" alt="" width="40" height="40">
        <span>Math Zen<span class="brand-dot">.</span></span>
      </a>
      <nav aria-label="Main navigation">
        <a href="../../#topics" aria-current="true">Topics</a>
        <a href="../../#about">About</a>
      </nav>
    </header>

    <main id="main">
      <nav class="crumbs container" aria-label="Breadcrumb">${crumbs}</nav>

${hero}

${main}
    </main>

    <footer class="site-footer container">
      <a class="footer-brand" href="../../">Math Zen<span class="brand-dot">.</span></a>
      <p>Made for the joy of figuring it out.</p>
      <div class="footer-links"><span>mathzen.me</span><a href="https://github.com/yifanxuaaa/ai-study-note" target="_blank" rel="noopener noreferrer">Original notes ${EXT}</a></div>
    </footer>
  </body>
</html>
`;
}

function assemble(page, rendered, all) {
  const { data } = page;
  const subject = TOPICS[data.primary_topic];
  const topic = subject ? { name: CORNERS[subject.corner], tone: subject.tone } : { name: 'Notes', tone: 'math' };
  const topicUrl = subject && fs.existsSync(path.join(ROOT, 'topics', subject.corner, 'index.html')) ? `../../topics/${subject.corner}/` : null;
  const mascot = MASCOT[page.kind];
  const row = (key, meta, hash = '') => {
    const target = all.get(key);
    const title = target?.page.title ?? key;
    return `<li>${target ? `<a class="row-title" href="../../${key}/${hash}">${esc(title)}</a>` : `<span class="row-title">${esc(title)}</span>`}<span class="row-meta">${esc(meta)}</span></li>`;
  };
  // Pages named in the wiki that are not published yet still appear, as plain text.
  const wikiTitle = (key) => {
    try {
      return loadWikiPage(key);
    } catch {
      return null;
    }
  };
  const plainRow = (key, meta) => {
    const p = wikiTitle(key);
    return p ? `<li><span class="row-title">${esc(p.title)}</span><span class="row-meta">${esc(meta(p))}</span></li>` : '';
  };

  const meta = [];
  if (page.kind === 'papers') {
    const authors = (data.paper_authors ?? []).map((a) => a.split(' ').at(-1));
    const byline = [authors.length > 2 ? `${authors[0]} et al.` : authors.join(' & '), yearOf(data)].filter(Boolean).join(', ');
    if (byline) meta.push(`<span>${esc(byline)}</span>`);
    if (data.paper_url) meta.push(`<a href="${esc(data.paper_url)}" target="_blank" rel="noopener noreferrer">Original paper ${EXT}</a>`);
  } else {
    meta.push(`<span>${esc(topic.name)}</span>`);
  }
  if (data.source_repository && data.source_path) {
    const lines = Array.isArray(data.source_lines) ? `#L${data.source_lines[0]}-L${data.source_lines[1]}` : '';
    meta.push(`<a href="${esc(`${data.source_repository}/blob/${data.source_commit ?? 'HEAD'}/${encodeURI(data.source_path)}${lines}`)}" target="_blank" rel="noopener noreferrer">Notebook entry ${EXT}</a>`);
  }

  // "Read first" names papers, never notes.
  const readFirst = linksIn(page.sections.prerequisites).map((l) => wikiTarget(page.key, l.href)).filter((k) => k.startsWith('papers/'));
  const needs = readFirst.length
    ? `\n          <div class="needs"><span>Read first</span><ul>${readFirst.map((k) => { const t = all.get(k); const p = t?.page ?? wikiTitle(k); return p ? `<li>${t ? `<a href="../../${k}/">${esc(p.title)}</a>` : `<span>${esc(p.title)}</span>`}</li>` : ''; }).join('')}</ul></div>`
    : '';

  const crumbs = `<a href="../../">Home</a><span aria-hidden="true">/</span>${topicUrl ? `<a href="${topicUrl}">${esc(topic.name)}</a>` : `<span>${esc(topic.name)}</span>`}<span aria-hidden="true">/</span><span aria-current="page">${esc(page.title)}</span>`;

  // The standard line on recovered pages only repeats the status, so it is not shown.
  const lede = /^Recovered draft\./.test(page.lede) ? '' : page.lede;

  const hero = `      <header class="paper-hero container">
        <div>
          <p class="eyebrow">${page.kind === 'papers' ? 'Paper reading' : 'Note'}</p>
          <h1>${esc(page.title)}</h1>
          <p class="page-tags">${statusTag(statusOf(data))}${pageTags(data)}</p>
          <p class="paper-meta">${meta.join('')}</p>${needs}
          ${lede ? `<p class="draft-note">${esc(lede)}</p>` : ''}
        </div>
        <!-- This page's one mascot gesture. -->
        <img class="mascot" src="../../assets/tiles/${mascot.tile}.webp" alt="${esc(mascot.alt)}" width="324" height="324" fetchpriority="high">
      </header>`;

  // A note ends with "Where it is used". The author may write the section in
  // the wiki, with a line on how each page uses the note; the build completes
  // it with a row for every page that links to the note, or that the wiki
  // lists under "Used in / Applications", and that the section does not name.
  let body = rendered.html;
  const contents = [...rendered.toc];
  if (page.kind === 'notes') {
    const users = [...all.values()].flatMap((other) => other.rendered.uses.filter((u) => u.target === page.key && !rendered.named.has(other.page.key)).map((u) => ({ other, u })));
    const listed = new Set([...users.map(({ other }) => other.page.key), ...rendered.named]);
    const rest = linksIn(page.sections['used in / applications']).map((l) => wikiTarget(page.key, l.href)).filter((k) => !listed.has(k));
    const rows = [
      ...users.map(({ other, u }) => `  ${row(other.page.key, [KIND[other.page.kind], u.where && `in ${u.where}`].filter(Boolean).join(' · '), `#${u.id}`)}`),
      ...rest.map((k) => `  ${all.has(k) ? row(k, KIND[k.split('/')[0]]) : plainRow(k, (p) => KIND[p.kind])}`),
    ].filter((r) => r.trim());
    const written = contents.some((t) => t.id === USED);
    if (rows.length) {
      if (!written) contents.push({ id: USED, html: 'Where it is used', points: [] });
      body += `${written ? '' : `<h2 id="${USED}">Where it is used</h2>\n`}<ul class="rows">\n${rows.join('\n')}\n</ul>\n`;
    }
  }

  // "Items to Recheck" stays in the wiki file only; the site does not show it
  // (author's decision, 14 October 2026).
  const recheck = '';
  const article = `        <article class="prose">
${indent(body || '<p>This page has no writing yet.</p>', 10)}${recheck}
        </article>`;
  const toc = contents.length >= 2
    ? `

        <aside class="paper-side">
          <nav aria-labelledby="on-this-page">
            <h2 id="on-this-page">On this page</h2>
            <ol>
${contents.map((t) => `              <li><a href="#${t.id}">${t.html}</a>${t.points.length ? `\n                <ol>\n${t.points.map((p) => `                  <li><a href="#${p.id}">${p.html}</a></li>`).join('\n')}\n                </ol>\n              ` : ''}</li>`).join('\n')}
            </ol>
          </nav>
        </aside>`
    : '';

  const after = [];
  if (page.kind === 'papers') {
    const related = linksIn(page.sections['related papers']).map((l) => wikiTarget(page.key, l.href));
    if (related.length) after.push(`        <h2 id="related">Related papers</h2>\n        <ul class="rows">\n${related.map((k) => `          ${all.has(k) ? row(k, yearOf(all.get(k).page.data)) : plainRow(k, (p) => yearOf(p.data))}`).join('\n')}\n        </ul>`);
  }
  for (const series of all.series) {
    const step = series.steps.indexOf(page.key);
    if (step >= 0) after.push(`        <p class="paper-path">Part of the reading path <strong>${esc(series.title)}</strong>, step ${step + 1} of ${series.steps.length}.</p>`);
  }
  if (topicUrl) after.push(`        <a class="back" href="${topicUrl}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>All of ${esc(topic.name)}</a>`);

  const main = `      <div class="${toc ? 'paper-layout' : 'note-layout'} container">
${article}${toc}
      </div>${after.length ? `\n\n      <section class="paper-after container"${page.kind === 'papers' && after[0]?.includes('id="related"') ? ' aria-labelledby="related"' : ''}>\n${after.join('\n')}\n      </section>` : ''}`;

  return layout({ page, topic, crumbs, hero, main, scripts: rendered.scripts });
}

function writeIfChanged(file, content) {
  const next = Buffer.isBuffer(content) ? content : Buffer.from(content);
  if (fs.existsSync(file) && fs.readFileSync(file).equals(next)) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return true;
}

function readVoices(key) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, key, 'comments.json'), 'utf8'));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export function build() {
  const warnings = [];
  // Read the list again on every build, so a page added to it shows up in dev mode at once.
  Object.assign(config, JSON.parse(fs.readFileSync(path.join(TOOLS, 'pages.json'), 'utf8')));
  const published = new Set(config.pages);
  const md = articleMd();
  const all = new Map();

  // Pass 1: render every article, noting which notes and papers each one links to.
  for (const key of config.pages) {
    const page = loadWikiPage(key);
    const voices = readVoices(key);
    const env = { page, published, voices, shift: headingShift(page.source), ids: new Set(), toc: [], open: [], links: [], uses: [], named: new Set(), scripts: new Set(), lines: { page: page.titleLine }, placed: new Set(['page']), where: { heading: null, point: null }, section: '', warnings };
    let html = md.render(page.source, env);
    if (html.includes('katex-error')) warnings.push(`${key}: a formula failed to render`);
    html = voiceSlot(voices.page) + html;
    for (const section of Object.keys(voices)) if (!env.placed.has(section)) warnings.push(`${key}: comments.json has notes for "${section}", but no heading has that name any more`);
    all.set(key, { page, rendered: { html, toc: env.toc, uses: env.uses, named: env.named, scripts: [...env.scripts], lines: env.lines } });
  }

  all.series = [];
  const seriesDir = path.join(WIKI, 'series');
  for (const slug of fs.existsSync(seriesDir) ? fs.readdirSync(seriesDir) : []) {
    const file = path.join(seriesDir, slug, 'index.md');
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    const order = raw.split(/^## /m).find((s) => s.startsWith('Reading Order')) ?? '';
    all.series.push({ title: raw.match(/^# (.+)$/m)?.[1] ?? slug, steps: order.split('\n').filter((l) => /^\s*\d+\./.test(l)).map((l) => wikiTarget(`series/${slug}`, linksIn(l)[0]?.href ?? '')) });
  }

  // Pass 2: write the pages, now that backlinks are known.
  const changed = [];
  for (const [key, { page, rendered }] of all) {
    if (writeIfChanged(path.join(ROOT, key, 'index.html'), assemble(page, rendered, all))) changed.push(key);
    const assets = path.join(WIKI, key, 'assets');
    for (const name of fs.existsSync(assets) ? fs.readdirSync(assets) : []) writeIfChanged(path.join(ROOT, key, 'assets', name), fs.readFileSync(path.join(assets, name)));
    if (!fs.existsSync(path.join(ROOT, key, 'comments.json'))) fs.writeFileSync(path.join(ROOT, key, 'comments.json'), '{}\n');
  }

  // The topic pages are written by hand; the build only fills in the tags on
  // their rows: the status beside the year, and a line of the page's own tags if
  // it has any. A row that is not a link is a page that is planned.
  const ROW = /(<(a|span) class="row-title"(?: href="\.\.\/\.\.\/([^"]+)\/")?>[^<]*<\/\2>)(?:<span class="row-meta">(?:<span class="tag[^"]*">[^<]*<\/span>)*([^<]*)<\/span>)?(?:<div class="row-tags">(?:<span[^>]*>[^<]*<\/span>)*<\/div>)?/g;
  const topicsDir = path.join(ROOT, 'topics');
  for (const slug of fs.existsSync(topicsDir) ? fs.readdirSync(topicsDir) : []) {
    const file = path.join(topicsDir, slug, 'index.html');
    if (!fs.existsSync(file)) continue;
    const filled = fs.readFileSync(file, 'utf8').replace(ROW, (row, title, tag, key, year = '') => {
      const data = all.get(key)?.page.data;
      const words = pageTags(data);
      return `${title}<span class="row-meta">${statusTag(data ? statusOf(data) : 'planned')}${year}</span>${words ? `<div class="row-tags">${words}</div>` : ''}`;
    });
    if (writeIfChanged(file, filled)) changed.push(`topics/${slug}`);
  }

  // Keep the math stylesheet and fonts in step with the renderer.
  const dist = path.join(TOOLS, 'node_modules/katex/dist');
  writeIfChanged(path.join(ROOT, 'assets/katex/katex.min.css'), fs.readFileSync(path.join(dist, 'katex.min.css')));
  for (const font of fs.readdirSync(path.join(dist, 'fonts')).filter((f) => f.endsWith('.woff2'))) writeIfChanged(path.join(ROOT, 'assets/katex/fonts', font), fs.readFileSync(path.join(dist, 'fonts', font)));

  const sources = Object.fromEntries([...all].map(([key, { page, rendered }]) => [`/${key}/`, { file: page.file, lines: rendered.lines }]));
  return { changed, warnings: [...new Set(warnings)], sources };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { changed, warnings } = build();
  for (const w of warnings) console.warn(`warning: ${w}`);
  console.log(`Built ${config.pages.length} pages from ${path.relative(ROOT, WIKI) || WIKI}; ${changed.length ? `updated ${changed.join(', ')}` : 'nothing changed'}.`);
}
