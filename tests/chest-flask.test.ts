import { describe, expect, it } from 'vitest';
import { RunRandom } from '../src/core/rng';
import { CHEST_FLASK_POOL } from '../src/content/tables/chests';
import { POTIONS, POTION_IDS } from '../src/content/potions';
import { chestFlaskChance, rollChestFlask } from '../src/game/chest-draws';

const ROLLS = 20000;

describe('chest potions and food (#526)', () => {
  it('uses the full potion and meal pool', () => {
    expect(new Set(CHEST_FLASK_POOL)).toEqual(new Set(POTION_IDS));
    expect(POTION_IDS.some(id => POTIONS[id].meal === true)).toBe(true);
    const rr = new RunRandom(0xBEEF);
    const seen = new Set<string>();
    for (let i = 0; i < ROLLS; i++) {
      const id = rollChestFlask(rr.fork('chest', 'flask', i % 64, Math.floor(i / 64), 3), 0, false);
      if (id) { seen.add(id); }
    }
    expect(seen).toEqual(new Set(POTION_IDS));
  });

  it.each([[0, 0.1], [1, 0.15], [2, 0.2], [3, 0.25]])('applies the %i-key bonus only if no practice dropped', (keys, rate) => {
    expect(chestFlaskChance(keys, false)).toBeCloseTo(rate, 12);
    expect(chestFlaskChance(keys, true)).toBe(0.1);
    const rr = new RunRandom(0xBEEF);
    let noPractice = 0, withPractice = 0;
    for (let i = 0; i < ROLLS; i++) {
      const fork = () => rr.fork('chest', 'flask', i % 128, Math.floor(i / 128), 7);
      if (rollChestFlask(fork(), keys, false)) { noPractice++; }
      if (rollChestFlask(fork(), keys, true)) { withPractice++; }
    }
    expect(Math.abs(noPractice / ROLLS - rate)).toBeLessThan(0.012);
    expect(Math.abs(withPractice / ROLLS - 0.1)).toBeLessThan(0.012);
  });
});
