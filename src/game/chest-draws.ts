// What a chest gives when it is opened, and what a pedestal offers, as pure draws (docs/architecture/RNG.md §7). The
// game hands in the stream or fork to draw from and the practice draw of its pool, so the same code runs in the game
// and in the tests that check that floors 1 to 3 draw the same at every mastery level.

import type { Rng } from '../core/rng';
import { CHEST_CONTENTS, CHEST_FLASK, CHEST_FLASK_DRINKS, CHEST_FLASK_FOOD, CHEST_FLASK_MEALS, CHEST_FLASK_PER_KEY_WITHOUT_PRACTICE, CHEST_RARE } from '../content/tables/chests';
import { EXTRA_PRACTICE_BAND } from '../content/tables/roots-mastery';
import type { PotionId } from '../content/potions';
import type { ItemDef } from '../items/types';
import type { PickupKind } from './events';

/** One thing a chest gives: a pickup kind, a practice (`def`) of the pool, or a potion or meal (`potion`). */
export interface ChestPiece { readonly type: PickupKind | 'item' | 'flask'; readonly def: ItemDef | null; readonly potion?: PotionId }

/**
 * The potion or meal a free-standing chest may hold on top of its contents (issue #526). Pass a fork of its own: this
 * draws in that fork only, so the rolls of the contents never move. Null for most chests (CHEST_FLASK).
 */
export function chestFlaskChance(keys: number, hasPractice: boolean): number {
  return hasPractice ? CHEST_FLASK : CHEST_FLASK + CHEST_FLASK_PER_KEY_WITHOUT_PRACTICE * keys;
}

/** A single additional keyed reward lane: practice or blood, never both or an extra flask. */
export function rollChestKeyBonus(rng: Rng, keys: number, hasPractice: boolean, hasFlask: boolean): 'practice' | 'blood' | null {
  const k = Math.max(0, Math.min(3, keys));
  if (!k || hasFlask) return null;
  const roll = rng.next();
  if (!hasPractice && roll < 0.05 * k) return 'practice';
  if (roll < (hasPractice ? 0.05 : 0.10) * k) return 'blood';
  return null;
}

/**
 * The flask of a chest: null for most, else a potion (nine in ten) or a meal (one in ten at the base chance; issue #610).
 * A potion is drawn by its tier's weight (issue #398); a meal is drawn uniformly.
 */
export function rollChestFlask(rng: Rng, keys: number, hasPractice: boolean): PotionId | null {
  if (!rng.chance(chestFlaskChance(keys, hasPractice))) { return null; }
  if (rng.chance(CHEST_FLASK_FOOD)) return CHEST_FLASK_MEALS[rng.int(0, CHEST_FLASK_MEALS.length - 1)];
  return CHEST_FLASK_DRINKS.roll(rng, { floor: 0 }) ?? null;
}

export interface ChestRoll {
  /** The floor the chest is on (its contents table reads it). */
  readonly floor: number;
  readonly luck: number;
  /** A free chest of the Roots (REWARDS §5): the draws it gives, inclusive. Absent: one to three, as any chest. */
  readonly draws?: { readonly min: number; readonly max: number };
  /** One practice from the pool, in `band` when the chest is the Roots'. Returns null when the pool gives nothing. */
  readonly practice: (rng: Rng, band?: readonly [number, number]) => ItemDef | null;
}

/**
 * The contents of one opened chest. Draw order: the number of draws, then each draw's kind (a practice at most once, a
 * rare extra practice only if none came). A Roots chest's practices are drawn in the gentle band (★ to ★★★).
 */
export function rollChestContents(rng: Rng, o: ChestRoll): ChestPiece[] {
  const out: ChestPiece[] = [];
  const n = o.draws ? rng.int(o.draws.min, o.draws.max) : 1 + (rng.chance(0.4) ? 1 : 0) + (rng.chance(0.15) ? 1 : 0);
  const band = o.draws ? [EXTRA_PRACTICE_BAND.min, EXTRA_PRACTICE_BAND.max] as const : undefined;
  let practice = false;
  for (let i = 0; i < n; i++) {
    const what = CHEST_CONTENTS.roll(rng, { floor: o.floor, luck: o.luck }) ?? 'key';
    const def = what === 'item' && !practice ? o.practice(rng, band) : null;
    if (def) { practice = true; out.push({ type: 'item', def }); }
    else out.push({ type: what === 'item' ? 'key' : what, def: null });
  }
  if (!practice && rng.chance(CHEST_RARE)) {
    const def = o.practice(rng, band);
    if (def) out.push({ type: 'item', def });
  }
  return out;
}

/**
 * A pedestal's offer: its reserved item, unless the player already holds it, then a fresh draw (`redraw`). Returns the
 * item id to show, or null when the pedestal has none.
 */
export function offerPedestal(reserved: string | null, held: (id: string) => boolean, redraw: () => string): string | null {
  if (reserved && held(reserved)) return redraw();
  return reserved;
}
