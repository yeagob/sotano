import { describe, expect, it } from 'vitest';
import { chestFacing } from '../src/game/chest-facing';

describe('chest lock approach', () => {
  const wall = (...positions: string[]) => (x: number, y: number, z: number) => positions.includes(`${x},${y},${z}`);
  it('chooses a clear front even when it means the hinge is tight', () => {
    const f = chestFacing(0, 0, 0, wall('0,0,1', '1,0,0', '-1,0,0'), { x: .5, z: 8 });
    expect(f.angle).toBe(Math.PI); expect(f.tight).toBe(true);
  });
  it('looks toward the entrance when both front and hinge are clear', () => {
    expect(chestFacing(0, 0, 0, wall(), { x: 5, z: .5 }).angle).toBe(Math.PI / 2);
    expect(chestFacing(0, 0, 0, wall(), { x: .5, z: -5 }).angle).toBe(Math.PI);
  });
  it('requires headroom on the front and preserves safe fallback for enclosed chests', () => {
    const headBlocked = chestFacing(0, 0, 0, wall('0,1,1'), { x: .5, z: 8 });
    expect(headBlocked.angle).not.toBe(0);
    const enclosed = wall('0,0,1','1,0,0','0,0,-1','-1,0,0');
    expect(chestFacing(0,0,0,enclosed)).toEqual(chestFacing(0,0,0,enclosed));
    expect(chestFacing(0,0,0,enclosed).tight).toBe(true);
  });
});

import { AIR } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { Mountains } from '../src/world/mountains';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { SURFACE_Y } from '../src/world/floor';
import { WORLD_SIZE } from '../src/world/floor';

describe('real exterior plans', () => {
  it.each([0, 42, 0xbeef])('faces every clearable exterior lock into air, seed %s', seed => {
    const rng = new RunRandom(seed, 56);
    const terrain = new Mountains(rng.fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(rng), 56);
    const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    for (const plan of Object.values(terrain.biomes.outerLandmarks ?? {})) {
      if (!plan) continue;
      for (const c of plan.chests) {
        const y = SURFACE_Y + c.d, solid = (x: number, y: number, z: number) => terrain.base(x, y, z) !== AIR;
        const free = (dx: number, dz: number) => !solid(c.x + dx, y, c.z + dz) && !solid(c.x + dx, y + 1, c.z + dz);
        const facing = chestFacing(c.x, y, c.z, solid, { x: plan.entrance.x + .5, z: plan.entrance.z + .5 });
        const fx = Math.round(Math.sin(facing.angle)), fz = Math.round(Math.cos(facing.angle));
        if (directions.some(([dx,dz]) => free(dx,dz))) expect(free(fx, fz), c.id).toBe(true);
      }
    }
  });
});
