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
  const emit = (material = MAT.brick, source = 'intent', face: {x:number;y:number;z:number} | null = {x:0,y:0,z:1}) =>
    bus.emit('blockBreak', { x: 0, y: 0, z: 0, material, kind: 'intent', source, spawnDebris: false, face: face ?? undefined });
  return { bus, world, hits, inv, emit };
}

describe('Chain of Favors', () => {
  const faces = [
    {x:1,y:0,z:0}, {x:-1,y:0,z:0}, {x:0,y:1,z:0}, {x:0,y:-1,z:0},
    {x:0,y:0,z:1}, {x:0,y:0,z:-1},
  ];
  for (const copies of [1, 2]) for (const face of faces) {
    it(`hits only a ${2*copies+1}×${2*copies+1} square in the impact plane ${JSON.stringify(face)}`, () => {
      const { bus, world, hits, inv, emit } = setup();
      for (let i=0;i<copies;i++) inv.gain('habitstack');
      for (let x=-3;x<=3;x++) for (let y=-3;y<=3;y++) for (let z=-3;z<=3;z++) {
        if (x || y || z) world.set(key([x,y,z]), (x+y+z) % 2 ? MAT.stone : MAT.brick);
      }
      emit(MAT.brick,'intent',face); bus.flush();
      expect(hits).toHaveLength((2*copies+1)**2 - 1);
      expect(new Set(hits.map(h => key(h.p))).size).toBe(hits.length);
      for (const h of hits) {
        expect(Math.abs(h.p[0]*face.x+h.p[1]*face.y+h.p[2]*face.z)).toBe(0);
        const distance = Math.max(...h.p.map(Math.abs));
        expect(distance).toBeLessThanOrEqual(copies);
        const ratio = copies===1 ? .6 : distance===1 ? .9 : .6;
        expect(h.actual).toBeCloseTo(mat(MAT.brick).hp * ratio);
        expect(h.source).toBe('chain');
      }
    });
  }

  it('skips air and protected blocks, never chains secondary breaks, ignores enemy or invalid-face breaks', () => {
    const { bus, world, hits, inv, emit } = setup();
    inv.gain('habitstack'); inv.gain('habitstack');
    world.set(key([1,0,0]), MAT.dirt);
    world.set(key([2,0,0]), MAT.dirt);
    world.set(key([3,0,0]), MAT.dirt);
    world.set(key([0,0,1]), MAT.dirt);
    world.set(key([0,1,0]), MAT.bedrock);
    emit(MAT.brick); bus.flush();
    expect(hits.map(h => h.p)).toEqual([[1,0,0],[2,0,0]]);
    expect(world.has(key([3,0,0]))).toBe(true);
    expect(world.has(key([0,0,1]))).toBe(true);
    expect(world.has(key([0,1,0]))).toBe(true);
    emit(MAT.brick, 'enemy:wolf'); bus.flush();
    emit(MAT.brick, 'explosion:enemy:wolf'); bus.flush();
    emit(MAT.brick, 'explosion:volatile', null); bus.flush();
    emit(MAT.brick, 'intent', {x:1,y:1,z:0}); bus.flush();
    expect(hits).toHaveLength(2);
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
