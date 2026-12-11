import { expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { templeSeal } from '../src/render/temple-seal';
import { VoxelWorld } from '../src/world/world';

it('drops inlay tile by tile and leaves rebuilt blocks unmarked, including after reload', () => {
  const room = { id: 1, x0: 0, y0: 2, z0: 0, w: 43, d: 25, height: 8, open: new Uint8Array(43 * 25).fill(1) };
  const makeWorld = () => {
    const world = new VoxelWorld(43, 12, 25);
    for (let z = 0; z < 25; z++) for (let x = 0; x < 43; x++) world.set(x, 1, z, MAT.palestone);
    world.enableLog();
    return world;
  };
  const world = makeWorld(), seal = templeSeal(room, world);
  const initial = seal.mesh.geometry.drawRange.count;
  expect(initial).toBeGreaterThan(0);
  world.set(21, 1, 12, AIR);
  seal.refresh();
  expect(seal.mesh.geometry.drawRange.count).toBe(initial - 6);
  world.set(21, 1, 12, MAT.palestone);
  seal.refresh();
  expect(seal.mesh.geometry.drawRange.count).toBe(initial - 6);
  const restored = makeWorld();
  restored.applyLog(world.loggedCells());
  expect(templeSeal(room, restored).mesh.geometry.drawRange.count).toBe(initial - 6);
});
