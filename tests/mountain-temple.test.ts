import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { mountainTempleChests, mountainTempleEntrance, mountainTemplePractice, mountainTempleStructure } from '../src/world/mountain-temple';
import { Mountains } from '../src/world/mountains';

const mountain = (seed: number) => new Mountains(new RunRandom(seed).fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, SURFACE_Y, WORLD_SIZE);
const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** Walk the actual baked terrain with two-block headroom, one-block steps, and solid locked boxes.
 *  Stay on the interior floor (no roof/fly shortcut); the route cannot spend keys to open a path. */
describe('the mountain labyrinth (#663)', () => {
  for (const seed of [0, 7, 42, 0xBEEF, 0xF00D, 0x7fffffff]) it('has a walkable summit and treasure galleries, seed ' + seed, () => {
    const m = mountain(seed), t = m.biomes.temple, { x: tx, z: tz, floor } = t;
    const structure = mountainTempleStructure(tx, tz, floor);
    const slot = m.biomes.structures.findIndex(s => s.key === 'temple');
    m.biomes.structures[slot] = structure;
    const boxes = mountainTempleChests(tx, tz, floor);
    expect(new Set(boxes.map(b => b.id)).size).toBe(12);
    expect(boxes.map(b => b.keys).sort()).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    const boxAt = new Set(boxes.map(b => (b.x - tx) + ',' + (b.z - tz)));
    const block = (u: number, d: number, w: number) => m.block(tx + u, SURFACE_Y + d, tz + w);
    const walkable = (u: number, d: number, w: number) => !boxAt.has(u + ',' + w)
      && block(u, d - 1, w) !== AIR && block(u, d, w) === AIR && block(u, d + 1, w) === AIR;
    const start = mountainTempleEntrance(tx, tz, floor);
    expect(walkable(start.x - tx, start.d, 0)).toBe(true);
    const queue: [number, number, number][] = [[start.x - tx, start.d, 0]];
    const seen = new Map<string, number>();
    seen.set((start.x - tx) + ',0', start.d);
    for (let k = 0; k < queue.length; k++) {
      const [u, d, w] = queue[k];
      for (const [du, dw] of dirs) {
        const a = u + du, b = w + dw, key = a + ',' + b;
        if (Math.max(Math.abs(a), Math.abs(b)) > 28 || seen.has(key)) continue;
        for (const dd of [0, 1, -1]) if (walkable(a, d + dd, b)) {
          seen.set(key, d + dd); queue.push([a, d + dd, b]); break;
        }
      }
    }
    for (let i = -24; i <= 24; i += 8) for (let j = -24; j <= 24; j += 8) expect(seen.has(i + ',' + j), 'gallery ' + i + ',' + j).toBe(true);
    expect(block(0, floor + 7, 0)).toBe(MAT.starstone);
    expect(seen.get('0,0')).toBe(floor + 8);
    const practice = mountainTemplePractice(tx, tz, floor);
    expect(practice).toMatchObject({ id: 'mountain:selfefficacy', item: 'selfefficacy' });
    const px = practice.x - tx, pz = practice.z - tz;
    expect(block(px, practice.d - 1, pz)).toBe(MAT.pedestal);
    expect(block(px, practice.d, pz)).toBe(AIR);
    expect(block(px, practice.d + 1, pz)).toBe(AIR);
    expect(seen.get(px + ',' + pz)).toBe(practice.d);
    for (const box of boxes) {
      const u = box.x - tx, w = box.z - tz;
      expect(block(u, box.d - 1, w)).not.toBe(AIR);
      expect(block(u, box.d, w)).toBe(AIR);
      expect(block(u, box.d + 1, w)).toBe(AIR);
      expect(dirs.some(([a, b]) => Math.abs((seen.get((u + a) + ',' + (w + b)) ?? -9999) - box.d) <= 1)).toBe(true);
    }
    for (const [du, dw] of dirs) {
      let d = seen.get((28 * du) + ',' + (28 * dw))!;
      for (let c = 29; c <= 39; c++) {
        const u = c * du, w = c * dw;
        const next = [d, d - 1, d + 1].find(v => walkable(u, v, w));
        expect(next, 'unbroken approach ' + u + ',' + w).toBeDefined();
        d = next!;
      }
    }
  });

  it('uses local stone frames, small ceiling frost patches, and keeps loose earth away from approaches', () => {
    const m = mountain(7), t = m.biomes.temple, s = mountainTempleStructure(t.x, t.z, t.floor);
    const sample = (u: number, y: number, w: number) => s.at(t.x + u, t.floor + y, t.z + w, m.height(t.x + u, t.z + w));
    for (let d = -8; d <= -4; d++) for (let w = -1; w <= 1; w++) expect(sample(28, d, w)).toBe(AIR);
    for (let d = -8; d <= -5; d++) expect(sample(28, d, 2)).toBe(MAT.ashlar);
    expect(sample(6, 3, -16)).toBe(MAT.ice);
    expect(sample(6, 4, -16)).toBe(MAT.flagstone);
    expect(sample(6, 2, -16)).toBe(AIR);
    expect(sample(8, 3, -16)).toBe(AIR); // the skylight is still open

    let ice = 0, timber = 0, soil = 0;
    for (let u = -28; u <= 28; u++) for (let w = -28; w <= 28; w++) {
      const c = Math.max(Math.abs(u), Math.abs(w));
      const d = 6 - Math.min(15, Math.floor(c * 0.65));
      const ground = m.height(t.x + u, t.z + w);
      for (let y = -32; y <= 23; y++) {
        const mat = s.at(t.x + u, t.floor + y, t.z + w, ground);
        if (mat === MAT.ice) { ice++; expect(y).toBeGreaterThan(d + 4); }
        if (mat === MAT.log) { timber++; expect(y).toBeGreaterThan(d + 4); }
        if (mat === MAT.loam) { soil++; expect(y).toBeLessThanOrEqual(d - 4); expect(Math.min(Math.abs(u), Math.abs(w))).toBeGreaterThan(2); }
        expect(mat).not.toBe(MAT.slate);
      }
    }
    expect(ice).toBeGreaterThan(0);
    expect(ice).toBeLessThan(80);
    expect(timber).toBeGreaterThan(0);
    expect(timber).toBeLessThan(35);
    expect(soil).toBeGreaterThan(0);
  });

  it('rebuilds the same stone and treasure without consuming the shared RNG, but varies passages across seeds', () => {
    const fingerprint = (seed: number) => {
      const t = mountain(seed).biomes.temple, s = mountainTempleStructure(t.x, t.z, t.floor);
      const openings: number[] = [];
      for (let u = -24; u <= 24; u += 4) for (let w = -24; w <= 24; w += 4) {
        const d = t.floor + 6 - Math.min(15, Math.floor(Math.max(Math.abs(u), Math.abs(w)) * 0.65)) + 2;
        openings.push(s.at(t.x + u, d, t.z + w, t.floor - 1));
      }
      return { openings, boxes: mountainTempleChests(t.x, t.z, t.floor) };
    };
    expect(fingerprint(19)).toEqual(fingerprint(19));
    expect(fingerprint(19).openings).not.toEqual(fingerprint(20).openings);
  });
});
