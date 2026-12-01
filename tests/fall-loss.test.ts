import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/content/items';
import { Rng } from '../src/core/rng';
import { fallLoss, pickFallLoss } from '../src/items/fall-loss';
import { ItemPools } from '../src/items/pool';

describe('fallLoss', () => {
  it('takes half of the units, rounded up', () => {
    expect([0, 1, 2, 3, 4, 7].map(fallLoss)).toEqual([0, 1, 1, 2, 2, 4]);
  });
});

describe('pickFallLoss', () => {
  const units = Array.from({ length: 9 }, (_, i) => `u${i}`);

  it('picks fallLoss of the units, each one once, all from the list', () => {
    const taken = pickFallLoss(units, new Rng(11));
    expect(taken.length).toBe(fallLoss(units.length));
    expect(new Set(taken).size).toBe(taken.length);
    for (const u of taken) expect(units).toContain(u);
  });

  it('is the same for the same rng, and changes with another', () => {
    expect(pickFallLoss(units, new Rng(4))).toEqual(pickFallLoss(units, new Rng(4)));
    const seen = new Set(Array.from({ length: 20 }, (_, s) => pickFallLoss(units, new Rng(s + 1)).join(',')));
    expect(seen.size).toBeGreaterThan(1);
  });

  it('takes nothing from nothing', () => {
    expect(pickFallLoss([] as string[], new Rng(1))).toEqual([]);
  });
});

describe('ItemPools.giveBack', () => {
  it('puts a taken item back into the pool', () => {
    const pools = new ItemPools(ITEMS);
    const before = pools.size('treasure');
    const id = pools.drawRuntime('treasure', new Rng(3));
    expect(pools.isTaken(id)).toBe(true);
    expect(pools.size('treasure')).toBe(before - 1);
    pools.giveBack(id);
    expect(pools.isTaken(id)).toBe(false);
    expect(pools.size('treasure')).toBe(before);
  });

  it('frees a reserved item: its pedestal no longer keeps it, and it can be drawn again', () => {
    const pools = new ItemPools(ITEMS);
    pools.reserve([{ key: 'room-1', pool: 'treasure' }], new Rng(5));
    const id = pools.reservedFor('room-1')!;
    const reservedSize = pools.size('treasure');
    pools.giveBack(id);
    expect(pools.reservedFor('room-1')).toBeUndefined();
    expect(pools.size('treasure')).toBeGreaterThan(reservedSize);
  });
});
