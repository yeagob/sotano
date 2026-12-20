// The achievement guide is a presentation layer, not a renumbering of the saved book.
import { ACHIEVEMENTS } from '../achievements';
import { EN } from '../../i18n/locales/en';
import { ES } from '../../i18n/locales/es';
import type { BookPage, Lang, RoomKey, Slot } from './index';

export const GUIDE_FIRST = 7;
export const GUIDE_SLOTS = 22;
export const GUIDE_PAGES = Math.ceil(ACHIEVEMENTS.length / GUIDE_SLOTS);
// Use the ordinary stored slot order. BOOK_SLOT_MAP maps it to the forward ring.
export const GUIDE_ROOMS: readonly RoomKey[] = [
  'roots-hall', 'roots-step', 'roots-dig', 'roots-mend', 'roots-pit', 'roots-bridge',
  'roots-seal', 'roots-crates', 'roots-spring', 'roots-gift', 'roots-door',
];

const byLanguage = new Map<Lang, readonly BookPage[]>();

/** One shared set of ordinary BookPages for the game, gallery and editor. */
export function achievementPages(lang: Lang): readonly BookPage[] {
  const cached = byLanguage.get(lang);
  if (cached) return cached;
  const pages = Array.from({ length: GUIDE_PAGES }, (_, page): BookPage => {
    const panels: Partial<Record<RoomKey, Slot>> = {};
    for (const [i, room] of GUIDE_ROOMS.entries()) {
      const pair = ACHIEVEMENTS.slice(page * GUIDE_SLOTS + i * 2, page * GUIDE_SLOTS + i * 2 + 2);
      const cards = pair.map(a => ({ id: `guide-${a.id}`, layout: 'image' as const, image: `achievement/${lang}/${a.id}` }));
      if (cards.length) panels[room] = { north: cards[0], ...(cards[1] ? { south: cards[1] } : {}) };
    }
    return { id: `achievements-${page + 1}`, kind: 'book', blank: true, panels };
  });
  byLanguage.set(lang, pages);
  return pages;
}

const words = (lang: Lang, key: string): string => {
  const cat = lang === 'es' ? ES : EN;
  const message = (cat.messages as Record<string, unknown>)[key];
  return typeof message === 'string' ? message : key;
};

export function guideText(id: string, lang: Lang): { name: string; description: string } {
  return { name: words(lang, `achievement.${id}.name`), description: words(lang, `achievement.${id}.desc`) };
}
