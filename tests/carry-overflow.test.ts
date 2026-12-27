import { describe, expect, it } from 'vitest';
import { Player } from '../src/entities/player';
import { ITEM_BY_ID } from '../src/content/items';
import { computeStats } from '../src/core/stats';

describe('capacity reductions', () => {
  it('consumerism removes one slot and keeps its other penalties, without stacking', () => {
    const def = ITEM_BY_ID.get('consumerism')!;
    expect(def.stackable).toBe(false);
    const mods = (def.stats ?? []).map(m => ({...m, source: def.id}));
    const stats = computeStats(mods);
    expect(stats.carry).toBe(1);
    expect(stats.reach).toBeCloseTo(4 * 0.85);
    expect(stats.throw).toBeCloseTo(0.85);
  });
  it('drops the excess from the back of the queue, keeps the active item and retains charge', () => {
    const p = new Player();
    p.gain(1); p.gain(2, 1); p.gain(3, 2); p.select(0);
    const out: [unknown, number][] = [];
    expect(p.releaseOverflow(1, (item, charge) => { out.push([item, charge]); return true; })).toBe(2);
    expect(out).toEqual([[2,1],[3,2]]);
    expect(p.hand).toEqual([1]);
    expect(p.activeIndex).toBe(0);
  });
  it('retries later rather than deleting an item when a drop is unavailable', () => {
    const p = new Player(); p.gain(1); p.gain(2, 2);
    expect(p.releaseOverflow(1, () => false)).toBe(0);
    expect(p.hand).toEqual([1,2]);
    expect(p.chargeAt(1)).toBe(2);
    const out: unknown[] = [];
    expect(p.releaseOverflow(1, item => { out.push(item); return true; })).toBe(1);
    expect(out).toEqual([1]);
  });
});
