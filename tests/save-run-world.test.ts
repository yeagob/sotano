// The world part of the run save, round trip (RUN-SAVE §7, §13): a scripted run is played on the world the game builds
// (floors carved in turn, the log on, blocks broken and placed, a floor carved during play, the surface dug), then the
// snapshot is taken, encoded to JSON, parsed, and written onto a fresh world regenerated from the same seed. The arrays
// are byte-equal and a second snapshot equals the first. A fingerprint that does not match discards the save.
//
// The Game itself cannot be built in Node (WebGL, the DOM), so Game.snapshot and Game.resume are not run here; this is
// the same world code they call (captureWorld, restoreWorld), on the world `Game.begin` and `Game.carve` build.

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { bandRows, FIRST_FLOOR } from '../src/world/floor';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { captureWorld, fingerprintMismatch, restoreWorld } from '../src/save/run-world';
import { carveNext, startRun, type CarveRun } from './helpers/carve-run';
import { sampleSnapshot } from './helpers/run-snapshot';

/** A scripted run: floors 0 and 1 carved at the start, play digs and builds, floor 2 carved during play, more play. */
function playRun(seed: number): { run: CarveRun; order: number[] } {
  const run = startRun(seed);
  const order = [FIRST_FLOOR, FIRST_FLOOR + 1];
  for (const k of order) carveNext(run, k);
  run.w.enableLog();
  const rng = new RunRandom(seed).fork('scripted-play');
  const edit = (k: number, n: number) => {
    const [y0, y1] = bandRows(k);
    for (let i = 0; i < n; i++) {
      const x = rng.int(2, run.w.sx - 3), y = rng.int(y0, y1), z = rng.int(2, run.w.sz - 3);
      run.w.set(x, y, z, run.w.get(x, y, z) === AIR ? MAT.brick : AIR);
    }
  };
  edit(FIRST_FLOOR, 300);
  edit(FIRST_FLOOR + 1, 300);
  carveNext(run, FIRST_FLOOR + 2);
  order.push(FIRST_FLOOR + 2);
  edit(FIRST_FLOOR + 2, 300);
  // the surface outside the array (the mountains' exceptions)
  const m = run.w.terrain!;
  for (let i = 0; i < 40; i++) {
    const x = -1 - rng.int(0, 40), z = rng.int(-50, 50), y = m.surfaceY + m.height(x, z);
    run.w.set(x, y, z, AIR);
  }
  return { run, order };
}

function freshRun(seed: number, order: readonly number[]): CarveRun {
  const run = startRun(seed);
  for (const k of order) carveNext(run, k);
  return run;
}

describe('the world part of the run save (RUN-SAVE §7)', () => {
  it('round trip: play, snapshot, JSON, parse, regenerate, restore: byte-equal arrays and an equal second snapshot', { timeout: 120000 }, () => {
    for (const seed of [0xBEEF, 42]) {
      const { run: live, order } = playRun(seed);
      const first = { ...sampleSnapshot(), world: captureWorld({ w: live.w, floors: order, stories: [], terrain: live.w.terrain }) };
      expect(live.w.loggedCells().length).toBeGreaterThan(0);
      expect(first.world.terrain.length).toBeGreaterThan(0);
      const parsed = decodeRunSnapshot(encodeRunSnapshot(first));
      expect(parsed).not.toBeNull();

      const fresh = freshRun(seed, parsed!.world.floors);
      const done = restoreWorld(fresh.w, parsed!.world);
      expect(done.ok, `seed ${seed}`).toBe(true);
      expect(Buffer.from(fresh.w.data).equals(Buffer.from(live.w.data)), `seed ${seed}: arrays byte-equal`).toBe(true);
      const second = { ...parsed!, world: captureWorld({ w: fresh.w, floors: parsed!.world.floors, stories: [], terrain: fresh.w.terrain }) };
      expect(second).toEqual(first);
      if (done.ok) expect(done.changed.length).toBeGreaterThan(0);
    }
  });

  it('a fingerprint that does not match discards the save and changes nothing', { timeout: 60000 }, () => {
    const { run: live, order } = playRun(0xBEEF);
    const world = captureWorld({ w: live.w, floors: order, stories: [], terrain: live.w.terrain });
    world.fingerprints[1] = (world.fingerprints[1] + 1) >>> 0;
    const fresh = freshRun(0xBEEF, order);
    const before = Uint8Array.from(fresh.w.data);
    expect(fingerprintMismatch(fresh.w, world)).toBe(1);
    expect(restoreWorld(fresh.w, world)).toEqual({ ok: false, reason: 'fingerprint' });
    expect(Buffer.from(fresh.w.data).equals(Buffer.from(before))).toBe(true);
    expect(fresh.w.terrain!.exportEdits()).toEqual([]);
  });

  it('a world regenerated from another seed does not match', { timeout: 60000 }, () => {
    const { run: live, order } = playRun(0xBEEF);
    const world = captureWorld({ w: live.w, floors: order, stories: [], terrain: live.w.terrain });
    expect(restoreWorld(freshRun(0xC0FFEE, order).w, world)).toEqual({ ok: false, reason: 'fingerprint' });
  });
});
