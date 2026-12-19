import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { VoxelWorld } from '../src/world/world';

const make = () => new Mountains(new RunRandom(42).fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, SURFACE_Y, WORLD_SIZE);

describe('outer streaming invalidation', () => {
  it('only invalidates the streamed range when a column extends downward, keeping every edit revision', () => {
    const m = make(), x = WORLD_SIZE.sx + 80, z = WORLD_SIZE.sz + 80;
    const y = m.groundAt(x, z) - 2;
    const world = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    world.terrain = m;
    const before = world.outerVersion(), edits = m.editVersion;
    m.except(x, y, z, AIR);
    expect(world.outerVersion()).toBe(before + 1);
    expect(m.editVersion).toBe(edits + 1);
    const keys = m.chunksNear(x, z, 80).map(k => k.join(','));
    for (let n = 0; n < 80; n++) m.except(x, y, z, n % 2 ? AIR : MAT.sand, true);
    expect(world.outerVersion()).toBe(before + 1);
    expect(m.editVersion).toBe(edits + 81);
    expect(m.chunksNear(x, z, 80).map(k => k.join(','))).toEqual(keys);
    m.except(x, y - 16, z, AIR);
    expect(world.outerVersion()).toBe(before + 2);
    expect(m.chunksNear(x, z, 80).length).toBeGreaterThan(keys.length);
  });
  it('invalidates for imported new/deeper ranges but not another edit in the same range', () => {
    const m = make(), x = WORLD_SIZE.sx + 80, z = WORLD_SIZE.sz + 80;
    const y = m.groundAt(x, z) - 2;
    m.except(x, y, z, AIR);
    const saved = m.exportEdits();
    const restored = make();
    expect(restored.importEdits(saved)).toBe(saved.length);
    expect(restored.outerRangeVersion).toBeGreaterThan(0);
    expect(restored.chunksNear(x, z, 80)).toEqual(m.chunksNear(x, z, 80));
    const version = restored.outerRangeVersion;
    restored.importEdits(saved);
    expect(restored.outerRangeVersion).toBe(version);
    expect(restored.editVersion).toBe(saved.length * 2);
  });
});
