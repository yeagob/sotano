import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AIR, MAT, mat } from '../src/content/materials';
import { floorCrateChance, rollCrateReward } from '../src/content/tables/crates';
import { ITEM_BY_ID } from '../src/content/items';
import { StatSheet } from '../src/core/stats';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { RunRandom } from '../src/core/rng';
import { createBus } from '../src/game/events';
import { DebrisSystem } from '../src/physics/debris';
import { crateOpeningGeometry } from '../src/render/crate-opening';
import { meshChunk } from '../src/world/mesher';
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
    photoBlocks: [], runMastery: 15, startInputs: {}, stats: { get: () => 0 },
    chunks: { remeshNow: vi.fn(), material: new THREE.MeshBasicMaterial({ vertexColors:true }) }, debris: new DebrisSystem(32, (...p) => world.solid(...p), () => {}),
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

describe('opening a crate with positive intentions', () => {
  const hit = { x, y, z, nx: 0, ny: 0, nz: 1 };

  it.each(['positive', 'negative'] as const)('uses the same threshold, seeded rewards and final polarity (%s)', polarity => {
    for (let seed = 0; seed < 32; seed++) {
      const { g, world, particles } = rig(seed);
      const opens = vi.spyOn(particles, 'crateOpen'), shatters = vi.spyOn(particles, 'crateShatter');
      const rr = new RunRandom(seed);
      const reward = rollCrateReward(rr.stream('drops'), rr.fork('crate', 'flask', x, y, z), floorCrateChance(rr, 1), { floor: 1, luck: 0 });
      expect(g.intentHitsBlock(hit, 2, polarity)).toBe(false);
      expect(world.hp(x,y,z)).toBe(2);
      expect(opens).not.toHaveBeenCalled();
      expect(shatters).not.toHaveBeenCalled();
      expect(g.intentHitsBlock(hit, 2, polarity)).toBe(true);
      expect(world.get(x,y,z)).toBe(AIR);
      expect(opens).toHaveBeenCalledTimes(polarity === 'positive' ? 1 : 0);
      expect(shatters).toHaveBeenCalledTimes(polarity === 'negative' ? 1 : 0);
      expect(g.debris.count).toBe(0);
      const kind = reward.pickup ?? (reward.potion ? 'flask' : null);
      expect(g.pickups.add.mock.calls.map((c: unknown[]) => c[0])).toEqual(kind ? [kind] : []);
      expect(g.rng.streamState('drops')).toEqual(rr.streamState('drops'));
      expect(g.intentHitsBlock(hit, 2, polarity)).toBe(false);
      expect(g.rng.streamState('drops')).toEqual(rr.streamState('drops'));
      particles.dispose();
    }
  });

  it.each(['positive', 'negative'] as const)('mixed hits accumulate, and the final one gives the %s effect even on a copied crate', polarity => {
    const { g, world, particles } = rig(42, MAT.affirmedcrate);
    const opens = vi.spyOn(particles, 'crateOpen'), shatters = vi.spyOn(particles, 'crateShatter');
    const before = g.rng.streamState('drops');
    expect(g.intentHitsBlock(hit, 2, polarity === 'positive' ? 'negative' : 'positive')).toBe(false);
    expect(g.intentHitsBlock(hit, 2, polarity)).toBe(true);
    expect(world.get(x,y,z)).toBe(AIR);
    expect(g.pickups.add).not.toHaveBeenCalled();
    expect(g.rng.streamState('drops')).toEqual(before);
    expect(opens).toHaveBeenCalledTimes(polarity === 'positive' ? 1 : 0);
    expect(shatters).toHaveBeenCalledTimes(polarity === 'negative' ? 1 : 0);
    particles.dispose();
  });

  it.each([false,true])('does not trigger destructive neighbour chains when opening a crate (synergy=%s)', synergy => {
    const { g, world, particles } = rig(42, MAT.affirmedcrate);
    const stats = new StatSheet();
    world.set(x+1,y,z,MAT.crate);
    const damage = vi.fn();
    const host = { bus:g.bus, stats:()=>stats.all, message:()=>{}, materialAt:(a:number,b:number,c:number)=>world.get(a,b,c), damageBlock:damage } as unknown as HostApi;
    const inv = new Inventory(ITEM_BY_ID, [], stats, ()=>g.bus, ()=>host);
    inv.gain('habitstack');
    if (synergy) inv.gain('exposure');
    const opened = vi.fn();
    g.bus.on('blockBreak',{id:'verify-opening',fn:opened});
    expect(g.intentHitsBlock(hit,4,'positive')).toBe(true);
    g.bus.flush();
    expect(opened.mock.calls[0][0].opening).toBe(true);
    expect(damage).not.toHaveBeenCalled();
    world.set(x,y,z,MAT.affirmedcrate);
    expect(g.intentHitsBlock(hit,4,'negative')).toBe(true);
    g.bus.flush();
    expect(damage).toHaveBeenCalled();
    particles.dispose();
  });

  it('still mends ordinary damaged blocks and honors the sky ownership rule', () => {
    const { g, world, particles } = rig(42, MAT.stone);
    g.polarityHint = { mended: vi.fn() };
    g.damageBlock(x,y,z,4,'intent','intent');
    const damaged = world.hp(x,y,z);
    expect(g.intentHitsBlock(hit, 2, 'positive')).toBe(false);
    expect(world.hp(x,y,z)).toBeGreaterThan(damaged);
    world.set(x,y,z,MAT.crate);
    g.skyPositiveBlock = vi.fn(() => true);
    expect(g.intentHitsBlock(hit,2,'positive')).toBe(true);
    expect(world.hp(x,y,z)).toBe(4);
    expect(g.skyPositiveBlock).toHaveBeenCalledOnce();
    particles.dispose();
  });

  it('preserves the original voxel side vertices, UV, baked shade and material, hinges the lid and clears within the photo settle time', () => {
    const { g, world, particles, scene } = rig(42, MAT.affirmedcrate);
    const padded = new Uint8Array(27), elem = new Uint8Array(27);
    world.set(x+1,y-1,z+1,MAT.stone);
    world.setElem(x,y,z+1,2,7);
    for(let dz=-1;dz<=1;dz++) for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
      const i=dx+1+3*(dy+1+3*(dz+1));
      padded[i]=world.get(x+dx,y+dy,z+dz);
      elem[i]=world.elemAt(x+dx,y+dy,z+dz);
    }
    const original = meshChunk(padded,1,elem);
    const geo = crateOpeningGeometry(world,x,y,z,MAT.affirmedcrate);
    const pos = geo.body.getAttribute('position'), uv = geo.body.getAttribute('uv'), color = geo.body.getAttribute('color');
    for(let i=0;i<4;i++) {
      expect(pos.getX(i)).toBeCloseTo(original.positions[i*3]!-.5);
      expect(pos.getY(i)).toBeCloseTo(original.positions[i*3+1]!);
      expect(pos.getZ(i)).toBeCloseTo(original.positions[i*3+2]!-.5);
      expect([uv.getX(i),uv.getY(i)]).toEqual(Array.from(original.uvs.slice(i*2,i*2+2)));
      expect([color.getX(i),color.getY(i),color.getZ(i)]).toEqual(Array.from(original.colors.slice(i*3,i*3+3)));
    }
    geo.body.dispose();geo.lid.dispose();
    expect(g.intentHitsBlock(hit,4,'positive')).toBe(true);
    expect(g.breakFxEndsAt).toBeCloseTo(0.85);
    expect(particles.crateOpenings.list).toHaveLength(1);
    const o = particles.crateOpenings.list[0]!;
    expect(o.body.material).toBe(g.chunks.material);
    expect(o.lid.material).toBe(g.chunks.material);
    expect(scene.children).toHaveLength(3);
    particles.update(0.01);
    const angle = o.pivot.quaternion.angleTo(new THREE.Quaternion());
    particles.update(0.4);
    expect(o.pivot.quaternion.angleTo(new THREE.Quaternion())).toBeGreaterThan(angle + .5);
    expect(o.root.scale.x).toBe(1);
    particles.update(0.44);
    expect(particles.crateOpenings.list).toHaveLength(0);
    expect(scene.children).toHaveLength(2);
    particles.dispose();
  });

  it('keeps the opening under a solid overhead block within the original cell', () => {
    const {g,world,particles}=rig(42,MAT.affirmedcrate);
    world.set(x,y+1,z,MAT.stone);
    expect(g.intentHitsBlock(hit,4,'positive')).toBe(true);
    for(let i=0;i<50;i++) {
      particles.update(1/60);
      const o=particles.crateOpenings.list[0];
      if(o) {
        o.root.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(o.root,true);
        expect(box.max.y).toBeLessThan(y+1.003);
      }
    }
    particles.dispose();
  });

  it('immediately creates the existing reward at the mouth and ejects it with the chest trajectory, without a delayed roll or save gap', () => {
    let found = false;
    for(let seed=0;seed<32;seed++) {
      const {g,particles}=rig(seed);
      expect(g.intentHitsBlock(hit,4,'positive')).toBe(true);
      if(g.pickups.add.mock.calls.length) {
        found=true;
        const calls=g.pickups.add.mock.calls;
        expect(calls).toHaveLength(1);
        expect(calls[0][2]).toBeCloseTo(y+.6);
        expect(calls[0][6]).toBeCloseTo(.6);
        expect(g.ejectRewards).toHaveBeenLastCalledWith([{}],1.5/.68,6.5);
        expect(g.intentHitsBlock(hit,4,'positive')).toBe(false);
        expect(calls).toHaveLength(1);
      }
      particles.dispose();
    }
    expect(found).toBe(true);
  });
});
