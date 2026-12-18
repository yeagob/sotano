import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { GEN_VERSION } from '../src/core/seed';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { RunRandom } from '../src/core/rng';
import { LANDSCAPE_RADIUS, LANDSCAPE_STEP, meshExteriorLandscape } from '../src/world/exterior-landscape';
import { Mountains } from '../src/world/mountains';
import { SEA } from '../src/world/void';
import { CHUNK, VoxelWorld } from '../src/world/world';
import {
  landmarkTree, meshTreeLandmark, outsideTree, treeCoarseWeight, treeGrandeur, treeGroundContact, treeLandmarkBounds, treeLandmarkStory, treeLodStep, treeNativeRows,
  TREE_CONTACT_SIZE, TREE_LANDMARK_HYSTERESIS, TREE_LANDMARK_SWITCH,
} from '../src/world/tree-landmark';

const source = { ...WORLD_SIZE, surfaceY: SURFACE_Y, seed: 163, generation: GEN_VERSION, walkway: true };
const bounds = treeLandmarkBounds(source);

describe('the giant tree as a distant landmark', () => {
  it('uses the actual chunk coordinates and only represents the wooden tree, not the star pads', () => {
    expect(Object.values(bounds).every(x => x % CHUNK === 0)).toBe(true);
    expect(treeLandmarkStory(SURFACE_Y, SURFACE_Y)).toBe(-1);
    expect(treeLandmarkStory(SURFACE_Y + 1, SURFACE_Y)).toBe(0);
    expect(treeLandmarkStory(SURFACE_Y + 145, SURFACE_Y)).toBe(5);
    expect(treeLandmarkStory(SURFACE_Y + 147, SURFACE_Y)).toBe(-1);
    expect(outsideTree(29, SURFACE_Y + 2, SURFACE_Y)).toBe(false);
    expect(outsideTree(35, SURFACE_Y + 2, SURFACE_Y)).toBe(true);
    expect(outsideTree(45, SURFACE_Y + 122, SURFACE_Y)).toBe(false);
    expect(outsideTree(60, SURFACE_Y + 122, SURFACE_Y)).toBe(true);
  });

  it('retains the full height and branches at both resolutions, with substantially fewer distant triangles', () => {
    const w = landmarkTree(source);
    const near = meshTreeLandmark(w, source, 2), far = meshTreeLandmark(w, source, 4);
    const contact = treeGroundContact(w, source), half = TREE_CONTACT_SIZE >> 1;
    const cx = source.sx >> 1, cz = source.sz >> 1, y = SURFACE_Y + 1;
    let rootTips = 0, taperedGrass = 0, crownShadow = 0;
    for (let z = 0; z < TREE_CONTACT_SIZE; z++) for (let x = 0; x < TREE_CONTACT_SIZE; x++) {
      const m = w.get(cx - half + x, y, cz - half + z);
      const shade = contact[x + z * TREE_CONTACT_SIZE];
      if (m === MAT.rootbark && Math.hypot(x - half, z - half) >= 38) {
        expect(shade).toBe(255);
        rootTips++;
      }
      if (shade > 0 && shade < 255 && m !== MAT.rootbark) taperedGrass++;
      if (shade > 20 && z > half + 105 && m !== MAT.rootbark) crownShadow++;
    }
    expect(rootTips).toBeGreaterThan(10);
    expect(taperedGrass).toBeGreaterThan(400);
    expect(crownShadow).toBeGreaterThan(600);
    expect(contact[0]).toBe(0);
    expect(contact[contact.length - 1]).toBe(0);
    for (const m of [near, far]) {
      expect(m.positions.reduce((low, h, i) => i % 3 === 1 ? Math.min(low, h) : low, Infinity)).toBe(y);
      let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
      for (let i = 0; i < m.positions.length; i += 3) {
        const [x, y] = m.positions.subarray(i, i + 2);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      }
      expect(minY).toBeLessThanOrEqual(SURFACE_Y + 1);
      expect(maxY).toBeGreaterThanOrEqual(SURFACE_Y + 141);
      expect(maxY).toBeLessThan(SURFACE_Y + 153);
      expect(maxX - minX).toBeGreaterThanOrEqual(106);
      expect(m.sample).toHaveLength(m.positions.length);
      expect(m.indices.length).toBeGreaterThan(0);
    }
    expect(far.indices.length).toBeLessThan(near.indices.length * 0.53);
    expect(far.indices.length / 3).toBeLessThan(16_000);
    const second = meshTreeLandmark(landmarkTree(source), source, 4);
    expect(second.positions).toEqual(far.positions);
    expect(second.indices).toEqual(far.indices);
  });

  it('grounds the tree and occludes it with the same seeded mountain relief, at a bounded render cost', () => {
    const m = meshExteriorLandscape(source);
    const cx = source.sx >> 1, cz = source.sz >> 1;
    const run = new RunRandom(source.seed, source.generation);
    const terrain = new Mountains(run.fork('mountains'), cx, cz, SURFACE_Y, source, undefined, source.generation);
    expect(m.indices.length / 3).toBeLessThan(75_000);
    expect(m.positions.length / 3).toBe(m.materials.length);
    let sampledRelief = false, sampledSea = false;
    for (let i = 0; i < m.positions.length; i += 3 * 31) {
      const x = m.positions[i], y = m.positions[i + 1], z = m.positions[i + 2];
      const h = terrain.heightOf(x, z), sea = terrain.voidAt(x, z) && h < SEA;
      expect((x - cx + LANDSCAPE_RADIUS) % LANDSCAPE_STEP).toBe(0);
      expect(y).toBeCloseTo(SURFACE_Y + 1 + (sea ? SEA : h) - 0.06, 3);
      if (h > 50) sampledRelief = true;
      if (sea) sampledSea = true;
    }
    const mid = Math.floor(m.materials.length / 2);
    expect(m.positions[mid * 3 + 1]).toBeCloseTo(SURFACE_Y + 1, 0);
    expect(sampledRelief).toBe(true);
    expect(sampledSea).toBe(true);
  });

  it('holds the 500-block crown from 100 to 500, blending on approach', () => {
    expect(treeGrandeur(60)).toBe(0);
    expect(treeGrandeur(100)).toBeCloseTo(treeGrandeur(500), 8);
    expect(treeGrandeur(250)).toBeCloseTo(treeGrandeur(500), 8);
    for (let d = 60; d < 100; d++) {
      expect(treeGrandeur(d + 1)).toBeGreaterThanOrEqual(treeGrandeur(d));
      expect(treeGrandeur(d + 1) - treeGrandeur(d)).toBeLessThan(0.03);
    }
  });

  it('hands off opaque trunk rows only below one hundred blocks', () => {
    expect(treeNativeRows(110, 150)).toBe(0);
    expect(treeNativeRows(100, 150)).toBe(0);
    expect(treeNativeRows(99, 150)).toBe(4);
    expect(treeNativeRows(95, 150)).toBe(75);
    expect(treeNativeRows(90, 150)).toBe(150);
    for (let d = 90; d < 100; d++) expect(treeNativeRows(d, 150)).toBeGreaterThan(treeNativeRows(d + 1, 150));
  });

  it('gives real geometry priority for placements and removals, not generated blocks', () => {
    const w = new VoxelWorld(10, 10, 10);
    w.set(5, 6, 5, MAT.rootbark);
    w.enableLog();
    w.set(5, 1, 5, MAT.brick);
    w.set(0, 6, 0, MAT.brick);
    expect(w.hasPlayEditsInTree(5, 5, 5, 4, 3)).toBe(false);
    w.set(5, 6, 5, AIR);
    expect(w.hasPlayEditsInTree(5, 5, 5, 4, 3)).toBe(true);
    w.set(5, 6, 5, MAT.rootbark);
    w.set(6, 7, 5, MAT.brick);
    expect(w.hasPlayEditsInTree(5, 5, 5, 4, 3)).toBe(true);
  });

  it('does not toggle the distance tier back and forth at the threshold', () => {
    expect(treeLodStep(TREE_LANDMARK_SWITCH + 1, 2)).toBe(2);
    expect(treeLodStep(TREE_LANDMARK_SWITCH - 1, 4)).toBe(4);
    expect(treeLodStep(TREE_LANDMARK_SWITCH + TREE_LANDMARK_HYSTERESIS + 1, 2)).toBe(4);
    expect(treeLodStep(TREE_LANDMARK_SWITCH - TREE_LANDMARK_HYSTERESIS - 1, 4)).toBe(2);
  });
});

it('crossfades the tree continuously across the existing LOD window', () => {
  expect(treeCoarseWeight(74)).toBe(0);
  expect(treeCoarseWeight(82)).toBe(0.5);
  expect(treeCoarseWeight(90)).toBe(1);
  for (let d = 74; d < 90; d++) {
    const step = treeCoarseWeight(d + 1) - treeCoarseWeight(d);
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThan(0.095);
  }
});
