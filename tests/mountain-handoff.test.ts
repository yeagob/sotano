import { describe, expect, it } from 'vitest';
import { fillMountainNativeMask, mountainMaskBounds, MOUNTAIN_MASK_ROWS } from '../src/render/mountain-handoff';
import { CHUNK, chunkKey } from '../src/world/world';

const bounds = { x0: -2, z0: 4, nx: 3, nz: 2 };
const width = bounds.nx * bounds.nz;
const cell = (x: number, y: number, z: number) => y * width + x - bounds.x0 + (z - bounds.z0) * bounds.nx;

describe('mountain silhouette native ownership', () => {
  it('covers the entire summit patch at positive and negative world coordinates', () => {
    for (const [x, z] of [[1600.5, 107.5], [-1620.5, -127.5]]) {
      const b = mountainMaskBounds(x, z);
      expect(b.x0 * CHUNK).toBeLessThanOrEqual(x - 128);
      expect(b.z0 * CHUNK).toBeLessThanOrEqual(z - 128);
      expect((b.x0 + b.nx) * CHUNK).toBeGreaterThan(x + 128);
      expect((b.z0 + b.nz) * CHUNK).toBeGreaterThan(z + 128);
      expect(b.nx * b.nz).toBeLessThanOrEqual(18 * 18);
    }
  });

  it('cedes each ready native row and a whole column only after its visible rows are all ready', () => {
    const pixels = new Uint8Array(width * MOUNTAIN_MASK_ROWS);
    const keys = [chunkKey(-2, 10, 4), chunkKey(-2, 11, 4), chunkKey(-1, 10, 4), chunkKey(-1, 9, 4)];
    let ready = new Set([keys[0], keys[2]]);
    fillMountainNativeMask(pixels, bounds, keys, (x, y, z) => ready.has(chunkKey(x, y, z)), 10);
    expect(pixels[cell(-2, 10, 4)]).toBe(255);
    expect(pixels[cell(-2, 11, 4)]).toBe(0);
    expect(pixels[cell(-2, MOUNTAIN_MASK_ROWS - 1, 4)]).toBe(0);
    expect(pixels[cell(-1, MOUNTAIN_MASK_ROWS - 1, 4)]).toBe(255);
    expect(pixels[cell(-1, 9, 4)]).toBe(0);
    expect(pixels[cell(0, MOUNTAIN_MASK_ROWS - 1, 5)]).toBe(0);
    ready = new Set(keys);
    fillMountainNativeMask(pixels, bounds, keys, (x, y, z) => ready.has(chunkKey(x, y, z)), 10);
    expect(pixels[cell(-2, MOUNTAIN_MASK_ROWS - 1, 4)]).toBe(255);
  });

  it('clears evicted columns, keeps unstreamed regions as proxy and does not index outside the patch', () => {
    const pixels = new Uint8Array(width * MOUNTAIN_MASK_ROWS).fill(255);
    fillMountainNativeMask(pixels, bounds, [chunkKey(-3, 10, 4), chunkKey(0, 64, 5), chunkKey(0, 10, 6), chunkKey(0, 12, 5)], () => true, 10);
    expect(pixels[cell(0, 12, 5)]).toBe(255);
    expect(pixels[cell(0, MOUNTAIN_MASK_ROWS - 1, 5)]).toBe(255);
    expect(pixels.reduce((n, p) => n + p, 0)).toBe(510);
  });
});
