import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { GEN_VERSION } from '../src/core/seed';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { GiantTree, NEW_TREE_LAYOUT, TREE_STORIES, TREE_ZONES, trunkBoundary, type TreeLayout } from '../src/world/tree';
import { landmarkTree, outsideTree } from '../src/world/tree-landmark';
import { VoxelWorld } from '../src/world/world';

const base = SURFACE_Y + 1;
function grown(seed: number, layout: TreeLayout, order = [0, 1, 2, 3, 4, 5]) {
  const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  const run = new RunRandom(seed, GEN_VERSION);
  const t = new GiantTree(w, SURFACE_Y, i => run.fork('tree', i), () => false, GEN_VERSION, () => false, layout);
  for (const i of order) t.grow(i);
  return { t, w };
}

describe('the continuous trunk', () => {
  it('meets the same door and neck and never loses a block of radius at a storey boundary', () => {
    for (const rib of [0, 0.25, 0.5, 0.75, 1]) {
      expect(trunkBoundary(0, rib)).toBe(34.5);
      expect(trunkBoundary(TREE_ZONES.branches, rib)).toBe(20.5);
      for (let h = 1; h <= TREE_ZONES.branches; h++) {
        const drop = trunkBoundary(h - 1, rib) - trunkBoundary(h, rib);
        expect(drop).toBeGreaterThanOrEqual(0);
        expect(drop).toBeLessThan(0.32);
      }
    }
  });

  it('seals every row between entrances and branches and blends fibres on both sides of each seam', () => {
    for (const seed of [1, 42, 163]) {
      const { w, t } = grown(seed, NEW_TREE_LAYOUT);
      const at = (x: number, h: number, z: number) => w.get(t.cx + x, base + h, t.cz + z);
      for (let h = 8; h < TREE_ZONES.branches; h++) {
        const ring = new Set<number>();
        // Even at the most pronounced rib there is an unbroken common
        // annulus between the smooth exterior and the widest interior.
        const outer = trunkBoundary(h), inner = trunkBoundary(h, 1) - 3;
        for (let x = -35; x <= 35; x++) for (let z = -35; z <= 35; z++) {
          const d = Math.hypot(x, z);
          if (d <= outer && d > inner) ring.add(at(x, h, z));
        }
        expect(ring.has(AIR), `seed ${seed} row ${h}`).toBe(false);
        if ([18, 22, 26, 62, 66, 70].includes(h)) {
          expect(ring.has(MAT.log)).toBe(true);
          expect(ring.has(h < 44 ? MAT.rootbark : MAT.oldbark)).toBe(true);
        }
      }
      for (const side of [-1, 1]) for (let s = 31; s <= 35; s++) for (let h = 0; h < 8; h++) {
        for (let o = -3; o <= 3; o++) {
          if (h >= 6 && Math.abs(o) === 3) continue;
          expect(at(side * s, h, o)).toBe(AIR);
          expect(at(o, h, side * s)).toBe(AIR);
        }
      }
    }
  });

  it('keeps the seeded roots, approaches, stair clearances and every voxel from the branch hall up', () => {
    const old = grown(42, { ...NEW_TREE_LAYOUT, taperedTrunk: false }), next = grown(42, NEW_TREE_LAYOUT);
    const { t, w } = next;
    let outside = 0, overwritten = 0;
    for (let k = 0; k < w.data.length; k++) {
      const a = old.w.data[k], b = w.data[k];
      if (a === b) continue;
      const [x, y, z] = w.coords(k);
      if (y < base || y >= base + TREE_ZONES.branches) overwritten++;
      const dx = Math.abs(x - t.cx), dz = Math.abs(z - t.cz);
      if (Math.hypot(dx, dz) <= 34.5) continue;
      outside++;
      if (a !== AIR || b !== MAT.rootbark || Math.min(dx, dz) < 9 || dx > 51 || dz > 34 || y >= base + 18) overwritten++;
    }
    expect(outside).toBeGreaterThan(0);
    expect(outside).toBeLessThan(2500);
    expect(overwritten).toBe(0);
    for (let i = 0; i < 4; i++) {
      expect(t.stairAt(i)).toEqual(old.t.stairAt(i));
      expect(t.laboratory(i)).toEqual(old.t.laboratory(i));
      for (const [x, y, z] of t.stairCells(i)) for (let h = 0; h <= 3; h++)
        expect(w.get(x, y + h, z)).toBe(old.w.get(x, y + h, z));
      expect(old.t.hallSection(i)).toEqual({ r: TREE_STORIES[i].r, wall: 3 });
      const section = t.hallSection(i);
      expect(section.wall).toBeGreaterThanOrEqual(3);
      expect(section.wall).toBeLessThanOrEqual(4);
      expect(outsideTree(section.r - section.wall - 1, base + TREE_STORIES[i].y0 + 2, SURFACE_Y, t.layout)).toBe(false);
    }
  });

  it('uses the saved shape in the worker independently of the order in which the player approaches floors', () => {
    for (const layout of [{}, NEW_TREE_LAYOUT]) {
      const local = grown(42, layout, [3, 0, 4, 2, 5, 1]);
      const far = landmarkTree({ ...WORLD_SIZE, surfaceY: SURFACE_Y, seed: 42, generation: GEN_VERSION, walkway: false, layout });
      expect(Buffer.from(far.data.buffer).equals(Buffer.from(local.w.data.buffer))).toBe(true);
    }
  });
});
