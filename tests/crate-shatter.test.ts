import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AIR, MAT, mat } from '../src/content/materials';
import { floorCrateChance, rollCrateReward } from '../src/content/tables/crates';
import { RunRandom } from '../src/core/rng';
import { createBus } from '../src/game/events';
import { DebrisSystem } from '../src/physics/debris';
import { Particles } from '../src/render/particles';
import { floorY, LAST_FLOOR } from '../src/world/floor';
import { VoxelWorld } from '../src/world/world';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, sfxWorld: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Game } = await import('../src/game/game')); } finally { vi.unstubAllGlobals(); }
}, 60_000);

const x = 5, y = floorY(1) + 1, z = 5;
function rig(seed: number, material = MAT.crate) {
  const world = new VoxelWorld(16, 192, 16);
  world.set(x, y, z, material);
  const scene = new THREE.Scene();
  const particles = new Particles(scene);
  const g = Object.assign(Object.create(Game.prototype), {
    world, dw: world, realm: 'dungeon', bus: createBus(), rng: new RunRandom(seed), room: 1,
    runMastery: 15, startInputs: {}, stats: { get: () => 0 },
    chunks: { remeshNow: vi.fn() }, debris: new DebrisSystem(32, (...p) => world.solid(...p), () => {}),
    particles, breakFx: 0, breakSfx: 0, breakFxEndsAt: 0, time: 0,
    digFall: vi.fn(), tunnels: { dig: vi.fn() }, maxDepth: LAST_FLOOR,
    pickups: { add: vi.fn(() => ({})) }, ejectRewards: vi.fn(), ejectReward: vi.fn(),
  });
  return { g, world, particles, scene };
}

describe('crate destruction in the shared game pipeline', () => {
  it('matches the existing seeded reward and advances the same stream once, never leaves a loose crate', () => {
    let loot = 0, empty = 0;
    for (let seed = 0; seed < 32; seed++) {
      const { g, world, particles } = rig(seed);
      const rr = new RunRandom(seed);
      const expected = rollCrateReward(rr.stream('drops'), rr.fork('crate', 'flask', x, y, z), floorCrateChance(rr, 1), { floor: 1, luck: 0 });
      const breakEvent = vi.fn(), lootEvent = vi.fn();
      g.bus.on('blockBreak', { id: 'check-break', fn: breakEvent });
      g.bus.on('blockLoot', { id: 'check-loot', fn: lootEvent });
      expect(g.damageBlock(x, y, z, 2, 'intent', 'intent')).toBe(false);
      expect(g.damageBlock(x, y, z, 2, 'intent', 'intent')).toBe(true);
      expect(world.get(x, y, z)).toBe(AIR);
      expect(g.debris.count).toBe(0);
      expect(breakEvent).toHaveBeenCalledTimes(1);
      expect(breakEvent.mock.calls[0][0].spawnDebris).toBe(false);
      expect(lootEvent).toHaveBeenCalledTimes(1);
      const kind = expected.pickup ?? (expected.potion ? 'flask' : null);
      expect(g.pickups.add.mock.calls.map((c: unknown[]) => c[0])).toEqual(kind ? [kind] : []);
      if (kind) loot++; else empty++;
      expect(g.rng.streamState('drops')).toEqual(rr.streamState('drops'));
      expect(g.breakBlock(x, y, z, 'intent', 'repeat')).toBe(false);
      expect(lootEvent).toHaveBeenCalledTimes(1);
      particles.dispose();
    }
    expect(loot).toBeGreaterThan(0);
    expect(empty).toBeGreaterThan(0);
  });

  it.each([MAT.crate, MAT.affirmedcrate])('never spawns recoverable material %i, even if a hook requests debris', material => {
    const { g, world, particles } = rig(42, material);
    const shatter = vi.spyOn(particles, 'crateShatter');
    g.bus.on('blockBreak', { id: 'request-debris', fn: (e: { spawnDebris: boolean }) => { e.spawnDebris = true; } });
    expect(g.damageBlock(x, y, z, 999, 'explosion', 'explosion:bomb')).toBe(true);
    expect(world.get(x, y, z)).toBe(AIR);
    expect(g.debris.count).toBe(0);
    expect(shatter).toHaveBeenCalledOnce();
    if (material === MAT.affirmedcrate) expect(g.pickups.add).not.toHaveBeenCalled();
    particles.dispose();
  });

  it('preserves ordinary block debris, burning crates leave no loot, and cancellation keeps a crate', () => {
    const { g, world, particles } = rig(3, MAT.stone);
    expect(g.damageBlock(x, y, z, 999, 'melee', 'irimi')).toBe(true);
    expect(g.debris.count).toBe(1);
    expect(g.debris.material[0]).toBe(MAT.stone);
    world.set(x, y, z, MAT.crate);
    expect(g.breakBlock(x, y, z, 'fire', 'fire', false)).toBe(true);
    expect(g.debris.count).toBe(1);
    expect(g.pickups.add).not.toHaveBeenCalled();
    world.set(x, y, z, MAT.crate);
    g.bus.on('blockBreak', { id: 'cancel', fn: (e: { cancelled: boolean }) => { e.cancelled = true; } });
    expect(g.damageBlock(x, y, z, 999, 'crush', 'head')).toBe(false);
    expect(world.get(x, y, z)).toBe(MAT.crate);
    particles.dispose();
  });
});

it('draws elongated wood fragments in the existing particle batch and clears them within 0.75 seconds', () => {
  const scene = new THREE.Scene(), particles = new Particles(scene);
  const life = particles.crateShatter(0, 0, 0, mat(MAT.crate).colors);
  particles.update(0.1);
  const mesh = scene.children[0] as THREE.InstancedMesh;
  expect(scene.children).toHaveLength(2);
  expect(mesh.count).toBe(20);
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
  mesh.getMatrixAt(0, matrix);
  matrix.decompose(position, rotation, scale);
  expect(scale.z / scale.x).toBeGreaterThan(3);
  particles.update(life);
  expect(mesh.count).toBe(0);
  particles.dispose();
});
