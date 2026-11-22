#!/usr/bin/env node
// Local dev mode for Math Zen.
//
//   node tools/dev.mjs      ->  http://127.0.0.1:8765/
//
// Serves the site as a static host would, and adds what only a local machine
// should be able to do:
//   - rebuild an article when its wiki page is saved, and reload the browser
//   - save the thoughts and comments written on an article (comments.json)
//   - preview a thought as it is typed, with Markdown and math
//   - open a heading's wiki source in your editor
// None of this is part of the published site.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { ROOT, WIKI, config, build, renderVoice } from './build.mjs';

const PORT = Number(process.env.PORT ?? 8765);
const PAGE = /^\/(papers|notes)\/[a-z0-9-]+\/$/;
const KINDS = new Set(['thought', 'comment']);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

let sources = {};
function rebuild(reason) {
  try {
    const result = build();
    sources = result.sources;
    for (const w of result.warnings) console.warn(`  warning: ${w}`);
    if (result.changed.length) console.log(`  rebuilt ${result.changed.join(', ')}${reason ? ` (${reason})` : ''}`);
    return null;
  } catch (error) {
    console.error(`  build failed: ${error.message}`);
    return error.message;
  }
}

// ---------- live reload ----------

const clients = new Set();
let muted = false;
let pending = null;
function reloadSoon() {
  if (muted) return;
  clearTimeout(pending);
  pending = setTimeout(() => { for (const res of clients) res.write('data: reload\n\n'); }, 120);
}
const RELOAD = `<script>new EventSource('/__dev/events').onmessage = () => { if (!document.querySelector('.voice-editor')) location.reload(); };</script>`;

let wikiTimer = null;
fs.watch(WIKI, { recursive: true }, (event, name) => {
  if (!name || !/\.(md|png|svg|js)$/.test(name)) return;
  clearTimeout(wikiTimer);
  wikiTimer = setTimeout(() => { rebuild(`${name} changed`); reloadSoon(); }, 150);
});
fs.watch(ROOT, { recursive: true }, (event, name) => {
  if (name === 'tools/pages.json') { rebuild('page list changed'); return reloadSoon(); }
  if (!name || /^(tools|archive|\.claude|\.hallmark)\//.test(name) || name.includes('node_modules') || /\.tmp$|\.DS_Store$/.test(name)) return;
  reloadSoon();
});

// ---------- requests ----------

const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

function readBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(chunk);
    });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new Error('send JSON')); } });
    req.on('error', reject);
  });
}

// Only this site, opened on this machine, may change anything.
function local(req) {
  const host = req.headers.host ?? '';
  return ['127.0.0.1', 'localhost'].includes(host.split(':')[0]) && req.headers.origin === `http://${host}` && (req.headers['content-type'] ?? '').startsWith('application/json');
}

function cleanComments(comments) {
  if (!comments || typeof comments !== 'object' || Array.isArray(comments)) throw new Error('comments must be an object');
  const out = {};
  for (const [section, entries] of Object.entries(comments)) {
    if (!Array.isArray(entries)) throw new Error('each heading must map to a list');
    const kept = [];
    for (const entry of entries) {
      if (!entry || !KINDS.has(entry.kind)) throw new Error("each entry needs a kind of 'thought' or 'comment'");
      if (typeof entry.text !== 'string' || !entry.text.trim()) continue;
      kept.push({ id: String(entry.id ?? '').slice(0, 64), kind: entry.kind, text: entry.text.trim(), updated: String(entry.updated ?? '').slice(0, 32) });
    }
    if (kept.length) out[section.slice(0, 200)] = kept;
  }
  return out;
}

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/__dev/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('retry: 1000\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (req.method === 'GET' && url.pathname === '/__dev/source') {
    const source = sources[url.searchParams.get('page')];
    return json(res, 200, { headings: source ? Object.keys(source.lines) : [], editor: config.editor ?? null });
  }
  if (req.method !== 'POST') return json(res, 404, { error: 'not found' });
  if (!local(req)) return json(res, 403, { error: 'local requests only' });
  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    return json(res, 400, { error: error.message });
  }

  if (url.pathname === '/__dev/render') {
    if (typeof body.text !== 'string') return json(res, 400, { error: 'text is required' });
    return json(res, 200, { html: renderVoice({ id: 'preview', kind: KINDS.has(body.kind) ? body.kind : 'thought', text: body.text.slice(0, 20000) }, { open: true }) });
  }

  if (url.pathname === '/__dev/comments') {
    try {
      if (typeof body.page !== 'string' || !PAGE.test(body.page)) throw new Error('comments can only be saved on a paper or note page');
      const folder = path.join(ROOT, body.page);
      if (!fs.existsSync(path.join(folder, 'index.html'))) throw new Error('no such page');
      const comments = cleanComments(body.comments);
      muted = true; // the page reloads itself after saving
      fs.writeFileSync(path.join(folder, 'comments.json.tmp'), `${JSON.stringify(comments, null, 2)}\n`);
      fs.renameSync(path.join(folder, 'comments.json.tmp'), path.join(folder, 'comments.json'));
      const failed = rebuild('comments saved');
      setTimeout(() => { muted = false; }, 400);
      if (failed) return json(res, 500, { error: `saved, but the page could not be rebuilt: ${failed}` });
      return json(res, 200, { saved: Object.values(comments).reduce((n, list) => n + list.length, 0) });
    } catch (error) {
      muted = false;
      return json(res, 400, { error: error.message });
    }
  }

  if (url.pathname === '/__dev/open') {
    // The file comes from the build's own record of the page, never from the request.
    const source = sources[body.page];
    const line = source?.lines[body.heading];
    if (!source || !line) return json(res, 404, { error: 'no source for that heading' });
    const editor = config.editor;
    const args = /^zed$/i.test(editor ?? '') ? [`zed://file${source.file}:${line}`] : editor ? ['-a', editor, source.file] : [source.file];
    execFile('open', args, (error) => json(res, error ? 500 : 200, error ? { error: `could not open ${editor ?? 'the file'}` } : { opened: path.relative(WIKI, source.file), line }));
    return;
  }
  json(res, 404, { error: 'not found' });
}

function serve(req, res, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = '/';
  }
  let file = path.join(ROOT, path.normalize(pathname));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!pathname.endsWith('/')) { res.writeHead(301, { Location: `${pathname}/${url.search}` }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
  let body = fs.readFileSync(file);
  if (type.startsWith('text/html')) {
    // Dev-only scripts are added on the way out; the files on disk stay as published.
    const extra = `${PAGE.test(pathname.replace(/index\.html$/, '')) ? '<script src="/assets/voice.js" defer></script>' : ''}${RELOAD}`;
    body = Buffer.from(body.toString('utf8').replace('</body>', `${extra}\n  </body>`));
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(req.method === 'HEAD' ? undefined : body);
}

rebuild();
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  if (url.pathname.startsWith('/__dev/')) return api(req, res, url).catch((error) => json(res, 500, { error: error.message }));
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  serve(req, res, url);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Math Zen dev mode: http://127.0.0.1:${PORT}/`);
  console.log(`  wiki: ${WIKI}`);
});
