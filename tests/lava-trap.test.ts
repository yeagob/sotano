// The Outer Void crust opens naturally into the cavern above the lava sea. Breaking a dungeon block must never cut a shaft.
// Game methods run on stand-ins that hold only what they read.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { ELEMENTS, EL_LAVA, elemKind } from '../src/content/elements';
import { Player } from '../src/entities/player';
import { RunRandom } from '../src/core/rng';
import { bandOf, createDungeonWorld, FIRST_FLOOR, floorY, LAST_FLOOR, planDungeon, SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { createBus } from '../src/game/events';
import { EDGE_R, Mountains } from '../src/world/mountains';
import { VoxelWorld } from '../src/world/world';
import { wormDesertCentre } from '../src/world/worm-desert';
import { BEDROCK, LAVA_FLOOR, LAVA_TOP, TRAP_DEPTH } from '../src/world/void';
import type { Input } from '../src/input/input';
import { BASE_STATS } from '../src/core/stats';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, sfxWorld: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
});

type Internals = {
  digFall(x: number, y: number, z: number): void;
  playerElements(dt: number): void;
  trackPlace(dt: number): void;
};

const LAVA = ELEMENTS[EL_LAVA]!;
const SEA_TOP = SURFACE_Y + LAVA_TOP;

describe('the sea sits at the walking level of floor 9', () => {
  it('its surface is floorY(LAST_FLOOR), seven layers deep on the bedrock at the bottom of the world', () => {
    expect(SEA_TOP + 1).toBe(floorY(LAST_FLOOR));
    expect(SURFACE_Y + LAVA_FLOOR).toBe(1);
    expect(LAVA_TOP - LAVA_FLOOR).toBe(6);
    expect(SURFACE_Y + BEDROCK).toBe(0);
  });
});

// The Void: the sea reaches the horizon, and a cavern of open air lies over it under the crust.
describe('the sea under the Void reaches the horizon', () => {
  const m = new Mountains(new RunRandom(0xBEEF).fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, SURFACE_Y, WORLD_SIZE);
  const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;

  it('lava at every depth of the sea, on far columns and on the initial zone\'s ring alike', () => {
    const points: [number, number][] = [];
    for (let k = 0; k < 24; k++) points.push([Math.round(CX + Math.cos(k * 0.41) * (EDGE_R + 40 + k * 130)), Math.round(CZ + Math.sin(k * 0.41) * (EDGE_R + 40 + k * 130))]);
    points.push([CX + EDGE_R - 40, CZ], [CX, CZ - EDGE_R + 40]);
    for (const [x, z] of points) {
      expect(m.block(x, SURFACE_Y + BEDROCK, z)).toBe(MAT.bedrock);
      for (let y = SURFACE_Y + LAVA_FLOOR; y <= SEA_TOP; y++) {
        expect(m.block(x, y, z)).toBe(AIR);
        expect(elemKind(m.elemAt(x, y, z))).toBe(EL_LAVA);
      }
      expect(m.block(x, SEA_TOP + 1, z)).toBe(AIR);
    }
  });

  it('the cavern over the sea is open air up to the crust, and the crust is TRAP_DEPTH thick', () => {
    const [x, z] = [CX + EDGE_R + 200, CZ + 90];
    const top = SURFACE_Y + m.height(x, z);
    expect(m.cavernAt(x + 0.5, top - TRAP_DEPTH - 0.5, z + 0.5)).toBe(true);
    expect(m.cavernAt(x + 0.5, top - TRAP_DEPTH + 1.5, z + 0.5)).toBe(false);
    for (let y = SEA_TOP + 1; y < top - TRAP_DEPTH; y++) expect(m.block(x, y, z)).toBe(AIR);
    for (let y = top - TRAP_DEPTH + 1; y <= top; y++) expect(m.block(x, y, z)).not.toBe(AIR);
  });

  it('the sea\'s chunks are meshed only for a viewer in the cavern, where their top faces show', () => {
    const [x, z] = [CX + EDGE_R + 200, CZ + 90];
    const shallow = m.chunksNear(x, z, 96);
    const deep = m.chunksNear(x, z, 96, true);
    expect(deep.length).toBeGreaterThan(shallow.length);
    expect(shallow.every(([, cy]) => cy > 0)).toBe(true);
    expect(deep.some(([cx, cy, cz]) => cy === 0 && cx === x >> 4 && cz === z >> 4)).toBe(true);
  });
});

// The stored dungeon: the rock under the floors is the same sea.
describe('the sea under the stored dungeon', () => {
  const rr = new RunRandom(0xBEEF);
  const w = createDungeonWorld(rr, planDungeon(rr));

  it('replaces the rock from y 1 to 5 under the whole box, and leaves the bedrock', () => {
    for (let z = 2; z < w.sz - 2; z += 7) for (let x = 2; x < w.sx - 2; x += 9) {
      expect(w.get(x, 0, z)).toBe(MAT.bedrock);
      for (let y = 1; y <= 5; y++) {
        expect(w.get(x, y, z)).toBe(AIR);
        expect(elemKind(w.elemAt(x, y, z))).toBe(EL_LAVA);
      }
    }
  });
});

describe('a dig opens the way down', () => {
  it('breaking a block or crate underfoot on every floor changes only that cell', () => {
    const rr = new RunRandom(0xBEEF);
    const w = createDungeonWorld(rr, planDungeon(rr));
    const [x, z] = [60, 38];
    const g = Object.assign(Object.create(Game.prototype), {
      player: new Player(), world: w, dw: w, realm: 'dungeon', burningDue: 0, falling: false,
      bus: createBus(), chunks: { remeshNow: vi.fn() }, debris: { wake: vi.fn(), spawn: vi.fn() },
      particles: { burst: vi.fn(), crateShatter: vi.fn() }, breakFx: 0, breakSfx: 0, tunnels: { dig: vi.fn() },
      rollLoot: vi.fn(), activate: vi.fn(), carve: vi.fn(), maxDepth: LAST_FLOOR,
    });
    for (let floor = FIRST_FLOOR; floor <= LAST_FLOOR; floor++) for (const id of [MAT.stone, MAT.crate]) {
      const y = floorY(floor);
      // A solid column and neighboring cells detect even a partial cut toward the lava sea.
      for (let yy = SEA_TOP + 1; yy <= y; yy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) w.set(x + dx, yy, z + dz, MAT.stone);
      w.set(x, y, z, id);
      g.player.spawnAt(x + 0.5, y + 1, z + 0.5);
      expect(g.breakBlock(x, y, z, 'intent', 'test', false)).toBe(true);
      expect(w.get(x, y, z)).toBe(AIR);
      for (let yy = SEA_TOP + 1; yy <= y; yy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (dx || dz || yy !== y) expect(w.get(x + dx, yy, z + dz), 'floor ' + floor + ', material ' + id + ', cell ' + [dx, yy, dz]).toBe(MAT.stone);
      }
      expect(g.carve).not.toHaveBeenCalled();
      expect(g.falling).toBe(false);
      expect(g.burningDue).toBe(0);
    }
  }, 20000);

  it('a Void dig above the last crust block or beside the feet does not trigger a fall', () => {
    const m = new Mountains(new RunRandom(0xBEEF).fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, SURFACE_Y, WORLD_SIZE);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    w.terrain = m;
    const x = Math.round((WORLD_SIZE.sx >> 1) + Math.cos(2.2) * (EDGE_R + 50)), z = Math.round((WORLD_SIZE.sz >> 1) + Math.sin(2.2) * (EDGE_R + 50));
    const dug = SURFACE_Y + m.height(x, z) - TRAP_DEPTH + 1;
    const g = Object.assign(Object.create(Game.prototype), { player: new Player(), world: w, dw: w, burningDue: 0, falling: false });
    g.player.spawnAt(x + 0.5, dug + 2, z + 0.5);
    (g as unknown as Internals).digFall(x, dug + 1, z);
    g.player.spawnAt(x + 0.5, dug + 1, z + 0.5);
    (g as unknown as Internals).digFall(x + 1, dug, z);
    expect(g.falling).toBe(false);
    expect(g.burningDue).toBe(0);
  });

  it('digging deep sand underfoot does not trigger a lava fall', () => {
    const cx = WORLD_SIZE.sx >> 1, cz = WORLD_SIZE.sz >> 1;
    const m = new Mountains(new RunRandom(0xBEEF).fork('mountains'), cx, cz, SURFACE_Y, WORLD_SIZE);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    w.terrain = m;
    const [x, z] = wormDesertCentre(cx, cz);
    const y = SURFACE_Y - 60;
    expect(m.deepAt(x, z)).toBe(true);
    const g = Object.assign(Object.create(Game.prototype), { player: new Player(), world: w, dw: w, burningDue: 0, falling: false });
    g.player.spawnAt(x + 0.5, y + 1, z + 0.5);
    (g as unknown as Internals).digFall(x, y, z);
    expect(g.falling).toBe(false);
    expect(g.burningDue).toBe(0);
  });

  it('in the Void, the dug crust block sets the burning window and the body falls through the cavern to the sea in under six seconds', () => {
    const m = new Mountains(new RunRandom(0xBEEF).fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, SURFACE_Y, WORLD_SIZE);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    w.terrain = m;
    const x = Math.round((WORLD_SIZE.sx >> 1) + Math.cos(2.2) * (EDGE_R + 50)), z = Math.round((WORLD_SIZE.sz >> 1) + Math.sin(2.2) * (EDGE_R + 50));
    const top = SURFACE_Y + m.height(x, z);
    const dug = top - TRAP_DEPTH + 1;
    // the player dug this column down to his feet himself, so the air over the dug block is his own
    for (let y = dug; y <= top; y++) w.set(x, y, z, AIR);
    const g = Object.assign(Object.create(Game.prototype), {
      player: new Player(), world: w, dw: w, burningDue: 0,
    });
    g.player.spawnAt(x + 0.5, dug + 1, z + 0.5);
    (g as unknown as Internals).digFall(x, dug, z);
    expect(g.burningDue).toBeGreaterThan(0);
    expect(g.falling).toBe(true);
    const p = g.player as Player;
    const solid = (sx: number, sy: number, sz: number) => w.get(sx, sy, sz) !== AIR;
    const input = { hit: () => false, held: () => false, move: { x: 0, y: 0 }, lookDX: 0, lookDY: 0, sensitivity: 0 } as unknown as Input;
    const hooks = { jump: (v: number) => v, land: () => {}, bump: (v: number) => v };
    const sea = SEA_TOP + 1.5;
    let t = 0;
    while (p.body.y > sea && t < 12) { p.update(1 / 60, input, { ...BASE_STATS }, solid, hooks); t += 1 / 60; }
    expect(p.body.y).toBeLessThanOrEqual(sea);
    expect(t).toBeLessThan(6);
  }, 20000);
});

// A fall counts every floor it passes, once and in order, and pays no toll and enters no boss room: the floors' tolls and
// fights are not part of the way down (OUTER-VOID.md, owner decision). trackPlace is the real method; the floors, rooms,
// HUD and the boss-room step are stand-ins that record their calls, except updateBossRoom, which runs for real.
describe('a fall counts every floor and skips the tolls and boss rooms', () => {
  const TOP_OF_FLOOR_1 = floorY(1) + 13.5;   // 149.5, inside floor 1's band
  const SEA_BODY = SEA_TOP + 1.5;            // the body's feet at the sea's top
  const BOSS_FLOOR = 4;
  const HOLE = { room: 40, x: 10, z: 10, size: 2, yTop: floorY(BOSS_FLOOR), yBottom: floorY(BOSS_FLOOR) - 8 };

  function rig(y: number, falling: boolean, extra: Record<string, unknown> = {}): any {
    const g: any = Object.create(Game.prototype);
    const floors = new Map<number, unknown>();
    for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) {
      floors.set(k, { spawn: [4, floorY(k) + 1, 4], rooms: [], pedestals: [], chests: [], keys: [], bombs: [], hearts: [], doors: [], hole: k === BOSS_FLOOR ? HOLE : null });
    }
    return Object.assign(g, {
      player: { body: { x: 4.5, y, z: 4.5, hw: 0.3, h: 1.8 } },
      depth: 0, rawBand: 0, maxDepth: 0, room: -1, visited: new Set(), rooms: new Map(), floors,
      bossRooms: new Map(), falling, bus: createBus(), world: { get: () => AIR },
      potions: { endFloor: () => [] }, potionsEnded: vi.fn(), activate: vi.fn(), carve: vi.fn(), dismissAllies: vi.fn(),
      enterBossRoom: vi.fn(), roomAt: () => null, clearedRooms: () => new Set(), enemies: { crossDoor: vi.fn() },
      keeper: { showable: 0, roomAllied: () => false },
      hud: { setFloor: vi.fn(), toast: vi.fn(), setRoom: vi.fn(), openToll: vi.fn(), bannerOpen: false },
      ...extra,
    });
  }
  const entries = (g: any) => {
    const depths: number[] = [];
    g.bus.on('floorEnter', { priority: 0, source: 'test', fn: (p: { depth: number }) => depths.push(p.depth) });
    return depths;
  };
  const ONE_TO_NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  it('falling past the floors one frame at a time counts floors 1 to 9 once each, in order, then stops at the sea', () => {
    const g = rig(TOP_OF_FLOOR_1, true);
    const depths = entries(g);
    for (let y = TOP_OF_FLOOR_1; y >= SEA_BODY; y -= 0.5) { g.player.body.y = y; (g as Internals).trackPlace(1 / 60); }
    expect(depths).toEqual(ONE_TO_NINE);
    expect(g.activate.mock.calls.map((c: number[]) => c[0])).toEqual(ONE_TO_NINE);
    expect(g.hud.setFloor).toHaveBeenCalledTimes(9);
    expect(g.maxDepth).toBe(LAST_FLOOR);
    expect(g.bossRooms.size).toBe(0);
  });

  it('a fall that passes the floors in one step still counts each of them, once', () => {
    const g = rig(TOP_OF_FLOOR_1, true);
    const depths = entries(g);
    g.player.body.y = SEA_BODY;
    (g as Internals).trackPlace(1 / 60);
    expect(depths).toEqual(ONE_TO_NINE);
    (g as Internals).trackPlace(1 / 60);
    expect(depths).toEqual(ONE_TO_NINE);
  });

  it('the fall holds down to the sea\'s surface and ends there, since a swimmer never lands on the sea\'s bottom', () => {
    const g = rig(floorY(LAST_FLOOR) + 1, true);
    entries(g);
    (g as Internals).trackPlace(1 / 60);
    expect(g.falling).toBe(true);
    g.player.body.y = floorY(LAST_FLOOR) - 0.5;
    (g as Internals).trackPlace(1 / 60);
    expect(g.falling).toBe(false);
  });

  it('a fall through a boss room enters it for no fight: no room is entered and the floors below still count', () => {
    const boss = { id: 40, floor: BOSS_FLOOR, type: 'boss', template: 'boss-test', x0: 3, z0: 3, y0: floorY(BOSS_FLOOR), w: 3, d: 3, height: 8, open: new Uint8Array(9).fill(1) };
    const g = rig(TOP_OF_FLOOR_1, true, { roomAt: (_x: number, y: number) => (bandOf(y) === BOSS_FLOOR ? boss : null) });
    const depths = entries(g);
    for (let y = TOP_OF_FLOOR_1; y >= SEA_BODY; y -= 0.5) { g.player.body.y = y; (g as Internals).trackPlace(1 / 60); }
    expect(g.enterBossRoom).not.toHaveBeenCalled();
    expect(g.bossRooms.size).toBe(0);
    expect(depths).toEqual(ONE_TO_NINE);
  });

  it('a walk through the same boss room still enters it (the guard is the fall\'s, not the room\'s)', () => {
    const boss = { id: 40, floor: BOSS_FLOOR, type: 'boss', template: 'boss-test', x0: 3, z0: 3, y0: floorY(BOSS_FLOOR), w: 3, d: 3, height: 8, open: new Uint8Array(9).fill(1) };
    const g = rig(floorY(BOSS_FLOOR) + 4, false, { roomAt: (_x: number, y: number) => (bandOf(y) === BOSS_FLOOR ? boss : null) });
    entries(g);
    (g as Internals).trackPlace(1 / 60);
    expect(g.enterBossRoom).toHaveBeenCalledTimes(1);
    expect(g.enterBossRoom.mock.calls[0][0]).toBe(boss);
  });

  it('a fall over a floor\'s hole with its boss defeated asks no toll; the same body standing on it, not falling, is asked', () => {
    const defeated = { room: 40, wake: 0, spawned: true, defeated: true, t: 0, open: false, warned: false, dust: 0, asked: false };
    // the body hangs just over the hole's two-by-two top, in the boss room's band
    const at = HOLE.yTop + 1;
    const over = { player: { body: { x: HOLE.x + 0.5, y: at, z: HOLE.z + 0.5, hw: 0.3, h: 1.8 } }, maxDepth: BOSS_FLOOR };
    const fallen = rig(at, true, over);
    fallen.bossRooms.set(BOSS_FLOOR, { ...defeated });
    (fallen as Internals).trackPlace(1 / 60);
    expect(fallen.hud.openToll).not.toHaveBeenCalled();

    const standing = rig(at, false, over);
    standing.bossRooms.set(BOSS_FLOOR, { ...defeated });
    (standing as Internals).trackPlace(1 / 60);
    expect(standing.hud.openToll).toHaveBeenCalledTimes(1);
    expect(standing.hud.openToll.mock.calls[0][1]).toBe(BOSS_FLOOR);
  });
});

describe('the landing in the lava', () => {
  it('a body that lands in the lava damages it at the lava rate and raises the projections at the landing', () => {
    const player = new Player();
    player.spawnAt(4.5, 146.5, 4.5);
    const damageActor = vi.fn();
    const spawnBurning = vi.fn();
    const elementFx = vi.fn();
    const g = Object.assign(Object.create(Game.prototype), {
      player, stats: { get: () => 0 }, world: { get: () => 0, solid: () => false }, playerIn: new Set(), drownT: 0, lavaSpent: 0,
      rng: new RunRandom(0xBEEF), statuses: new Map(),
      burningDue: 6, tempWater: { near: () => false },
      bodyMedium: () => ({ feet: LAVA, mid: LAVA, head: null }),
      elementAt: () => null, fireShielded: () => false, hotSource: () => null,
      actorEnterLeave: vi.fn(), damageActor, spawnBurning, elementFx,
    });
    (g as unknown as Internals).playerElements(1 / 60);
    expect(damageActor).toHaveBeenCalledTimes(1);
    expect(damageActor.mock.calls[0][1]).toBe(LAVA.harm);
    expect(spawnBurning).toHaveBeenCalledTimes(1);
    const [x, y, z] = spawnBurning.mock.calls[0];
    expect(x).toBe(player.body.x);
    expect(y).toBe(player.body.y);
    expect(z).toBe(player.body.z);
    expect(g.burningDue).toBe(0);
    expect(elementFx).toHaveBeenCalledWith('catch', player.body.x, player.body.y, player.body.z);
  });

  it('the landing window runs out when the body never reaches the lava, and nothing rises later', () => {
    const player = new Player();
    player.spawnAt(4.5, 150.5, 4.5);
    const spawnBurning = vi.fn();
    const g = Object.assign(Object.create(Game.prototype), {
      player, stats: { get: () => 0 }, world: { get: () => 0, solid: () => false }, playerIn: new Set(), drownT: 0, lavaSpent: 0,
      rng: new RunRandom(0xBEEF), statuses: new Map(),
      burningDue: 6, tempWater: { near: () => false },
      bodyMedium: () => ({ feet: null, mid: null, head: null }),
      elementAt: () => null, fireShielded: () => false, hotSource: () => null,
      actorEnterLeave: vi.fn(), damageActor: vi.fn(), spawnBurning, elementFx: vi.fn(),
    });
    for (let i = 0; i < 60 * 8; i++) (g as unknown as Internals).playerElements(1 / 60);
    expect(g.burningDue).toBe(0);
    expect(spawnBurning).not.toHaveBeenCalled();
    expect(g.damageActor).not.toHaveBeenCalled();
  });
});
