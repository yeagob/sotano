// The floor fingerprint (RUN-SAVE §9.3): a 32-bit hash of each carved floor's band, taken right after the carve. A resumed
// run compares the fingerprints of its regenerated floors before it applies the saved log, so a generator change that
// is not bumped is caught before any save is applied.

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { ROOTS_CURVE_LEGACY } from '../src/content/tables/roots-mastery';
import { bandOf, bandRows, FIRST_FLOOR, floorFingerprint, floorY, LAST_FLOOR } from '../src/world/floor';
import { carveNext, startRun } from './helpers/carve-run';

// The fingerprints of the carved floors 0 to 9 of three fixed seeds (0xBEEF, 0xC0FFEE and 42, the seeds the other
// tests use), each taken right after its floor is carved. They belong to GEN_VERSION 51 (src/core/seed.ts): a
// replay must preserve these exact numbers, including the historical Roots reward curve in those saves.
const GOLDEN: Record<number, number[]> = {
  0xBEEF: [176529989, 3146174893, 1976214174, 1996674882, 875545804, 2464042753, 1976095575, 3691005228, 964377343, 841609415],
  0xC0FFEE: [4139454484, 3004637213, 760945308, 1482687722, 3352110656, 1845155958, 2564545752, 3247690168, 3833377597, 844227518],
  42: [3305639269, 1152421826, 795068408, 3358708396, 2061748779, 1409897677, 206962555, 2610993307, 1554024355, 2051069840],
};

const V50: Record<number, number[]> = {
  0xBEEF: [176529989, 3146174893, 2752745746, 1996674882, 674872552, 2464042753, 580014443, 3691005228, 1231979977, 841609415],
  0xC0FFEE: [4139454484, 3004637213, 2083199672, 1482687722, 3866680534, 1845155958, 1117295268, 3247690168, 2067289729, 844227518],
  42: [3305639269, 1152421826, 1113821868, 3358708396, 2013277275, 1409897677, 1640298903, 2610993307, 4058456343, 2051069840],
};

// The same three seeds at GEN_VERSION 64 (issue #488): the deep pacing changes floors 8 and 9 only, so floors 0 to 7
// match generation 63's carve. Re-record only with a generation bump.
const V64: Record<number, number[]> = {
  0xBEEF: [4046647207, 3239794041, 1636625361, 2612492537, 2596666434, 2721485727, 3843881298, 1889072528, 3953891322, 376024203],
  0xC0FFEE: [3653640607, 10058663, 116331839, 499552880, 165286588, 1628571761, 1726896271, 2116389364, 2244484005, 1373242821],
  42: [3065116524, 2671879465, 2009271865, 3668965020, 2099347451, 397200179, 416558219, 4020444965, 4208894317, 2025977163],
};

function carvedFingerprints(seed: number, version: number): number[] {
  const run = startRun(seed, version, ROOTS_CURVE_LEGACY);
  for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) carveNext(run, k);
  return run.fingerprints;
}

describe('floor fingerprint', () => {
  it('the original v50 goldens are reproduced exactly, including all four legacy laboratory floors', { timeout: 60000 }, () => {
    for (const seed of [0xBEEF, 0xC0FFEE, 42]) expect(carvedFingerprints(seed, 50)).toEqual(V50[seed]);
  });
  it('golden: generation 64 keeps its fingerprints and differs from 63 only on floors 8 and 9', { timeout: 60000 }, () => {
    for (const seed of [0xBEEF, 0xC0FFEE, 42]) {
      const v63 = carvedFingerprints(seed, 63), v64 = carvedFingerprints(seed, 64);
      expect(v64, `seed ${seed.toString(16)}`).toEqual(V64[seed]);
      expect(v64.slice(0, 8)).toEqual(v63.slice(0, 8));
      expect(v64.slice(8)).not.toEqual(v63.slice(8));
    }
  });
  it('a floor\'s band is the sixteen rows bandOf gives to that floor', () => {
    for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) {
      const [y0, y1] = bandRows(k);
      expect(y1 - y0 + 1).toBe(16);
      for (let y = y0; y <= y1; y++) expect(bandOf(y), `floor ${k}, row ${y}`).toBe(k);
      expect(floorY(k)).toBeGreaterThanOrEqual(y0);
      expect(floorY(k)).toBeLessThanOrEqual(y1);
    }
  });

  it('golden: the carved floors of three fixed seeds keep their fingerprints (GEN_VERSION 51)', { timeout: 60000 }, () => {
    for (const seed of [0xBEEF, 0xC0FFEE, 42]) {
      expect(carvedFingerprints(seed, 51), `seed ${seed.toString(16)}`).toEqual(GOLDEN[seed]);
    }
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
    const run = startRun(0xBEEF, 51, ROOTS_CURVE_LEGACY);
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
