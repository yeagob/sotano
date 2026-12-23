import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { validateItem } from '../src/items/validate';

const ID = 'forgiveness';
function liveInventory() {
  const stats = new StatSheet();
  const bus = createBus();
  const inv = new Inventory(ITEM_BY_ID, SYNERGIES, stats, () => bus, () => ({} as HostApi));
  return { inv, stats, bus };
}

describe('Forgive', () => {
  it('is a tier 4 Heart/emotion practice with no old contact hook', () => {
    const item = ITEM_BY_ID.get(ID)!;
    expect(validateItem(item)).toEqual([]);
    expect(item.quality).toBe(4);
    expect(item.tags).toEqual(['heart', 'emotion']);
    expect(item.hooks).toBeUndefined();
  });

  it('adds percentages rather than compounding them and grants one slot per copy', () => {
    const { inv, stats } = liveInventory();
    for (const [i, factor] of [1.14, 1.21, 1.28, 1.35, 1.42].entries()) {
      expect(inv.gain(ID)).not.toBeNull();
      for (const key of ['damage', 'fireRate', 'shotSpeed', 'range', 'size', 'mining', 'moveSpeed',
        'jump', 'reach', 'kick', 'throw', 'maxHearts', 'invuln', 'bombRadius', 'bombDamage', 'breath'] as const) {
        expect(stats.get(key), key).toBeCloseTo(BASE_STATS[key] * factor, 8);
      }
      expect(stats.get('carry')).toBe(BASE_STATS.carry + i + 1);
      if (i === 0) expect(Math.floor(stats.get('maxHearts'))).toBe(BASE_STATS.maxHearts);
    }
    expect(inv.statsWithoutPractice(ID)).toEqual(BASE_STATS);
  });

  it('does not make a penalty worse or grant an unowned ability', () => {
    const { inv, stats } = liveInventory();
    stats.add({ stat: 'luck', layer: 'add', value: -2, source: 'test' });
    stats.add({ stat: 'run', layer: 'add', value: 1, source: 'test' });
    stats.add({ stat: 'airJumps', layer: 'add', value: 3, source: 'test' });
    stats.add({ stat: 'crush', layer: 'add', value: 20, source: 'test' });
    inv.gain(ID);
    expect(stats.get('luck')).toBe(-2);
    expect(stats.get('gravity')).toBe(BASE_STATS.gravity);
    expect(stats.get('headbutt')).toBe(-1);
    expect(stats.get('airJumps')).toBe(3);
    expect(stats.get('wallJumps')).toBe(0);
    expect(stats.get('dash')).toBe(0);
    expect(stats.get('run')).toBe(1);
    expect(stats.get('lavaWalk')).toBe(0);
    expect(stats.get('magnet')).toBe(0);
    expect(stats.get('crush')).toBeCloseTo(22.8);
  });

  it('rebuilds the first-copy bonus after a loss or save, and still respects shared caps', () => {
    const { inv, stats } = liveInventory();
    for (let i = 0; i < 10; i++) inv.gain(ID);
    expect(stats.get('carry')).toBe(9);
    expect(stats.get('moveSpeed')).toBeCloseTo(1.77);
    const first = inv.items[0].uid;
    expect(inv.loseCopy(first)).toBe(true);
    expect(stats.get('moveSpeed')).toBeCloseTo(1.70);
    const save = inv.serialize();
    inv.restore(save);
    expect(stats.get('moveSpeed')).toBeCloseTo(1.70);
    expect(stats.get('carry')).toBe(9);
    expect(inv.copyCount(ID)).toBe(9);
  });
});
