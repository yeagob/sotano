// The news panel's content and its switch (docs/design/built/feel/NEWS.md; how to write one: the sotano-news skill).
// A news item is two Markdown files in this folder, `<id>.en.md` and `<id>.es.md`, each with a short frontmatter.
// This module is a leaf: no DOM, no storage. The game never shows an item that is not switched on below.

/**
 * THE SWITCH. A release shows news only when its version number is a key here; the value is the id of the item it shows.
 * The key is the number in package.json without its label: '0.6.0' covers 0.6.0, 0.6.0-beta and its hotfixes
 * (0.6.0.f1), never 0.6.1. Empty: no version shows news, and nothing is read or stored.
 * Turning one on needs the owner's yes on the preview (sotano-news §5).
 */
export const NEWS_FOR: Readonly<Record<string, string>> = {
  // '0.6.0': '0.6.0-practices-update', // draft: waits for the owner's yes
};

export interface NewsItem {
  /** Names the item and its files; the player's "do not show again" is kept under it, so never reuse one. */
  readonly id: string;
  /** The release the item speaks about, as the player reads it. The switch above decides where it shows. */
  readonly version: string;
  readonly title: string;
  readonly subtitle: string;
  /** YYYY-MM-DD. */
  readonly date: string;
  /** An image under /news/, or null for no banner. */
  readonly banner: string | null;
  readonly bannerAlt: string;
  /** Markdown (src/game/news-markdown.ts). */
  readonly body: string;
}

const files = import.meta.glob<string>('./*.md', { query: '?raw', import: 'default', eager: true });

/** Splits a news file into its fields and its body. Throws on a missing field: the tests read every file. */
export function parseNews(source: string): NewsItem {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(source.replace(/\r\n?/g, '\n'));
  if (!m) throw new Error('news: the file must start with a --- frontmatter ---');
  const fields = new Map<string, string>();
  for (const line of m[1].split('\n')) {
    const at = line.indexOf(':');
    if (at > 0) fields.set(line.slice(0, at).trim(), line.slice(at + 1).trim());
  }
  const need = (k: string) => {
    const v = fields.get(k);
    if (!v) throw new Error(`news: "${k}" is missing`);
    return v;
  };
  const date = need('date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new Error(`news: "${date}" is not a YYYY-MM-DD date`);
  return {
    id: need('id'), version: need('version'), title: need('title'), subtitle: need('subtitle'), date,
    banner: fields.get('banner') || null, bannerAlt: fields.get('bannerAlt') ?? '', body: m[2].trim(),
  };
}

/** Every news file as `<id>.<lang>` → its source, for the tests. */
export const NEWS_SOURCES: Readonly<Record<string, string>> =
  Object.fromEntries(Object.entries(files).map(([path, source]) => [path.slice(2, -3), source]));

/** An item in a language, in English when that language has none, or null for an unknown id. */
export function newsItem(id: string, lang: string): NewsItem | null {
  const source = NEWS_SOURCES[`${id}.${lang}`] ?? NEWS_SOURCES[`${id}.en`];
  return source === undefined ? null : parseNews(source);
}

/** The id switched on for a build stamp (`v0.6.0-beta · 2612221200`), or null. */
export function newsIdFor(build: string, switches: Readonly<Record<string, string>> = NEWS_FOR): string | null {
  const number = /^v?(\d+(?:\.\d+)*)/.exec(build)?.[1];
  if (!number) return null;
  for (const [version, id] of Object.entries(switches)) if (number === version || number.startsWith(`${version}.`)) return id;
  return null;
}
