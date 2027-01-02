// Lucid Dream in the game's own methods (docs/design/built/practices/MIRACLES.md): the phase's timer, the solid test of
// a phased body (every block passes, bedrock included; doors and the space outside the world stay solid), and the end
// of a phase inside a block. Game's methods run on a stand-in object (Object.create(Game.prototype)) that holds only
// what they read; the player is a real Player.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player } from '../src/entities/player';
import { AIR, MAT } from '../src/content/materials';
import { elemByte, EL_LAVA, EL_WATER, SOURCE } from '../src/content/elements';
import { boxHits } from '../src/physics/voxel-collide';
import { lucidExtension, PHASE_STATUS } from '../src/game/phase';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

type Rig = Record<string, any>;

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 240000);

/** The world is 20 × 10 × 20 cells; outside it everything is solid. `rock` lists the solid cells inside it. */
const SIZE = { x: 20, y: 10, z: 20 };
const inside = (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < SIZE.x && y < SIZE.y && z < SIZE.z;

function rig(rock: Set<string>, doors: Set<string> = new Set(), fluids: Map<string, number> = new Map()): Rig {
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const player = new Player();
  player.body = { x: 10.5, y: 4, z: 10.5, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  const world: Rig = {
    inside,
    get: (x: number, y: number, z: number) => (inside(x, y, z) && rock.has(key(x, y, z)) ? MAT.bedrock : AIR),
    solid(x: number, y: number, z: number) { return this.get(x, y, z) !== AIR; },
    elemAt: (x: number, y: number, z: number) => fluids.get(key(x, y, z)) ?? 0,
    set: vi.fn(),
  };
  return Object.assign(Object.create(Game.prototype), {
    player, world, realm: 'dungeon',
    doors: { solidAt: (x: number, y: number, z: number) => doors.has(key(x, y, z)) },
    statuses: new Map<string, number>(),
    hud: { setPhase: vi.fn() },
    inventory: { items: [] },
    groundBand: 0, room: -1, zone: '',
  });
}

describe('Lucid Dream in the game: the phase, the solid test and the end of a phase', () => {
  it('a phased body passes every block, bedrock included; doors and the space outside the world stay solid', () => {
    const r = rig(new Set(['8,4,10', '9,4,10']), new Set(['12,4,10']));
    const phased = (x: number, y: number, z: number) => r.phaseSolid(x, y, z);
    expect(phased(8, 4, 10)).toBe(false);   // a block (bedrock here) is passable
    expect(phased(9, 4, 10)).toBe(false);
    expect(phased(12, 4, 10)).toBe(true);   // a door stays solid
    expect(phased(-1, 4, 10)).toBe(true);   // outside the world
    expect(phased(10, 10, 10)).toBe(true);  // above the world
    expect(phased(10, 4, 10)).toBe(false);  // free air
    expect(r.solid(8, 4, 10)).toBe(true);   // without the phase the block is solid
  });

  it('an uncapped key chain refreshes the halo peak and expires when time runs out', () => {
    const r = rig(new Set());
    r.grantStatus(PHASE_STATUS, lucidExtension(1, 0), { add: true });
    expect(r.statuses.get(PHASE_STATUS)).toBe(3);
    expect(r.phasing).toBe(true);
    r.grantStatus(PHASE_STATUS, lucidExtension(1, 1), { add: true });
    r.grantStatus(PHASE_STATUS, lucidExtension(1, 2), { add: true });
    expect(r.statuses.get(PHASE_STATUS)).toBe(15);
    r.tickStatuses(14.9);
    expect(r.phasing).toBe(true);
    expect(r.hud.setPhase).toHaveBeenLastCalledWith(expect.any(Number), null, 15);
    r.tickStatuses(0.2);
    expect(r.phasing).toBe(false);
    expect(r.statuses.has(PHASE_STATUS)).toBe(false);
    expect(r.hud.setPhase).toHaveBeenLastCalledWith(null, null, 15);
  });

  it('a body left inside a block when the phase ends is moved to a free standing cell', () => {
    const rock = new Set<string>();
    for (let y = 0; y <= 3; y++) for (let x = 9; x <= 11; x++) for (let z = 9; z <= 11; z++) rock.add(`${x},${y},${z}`);
    const r = rig(rock);
    const b = r.player.body;
    b.x = 10.5; b.y = 2; b.z = 10.5;          // inside the rock
    r.endPhase();
    expect(boxHits((x: number, y: number, z: number) => r.solid(x, y, z), b.x, b.y, b.z, b.hw, b.h)).toBe(false);
    expect(r.world.set).toHaveBeenCalledTimes(0);
  });

  it('a body already free when the phase ends is left where it is', () => {
    const r = rig(new Set());
    const b = r.player.body;
    b.x = 3.5; b.y = 6; b.z = 3.5;
    r.endPhase();
    expect([b.x, b.y, b.z]).toEqual([3.5, 6, 3.5]);
  });

  const block = (from: number[], to: number[], put: (key: string) => void) => {
    for (let x = from[0]; x <= to[0]; x++) for (let y = from[1]; y <= to[1]; y++) for (let z = from[2]; z <= to[2]; z++) put(`${x},${y},${z}`);
  };

  for (const [name, kind] of [['lava', EL_LAVA], ['water', EL_WATER]] as const) {
    const buriedPool = () => {
      const rock = new Set<string>(), fluids = new Map<string, number>();
      block([0, 0, 0], [19, 5, 19], k => rock.add(k));
      block([9, 1, 9], [11, 3, 11], k => { rock.delete(k); fluids.set(k, elemByte(kind, SOURCE)); });
      return { rock, fluids };
    };

    it(`a phase that ends in the rock beside a buried pool of ${name} leads to the dry floor above`, () => {
      const { rock, fluids } = buriedPool();
      const r = rig(rock, new Set(), fluids);
      const b = r.player.body;
      b.x = 8.5; b.y = 1; b.z = 10.5;
      r.endPhase();
      expect(b.y).toBe(6);
      expect(r.world.set).toHaveBeenCalledTimes(0);
    });

    it(`a phase that ends inside a buried pool of ${name} leads to the dry floor above`, () => {
      const { rock, fluids } = buriedPool();
      const r = rig(rock, new Set(), fluids);
      const b = r.player.body;
      b.x = 10.5; b.y = 1; b.z = 10.5;
      r.endPhase();
      expect(b.y).toBe(6);
      expect(r.world.set).toHaveBeenCalledTimes(0);
    });
  }
});
