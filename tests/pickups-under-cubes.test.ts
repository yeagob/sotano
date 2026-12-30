// A pickup under a block placed on its cell is pushed out first, to the nearest free cell of the world at any distance
// (issue #615, docs/design/built/blocks/PLACING.md). The rules are checked on `Pickups` with a plain solid function
// (ground at y 0, every other cell air unless the test makes it solid). The mend and the Affirmation copy run on the
// real Game methods over a stand-in, as positive-cubes.test.ts does. The place tool (tryPlace) is not run here: it needs
// the camera and the input.

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BlastQueue } from '../src/combat/blasts';
import { intentFromStats } from '../src/combat/intents';
import affirmation, { COPIED } from '../src/content/items/affirmation';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { Inventory } from '../src/items/inventory';
import { TouchRouter } from '../src/combat/touch-router';
import { seedFx } from '../src/core/fx';
import { RunRandom } from '../src/core/rng';
import { encodeVoxelLog, decodeVoxelLog } from '../src/save/voxel-log';
import { tileFor } from '../src/content/tiles';
import { AIR, MAT } from '../src/content/materials';
import { createBus } from '../src/game/events';
import { Pickups } from '../src/entities/pickups';
import { sfx } from '../src/audio/sfx';

vi.mock('../src/audio/sfx', () => {
  const cues = new Map<string, ReturnType<typeof vi.fn>>();
  const spied = new Proxy({}, { get: (_t, k) => { const name = String(k); if (!cues.has(name)) cues.set(name, vi.fn()); return cues.get(name); } });
  return { sfx: spied, sfx2: spied, sfx3: spied, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

const STONE = MAT.stone, BRICK = MAT.brick;
const DT = 1 / 60;
/** The search range the unit tests give a plan: a stand-in world 13 blocks across. */
const RANGE = 6;

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 60_000); // the game module is large: a cold import can outlast the default hook timeout

/** Ground at y 0 (and below); the cells in `solid` ("x,y,z" keys) are solid as well. */
function world(solid: Set<string> = new Set()) {
  return (x: number, y: number, z: number) => y <= 0 || solid.has(`${x},${y},${z}`);
}

/** The cell keys ("x,y,z") at height y whose Chebyshev distance from (x, z) is between 1 and r. */
function rings(x: number, y: number, z: number, r: number): string[] {
  const out: string[] = [];
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++)
    if (dx || dz) out.push(`${x + dx},${y},${z + dz}`);
  return out;
}

/** The distance (Chebyshev, in blocks) of a pickup's cell from the cell (x, z). */
const distance = (p: { x: number; z: number }, x: number, z: number) => Math.max(Math.abs(Math.floor(p.x) - x), Math.abs(Math.floor(p.z) - z));
const cellOf = (p: { x: number; z: number }) => [Math.floor(p.x), Math.floor(p.z)];

describe('Pickups.planClear and applyClear (issue #615)', () => {
  it('a key in the cell of a new block moves to the nearest open cell that rests on ground, and stays there', () => {
    const pk = new Pickups(new THREE.Group());
    const key = pk.add('key', 5.5, 1, 5.5, 0);
    const solid = world();
    const blocked = (x: number, y: number, z: number) => (x === 5 && y === 1 && z === 5) || solid(x, y, z);
    const moves = pk.planClear(5, 1, 5, blocked, RANGE)!;
    expect(moves).toHaveLength(1);
    expect(distance(moves[0], 5, 5)).toBe(1); // the first ring around the cell
    expect(moves[0].y).toBe(1);
    pk.applyClear(moves);
    expect(cellOf(key)).toEqual([Math.floor(moves[0].x), Math.floor(moves[0].z)]);
    for (let t = 0; t < 2; t += DT) pk.update(DT, blocked);
    expect(key.y).toBe(1); // it rests on the ground of its new cell
    expect(key.taken).toBe(false);
  });

  it('takes the open side when every other cell of the first ring is a wall', () => {
    const pk = new Pickups(new THREE.Group());
    pk.add('key', 5.5, 1, 5.5, 0);
    const walls = rings(5, 1, 5, 1).filter(k => k !== '6,1,5'); // (6, 1, 5) is the only open cell of the ring
    const solid = world(new Set(walls));
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || solid(x, y, z), RANGE)!;
    expect(cellOf(moves[0])).toEqual([6, 5]);
  });

  it('a pickup walled in past the first rings goes to the nearest open cell beyond them, at any distance', () => {
    const pk = new Pickups(new THREE.Group());
    const key = pk.add('key', 5.5, 1, 5.5, 0);
    const walls = rings(5, 1, 5, 4).filter(k => k !== '9,1,5'); // radius 1 to 4 walled; (9, 1, 5) is the only open cell of radius 4
    const solid = world(new Set(walls));
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || solid(x, y, z), RANGE)!;
    expect(cellOf(moves[0])).toEqual([9, 5]);
    pk.applyClear(moves);
    expect(cellOf(key)).toEqual([9, 5]);
  });

  it('beyond the search range, a walled-in pickup goes on top of the new block instead', () => {
    const pk = new Pickups(new THREE.Group());
    pk.add('key', 5.5, 1, 5.5, 0);
    const solid = world(new Set(rings(5, 1, 5, 3).filter(k => k !== '9,1,5'))); // the open cell is at radius 4
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || solid(x, y, z), 3)!;
    expect(moves[0].y).toBe(2); // the cell above the new block is open
    expect(cellOf(moves[0])).toEqual([5, 5]);
  });

  it('a cell over a shaft is not a spot: the nearest cell with ground wins', () => {
    const pk = new Pickups(new THREE.Group());
    pk.add('key', 5.5, 1, 5.5, 0);
    // the ground under the first ring is gone (a shaft): those cells are open but would fall
    const shaft = (a: number, b: number, c: number) => b === 0 && Math.max(Math.abs(a - 5), Math.abs(c - 5)) <= 1 ? false : world()(a, b, c);
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || shaft(x, y, z), RANGE)!;
    expect(distance(moves[0], 5, 5)).toBe(2);
  });

  it('with no free cell on the level and the cell above blocked, the plan is empty: the placement is refused', () => {
    const pk = new Pickups(new THREE.Group());
    const key = pk.add('key', 5.5, 1, 5.5, 0);
    const solid = world(new Set([...rings(5, 1, 5, 2), '5,2,5'])); // a walled cell of radius 2, a solid cell above
    const blocked = (x: number, y: number, z: number) => (x === 5 && y === 1 && z === 5) || solid(x, y, z);
    expect(pk.planClear(5, 1, 5, blocked, 2)).toBeNull();
    expect([key.x, key.y, key.z]).toEqual([5.5, 1, 5.5]);
  });

  it('two pickups in one cell take two different spots', () => {
    const pk = new Pickups(new THREE.Group());
    pk.add('key', 5.2, 1, 5.2, 0);
    pk.add('key', 5.8, 1, 5.8, 0);
    const solid = world();
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || solid(x, y, z), RANGE)!;
    expect(moves).toHaveLength(2);
    expect(cellOf(moves[0]).join(',')).not.toBe(cellOf(moves[1]).join(','));
  });

  it('pickups outside the cell, and taken ones, are not moved', () => {
    const pk = new Pickups(new THREE.Group());
    const outside = pk.add('key', 7.5, 1, 5.5, 0);
    const gone = pk.add('key', 5.5, 1, 5.5, 0);
    pk.take(gone);
    const solid = world();
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || solid(x, y, z), RANGE)!;
    expect(moves).toEqual([]);
    expect([outside.x, outside.z]).toEqual([7.5, 5.5]);
  });
});

/** A world stand-in: 11 x 6 x 11 blocks (x, z 0..10), ground at y 0, every cell at y 1 walled except (keepX, keepZ). */
function mendRig() {
  const cells = new Map<string, number>();
  const w = {
    sx: 11, sy: 6, sz: 11,
    inside: (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < 11 && y < 6 && z < 11,
    get: (x: number, y: number, z: number) => (y <= 0 ? STONE : cells.get(`${x},${y},${z}`) ?? AIR), // the ground is y 0 and below
    set: (x: number, y: number, z: number, m: number) => { cells.set(`${x},${y},${z}`, m); },
    solid: (x: number, y: number, z: number) => (y <= 0 ? true : (cells.get(`${x},${y},${z}`) ?? AIR) !== AIR),
    elemAt: () => 0,
    setElem: () => {},
  };
  const g: Record<string, any> = Object.assign(Object.create(Game.prototype), {
    world: w,
    bus: createBus(),
    polarity: 'positive',
    router: new TouchRouter(),
    player: { id: 0, hp: 8, body: { x: 50.5, y: 1, z: 50.5, hw: 0.3, h: 1.8 }, forward: new THREE.Vector3(0, 0, -1) },
    hud: { shake() {}, toast() {}, presenceCard() {} },
    stats: { get: () => 0 },
    particles: { burst: vi.fn(() => 0), hearts() {}, crateShatter: vi.fn(() => 0.65) },
    elements: { wakeAround() {} },
    chunks: { remeshNow() {} },
    actors: { all: () => [] },
    enemies: { list: [] },
    doors: { solidAt: () => false, inDoorway: () => false, list: [] },
    bombCause: new Map(), bombBlast: new Map(),
    blasts: new BlastQueue(),
    breakFx: 0,
    breakSfx: 0,
    realm: 'sky',
    pickups: new Pickups(new THREE.Group()),
  });
  g.debris = g.newDebris();
  return { g, w };
}

/** Walls every cell of the 11 x 11 stand-in at height 1, except the cells in `keep`. */
function wallOff(w: { set: (x: number, y: number, z: number, m: number) => void }, keep: string[]) {
  for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++) if (!keep.includes(`${x},${z}`)) w.set(x, 1, z, BRICK);
}

describe('a loose cube mended into a cell with a pickup (issue #615)', () => {
  beforeEach(() => { seedFx(7); vi.clearAllMocks(); });

  it('moves the pickup out of the cell first, then places the cube there', () => {
    const { g, w } = mendRig();
    w.set(6, 1, 5, BRICK); // the wall on the +x face of the cell (5, 1, 5): the mend's trigger
    const key = g.pickups.add('key', 5.5, 1, 5.5, 0);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(false);
    expect(w.get(5, 1, 5)).toBe(STONE);
    expect(cellOf(key)).not.toEqual([5, 5]);
    expect(key.taken).toBe(false);
    expect(w.solid(cellOf(key)[0], 0, cellOf(key)[1])).toBe(true); // it lies on the ground of its new cell
  });

  it('a pickup walled in past the first two rings is still moved out, to the nearest free cell', () => {
    const { g, w } = mendRig();
    wallOff(w, ['5,5']); // every cell of the level walled except the mended one
    w.set(5, 1, 5, AIR);
    w.set(6, 1, 5, BRICK);
    // open the ring of radius 3 only, so the nearest free cell is three blocks away
    for (let x = 2; x <= 8; x++) for (let z = 2; z <= 8; z++) if (Math.max(Math.abs(x - 5), Math.abs(z - 5)) === 3) w.set(x, 1, z, AIR);
    const key = g.pickups.add('key', 5.5, 1, 5.5, 0);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(false);
    expect(w.get(5, 1, 5)).toBe(STONE);
    expect(distance(key, 5, 5)).toBe(3);
    expect(w.solid(cellOf(key)[0], 0, cellOf(key)[1])).toBe(true);
  });

  it('with no free cell anywhere in the world the mend is refused: the cube is pushed, the cell stays empty, the key stays put', () => {
    const { g, w } = mendRig();
    wallOff(w, ['5,5']);
    w.set(5, 2, 5, BRICK); // the cell above the mended one is solid too: no place for the key
    const key = g.pickups.add('key', 5.5, 1, 5.5, 0);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    w.set(5, 1, 5, AIR);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(true);
    expect(w.get(5, 1, 5)).toBe(AIR);
    expect([key.x, key.y, key.z]).toEqual([5.5, 1, 5.5]);
    expect(sfx.bounce).toHaveBeenCalledTimes(1);
  });
});

describe('an Affirmation copy placed into a cell with a pickup (issue #615)', () => {
  beforeEach(() => { seedFx(7); vi.clearAllMocks(); });

  /** The stand-in with the player's room set: a 4 x 4 open room at x 4..7, z 4..7, one block high at y 1. */
  function roomRig() {
    const { g, w } = mendRig();
    g.realm = 'dungeon'; // Game.below is realm === 'dungeon'
    g.room = 0;
    g.time = 10;
    g.affirmationNextAt = 10;
    g.roomAt = () => ({ id: 0, x0: 4, z0: 4, w: 4, d: 4, open: new Uint8Array(16).fill(1), y0: 1, height: 1 });
    return { g, w };
  }

  it('moves the pickup out of the cell, then writes the copy', () => {
    const { g, w } = roomRig();
    const key = g.pickups.add('key', 5.5, 1, 5.5, 0);
    expect(g.placeItemBlock(5, 1, 5, STONE, 'affirmation')).toBe(true);
    expect(w.get(5, 1, 5)).toBe(STONE);
    expect(cellOf(key)).not.toEqual([5, 5]);
    expect(w.solid(cellOf(key)[0], 0, cellOf(key)[1])).toBe(true);
  });

  it('copies crates without loot, including copies of copies, without changing natural crates', () => {
    const { g, w } = roomRig();
    g.rng = new RunRandom(7);
    g.runMastery = 0;
    g.startInputs = {};
    g.maxDepth = 100;
    g.digFall = () => {};
    g.tunnels = { dig() {} };
    g.ejectRewards = () => {};
    g.ejectReward = () => {};
    let lootEvents = 0;
    g.bus.on('blockLoot', { priority: 1, source: 'test', fn: (e: { drops: string[] }) => {
      lootEvents++;
      e.drops.push('key');
    } });
    w.set(4, 1, 5, MAT.crate);
    expect(g.placeItemBlock(5, 1, 5, w.get(4, 1, 5), 'affirmation')).toBe(true);
    expect(w.get(5, 1, 5)).toBe(MAT.affirmedcrate);
    g.time += 1;
    expect(g.placeItemBlock(6, 1, 5, w.get(5, 1, 5), 'affirmation')).toBe(true);
    expect(w.get(6, 1, 5)).toBe(MAT.affirmedcrate);
    // The world-save codec retains the material ID; its texture is the original crate's.
    expect(decodeVoxelLog(encodeVoxelLog([[1, MAT.affirmedcrate]]))).toEqual([[1, MAT.affirmedcrate]]);
    for (let face = 0; face < 6; face++) expect(tileFor(MAT.affirmedcrate, face)).toBe(tileFor(MAT.crate, face));
    expect(g.breakBlock(5, 1, 5, 'intent', 'test', false)).toBe(true);
    expect(g.breakBlock(6, 1, 5, 'explosion', 'test', false)).toBe(true);
    expect(lootEvents).toBe(0);
    expect(g.pickups.list).toHaveLength(0);
    expect(g.debris.count).toBe(0);
    expect(g.particles.crateShatter).toHaveBeenCalledTimes(2);
    // Positive control: an ordinary crate still runs the real loot pipeline and item hooks.
    expect(g.breakBlock(4, 1, 5, 'intent', 'test', false)).toBe(true);
    expect(lootEvents).toBe(1);
    expect(g.pickups.list.some((p: { type: string }) => p.type === 'key')).toBe(true);
    expect(g.debris.count).toBe(0);
    expect(g.particles.crateShatter).toHaveBeenCalledTimes(3);
  });

  it('shares one successful global copy across a volley, beam fallback and copies of copies', () => {
    const { g, w } = roomRig();
    g.stats = new StatSheet();
    g.inventory = new Inventory(new Map([['affirmation', affirmation]]), [], g.stats, () => g.bus, () => g.makeApi());
    expect(g.inventory.gain('affirmation')).not.toBeNull();
    for (const z of [4, 5, 6, 7]) w.set(4, 1, z, STONE);
    const shoot = (x: number, z: number) => {
      const intent = intentFromStats(BASE_STATS, 'positive');
      g.bus.emit('intentHit', { kind: 'block', target: -1, x: x + 1, y: 1.5, z: z + 0.5,
        nx: 1, ny: 0, nz: 0, vx: -1, vy: 0, vz: 0, intent, block: { x, y: 1, z } });
      return intent.tags.has(COPIED);
    };
    const host = g.makeWeaponHost();
    const beam = (z: number) => host.affirmBeam({ x: 4, y: 1, z, nx: 1, ny: 0, nz: 0 });
    expect(shoot(4, 4)).toBe(true);
    for (let i = 0; i < 10; i++) expect(shoot(4, 5 + i % 3)).toBe(false);
    expect(beam(5)).toBe(false);
    expect(w.get(5, 1, 5)).toBe(AIR);
    g.time = 10.999;
    expect(beam(5)).toBe(false);
    expect(shoot(5, 4)).toBe(false);
    g.time = 11;
    expect(beam(5)).toBe(true);
    expect(shoot(5, 4)).toBe(false);
    g.time = 12;
    expect(shoot(5, 4)).toBe(true);
    expect(w.get(6, 1, 4)).toBe(STONE);
    expect(g.affirmationCooldownPart()).toEqual({ affirmationCooldownMs: 1000 });
  });

  it('does not spend time on refused placement or limit another source', () => {
    const { g, w } = roomRig();
    w.set(5, 1, 5, BRICK);
    expect(g.placeItemBlock(5, 1, 5, STONE, 'affirmation')).toBe(false);
    expect(g.affirmationCooldownPart()).toEqual({});
    expect(g.placeItemBlock(6, 1, 5, STONE, 'affirmation')).toBe(true);
    expect(g.placeItemBlock(7, 1, 5, STONE, 'other')).toBe(true);
    expect(g.placeItemBlock(6, 1, 6, STONE, 'affirmation')).toBe(false);
    g.time = 20;
    expect(g.placeItemBlock(6, 1, 6, STONE, 'affirmation')).toBe(true);
    expect(g.placeItemBlock(7, 1, 6, STONE, 'affirmation')).toBe(false);
  });

  it('is refused, and writes nothing, when no free cell exists anywhere in the world', () => {
    const { g, w } = roomRig();
    wallOff(w, ['5,5']);
    w.set(5, 2, 5, BRICK);
    w.set(5, 1, 5, AIR);
    const key = g.pickups.add('key', 5.5, 1, 5.5, 0);
    expect(g.placeItemBlock(5, 1, 5, STONE, 'affirmation')).toBe(false);
    expect(w.get(5, 1, 5)).toBe(AIR);
    expect([key.x, key.y, key.z]).toEqual([5.5, 1, 5.5]);
  });
});
