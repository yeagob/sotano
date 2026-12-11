import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { createIceTemple } from '../src/world/ice-temple';
import { Mountains } from '../src/world/mountains';
import { echoable } from '../src/content/echo';
import thoughtStopping from '../src/content/items/thoughtstopping';
import guardingTheCentre from '../src/content/items/guarding-the-centre';

describe('the northern ice temple (#662)', () => {
  it('grants the intention-hit practice, not the freeze sphere, and the potion cannot replicate it', () => {
    const { reward } = createIceTemple(42, 119, 74);
    expect(reward.item).toBe(thoughtStopping.id);
    expect(reward.id).toBe('ice:' + thoughtStopping.id);
    expect(thoughtStopping.hooks?.map(h => h.event)).toContain('intentHit');
    expect(echoable(thoughtStopping)).toBe(false);
    expect(reward.item).not.toBe(guardingTheCentre.id);
    expect(guardingTheCentre.stats?.some(s => s.stat === 'freezeSphere')).toBe(true);
    expect(guardingTheCentre.pools).toEqual({ sky: 1 });
  });
  it('is deterministic without consuming a shared roll or repeating one layout for all seeds', () => {
    const a = createIceTemple(24, 100, 100), b = createIceTemple(24, 100, 100), c = createIceTemple(25, 100, 100);
    expect(a.chests).toEqual(b.chests);
    expect(a.reward).toEqual(b.reward);
    expect(c.chests).not.toEqual(a.chests);
    expect(c.entrance).toEqual(a.entrance);
  });

  it('connects both portals and every locked cache without digging, keys or special movement', () => {
    for (let seed = 0; seed < 100; seed++) {
      const { structure: s, chests, reward, entrance } = createIceTemple(seed, -81, 313);
      const floor = entrance.d - 1, startZ = entrance.z - 54;
      const seen = new Set<number>(), queue = [[entrance.x, entrance.z]];
      const index = (x: number,z: number) => x - (entrance.x-27) + 55 * (z-startZ);
      for (let i = 0; i < queue.length; i++) {
        const [x,z] = queue[i], n = index(x,z);
        if (x < entrance.x-27 || x > entrance.x+27 || z < startZ || z > entrance.z || seen.has(n)) continue;
        if (s.at(x, floor, z, -3) <= AIR ||
          s.at(x, floor+1, z, -3) !== AIR || s.at(x, floor+2, z, -3) !== AIR) continue;
        seen.add(n);
        queue.push([x-1,z],[x+1,z],[x,z-1],[x,z+1]);
      }
      expect(seen.size).toBeGreaterThan(2000);
      expect(seen.has(index(entrance.x,startZ))).toBe(true);
      expect(chests.map(c => c.keys)).toEqual([1,1,1,1,2,2,2,2,3,3]);
      expect(new Set(chests.map(c => c.id)).size).toBe(10);
      expect(chests.every(c => /^ice:\d+$/.test(c.id))).toBe(true);
      for (const c of chests) expect(seen.has(index(c.x,c.z)) && c.d === floor + 1).toBe(true);
      for (let z = startZ + 3; z < entrance.z; z += 6)
        for (let x = entrance.x-24; x < entrance.x+27; x += 6)
          expect(seen.has(index(x === reward.x && z === reward.z ? x + 1 : x,z))).toBe(true);
      expect(reward.item).toBe('thoughtstopping');
      expect(reward.id).toBe('ice:thoughtstopping');
      expect(chests.some(c => c.x === reward.x && c.z === reward.z)).toBe(false);
      expect(s.at(reward.x,reward.d-1,reward.z,-3)).toBe(MAT.pedestal);
      expect(s.at(reward.x,reward.d,reward.z,-3)).toBe(AIR);
      expect(s.at(reward.x,reward.d+1,reward.z,-3)).toBe(AIR);
      for (const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]])
        expect(seen.has(index(reward.x+dx,reward.z+dz))).toBe(true);
    }
  });

  it('has a supported open approach from actual dry and frozen ground, in both directions', () => {
    for (const seed of [0, 7, 42, 91, 511]) {
      const cx = WORLD_SIZE.sx >> 1, cz = WORLD_SIZE.sz >> 1;
      const t = new Mountains(new RunRandom(seed).fork('mountains'), cx, cz, SURFACE_Y, WORLD_SIZE);
      const { entrance: e, structure: s } = createIceTemple(seed, cx, cz);
      for (const dir of [-1,1]) {
        let prev = e.d - 1;
        for (let i = 1; i <= 12; i++) {
          const z = (dir === -1 ? e.z-54 : e.z) + i*dir, g = t.height(cx,z);
          const base = Math.max(g, 0); // ice caps every northern lake at sea level
          let top = base;
          for (let d=base; d<=e.d+2; d++) if (s.at(cx,d,z,g) === MAT.ice) top = d;
          expect(Math.abs(top-prev)).toBeLessThanOrEqual(1);
          prev = top;
        }
      }
    }
  });

  it('uses a load-bearing stone and obsidian shell, with genuine skylights and side openings', () => {
    const { entrance: e, structure: s } = createIceTemple(42, 119, 74);
    const floor = e.d - 1;
    const voxel = (x: number,d: number,z: number) => s.at(x,d,z,-3);
    const solid = (x: number,d: number,z: number) => voxel(x,d,z) > AIR;
    let count = 0;
    const q: [number,number,number][] = [], visited = new Set<number>();
    const width = s.x1 - s.x0 + 1, height = s.d1 - s.d0 + 1;
    for (let x=s.x0; x<=s.x1; x++) for (let z=s.z0; z<=s.z1; z++) {
      for (let y=-3; y<=s.d1; y++) if (solid(x,y,z)) count++;
      if (solid(x,-3,z)) q.push([x,-3,z]);
    }
    for (let i=0; i<q.length; i++) {
      const [x,y,z] = q[i];
      if (x<s.x0 || x>s.x1 || z<s.z0 || z>s.z1 || y< -3 || y>s.d1 || !solid(x,y,z)) continue;
      const n = x-s.x0 + width*(y-s.d0+height*(z-s.z0));
      if (visited.has(n)) continue;
      visited.add(n);
      q.push([x-1,y,z],[x+1,y,z],[x,y-1,z],[x,y+1,z],[x,y,z-1],[x,y,z+1]);
    }
    expect(visited.size).toBe(count);
    expect(voxel(e.x-27,floor+31,e.z)).toBe(MAT.diamond ?? MAT.obsidian);
    expect(voxel(e.x-27,floor+35,e.z-54)).toBe(MAT.diamond ?? MAT.obsidian);
    expect(voxel(e.x+12,floor+2,e.z)).toBe(MAT.stone);
    expect(voxel(e.x+16,floor+7,e.z)).toBe(MAT.ice);
    // The true front window crosses the outer relief, not just a painted single face.
    for (let dz=0; dz<=1; dz++) {
      expect(voxel(e.x+12,floor+7,e.z+dz)).toBe(AIR);
      expect(voxel(e.x+14,floor+7,e.z+dz)).toBe(MAT.obsidian);
    }
    expect(voxel(e.x,floor+24,e.z)).toBe(MAT.obsidian);
    expect(voxel(e.x,floor+17,e.z)).toBe(AIR);
    for (const z of [e.z,e.z-54]) for (let dx=-2; dx<=2; dx++) for (let dy=1;dy<=4;dy++)
      expect(voxel(e.x+dx,floor+dy,z)).toBe(AIR);
    for (let x=e.x-24; x<e.x+27; x+=6) for (let z=e.z-51; z<e.z; z+=6)
      expect(voxel(x,floor+11,z)).toBe(AIR);
  });

  it('only inlays diamond into the crowns of the four tallest keeps when that material is registered', () => {
    const { entrance: e, reward, chests, structure: s } = createIceTemple(42, 119, 74);
    const floor = e.d - 1;
    const diamond = MAT.diamond;
    const crowns = new Map<string, number>();
    for (let x=s.x0; x<=s.x1; x++) for (let z=s.z0; z<=s.z1; z++) for (let y=s.d0; y<=s.d1; y++) {
      if (s.at(x,y,z,-3) !== diamond) continue;
      const east = x > e.x, south = z > e.z-27;
      expect(Math.abs(x - (e.x + (east ? 27 : -27)))).toBeLessThanOrEqual(2);
      expect(Math.abs(z - (south ? e.z : e.z-54))).toBeLessThanOrEqual(2);
      expect(y-floor).toBeGreaterThanOrEqual(south ? 22 : 26);
      const key = east + ':' + south;
      crowns.set(key,(crowns.get(key) ?? 0)+1);
    }
    expect(crowns.size).toBe(diamond === undefined ? 0 : 4);
    for (const n of crowns.values()) expect(n).toBeLessThanOrEqual(40);
    for (const {x,z,d} of [...chests,reward]) {
      expect(s.at(x,d,z,-3)).toBe(AIR);
      expect(s.at(x,d-1,z,-3)).not.toBe(diamond);
    }
  });
});
