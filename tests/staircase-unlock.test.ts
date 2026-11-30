// The staircase unlock (issue #450): the first overcome of the Shadow, the final boss of the underground, sets the
// save's `staircase` flag once and keeps it; the sandbox, the lab and a read-only record never write it.

import { describe, expect, it } from 'vitest';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';

function store(): { s: MetaStore; raw: () => string | null } {
  let raw: string | null = null;
  return { s: { read: () => raw, write: v => { raw = v; } }, raw: () => raw };
}

describe('staircase unlock (the Shadow)', () => {
  it('is locked on a new record and unlocks on the first call, saved at once', () => {
    const st = store();
    const keeper = new AchievementKeeper(defaultMeta(), st.s);
    expect(keeper.staircase).toBe(false);
    keeper.recordStaircase();
    expect(keeper.staircase).toBe(true);
    expect(loadMeta(st.s).staircase).toBe(true);
  });

  it('a second overcome changes nothing and writes nothing', () => {
    const st = store();
    const keeper = new AchievementKeeper(defaultMeta(), st.s);
    keeper.recordStaircase();
    const first = st.raw();
    keeper.recordStaircase();
    expect(st.raw()).toBe(first);
  });

  it('the unlock is kept by a later session that reads the saved record', () => {
    const st = store();
    new AchievementKeeper(defaultMeta(), st.s).recordStaircase();
    const later = new AchievementKeeper(loadMeta(st.s), st.s);
    expect(later.staircase).toBe(true);
  });

  it('the sandbox never unlocks it', () => {
    const st = store();
    const keeper = new AchievementKeeper(defaultMeta(), st.s);
    keeper.live = false;
    keeper.recordStaircase();
    expect(keeper.staircase).toBe(false);
    expect(st.raw()).toBeNull();
  });

  it('a read-only record never unlocks it', () => {
    const st = store();
    const record = { ...defaultMeta(), readOnly: true };
    const keeper = new AchievementKeeper(record, st.s);
    keeper.recordStaircase();
    expect(keeper.staircase).toBe(false);
    expect(st.raw()).toBeNull();
  });
});
