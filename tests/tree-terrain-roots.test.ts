import { describe, expect, it } from 'vitest';
import { MAT } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { floorY, growTreeRoots, SURFACE_Y } from '../src/world/floor';
import { VoxelWorld } from '../src/world/world';
import { GiantTree } from '../src/world/tree';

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
