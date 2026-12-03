// The play-write log (RUN-SAVE §7): its codec (src/save/voxel-log.ts) and the rule that decides which cells the
// world logs (src/world/world.ts). Pure: no DOM, no three.js.

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { decodeVoxelLog, encodeVoxelLog, VOXEL_LOG_MAX_ENTRY_BYTES, VOXEL_LOG_MAX_INDEX, type VoxelLogEntry } from '../src/save/voxel-log';
import { VoxelWorld } from '../src/world/world';

/** A sorted list of distinct random (index, material) pairs below `limit`. */
function randomLog(seed: number, count: number, limit: number): VoxelLogEntry[] {
  const rng = new RunRandom(seed).fork('log');
  const set = new Map<number, number>();
  while (set.size < count) set.set(Math.floor(rng.next() * limit), rng.int(0, 255));
  return [...set].sort((a, b) => a[0] - b[0]);
}

describe('voxel log codec', () => {
  it('round-trips random logs, including the empty one', () => {
    expect(decodeVoxelLog(encodeVoxelLog([]))).toEqual([]);
    for (const [seed, count, limit] of [[1, 300, 3921884], [2, 5000, 3921884], [3, 40, 200], [4, 800, 2 ** 28]] as const) {
      const log = randomLog(seed, count, limit);
      expect(decodeVoxelLog(encodeVoxelLog(log)), `seed ${seed}`).toEqual(log);
    }
  });

  it('delta-codes indices: the first index costs its own varint, adjacent cells cost two bytes each', () => {
    // gap 1000 (two varint bytes) + material; then 99 gaps of 0 (one byte) + material
    const run = Array.from({ length: 100 }, (_, k): VoxelLogEntry => [1000 + k, MAT.stone]);
    expect(encodeVoxelLog(run).length).toBe(3 + 99 * 2);
  });

  it('costs at most five bytes an entry, for any index a world can hold', () => {
    const sparse = randomLog(5, 20000, 3921884);
    expect(encodeVoxelLog(sparse).length).toBeLessThanOrEqual(VOXEL_LOG_MAX_ENTRY_BYTES * sparse.length);
    // a gap of 2^28 - 2 takes four varint bytes: 2 bytes for the first entry, 5 for the far one
    const far: VoxelLogEntry[] = [[0, MAT.stone], [VOXEL_LOG_MAX_INDEX, MAT.brick]];
    expect(encodeVoxelLog(far).length).toBe(2 + VOXEL_LOG_MAX_ENTRY_BYTES);
  });

  it('rejects what is not a log: truncated entries, an overlong varint, an index past the maximum', () => {
    expect(decodeVoxelLog(Uint8Array.of(0x80))).toBeNull();          // a varint that never ends
    expect(decodeVoxelLog(Uint8Array.of(0x05))).toBeNull();          // a gap with no material
    expect(decodeVoxelLog(Uint8Array.of(0x80, 0x80, 0x80, 0x80, 0x01, 0x00))).toBeNull(); // five varint bytes
    expect(decodeVoxelLog(Uint8Array.of(0xff, 0xff, 0xff, 0x7f, 0x00))).toEqual([[VOXEL_LOG_MAX_INDEX, 0]]); // the largest index
    expect(decodeVoxelLog(Uint8Array.of(0xff, 0xff, 0xff, 0x7f, 0x00, 0x00, 0x00))).toBeNull(); // the index after it
  });

  it('refuses to encode entries that are not strictly increasing or are out of range', () => {
    expect(() => encodeVoxelLog([[5, 1], [5, 1]])).toThrow(RangeError);
    expect(() => encodeVoxelLog([[9, 1], [3, 1]])).toThrow(RangeError);
    expect(() => encodeVoxelLog([[1, 256]])).toThrow(RangeError);
    expect(() => encodeVoxelLog([[-1, 0]])).toThrow(RangeError);
  });
});

/** A small world with a generated floor of stone under air, for the log rule. */
function generatedWorld(): VoxelWorld {
  const w = new VoxelWorld(8, 8, 8);
  w.generate(() => { for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) w.writeBlock(w.idx(x, 0, z), MAT.stone); });
  return w;
}

describe('the play-write log rule', () => {
  it('logs nothing until it is turned on, and nothing after it is turned off', () => {
    const w = generatedWorld();
    w.set(1, 1, 1, MAT.brick);
    expect(w.loggedCells()).toEqual([]);
    w.enableLog();
    w.set(2, 1, 1, MAT.brick);
    w.disableLog();
    w.set(3, 1, 1, MAT.brick);
    expect(w.loggedCells()).toEqual([[w.idx(2, 1, 1), MAT.brick]]);
  });

  it('logs play writes as sorted indices with their current material', () => {
    const w = generatedWorld();
    w.enableLog();
    w.set(5, 2, 1, MAT.brick);
    w.set(0, 0, 0, AIR);
    w.set(0, 3, 0, MAT.log);
    expect(w.loggedCells()).toEqual([[w.idx(0, 0, 0), AIR], [w.idx(0, 3, 0), MAT.log], [w.idx(5, 2, 1), MAT.brick]]);
  });

  it('never logs generation, even while the log is on, and a generation write forgets a logged index it overwrites', () => {
    const w = generatedWorld();
    w.enableLog();
    w.generate(() => w.set(4, 4, 4, MAT.brick));
    expect(w.loggedCells()).toEqual([]);
    w.set(3, 3, 3, MAT.brick);                   // play places a block where the generator left air
    w.generate(() => w.set(3, 3, 3, AIR));       // a later carve wins, as it did in the live run
    expect(w.loggedCells()).toEqual([]);
    expect(w.get(3, 3, 3)).toBe(AIR);
  });

  it('a generation write of the same value still forgets the logged index (the carve is the truth)', () => {
    const w = generatedWorld();
    w.enableLog();
    w.set(2, 2, 2, MAT.brick);
    w.generate(() => w.writeBlock(w.idx(2, 2, 2), MAT.brick));
    expect(w.loggedCells()).toEqual([]);
  });

  it('a cell that play sets back to the generated value keeps no entry', () => {
    const w = generatedWorld();
    w.enableLog();
    w.set(6, 3, 6, MAT.brick);                   // generated air, placed
    w.set(6, 3, 6, AIR);                         // broken again: back to its generated value
    expect(w.loggedCells()).toEqual([]);
  });

  it('a placed block keeps its entry even where it equals the generated block (as the sky\'s Placed kind)', () => {
    const w = generatedWorld();
    w.enableLog();
    w.set(2, 0, 2, AIR);                         // breaks the generated stone
    w.set(2, 0, 2, MAT.stone);                   // placed back: equal to the generated block, but a placement
    expect(w.loggedCells()).toEqual([[w.idx(2, 0, 2), MAT.stone]]);
  });

  it('replays a saved log onto a freshly generated world, and the replayed world logs the same cells', () => {
    const live = generatedWorld();
    live.enableLog();
    live.set(1, 2, 1, MAT.brick);
    live.set(2, 0, 2, AIR);
    live.set(2, 0, 2, MAT.stone);
    const saved = live.loggedCells();

    const fresh = generatedWorld();
    expect(fresh.applyLog(saved)).toBe(1);       // the placed stone equals the generated one: no cell changes
    expect(Buffer.compare(Buffer.from(fresh.data), Buffer.from(live.data))).toBe(0);
    expect(fresh.loggedCells()).toEqual(saved);
  });

  it('a replay skips entries outside the box or with a bad material', () => {
    const w = generatedWorld();
    const n = w.applyLog([[-1, MAT.brick], [w.data.length, MAT.brick], [w.idx(1, 1, 1), 300], [w.idx(1, 1, 1), MAT.brick]]);
    expect(n).toBe(1);
    expect(w.loggedCells()).toEqual([[w.idx(1, 1, 1), MAT.brick]]);
  });
});
