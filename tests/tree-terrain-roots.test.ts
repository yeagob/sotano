import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { floorY, growTreeRoots, SURFACE_Y } from '../src/world/floor';
import { VoxelWorld } from '../src/world/world';
import { GiantTree } from '../src/world/tree';
import { startRun, carveNext } from './helpers/carve-run';

function roots(seed: number) {
  const w = new VoxelWorld(160, SURFACE_Y + 24, 160);
  growTreeRoots(w, new Rng(seed));
  return w;
}

describe('underground tree roots', () => {
  it('are seed-deterministic and taper to a few tips at the top of floor 5', () => {
    const w = roots(42), same = roots(42), other = roots(43);
    expect(w.data).toEqual(same.data);
    expect(w.data).not.toEqual(other.data);
    const count = (y: number) => {
      let n = 0;
      for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) if (w.data[w.idx(x, y, z)] === MAT.rootbark) n++;
      return n;
    };
    expect(count(SURFACE_Y - 2)).toBeGreaterThan(100);
    expect(count(floorY(5) + 13)).toBeGreaterThan(0);
    expect(count(floorY(5) + 13)).toBeLessThan(20);
    expect(count(floorY(5) - 1)).toBe(0);
  });

  it('joins every wooden cell to the tree foot by block faces and preserves bedrock', () => {
    const w = roots(42), queue: number[] = [], seen = new Set<number>();
    const at = (x: number, y: number, z: number) => w.idx(x, y, z);
    for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) {
      const i = at(x, SURFACE_Y - 1, z);
      if (w.data[i] === MAT.rootbark) { queue.push(i); seen.add(i); }
    }
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head], x = i % w.sx, y = Math.floor(i / w.sx) % w.sy, z = Math.floor(i / (w.sx * w.sy));
      for (const [dx, dy, dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]) {
        if (!w.inside(x + dx, y + dy, z + dz)) continue;
        const j = at(x + dx, y + dy, z + dz);
        if (w.data[j] === MAT.rootbark && !seen.has(j)) { seen.add(j); queue.push(j); }
      }
    }
    expect(seen.size).toBe(w.data.reduce((n, m) => n + (m === MAT.rootbark ? 1 : 0), 0));
    const protectedWorld = new VoxelWorld(160, SURFACE_Y + 24, 160);
    protectedWorld.data.fill(MAT.bedrock);
    growTreeRoots(protectedWorld, new Rng(42));
    expect(protectedWorld.data.every(m => m === MAT.bedrock)).toBe(true);
  });
  it('meets the actual grown trunk above ground away from its doors', () => {
    const w = roots(42), before = w.data.slice();
    const tree = new GiantTree(w, SURFACE_Y, i => new Rng(100 + i));
    tree.grow(0);
    let contacts = 0;
    for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) {
      if (before[w.idx(x, SURFACE_Y, z)] === MAT.rootbark && w.data[w.idx(x, SURFACE_Y + 1, z)] === MAT.rootbark) contacts++;
    }
    expect(contacts).toBeGreaterThan(24);
  });

});

// Each exposed root is an intersection with terrain generated before any room was carved.
it('exposes genuine roots in walls, ceilings and floors without adding decorative wood', () => {
  let floorFaces = 0, ceilingFaces = 0, wallFaces = 0, crossings = 0;
  for (const seed of [1, 42, 99, 0xbeef]) {
    const run = startRun(seed);
    const terrain = run.w.data.slice();
    for (let k = 0; k <= 5; k++) carveNext(run, k);
    const faces = run.floors.map(floor => {
      let count = 0;
      for (const room of floor.rooms) {
        for (let row = 0; row < room.d; row++) for (let col = 0; col < room.w; col++) {
          if (!room.open[col + row * room.w]) continue;
          const x = room.x0 + col, z = room.z0 + row;
          for (let y = room.y0; y < room.y0 + room.height; y++) {
            if (run.w.get(x, y, z) !== AIR) continue;
            const neighbours = [[1, 0, 0, 'east'], [-1, 0, 0, 'west'], [0, 0, 1, 'south'], [0, 0, -1, 'north'], [0, 1, 0, 'ceiling'], [0, -1, 0, 'floor']] as const;
            for (const [dx, dy, dz, side] of neighbours) {
              const bx = x + dx, by = y + dy, bz = z + dz;
              if (run.w.get(bx, by, bz) !== MAT.rootbark) continue;
              expect(terrain[run.w.idx(bx, by, bz)], 'exposed voxel belongs to the original root').toBe(MAT.rootbark);
              if (side === 'floor') floorFaces++;
              else if (side === 'ceiling') ceilingFaces++;
              else wallFaces++;
              count++;
            }
          }
          // A single real root crossed this room from floor to ceiling before carving.
          let top = room.y0;
          while (top < room.y0 + room.height + 2 && run.w.get(x, top, z) === AIR) top++;
          if (top <= room.y0 + 2 || run.w.get(x, top, z) !== MAT.rootbark || run.w.get(x, room.y0 - 1, z) !== MAT.rootbark) continue;
          let continuous = true;
          for (let y = room.y0 - 1; y <= top; y++) if (terrain[run.w.idx(x, y, z)] !== MAT.rootbark) continuous = false;
          if (continuous) crossings++;
        }
      }
      return count;
    });
    expect(faces[0]).toBeGreaterThan(20);
    expect(faces[1]).toBeGreaterThan(20);
    expect(faces[0]).toBeGreaterThan(faces[4]);
    expect(faces[5]).toBeLessThan(20);
  }
  expect(floorFaces).toBeGreaterThan(0);
  expect(ceilingFaces).toBeGreaterThan(0);
  expect(wallFaces).toBeGreaterThan(0);
  expect(crossings).toBeGreaterThan(0);
}, 120000);
