// Potion tiers (issue #398): every potion has a tier of 1, 2 or 3 (1 common, 2 uncommon, 3 rare). The chest and crate
// draws weigh a potion by its tier: chests 6, 3 and 1; crates 3 and 1, and tier 3 never drops from a crate.

import { describe, expect, it } from 'vitest';
import { CHEST_FLASK_DRINKS } from '../src/content/tables/chests';
import { CRATE_FLASK_DRINKS } from '../src/content/tables/crates';
import { CHEST_TIER_WEIGHT, CRATE_TIER_WEIGHT, POTION_IDS, POTIONS, type PotionId } from '../src/content/potions';
import { Rng } from '../src/core/rng';

describe('potion tiers', () => {
  it('every potion has a tier that is 1, 2 or 3', () => {
    for (const id of POTION_IDS) {
      expect([1, 2, 3], id).toContain(POTIONS[id].tier);
    }
  });

  it('the Starlight Draught is tier 2, Rebirth and Echo are tier 3', () => {
    expect(POTIONS['starlight-draught'].tier).toBe(2);
    expect(POTIONS['rebirth-draught'].tier).toBe(3);
    expect(POTIONS['echo-draught'].tier).toBe(3);
  });

  it('chest weights are 6, 3 and 1 for tiers 1, 2 and 3', () => {
    expect(CHEST_TIER_WEIGHT).toEqual({ 1: 6, 2: 3, 3: 1 });
    const weights = new Map(CHEST_FLASK_DRINKS.weights({ floor: 0 }).map(e => [e.value, e.w]));
    for (const id of CHEST_FLASK_DRINKS.entries.map(e => e.value) as PotionId[]) {
      expect(weights.get(id), id).toBe(CHEST_TIER_WEIGHT[POTIONS[id].tier]);
    }
  });

  it('crates never drop a tier 3 potion; tier 1 weighs 3 and tier 2 weighs 1', () => {
    expect(CRATE_TIER_WEIGHT).toEqual({ 1: 3, 2: 1, 3: 0 });
    const dropped = new Set(CRATE_FLASK_DRINKS.weights({ floor: 0 }).map(e => e.value));
    for (const id of POTION_IDS) {
      if (POTIONS[id].meal) continue;
      if (POTIONS[id].tier === 3) expect(dropped.has(id), id).toBe(false);
      else expect(dropped.has(id), id).toBe(true);
    }
  });

  it('a crate roll never gives a tier 3 potion', () => {
    const rng = new Rng(7);
    for (let i = 0; i < 2000; i++) {
      const id = CRATE_FLASK_DRINKS.roll(rng, { floor: 0 });
      expect(id === undefined || POTIONS[id].tier !== 3, String(id)).toBe(true);
    }
  });
});
