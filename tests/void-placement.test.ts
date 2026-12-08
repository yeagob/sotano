// A block broken from the Outer Void's formula ground can be placed back where the player aims (issue: a
// block stayed in the hand after its break). The void lies outside the world's stored array, so placement
// must ask the world whether it stores the cell (`inside`, or `breakable` where it digs), not only whether
// the cell is inside the array. The world here is the real VoxelWorld with the real Mountains terrain.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { createBus } from '../src/game/events';
import { RunRandom } from '../src/core/rng';
import { seedFx } from '../src/core/fx';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { EDGE_R, Mountains } from '../src/world/mountains';
import { VoxelWorld } from '../src/world/world';
import { DebrisSystem } from '../src/physics/debris';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 240000);

const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const make = (seed: number) => new Mountains(new RunRandom(seed).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
const at = (a: number, r: number): [number, number] => [Math.round(CX + Math.cos(a) * r), Math.round(CZ + Math.sin(a) * r)];

/** A player stands on the Void's ground, holding `hand`, and looks by `pitch` (negative: down at the ground). */
function standOnVoid(hand: Carried[], pitch: number) {
  seedFx(7);
  const terrain = make(0xBEEF);
  const world = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  world.terrain = terrain;
  const [x, z] = at(0.4, EDGE_R + 40);
  const top = SURFACE_Y + terrain.height(x, z);
  const player = new Player();
  player.hand = [...hand];
  player.yaw = 0;
  player.pitch = pitch;
  player.body = { x: x + 0.5, y: top + 1, z: z + 0.5, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
  const solid = (a: number, b: number, c: number) => world.solid(a, b, c);
  const g = Object.assign(Object.create(Game.prototype), {
    player, hud: { toast: vi.fn(), toastDrinkHint: vi.fn(), carriedChanged: vi.fn() },
    realm: 'dungeon', room: 0, bus: createBus(),
    stats: { get: (k: string) => (k === 'reach' ? 10 : 1), all: {} },
    hands: { placed: vi.fn(), holdUp: vi.fn(), update: vi.fn() },
    particles: { burst: vi.fn() },
    pickups: { add: vi.fn(() => ({})), launch: vi.fn(), planClear: () => [], applyClear: vi.fn() },
    debris: new DebrisSystem(64, solid, () => {}),
    world, solid, actors: { all: () => [] },
    input: { hit: () => true, hitBy: () => 'mouse', touchTap: null },
    camera: { position: new THREE.Vector3(x + 0.5, top + 2.6, z + 0.5) },
    nudge: vi.fn(), doors: { inDoorway: () => false, solidAt: () => false },
    labs: new Map(), kitchens: new Map(),
  });
  return { g, world, top };
}

describe('placing a block on the Outer Void ground', () => {
  it('a block broken from the Void is placed on the ground it is aimed at, and leaves the hand', () => {
    const { g, world } = standOnVoid([MAT.loam], -0.5);
    const set = vi.spyOn(world, 'set');
    g.tryPlace();
    expect(set).toHaveBeenCalledTimes(1);
    const [px, py, pz, material] = set.mock.calls[0];
    expect(material).toBe(MAT.loam);
    expect(world.get(px, py, pz)).toBe(MAT.loam);
    expect(g.player.hand).toEqual([]);
  });

  it('a cell the world cannot store refuses the placement and keeps the block in hand', () => {
    const { g, world } = standOnVoid([MAT.loam], -0.5);
    vi.spyOn(world, 'breakable').mockReturnValue(false);
    const set = vi.spyOn(world, 'set');
    g.tryPlace();
    expect(set).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([MAT.loam]);
  });
});
