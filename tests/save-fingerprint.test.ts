// The floor fingerprint (RUN-SAVE §9.3): a 32-bit hash of each carved floor's band, taken right after the carve. A resumed
// run compares the fingerprints of its regenerated floors before it applies the saved log, so a generator change that
// is not bumped is caught before any save is applied.

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { ROOTS_CURVE_LEGACY } from '../src/content/tables/roots-mastery';
import { bandOf, bandRows, FIRST_FLOOR, floorFingerprint, floorY, LAST_FLOOR } from '../src/world/floor';
import { carveNext, startRun } from './helpers/carve-run';

// The fingerprints of the carved floors 0 to 9 of three fixed seeds (0xBEEF, 0xC0FFEE and 42, the seeds the other
// tests use), each taken right after its floor is carved, with the historical Roots reward curve a resumed run may still
// carry. They belong to GEN_VERSION 69 (src/core/seed.ts), the only generator kept before 1.0 (issue #944): a change to
// them is a change to the world of every current seed, so it bumps GEN_VERSION. Generation 69 (issue #1383) moved floors 1 to 9; floor 0 is unchanged.
const GOLDEN: Record<number, number[]> = {
  0xBEEF: [4046647207, 3806151006, 1791008692, 557716874, 3986136629, 1668372760, 269426617, 4091832744, 3599808473, 1493153496],
  0xC0FFEE: [3653640607, 3692943357, 2101728271, 1573072434, 2046257918, 782149890, 3276921891, 3867753731, 1605637804, 4194511073],
  42: [3065116524, 1218347776, 38504724, 3538015295, 918751547, 2019820044, 3703566702, 14306598, 3203656860, 3490633713],
};

function carvedFingerprints(seed: number, branchOnly = true): number[] {
  const run = startRun(seed, undefined, ROOTS_CURVE_LEGACY, branchOnly);
  for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) carveNext(run, k);
  return run.fingerprints;
}

describe('floor fingerprint', () => {
  it('a floor\'s band is the sixteen rows bandOf gives to that floor', () => {
    for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) {
      const [y0, y1] = bandRows(k);
      expect(y1 - y0 + 1).toBe(16);
      for (let y = y0; y <= y1; y++) expect(bandOf(y), `floor ${k}, row ${y}`).toBe(k);
      expect(floorY(k)).toBeGreaterThanOrEqual(y0);
      expect(floorY(k)).toBeLessThanOrEqual(y1);
    }
  });

  it('golden: the carved floors of three fixed seeds keep their fingerprints (GEN_VERSION 69)', { timeout: 60000 }, () => {
    for (const seed of [0xBEEF, 0xC0FFEE, 42]) {
      expect(carvedFingerprints(seed), `seed ${seed.toString(16)}`).toEqual(GOLDEN[seed]);
    }
  });

  it('keeps the same voxel fingerprints with the legacy branch lottery', { timeout: 60000 }, () => {
    expect(carvedFingerprints(0xBEEF, false)).toEqual(GOLDEN[0xBEEF]);
  });

  it('a block changed in a floor\'s band moves that floor\'s fingerprint and no other', { timeout: 60000 }, () => {
    const run = startRun(0xBEEF);
    for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) carveNext(run, k);
    const before = run.fingerprints.map((_, k) => floorFingerprint(run.w, k));
    const [y0] = bandRows(3);
    const i = run.w.idx(20, y0 + 4, 20);
    run.w.writeBlock(i, run.w.data[i] === AIR ? MAT.brick : AIR);
    const after = before.map((_, k) => floorFingerprint(run.w, k));
    expect(after[3]).not.toBe(before[3]);
    for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) if (k !== 3) expect(after[k], `floor ${k}`).toBe(before[k]);
  });

  it('play before a floor is carved does not move its fingerprint: the generated material is what counts', { timeout: 60000 }, () => {
    const run = startRun(0xBEEF, undefined, ROOTS_CURVE_LEGACY);
    for (let k = FIRST_FLOOR; k < 4; k++) carveNext(run, k);
    run.w.enableLog();
    // play digs and builds in the band of floor 4, before floor 4 is carved
    const [y0, y1] = bandRows(4);
    for (let y = y0; y <= y1; y++) for (let x = 10; x < 40; x += 3) run.w.set(x, y, 12, run.w.data[run.w.idx(x, y, 12)] === AIR ? MAT.brick : AIR);
    expect(run.w.loggedCells().length).toBeGreaterThan(0);
    carveNext(run, 4);
    expect(run.fingerprints[4]).toBe(GOLDEN[0xBEEF][4]);
  });
});
