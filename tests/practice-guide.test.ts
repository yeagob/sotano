import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import signatures from './fixtures/practice-guide-content.json';
import { GUIDE_FIRST, GUIDE_PAGES, GUIDE_ROOMS, GUIDE_SLOTS } from '../src/content/book/achievement-guide';
import { ACHIEVEMENT_GUIDE_START, GUIDE_PRACTICES, PRACTICE_GUIDE_START, PRACTICE_GUIDE_PAGES, TOTAL_GUIDE_PAGES } from '../src/content/book/practice-guide';
import { BOOK_SLOT_MAP, loadBook, readingBook, panelAt } from '../src/content/book';
import { resolveImage } from '../src/content/book/images';
import { practiceNumber } from '../src/content/practice-order';
import { ITEMS } from '../src/content/items';
import { itemText, practiceTeaching } from '../src/i18n/content';
import { locale, setLocale } from '../src/i18n';
import { practiceDetailHtml } from '../src/game/practice-card';
import { RootsBook, rootsLayout } from '../src/game/roots-book';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';

describe('the bilingual wall catalogue of practices', () => {
  it('uses the real reading order and places every active practice exactly once between the tutorial and achievements', () => {
    const ids = GUIDE_PRACTICES.map(d => d.id);
    expect(new Set(ids)).toEqual(new Set(ITEMS.map(d => d.id)));
    expect(ids).not.toContain('dowsing');
    const numbers = ids.map(practiceNumber);
    expect(numbers.every((n, i) => n !== undefined && (i === 0 || n > numbers[i - 1]!))).toBe(true);
    for (const lang of ['en', 'es'] as const) {
      const authored = loadBook(lang), book = readingBook(authored);
      expect(book.pages[PRACTICE_GUIDE_START - 2]).toBe(authored.pages[GUIDE_FIRST - 2]);
      expect(book.pages[ACHIEVEMENT_GUIDE_START - 1].id).toBe('achievements-1');
      expect(book.pages[ACHIEVEMENT_GUIDE_START + GUIDE_PAGES - 1]).toBe(authored.pages[GUIDE_FIRST - 1]);
      expect(book.pages.at(-1)?.id).toBe(authored.pages.at(-1)?.id);
      const found: string[] = [];
      for (let page = PRACTICE_GUIDE_START; page < PRACTICE_GUIDE_START + PRACTICE_GUIDE_PAGES; ++page) {
        for (const room of GUIDE_ROOMS.map(r => BOOK_SLOT_MAP[r])) for (const side of ['north', 'south'] as const) {
          const panel = panelAt(book, page, room, side, 'easy');
          if (panel.layout !== 'image') continue;
          const ref = resolveImage(panel.image);
          expect(ref?.kind).toBe('practice');
          if (ref?.kind !== 'practice') continue;
          expect(panel.id).toBe(`practice-guide-${ref.id}`);
          expect(ref.file).toBe(`book/practices/${lang}/page-${Math.floor(found.length / GUIDE_SLOTS) + 1}.webp`);
          expect(existsSync(`public/${ref.file}`)).toBe(true);
          found.push(ref.id);
        }
      }
      expect(found).toEqual(ids);
    }
  });

  it('uses current pause text, icon, stats and section labels: regenerate screenshots on any canonical change', () => {
    const old = locale();
    try {
      for (const lang of ['en', 'es'] as const) {
        setLocale(lang);
        expect(Object.keys(signatures[lang])).toEqual(GUIDE_PRACTICES.map(d => d.id));
        for (const d of GUIDE_PRACTICES) {
          const markup = practiceDetailHtml(d, itemText(d), practiceTeaching(d), [], source => JSON.stringify(source.icon));
          expect(createHash('sha256').update(markup).digest('hex'),
            `Regenerate the pause card for ${lang}/${d.id} with node scripts/capture-practice-guide.mjs`)
            .toBe(signatures[lang][d.id as keyof typeof signatures[typeof lang]]);
        }
      }
    } finally { setLocale(old); }
  });

  it('preserves save cursors before, within and after both wall guides, including the authored 69 milestone', () => {
    const layout = rootsLayout();
    const seen: [number, number][] = [];
    const book = new RootsBook({ pages: 82, current: GUIDE_FIRST, guidePages: TOTAL_GUIDE_PAGES, priorGuidePages: GUIDE_PAGES, practiceGuideFirst: true,
      onForwardTurn: (from, to) => seen.push([from, to]) });
    const restore = (page: number, version?: 1 | 2) => {
      book.importState({ guideVersion: version, shown: page, painted: [[layout.start, page]],
        visited: [], last: null, steps: 0, here: null, ended: false });
      expect(book.wallPage(layout.start)).toBe(book.shown);
      return book.shown;
    };
    expect(restore(69)).toBe(69 + TOTAL_GUIDE_PAGES);
    expect(restore(69 + GUIDE_PAGES, 1)).toBe(69 + TOTAL_GUIDE_PAGES);
    expect(book.pageStone()).toBe(69);
    const oldPracticeStart = GUIDE_FIRST + GUIDE_PAGES;
    expect(restore(GUIDE_FIRST - 1, 1)).toBe(GUIDE_FIRST - 1);
    expect(restore(GUIDE_FIRST, 1)).toBe(ACHIEVEMENT_GUIDE_START);
    expect(restore(oldPracticeStart - 1, 2)).toBe(ACHIEVEMENT_GUIDE_START + GUIDE_PAGES - 1);
    expect(restore(oldPracticeStart, 2)).toBe(PRACTICE_GUIDE_START);
    const saved = sampleSnapshot();
    saved.extra.book = book.exportState();
    const decoded = decodeRunSnapshot(encodeRunSnapshot(saved))?.extra.book;
    expect(decoded?.guideVersion).toBe(2);
    expect(decoded?.shown).toBe(oldPracticeStart);
    const previousEdition = new RootsBook({ pages: 82, current: GUIDE_FIRST, guidePages: TOTAL_GUIDE_PAGES, priorGuidePages: GUIDE_PAGES });
    previousEdition.importState(decoded!);
    expect(previousEdition.shown).toBe(oldPracticeStart);
    book.importState(decoded!);
    expect(book.shown).toBe(PRACTICE_GUIDE_START);
    expect(restore(PRACTICE_GUIDE_START - 1, 2)).toBe(PRACTICE_GUIDE_START - 1);
    expect(seen).toEqual([]);
    book.enterRoom(layout.ring[0]);
    for (let lap = 0; lap <= TOTAL_GUIDE_PAGES; ++lap) {
      for (const room of [...layout.ring.slice(1), layout.ring[0]]) book.enterRoom(room);
    }
    expect(seen[0]).toEqual([PRACTICE_GUIDE_START - 1, PRACTICE_GUIDE_START]);
    expect(seen.at(-1)).toEqual([GUIDE_FIRST + TOTAL_GUIDE_PAGES - 1, GUIDE_FIRST + TOTAL_GUIDE_PAGES]);
    expect(book.current).toBe(GUIDE_FIRST);
    expect(book.pageStone()).toBe(GUIDE_FIRST);
    for (const room of [...layout.ring.slice(1).reverse(), layout.ring[0]]) book.enterRoom(room);
    expect(seen).toHaveLength(TOTAL_GUIDE_PAGES + 1);
  });
});
