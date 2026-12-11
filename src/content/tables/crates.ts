// Crates (issue #6): a broken crate sometimes gives back one key, heart or small bomb. Most crates
// still give nothing, so a drop stays a reward. The chance is set per floor (issue #48): each floor
// draws its own chance from the run's seed, between a third of CRATE_DROP and CRATE_DROP. The roll
// itself runs on the runtime `drops` stream, so it never changes the level's structure.

import { table } from '../../core/tables';
import type { Rng, RunRandom } from '../../core/rng';
import type { PickupKind } from '../../game/events';
import { CRATE_TIER_WEIGHT, DRINK_IDS, MEAL_IDS, POTIONS, type PotionId } from '../potions';

/** The top of the range: the chance a crate on the least lucky floor of a seed gives anything. */
export const CRATE_DROP = 0.3;
/** The bottom of the range: a third of CRATE_DROP. */
export const CRATE_DROP_MIN = CRATE_DROP / 3;
/** The chance a broken crate gives a potion or meal, in total (food and potions together). */
export const CRATE_FLASK = 0.05;
/** The share of a crate's flask that is food: 4 food to 1 potion, so 4 percent of breaks are food and 1 percent potions (issue #610). */
export const CRATE_FLASK_FOOD = 0.8;
/** The drink a crate's flask is, weighted by tier (issue #398): tier 1 weighs 3, tier 2 1, and tier 3 never drops here. */
export const CRATE_FLASK_DRINKS = table<PotionId>('crate-flask', 'runtime', DRINK_IDS.map(id => ({ value: id, weight: CRATE_TIER_WEIGHT[POTIONS[id].tier] })));

export const CRATE_CONTENTS = table<PickupKind>('crate', 'runtime', [
  { value: 'key', weight: 3, luck: 0.2 },
  { value: 'heart', weight: 3, luck: 0.2 },
  { value: 'bomb', weight: 2, luck: 0.2 },
]);

/**
 * The chance a crate on `floor` gives anything: uniform in [CRATE_DROP_MIN, CRATE_DROP], drawn from
 * the floor's own fork of the run's seed (`fork('floor', k, 'crate')`). Pure in (seed, floor): the
 * same seed gives the same chance, and drawing it never moves another stream. Surface crates (above
 * floor 0) use floor 0's chance, as they count as depth 0.
 */
export function floorCrateChance(rr: RunRandom, floor: number): number {
  const u = rr.fork('floor', floor, 'crate').next();
  return CRATE_DROP_MIN + (CRATE_DROP - CRATE_DROP_MIN) * u;
}

/**
 * The chance a crate broken in `band` (`bandOf`: 0 is floor 0, `SURFACE` the surface) gives anything. Only floor 0
 * reads the Roots' mastery factor, capped at `cap` (REWARDS §3); every other band, the surface included, keeps `base`.
 */
export function crateChanceInBand(base: number, band: number, factor: number, cap: number): number {
  return band === 0 ? Math.min(cap, base * factor) : base;
}

/** The drop of one broken crate: nothing (most of the time) or one pickup. `chance` is the floor's. */
export function rollCrate(rng: Rng, chance: number, ctx: { floor: number; luck?: number }): PickupKind | null {
  if (!rng.chance(chance)) return null;
  return CRATE_CONTENTS.roll(rng, ctx) ?? null;
}

/**
 * Rolls the original stream before substituting a flask, keeping its state and the crate's total odds. The flask
 * draws only on its own fork: first whether it replaces the drop, then food or potion (CRATE_FLASK_FOOD), then which one.
 */
export function rollCrateReward(ordinary: Rng, flask: Rng, chance: number, ctx: { floor: number; luck?: number }): { pickup: PickupKind | null; potion: PotionId | null } {
  const pickup = rollCrate(ordinary, chance, ctx);
  const substitute = pickup
    ? Math.min(1, CRATE_FLASK / chance)
    : Math.max(0, (CRATE_FLASK - chance) / (1 - chance));
  if (substitute > 0 && flask.chance(substitute)) {
    if (flask.chance(CRATE_FLASK_FOOD)) return { pickup: null, potion: flask.pick(MEAL_IDS) };
    return { pickup: null, potion: CRATE_FLASK_DRINKS.roll(flask, { floor: 0 }) ?? null };
  }
  return { pickup, potion: null };
}
