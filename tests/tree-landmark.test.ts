import { describe, expect, it } from 'vitest';
import { GEN_VERSION } from '../src/core/seed';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { CHUNK } from '../src/world/world';
import {
  landmarkTree, meshTreeLandmark, outsideTree, treeLandmarkBounds, treeLandmarkStory, treeLodStep,
  TREE_LANDMARK_HYSTERESIS, TREE_LANDMARK_SWITCH,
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
    for (const m of [near, far]) {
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

  it('does not toggle the distance tier back and forth at the threshold', () => {
    expect(treeLodStep(TREE_LANDMARK_SWITCH + 1, 2)).toBe(2);
    expect(treeLodStep(TREE_LANDMARK_SWITCH - 1, 4)).toBe(4);
    expect(treeLodStep(TREE_LANDMARK_SWITCH + TREE_LANDMARK_HYSTERESIS + 1, 2)).toBe(4);
    expect(treeLodStep(TREE_LANDMARK_SWITCH - TREE_LANDMARK_HYSTERESIS - 1, 4)).toBe(2);
  });
});
