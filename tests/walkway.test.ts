// The walkway from the well's top to the giant tree's centre (walkway.ts, issue #522): its length, its turns, its
// rise, its exit at the centre, its walls and roof, and that it is connected from the entrance to the centre.
// The walk runs on a small model of the surface, the tree's east door and its roots hall, built from the walkway's
// own blocks, so the test reads the route and nothing else.

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { bandRows, FIRST_FLOOR, SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { GiantTree, TREE_STORIES, TRUNK_WALL } from '../src/world/tree';
import { walkwayAir, walkwayCells, walkwayOps, WALKWAY } from '../src/world/walkway';
import { VoxelWorld } from '../src/world/world';

const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const WELL_TOP = { x: 5, z: 5, stand: SURFACE_Y + 1 };
const R = TREE_STORIES[0].r;
const BASE = SURFACE_Y + 1;

/** The model: the ground to SURFACE_Y, the tree's trunk ring and its east door, then the walkway's own blocks. */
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

/** The walker's breadth-first search over (x, y, z) stands, 4-way, one block up or down. Returns the route back. */
function walk(from: [number, number, number], to: [number, number, number], cells: Set<string>) {
  const { solid } = model();
  const pass = (x: number, y: number, z: number) =>
    inRegion(x, z, cells) && !solid(x, y, z) && !solid(x, y + 1, z) && !solid(x, y + 2, z) && solid(x, y - 1, z);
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

describe('walkway: the route from the well to the tree', () => {
  const cells = new Set(walkwayCells(CX, CZ, SURFACE_Y).map(c => `${c.x},${c.z}`));
  const route = walk([WELL_TOP.x, WELL_TOP.stand, WELL_TOP.z], [CX, BASE, CZ], cells);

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
    const lowFloor = SURFACE_Y - 1;
    expect(lowFloor).toBeGreaterThan(bandRows(FIRST_FLOOR)[1]);
    // the walk starts on the well's top (168), steps down onto the first leg (167), and rises once (to 168)
    let ups = 0;
    for (let i = 1; i < route!.length; i++) if (route![i][1] > route![i - 1][1]) ups++;
    expect(ups).toBe(1);
  });

  it('ends at the tree\'s centre, inside its roots hall (the hall is the trunk\'s inside, within its wall)', () => {
    expect(CX).toBe(WORLD_SIZE.sx >> 1);
    expect(CZ).toBe(WORLD_SIZE.sz >> 1);
    expect(Math.hypot(0, 0)).toBeLessThanOrEqual(R - TRUNK_WALL);
    expect(route![route!.length - 1]).toEqual([CX, BASE, CZ]);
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
    // stand 168 at x 100 (the rise is at 80): air 168 to 170, walls at z 3 and 6, roof at 171
    expect(solid(100, 168, 3)).toBe(true);
    expect(solid(100, 169, 6)).toBe(true);
    expect(solid(100, 171, 4)).toBe(true);
    expect(solid(100, 168, 4)).toBe(false);
    expect(solid(100, 170, 5)).toBe(false);
    // stand 167 at x 50: air 167 to 169, walls at z 3 and 6, roof at 170
    expect(solid(50, 167, 4)).toBe(false);
    expect(solid(50, 169, 5)).toBe(false);
    expect(solid(50, 168, 3)).toBe(true);
    expect(solid(50, 170, 5)).toBe(true);
  });

  it('is enclosed on the east leg (x cx + 58, cx + 59) and on the last leg (z cz − 1, cz): walls and roof of stone', () => {
    expect(solid(CX + 57, 169, 40)).toBe(true);
    expect(solid(CX + 60, 169, 40)).toBe(true);
    expect(solid(CX + 58, 169, 40)).toBe(false);
    expect(solid(CX + 58, 171, 40)).toBe(true);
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
  it('reserves exactly the walkway\'s three air rows per column', () => {
    const cells = walkwayCells(CX, CZ, SURFACE_Y);
    const res = walkwayAir(CX, CZ, SURFACE_Y);
    expect(res.size).toBe(cells.length * 3);
    for (const c of cells) for (let dy = 0; dy < 3; dy++) expect(res.has(`${c.x},${c.stand + dy},${c.z}`)).toBe(true);
  });

  it('keeps the roots from filling the walkway when the staircase is on, and only then', () => {
    const seed = 0xBEEF;
    const res = walkwayAir(CX, CZ, SURFACE_Y);
    const grow = (on: boolean) => {
      const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
      const rr = new RunRandom(seed);
      const tree = new GiantTree(w, SURFACE_Y, i => rr.fork('tree', i), () => on);
      tree.grow(0);
      let filled = 0, kept = 0;
      for (const k of res) {
        const [x, y, z] = k.split(',').map(Number);
        if (w.genGet(x, y, z) === AIR) kept++; else filled++;
      }
      return { filled, kept };
    };
    const off = grow(false), on = grow(true);
    expect(on.filled).toBe(0);
    expect(off.filled).toBeGreaterThan(0);
  });
});
