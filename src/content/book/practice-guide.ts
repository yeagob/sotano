// The practice catalogue is generated from active items, never maintained as parallel book text.
import { POTION_GUIDE_PAGES } from './potion-guide';
import { ITEMS } from '../items';
import { practiceNumber } from '../practice-order';
import { GUIDE_FIRST, GUIDE_PAGES, GUIDE_ROOMS, GUIDE_SLOTS } from './achievement-guide';
import type { BookPage, Lang, RoomKey, Slot } from './index';

export const GUIDE_PRACTICES = [...ITEMS].sort((a, b) =>
  (practiceNumber(a.id) ?? Infinity) - (practiceNumber(b.id) ?? Infinity) || a.id.localeCompare(b.id, 'en'));

const indexById = new Map(GUIDE_PRACTICES.map((d, i) => [d.id, i]));
export const practiceGuideIndex = (id: string) => indexById.get(id);
export const PRACTICE_GUIDE_START = GUIDE_FIRST;
export const PRACTICE_GUIDE_PAGES = Math.ceil(GUIDE_PRACTICES.length / GUIDE_SLOTS);
export const POTION_GUIDE_START = PRACTICE_GUIDE_START + PRACTICE_GUIDE_PAGES;
export const ACHIEVEMENT_GUIDE_START = POTION_GUIDE_START + POTION_GUIDE_PAGES;
export const TOTAL_GUIDE_PAGES = GUIDE_PAGES + PRACTICE_GUIDE_PAGES + POTION_GUIDE_PAGES;

const byLanguage = new Map<Lang, readonly BookPage[]>();

/** Standard BookPages, with identical slots in both locales. Never written into the authored book files. */
export function practicePages(lang: Lang): readonly BookPage[] {
  const cached = byLanguage.get(lang);
  if (cached) return cached;
  const pages = Array.from({ length: PRACTICE_GUIDE_PAGES }, (_, page): BookPage => {
    const panels: Partial<Record<RoomKey, Slot>> = {};
    for (const [i, room] of GUIDE_ROOMS.entries()) {
      const pair = GUIDE_PRACTICES.slice(page * GUIDE_SLOTS + i * 2, page * GUIDE_SLOTS + i * 2 + 2);
      const cards = pair.map(d => ({ id: `practice-guide-${d.id}`, layout: 'image' as const, image: `practice/${lang}/${d.id}` }));
      if (cards.length) panels[room] = { north: cards[0], ...(cards[1] ? { south: cards[1] } : {}) };
    }
    return { id: `practices-${page + 1}`, kind: 'book', blank: true, panels };
  });
  byLanguage.set(lang, pages);
  return pages;
}
