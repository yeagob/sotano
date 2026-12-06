// A free-standing chest may hold one potion or meal (issue #526): the pool is every potion and meal, and the chance is
// CHEST_FLASK, drawn from the chest's own fork so no other roll of the chest moves.

import { describe, expect, it } from 'vitest';
import { RunRandom } from '../src/core/rng';
import { CHEST_FLASK, CHEST_FLASK_POOL } from '../src/content/tables/chests';
import { POTIONS, POTION_IDS } from '../src/content/potions';
import { rollChestFlask } from '../src/game/chest-draws';

const ROLLS = 20000;

describe('chest potions and food (#526)', () => {
  it('the pool holds every potion, and every meal (food) among them', () => {
    const pool = new Set<string>(CHEST_FLASK_POOL);
    expect(pool.size).toBe(POTION_IDS.length);
    for (const id of POTION_IDS) expect(pool.has(id)).toBe(true);
    const meals = POTION_IDS.filter(id => POTIONS[id].meal === true);
    expect(meals.length).toBeGreaterThan(0);
    for (const id of meals) expect(pool.has(id)).toBe(true);
  });

  it('a seeded roll gives potions across the whole pool, and only from the pool', () => {
    const rr = new RunRandom(0xBEEF);
    const seen = new Set<string>();
    for (let i = 0; i < ROLLS; i++) {
      const id = rollChestFlask(rr.fork('chest', 'flask', i % 64, Math.floor(i / 64), 3));
      if (id) { expect(POTION_IDS).toContain(id); seen.add(id); }
    }
    expect(seen.size).toBe(POTION_IDS.length);
  });

  it('the chance is CHEST_FLASK (5%), within a bound over seeded rolls', () => {
    expect(CHEST_FLASK).toBeGreaterThan(0);
    expect(CHEST_FLASK).toBeLessThanOrEqual(0.1);
    const rr = new RunRandom(0xBEEF);
    let hits = 0;
    for (let i = 0; i < ROLLS; i++) {
      if (rollChestFlask(rr.fork('chest', 'flask', i % 128, Math.floor(i / 128), 7))) hits++;
    }
    const rate = hits / ROLLS;
    // 20000 rolls at 5%: a standard deviation of about 0.0015, so +/-0.01 is more than six deviations
    expect(Math.abs(rate - CHEST_FLASK)).toBeLessThan(0.01);
  });
});
