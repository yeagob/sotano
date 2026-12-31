// The achievement catalogue (docs/design/built/progression/ACHIEVEMENTS.md) and its tracker (MASTERY.md):
// the 40 entries, their ids and message keys, the events they wait for, and the rules of the tracker: unlock
// once, `times` across runs, no double award, which boss ending counts for which achievement, the mastery count.

import { describe, expect, it } from 'vitest';
import { BOSSES } from '../src/content/bosses';
import { ACHIEVEMENTS, ACHIEVEMENT_BOSSES, ACHIEVEMENT_CAP, ACHIEVEMENT_DEITIES, ACHIEVEMENT_EVENTS, ACHIEVEMENT_MEDITATIONS, KUNDALINI_MEDITATIONS, RETIRED_ACHIEVEMENTS, type AchievementDef } from '../src/content/achievements';
import { DEITIES } from '../src/sky/creatures/deities';
import { SECRET_SEQUENCES, SEQUENCES } from '../src/content/presences/meditations';
import { SYNERGIES } from '../src/content/synergies';
import { PRESENCE_BY_ID } from '../src/content/presences';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { catalogueErrors, isUnlocked, mastery, matches, track, type AchievementState, type Payload } from '../src/game/achievements';

/** The payloads the tracker tests feed. The sample of every event lives in the synergy matrix (tests/synergy-matrix.test.ts),
 *  which also checks that each `where` field is in its event's sample. */
const BREW = { potion: 'spring-tonic', iced: false, contents: 1, x: 0, y: 0, z: 0 };
const COOK = { meal: 'meal-small', part: 'fruit' };

const EMPTY: AchievementState = { achievements: {}, counts: {} };
const NOW = 1_700_000_000_000;

/** Feeds one event and returns the result, keeping the state along for the next call. */
function run(state: AchievementState, event: string, payload: Payload, now = NOW) {
  return track(state, event, payload, now);
}

const boss = (id: string, how: string) => ({ event: 'bossOvercome', payload: { boss: id, floor: 1, how } });
const ids = (defs: readonly AchievementDef[]) => defs.map(d => d.id);

describe('the catalogue (ACHIEVEMENTS §1-2)', () => {
  it('holds 100 active achievements and is well formed', () => {
    expect(ACHIEVEMENTS).toHaveLength(100);
    expect(catalogueErrors(ACHIEVEMENTS)).toEqual([]);
  });

  it('has unique ids, shaped like ^[a-z0-9.-]+$, never more than the cap', () => {
    const all = ids(ACHIEVEMENTS);
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(id).toMatch(/^[a-z0-9.-]+$/);
    expect(all.length).toBeLessThanOrEqual(ACHIEVEMENT_CAP);
  });

  it('keeps the first-five-floor reconciliation and all-five-boss awards distinct', () => {
    const floor = run(EMPTY, 'treeReconciled', { kind: 'floor' });
    expect(floor.unlocked.map(d => d.id)).toContain('tree.one-voice');
    expect(floor.unlocked.map(d => d.id)).not.toContain('tree.yin-yang');
    const bosses = run(EMPTY, 'treeReconciled', { kind: 'five-bosses' });
    expect(bosses.unlocked.map(d => d.id)).toContain('tree.yin-yang');
    expect(bosses.unlocked.map(d => d.id)).not.toContain('tree.one-voice');
  });

  it('retires mind.crafter; blocks.placed and death.roots remain removed', () => {
    expect(ACHIEVEMENTS.find(d => d.id === 'mind.crafter')).toBeUndefined();
    expect(ACHIEVEMENTS.find(d => d.id === 'blocks.placed')).toBeUndefined();
    expect(ACHIEVEMENTS.find(d => d.id === 'death.roots')).toBeUndefined();
    for (const c of [EN, ES]) for (const id of ['blocks.placed', 'death.roots'])
      expect((c.messages as Record<string, string>)[`achievement.${id}.name`], id).toBeUndefined();
  });

  it('has one achievement per deity of the sky (DEITIES), sky.<animal>.won on deityWon, and nothing else waits for deityWon', () => {
    const deities = ACHIEVEMENTS.filter(d => d.on === 'deityWon');
    expect(ids(deities)).toEqual(ACHIEVEMENT_DEITIES.map(a => `sky.${a}.won`));
    expect([...ACHIEVEMENT_DEITIES].sort()).toEqual(Object.keys(DEITIES).sort());
    for (const d of deities) {
      expect(d.where).toEqual({ animal: d.id.split('.')[1] });
      expect(d.times).toBeUndefined();
      for (const c of [EN, ES]) for (const k of [`achievement.${d.id}.name`, `achievement.${d.id}.desc`])
        expect((c.messages as Record<string, string>)[k], k).toBeTruthy();
    }
  });

  it('retires all four former achievements and keeps the new numbered slots', () => {
    const retired = ['book.page.7', 'book.page.69', 'projections.converted', 'projections.destroyed'];
    for (const id of retired) {
      expect(RETIRED_ACHIEVEMENTS).toContain(id);
      expect(ids(ACHIEVEMENTS)).not.toContain(id);
    }
    expect([0, 6, 26, 27].map(i => ACHIEVEMENTS[i].id)).toEqual([
      'book.section.tutorial', 'book.section.achievements', 'book.section.practices', 'meditation.kundalini',
    ]);
  });


  it('has one first-time achievement per chakra, root to crown, each waiting for its own chakra synergy, and no state of being is left', () => {
    expect(ACHIEVEMENTS.filter(d => d.id.startsWith('state.'))).toEqual([]);
    const states = ACHIEVEMENTS.filter(d => d.id.startsWith('chakra.') && !['chakra.all', 'chakra.all-in-run'].includes(d.id));
    expect(states.map(d => d.id)).toEqual(['chakra.root', 'chakra.sacral', 'chakra.solar', 'chakra.heart', 'chakra.throat', 'chakra.brow', 'chakra.crown']);
    for (const d of states) {
      expect(d.where).toEqual({ synergy: `chakra_${d.id.slice('chakra.'.length)}` });
      expect(d.on).toBe('synergyOn');
      expect(d.times).toBeUndefined();
      const synergy = d.where?.synergy;
      expect(SYNERGIES.some(s => s.id === synergy), `${d.id} waits on a synergy of content/synergies.ts`).toBe(true);
    }
  });

  it('has six synergy achievements, one first time per synergy, each waiting for a real synergy of content/synergies.ts', () => {
    const synergies = ACHIEVEMENTS.filter(d => d.id.startsWith('synergy.'));
    expect(ids(synergies)).toEqual(['synergy.spider-sense', 'synergy.kali', 'synergy.compound-effect', 'synergy.flooding', 'synergy.hearth', 'synergy.doublehelix']);
    for (const d of synergies) {
      expect(d.on).toBe('synergyOn');
      expect(d.times).toBeUndefined();
      expect(SYNERGIES.some(s => s.id === d.where?.synergy), `${d.id} waits on a synergy`).toBe(true);
    }
  });

  it('has nine presence achievements, one per presence of the game (PRESENCES), each on presenceMet with its own id', () => {
    const presences = ACHIEVEMENTS.filter(d => d.on === 'presenceMet');
    expect(presences).toHaveLength(9);
    expect([...presences.map(d => d.where?.presence as string)].sort()).toEqual([...PRESENCE_BY_ID.keys()].sort());
    for (const d of presences) {
      expect(d.id).toBe(`presence.${d.where?.presence}`);
      expect(d.times).toBeUndefined();
    }
  });

  it('has 28 boss achievements, one destroyed and one converted for each of the 14 bosses', () => {
    const bosses = ACHIEVEMENTS.filter(d => d.on === 'bossOvercome');
    expect(bosses).toHaveLength(28);
    expect(ids(bosses).filter(id => !/\.(destroyed|converted)$/.test(id))).toEqual([]);
    expect(new Set(ACHIEVEMENT_BOSSES).size).toBe(14);
    for (const id of ACHIEVEMENT_BOSSES) {
      expect(ids(bosses)).toContain(`boss.${id}.destroyed`);
      expect(ids(bosses)).toContain(`boss.${id}.converted`);
    }
  });

  it('names exactly the bosses of src/content/bosses', () => {
    expect([...ACHIEVEMENT_BOSSES].sort()).toEqual(BOSSES.map(b => b.id).sort());
  });

  it('names exactly the meditations of src/content/presences/meditations.ts, three completions each', () => {
    expect([...ACHIEVEMENT_MEDITATIONS].sort()).toEqual(SEQUENCES.map(s => s.id).sort());
    const meds = ACHIEVEMENTS.filter(d => d.where?.meditation !== undefined);
    expect(meds).toHaveLength(6);
    for (const d of meds) expect(d.times).toBe(3);
    expect(ACHIEVEMENTS.find(d => d.id === 'meditation.hour')).toMatchObject({ on: 'meditationComplete', amount: 'seconds', times: 3600 });
  });

  it('has the first brew and the first meal', () => {
    expect(ACHIEVEMENTS.find(d => d.id === 'brew.first')).toEqual({ id: 'brew.first', on: 'brew' });
    expect(ACHIEVEMENTS.find(d => d.id === 'cook.first')).toEqual({ id: 'cook.first', on: 'cook' });
  });

  it('has three book section achievements and keeps the other two book achievements', () => {
    const book = ACHIEVEMENTS.filter(d => d.id.startsWith('book.'));
    expect(book).toHaveLength(5);
    expect(book.filter(d => d.on === 'bookSectionReached').map(d => d.where?.section)).toEqual([
      'tutorial', 'achievements', 'practices',
    ]);
    expect(book.find(d => d.id === 'book.back')).toEqual({ id: 'book.back', on: 'bookBack' });
    expect(book.find(d => d.id === 'book.complete')).toEqual({ id: 'book.complete', on: 'pageReached', where: { final: true } });
  });


  it('the Shadow\'s converted entry also takes the stillness ending, and its destroyed entry does not', () => {
    const converted = ACHIEVEMENTS.find(d => d.id === 'boss.shadow.converted');
    const destroyed = ACHIEVEMENTS.find(d => d.id === 'boss.shadow.destroyed');
    expect(converted?.where).toEqual({ boss: 'shadow', how: ['converted', 'stillness'] });
    expect(destroyed?.where).toEqual({ boss: 'shadow', how: 'destroyed' });
  });

  it('every event is one the catalogue declares', () => {
    for (const d of ACHIEVEMENTS) expect(ACHIEVEMENT_EVENTS).toContain(d.on);
  });

  it('every id has its two message keys in English and in Spanish', () => {
    for (const d of ACHIEVEMENTS) {
      for (const suffix of ['name', 'desc']) {
        const key = `achievement.${d.id}.${suffix}`;
        expect(key in EN.messages, `English ${key}`).toBe(true);
        expect(key in ES.messages, `Spanish ${key}`).toBe(true);
      }
    }
  });

  it('the catalogue validator refuses a broken catalogue', () => {
    const broken: AchievementDef[] = [
      { id: 'a.one', on: 'brew' },
      { id: 'a.one', on: 'brew' },
      { id: 'Bad Id', on: 'brew' },
      { id: 'a.two', on: 'brew', times: 0 },
      { id: 'a.three', on: 'nothing' as never },
      { id: 'a.four', on: 'brew', where: { potion: { nested: true } as never } },
    ];
    const errors = catalogueErrors(broken);
    expect(errors.some(e => e.includes('duplicate'))).toBe(true);
    expect(errors.some(e => e.includes('must match'))).toBe(true);
    expect(errors.some(e => e.includes('times'))).toBe(true);
    expect(errors.some(e => e.includes('unknown event'))).toBe(true);
    expect(errors.some(e => e.includes('where.potion'))).toBe(true);
    const many = Array.from({ length: 101 }, (_, i) => ({ id: `x.${i}`, on: 'brew' as const }));
    expect(catalogueErrors(many).some(e => e.includes('cap is 100'))).toBe(true);
  });
});

describe('matching (where, and a list means any of its values)', () => {
  it('a destroyed Resistance matches its destroyed entry and not its converted one', () => {
    const d = ACHIEVEMENTS.find(x => x.id === 'boss.resistance.destroyed')!;
    const c = ACHIEVEMENTS.find(x => x.id === 'boss.resistance.converted')!;
    expect(matches(d, 'bossOvercome', { boss: 'resistance', floor: 1, how: 'destroyed' })).toBe(true);
    expect(matches(d, 'bossOvercome', { boss: 'resistance', floor: 1, how: 'converted' })).toBe(false);
    expect(matches(c, 'bossOvercome', { boss: 'resistance', floor: 1, how: 'destroyed' })).toBe(false);
  });

  it('a missing payload field does not match', () => {
    const d = ACHIEVEMENTS.find(x => x.id === 'boss.resistance.destroyed')!;
    expect(matches(d, 'bossOvercome', { boss: 'resistance' })).toBe(false);
  });

  it('another event never matches', () => {
    const d = ACHIEVEMENTS.find(x => x.id === 'brew.first')!;
    expect(matches(d, 'cook', {})).toBe(false);
  });
});

describe('the tracker (ACHIEVEMENTS §2, MASTERY §1)', () => {
  it('unlocks an achievement once, at the given time', () => {
    const first = run(EMPTY, 'brew', BREW);
    expect(ids(first.unlocked)).toEqual(['brew.first']);
    expect(first.state.achievements).toEqual({ 'brew.first': NOW });
    const again = run(first.state, 'brew', BREW, NOW + 5);
    expect(again.unlocked).toEqual([]);
    expect(again.state).toBe(first.state);
    expect(again.state.achievements['brew.first']).toBe(NOW);
  });

  it('brew.first counts any potion, the Plain Tonic included', () => {
    expect(ids(run(EMPTY, 'brew', { ...BREW, potion: 'plain-tonic' }).unlocked)).toEqual(['brew.first']);
  });

  it('the Rebirth Draught unlocks brew.rebirth once, and no other potion does', () => {
    const firstBrewed: AchievementState = { achievements: { 'brew.first': NOW }, counts: {} };
    const rebirth = run(firstBrewed, 'brew', { ...BREW, potion: 'rebirth-draught' });
    expect(ids(rebirth.unlocked)).toEqual(['brew.rebirth']);
    expect(rebirth.state.achievements['brew.rebirth']).toBe(NOW);
    expect(run(rebirth.state, 'brew', { ...BREW, potion: 'rebirth-draught' }, NOW + 5).unlocked).toEqual([]);
    const other = run(firstBrewed, 'brew', { ...BREW, potion: 'berserker-draught' });
    expect(ids(other.unlocked)).not.toContain('brew.rebirth');
    expect(other.state.achievements['brew.rebirth']).toBeUndefined();
  });

  it('honours the real terminal advance, not a retired page number', () => {
    for (const page of [6, 7, 54, 69, 100, 120]) expect(ids(run(EMPTY, 'pageReached', { page }).unlocked)).toEqual([]);
    const end = run(EMPTY, 'pageReached', { page: 118, final: true });
    expect(ids(end.unlocked)).toEqual(['book.complete']);
    expect(run(end.state, 'pageReached', { page: 119, final: true }).unlocked).toEqual([]);
  });


  it('requires each exact exterior practice and its authored source on the physical pickup event', () => {
    for (const [region, item] of [['ice','thoughtstopping'], ['port','freediving'], ['mountain','selfefficacy']]) {
      const source = region + ':' + item;
      for (const [event, p] of [
        ['itemGained', { id: item, source }], ['outerPracticeCollected', { item }],
        ['outerPracticeCollected', { source }], ['outerPracticeCollected', { item, source: 'other:' + item }],
        ['outerPracticeCollected', { item: 'guarding-the-centre', source }],
      ] as const) expect(run(EMPTY,event,p).unlocked).toEqual([]);
      const won = run(EMPTY,'outerPracticeCollected',{ item, source });
      expect(ids(won.unlocked)).toEqual(['landmark.' + region]);
      expect(run(won.state,'outerPracticeCollected',{ item, source }).unlocked).toEqual([]);
    }
  });

  it('cook.first unlocks on the first meal', () => {
    expect(ids(run(EMPTY, 'cook', COOK).unlocked)).toEqual(['cook.first']);
  });

  it('a meditation with times 3 needs three completed sittings, and counts them', () => {
    const one = run(EMPTY, 'meditationComplete', { meditation: 'ground', source: 'roots' });
    expect(one.unlocked).toEqual([]);
    expect(one.state.counts).toEqual({ 'meditation.ground': 1 });
    const two = run(one.state, 'meditationComplete', { meditation: 'ground', source: 'vault' });
    expect(two.unlocked).toEqual([]);
    expect(two.state.counts).toEqual({ 'meditation.ground': 2 });
    const three = run(two.state, 'meditationComplete', { meditation: 'ground', source: 'roots' });
    expect(ids(three.unlocked)).toEqual(['meditation.ground']);
    expect(three.state.achievements).toEqual({ 'meditation.ground': NOW });
    expect(three.state.counts).toEqual({});
  });

  it('a sitting of another meditation does not count toward this one', () => {
    const r = run(EMPTY, 'meditationComplete', { meditation: 'dusk', source: 'roots' });
    expect(r.state.counts).toEqual({ 'meditation.dusk': 1 });
    expect(r.state.counts['meditation.ground']).toBeUndefined();
  });

  it('a locked times achievement keeps its count across calls with the state it was given', () => {
    const start: AchievementState = { achievements: {}, counts: { 'meditation.box': 2 } };
    const done = run(start, 'meditationComplete', { meditation: 'box', source: 'roots' });
    expect(ids(done.unlocked)).toEqual(['meditation.box']);
    expect(start.counts).toEqual({ 'meditation.box': 2 });
  });

  it('the hour adds the seconds of each finished sitting across runs, unlocks at 3600, and an event with no seconds counts nothing', () => {
    expect(run(EMPTY, 'meditationComplete', { meditation: 'ground', source: 'roots' }).state.counts['meditation.hour']).toBeUndefined();
    const a = run(EMPTY, 'meditationComplete', { meditation: 'ground', source: 'roots', seconds: 1800 });
    expect(a.state.counts['meditation.hour']).toBe(1800);
    const b = run(a.state, 'meditationComplete', { meditation: 'dusk', source: 'vault', seconds: 1799 });
    expect(ids(b.unlocked)).not.toContain('meditation.hour');
    expect(b.state.counts['meditation.hour']).toBe(3599);
    const c = run(b.state, 'meditationComplete', { meditation: 'box', source: 'roots', seconds: 1 });
    expect(ids(c.unlocked)).toContain('meditation.hour');
    expect(c.state.achievements['meditation.hour']).toBe(NOW);
    expect(c.state.counts['meditation.hour']).toBeUndefined();
  });

  it('a destroyed boss unlocks only its destroyed achievement, a converted one only its converted one', () => {
    const d = run(EMPTY, boss('inertia', 'destroyed').event, boss('inertia', 'destroyed').payload);
    expect(ids(d.unlocked)).toEqual(['boss.inertia.destroyed']);
    const c = run(EMPTY, boss('inertia', 'converted').event, boss('inertia', 'converted').payload);
    expect(ids(c.unlocked)).toEqual(['boss.inertia.converted']);
  });

  it('the second destruction of the same boss gives nothing', () => {
    const first = run(EMPTY, 'bossOvercome', { boss: 'hoard', floor: 2, how: 'destroyed' });
    const second = run(first.state, 'bossOvercome', { boss: 'hoard', floor: 2, how: 'destroyed' });
    expect(second.unlocked).toEqual([]);
    expect(second.state).toBe(first.state);
  });

  it('the Shadow turned by stillness unlocks boss.shadow.converted, and not boss.shadow.destroyed', () => {
    const r = run(EMPTY, 'bossOvercome', { boss: 'shadow', floor: 9, how: 'stillness' });
    expect(ids(r.unlocked)).toEqual(['boss.shadow.converted']);
    expect(isUnlocked(r.state, 'boss.shadow.destroyed')).toBe(false);
  });

  it('the Shadow turned by a conversion unlocks boss.shadow.converted too', () => {
    expect(ids(run(EMPTY, 'bossOvercome', { boss: 'shadow', floor: 9, how: 'converted' }).unlocked)).toEqual(['boss.shadow.converted']);
  });

  it('the Shadow destroyed unlocks only boss.shadow.destroyed', () => {
    expect(ids(run(EMPTY, 'bossOvercome', { boss: 'shadow', floor: 9, how: 'destroyed' }).unlocked)).toEqual(['boss.shadow.destroyed']);
  });

  it('retires Face to Face without changing the existing Shadow outcomes', () => {
    expect(ACHIEVEMENTS.some(d => d.id === 'boss.shadow.max-difficulty')).toBe(false);
    expect(ids(run(EMPTY, 'bossOvercome', { boss: 'shadow', floor: 9, how: 'destroyed', mastery: 99 }).unlocked)).toEqual(['boss.shadow.destroyed']);
  });

  it('does not repurpose the historical single-run chakra badge or pre-award the new climb', () => {
    const historical = { ...EMPTY, achievements: { 'chakra.all-in-run': 1234 } };
    expect(RETIRED_ACHIEVEMENTS).toContain('chakra.all-in-run');
    expect(ids(ACHIEVEMENTS)).not.toContain('chakra.all-in-run');
    const allChakras = run(historical, 'chakrasAll', { chakras: 7 });
    expect(ids(allChakras.unlocked)).toEqual(['chakra.all']);
    expect(allChakras.state.achievements['climb.boss-current']).toBeUndefined();
    const climb = run(allChakras.state, 'bossCurrentAscent', { from: 2, to: 1 });
    expect(ids(climb.unlocked)).toEqual(['climb.boss-current']);
    expect(climb.state.achievements['chakra.all-in-run']).toBe(1234);
    expect(run(climb.state, 'bossCurrentAscent', { from: 2, to: 1 }).unlocked).toEqual([]);
  });

  it('awards new discoveries once and first surface arrivals regardless of floor of origin', () => {
    expect(ids(run(EMPTY, 'surfaceEnter', { from: 6 }).unlocked)).toEqual(['climb.surface']);
    for (const [event, id] of [
      ['hellEntered', 'outer.hell'],
      ['secretRoomEntered', 'secret.room'], ['secretBreathingAcquired', 'secret.remember-breathing'],
      ['bossCurrentAscent', 'climb.boss-current'],
    ]) {
      const first = run(EMPTY, event, {});
      expect(ids(first.unlocked)).toEqual([id]);
      expect(run(first.state, event, {}).unlocked).toEqual([]);
    }
  });

  it('replaces A Little Longer with The Path of Peace in the same slot, without awarding one for the other', () => {
    expect(ACHIEVEMENTS[15].id).toBe('ending.peace');
    expect(RETIRED_ACHIEVEMENTS).toContain('meditation.another');
    expect(run(EMPTY, 'meditationAnother', { meditation: 'ground' }).unlocked).toEqual([]);
    const known = { ...EMPTY, achievements: { 'sun.illumination': 1, 'meditation.another': 2 } };
    expect(mastery(known)).toBe(1);
    expect(run(known, 'illumination', { friends: 3 }).unlocked).toEqual([]);
    expect(ids(run(known, 'illumination', { friends: 3, peaceful: true }).unlocked)).toEqual(['ending.peace']);
  });

  it('several first times in one run each count, in any order', () => {
    let s = EMPTY;
    s = run(s, 'bossOvercome', { boss: 'verdict', floor: 3, how: 'converted' }).state;
    s = run(s, 'bossOvercome', { boss: 'grudge', floor: 4, how: 'destroyed' }).state;
    s = run(s, 'brew', BREW).state;
    expect(mastery(s)).toBe(3);
  });

  it('an event that unlocks two entries at once gives both, in catalogue order', () => {
    const pair: AchievementDef[] = [
      { id: 'x.first', on: 'brew' },
      { id: 'x.second', on: 'brew' },
    ];
    const r = track(EMPTY, 'brew', BREW, NOW, pair);
    expect(ids(r.unlocked)).toEqual(['x.first', 'x.second']);
  });

  it('an event no entry waits for changes nothing and returns the same state', () => {
    const r = run(EMPTY, 'roomEnter', { room: 1, floor: 0, type: 'normal', template: 't', firstVisit: true });
    expect(r.unlocked).toEqual([]);
    expect(r.state).toBe(EMPTY);
  });

  it('never modifies the state it is given', () => {
    const before: AchievementState = { achievements: { 'brew.first': 1 }, counts: { 'meditation.ground': 1 } };
    const snapshot = JSON.stringify(before);
    run(before, 'meditationComplete', { meditation: 'ground', source: 'roots' });
    run(before, 'cook', COOK);
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it('a deity won unlocks exactly its own sky.<animal>.won, once, and never a floor boss\'s (issue #361)', () => {
    for (const animal of ACHIEVEMENT_DEITIES) {
      const first = run(EMPTY, 'deityWon', { animal, floor: 1 });
      expect(ids(first.unlocked)).toEqual([`sky.${animal}.won`]);
      expect(ids(run(first.state, 'deityWon', { animal, floor: 1 }).unlocked)).toEqual([]);
    }
    expect(ids(run(EMPTY, 'bossOvercome', { boss: 'panda', floor: 1, how: 'converted' }).unlocked)).toEqual([]);
    expect(ids(run(EMPTY, 'deityWon', { animal: 'resistance', floor: 1 }).unlocked)).toEqual([]);
  });

  it('a placement before the pact counts for nothing now that blocks.placed is removed (#361)', () => {
    const r = run(EMPTY, 'blockPlaced', { afterPact: false });
    expect(r.unlocked).toEqual([]);
    expect(r.state.counts).toEqual({});
  });

  it('does not unlock any award from the retired projection counts', () => {
    let s = EMPTY;
    for (const event of ['projectionConverted', 'projectionDestroyed']) {
      for (let i = 0; i < 100; i++) s = run(s, event, { def: 'doubt', boss: false }).state;
    }
    expect(s).toBe(EMPTY);
  });

  it('Kundalini requires three completions of EACH canonical secret meditation', () => {
    expect([...KUNDALINI_MEDITATIONS]).toEqual(SECRET_SEQUENCES.map(def => def.id));
    const event = (s: AchievementState, meditation: string) => run(s, 'meditationComplete', { meditation });
    let s = EMPTY;
    for (let i = 0; i < 12; i++) s = event(s, 'mula').state;
    expect(s.counts['meditation.kundalini:mula']).toBe(3);
    expect(s.achievements['meditation.kundalini']).toBeUndefined();
    for (const id of ['sufi', 'sufi', 'sufi', 'fire', 'fire']) s = event(s, id).state;
    expect(s.achievements['meditation.kundalini']).toBeUndefined();
    const done = event(s, 'fire');
    expect(ids(done.unlocked)).toEqual(['meditation.kundalini']);
    expect(done.state.counts).toEqual({});
    expect(event(done.state, 'fire').state).toBe(done.state);
  });


  it('a chakra unlocks on its own synergy the first time, and another synergy never unlocks it', () => {
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'hearth' }).unlocked)).toEqual(['synergy.hearth']);
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'chakra_root' }).unlocked)).toEqual(['chakra.root']);
    const first = run(EMPTY, 'synergyOn', { synergy: 'chakra_brow' });
    expect(ids(first.unlocked)).toEqual(['chakra.brow']);
    expect(ids(run(first.state, 'synergyOn', { synergy: 'chakra_brow' }).unlocked)).toEqual([]);
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'embodied' }).unlocked)).toEqual([]);
  });

  it('the fifteen approved achievements, eight chakra awards and boss-current ascent unlock on their own events, once', () => {
    const approved = ACHIEVEMENTS.filter(d => d.id.startsWith('chakra.') || d.id.startsWith('synergy.') || d.id.startsWith('presence.') || d.id === 'climb.boss-current');
    expect(approved).toHaveLength(24);
    for (const d of approved) {
      const payload = { ...d.where } as Payload;
      const r = run(EMPTY, d.on, payload);
      expect(ids(r.unlocked), d.id).toEqual([d.id]);
      expect(ids(run(r.state, d.on, payload).unlocked), `${d.id} once`).toEqual([]);
    }
  });

  it('chakra.all unlocks on chakrasAll only, once, and no chakra synergy unlocks it', () => {
    const first = run(EMPTY, 'chakrasAll', { chakras: 7 });
    expect(ids(first.unlocked)).toEqual(['chakra.all']);
    expect(ids(run(first.state, 'chakrasAll', { chakras: 7 }).unlocked)).toEqual([]);
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'chakra_crown' }).unlocked)).toEqual(['chakra.crown']);
  });

  it('a synergy achievement unlocks on its own synergy only, and an event for another synergy leaves it locked', () => {
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'spider_sense' }).unlocked)).toEqual(['synergy.spider-sense']);
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'one_clear_cut' }).unlocked)).toEqual([]);
    expect(RETIRED_ACHIEVEMENTS).toContain('synergy.one-clear-cut');
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'one-clear-cut' }).unlocked)).toEqual([]);
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'doublehelix' }).unlocked)).toEqual(['synergy.doublehelix']);
    expect(ids(run(EMPTY, 'synergyOn', { synergy: 'flooding' }).unlocked)).not.toContain('synergy.hearth');
  });

  it('a presence achievement fires once per presence: its first meeting unlocks it, another presence does not', () => {
    const first = run(EMPTY, 'presenceMet', { presence: 'cartographer' });
    expect(ids(first.unlocked)).toEqual(['presence.cartographer']);
    expect(ids(run(first.state, 'presenceMet', { presence: 'cartographer' }).unlocked)).toEqual([]);
    expect(ids(run(first.state, 'presenceMet', { presence: 'child' }).unlocked)).toEqual(['presence.child']);
    expect(ids(run(EMPTY, 'presenceMet', { presence: 'unknown' }).unlocked)).toEqual([]);
  });

  it('the deep desert\'s worm (#354): stepping off it after calming it unlocks exactly desert.worm.ridden, once', () => {
    const first = run(EMPTY, 'wormDismount', { warmth: 12 });
    expect(ids(first.unlocked)).toEqual(['desert.worm.ridden']);
    expect(ids(run(first.state, 'wormDismount', { warmth: 12 }).unlocked)).toEqual([]);
    expect(ACHIEVEMENTS.find(d => d.id === 'desert.worm.ridden')).toEqual({ id: 'desert.worm.ridden', on: 'wormDismount' });
    for (const c of [EN, ES]) for (const k of ['achievement.desert.worm.ridden.name', 'achievement.desert.worm.ridden.desc'] as const)
      expect((c.messages as Record<string, string>)[k], k).toBeTruthy();
  });

  it('the deep desert\'s worm killed (#354): three explosions in its mouth unlock exactly desert.worm.slain, once, never the rider\'s', () => {
    const first = run(EMPTY, 'wormKilled', { blasts: 3 });
    expect(ids(first.unlocked)).toEqual(['desert.worm.slain']);
    expect(ids(run(first.state, 'wormKilled', { blasts: 3 }).unlocked)).toEqual([]);
    expect(ACHIEVEMENTS.find(d => d.id === 'desert.worm.slain')).toEqual({ id: 'desert.worm.slain', on: 'wormKilled' });
    // each way has its own: the dismount does not unlock the kill's, nor the kill the dismount's
    expect(ids(run(EMPTY, 'wormDismount', { warmth: 12 }).unlocked)).not.toContain('desert.worm.slain');
    expect(ids(first.unlocked)).not.toContain('desert.worm.ridden');
    for (const c of [EN, ES]) for (const k of ['achievement.desert.worm.slain.name', 'achievement.desert.worm.slain.desc'] as const)
      expect((c.messages as Record<string, string>)[k], k).toBeTruthy();
  });

  it('the six branches of the tree (#329): the six branch practices held in one run unlock exactly tree.branches.all, once', () => {
    const first = run(EMPTY, 'branchPracticesAll', { practices: 6 });
    expect(ids(first.unlocked)).toEqual(['tree.branches.all']);
    expect(ids(run(first.state, 'branchPracticesAll', { practices: 6 }).unlocked)).toEqual([]);
  });

  it('the nine presences and the six synergies make the 15 of the owner\'s list; the total stays under the cap', () => {
    const all: Record<string, number> = {};
    for (const d of ACHIEVEMENTS.filter(x => x.id.startsWith('presence.') || x.id.startsWith('synergy.'))) all[d.id] = NOW;
    expect(mastery({ achievements: all })).toBe(15);
    expect(ACHIEVEMENTS.length).toBeLessThanOrEqual(ACHIEVEMENT_CAP);
    expect(catalogueErrors(ACHIEVEMENTS)).toEqual([]);
  });

  it('a removed state of being in an old save is kept and no longer counted (#362)', () => {
    expect(mastery({ achievements: { 'state.embodied': NOW, 'state.transcendent': NOW, 'chakra.root': NOW } })).toBe(1);
  });

  it('an unknown id in the save is kept, not counted and not an error', () => {
    const state: AchievementState = { achievements: { 'boss.gone.destroyed': 5, 'brew.first': 6 }, counts: {} };
    expect(mastery(state)).toBe(1);
    expect(run(state, 'cook', COOK).state.achievements['boss.gone.destroyed']).toBe(5);
  });
});

describe('Journey on clouds', () => {
  it('unlocks only for a cloud glide, once, not for practice collection', () => {
    expect(run(EMPTY, 'outerPracticeCollected', { source: 'desert:journey', item: 'journey' }).unlocked.map(d => d.id)).not.toContain('journey.cloud');
    const first = run(EMPTY, 'journeyCloudGlide', {});
    expect(first.unlocked.map(d => d.id)).toEqual(['journey.cloud']);
    expect(run(first.state, 'journeyCloudGlide', {}).unlocked).toEqual([]);
  });
});

describe('mastery (MASTERY §1)', () => {
  it('counts the unlocked catalogue ids: 0 at the start, 100 with every achievement', () => {
    expect(mastery(EMPTY)).toBe(0);
    const all: Record<string, number> = {};
    for (const d of ACHIEVEMENTS) all[d.id] = NOW;
    expect(mastery({ achievements: all })).toBe(100);
  });

  it('a book section achievement counts toward mastery like any other', () => {
    expect(mastery({ achievements: { 'book.section.tutorial': NOW } })).toBe(1);
  });

  it('is capped at 100 even when the catalogue is longer', () => {
    const big: AchievementDef[] = Array.from({ length: 120 }, (_, i) => ({ id: `big.${i}`, on: 'brew' as const }));
    const all: Record<string, number> = {};
    for (const d of big) all[d.id] = NOW;
    expect(mastery({ achievements: all }, big)).toBe(100);
  });

  it('keeps retired book records out of active mastery', () => {
    const achievements = { 'book.page.54': 1, 'book.page.100': 3, 'unknown': 5 };
    expect(mastery({ achievements })).toBe(0);
    expect(ids(ACHIEVEMENTS)).not.toContain('book.page.54');
    expect(ids(ACHIEVEMENTS)).toContain('book.back');
    expect(ids(ACHIEVEMENTS)).toContain('book.complete');
  });

  it('counts only ids the catalogue has', () => {
    expect(mastery({ achievements: { 'boss.gone.destroyed': 1, 'meditation.river': 1 } })).toBe(1);
  });

  it('a locked times achievement with a count of two does not count toward the level', () => {
    const state: AchievementState = { achievements: {}, counts: { 'meditation.ground': 2 } };
    expect(mastery(state)).toBe(0);
    expect(isUnlocked(state, 'meditation.ground')).toBe(false);
  });
});

describe('Kali replaces Somatic Release (#1170)', () => {
  it('grants Kali when its two-copy synergy activates and preserves the old award as history', () => {
    expect(RETIRED_ACHIEVEMENTS).toContain('synergy.somatic-release');
    expect(ids(ACHIEVEMENTS)).not.toContain('synergy.somatic-release');
    const old = { achievements: { 'synergy.somatic-release': 123 }, counts: {} };
    const result = run(old, 'synergyOn', { synergy: 'kali' });
    expect(result.unlocked.map(d => d.id)).toContain('synergy.kali');
    expect(result.state.achievements['synergy.somatic-release']).toBe(123);
    expect(ACHIEVEMENTS).toHaveLength(100);
  });
});
