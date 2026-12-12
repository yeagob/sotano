import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, ACHIEVEMENT_CAP, RETIRED_ACHIEVEMENTS, type AchievementDef } from '../src/content/achievements';
import { canUnlockPlatinum, PLATINUM_ACHIEVEMENT, track, type AchievementState } from '../src/game/achievements';

const regular: readonly AchievementDef[] = Array.from({ length: ACHIEVEMENT_CAP - 1 }, (_, i) => ({
  id: i === 0 ? 'sun.illumination' : `other.${i}`, on: 'illumination', where: i === 0 ? undefined : { other: true },
}));
const platinum: AchievementDef = { id: PLATINUM_ACHIEVEMENT, on: 'illumination', where: { platinum: true } };
const catalogue = [...regular, platinum];
const profile = (ids: readonly string[]): AchievementState => ({
  achievements: Object.fromEntries(ids.map(id => [id, 1])),
  counts: {},
});
const ids = regular.map(def => def.id);

describe('the Platinum achievement', () => {
  it('requires all 99 distinct active prerequisites, not legacy IDs or mastery', () => {
    expect(canUnlockPlatinum(profile(ids), catalogue)).toBe(true);
    expect(canUnlockPlatinum(profile([...ids.slice(1), 'book.page.54', 'book.page.100', 'other.old']), catalogue)).toBe(false);
  });

  it('enforces the actual catalogue and excludes historical entries', () => {
    const active = ACHIEVEMENTS.slice(0, -1).map(d => d.id);
    expect(active).toHaveLength(99);
    expect(ACHIEVEMENTS.at(-1)?.id).toBe(PLATINUM_ACHIEVEMENT);
    expect(canUnlockPlatinum(profile(active))).toBe(true);
    expect(canUnlockPlatinum(profile([...active.slice(1), ...RETIRED_ACHIEVEMENTS]))).toBe(false);
  });

  it('rejects unfinished or malformed catalogues and a replay', () => {
    expect(canUnlockPlatinum(profile(ids), [platinum, ...regular.slice(1)])).toBe(false);
    expect(canUnlockPlatinum(profile(ids), [...catalogue, { ...platinum, id: 'another' }])).toBe(false);
    expect(canUnlockPlatinum(profile(ids), [...catalogue.slice(1), regular[1]])).toBe(false);
    expect(canUnlockPlatinum(profile(ids), [...regular, { ...platinum, id: 'another' }])).toBe(false);
    expect(canUnlockPlatinum(profile([...ids, PLATINUM_ACHIEVEMENT]), catalogue)).toBe(false);
  });

  it('does not use the Turned to Light achievement from the same arrival', () => {
    const first = profile(ids.slice(1));
    expect(canUnlockPlatinum(first, catalogue)).toBe(false);
    const later = track(first, 'illumination', {}, 2, catalogue);
    expect(later.unlocked.map(def => def.id)).toEqual(['sun.illumination']);
    expect(canUnlockPlatinum(later.state, catalogue)).toBe(true);
    const ending = track(later.state, 'illumination', { platinum: true }, 3, catalogue);
    expect(ending.unlocked.map(def => def.id)).toEqual([PLATINUM_ACHIEVEMENT]);
    expect(track(ending.state, 'illumination', { platinum: true }, 4, catalogue).unlocked).toEqual([]);
  });
});
