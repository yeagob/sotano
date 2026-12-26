import type { Rng, RunRandom } from '../../core/rng';
import type { Carried } from '../../entities/player';
import type { MessageKey } from '../../i18n';
import type { ItemDef } from '../../items/types';
import type { HeartKind } from '../heart-art';
import { GARDEN_MATERIALS, MAT } from '../materials';
import { rollChildGift, rollElderGift, rollListenerGift, rollTricksterPractice, rollWandererGift } from '../tables/heart-gifts';
import type { EchoKept } from './echo';
import { elderPageOf } from './elder-story';
import { findPresenceOffer, unlocksPresence, type OfferPick, type PresenceId, type RoomPresence } from './index';

export const RESIDENT = 'resident';

export type HomeOrder = 'round' | 'free' | 'late';

export interface HomeHabit {
  readonly pace: number;
  readonly rest: readonly [number, number];
  readonly order: HomeOrder;
  readonly step: 0 | 1;
  readonly joy: boolean;
  readonly glance: number;
}

export const HOME_HABITS: Readonly<Record<RoomPresence, HomeHabit>> = {
  gardener: { pace: 0.7, rest: [5, 9], order: 'round', step: 0, joy: true, glance: 0.25 },
  mender: { pace: 0.8, rest: [5, 10], order: 'round', step: 0, joy: true, glance: 0.2 },
  child: { pace: 2.4, rest: [2, 5], order: 'free', step: 0, joy: true, glance: 0.7 },
  elder: { pace: 0.6, rest: [9, 16], order: 'round', step: 1, joy: false, glance: 0.15 },
  cartographer: { pace: 0.9, rest: [6, 11], order: 'round', step: 1, joy: false, glance: 0.4 },
  listener: { pace: 0.6, rest: [7, 13], order: 'free', step: 0, joy: false, glance: 0.5 },
  echo: { pace: 0.9, rest: [2, 4], order: 'late', step: 0, joy: false, glance: 0.3 },
  boundary: { pace: 0.5, rest: [10, 18], order: 'round', step: 0, joy: false, glance: 0.1 },
  trickster: { pace: 1.2, rest: [3, 6], order: 'free', step: 0, joy: true, glance: 2.8 },
  wanderer: { pace: 1.5, rest: [4, 8], order: 'round', step: 1, joy: false, glance: 0.6 },
};

export const homeLine = (id: RoomPresence, key: string) => `presence.${id}.home.${key}` as MessageKey;
export const homeGreeting = (id: RoomPresence): readonly MessageKey[] => [homeLine(id, 'greet1'), homeLine(id, 'greet2')];
export const homeStory = (id: RoomPresence): readonly MessageKey[] => [homeLine(id, 'story1'), homeLine(id, 'story2')];

export const HOME_ASK: Readonly<Partial<Record<RoomPresence, MessageKey>>> = {
  gardener: 'presence.gardener.home.ask', mender: 'presence.mender.home.ask', cartographer: 'presence.cartographer.home.ask',
  boundary: 'presence.boundary.home.wait',
};

export const HOME_QUESTION: Readonly<Partial<Record<PresenceId, MessageKey>>> = {
  mender: 'presence.mender.home.question', cartographer: 'presence.cartographer.home.question',
};

export const HOME_GARDEN: readonly number[] = [MAT.log];
export const HOME_CALM_SECONDS = 12;
export const HOME_CALM_REACH = 4;
export const HOME_CALM_SPEED = 0.6;
export const HOME_BUILD_REACH = 14;
export const HOME_WALK_CELLS = 20;

export function homeOffer(id: PresenceId, hand: readonly Carried[], garden: readonly number[] = []): { index: number; carried?: Carried; rest?: OfferPick[] } | undefined {
  if (id !== 'mender') return findPresenceOffer(id, hand, garden);
  for (let index = hand.length - 1; index >= 0; index--) if (unlocksPresence(id, hand[index])) return { index, carried: hand[index] };
  return undefined;
}

export const homeGardenAsks = (given: readonly number[]): number[] =>
  GARDEN_MATERIALS.filter(m => !HOME_GARDEN.includes(m) && !given.includes(m));

export type HomeGift = { type: 'item'; item: ItemDef } | { type: 'heart'; heart: HeartKind };

const GIFT_TRIES = 12;
const single = (g: { kind: 'item'; item: ItemDef } | { kind: 'heart'; heart: HeartKind }): HomeGift[] =>
  [g.kind === 'item' ? { type: 'item', item: g.item } : { type: 'heart', heart: g.heart }];
const several = (hearts: readonly HeartKind[]): HomeGift[] => hearts.map(heart => ({ type: 'heart', heart }));

function rollHomeGift(id: RoomPresence, rng: Rng): HomeGift[] {
  switch (id) {
    case 'listener': {
      const gift = rollListenerGift(rng);
      return gift.kind === 'practice' ? [{ type: 'item', item: gift.item }] : several(gift.hearts);
    }
    case 'elder': {
      const gift = rollElderGift(rng);
      return gift.kind === 'item' ? [{ type: 'item', item: gift.item }] : several(gift.hearts);
    }
    case 'trickster': return [{ type: 'item', item: rollTricksterPractice(rng) }];
    case 'child': return single(rollChildGift(rng));
    case 'mender': case 'wanderer': return single(rollWandererGift(rng));
    default: return [];
  }
}

export function homeGift(id: RoomPresence, run: RunRandom, owns: (item: string) => boolean): HomeGift[] {
  const rng = run.fork('presence', 'home', id, 'gift');
  let gift = rollHomeGift(id, rng);
  for (let n = 1; n < GIFT_TRIES && gift.some(g => g.type === 'item' && owns(g.item.id)); n++) gift = rollHomeGift(id, rng);
  return gift;
}

export function homeElderPage(run: RunRandom, pages: readonly string[], encounters: number): string {
  const read = new Set(Array.from({ length: encounters }, (_, k) => pages[elderPageOf(run, k, pages)]));
  const left = pages.filter(p => !read.has(p));
  return run.fork('presence', 'home', 'elder', 'page').pick(left.length ? left : pages);
}

export function echoAtHome(kept: EchoKept | null | undefined, owns: (id: string) => boolean, exists: (id: string) => boolean): EchoKept | null {
  if (!kept) return null;
  if (kept.kind !== 'practice') return { kind: kept.kind, count: Math.max(1, Math.floor(kept.count / 2)) };
  const item = (kept.pool ?? []).find(id => id !== kept.item && exists(id) && !owns(id));
  return item === undefined ? null : { kind: 'practice', item, pool: [item] };
}
