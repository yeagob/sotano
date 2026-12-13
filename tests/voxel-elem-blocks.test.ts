import { describe, expect, it } from 'vitest';
import { CHUNK, VoxelWorld } from '../src/world/world';

// The element layer is stored in CHUNK³ blocks that exist only where an element was written. These checks hold the
// block store to a dense reference: the snapshot, the padded copy the mesher reads, and the zero-write rule.
describe('the element layer stored in blocks (src/world/world.ts)', () => {
  // sizes that are not multiples of CHUNK, so the edge chunks are partly outside the array
  const SX = 40, SY = 30, SZ = 40;

  const filled = () => {
    const w = new VoxelWorld(SX, SY, SZ);
    for (let z = 0; z < SZ; z++) for (let y = 0; y < SY; y++) for (let x = 0; x < SX; x++) {
      if ((x * 7 + y * 3 + z * 5) % 11 === 0) w.elemPut(w.idx(x, y, z), 1 + ((x + y + z) % 200));
    }
    return w;
  };

  it('a zero write into a block that was never allocated allocates nothing', () => {
    const w = new VoxelWorld(SX, SY, SZ);
    w.elemPut(w.idx(3, 4, 5), 0);
    w.setElemByte(3, 4, 5, 0);
    expect(w.elemBytes()).toBe(0);
    expect(w.elemAt(3, 4, 5)).toBe(0);
  });

  it('the first non-zero write allocates one block, and reads back through every accessor', () => {
    const w = new VoxelWorld(SX, SY, SZ);
    w.elemPut(w.idx(3, 4, 5), 9);
    expect(w.elemBytes()).toBe(CHUNK * CHUNK * CHUNK);
    expect(w.elemAt(3, 4, 5)).toBe(9);
    expect(w.elemAtIndex(w.idx(3, 4, 5))).toBe(9);
    expect(w.elemAt(4, 4, 5)).toBe(0);
    w.elemPut(w.idx(3, 4, 5), 0);
    expect(w.elemAt(3, 4, 5)).toBe(0);
  });

  it('the snapshot is the dense layer in index order, the same at every cell', () => {
    const w = filled();
    const snap = w.elemSnapshot();
    expect(snap.length).toBe(SX * SY * SZ);
    for (let z = 0; z < SZ; z++) for (let y = 0; y < SY; y++) for (let x = 0; x < SX; x++) {
      expect(snap[w.idx(x, y, z)], `${x},${y},${z}`).toBe(w.elemAt(x, y, z));
    }
  });

  it('the padded element copy equals the dense reference for every chunk, edges included', () => {
    const w = filled();
    const snap = w.elemSnapshot();
    const P = CHUNK + 2;
    for (let cz = 0; cz < w.ncz; cz++) for (let cy = 0; cy < w.ncy; cy++) for (let cx = 0; cx < w.ncx; cx++) {
      const out = w.paddedChunk(cx, cy, cz, true);
      for (let z = 0; z < P; z++) for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
        const wx = cx * CHUNK - 1 + x, wy = cy * CHUNK - 1 + y, wz = cz * CHUNK - 1 + z;
        const want = w.inside(wx, wy, wz) ? snap[w.idx(wx, wy, wz)] : 0;
        expect(out[x + P * (y + P * z)], `chunk ${cx},${cy},${cz} at ${wx},${wy},${wz}`).toBe(want);
      }
    }
  });
});
