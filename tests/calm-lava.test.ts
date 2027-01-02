import { describe, expect, it } from 'vitest';
import { EL_LAVA, EL_WATER, SOURCE, elemKind, elemLevel, isFalling } from '../src/content/elements';
import { AIR, MAT } from '../src/content/materials';
import { lavaPools, poolToWater } from '../src/world/calm-lava';
import { ElementSim } from '../src/world/elements';
import { VoxelWorld } from '../src/world/world';

const room = { x0: 4, y0: 6, z0: 4, w: 12, d: 10, height: 6 };

function arena() {
  const w = new VoxelWorld(24, 16, 24);
  for (let z = 1; z < 20; z++) for (let x = 1; x < 20; x++) for (let y = 1; y < 6; y++) w.set(x, y, z, MAT.stone);
  const lava = (x: number, y: number, z: number, level = SOURCE, falling = false) => { w.set(x, y, z, AIR); w.setElem(x, y, z, EL_LAVA, level, falling); };
  return { w, lava };
}

describe('The lava of an allied boss\'s room (#1469)', () => {
  it('lists each pool of the room apart, at every depth, and leaves the lava of other rooms', () => {
    const { w, lava } = arena();
    for (const x of [5, 6]) for (const y of [4, 5]) lava(x, y, 5);
    lava(12, 5, 10);
    lava(18, 5, 10);
    expect(lavaPools(w, room).map(p => p.length)).toEqual([4, 1]);
    expect(lavaPools(w, room, x => x < 10).map(p => p.length)).toEqual([4]);
  });

  it('takes lava that flowed out of the room, but no source outside it', () => {
    const { w, lava } = arena();
    lava(4, 5, 6);
    lava(3, 5, 6, 5);
    lava(2, 5, 6);
    expect(lavaPools(w, room)).toEqual([[[4, 5, 6], [3, 5, 6]]]);
  });

  it('turns a pool whole, keeps each level, and settles with no stone or obsidian', () => {
    const { w, lava } = arena();
    for (let x = 5; x < 9; x++) for (let z = 5; z < 8; z++) for (const y of [4, 5]) lava(x, y, z);
    lava(9, 5, 5, 4, true);
    const sim = new ElementSim(w, { seed: 1, blocked: (x, y, z) => w.solid(x, y, z), ignite: () => false, burnOut: () => false, react: (_x, _y, _z, _r, result) => result, fx: () => {} });
    const [pool] = lavaPools(w, room);
    const turned = poolToWater(w, pool);
    expect(turned).toHaveLength(25);
    expect(elemLevel(w.elemAt(9, 5, 5))).toBe(4);
    expect(isFalling(w.elemAt(9, 5, 5))).toBe(true);
    for (const [x, y, z] of turned) sim.wakeAround(x, y, z);
    for (let i = 0; i < 100; i++) sim.step();
    for (let x = 5; x < 9; x++) for (let z = 5; z < 8; z++) for (const y of [4, 5]) {
      expect(elemKind(w.elemAt(x, y, z))).toBe(EL_WATER);
      expect(w.get(x, y, z)).toBe(AIR);
    }
    expect(lavaPools(w, room)).toEqual([]);
    expect(poolToWater(w, pool)).toEqual([]);
  });
});
