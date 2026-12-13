// The walkway from the well's top to the giant tree's centre (walkway.ts, issue #522). The route is walked on a real
// world: the surface, the walkway's own blocks and the giant tree grown from its roots with the staircase on, so the
// mound, ridges and spokes of the roots are in the test as they are in the game. The tunnel's walls and roof are
// checked on a small model of its own blocks.

import { beforeAll, describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { bandRows, FIRST_FLOOR, SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { GiantTree, TREE_STORIES, TRUNK_WALL } from '../src/world/tree';
import { WELL } from '../src/world/staircase';
import { walkwayAir, walkwayCells, walkwayOps, WALKWAY } from '../src/world/walkway';
import { VoxelWorld } from '../src/world/world';

const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const WELL_TOP = { x: WELL.x1, z: WELL.z1, stand: SURFACE_Y + 1 };
const R = TREE_STORIES[0].r;
const BASE = SURFACE_Y + 1;
const SEED = 0xBEEF;

/** The world with the staircase on (`stair`): the surface under the walk, the walkway's blocks, and the tree grown. */
function realWorld(stair: boolean): VoxelWorld {
  const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  const rr = new RunRandom(SEED);
  w.generate(() => {
    for (let z = 0; z <= CZ + 35; z++) for (let x = 0; x <= CX + 62; x++) for (let y = 160; y <= SURFACE_Y; y++) w.set(x, y, z, MAT.stone);
    if (stair) for (const [x, y, z, m] of walkwayOps(CX, CZ, SURFACE_Y)) w.set(x, y, z, m);
  });
  const tree = new GiantTree(w, SURFACE_Y, i => rr.fork('tree', i), () => stair);
  tree.grow(0);
  return w;
}

/** The model of the tunnel's own blocks: the ground to SURFACE_Y, the trunk ring, the east door, then the walkway. */
function model() {
  const over = new Map<string, number>();
  for (const [x, y, z, m] of walkwayOps(CX, CZ, SURFACE_Y)) over.set(`${x},${y},${z}`, m);
  const solid = (x: number, y: number, z: number): boolean => {
    const k = `${x},${y},${z}`;
    if (over.has(k)) return over.get(k) !== AIR;
    if (y <= SURFACE_Y) return true;
    const d = Math.hypot(x - CX, z - CZ);
    if (y <= BASE + 21 && d > R - TRUNK_WALL + 0.5 && d <= R + 0.5) return !doorAir(x, y, z);
    return false;
  };
  return { solid, over };
}

/** The tree's east door: from the centre, s 30 to 35 across, o −3 to 3 along, rows fy..fy+7 (no top corners). */
function doorAir(x: number, y: number, z: number): boolean {
  const s = x - CX, o = z - CZ;
  if (s < R - TRUNK_WALL - 1 || s > R + 1 || Math.abs(o) > 3) return false;
  if (y < BASE || y > BASE + 7) return false;
  return !(y - BASE >= 6 && Math.abs(o) === 3);
}

/** Columns the walker may use: the walkway, the door, the roots hall (inside the wall) and the well's top. */
function inRegion(x: number, z: number, cells: Set<string>): boolean {
  if (cells.has(`${x},${z}`)) return true;
  if (x === WELL_TOP.x && z === WELL_TOP.z) return true;
  const s = x - CX, o = z - CZ;
  if (Math.hypot(s, o) <= R - TRUNK_WALL) return true;
  return s >= R - TRUNK_WALL - 1 && s <= R + 1 && Math.abs(o) <= 3;
}

/** The walker's breadth-first search over (x, y, z) stands on the real world, 4-way, one block up or down. */
function walk(w: VoxelWorld, from: [number, number, number], to: [number, number, number], cells: Set<string>) {
  const air = (x: number, y: number, z: number) => w.genGet(x, y, z) === AIR;
  const pass = (x: number, y: number, z: number) =>
    inRegion(x, z, cells) && air(x, y, z) && air(x, y + 1, z) && air(x, y + 2, z) && !air(x, y - 1, z);
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const prev = new Map<string, string | null>([[key(...from), null]]);
  const queue: [number, number, number][] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [x, y, z] = queue[i];
    if (x === to[0] && y === to[1] && z === to[2]) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [-1, 0, 1]) {
      const nx = x + dx, ny = y + dy, nz = z + dz, k = key(nx, ny, nz);
      if (prev.has(k) || !pass(nx, ny, nz)) continue;
      prev.set(k, key(x, y, z));
      queue.push([nx, ny, nz]);
    }
  }
  if (!prev.has(key(...to))) return null;
  const path: [number, number, number][] = [];
  for (let k: string | null | undefined = key(...to); k; k = prev.get(k)) path.unshift(k.split(',').map(Number) as [number, number, number]);
  return path;
}

describe('walkway: the route on the real grown tree', () => {
  const cells = new Set(walkwayCells(CX, CZ, SURFACE_Y).map(c => `${c.x},${c.z}`));
  let w: VoxelWorld;
  let route: [number, number, number][] | null;
  beforeAll(() => {
    w = realWorld(true);
    route = walk(w, [WELL_TOP.x, WELL_TOP.stand, WELL_TOP.z], [CX, BASE, CZ], cells);
  });

  it('is connected: the walker reaches the tree\'s centre from the well\'s top on the walkway and its door', () => {
    expect(route).not.toBeNull();
    expect(route![route!.length - 1]).toEqual([CX, BASE, CZ]);
  });

  it('is about 300 blocks long', () => {
    expect(route!.length - 1).toBeGreaterThanOrEqual(290);
    expect(route!.length - 1).toBeLessThanOrEqual(310);
  });

  it('turns twice: east, then south, then west to the door (a one-block sidestep onto the centre row is no turn)', () => {
    // the legs as runs of one direction; a run of fewer than three blocks is a sidestep, not a leg
    const runs: { d: string; n: number }[] = [];
    for (let i = 1; i < route!.length; i++) {
      const [px, , pz] = route![i - 1], [x, , z] = route![i];
      if (x === px && z === pz) continue; // a step up or down, not a turn
      const d = x > px ? 'E' : x < px ? 'W' : z > pz ? 'S' : 'N';
      if (runs.length && runs[runs.length - 1].d === d) runs[runs.length - 1].n++;
      else runs.push({ d, n: 1 });
    }
    expect(runs.filter(r => r.n >= 3).map(r => r.d).join('')).toBe('ESW');
  });

  it('rises once, from the lowest stand clear of floor 0 to the hall\'s floor', () => {
    const stands = new Set(route!.map(p => p[1]));
    expect([...stands].sort()).toEqual([SURFACE_Y, SURFACE_Y + 1]);
    expect(SURFACE_Y - 1).toBeGreaterThan(bandRows(FIRST_FLOOR)[1]);
    // the walk starts on the well's top (168), steps down onto the first leg (167), and rises once (to 168)
    let ups = 0;
    for (let i = 1; i < route!.length; i++) if (route![i][1] > route![i - 1][1]) ups++;
    expect(ups).toBe(1);
  });

  it('ends at the centre: the air of the stand is open, and the floor under it is solid', () => {
    for (const y of [BASE, BASE + 1, BASE + 2]) expect(w.genGet(CX, y, CZ)).toBe(AIR);
    expect(w.genGet(CX, SURFACE_Y, CZ)).not.toBe(AIR);
  });

  it('without the staircase the roots raise their mound on the centre (the reservation is what opens it)', () => {
    const plain = realWorld(false);
    expect(plain.genGet(CX, BASE, CZ)).not.toBe(AIR);
  });
});

describe('walkway: the tunnel', () => {
  const { solid, over } = model();

  it('carves no air below the surface, and its stone sits above the rock', () => {
    for (const [x, y, z, m] of walkwayOps(CX, CZ, SURFACE_Y)) {
      if (m === AIR) expect(y).toBeGreaterThanOrEqual(SURFACE_Y);
      else expect(y).toBeGreaterThanOrEqual(SURFACE_Y + 1);
      expect(x).toBeGreaterThanOrEqual(WALKWAY.FIRST_X - 1);
      expect(z).toBeGreaterThanOrEqual(WALKWAY.LEG_Z[0] - 1);
    }
  });

  it('has stone walls and a roof on the first leg, at both stands', () => {
    // the first leg's rows are LEG_Z (the north strip, issue #891 moved it with the margin); the rise is at RISE_X.
    // stand 168 at RISE_X + 20: air 168 to 170, walls one row either side of the leg, roof at 171
    const z = WALKWAY.LEG_Z[0], x = WALKWAY.RISE_X + 20, xw = WALKWAY.RISE_X - 30;
    expect(solid(x, 168, z - 1)).toBe(true);
    expect(solid(x, 169, z + 2)).toBe(true);
    expect(solid(x, 171, z)).toBe(true);
    expect(solid(x, 168, z)).toBe(false);
    expect(solid(x, 170, z + 1)).toBe(false);
    // stand 167 at RISE_X - 30: air 167 to 169, walls one row either side, roof at 170
    expect(solid(xw, 167, z)).toBe(false);
    expect(solid(xw, 169, z + 1)).toBe(false);
    expect(solid(xw, 168, z - 1)).toBe(true);
    expect(solid(xw, 170, z + 1)).toBe(true);
  });

  it('is enclosed on the east leg (x cx + 58, cx + 59) and on the last leg (z cz − 1, cz): walls and roof of stone', () => {
    const zm = Math.floor((WALKWAY.LEG_Z[0] + CZ) / 2);
    expect(solid(CX + 57, 169, zm)).toBe(true);
    expect(solid(CX + 60, 169, zm)).toBe(true);
    expect(solid(CX + 58, 169, zm)).toBe(false);
    expect(solid(CX + 58, 171, zm)).toBe(true);
    expect(solid(CX + 45, 169, CZ - 2)).toBe(true);
    expect(solid(CX + 45, 169, CZ - 1)).toBe(false);
    expect(solid(CX + 45, 171, CZ - 1)).toBe(true);
  });

  it('keeps the tree\'s east door open: the walker passes its outer wall at stand 168', () => {
    expect(solid(CX + 33, 168, CZ)).toBe(false);
    expect(solid(CX + 33, 169, CZ - 1)).toBe(false);
    expect(over.get(`${CX + WALKWAY.DOOR_X},${BASE},${CZ}`)).toBe(AIR);
  });

  it('uses only the mineral stone for walls and roof, never a new material', () => {
    const used = new Set(walkwayOps(CX, CZ, SURFACE_Y).map(o => o[3]));
    expect([...used].sort()).toEqual([AIR, MAT.stone].sort());
  });
});

describe('walkway: the tree leaves its air alone', () => {
  it('reserves each walkway column\'s three air rows, and the walk through the hall', () => {
    const cells = walkwayCells(CX, CZ, SURFACE_Y);
    const res = walkwayAir(CX, CZ, SURFACE_Y);
    for (const c of cells) for (let dy = 0; dy < 3; dy++) expect(res.has(`${c.x},${c.stand + dy},${c.z}`)).toBe(true);
    for (let dy = 1; dy <= 3; dy++) expect(res.has(`${CX},${SURFACE_Y + dy},${CZ}`)).toBe(true);
  });

  it('keeps the roots from filling the walkway when the staircase is on, and only then', () => {
    const res = walkwayAir(CX, CZ, SURFACE_Y);
    const grow = (on: boolean) => {
      const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
      const rr = new RunRandom(SEED);
      const tree = new GiantTree(w, SURFACE_Y, i => rr.fork('tree', i), () => on);
      tree.grow(0);
      let filled = 0;
      for (const k of res) {
        const [x, y, z] = k.split(',').map(Number);
        if (w.genGet(x, y, z) !== AIR) filled++;
      }
      return filled;
    };
    expect(grow(true)).toBe(0);
    expect(grow(false)).toBeGreaterThan(0);
  });
});
