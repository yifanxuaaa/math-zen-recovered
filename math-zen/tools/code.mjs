// Code blocks in a wiki page.
//
// A fence that names a file and a tag is filled in by the build from that tag of a
// project in this repository, so a page never drifts from its code:
//
//   ```c file=src/file.c tag=minisql-01 lines=12-40
//   @14 A note about line 14, shown as a numbered marker on that line.
//   ```
//
// The project is the tag without its number (minisql-01 is in minisql/). Lines that the
// tag adds to the tag before it (minisql-00) are marked. Tags never move, so a range of
// lines stays true. A fence without file= shows its own text. C and shell get a few
// quiet colours; there is no dependency for it.
import { execFileSync } from 'node:child_process';

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const C_KEYWORDS = new Set('auto break case const continue default do else enum extern for goto if inline register restrict return sizeof static struct switch typedef union volatile while'.split(' '));
const C_TYPES = new Set('void char short int long float double signed unsigned _Bool bool size_t ssize_t off_t FILE'.split(' '));
const SH_KEYWORDS = new Set('if then else elif fi for while until do done case esac in function return exit set local'.split(' '));

// Splits source text into [class, text] pieces. Classes: com, str, num, key, type, pre, var.
function tokens(text, lang) {
  const out = [];
  const c = lang === 'c' || lang === 'h';
  const sh = lang === 'sh' || lang === 'shell' || lang === 'console';
  if (!c && !sh) return [['', text]];
  const rules = c
    ? [['com', /\/\*[\s\S]*?\*\/|\/\/[^\n]*/y], ['pre', /(?<=^|\n)[ \t]*#[^\n]*/y], ['str', /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y], ['num', /\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?)[uUlLfF]*\b/y], ['word', /[A-Za-z_]\w*/y]]
    : [['com', /(?<=^|\s)#[^\n]*/y], ['str', /"(?:\\.|[^"\\])*"|'[^']*'/y], ['var', /\$(?:\{[^}\n]*\}|\w+|.)/y], ['num', /\b\d+\b/y], ['word', /[A-Za-z_][\w-]*/y]];
  let at = 0;
  let plain = '';
  const flush = () => { if (plain) out.push(['', plain]); plain = ''; };
  while (at < text.length) {
    let hit = null;
    for (const [cls, re] of rules) {
      re.lastIndex = at;
      const m = re.exec(text);
      if (m && m[0]) { hit = [cls, m[0]]; break; }
    }
    if (!hit) { plain += text[at]; at += 1; continue; }
    let [cls, word] = hit;
    if (cls === 'word') {
      cls = c ? (C_KEYWORDS.has(word) ? 'key' : C_TYPES.has(word) || /^u?int\d+_t$|_t$/.test(word) ? 'type' : '') : (SH_KEYWORDS.has(word) ? 'key' : '');
    }
    if (cls) { flush(); out.push([cls, word]); } else plain += word;
    at += word.length;
  }
  flush();
  return out;
}

// The highlighted text cut into lines, each line's spans closed and reopened.
function highlight(text, lang) {
  const lines = [''];
  for (const [cls, piece] of tokens(text, lang)) {
    piece.split('\n').forEach((part, i) => {
      if (i > 0) lines.push('');
      if (part) lines[lines.length - 1] += cls ? `<span class="c-${cls}">${escape(part)}</span>` : escape(part);
    });
  }
  return lines;
}

// Which lines of `now` are not in `before`: a longest-common-subsequence diff.
function added(before, now) {
  if (!before) return now.map(() => true);
  const n = before.length;
  const m = now.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) for (let j = m - 1; j >= 0; j -= 1) L[i][j] = before[i] === now[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const marks = now.map(() => true);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (before[i] === now[j]) { marks[j] = false; i += 1; j += 1; } else if (L[i + 1][j] >= L[i][j + 1]) i += 1; else j += 1;
  }
  return marks;
}

export function installCode(md, repo) {
  const cache = new Map();
  const show = (tag, project, file) => {
    const key = `${tag}:${project}/${file}`;
    if (!cache.has(key)) {
      try { cache.set(key, execFileSync('git', ['-C', repo, 'show', key], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { cache.set(key, null); }
    }
    return cache.get(key);
  };

  md.renderer.rules.fence = (tokensList, i, options, env) => {
    const token = tokensList[i];
    const [lang = '', ...words] = token.info.trim().split(/\s+/);
    const opts = Object.fromEntries(words.filter((w) => w.includes('=')).map((w) => w.split(/=(.*)/s).slice(0, 2)));
    const notes = new Map();
    const own = [];
    for (const line of token.content.replace(/\n$/, '').split('\n')) {
      const note = line.match(/^@(\d+)\s+(.*)$/);
      if (note && opts.file) notes.set(Number(note[1]), note[2]); else own.push(line);
    }

    let text = own.join('\n');
    let first = 1;
    let marks = null;
    let caption = '';
    if (opts.file) {
      const tag = opts.tag ?? '';
      const project = tag.replace(/-\d+$/, '');
      const source = tag && show(tag, project, opts.file);
      if (source == null) {
        env.warnings.push(`${env.page.key}: code block: no ${opts.file} at tag ${tag || '(none)'}`);
        return `<p class="code-missing">Missing code: ${escape(opts.file)} at ${escape(tag || 'no tag')}.</p>\n`;
      }
      const all = source.replace(/\n$/, '').split('\n');
      const number = Number(tag.match(/-(\d+)$/)?.[1]);
      const prevTag = number > 0 ? `${project}-${String(number - 1).padStart(tag.match(/-(\d+)$/)[1].length, '0')}` : null;
      const before = prevTag ? show(prevTag, project, opts.file) : null;
      const isNew = added(before?.replace(/\n$/, '').split('\n') ?? null, all);
      const [a, b] = (opts.lines ?? `1-${all.length}`).split('-').map(Number);
      if (!(a >= 1 && b >= a && b <= all.length)) env.warnings.push(`${env.page.key}: code block: lines ${opts.lines} outside ${opts.file} (${all.length} lines)`);
      first = a;
      text = all.slice(a - 1, b).join('\n');
      marks = isNew.slice(a - 1, b);
      for (const at of notes.keys()) if (at < a || at > b) env.warnings.push(`${env.page.key}: code block: note on line ${at}, outside lines ${a}-${b} of ${opts.file}`);
      const range = opts.lines ? `lines ${a}–${b}` : `${all.length} lines`;
      caption = `<figcaption><span class="code-file">${escape(opts.file)}</span><span class="code-tag">${escape(tag)}</span><span class="code-range">${range}</span>${marks.some(Boolean) && marks.some((m) => !m) ? '<span class="code-key">new in this lesson</span>' : ''}</figcaption>`;
    } else if (opts.title) {
      caption = `<figcaption><span class="code-file">${escape(opts.title)}</span></figcaption>`;
    }

    const order = [...notes.keys()].sort((x, y) => x - y);
    const body = highlight(text, lang).map((html, k) => {
      const n = first + k;
      const note = order.indexOf(n) + 1;
      const cls = marks && marks[k] && marks.some((m) => !m) ? ' is-added' : '';
      const num = opts.file ? `<span class="code-n" aria-hidden="true">${n}</span>` : '';
      const mark = order.length ? `<span class="code-gutter">${note ? `<span class="code-mark" aria-label="note ${note}">${note}</span>` : ''}</span>` : '';
      return `<span class="code-line${cls}">${num}${mark}<span class="code-text">${html || ' '}</span></span>`;
    }).join('');
    const list = order.length ? `\n<ol class="code-notes">${order.map((n) => `<li>${md.renderInline(notes.get(n), env)}</li>`).join('')}</ol>` : '';
    return `<figure class="code" data-lang="${escape(lang)}">${caption}<pre><code>${body}</code></pre>${list}</figure>\n`;
  };
}
