import { describe, expect, it } from 'vitest';
import { createEgoJournal } from '../src/ego/dialogue/journal';
import { createEgoJournalRecorder, startEgoJournalRecorder } from '../src/ego/dialogue/journal-recorder';

function makeStore() {
  const values = new Map<string, string>();
  return createEgoJournal({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
  }, () => '00000000-0000-4000-8000-000000000001');
}
describe('local-only ego run recorder', () => {
  it('uses authentic floor, ascent and boss state without inferring crossed floors or older achievements', () => {
    const run = createEgoJournalRecorder(null);
    run.floor(0);
    run.floor(8);
    run.visitCount(2);
    run.visitCount(2);
    run.roomCleared(8);
    run.roomCleared(1);
    run.firstAscent();
    run.bossAllies(4);
    run.bossAllies(4);
    expect(run.summary().milestones.map(m => m.kind)).toEqual(['first-ascent', 'first-passage']);
    run.bossAllies(5);
    run.bossAllies(5);
    run.achievement('climb.surface');
    run.achievement('arbitrary untrusted value');
    expect(run.summary()).toMatchObject({
      maxFloor: 8, floorsVisited: 2, bossAllies: 5, roomsCleared: 2, earlyRooms: 1, lateRooms: 1,
      achievements: ['climb.surface'], zones: ['roots', 'dungeon', 'surface'],
      milestones: [{ phase: 'early', kind: 'first-ascent' }, { phase: 'middle', kind: 'boss-allied' }, { phase: 'late', kind: 'first-passage' }],
    });
  });
  it('records only bounded current summaries and safely resumes without inflating the history', () => {
    const store = makeStore();
    const run = startEgoJournalRecorder(store, true);
    run.advance(0.7);
    run.advance(12, false);
    run.advance(0.4);
    run.projectionAllied();
    run.meditation('ground');
    run.pact('listener');
    run.pact('listener');
    expect(run.flush()).toBe(true);
    const continued = createEgoJournalRecorder(store, run.handle, run.summary());
    expect(continued.summary().durationSeconds).toBe(1);
    continued.projectionDestroyed();
    continued.finish('ego');
    continued.finish('sun');
    expect(continued.flush()).toBe(true);
    expect(continued.flush()).toBe(true);
    expect(store.list()[0]?.summary).toMatchObject({
      allied: 1, destroyed: 1, meditations: ['ground'], meditationsCompleted: 1, pacts: ['listener'], outcome: 'ego',
    });
  });
  it('tracks a local current run without history and cannot re-enroll a deleted, imported, or legacy handle', () => {
    const store = makeStore();
    const disabled = startEgoJournalRecorder(store, false);
    disabled.brew();
    expect(disabled.facts().potionsBrewed).toBe(1);
    expect(disabled.flush()).toBe(false);
    expect(store.list()).toHaveLength(0);
    const old = startEgoJournalRecorder(store, true);
    const handle = old.handle!;
    old.brew();
    store.remove(handle);
    expect(old.flush()).toBe(false);
    expect(old.handle).toBeNull();
    expect(old.facts().potionsBrewed).toBe(1);
    const continued = createEgoJournalRecorder(store, handle);
    const legacy = createEgoJournalRecorder(store);
    expect(continued.handle).toBeNull();
    expect(legacy.summary().achievements).toEqual([]);
    expect(store.list()).toHaveLength(0);
  });
});
