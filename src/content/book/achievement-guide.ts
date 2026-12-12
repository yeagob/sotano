// The achievement guide is a presentation layer, not a renumbering of the saved book.
import { ACHIEVEMENTS } from '../achievements';
import { EN } from '../../i18n/locales/en';
import { ES } from '../../i18n/locales/es';
import type { Lang, Panel, RoomKey, Side } from './index';

export const GUIDE_FIRST = 7;
export const GUIDE_PAGES = Math.ceil(ACHIEVEMENTS.length / 22);
export const GUIDE_SLOTS: readonly RoomKey[] = [
  'roots-hall', 'roots-gift', 'roots-spring', 'roots-crates', 'roots-seal', 'roots-bridge',
  'roots-pit', 'roots-mend', 'roots-dig', 'roots-step', 'roots-door',
];
export const isGuidePage = (page: number): boolean => page >= GUIDE_FIRST && page < GUIDE_FIRST + GUIDE_PAGES;
export const bookPageForDisplay = (page: number): number => page >= GUIDE_FIRST + GUIDE_PAGES ? page - GUIDE_PAGES : page;
const words = (lang: Lang, key: string): string => {
  const cat = lang === 'es' ? ES : EN;
  const message = (cat.messages as Record<string, unknown>)[key];
  return typeof message === 'string' ? message : key;
};

export function guidePanel(page: number, room: RoomKey, side: Side, lang: Lang): Panel {
  const pos = (page - GUIDE_FIRST) * 22 + GUIDE_SLOTS.indexOf(room) * 2 + (side === 'south' ? 1 : 0);
  const a = ACHIEVEMENTS[pos];
  if (!a || !isGuidePage(page) || pos < 0) return { id: `guide-blank-${page}-${room}-${side}`, layout: 'blank' };
  return { id: `guide-${a.id}`, layout: 'image', image: `achievement/${lang}/${a.id}` };
}

/** Redraw after language/device switch without relying on the authored book files. */
export function guidePanelById(id: string, lang: Lang): Panel | undefined {
  const n = ACHIEVEMENTS.findIndex(a => `guide-${a.id}` === id);
  if (n < 0) return undefined;
  const page = GUIDE_FIRST + Math.floor(n / 22);
  return guidePanel(page, GUIDE_SLOTS[Math.floor((n % 22) / 2)], n % 2 ? 'south' : 'north', lang);
}

export function guideText(id: string, lang: Lang): { name: string; description: string } {
  return { name: words(lang, `achievement.${id}.name`), description: words(lang, `achievement.${id}.desc`) };
}
