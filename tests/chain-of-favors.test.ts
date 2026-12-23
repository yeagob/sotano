import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { AIR, MAT, mat } from '../src/content/materials';
import { blockDamage } from '../src/core/damage';
import { Rng } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { choiceOffers, duplicateChoices, duplicatePractice, gainChosen, ItemPools } from '../src/items/pool';
import type { HostApi } from '../src/items/types';

type P = [number, number, number];
const key = (p: P) => p.join(',');
function setup() {
  const bus = createBus();
  const stats = new StatSheet();
  const world = new Map<string, number>();
  const hits: { p: P; raw: number; actual: number; source: string }[] = [];
  const host = {
    bus, stats: () => stats.all, message: () => {},
    materialAt: (...p: P) => world.get(key(p)) ?? AIR,
    damageBlock: (x: number, y: number, z: number, raw: number, kind: 'crush', source: string) => {
      const p: P = [x, y, z], material = world.get(key(p)) ?? AIR;
      hits.push({ p, raw, actual: blockDamage(raw, mat(material)), source });
      // Simulate a secondary break re-emitting exactly as the game does.
      if (blockDamage(raw, mat(material)) >= mat(material).hp) {
        world.delete(key(p));
        bus.emit('blockBreak', { x, y, z, material, kind, source, spawnDebris: false });
      }
      return true;
    },
  } as unknown as HostApi;
  const inv = new Inventory(ITEM_BY_ID, [], stats, () => bus, () => host);
  const emit = (material = MAT.brick, source = 'intent') =>
    bus.emit('blockBreak', { x: 0, y: 0, z: 0, material, kind: 'intent', source, spawnDebris: false });
  return { bus, world, hits, inv, emit };
}

describe('Chain of Favors', () => {
  it('hits 26 3D neighbors and the connected second layer once, across mixed materials', () => {
    const { bus, world, hits, inv, emit } = setup();
    inv.gain('habitstack');
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
      if (x || y || z) world.set(key([x,y,z]), (x+y+z) % 2 ? MAT.stone : MAT.brick);
    }
    emit(); bus.flush();
    expect(hits).toHaveLength(124);
    expect(new Set(hits.map(h => key(h.p))).size).toBe(124);
    for (const h of hits) {
      const distance = Math.max(...h.p.map(Math.abs));
      expect(h.actual).toBeCloseTo(mat(MAT.brick).hp * (distance === 1 ? .6 : .3));
      expect(h.source).toBe('chain');
    }
    expect(hits.some(h => key(h.p) === '1,1,1')).toBe(true);
    expect(hits.some(h => key(h.p) === '2,2,2')).toBe(true);
  });

  it('two copies produce one 90/60/30 wave, never duplicate hooks or a fourth layer', () => {
    const { bus, world, hits, inv, emit } = setup();
    inv.gain('habitstack'); inv.gain('habitstack');
    for (let x=1; x<=4; x++) world.set(key([x,0,0]), MAT.obsidian);
    emit(MAT.stone); bus.flush();
    expect(hits.map(h => h.p)).toEqual([[1,0,0],[2,0,0],[3,0,0]]);
    expect(hits.map(h => h.actual)).toEqual([9,6,3]);
  });

  it('does not cross air, does not recursively trigger, and ignores enemy breaks', () => {
    const { bus, world, hits, inv, emit } = setup();
    inv.gain('habitstack');
    world.set(key([1,0,0]), MAT.dirt);
    world.set(key([3,0,0]), MAT.dirt); // disconnected by one air cell
    emit(); bus.flush();
    expect(hits.map(h => h.p)).toEqual([[1,0,0]]);
    emit(MAT.brick, 'enemy:wolf'); bus.flush();
    emit(MAT.brick, 'explosion:enemy:wolf'); bus.flush();
    expect(hits).toHaveLength(1);
  });

  it('keeps the existing Total Expansion synergy as the explicit override', () => {
    // Synergy behavior is regression-tested by tests/items.test.ts with the actual inventory.
    expect(ITEM_BY_ID.get('habitstack')?.hooks?.[0].id).toBe('spread');
  });

  it('caps at two across choice, duplication and restored saves', () => {
    const { inv } = setup(), pools = new ItemPools(ITEMS);
    const def = ITEM_BY_ID.get('habitstack')!;
    expect(def.maxCopies).toBe(2);
    expect(gainChosen(inv,pools,def.id)).not.toBeNull();
    expect(duplicateChoices(inv)).toContain(def.id);
    expect(duplicatePractice(inv,def.id)).not.toBeNull();
    pools.syncCopyCapacity(def,inv.copyCount(def.id));
    expect(pools.isTaken(def.id)).toBe(true);
    expect(choiceOffers(ITEMS,inv,pools)).not.toContain(def.id);
    expect(duplicateChoices(inv)).not.toContain(def.id);
    expect(duplicatePractice(inv,def.id)).toBeNull();
    expect(inv.gain(def.id)).toBeNull();
    inv.restore([def.id, def.id, def.id]);
    expect(inv.copyCount(def.id)).toBe(2);
    pools.reconcileHeld(inv.items.map(i => i.def));
    expect(pools.drawAmong([def.id],new Rng(1))).toBeUndefined();
  });
});
