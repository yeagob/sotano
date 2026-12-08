import { expect, it } from 'vitest';
import { DRINK_IDS, MEAL_IDS, POTION_IDS } from '../src/content/potions';
import { rollCrate, rollCrateReward } from '../src/content/tables/crates';
import { RunRandom } from '../src/core/rng';

it.each([0.02, 0.05, 0.1, 0.3, 0.75])('gives 5%% flasks without moving the drops stream (original total %f)', chance => {
  const count = 30000;
  const seed = 0xC0FFEE;
  const run = new RunRandom(seed);
  const old = new RunRandom(seed).stream('drops');
  const current = run.stream('drops');
  const ctx = { floor: 3, luck: 1.5 };
  let flasks = 0, pickups = 0;
  for (let i = 0; i < count; i++) {
    const expected = rollCrate(old, chance, ctx);
    const reward = rollCrateReward(current, run.fork('crate', 'flask', i % 128, 24, Math.floor(i / 128)), chance, ctx);
    if (reward.potion) {
      expect(POTION_IDS).toContain(reward.potion);
      expect(reward.pickup).toBeNull();
      flasks++;
    } else if (reward.pickup) {
      if (reward.pickup !== expected) { throw new Error('ordinary crate pickup moved'); }
      pickups++;
    }
  }
  expect(current.state()).toEqual(old.state());
  expect(Math.abs(flasks / count - 0.05)).toBeLessThan(0.008);
  expect(Math.abs((flasks + pickups) / count - Math.max(0.05, chance))).toBeLessThan(0.012);
  if (chance <= 0.05) { expect(pickups).toBe(0); }
});

it.each([0.02, 0.1, 0.3])('splits a crate\'s flask 4 food to 1 potion (100000 breaks, original total %f)', chance => {
  const count = 100000;
  const run = new RunRandom(0xC0FFEE);
  const ordinary = run.stream('drops');
  const ctx = { floor: 3, luck: 1 };
  let food = 0, potion = 0;
  for (let i = 0; i < count; i++) {
    const reward = rollCrateReward(ordinary, run.fork('crate', 'flask', i % 128, 40, Math.floor(i / 128)), chance, ctx);
    if (reward.potion) {
      if (MEAL_IDS.includes(reward.potion)) { food++; } else { expect(DRINK_IDS).toContain(reward.potion); potion++; }
    }
  }
  const foodRate = food / count, potionRate = potion / count;
  // Measured on the fixed seed; the binomial standard deviation is 0.00062 for food and 0.00031 for potions.
  console.log(`crate sim (chance ${chance}): food ${(foodRate * 100).toFixed(3)}%, potion ${(potionRate * 100).toFixed(3)}%`);
  expect(Math.abs(foodRate - 0.04)).toBeLessThan(0.003);
  expect(Math.abs(potionRate - 0.01)).toBeLessThan(0.0015);
});
