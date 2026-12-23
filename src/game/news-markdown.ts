// Markdown to HTML for the news panel (docs/design/built/feel/NEWS.md §3). Small on purpose: headings, paragraphs, nested
// lists, quotes, rules, images, links, bold, italics, strikethrough, code and coloured text. Raw HTML is shown as text,
// so nothing in a news file can add markup of its own. Anything refused is listed in `problems`; the tests keep it empty.
//
//   [text](https://…)          a link, in a new tab
//   ![alt](/news/0.6.0/a.png "caption")   an image from public/news/
//   [text]{light.gold}         coloured text: a palette token, or #RRGGBB

import { palCss, PALETTE, type PalToken } from '../content/palette';
import { crazyGamesBuild } from './distribution';

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** News images are the game's own files: a remote one would tell another site who reads the news. */
export const isNewsImage = (src: string) => /^\/news\/[\w./-]+\.(png|jpe?g|webp|gif|svg)$/i.test(src) && !src.includes('..');
const isLink = (url: string) => /^(https:\/\/|mailto:)\S+$/i.test(url);

function colour(name: string): string | null {
  if (Object.hasOwn(PALETTE, name)) return palCss(name as PalToken);
  return /^#[0-9a-f]{6}$/i.test(name) ? name : null;
}

export interface Rendered { html: string; images: string[]; problems: string[] }

export function renderMarkdown(source: string): Rendered {
  const out: Rendered = { html: '', images: [], problems: [] };
  out.html = blocks(source.replace(/\r\n?/g, '\n').split('\n'), out);
  return out;
}

const HEADING = /^(#{1,4})\s+(.+?)\s*#*$/;
const RULE = /^\s*(?:-{3,}|\*{3,})\s*$/;
const ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
const QUOTE = /^>\s?/;
const IMAGE = /^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)/;

const startsBlock = (line: string) => HEADING.test(line) || RULE.test(line) || ITEM.test(line) || QUOTE.test(line);

function blocks(lines: string[], out: Rendered): string {
  let html = '';
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = HEADING.exec(line);
    // the panel's title is the h2, so a news heading starts at h3 whatever its number of #
    if (h) { const n = Math.min(5, Math.max(3, h[1].length + 1)); html += `<h${n}>${inline(h[2], out)}</h${n}>`; i++; continue; }
    if (RULE.test(line)) { html += '<hr>'; i++; continue; }
    if (QUOTE.test(line)) {
      const inner: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i])) inner.push(lines[i++].replace(QUOTE, ''));
      html += `<blockquote>${blocks(inner, out)}</blockquote>`;
      continue;
    }
    const item = ITEM.exec(line);
    if (item) {
      const ordered = /\d/.test(item[2]), indent = item[1].length, items: string[][] = [];
      while (i < lines.length) {
        const m = ITEM.exec(lines[i]);
        if (m && m[1].length <= indent) {
          if (/\d/.test(m[2]) !== ordered || RULE.test(lines[i])) break;
          items.push([m[3]]);
        } else if (lines[i].trim() && /^\s/.test(lines[i])) items.at(-1)!.push(lines[i].slice(Math.min(indent + 2, lines[i].search(/\S/))));
        else if (!lines[i].trim() && i + 1 < lines.length && (ITEM.test(lines[i + 1]) || /^\s+\S/.test(lines[i + 1]))) items.at(-1)!.push('');
        else break;
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      // the first paragraph of an item needs no <p> of its own
      html += `<${tag}>${items.map(l => `<li>${blocks(l, out).replace(/^<p>([\s\S]*?)<\/p>/, '$1')}</li>`).join('')}</${tag}>`;
      continue;
    }
    const text: string[] = [];
    do text.push(lines[i++]); while (i < lines.length && lines[i].trim() && !startsBlock(lines[i]));
    const only = text.length === 1 ? IMAGE.exec(text[0].trim()) : null;
    if (only && only[0].length === text[0].trim().length) {
      html += `<figure>${image(only, out)}${only[3] ? `<figcaption>${escapeHtml(only[3])}</figcaption>` : ''}</figure>`;
      continue;
    }
    // two spaces at the end of a line break it, as in Markdown
    html += `<p>${text.map((l, k) => inline(l.trim(), out) + (k < text.length - 1 ? (/ {2}$/.test(l) ? '<br>' : ' ') : '')).join('')}</p>`;
  }
  return html;
}

function image(m: RegExpExecArray, out: Rendered): string {
  if (!isNewsImage(m[2])) { out.problems.push(`image "${m[2]}" is not a file under /news/`); return escapeHtml(m[1]); }
  out.images.push(m[2]);
  return `<img src="${escapeHtml(m[2])}" alt="${escapeHtml(m[1])}">`;
}

const PAIRS: readonly [mark: string, tag: string][] = [['**', 'strong'], ['~~', 's'], ['*', 'em'], ['_', 'em']];

function inline(s: string, out: Rendered): string {
  let html = '';
  for (let i = 0; i < s.length;) {
    const c = s[i], rest = s.slice(i);
    if (c === '\\' && /[\\`*_~[\](){}#!>-]/.test(s[i + 1] ?? '')) { html += escapeHtml(s[i + 1]); i += 2; continue; }
    if (c === '`') {
      const end = s.indexOf('`', i + 1);
      if (end > 0) { html += `<code>${escapeHtml(s.slice(i + 1, end))}</code>`; i = end + 1; continue; }
    }
    if (c === '!') {
      const m = IMAGE.exec(rest);
      if (m) { html += image(m, out); i += m[0].length; continue; }
    }
    if (c === '[') {
      const end = closing(s, i);
      const after = end < 0 ? null : /^(?:\((\S+?)\)|\{([\w.#-]+)\})/.exec(s.slice(end + 1));
      if (after) {
        const inner = inline(s.slice(i + 1, end), out);
        if (after[1] !== undefined) {
          if (isLink(after[1])) html += crazyGamesBuild ? inner : `<a href="${escapeHtml(after[1])}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
          else { out.problems.push(`link "${after[1]}" is not https: or mailto:`); html += inner; }
        } else {
          const css = colour(after[2]);
          if (css) html += `<span style="color:${css}">${inner}</span>`;
          else { out.problems.push(`colour "${after[2]}" is not a palette token or #RRGGBB`); html += inner; }
        }
        i = end + 1 + after[0].length;
        continue;
      }
    }
    const pair = PAIRS.find(([mark]) => rest.startsWith(mark));
    // an underscore or a star inside a word, or before a space, is itself
    if (pair && /\S/.test(s[i + pair[0].length] ?? ' ') && !(pair[0] === '_' && /\w/.test(s[i - 1] ?? ' '))) {
      const [mark, tag] = pair, end = s.indexOf(mark, i + mark.length + 1);
      if (end > 0) { html += `<${tag}>${inline(s.slice(i + mark.length, end), out)}</${tag}>`; i = end + mark.length; continue; }
    }
    html += escapeHtml(c);
    i++;
  }
  return html;
}

/** The `]` that closes the `[` at `at`, or -1. */
function closing(s: string, at: number): number {
  for (let i = at, depth = 0; i < s.length; i++) {
    if (s[i] === '\\') i++;
    else if (s[i] === '[') depth++;
    else if (s[i] === ']' && --depth === 0) return i;
  }
  return -1;
}
