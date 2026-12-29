// Stacking by default (docs/design/not-built/practices/STACKING-DEFAULT.md, issue #342): a practice is stackable
// unless it is marked `stackable: false`; a copy adds one step; multipliers above 1 add their increments and below 1
// compound; every stat has a cap, also after a final layer; a save with plain ids still loads.

import { describe, expect, it, vi } from 'vitest';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { BASE_STATS, STAT_LIMITS, StatSheet, computeStats, type StatName } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { choiceOffers, duplicateChoices, duplicatePractice, gainChosen, isDuplicable, ItemPools } from '../src/items/pool';
import { defineItem, isStackable, type HostApi, type ItemDef, type SynergyDef } from '../src/items/types';

const T = { quality: 0 as const, icon: { rows: [], palette: {} }, effect: 'test', inspiredBy: 'test' };
const practice = (id: string, extra: Partial<ItemDef> = {}): ItemDef =>
  defineItem({ id, name: id, description: '', pools: { treasure: 1 }, color: 0, ...T, ...extra });

const STAT_NAMES = Object.keys(STAT_LIMITS) as StatName[];

function setup(catalog: readonly ItemDef[] = ITEMS, synergies: readonly SynergyDef[] = SYNERGIES) {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn), heal: () => {}, collect: () => true,
    damagePlayer: () => {}, rng: () => new Rng(1), message: () => {}, toast: () => {}, consumeCopy: () => {},
  } as unknown as HostApi;
  const inv = new Inventory(new Map(catalog.map(i => [i.id, i])), synergies, stats, () => bus, () => api);
  return { inv, stats };
}

describe('the default', () => {
  it('a practice is stackable unless it says false', () => {
    expect(isStackable({})).toBe(true);
    expect(isStackable({ stackable: true })).toBe(true);
    expect(isStackable({ stackable: false })).toBe(false);
  });
});

describe('the pool rule', () => {
  it('a stackable practice stays in the pools after it is gained, and is never removed there', () => {
    const stack = practice('stack-a');
    const pools = new ItemPools([stack]);
    const remove = vi.spyOn(pools, 'remove');
    pools.gained(stack);
    expect(remove).not.toHaveBeenCalled();
    expect(pools.isTaken('stack-a')).toBe(false);
    expect(pools.size('treasure')).toBe(1);
    expect(pools.drawRuntime('treasure', new Rng(4))).toBe('stack-a');
  });

  it('a non-stackable practice leaves the pools once it is gained, as every practice did before', () => {
    const single = practice('single-b', { stackable: false });
    const pools = new ItemPools([practice('stack-a'), single]);
    const remove = vi.spyOn(pools, 'remove');
    pools.gained(single);
    expect(remove).toHaveBeenCalledWith('single-b');
    expect(pools.isTaken('single-b')).toBe(true);
    expect(pools.size('treasure')).toBe(1);
    expect(pools.drawRuntime('treasure', new Rng(4))).toBe('stack-a');
  });

  it('a saved run whose stackable practice was taken is put back in the pools on restore', () => {
    const stack = practice('stack-a');
    const single = practice('single-b', { stackable: false });
    const pools = new ItemPools([stack, single]);
    pools.importState({ taken: ['stack-a'], reserved: [], reservedIds: [] });
    pools.reconcileHeld([stack, single]);
    expect(pools.isTaken('stack-a')).toBe(false);
    expect(pools.isTaken('single-b')).toBe(true);
  });
});

it.each(['affirmation', 'balasana', 'art-of-nourishment', 'irimi'])('keeps %s unique through inventory grants, treasure draws, duplication and restore', id => {
  const item = ITEM_BY_ID.get(id)!;
  const fallback = practice('fallback');
  const { inv } = setup([item, fallback], []);
  const pools = new ItemPools([item, fallback]);
  expect(isStackable(item)).toBe(false);
  expect(inv.gain(item.id)).not.toBeNull();
  pools.gained(item);
  expect(pools.isTaken(item.id)).toBe(true);
  expect(pools.drawRuntime('treasure', new Rng(4))).toBe(fallback.id);
  expect(isDuplicable(item)).toBe(false);
  expect(duplicateChoices(inv)).toEqual([]);
  expect(duplicatePractice(inv, item.id)).toBeNull();
  expect(inv.gain(item.id)).toBeNull();
  inv.restore([item.id, item.id]);
  expect(inv.items.map(i => i.def.id)).toEqual([item.id]);
});

it('cannot draw or duplicate Irimi when it is already held, even with no untaken pool entries', () => {
  const irimi = ITEM_BY_ID.get('irimi')!;
  const fallback = practice('fallback');
  const { inv, stats } = setup([irimi, fallback], []);
  const pools = new ItemPools([irimi, fallback]);
  expect(choiceOffers([irimi], inv, pools, 4)).toEqual(['irimi']);
  expect(gainChosen(inv, pools, irimi.id)).not.toBeNull();
  expect(stats.get('dash')).toBe(1);
  expect(choiceOffers([irimi], inv, pools, 4)).toEqual([]);
  expect(gainChosen(inv, pools, irimi.id)).toBeNull();
  pools.remove(fallback.id);
  expect(pools.drawRuntime('treasure', new Rng(0))).toBe(fallback.id);
  expect(pools.drawRoots(new Rng(0), undefined, new Set())).toBe(fallback.id);
  expect(pools.drawAmong([irimi.id], new Rng(0))).toBeUndefined();
  expect(pools.drawFrom('treasure', new Rng(0))).toBeUndefined();
  expect(pools.drawAgain('treasure', new Rng(0), fallback.id)).toBeNull();
  expect(inv.statsWithCopies(irimi.id, 2)).toBeNull();
  inv.restore([irimi.id, fallback.id, irimi.id, irimi.id], true);
  pools.reconcileHeld(inv.items.map(i => i.def));
  expect(inv.serialize()).toEqual([irimi.id, fallback.id]);
  expect(stats.get('dash')).toBe(1);
  expect(pools.isTaken(irimi.id)).toBe(true);
  expect(duplicateChoices(inv)).not.toContain(irimi.id);
  expect(duplicatePractice(inv, irimi.id)).toBeNull();
});

describe('copies and multipliers', () => {
  const double = practice('double-fire', { stats: [{ stat: 'fireRate', layer: 'mul', value: 2 }] });
  const seventy = practice('cost-damage', { stats: [{ stat: 'damage', layer: 'mul', value: 0.7 }] });
  const plus = practice('plus-reach', { stats: [{ stat: 'reach', layer: 'add', value: 1 }] });

  it('two copies of a ×2 practice give ×3, and three give ×4', () => {
    const { inv, stats } = setup([double]);
    inv.gain('double-fire');
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 2, 9);
    inv.gain('double-fire');
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 3, 9);
    inv.gain('double-fire');
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 4, 9);
  });

  it('two copies of a ×0.7 practice compound to ×0.49', () => {
    const { inv, stats } = setup([seventy]);
    inv.gain('cost-damage');
    inv.gain('cost-damage');
    expect(stats.all.damage).toBeCloseTo(BASE_STATS.damage * 0.49, 9);
  });

  it('add modifiers sum: two copies of +1 reach give +2', () => {
    const { inv, stats } = setup([plus]);
    inv.gain('plus-reach');
    inv.gain('plus-reach');
    expect(stats.all.reach).toBeCloseTo(BASE_STATS.reach + 2, 9);
  });

  it('two different practices of ×2 still multiply (the rule is per practice)', () => {
    const other = practice('other-fire', { stats: [{ stat: 'fireRate', layer: 'mul', value: 2 }] });
    const { inv, stats } = setup([double, other]);
    inv.gain('double-fire');
    inv.gain('other-fire');
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 4, 9);
  });

  it('losing a copy takes its step back out', () => {
    const { inv, stats } = setup([double]);
    inv.gain('double-fire');
    inv.gain('double-fire');
    inv.lose('double-fire');
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 2, 9);
  });
});

describe('caps', () => {
  it('every stat has bounds, and every base value is inside them', () => {
    expect(STAT_NAMES.slice().sort()).toEqual((Object.keys(BASE_STATS) as StatName[]).slice().sort());
    for (const name of STAT_NAMES) {
      const [lo, hi] = STAT_LIMITS[name];
      expect(BASE_STATS[name], name).toBeGreaterThanOrEqual(lo);
      expect(BASE_STATS[name], name).toBeLessThanOrEqual(hi);
    }
  });

  it('luck and reach have the caps the spec names', () => {
    expect(STAT_LIMITS.luck).toEqual([-10, 30]);
    expect(STAT_LIMITS.reach).toEqual([1, 24]);
  });

  it.each(STAT_NAMES)('%s respects its bounds or keeps a finite unbounded value, including final', name => {
    const [lo, hi] = STAT_LIMITS[name];
    const add = (value: number) => computeStats([{ stat: name, layer: 'add', value, source: 'test' }])[name];
    const final = (value: number) => computeStats([{ stat: name, layer: 'final', value, source: 'test' }])[name];
    expect(add(1e6)).toBe(Math.min(hi, BASE_STATS[name] + 1e6));
    expect(add(-1e6)).toBe(lo);
    expect(final(1e6)).toBe(Math.min(hi, 1e6));
    expect(final(-1e6)).toBe(lo);
  });

  it('every practice held three times stays finite and inside its caps', () => {
    for (const item of ITEMS) {
      const { inv, stats } = setup();
      inv.restore([item.id, item.id, item.id]);
      for (const name of STAT_NAMES) {
        const v = stats.all[name];
        const [lo, hi] = STAT_LIMITS[name];
        expect(Number.isFinite(v), `${item.id} ${name}`).toBe(true);
        expect(v, `${item.id} ${name}`).toBeGreaterThanOrEqual(lo);
        expect(v, `${item.id} ${name}`).toBeLessThanOrEqual(hi);
      }
    }
  });
});

describe('saves', () => {
  it('an old save with plain ids loads, and a copy gained after it stacks', () => {
    const double = practice('double-fire', { stats: [{ stat: 'fireRate', layer: 'mul', value: 2 }] });
    const { inv, stats } = setup([double]);
    inv.restore(['double-fire']);
    expect(inv.items.map(i => [i.def.id, i.stacks])).toEqual([['double-fire', 0]]);
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 2, 9);
    inv.gain('double-fire');
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 3, 9);
  });

  it('a save of plain ids from the real catalogue restores every practice', () => {
    const { inv } = setup();
    const ids = ITEMS.slice(0, 5).map(i => i.id);
    inv.restore(ids);
    expect(inv.items.map(i => i.def.id)).toEqual(ids);
  });
});
