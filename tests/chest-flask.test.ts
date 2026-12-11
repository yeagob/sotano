import { describe, expect, it } from 'vitest';
import { RunRandom } from '../src/core/rng';
import { CHEST_FLASK_FOOD, CHEST_FLASK_MEALS, CHEST_FLASK_POTIONS } from '../src/content/tables/chests';
import { POTIONS, POTION_IDS } from '../src/content/potions';
import { chestFlaskChance, rollChestKeyBonus, rollChestFlask } from '../src/game/chest-draws';

const ROLLS = 20000;
const SIM_ROLLS = 100000;

describe('chest potions and food (#526, #610)', () => {
  it('splits the pools: drinks and meals, together the whole list', () => {
    expect(new Set([...CHEST_FLASK_POTIONS, ...CHEST_FLASK_MEALS])).toEqual(new Set(POTION_IDS));
    expect(CHEST_FLASK_POTIONS.every(id => POTIONS[id].meal !== true)).toBe(true);
    expect(CHEST_FLASK_MEALS.length).toBeGreaterThan(0);
    expect(CHEST_FLASK_MEALS.every(id => POTIONS[id].meal === true)).toBe(true);
    const rr = new RunRandom(0xBEEF);
    const seen = new Set<string>();
    for (let i = 0; i < ROLLS; i++) {
      const id = rollChestFlask(rr.fork('chest', 'flask', i % 64, Math.floor(i / 64), 3), 0, false);
      if (id) { seen.add(id); }
    }
    expect(seen).toEqual(new Set(POTION_IDS));
  });

  it('gives a potion 9 percent and a meal 1 percent of chests (100000 rolls)', () => {
    expect(CHEST_FLASK_FOOD).toBeCloseTo(0.1, 12);
    const rr = new RunRandom(0xBEEF);
    const stream = rr.stream('drops');
    let potions = 0, meals = 0;
    for (let i = 0; i < SIM_ROLLS; i++) {
      const id = rollChestFlask(stream, 0, true);
      if (!id) { continue; }
      if (POTIONS[id].meal) { meals++; } else { potions++; }
    }
    const potionRate = potions / SIM_ROLLS;
    const mealRate = meals / SIM_ROLLS;
    // Measured on the fixed seed; the binomial standard deviation is 0.0009 for potions and 0.0003 for meals.
    console.log(`chest sim: potion ${(potionRate * 100).toFixed(3)}%, meal ${(mealRate * 100).toFixed(3)}%`);
    expect(Math.abs(potionRate - 0.09)).toBeLessThan(0.0045);
    expect(Math.abs(mealRate - 0.01)).toBeLessThan(0.0015);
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
  it.each([[0, 0], [1, 0.05], [2, 0.10], [3, 0.15]])('bounded %i-key bonus lane for practice or blood', (keys, rate) => {
    const rr = new RunRandom(0x918);
    let practice = 0, blood = 0;
    for (let i = 0; i < ROLLS; i++) {
      const bonus = rollChestKeyBonus(rr.fork('chest', 'key-bonus', i, keys), keys, false, false);
      practice += Number(bonus === 'practice'); blood += Number(bonus === 'blood');
      expect(rollChestKeyBonus(rr.fork('chest', 'locked', i), keys, false, true)).toBeNull();
      expect(rollChestKeyBonus(rr.fork('chest', 'practice', i), keys, true, false)).not.toBe('practice');
    }
    expect(Math.abs(practice / ROLLS - rate)).toBeLessThan(0.012);
    expect(Math.abs(blood / ROLLS - rate)).toBeLessThan(0.012);
  });

});
