// Boss alliances kept across runs (issue #537; docs/design/built/progression/SAVE.md §1, §2): a boss persuaded stays on the
// player's side in every later run, one turned hostile again is recorded as hostile at once, and each boss is kept on its own.
// These tests cover the save record (round trip, migration, merge of two tabs, reset), the keeper that writes it, and the
// snapshot's `rewarded` flag. The whole-Game rules are in boss-alliances-game.test.ts.

import { describe, expect, it, vi } from 'vitest';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { defaultMeta, loadMeta, mergeMeta, parseMeta, resetMeta, saveMeta, type MetaState, type MetaStore } from '../src/game/meta';
import { decodeRunSnapshot, parseRunSnapshot } from '../src/save/run-snapshot-parse';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { sampleSnapshot } from './helpers/run-snapshot';

/** An in-memory store that remembers the last string written and counts writes. */
function memory(initial: string | null = null): MetaStore & { value: string | null; writes: number } {
  const m = {
    value: initial,
    writes: 0,
    read() { return m.value; },
    write(s: string) { m.writes++; m.value = s; },
  };
  return m;
}

const record = (store: MetaStore) => loadMeta(store);

describe('the bosses field: round trip and independence (issue #537)', () => {
  it('a persuaded boss is kept through a store, and a boss the record does not name is hostile', () => {
    const store = memory();
    const keeper = new AchievementKeeper(record(store), store);
    keeper.recordBoss('resistance', true);
    const reloaded = new AchievementKeeper(record(store), store);
    expect(reloaded.bossAllied('resistance')).toBe(true);
    expect(reloaded.bossAllied('inertia')).toBe(false);
    expect(JSON.parse(store.value!).bosses).toEqual({ resistance: { allied: true, at: expect.any(Number) } });
  });

  it('two bosses are stored independently: persuading one leaves the other as it was, and turning one back leaves the other allied', () => {
    const store = memory();
    const keeper = new AchievementKeeper(record(store), store);
    keeper.recordBoss('overwhelm', true);
    keeper.recordBoss('hoard', true);
    keeper.recordBoss('overwhelm', false);
    const reloaded = new AchievementKeeper(record(store), store);
    expect(reloaded.bossAllied('overwhelm')).toBe(false);
    expect(reloaded.bossAllied('hoard')).toBe(true);
    expect(reloaded.bossAllied('shadow')).toBe(false);
  });

  it('a hostile boss the save names as hostile reads as hostile after a reload', () => {
    const store = memory();
    const keeper = new AchievementKeeper(record(store), store);
    keeper.recordBoss('grudge', true);
    keeper.recordBoss('grudge', false);
    expect(new AchievementKeeper(record(store), store).bossAllied('grudge')).toBe(false);
  });

  it('a save with no bosses field reads as no boss allied (a version 3 record from before issue #537)', () => {
    const old = { v: 3, staircase: true, roots: { page: 4 }, achievements: { 'first-brew': 1000 }, counts: {} };
    const store = memory(JSON.stringify(old));
    const loaded = record(store);
    expect(loaded.readOnly).toBeUndefined();
    expect(loaded.bosses).toBeUndefined();
    expect(new AchievementKeeper(loaded, store).bossAllied('resistance')).toBe(false);
    expect(loaded.roots.page).toBe(4);
    expect(loaded.achievements).toEqual({ 'first-brew': 1000 });
  });

  it('a version 1 or 2 record reads no boss allied, and is written back with the field only once one changes', () => {
    for (const old of [{ v: 1, staircase: false }, { v: 2, staircase: false, roots: { page: 2 }, achievements: {}, counts: {} }]) {
      const store = memory(JSON.stringify(old));
      const keeper = new AchievementKeeper(record(store), store);
      expect(keeper.bossAllied('resistance')).toBe(false);
      keeper.recordFirst('floors', 'floor-1');
      expect(JSON.parse(store.value!).bosses).toBeUndefined();
    }
  });

  it('a broken boss entry is dropped on its own, the others are kept', () => {
    const loaded = parseMeta({
      v: 3, staircase: false, roots: { page: 1 }, achievements: {}, counts: {},
      bosses: {
        resistance: { allied: true, at: 1000 },
        inertia: { allied: 'yes', at: 1000 },
        hoard: { allied: true },
        grudge: 'allied',
        shadow: { allied: false, at: Number.NaN },
      },
    });
    expect(loaded.bosses).toEqual({ resistance: { allied: true, at: 1000 } });
  });

  it('bosses that are not an object read as none', () => {
    expect(parseMeta({ v: 3, staircase: false, roots: { page: 1 }, achievements: {}, counts: {}, bosses: [1, 2] }).bosses).toBeUndefined();
  });

  it('a record from a newer build stays read-only: no boss change is written', () => {
    const newer = memory(JSON.stringify({ v: 9, bosses: {} }));
    const keeper = new AchievementKeeper(record(newer), newer);
    keeper.recordBoss('resistance', true);
    expect(keeper.bossAllied('resistance')).toBe(false);
    expect(newer.writes).toBe(0);
  });

  it('the sandbox and the lab (keeper not live) change nothing and write nothing', () => {
    const store = memory();
    const keeper = new AchievementKeeper(record(store), store);
    keeper.live = false;
    keeper.recordBoss('resistance', true);
    expect(keeper.bossAllied('resistance')).toBe(false);
    expect(store.writes).toBe(0);
  });

  it('a change already in the save is not written again', () => {
    const store = memory();
    const keeper = new AchievementKeeper(record(store), store);
    keeper.recordBoss('resistance', true);
    keeper.recordBoss('resistance', true);
    keeper.recordBoss('inertia', false);
    expect(store.writes).toBe(1);
  });

  it('the change is saved at once, with the time it was made', () => {
    const store = memory();
    const keeper = new AchievementKeeper(record(store), store);
    vi.useFakeTimers();
    try {
      vi.setSystemTime(5000);
      keeper.recordBoss('resistance', true);
    } finally {
      vi.useRealTimers();
    }
    expect(JSON.parse(store.value!).bosses).toEqual({ resistance: { allied: true, at: 5000 } });
  });
});

describe('two tabs: a boss takes the later word about it (issue #537)', () => {
  const base = (bosses?: MetaState['bosses']): MetaState => ({ ...defaultMeta(), ...(bosses ? { bosses } : {}) });

  it('the store holds a relapse that came after this tab persuaded the boss: the relapse wins', () => {
    const stored = base({ resistance: { allied: false, at: 2000 } });
    const mine = base({ resistance: { allied: true, at: 1000 } });
    expect(mergeMeta(stored, mine).bosses).toEqual({ resistance: { allied: false, at: 2000 } });
  });

  it('this tab persuades a boss the store has nothing on: both are kept, each by its own word', () => {
    const stored = base({ hoard: { allied: true, at: 1000 } });
    const mine = base({ resistance: { allied: true, at: 3000 } });
    expect(mergeMeta(stored, mine).bosses).toEqual({ hoard: { allied: true, at: 1000 }, resistance: { allied: true, at: 3000 } });
  });

  it('an older word never overwrites a newer one from the other tab', () => {
    const stored = base({ inertia: { allied: true, at: 5000 } });
    const mine = base({ inertia: { allied: false, at: 4000 } });
    expect(mergeMeta(stored, mine).bosses).toEqual({ inertia: { allied: true, at: 5000 } });
  });

  it('a save with no bosses on either side gets no field', () => {
    expect(mergeMeta(base(), base()).bosses).toBeUndefined();
  });

  it('saveMeta keeps a boss another tab wrote, and this tab takes the merged record over', () => {
    const store = memory();
    const tabA = new AchievementKeeper(record(store), store);
    const tabB = new AchievementKeeper(record(store), store);
    tabA.recordBoss('resistance', true);
    tabB.recordBoss('hoard', true);
    expect(new AchievementKeeper(record(store), store).bossAllied('resistance')).toBe(true);
    expect(new AchievementKeeper(record(store), store).bossAllied('hoard')).toBe(true);
    expect(tabB.bossAllied('resistance')).toBe(true);
  });
});

describe('the reset and the bosses (issue #537)', () => {
  it('forgetting the Roots keeps the bosses the player left on their side', () => {
    const store = memory();
    const keeper = new AchievementKeeper(record(store), store);
    keeper.recordBoss('resistance', true);
    keeper.recordBoss('grudge', true);
    keeper.recordBoss('grudge', false);
    const out = resetMeta(loadMeta(store), store);
    expect(out.bosses).toEqual({ resistance: { allied: true, at: expect.any(Number) }, grudge: { allied: false, at: expect.any(Number) } });
    expect(loadMeta(store).bosses).toEqual(out.bosses);
  });
});

describe('the run snapshot: the boss reward flag (issue #537)', () => {
  const withBoss = (flags: Record<string, unknown>) => {
    const s = JSON.parse(encodeRunSnapshot(sampleSnapshot()));
    s.rooms.bosses = [{ floor: 1, spawned: true, defeated: true, open: true, asked: false, warned: true, ...flags }];
    return s;
  };

  it('a boss flag without rewarded reads it as the defeat (a save from before issue #537)', () => {
    const s = parseRunSnapshot(withBoss({ rewarded: undefined }));
    expect(s?.rooms.bosses[0].rewarded).toBe(true);
    const alive = parseRunSnapshot(withBoss({ defeated: false, rewarded: undefined }));
    expect(alive?.rooms.bosses[0].rewarded).toBe(false);
  });

  it('a boss flag that was not rewarded (a peaceful meeting) keeps that, and round-trips', () => {
    const s = parseRunSnapshot(withBoss({ rewarded: false }));
    expect(s?.rooms.bosses[0]).toEqual({ floor: 1, spawned: true, defeated: true, open: true, asked: false, warned: true, rewarded: false });
    expect(decodeRunSnapshot(encodeRunSnapshot(s!))).toEqual(s);
  });

  it('a rewarded flag that is not a boolean drops the whole run', () => {
    expect(parseRunSnapshot(withBoss({ rewarded: 'yes' }))).toBeNull();
  });
});

describe('the default record is unchanged by the field', () => {
  it('the default record writes no bosses field', () => {
    const store = memory();
    saveMeta(defaultMeta(), store);
    expect(JSON.parse(store.value!)).not.toHaveProperty('bosses');
  });
});
