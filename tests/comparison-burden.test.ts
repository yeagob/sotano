import { expect, it } from 'vitest';
import { ENEMIES } from '../src/content/enemies';
import { StatSheet, BASE_STATS } from '../src/core/stats';
import { COMPARISON_GROUPS, updateComparison } from '../src/game/comparison-burden';

it('assigns each ordinary projection exactly one stat', () => {
  expect(Object.values(COMPARISON_GROUPS).flat().sort()).toEqual(ENEMIES.map(e => e.id).sort());
});
it('tracks active hostile projections only, caps crowds and removes effects when a room changes', () => {
  const stats = new StatSheet();
  const foe = { def: 'doubt', room: 2, alive: true, hidden: false, spawning: 0, faction: 'projection' as const };
  updateComparison(stats, 2, [foe, { ...foe, room: 1 }, { ...foe, spawning: 1 }, { ...foe, hidden: true }, { ...foe, def: 'mountain-goat' }]);
  expect(stats.get('fireRate')).toBeCloseTo(BASE_STATS.fireRate * 0.96);
  updateComparison(stats, 2, [foe, foe, { ...foe, def: 'paralysis' }]);
  expect(stats.get('fireRate')).toBeCloseTo(BASE_STATS.fireRate * 0.96 ** 2);
  expect(stats.get('moveSpeed')).toBeCloseTo(0.96);
  updateComparison(stats, 2, [{ ...foe, alive: false }, { ...foe, faction: 'self' }]);
  expect(stats.all).toEqual(BASE_STATS);
  updateComparison(stats, 2, Array(20).fill(foe));
  expect(stats.get('fireRate')).toBeCloseTo(BASE_STATS.fireRate * 0.8);
  updateComparison(stats, 3, [foe]);
  expect(stats.all).toEqual(BASE_STATS);
});
