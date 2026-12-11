// Chests (docs/design/built/chests/CHESTS.md): how many keys one costs (decided at carve time, so a seed
// always gives the same locks) and what a free-standing one holds (rolled when opened).

import { table } from '../../core/tables';
import type { PickupKind } from '../../game/events';
import { CHEST_TIER_WEIGHT, DRINK_IDS, MEAL_IDS, POTIONS, type PotionId } from '../potions';

/** Keys a chest asks for. Some open for free; deeper floors ask for more (and spend them all). */
export const CHEST_LOCK = table<number>('chest-lock', 'structure', [
  { value: 0, weight: 5 },
  { value: 1, weight: 5 },
  { value: 2, weight: 2, minFloor: 2 },
  { value: 3, weight: 1, minFloor: 5 },
]);

/** What a free-standing chest holds: one to three rolls of this table. */
export const CHEST_RARE = 0.06;

export const CHEST_CONTENTS = table<PickupKind | 'item'>('chest', 'runtime', [
  { value: 'key', weight: 3, luck: 0.2 },
  { value: 'bomb', weight: 3, luck: 0.2 },
  { value: 'heart', weight: 3, luck: 0.2 },
  { value: 'item', weight: 1, luck: 0.5 },
]);

/**
 * Chance a free-standing chest also holds one potion or meal, drawn from its own fork so no other roll of the chest
 * moves. Issue #526. Issue #610: of that flask, 9 percent of chests hold a potion and 1 percent food.
 */
export const CHEST_FLASK = 0.10;
export const CHEST_FLASK_PER_KEY_WITHOUT_PRACTICE = 0.05;
/** The share of a chest's flask that is food (a meal): a tenth, so 1 percent of chests at the base chance. */
export const CHEST_FLASK_FOOD = 0.1;
/** The potions a chest may hold: every drink, no meal. */
export const CHEST_FLASK_POTIONS: readonly PotionId[] = DRINK_IDS;
/** The meals a chest may hold: food only. */
export const CHEST_FLASK_MEALS: readonly PotionId[] = MEAL_IDS;
/** The drink a chest's flask is, weighted by tier (issue #398): tier 1 weighs 6, tier 2 3, tier 3 1. */
export const CHEST_FLASK_DRINKS = table<PotionId>('chest-flask', 'runtime', DRINK_IDS.map(id => ({ value: id, weight: CHEST_TIER_WEIGHT[POTIONS[id].tier] })));

/** Share of a floor's treasure and vault practices that sit inside a chest instead of in the open. */
export const ITEM_IN_CHEST = 0.6;
/** Chance a normal room holds a free-standing chest. */
export const ROOM_CHEST = 0.4;
