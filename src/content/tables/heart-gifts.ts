import { copyMods } from '../../items/types';
import { isPromised, isUnlockGift } from '../../items/pool';
import { table, type Table } from '../../core/tables';
import type { Rng } from '../../core/rng';
import type { HeartKind } from '../heart-art';
import { ITEMS } from '../items';
import type { RareHeart } from './hearts';

/** Every item a presence's table may give: all but the promised pieces of the Covenant (the Mender's Thread), which only
 *  their one source hands out (COVENANT.md), and the unlocks (Walk Slowly), which only their achievement lays. The tables
 *  are as they were before the Thread existed. */
const GIVEN = ITEMS.filter(item => !isPromised(item) && !isUnlockGift(item));

/**
 * The kinds a friendly creature's growth gift and The Listener's special heart can give: the five
 * kinds that predate the black heart. Black is a drop only (`RARE_HEARTS`) until the owner gives it
 * a gift weight (issue #154), so these tables keep their previous weights and kinds.
 */
export const GIFT_HEART_KINDS: readonly RareHeart[] = ['blue', 'stone', 'blood', 'star', 'berserker'];

export type HeartGift =
  | { kind: 'practice'; item: (typeof ITEMS)[number] }
  | { kind: 'hearts'; hearts: HeartKind[] };

type ListenerGiftKind = 'practice' | 'special' | 'red';
type CreatureGiftKind = HeartKind | 'none';

export const LISTENER_GIFT_TABLE = table<ListenerGiftKind>('listener-heart-gift', 'runtime', [
  { value: 'practice', weight: 15 },
  { value: 'special', weight: 75 },
  { value: 'red', weight: 10 },
]);

// 7.5% of maximum-size reaches give one special heart (owner decision on #172: any floor, half the old 15%)
export const CREATURE_GIFT_TABLE = table<CreatureGiftKind>('creature-max-growth-gift', 'runtime', [
  { value: 'none', weight: 185 },
  ...GIFT_HEART_KINDS.map(heart => ({ value: heart as CreatureGiftKind, weight: 15 / GIFT_HEART_KINDS.length })),
]);

const isHealthPractice = (item: (typeof ITEMS)[number]) => copyMods(item).some(stat => stat.stat === 'maxHearts');
const HEALTH_PRACTICES = GIVEN.filter(isHealthPractice);
export const HEALTH_PRACTICE_TABLE = table<(typeof HEALTH_PRACTICES)[number]>('listener-heart-practice', 'runtime',
  HEALTH_PRACTICES.map(item => ({ value: item, weight: 1 })),
);
const SPECIAL_HEART_TABLE = table<RareHeart>('listener-special-heart', 'runtime',
  GIFT_HEART_KINDS.map(heart => ({ value: heart, weight: 1 })),
);
const SPECIAL_ALTERNATIVES: Record<RareHeart, Table<RareHeart>> = Object.fromEntries(
  GIFT_HEART_KINDS.map(heart => [
    heart,
    table<RareHeart>(`listener-special-heart-without-${heart}`, 'runtime',
      GIFT_HEART_KINDS.filter(candidate => candidate !== heart).map(value => ({ value, weight: 1 })),
    ),
  ]),
) as Record<RareHeart, Table<RareHeart>>;
export const SPECIAL_COUNT_TABLE = table<number>('listener-special-heart-count', 'runtime', [
  { value: 1, weight: 9 },
  { value: 2, weight: 1 },
]);
const GIFT_CONTEXT = { floor: 0 };

// The Trickster's trade (docs/design/built/presences/TRICKSTER.md): one red heart container for one practice of quality three. Four
// draws in five give an ordinary quality-three practice; the remaining draw prefers a quality-three health practice.
// If that category is empty, the reward still comes from the ordinary quality-three pool.
type TricksterKind = 'health' | 'practice';
export const TRICKSTER_DEAL_TABLE = table<TricksterKind>('trickster-deal', 'runtime', [
  { value: 'practice', weight: 4 },
  { value: 'health', weight: 1 },
]);
const QUALITY_THREE = GIVEN.filter(item => item.quality === 3);
const TRICKSTER_HEALTH = QUALITY_THREE.filter(isHealthPractice);
const TRICKSTER_PRACTICE = QUALITY_THREE.filter(item => !TRICKSTER_HEALTH.includes(item));
export const TRICKSTER_HEALTH_TABLE = table<(typeof ITEMS)[number]>('trickster-health-practice', 'runtime',
  (TRICKSTER_HEALTH.length ? TRICKSTER_HEALTH : TRICKSTER_PRACTICE).map(item => ({ value: item, weight: 1 })),
);
export const TRICKSTER_PRACTICE_TABLE = table<(typeof ITEMS)[number]>('trickster-practice', 'runtime',
  TRICKSTER_PRACTICE.map(item => ({ value: item, weight: 1 })),
);

// The Wanderer's gift (docs/design/not-built/presences/WANDERER.md, proposed pending the owner's ruling): a tier 1 gift.
// Three draws in four give a practice of quality one; one in four gives one special heart (an even draw of the five kinds).
type WandererKind = 'practice' | 'heart';
export const WANDERER_GIFT_TABLE = table<WandererKind>('wanderer-gift', 'runtime', [
  { value: 'practice', weight: 3 },
  { value: 'heart', weight: 1 },
]);
const QUALITY_ONE = GIVEN.filter(item => item.quality === 1);
export const WANDERER_PRACTICE_TABLE = table<(typeof ITEMS)[number]>('wanderer-practice', 'runtime',
  QUALITY_ONE.map(item => ({ value: item, weight: 1 })),
);
export const WANDERER_HEART_TABLE = table<RareHeart>('wanderer-heart', 'runtime',
  GIFT_HEART_KINDS.map(heart => ({ value: heart, weight: 1 })),
);

// The Child's gift (docs/design/built/presences/CHILD.md, proposed pending the owner's ruling): what it made from the
// player's blocks. Three draws in four give a practice of quality one; one in four gives one special heart (an even draw
// of the five kinds). The Listener's table is unchanged.
type ChildKind = 'practice' | 'heart';
export const CHILD_GIFT_TABLE = table<ChildKind>('child-gift', 'runtime', [
  { value: 'practice', weight: 3 },
  { value: 'heart', weight: 1 },
]);
export const CHILD_PRACTICE_TABLE = table<(typeof ITEMS)[number]>('child-practice', 'runtime',
  QUALITY_ONE.map(item => ({ value: item, weight: 1 })),
);
export const CHILD_HEART_TABLE = table<RareHeart>('child-heart', 'runtime',
  GIFT_HEART_KINDS.map(heart => ({ value: heart, weight: 1 })),
);

type TierTwoKind = 'practice' | 'heart';

// The Mender's gift (docs/design/built/presences/MENDER.md, proposed pending the owner's ruling): the tier 3 gift, mended
// from the part it was given. Three draws in four give a practice of quality three; one in four one special heart.
export const MENDER_GIFT_TABLE = table<TierTwoKind>('mender-gift', 'runtime', [
  { value: 'practice', weight: 3 },
  { value: 'heart', weight: 1 },
]);
export const MENDER_PRACTICE_TABLE = table<(typeof ITEMS)[number]>('mender-practice', 'runtime',
  QUALITY_THREE.map(item => ({ value: item, weight: 1 })),
);
export const MENDER_HEART_TABLE = table<RareHeart>('mender-heart', 'runtime',
  GIFT_HEART_KINDS.map(heart => ({ value: heart, weight: 1 })),
);

// The Elder's reward for a story heard to its end (docs/design/built/presences/ELDER.md, owner's ruling). One draw in two
// gives a practice, of quality tier 3 or 4 with an equal chance; the other gives two special hearts, each a draw of the
// existing special heart table (so the two may be of the same kind). The one table is here; the test checks its weights.
type ElderKind = 'practice' | 'hearts';
export const ELDER_GIFT_TABLE = table<ElderKind>('elder-gift', 'runtime', [
  { value: 'practice', weight: 1 },
  { value: 'hearts', weight: 1 },
]);
export const ELDER_TIER_TABLE = table<3 | 4>('elder-gift-tier', 'runtime', [
  { value: 3, weight: 1 },
  { value: 4, weight: 1 },
]);

export type ElderGift = { kind: 'item'; item: (typeof ITEMS)[number] } | { kind: 'hearts'; hearts: [RareHeart, RareHeart] };

/** The Elder's reward (ELDER_GIFT_TABLE): a practice of the drawn tier (ELDER_TIER_TABLE), or two special hearts. */
export function rollElderGift(rng: Rng): ElderGift {
  if (roll(ELDER_GIFT_TABLE, rng) === 'practice') {
    const tier = roll(ELDER_TIER_TABLE, rng);
    return { kind: 'item', item: rng.pick(GIVEN.filter(item => item.quality === tier)) };
  }
  return { kind: 'hearts', hearts: [roll(SPECIAL_HEART_TABLE, rng), roll(SPECIAL_HEART_TABLE, rng)] };
}

export const HEART_GIFT_TABLES: readonly Table<unknown>[] = [
  LISTENER_GIFT_TABLE,
  HEALTH_PRACTICE_TABLE,
  SPECIAL_HEART_TABLE,
  ...Object.values(SPECIAL_ALTERNATIVES),
  SPECIAL_COUNT_TABLE,
  CREATURE_GIFT_TABLE,
  TRICKSTER_DEAL_TABLE,
  TRICKSTER_HEALTH_TABLE,
  TRICKSTER_PRACTICE_TABLE,
  WANDERER_GIFT_TABLE,
  WANDERER_PRACTICE_TABLE,
  WANDERER_HEART_TABLE,
  CHILD_GIFT_TABLE,
  CHILD_PRACTICE_TABLE,
  CHILD_HEART_TABLE,
  MENDER_GIFT_TABLE,
  MENDER_PRACTICE_TABLE,
  MENDER_HEART_TABLE,
  ELDER_GIFT_TABLE,
  ELDER_TIER_TABLE,
];

function roll<T>(source: Table<T>, rng: Rng): T {
  const result = source.roll(rng, GIFT_CONTEXT);
  if (result === undefined) throw new Error(`Heart gift table "${source.name}" has no available result`);
  return result;
}

export function rollListenerGift(rng: Rng): HeartGift {
  const kind = roll(LISTENER_GIFT_TABLE, rng);
  if (kind === 'practice') return { kind, item: roll(HEALTH_PRACTICE_TABLE, rng) };
  if (kind === 'red') return { kind: 'hearts', hearts: ['red', 'red'] };

  const count = roll(SPECIAL_COUNT_TABLE, rng);
  const first = roll(SPECIAL_HEART_TABLE, rng);
  const hearts: HeartKind[] = [first];
  if (count === 2) hearts.push(roll(SPECIAL_ALTERNATIVES[first], rng));
  return { kind: 'hearts', hearts };
}

/** The practice the Trickster gives for a heart (TRICKSTER_DEAL_TABLE, then the practice pool of that outcome). */
export function rollTricksterPractice(rng: Rng): (typeof ITEMS)[number] {
  return roll(roll(TRICKSTER_DEAL_TABLE, rng) === 'health' ? TRICKSTER_HEALTH_TABLE : TRICKSTER_PRACTICE_TABLE, rng);
}

/** The Wanderer's gift (WANDERER_GIFT_TABLE): a practice of quality one, or one special heart. */
export function rollWandererGift(rng: Rng): { kind: 'item'; item: (typeof ITEMS)[number] } | { kind: 'heart'; heart: RareHeart } {
  if (roll(WANDERER_GIFT_TABLE, rng) === 'practice') return { kind: 'item', item: roll(WANDERER_PRACTICE_TABLE, rng) };
  return { kind: 'heart', heart: roll(WANDERER_HEART_TABLE, rng) };
}

/** The Child's gift (CHILD_GIFT_TABLE): a practice of quality one, or one special heart. */
export function rollChildGift(rng: Rng): { kind: 'item'; item: (typeof ITEMS)[number] } | { kind: 'heart'; heart: RareHeart } {
  if (roll(CHILD_GIFT_TABLE, rng) === 'practice') return { kind: 'item', item: roll(CHILD_PRACTICE_TABLE, rng) };
  return { kind: 'heart', heart: roll(CHILD_HEART_TABLE, rng) };
}

/** The Mender's gift (MENDER_GIFT_TABLE): a practice of quality three, or a special heart. */
export function rollMenderGift(rng: Rng): { kind: 'item'; item: (typeof ITEMS)[number] } | { kind: 'heart'; heart: RareHeart } {
  if (roll(MENDER_GIFT_TABLE, rng) === 'practice') return { kind: 'item', item: roll(MENDER_PRACTICE_TABLE, rng) };
  return { kind: 'heart', heart: roll(MENDER_HEART_TABLE, rng) };
}

export function rollCreatureGrowthHeart(rng: Rng): HeartKind | null {
  const result = roll(CREATURE_GIFT_TABLE, rng);
  return result === 'none' ? null : result;
}

export function claimCreatureGrowthGift(tags: Set<string>): boolean {
  if (tags.has('growth-gifted')) return false;
  tags.add('growth-gifted');
  return true;
}

/** The one consumable offered by each peaceful Roots/Tree species at full growth. */
export const IMAGINATION_GIFTS = {
  wonder: 'plain-tonic', rootling: 'bomb', mossling: 'meal-small', chirper: 'clear-infusion',
  delver: 'footing-tincture', bubbler: 'spring-tonic', ferryback: 'patient-draught',
  drifter: 'nimble-tincture', inkmite: 'lucid-tincture', cinderwalker: 'ember-tonic',
  huddler: 'meal-hearty', leafling: 'tender-tincture', 'star-mite': 'steadfast-tincture',
} as const;
export type ImaginationSpecies = keyof typeof IMAGINATION_GIFTS;
/** One seed selects the rate for that run; the subsequent gift/part draws are independent. */
export function imaginationGiftRate(seed: number): number {
  return 0.03 + ((seed >>> 0) % 40001) / 1000000;
}
