import { describe, expect, it } from 'vitest';
import { fixedPracticeAt, ROOTS_CURVE, ROOTS_CURVE_STARTER, ROOTS_CURVE_PROGRESSIVE, rootsRewards } from '../src/content/tables/roots-mastery';
import { buildRun } from './helpers';

const effective = (level: number, minimum = 15) => Math.max(level, minimum);
const shape = (level: number, curve = ROOTS_CURVE_PROGRESSIVE) => {
  const f = buildRun(1, 1, undefined, { mastery: level, rootsCurve: curve }).floors[0];
  return { keys: f.keys, bombs: f.bombs, hearts: f.hearts, chests: f.chests, practices: f.practices };
};

describe('floor-zero minimum', () => {
  it('uses exactly the level 15 table through real level 15 and the existing table thereafter', () => {
    for (let level = 0; level <= 100; level++) {
      const expected = rootsRewards(effective(level), ROOTS_CURVE_PROGRESSIVE);
      expect(rootsRewards(level)).toEqual({ ...expected, level });
    }
    expect(rootsRewards(3)).toEqual({ ...rootsRewards(15, ROOTS_CURVE_PROGRESSIVE), level: 3 });
  });

  it('never loses any table benefit, including at 3 to 4, 14 to 15 and 15 to 16', () => {
    for (let level = 1; level <= 100; level++) {
      const a = rootsRewards(level - 1), b = rootsRewards(level);
      for (const key of ['keys', 'bombs', 'freeChests', 'crateFactor', 'extraPractices'] as const) expect(b[key], `${level}: ${key}`).toBeGreaterThanOrEqual(a[key]);
      expect(b.hearts.slice(0, a.hearts.length)).toEqual(a.hearts);
      expect(b.chestDraws.min).toBeGreaterThanOrEqual(a.chestDraws.min);
      expect(b.chestDraws.max).toBeGreaterThanOrEqual(a.chestDraws.max);
      expect(Number(b.rootsCall)).toBeGreaterThanOrEqual(Number(a.rootsCall));
      expect(Number(b.secondSanctuary)).toBeGreaterThanOrEqual(Number(a.secondSanctuary));
      if (a.altar) { expect(b.altar).not.toBeNull(); expect(b.altar!.min).toBeGreaterThanOrEqual(a.altar.min); expect(b.altar!.max).toBeGreaterThanOrEqual(a.altar.max); }
      for (let site = 0; site < a.extraPractices; site++) expect(fixedPracticeAt(site, level, ROOTS_CURVE)).toBe(fixedPracticeAt(site, level - 1, ROOTS_CURVE));
    }
  });

  it('compares actual floor carving for the effective inputs at the requested boundaries', () => {
    const fifteen = shape(15);
    expect(shape(3, ROOTS_CURVE)).toEqual(fifteen);
    expect(shape(4, ROOTS_CURVE)).toEqual(fifteen);
    expect(shape(14, ROOTS_CURVE)).toEqual(fifteen);
    expect(shape(15, ROOTS_CURVE)).toEqual(fifteen);
    expect(shape(16, ROOTS_CURVE)).toEqual(shape(16));
    expect(shape(3, ROOTS_CURVE_STARTER)).toEqual(shape(15));
    expect(shape(4, ROOTS_CURVE_STARTER)).toEqual(shape(4));
    expect(shape(4, ROOTS_CURVE_STARTER)).not.toEqual(shape(15));
  });
});
