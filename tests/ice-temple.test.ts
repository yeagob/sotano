import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { createIceTemple } from '../src/world/ice-temple';
import { Mountains } from '../src/world/mountains';

describe('the northern ice temple (#662)', () => {
  it('is deterministic without consuming a shared roll or repeating one layout for all seeds', () => {
    const a = createIceTemple(24, 100, 100), b = createIceTemple(24, 100, 100), c = createIceTemple(25, 100, 100);
    expect(a.chests).toEqual(b.chests);
    expect(c.chests).not.toEqual(a.chests);
    expect(c.entrance).toEqual(a.entrance);
  });

  it('connects both portals and every locked cache without digging, keys or special movement', () => {
    for (let seed = 0; seed < 100; seed++) {
      const { structure: s, chests, entrance } = createIceTemple(seed, -81, 313);
      const floor = entrance.d - 1, startZ = entrance.z - 54;
      const seen = new Set<number>(), queue = [[entrance.x, entrance.z]];
      const index = (x: number,z: number) => x - (entrance.x-27) + 55 * (z-startZ);
      for (let i = 0; i < queue.length; i++) {
        const [x,z] = queue[i], n = index(x,z);
        if (x < entrance.x-27 || x > entrance.x+27 || z < startZ || z > entrance.z || seen.has(n)) continue;
        if (s.at(x, floor, z, -3) !== MAT.ice ||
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
        for (let x = entrance.x-24; x < entrance.x+27; x += 6) expect(seen.has(index(x,z))).toBe(true);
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
});

