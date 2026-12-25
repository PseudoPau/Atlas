/* Parse the small, dependency-free subset of Markdown used by Atlas Notes.
   Article source and page rendering stay separate: content lives in
   content/notes/*.md, while the site templates live in tools/build-notes.mjs. */

const FRONT_MATTER = /^---\n([\s\S]*?)\n---(?:\n|$)/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function unquote(value) {
  if (value.startsWith('"')) {
    if (!value.endsWith('"')) throw new Error('Unclosed double-quoted value');
    return JSON.parse(value);
  }
  if (value.startsWith("'")) {
    if (!value.endsWith("'")) throw new Error('Unclosed single-quoted value');
    return value.slice(1, -1).replace(/\\'/g, "'").replace(/\\\\/g, '\\');
  }
  return value;
}

function splitInlineList(value) {
  if (!value.trim()) return [];
  const items = [];
  let current = '';
  let quote = null;
  let escaped = false;
  for (const char of value) {
    if (escaped) { current += char; escaped = false; continue; }
    if (char === '\\' && quote) { current += char; escaped = true; continue; }
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") { current += char; quote = char; continue; }
    if (char === ',') { items.push(current.trim()); current = ''; continue; }
    current += char;
  }
  if (quote) throw new Error('Unclosed quote in inline list');
  items.push(current.trim());
  return items.map(item => parseScalar(item));
}

function parseScalar(value) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^\[[\s\S]*\]$/.test(trimmed)) return splitInlineList(trimmed.slice(1, -1));
  return unquote(trimmed);
}

export function parseNoteSource(source, sourceName = 'note') {
  const normalized = String(source).replace(/\r\n?/g, '\n');
  const frontMatter = normalized.match(FRONT_MATTER);
  if (!frontMatter) throw new Error(`${sourceName}: missing front matter`);
  const meta = new Map();
  let openList = null;
  for (const line of frontMatter[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const field = line.match(/^([A-Za-z][\w-]*):(?:[ \t]+(.*))?$/);
    if (field) {
      const [, key, raw = ''] = field;
      if (meta.has(key)) throw new Error(`${sourceName}: duplicate field "${key}"`);
      if (!raw.trim()) { meta.set(key, null); openList = key; }
      else { meta.set(key, parseScalar(raw)); openList = null; }
      continue;
    }
    const item = line.match(/^[ \t]+-[ \t]+(.*)$/);
    if (item && openList) {
      const current = meta.get(openList);
      if (current === null) meta.set(openList, []);
      if (!Array.isArray(meta.get(openList))) throw new Error(`${sourceName}: "${openList}" mixes a value and a list`);
      meta.get(openList).push(parseScalar(item[1]));
      continue;
    }
    throw new Error(`${sourceName}: unsupported front-matter line: ${line}`);
  }

  const required = ['number', 'title', 'slug', 'date'];
  for (const key of required) {
    if (!meta.has(key) || typeof meta.get(key) !== 'string' || !meta.get(key).trim()) {
      throw new Error(`${sourceName}: front matter requires a non-empty "${key}"`);
    }
  }
  const projects = meta.get('projects') ?? [];
  if (!Array.isArray(projects)) throw new Error(`${sourceName}: "projects" must be a list`);
  const note = {
    number: meta.get('number').trim(),
    title: meta.get('title').trim(),
    slug: meta.get('slug').trim(),
    date: meta.get('date').trim(),
    lang: (meta.get('lang') ?? 'zh').trim() || 'zh',
    projects: projects.map(String),
    body: normalized.slice(frontMatter[0].length).trim()
  };
  if (!SLUG.test(note.slug)) throw new Error(`${sourceName}: slug "${note.slug}" must use lowercase letters, numbers and hyphens`);
  if (!DATE.test(note.date)) throw new Error(`${sourceName}: date "${note.date}" must use YYYY-MM-DD`);
  const parsed = new Date(`${note.date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== note.date) {
    throw new Error(`${sourceName}: date "${note.date}" is not a valid calendar date`);
  }
  if (!['zh', 'en'].includes(note.lang)) throw new Error(`${sourceName}: "lang" must be zh or en`);
  if (!note.body) throw new Error(`${sourceName}: article body is empty`);
  return note;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(raw) {
  const url = String(raw).trim();
  if (!url) return '';
  if (/[\u0000-\u001f]/.test(url)) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return /^(https?|mailto|tel):/i.test(url) ? url : '';
  if (/^\/\//.test(url)) return '';
  return url;
}

function isExternal(url) {
  return /^https?:\/\//i.test(url);
}

function findClosing(text, start, open, close) {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '\\') { i++; continue; }
    if (text[i] === open) depth++;
    else if (text[i] === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function renderInline(text) {
  let html = '';
  let i = 0;
  while (i < text.length) {
    const char = text[i];
    if (char === '\\' && i + 1 < text.length && /[\\`*_[\]()#+\-.!>]/.test(text[i + 1])) {
      html += escapeHtml(text[i + 1]);
      i += 2;
      continue;
    }
    if (char === '`') {
      let ticks = 1;
      while (text[i + ticks] === '`') ticks++;
      const fence = '`'.repeat(ticks);
      const close = text.indexOf(fence, i + ticks);
      if (close !== -1) {
        html += `<code>${escapeHtml(text.slice(i + ticks, close).trim())}</code>`;
        i = close + ticks;
        continue;
      }
    }
    if (char === '!' && text[i + 1] === '[') {
      const altEnd = findClosing(text, i + 1, '[', ']');
      if (altEnd !== -1 && text[altEnd + 1] === '(') {
        const urlEnd = findClosing(text, altEnd + 1, '(', ')');
        if (urlEnd !== -1) {
          const url = safeUrl(text.slice(altEnd + 2, urlEnd));
          if (url) {
            html += `<img src="${escapeHtml(url)}" alt="${escapeHtml(text.slice(i + 2, altEnd))}" loading="lazy" decoding="async">`;
            i = urlEnd + 1;
            continue;
          }
        }
      }
    }
    if (char === '[') {
      const labelEnd = findClosing(text, i, '[', ']');
      if (labelEnd !== -1 && text[labelEnd + 1] === '(') {
        const urlEnd = findClosing(text, labelEnd + 1, '(', ')');
        if (urlEnd !== -1) {
          const rawTarget = text.slice(labelEnd + 2, urlEnd).trim();
          const target = rawTarget.match(/^(\S+)(?:\s+["']([\s\S]+)["'])?$/);
          const url = safeUrl(target?.[1] ?? '');
          if (url) {
            const title = target?.[2] ? ` title="${escapeHtml(target[2])}"` : '';
            const external = isExternal(url) ? ' target="_blank" rel="noopener noreferrer"' : '';
            html += `<a href="${escapeHtml(url)}"${title}${external}>${renderInline(text.slice(i + 1, labelEnd))}</a>`;
            i = urlEnd + 1;
            continue;
          }
        }
      }
    }
    if (char === '*') {
      if (text.startsWith('**', i)) {
        const close = text.indexOf('**', i + 2);
        if (close > i + 2) {
          html += `<strong>${renderInline(text.slice(i + 2, close))}</strong>`;
          i = close + 2;
          continue;
        }
      }
      const close = text.indexOf('*', i + 1);
      if (close > i + 1) {
        html += `<em>${renderInline(text.slice(i + 1, close))}</em>`;
        i = close + 1;
        continue;
      }
    }
    html += escapeHtml(char);
    i++;
  }
  return html;
}

export function renderMarkdown(markdown, { onHeading } = {}) {
  const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n');
  const headingIds = new Map();
  let html = '';
  let i = 0;

  const isHorizontalRule = line => /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/.test(line);
  const isList = line => /^ {0,3}(?:[-*+]|\d+[.)])[ \t]+/.test(line);
  const isBlockStart = line => /^ {0,3}(?:#{1,6}[ \t]+|>|```|~~~)/.test(line) || isHorizontalRule(line) || isList(line);

  const cleanHeading = value => value
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_]/g, '')
    .trim();

  const headingId = value => {
    const base = cleanHeading(value).toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim().replace(/\s+/g, '-') || 'section';
    const count = (headingIds.get(base) ?? 0) + 1;
    headingIds.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };

  const renderList = (start, ordered) => {
    const marker = ordered ? /^ {0,3}(\d+)[.)][ \t]+(.*)$/ : /^ {0,3}[-*+][ \t]+(.*)$/;
    const items = [];
    let line = start;
    let firstNumber = 1;
    while (line < lines.length) {
      const match = lines[line].match(marker);
      if (match) {
        if (ordered && !items.length) firstNumber = Number(match[1]);
        items.push(ordered ? match[2] : match[1]);
        line++;
        continue;
      }
      if (items.length && lines[line].trim() && /^[ \t]{2,}/.test(lines[line])) {
        items[items.length - 1] += '\n' + lines[line].trim();
        line++;
        continue;
      }
      break;
    }
    const tag = ordered ? 'ol' : 'ul';
    const startAttribute = ordered && firstNumber !== 1 ? ` start="${firstNumber}"` : '';
    html += `<${tag}${startAttribute}>${items.map(item => `<li>${renderInline(item)}</li>`).join('')}</${tag}>`;
    return line;
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      const marker = fence[1];
      const language = fence[2].trim().split(/\s+/)[0].replace(/[^\w-]/g, '');
      i++;
      const content = [];
      while (i < lines.length && !new RegExp(`^ {0,3}${marker[0]}{${marker.length},}[ \t]*$`).test(lines[i])) {
        content.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      html += `<pre><code${language ? ` class="language-${escapeHtml(language)}"` : ''}>${escapeHtml(content.join('\n'))}</code></pre>`;
      continue;
    }

    const heading = line.match(/^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/);
    if (heading) {
      const level = heading[1].length;
      const value = heading[2];
      const id = headingId(value);
      onHeading?.({ level, id, text: cleanHeading(value) });
      const mark = level === 2 ? '<span class="note-section-mark" aria-hidden="true">✳</span>' : '';
      html += `<h${level} id="${escapeHtml(id)}">${mark}${renderInline(value)}</h${level}>`;
      i++;
      continue;
    }

    if (isHorizontalRule(line)) { html += '<hr>'; i++; continue; }

    if (/^ {0,3}>/.test(line)) {
      const quoted = [];
      while (i < lines.length && /^ {0,3}>/.test(lines[i])) {
        quoted.push(lines[i].replace(/^ {0,3}>[ \t]?/, ''));
        i++;
      }
      html += `<blockquote>${renderMarkdown(quoted.join('\n'))}</blockquote>`;
      continue;
    }

    if (isList(line)) {
      i = renderList(i, /^ {0,3}\d+[.)][ \t]+/.test(line));
      continue;
    }

    const paragraph = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim());
      i++;
    }
    if (paragraph.length) html += `<p>${renderInline(paragraph.join('\n'))}</p>`;
    else i++;
  }
  return html;
}
