// The Roots' mastery curve (issue #902, docs/design/built/levels/roots/REWARDS.md §2): strong for ten levels, then a
// slower and slower exponential up to 100. Pins the curve at the calibration levels the issue names (10, 36-37, 60-70,
// 100), checks it never goes down and that its increments shrink after level 10, and checks a run saved before the
// change keeps the old curve when it resumes.

import { describe, expect, it } from 'vitest';
import {
  CURVE_EARLY_SHARE, MASTERY_MAX, ROOTS_CURVE, ROOTS_CURVE_LEGACY, ROOTS_CURVE_PROGRESSIVE, ROOTS_LOOT_MAX, fixedPracticeAt, masteryCurve, rootsCurveOf, rootsRewards,
  type RootsCurve, type RootsRewards,
} from '../src/content/tables/roots-mastery';
import { parseRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';

const LEVELS = Array.from({ length: MASTERY_MAX + 1 }, (_, i) => i);
/** The counted loot of a level: every key, bomb, heart and free chest the Roots lay. 28 at level 100. */
const loot = (r: RootsRewards) => r.keys + r.bombs + r.hearts.length + r.freeChests;
const at = (level: number, curve: RootsCurve = ROOTS_CURVE_PROGRESSIVE) => rootsRewards(level, curve);
const row = (L: number) => {
  const r = at(L);
  return { keys: r.keys, bombs: r.bombs, hearts: r.hearts.length, freeChests: r.freeChests, crateFactor: r.crateFactor, draws: r.chestDraws.max, practices: r.extraPractices };
};

describe('the curve itself (masteryCurve)', () => {
  it('starts at 0, gives a quarter of the loot by level 10 and all of it at 100', () => {
    expect(masteryCurve(0)).toBe(0);
    expect(masteryCurve(10)).toBeCloseTo(CURVE_EARLY_SHARE, 12);
    expect(CURVE_EARLY_SHARE).toBe(0.25);
    expect(masteryCurve(100)).toBeCloseTo(1, 12);
  });

  it('is pinned at the calibration levels: 36-37 sit near 60 %, the 60s near 80 %, so the high 30s are no longer the 60s', () => {
    expect(masteryCurve(36)).toBeCloseTo(0.5895, 3);
    expect(masteryCurve(37)).toBeCloseTo(0.5998, 3);
    expect(masteryCurve(60)).toBeCloseTo(0.7958, 3);
    expect(masteryCurve(67)).toBeCloseTo(0.8420, 3);
    expect(masteryCurve(70)).toBeCloseTo(0.8603, 3);
  });

  it('never goes down, and every level after 10 adds less than the level before it', () => {
    const inc = (L: number) => masteryCurve(L) - masteryCurve(L - 1);
    for (let L = 1; L <= MASTERY_MAX; L++) expect(inc(L), `level ${L}`).toBeGreaterThan(0);
    // levels 1 to 10 are a straight line: the strong start
    for (let L = 1; L <= 10; L++) expect(inc(L), `level ${L}`).toBeCloseTo(CURVE_EARLY_SHARE / 10, 12);
    for (let L = 11; L <= MASTERY_MAX; L++) expect(inc(L), `level ${L}`).toBeLessThan(inc(L - 1));
    // the slowing is exponential: the last level adds less than a quarter of what level 11 adds
    expect(inc(100) / inc(11)).toBeLessThan(0.25);
  });
});

describe('the table at the calibration levels (REWARDS §2)', () => {
  it('pins every counted reward and the crate factor at 10, 36, 37, 60, 67, 70 and 100', () => {
    expect(row(10)).toEqual({ keys: 2, bombs: 1, hearts: 3, freeChests: 2, crateFactor: 0.65, draws: 3, practices: 1 });
    expect(row(36)).toEqual({ keys: 4, bombs: 3, hearts: 6, freeChests: 4, crateFactor: 1.26, draws: 4, practices: 3 });
    expect(row(37)).toEqual({ keys: 4, bombs: 3, hearts: 7, freeChests: 4, crateFactor: 1.28, draws: 4, practices: 3 });
    expect(row(60)).toEqual({ keys: 5, bombs: 4, hearts: 9, freeChests: 5, crateFactor: 1.63, draws: 4, practices: 3 });
    expect(row(67)).toEqual({ keys: 5, bombs: 4, hearts: 9, freeChests: 5, crateFactor: 1.72, draws: 4, practices: 3 });
    expect(row(70)).toEqual({ keys: 5, bombs: 4, hearts: 9, freeChests: 5, crateFactor: 1.75, draws: 5, practices: 3 });
    expect(row(100)).toEqual({ keys: 6, bombs: 5, hearts: 11, freeChests: 6, crateFactor: 2, draws: 5, practices: 3 });
  });

  it('the loot follows the curve: within two things of its share of level 100 at every level from 1', () => {
    const total = ROOTS_LOOT_MAX.keys + ROOTS_LOOT_MAX.bombs + ROOTS_LOOT_MAX.hearts + ROOTS_LOOT_MAX.freeChests;
    expect(total).toBe(28);
    expect(loot(at(100))).toBe(total);
    for (let L = 1; L <= MASTERY_MAX; L++) expect(Math.abs(loot(at(L)) - total * masteryCurve(L)), `level ${L}`).toBeLessThanOrEqual(2);
  });

  it('mastery 36 lays clearly less than mastery 67 (it laid 23 of 28 against all 28 before issue #902; now 17 against 23)', () => {
    expect(loot(at(36))).toBe(17);
    expect(loot(at(67))).toBe(23);
    expect(loot(at(36, ROOTS_CURVE_LEGACY))).toBe(23);
    expect(loot(at(67, ROOTS_CURVE_LEGACY))).toBe(28);
    expect(loot(at(67)) - loot(at(36))).toBeGreaterThanOrEqual(6);
  });

  it('the first ten levels give more loot than any later ten, and each later third gives no more than the one before', () => {
    const gained = (from: number, to: number) => loot(at(to)) - loot(at(from - 1));
    const early = gained(1, 10);
    expect(early).toBe(8);
    for (let L = 11; L + 9 <= MASTERY_MAX; L++) expect(gained(L, L + 9), `levels ${L} to ${L + 9}`).toBeLessThan(early);
    expect(gained(11, 40)).toBeGreaterThanOrEqual(gained(41, 70));
    expect(gained(41, 70)).toBeGreaterThanOrEqual(gained(71, 100));
  });

  it('the crate factor never goes down and grows less a level after 10 than in the first ten levels', () => {
    const step = (L: number) => at(L).crateFactor - at(L - 1).crateFactor;
    const earliest = Math.min(...Array.from({ length: 10 }, (_, i) => step(i + 1)));
    for (let L = 1; L <= MASTERY_MAX; L++) expect(step(L), `level ${L}`).toBeGreaterThanOrEqual(0);
    for (let L = 11; L <= MASTERY_MAX; L++) expect(step(L), `level ${L}`).toBeLessThan(earliest);
    // the last decade adds less than the decade after 10
    expect(at(100).crateFactor - at(90).crateFactor).toBeLessThan(at(20).crateFactor - at(10).crateFactor);
  });

  it('the unlocks stay at their levels: the three extra practices, the chest draws, the call, the altar and the second Sanctuary', () => {
    for (const L of LEVELS) {
      const now = at(L), old = at(L, ROOTS_CURVE_LEGACY);
      expect(now.extraPractices, `level ${L}`).toBe(old.extraPractices);
      expect(now.chestDraws, `level ${L}`).toEqual(old.chestDraws);
      expect(now.rootsCall, `level ${L}`).toBe(old.rootsCall);
      expect(now.altar, `level ${L}`).toEqual(old.altar);
      expect(now.secondSanctuary, `level ${L}`).toBe(old.secondSanctuary);
      expect(now.oneOfKeyOrBomb, `level ${L}`).toBe(old.oneOfKeyOrBomb);
    }
  });

  it('level 0 is the same on both curves', () => {
    expect(at(0)).toEqual(at(0, ROOTS_CURVE_LEGACY));
  });
});

describe('the level-15 starter package (#941)', () => {
  it('gives exactly the level-15 floor rewards at levels 0–3, without changing actual mastery', () => {
    for (const level of [0, 1, 2, 3]) {
      expect(rootsRewards(level)).toEqual({ ...at(15), level });
      expect(fixedPracticeAt(0, level)).toBe('fartlek');
    }
    expect(fixedPracticeAt(0, 4)).toBeNull();
    expect(fixedPracticeAt(0, 0, ROOTS_CURVE_PROGRESSIVE)).toBeNull();
  });

  it('returns to the same unassisted reward curve at level 4 and leaves every later level unchanged', () => {
    for (const level of LEVELS.slice(4)) expect(rootsRewards(level)).toEqual(at(level));
    expect(loot(rootsRewards(4))).toBeLessThan(loot(rootsRewards(3)));
  });
});

describe('saved runs keep the exact version of their reward curve', () => {
  it('the old curve is kept whole for those runs: 5 keys, 4 bombs, 8 hearts, 6 free chests at 36; crates 2.5 at 100', () => {
    const r36 = at(36, ROOTS_CURVE_LEGACY);
    expect([r36.keys, r36.bombs, r36.hearts.length, r36.freeChests, r36.crateFactor]).toEqual([5, 4, 8, 6, 1.3]);
    expect(at(41, ROOTS_CURVE_LEGACY).crateFactor).toBe(1.32);
    expect(at(100, ROOTS_CURVE_LEGACY).crateFactor).toBe(2.5);
    expect(at(60, ROOTS_CURVE_LEGACY).hearts.slice(10)).toEqual(['red']);
  });

  it('preserves both historical curve values, defaulting unknown values to the current curve', () => {
    expect(rootsCurveOf(undefined)).toBe(ROOTS_CURVE_LEGACY);
    expect(rootsCurveOf(1)).toBe(ROOTS_CURVE_LEGACY);
    expect(rootsCurveOf(ROOTS_CURVE)).toBe(ROOTS_CURVE);
    expect(rootsCurveOf(7)).toBe(ROOTS_CURVE);
    expect(rootsCurveOf(2)).toBe(ROOTS_CURVE_PROGRESSIVE);
    expect(ROOTS_CURVE).toBe(3);
  });

  it('a snapshot written before the curve existed still parses, with its mastery, and names no curve', () => {
    const snap = sampleSnapshot();
    expect('rootsCurve' in snap.inputs).toBe(false);
    const parsed = parseRunSnapshot(JSON.parse(JSON.stringify(snap)));
    expect(parsed).not.toBeNull();
    expect(parsed!.inputs.mastery).toBe(12);
    expect(parsed!.inputs.rootsCurve).toBeUndefined();
    expect(rootsCurveOf(parsed!.inputs.rootsCurve)).toBe(ROOTS_CURVE_LEGACY);
  });

  it('a snapshot with the curve keeps it through a round trip, and a bad curve drops the run as any bad field does', () => {
    const snap = sampleSnapshot();
    snap.inputs = { ...snap.inputs, rootsCurve: ROOTS_CURVE };
    expect(parseRunSnapshot(JSON.parse(JSON.stringify(snap)))!.inputs.rootsCurve).toBe(ROOTS_CURVE);
    snap.inputs = { ...snap.inputs, mastery: 0, rootsCurve: ROOTS_CURVE_PROGRESSIVE };
    const previous = parseRunSnapshot(JSON.parse(JSON.stringify(snap)))!;
    expect(rootsRewards(0, rootsCurveOf(previous.inputs.rootsCurve)).oneOfKeyOrBomb).toBe(true);
    const bad = JSON.parse(JSON.stringify(snap));
    bad.inputs.rootsCurve = 'two';
    expect(parseRunSnapshot(bad)).toBeNull();
  });
});
