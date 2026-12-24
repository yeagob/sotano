import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID } from '../src/content/items';
import { AIR, MAT } from '../src/content/materials';
import { SYNERGIES } from '../src/content/synergies';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';

// Total Expansion (synergy id `flooding`): breaking or healing a block reaches the same-material blocks that share a
// face with it. No diagonals, no other materials, no second layer. The break side is the rule that already shipped;
// the heal side is its mirror.

type P = [number, number, number];
const key = (p: P) => p.join(',');

function scene(items: string[]) {
  const bus = createBus();
  const stats = new StatSheet();
  const world = new Map<string, number>();
  const damaged = new Map<string, boolean>();
  const shattered: { p: P; source: string }[] = [];
  const mended: { p: P; source: string }[] = [];
  const host = {
    bus, stats: () => stats.all, message: () => {},
    materialAt: (...p: P) => world.get(key(p)) ?? AIR,
    // A 999 hit shatters the block and reports the break as the game does (`source` is kept).
    damageBlock: (x: number, y: number, z: number, raw: number, kind: 'crush', source: string) => {
      const p: P = [x, y, z], material = world.get(key(p)) ?? AIR;
      if (material === AIR) return false;
      shattered.push({ p, source });
      if (raw >= 999) {
        world.delete(key(p));
        damaged.delete(key(p));
        bus.emit('blockBreak', { x, y, z, material, kind, source, spawnDebris: false });
      }
      return true;
    },
    // Like Game.repairBlock: only a damaged block answers, and it reports the mend to `blockRepair`.
    repairBlock: (x: number, y: number, z: number, amount: number, source: string) => {
      const p: P = [x, y, z], material = world.get(key(p)) ?? AIR;
      if (material === AIR || !damaged.has(key(p))) return false;
      damaged.delete(key(p));
      mended.push({ p, source });
      bus.emit('blockRepair', { x, y, z, material, amount, source });
      return true;
    },
  } as unknown as HostApi;
  const inv = new Inventory(ITEM_BY_ID, SYNERGIES, stats, () => bus, () => host);
  for (const id of items) inv.gain(id);
  return { bus, world, damaged, shattered, mended, inv };
}

/** A stone origin at 0,0,0 with the cells every case compares against. */
function place(world: Map<string, number>, damaged: Map<string, boolean>) {
  world.set(key([0, 0, 0]), MAT.stone);
  world.set(key([1, 0, 0]), MAT.stone); damaged.set(key([1, 0, 0]), true);   // a damaged stone on a face: affected
  world.set(key([1, 1, 0]), MAT.stone); damaged.set(key([1, 1, 0]), true);   // a damaged stone on a diagonal: not affected
  world.set(key([0, -1, 0]), MAT.dirt); damaged.set(key([0, -1, 0]), true);  // adjacent earth: not affected
  world.set(key([2, 0, 0]), MAT.stone); damaged.set(key([2, 0, 0]), true);   // a second stone layer: not affected
}

describe('Total Expansion: break', () => {
  it.each(['intent', 'explosion:volatile'])('shatters only the face-sharing stone when the origin breaks by %s', source => {
    const { bus, world, damaged, shattered } = scene(['exposure', 'habitstack']);
    place(world, damaged);
    world.set('0,0,1', MAT.stone);
    bus.emit('blockBreak', { x: 0, y: 0, z: 0, material: MAT.stone, kind: 'intent', source, spawnDebris: false, face: {x:0,y:0,z:1} });
    bus.flush();
    expect(shattered.map(h => key(h.p))).toEqual(['1,0,0']);
    expect(shattered[0].source).toBe('chain');
    expect(world.has(key([1, 0, 0]))).toBe(false);
    expect(world.has(key([1, 1, 0]))).toBe(true);
    expect(world.has(key([0, -1, 0]))).toBe(true);
    expect(world.has(key([2, 0, 0]))).toBe(true);
    expect(world.has('0,0,1')).toBe(true);
  });
  it('does not spread a directionless explosion into another plane', () => {
    const {bus,world,damaged,shattered}=scene(['exposure','habitstack']);
    place(world,damaged);
    bus.emit('blockBreak',{x:0,y:0,z:0,material:MAT.stone,kind:'explosion',source:'explosion:volatile',spawnDebris:false});
    bus.flush();
    expect(shattered).toEqual([]);
  });
});

describe('Total Expansion: heal', () => {
  it('mends only the damaged face-sharing stone when the origin is healed', () => {
    const { bus, world, damaged, mended } = scene(['exposure', 'habitstack']);
    place(world, damaged);
    bus.emit('blockRepair', { x: 0, y: 0, z: 0, material: MAT.stone, amount: 2, source: 'intent' });
    bus.flush();
    expect(mended.map(h => key(h.p))).toEqual(['1,0,0']);
    expect(mended[0].source).toBe('chain');
    expect(damaged.has(key([1, 0, 0]))).toBe(false);
    expect(damaged.has(key([1, 1, 0]))).toBe(true);   // diagonal: still damaged
    expect(damaged.has(key([0, -1, 0]))).toBe(true);  // adjacent earth: still damaged
    expect(damaged.has(key([2, 0, 0]))).toBe(true);   // second layer: still damaged
  });

  it('heals nothing extra without the synergy (the same heal, Exposure alone)', () => {
    const { bus, world, damaged, mended } = scene(['exposure']);
    place(world, damaged);
    bus.emit('blockRepair', { x: 0, y: 0, z: 0, material: MAT.stone, amount: 2, source: 'intent' });
    bus.flush();
    expect(mended).toEqual([]);
    expect(damaged.has(key([1, 0, 0]))).toBe(true);
  });
});
