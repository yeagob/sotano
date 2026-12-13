// The dungeon's changes survive a save (RUN-SAVE §7): carve the floors as the game does, play with the log on (breaks,
// placements, cells set back to their generated block), carve the rest during play, encode the log, then regenerate a
// fresh world from the same seed in the same carving order and replay the log. The arrays must be byte-equal and every
// floor's fingerprint must match the one taken when it was carved.

import { describe, expect, it } from 'vitest';
import { MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { decodeVoxelLog, encodeVoxelLog, VOXEL_LOG_MAX_ENTRY_BYTES } from '../src/save/voxel-log';
import { FIRST_FLOOR, LAST_FLOOR, SURFACE_Y } from '../src/world/floor';
import type { VoxelWorld } from '../src/world/world';
import { carveNext, startRun, type CarveRun } from './helpers/carve-run';

const PLACEABLE = [MAT.stone, MAT.brick, MAT.log, MAT.dirt];

/** Random play edits through `set`, the path the game takes: breaks, placements, and a cell broken and set back. */
function play(w: VoxelWorld, seed: number, count: number): void {
  const rng = new RunRandom(seed).fork('play');
  for (let n = 0; n < count; n++) {
    const x = rng.int(0, w.sx - 1), y = rng.int(1, SURFACE_Y + 8), z = rng.int(0, w.sz - 1);
    const r = rng.next();
    if (r < 0.4) w.set(x, y, z, 0);
    else if (r < 0.9) w.set(x, y, z, PLACEABLE[rng.int(0, PLACEABLE.length - 1)]);
    else {
      const generated = w.generatedAt(w.idx(x, y, z));
      w.set(x, y, z, 0);
      w.set(x, y, z, generated);
    }
  }
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;
}

describe('a run\'s world survives a save: play, log, regenerate, replay', () => {
  for (const seed of [0xBEEF, 0xC0FFEE, 42]) {
    it(`seed ${seed.toString(16)}: the replayed world is byte-equal and its floors keep their fingerprints`, { timeout: 120000 }, () => {
      // the live run: the first floors carved, then play with the log on, then the rest carved during play
      const live: CarveRun = startRun(seed);
      for (let k = FIRST_FLOOR; k < 5; k++) carveNext(live, k);
      live.w.enableLog();
      play(live.w, seed, 6000);
      const beforeCarve = live.w.loggedCells();
      for (let k = 5; k <= LAST_FLOOR; k++) carveNext(live, k);
      const log = live.w.loggedCells();

      // generation is never logged: carving the rest only removes entries (a later carve wins), and adds none
      const logged = new Set(beforeCarve.map(([i]) => i));
      for (const [i] of log) expect(logged.has(i), `cell ${i} logged by a carve`).toBe(true);
      expect(log.length).toBeLessThan(beforeCarve.length);
      expect(log.length).toBeGreaterThan(0);

      // the saved form: the log goes through the codec and back
      const bytes = encodeVoxelLog(log);
      expect(bytes.length).toBeLessThanOrEqual(VOXEL_LOG_MAX_ENTRY_BYTES * log.length);
      const saved = decodeVoxelLog(bytes);
      expect(saved).toEqual(log);

      // the resume: the same seed, the same carving order, then the saved log
      const resumed: CarveRun = startRun(seed);
      for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) carveNext(resumed, k);
      expect(resumed.fingerprints).toEqual(live.fingerprints);
      resumed.w.applyLog(saved!);

      expect(sameBytes(resumed.w.data, live.w.data), 'blocks').toBe(true);
      expect(sameBytes(resumed.w.elemSnapshot(), live.w.elemSnapshot()), 'elements').toBe(true);
      expect(resumed.w.loggedCells()).toEqual(log);
    });
  }
});
