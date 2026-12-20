// The book's pictures (docs/design/built/levels/roots/BOOK-DATA.md §4): every picture the two book
// files use that is taken from the game has its file in public/book, every file in public/book is used by
// a book or the achievement guide, and every file is a budgeted WebP. The lesson pictures that the sandbox cannot stage yet are listed
// here, by id and with the reason, and must have no file; the capture script names the same reasons.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import bookEn from '../src/content/book/book.en.json';
import bookEs from '../src/content/book/book.es.json';
import { GUIDE_PRACTICES, PRACTICE_GUIDE_PAGES } from '../src/content/book/practice-guide';
import { GUIDE_IMAGE_IDS } from '../src/content/book/achievement-guide-image-ids';
import { BESTIARY_PORTRAITS, LESSON_IMAGES, TRAINING_CAPTURES, resolveImage } from '../src/content/book/images';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const publicBook = join(root, 'public/book');
const MAX_BYTES = 60 * 1024;
// An achievement sheet shares 22 captures, whose combined size stays below a single 140 KiB request.
const MAX_GUIDE_SHEET_BYTES = 140 * 1024;
const MAX_GUIDE_TOTAL_BYTES = 1150 * 1024;
const GUIDE_SHEETS = new Set(
  ['en', 'es'].flatMap(lang => GUIDE_IMAGE_IDS.map(id => resolveImage(`achievement/${lang}/${id}`)))
    .flatMap(ref => ref?.kind === 'achievement' ? [ref.file] : []),
);

const PRACTICE_SHEETS = new Set(
  ['en', 'es'].flatMap(lang => GUIDE_PRACTICES.map(d => resolveImage(`practice/${lang}/${d.id}`)))
    .flatMap(ref => ref?.kind === 'practice' ? [ref.file] : []),
);
const MAX_PRACTICE_SHEET_BYTES = 600 * 1024;
const MAX_PRACTICE_TOTAL_BYTES = 5500 * 1024;

// The lesson pictures that are not captured yet, with the reason (scripts/book-captures.mjs, PENDING).
const PENDING: Record<string, string> = {
  // pages 3 to 6 filling all 22 slots (owner, 2026-11-13): not captured yet (BOOK-DATA §4 says what each must show)
};

// The portraits that are not captured yet (scripts/bestiary-capture.mjs, PENDING_PORTRAITS). Each must have no file;
// a plate using one draws the neutral placeholder until it is captured.
const PENDING_PORTRAITS: readonly string[] = [];

// Authored art held for a later lesson; not available as a current panel image.
const RESERVED_ART = new Set(["book/lesson/crates.webp", "book/lesson/sanctuary.webp", "book/lesson/lava.webp", "book/bestiary/rootling.webp", "book/lesson/parts.webp", "book/lesson/creatures.webp", "book/lesson/white-bomb.webp", "book/lesson/throw.webp", "book/lesson/toll.webp", "book/lesson/grow.webp", "book/lesson/warm-boss.webp", "book/lesson/mastery.webp"]);

/** Every `image` id of both book files. */
function imageIds(book: { pages: { panels: Record<string, Record<string, { image?: string }>> }[] }): string[] {
  const out: string[] = [];
  for (const page of book.pages) for (const room of Object.values(page.panels)) for (const panel of Object.values(room)) {
    if (panel.image) out.push(panel.image);
  }
  return out;
}

/** Every WebP under a folder, as paths relative to public/ (no leading slash). */
function filesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return filesUnder(path);
    return name.endsWith('.webp') ? [relative(join(root, 'public'), path).split('\\').join('/')] : [];
  });
}

const ids = [...new Set([...imageIds(bookEn as never), ...imageIds(bookEs as never)])];
const pictureIds = ids.filter(id => {
  const ref = resolveImage(id);
  return ref !== undefined && ref.kind !== 'icon';
});

describe('the book pictures', () => {
  it('every picture id the book uses resolves to a known portrait or lesson', () => {
    const unknown = ids.filter(id => id.startsWith('bestiary/') || id.startsWith('lesson/') || id.startsWith('training/')).filter(id => !resolveImage(id));
    expect(unknown).toEqual([]);
  });

  it('the manifest lists the lesson and portrait pictures the book uses, and nothing it does not use', () => {
    const used = new Set(ids);
    const manifest = [...BESTIARY_PORTRAITS.map(id => `bestiary/${id}`), ...LESSON_IMAGES.map(name => `lesson/${name}`), ...['en', 'es'].flatMap(lang => TRAINING_CAPTURES.map(topic => `training/${lang}/${topic}`))];
    expect(manifest.filter(id => !used.has(id))).toEqual([]);
  });

  it('every picture that is not pending has its file in public/book', () => {
    const missing = pictureIds.filter(id => {
      const ref = resolveImage(id)!;
      const name = id.split('/')[1];
      if (ref.kind === 'lesson' && PENDING[name]) return false;
      if (ref.kind === 'portrait' && PENDING_PORTRAITS.includes(name)) return false;
      return !existsSync(join(root, 'public', ref.kind === 'portrait' || ref.kind === 'lesson' ? ref.file : ''));
    });
    expect(missing).toEqual([]);
  });

  it('a pending picture has no file, so the gap stays explicit', () => {
    const named = Object.keys(PENDING).filter(name => existsSync(join(publicBook, 'lesson', `${name}.webp`)));
    expect(named).toEqual([]);
    for (const name of Object.keys(PENDING)) expect(LESSON_IMAGES).toContain(name);
  });

  it('a pending portrait has no file and is in the portrait manifest', () => {
    const named = PENDING_PORTRAITS.filter(id => existsSync(join(publicBook, 'bestiary', `${id}.webp`)));
    expect(named).toEqual([]);
    for (const id of PENDING_PORTRAITS) expect(BESTIARY_PORTRAITS).toContain(id);
  });

  it('every file in public/book is used by a book or guide page', () => {
    const used = new Set(pictureIds.map(id => resolveImage(id)!).filter(ref => ref.kind !== 'icon').map(ref => (ref as { file: string }).file));
    const unused = filesUnder(publicBook).filter(file => !used.has(file) && !GUIDE_SHEETS.has(file) && !PRACTICE_SHEETS.has(file) && !RESERVED_ART.has(file));
    expect(unused).toEqual([]);
  });

  it('contains exactly the ten referenced localized guide sheets under their total budget', () => {
    expect(GUIDE_SHEETS.size).toBe(10);
    for (const file of GUIDE_SHEETS) expect(existsSync(join(root, 'public', file)), file).toBe(true);
    const total = [...GUIDE_SHEETS].reduce((sum, file) => sum + statSync(join(root, 'public', file)).size, 0);
    expect(total).toBeLessThanOrEqual(MAX_GUIDE_TOTAL_BYTES);
  });

  it('bounds the number, per-spread and total sizes of the localized practice sheets', () => {
    expect(PRACTICE_SHEETS.size).toBe(2 * PRACTICE_GUIDE_PAGES);
    const total = [...PRACTICE_SHEETS].reduce((sum, file) => sum + statSync(join(root, 'public', file)).size, 0);
    expect(total).toBeLessThanOrEqual(MAX_PRACTICE_TOTAL_BYTES);
  });

  it('every file is a WebP and stays within the budget for its atlas or standalone picture', () => {
    const big = filesUnder(publicBook).map(file => [file, statSync(join(root, 'public', file)).size] as const)
      .filter(([file, size]) => size > (GUIDE_SHEETS.has(file) ? MAX_GUIDE_SHEET_BYTES : PRACTICE_SHEETS.has(file) ? MAX_PRACTICE_SHEET_BYTES : MAX_BYTES));
    expect(big).toEqual([]);
    for (const file of filesUnder(publicBook)) {
      const head = readFileSync(join(root, 'public', file)).subarray(0, 12).toString('latin1');
      expect(head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP').toBe(true);
    }
  });
});
