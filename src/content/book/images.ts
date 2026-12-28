// The images the book may show (docs/design/built/levels/roots/BOOK-DATA.md §4). An image is an id
// `namespace/name`, never a path. The lesson and portrait lists below are the manifest the capture
// scripts and the validator share; the icons are the game's own items, potions and hearts.

import { practiceGuideIndex } from './practice-guide';
import { GUIDE_SLOTS } from './achievement-guide';
import { GUIDE_IMAGE_IDS } from './achievement-guide-image-ids';
import { ITEM_BY_ID } from '../items';
import { POTION_IDS } from '../potions';
import { HEART_KINDS } from '../heart-art';

/** `lesson/<name>`: the mechanic captures the book uses, one file each in `public/book/lesson/` (or pending). */
export const LESSON_IMAGES = [
  'blocks', 'polarity', 'step', 'behind-wall', 'dig', 'pit', 'minimap', 'counters',
  'bomb', 'positive-bomb', 'kick', 'water', 'practice', 'ring', 'way-down',
  'drink', 'alembic', 'kitchen', 'convert', 'being-parts', 'alembic-ingredients', 'active-hand', 'ally-gift', 'nourishment', 'potion-effects', 'paths', 'distant-lands', 'updraft-return', 'sky', 'mastery-v',
  'home-hall', 'home-gift', 'home-spring', 'home-crates', 'home-seal', 'home-bridge', 'home-pit', 'home-mend', 'home-dig', 'home-step', 'home-door',
  'painting-hall', 'painting-gift', 'painting-spring', 'painting-crates', 'painting-seal', 'painting-bridge', 'painting-pit', 'painting-mend', 'painting-dig', 'painting-step', 'painting-door',
] as const;

export const TRAINING_CAPTURES = [
  'practices', 'stats', 'chakras', 'cast', 'trajectory', 'break', 'move', 'walls', 'pace', 'collect', 'cubes',
  'resist', 'terrain', 'bombs', 'patterns', 'special', 'discover', 'modifiers', 'copies', 'synergies', 'open-chakra',
] as const;

/** `bestiary/<entity id>`: the portraits the book's plates use, one file each in `public/book/bestiary/`. */
export const BESTIARY_PORTRAITS = [
  'doubt', 'wonder', 'mossling', 'resistance', 'listener', 'guardian-panda', 'boundary',
] as const;

export type IconKind = 'item' | 'potion' | 'heart';

export type ImageRef =
  | { readonly kind: 'portrait'; readonly id: string; readonly file: string }
  | { readonly kind: 'lesson'; readonly name: string; readonly file: string }
  | { readonly kind: 'achievement' | 'practice'; readonly id: string; readonly file: string; readonly x: number; readonly y: number; readonly w: number; readonly h: number }
  | { readonly kind: 'icon'; readonly icon: IconKind; readonly id: string };

const PORTRAIT_SET: ReadonlySet<string> = new Set<string>(BESTIARY_PORTRAITS);
const LESSON_SET: ReadonlySet<string> = new Set<string>(LESSON_IMAGES);
const POTION_SET: ReadonlySet<string> = new Set<string>(POTION_IDS);
const HEART_SET: ReadonlySet<string> = new Set<string>(HEART_KINDS);

/** Resolves an image id to what it draws, or `undefined` when no such image exists. Pure. */
export function resolveImage(id: string): ImageRef | undefined {
  const slash = id.indexOf('/');
  if (slash < 0) return undefined;
  const head = id.slice(0, slash);
  const rest = id.slice(slash + 1);
  if (head === 'training') {
    const [lang, topic, ...restParts] = rest.split('/');
    if ((lang === 'es' || lang === 'en') && !restParts.length && (TRAINING_CAPTURES as readonly string[]).includes(topic)) {
      return { kind: 'lesson', name: topic, file: `book/training/${lang}/${topic}.webp` };
    }
    return undefined;
  }
  if (head === 'practice') {
    const [lang, practice, ...restParts] = rest.split('/');
    const index = practiceGuideIndex(practice);
    if ((lang === 'es' || lang === 'en') && !restParts.length && index !== undefined) {
      const cell = index % GUIDE_SLOTS;
      return { kind: 'practice', id: practice, file: `book/practices/${lang}/page-${Math.floor(index / GUIDE_SLOTS) + 1}.webp`,
        x: (cell % 4) * 600, y: Math.floor(cell / 4) * 360, w: 600, h: 360 };
    }
    return undefined;
  }
  if (head === 'achievement') {
    const [lang, achievement, ...restParts] = rest.split('/');
    const index = (GUIDE_IMAGE_IDS as readonly string[]).indexOf(achievement);
    if ((lang === 'es' || lang === 'en') && !restParts.length && index >= 0) {
      const cell = index % 22;
      return { kind: 'achievement', id: achievement, file: `book/achievements/${lang}/page-${Math.floor(index / 22) + 1}.webp`,
        x: (cell % 4) * 400, y: Math.floor(cell / 4) * 220, w: 400, h: 220 };
    }
    return undefined;
  }
  if (head === 'bestiary') {
    return PORTRAIT_SET.has(rest) ? { kind: 'portrait', id: rest, file: `book/bestiary/${rest}.webp` } : undefined;
  }
  if (head === 'lesson') {
    return LESSON_SET.has(rest) ? { kind: 'lesson', name: rest, file: `book/lesson/${rest}.webp` } : undefined;
  }
  if (head === 'icon') {
    const sub = rest.indexOf('/');
    if (sub < 0) return undefined;
    const kind = rest.slice(0, sub);
    const name = rest.slice(sub + 1);
    if (kind === 'item' && ITEM_BY_ID.has(name)) return { kind: 'icon', icon: 'item', id: name };
    if (kind === 'potion' && POTION_SET.has(name)) return { kind: 'icon', icon: 'potion', id: name };
    if (kind === 'heart' && HEART_SET.has(name)) return { kind: 'icon', icon: 'heart', id: name };
  }
  return undefined;
}

/** Every image id the book may use. The validator takes this set (its file check is a later package). */
export function knownImageIds(): ReadonlySet<string> {
  return new Set<string>([
    ...['en', 'es'].flatMap(lang => TRAINING_CAPTURES.map(topic => `training/${lang}/${topic}`)),
    ...BESTIARY_PORTRAITS.map(id => `bestiary/${id}`),
    ...LESSON_IMAGES.map(name => `lesson/${name}`),
    ...[...ITEM_BY_ID.keys()].map(id => `icon/item/${id}`),
    ...POTION_IDS.map(id => `icon/potion/${id}`),
    ...HEART_KINDS.map(kind => `icon/heart/${kind}`),
  ]);
}
