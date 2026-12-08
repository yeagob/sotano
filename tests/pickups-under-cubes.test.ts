// A pickup under a block placed on its cell is pushed out first (issue #615, docs/design/built/blocks/PLACING.md).
// The rules are checked on `Pickups` with a plain solid function (ground at y 0, every other cell air unless the test
// makes it solid). The mend and the Affirmation copy run on the real Game methods over a stand-in, as
// positive-cubes.test.ts does. The place tool (tryPlace) is not run here: it needs the camera and the input.

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BlastQueue } from '../src/combat/blasts';
import { TouchRouter } from '../src/combat/touch-router';
import { seedFx } from '../src/core/fx';
import { AIR, MAT } from '../src/content/materials';
import { createBus } from '../src/game/events';
import { CLEAR_RANGE, Pickups } from '../src/entities/pickups';
import { sfx } from '../src/audio/sfx';

vi.mock('../src/audio/sfx', () => {
  const cues = new Map<string, ReturnType<typeof vi.fn>>();
  const spied = new Proxy({}, { get: (_t, k) => { const name = String(k); if (!cues.has(name)) cues.set(name, vi.fn()); return cues.get(name); } });
  return { sfx: spied, sfx2: spied, sfx3: spied, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

const STONE = MAT.stone, BRICK = MAT.brick;
const DT = 1 / 60;

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 60_000); // the game module is large: a cold import can outlast the default hook timeout

/** Ground at y 0; the cells in `solid` ("x,y,z" keys) are solid as well. */
function world(solid: Set<string> = new Set()) {
  return (x: number, y: number, z: number) => y <= 0 || solid.has(`${x},${y},${z}`);
}

/** Every cell within CLEAR_RANGE of (x, y, z) at height y, except the centre itself. */
function ringAround(x: number, y: number, z: number): string[] {
  const out: string[] = [];
  for (let dz = -CLEAR_RANGE; dz <= CLEAR_RANGE; dz++) for (let dx = -CLEAR_RANGE; dx <= CLEAR_RANGE; dx++)
    if (dx || dz) out.push(`${x + dx},${y},${z + dz}`);
  return out;
}

const cellOf = (p: { x: number; z: number }) => [Math.floor(p.x), Math.floor(p.z)];

describe('pickups under a placed block (issue #615)', () => {
  it('a key in the cell of a new block moves to the nearest open cell that rests on ground, and stays there', () => {
    const pk = new Pickups(new THREE.Group());
    const key = pk.add('key', 5.5, 1, 5.5, 0);
    const solid = world();
    const blocked = (x: number, y: number, z: number) => (x === 5 && y === 1 && z === 5) || solid(x, y, z);
    const moves = pk.planClear(5, 1, 5, blocked)!;
    expect(moves).toHaveLength(1);
    const [cx, cz] = [Math.floor(moves[0].x), Math.floor(moves[0].z)];
    // one of the four cardinal neighbours of the cell (nearest ring first)
    expect(Math.abs(cx - 5) + Math.abs(cz - 5)).toBe(1);
    expect(moves[0].y).toBe(1);
    pk.applyClear(moves);
    expect(cellOf(key)).toEqual([cx, cz]);
    for (let t = 0; t < 2; t += DT) pk.update(DT, blocked);
    expect(key.y).toBe(1); // it rests on the ground of its new cell
    expect(key.taken).toBe(false);
  });

  it('chooses the open side when the other sides are walls', () => {
    const pk = new Pickups(new THREE.Group());
    pk.add('key', 5.5, 1, 5.5, 0);
    const solid = world(new Set(['4,1,5', '5,1,4', '5,1,6'])); // three walls around the cell's ring; (6, 1, 5) is open
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || solid(x, y, z))!;
    expect(cellOf(moves[0])).toEqual([6, 5]);
  });

  it('with no open ground within range, a pickup goes on top of the new block', () => {
    const pk = new Pickups(new THREE.Group());
    const heart = pk.add('heart', 5.5, 1, 5.5, 0, null, 0, null, 'red');
    const solid = world(new Set(ringAround(5, 1, 5)));
    const blocked = (x: number, y: number, z: number) => (x === 5 && y === 1 && z === 5) || solid(x, y, z);
    const moves = pk.planClear(5, 1, 5, blocked)!;
    expect(moves).toHaveLength(1);
    expect(moves[0].y).toBe(2); // the block below it is the new one, the cell above is open
    expect(cellOf(moves[0])).toEqual([5, 5]);
    pk.applyClear(moves);
    for (let t = 0; t < 1; t += DT) pk.update(DT, blocked);
    expect(heart.y).toBe(2);
  });

  it('with no room at all (walls around and a solid cell above), the placement is refused and nothing moves', () => {
    const pk = new Pickups(new THREE.Group());
    const key = pk.add('key', 5.5, 1, 5.5, 0);
    const solid = world(new Set([...ringAround(5, 1, 5), '5,2,5']));
    const blocked = (x: number, y: number, z: number) => (x === 5 && y === 1 && z === 5) || solid(x, y, z);
    expect(pk.planClear(5, 1, 5, blocked)).toBeNull();
    expect([key.x, key.y, key.z]).toEqual([5.5, 1, 5.5]);
  });

  it('two pickups in one cell take two different spots', () => {
    const pk = new Pickups(new THREE.Group());
    pk.add('key', 5.2, 1, 5.2, 0);
    pk.add('key', 5.8, 1, 5.8, 0);
    const solid = world();
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || solid(x, y, z))!;
    expect(moves).toHaveLength(2);
    expect(cellOf(moves[0]).join(',')).not.toBe(cellOf(moves[1]).join(','));
  });

  it('pickups outside the cell, and taken ones, are not moved', () => {
    const pk = new Pickups(new THREE.Group());
    const outside = pk.add('key', 7.5, 1, 5.5, 0);
    const gone = pk.add('key', 5.5, 1, 5.5, 0);
    pk.take(gone);
    const solid = world();
    const moves = pk.planClear(5, 1, 5, (x, y, z) => (x === 5 && y === 1 && z === 5) || solid(x, y, z))!;
    expect(moves).toEqual([]);
    expect([outside.x, outside.z]).toEqual([7.5, 5.5]);
  });
});

/** A game stand-in with a loose cube and a key, the way positive-cubes.test.ts builds one. */
function mendRig() {
  const cells = new Map<string, number>();
  const w = {
    inside: () => true,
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
    particles: { burst() {}, hearts() {} },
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

  it('with no room for the pickup the mend is refused: the cube is pushed, the cell stays empty, the key stays put', () => {
    const { g, w } = mendRig();
    for (const k of [...ringAround(5, 1, 5), '5,2,5']) { const [x, y, z] = k.split(',').map(Number); w.set(x, y, z, BRICK); }
    const key = g.pickups.add('key', 5.5, 1, 5.5, 0);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(true);
    expect(w.get(5, 1, 5)).toBe(AIR);
    expect([key.x, key.y, key.z]).toEqual([5.5, 1, 5.5]);
    expect(sfx.bounce).toHaveBeenCalledTimes(1);
  });
});

describe('an Affirmation copy placed into a cell with a pickup (issue #615)', () => {
  beforeEach(() => { seedFx(7); vi.clearAllMocks(); });

  /** The mend rig with the player's room set: a 4 x 4 open room at x 4..7, z 4..7, one block high at y 1. */
  function roomRig() {
    const { g, w } = mendRig();
    g.realm = 'dungeon'; // Game.below is realm === 'dungeon'
    g.room = 0;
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

  it('is refused, and writes nothing, when the pickup has nowhere to go', () => {
    const { g, w } = roomRig();
    for (const k of [...ringAround(5, 1, 5), '5,2,5']) { const [x, y, z] = k.split(',').map(Number); w.set(x, y, z, BRICK); }
    const key = g.pickups.add('key', 5.5, 1, 5.5, 0);
    expect(g.placeItemBlock(5, 1, 5, STONE, 'affirmation')).toBe(false);
    expect(w.get(5, 1, 5)).toBe(AIR);
    expect([key.x, key.y, key.z]).toEqual([5.5, 1, 5.5]);
  });
});
