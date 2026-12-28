// The Roots' achievements in the game (docs/design/built/progression/ACHIEVEMENTS.md §2-4, MASTERY.md, REWARDS.md
// §3-§6): what the session keeper does with the events the game emits, the notice's words in both languages, the toll's
// wait for an open card, the Roots' practices drawn at run start, and the crate chance of floor 0. The Game itself needs
// WebGL, so its wiring is checked in the browser; the rules it calls are checked here.

import { afterEach, describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, BESTIARY_ACHIEVEMENT } from '../src/content/achievements';
import { chakrasComplete } from '../src/content/chakras';
import { ITEM_BY_ID } from '../src/content/items';
import { CRATE_DROP_MIN, crateChanceInBand } from '../src/content/tables/crates';
import { CRATE_CHANCE_CAP, EXTRA_PRACTICE_BAND, FIXED_PRACTICES, ROOTS_CURVE_PROGRESSIVE, ROOTS_CURVE_STARTER, gainsAt, rootsRewards, rootsCrateChance } from '../src/content/tables/roots-mastery';
import { AchievementKeeper, cardKeys, gainParams, gainText, noticeKeys, noticeMillis, NOTICE_LONG_CHARS, sittingPayload, tollMayOpen, type AchievementNotice } from '../src/game/achievement-keeper';
import { mastery, type Payload } from '../src/game/achievements';
import { bestiaryVariations, completedCategories, completion, contentIds, variationsOf } from '../src/game/completion';
import { defaultMeta, loadMeta, mergeMeta, type LoadedMeta, type MetaStore } from '../src/game/meta';
import { drawRootsItems, spotKey } from '../src/game/roots-draws';
import { EN, type MessageKey } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { locale, setLocale, t } from '../src/i18n';
import { SURFACE, pedestalSlots } from '../src/world/floor';
import { buildRun } from './helpers';

const NOW = 1_700_000_000_000;
const BOSS_DOWN: Payload = { boss: 'resistance', floor: 1, how: 'destroyed' };

/** An in-memory store that counts its writes: the save is written through it. */
function memory(initial: string | null = null): MetaStore & { value: string | null; writes: number } {
  const s = { value: initial, writes: 0, read: () => s.value, write: (v: string) => { s.value = v; s.writes++; } };
  return s;
}

/** A fresh record, as the browser store would hand it to the game at start. */
function fresh(store: MetaStore = memory()): { record: LoadedMeta; store: MetaStore & { writes: number } } {
  return { record: loadMeta(store), store: store as MetaStore & { writes: number } };
}

/** The session's keeper on a record, the way the game makes one at start (game.ts constructor). */
function session(record: LoadedMeta, store: MetaStore) {
  return new AchievementKeeper(record, store);
}

const ids = (ns: readonly AchievementNotice[]) => ns.map(n => n.id);

let saved = locale();
afterEach(() => setLocale(saved));

describe('bosses: destroyed and turned to your side (ACHIEVEMENTS §1)', () => {
  it('a boss destroyed unlocks its destroyed achievement once, and queues one notice', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    const fresh1 = k.track('bossOvercome', BOSS_DOWN, NOW);
    expect(ids(fresh1)).toEqual(['boss.resistance.destroyed']);
    expect(record.achievements).toEqual({ 'boss.resistance.destroyed': NOW });
    expect(k.pending).toBe(1);
    expect(k.level).toBe(1);
  });

  it('the save is written at once, with the unlock in it', () => {
    const { record, store } = fresh();
    session(record, store).track('bossOvercome', BOSS_DOWN, NOW);
    expect(store.writes).toBe(1);
    const back = loadMeta(store);
    expect(back.achievements).toEqual({ 'boss.resistance.destroyed': NOW });
  });

  it('the same boss converted in another run unlocks the other achievement, and its own notice', () => {
    const { record, store } = fresh();
    session(record, store).track('bossOvercome', BOSS_DOWN, NOW);
    // a new run is a new session on the same record
    const next = session(loadMeta(store), store);
    const converted = next.track('bossOvercome', { boss: 'resistance', floor: 1, how: 'converted' }, NOW + 1);
    expect(ids(converted)).toEqual(['boss.resistance.converted']);
    expect(next.level).toBe(2);
  });

  it('two bosses in one run give two notices, in the order they were overcome', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.track('bossOvercome', BOSS_DOWN, NOW);
    k.track('bossOvercome', { boss: 'verdict', floor: 3, how: 'converted' }, NOW + 1);
    const first = k.peek()!;
    k.confirm(first);
    const second = k.peek()!;
    k.confirm(second);
    expect([first.id, second.id]).toEqual(['boss.resistance.destroyed', 'boss.verdict.converted']);
    expect([first.level, second.level]).toEqual([1, 2]);
    expect(k.peek()).toBeUndefined();
  });

  it('a notice leaves the queue only when its card is confirmed: peeking, or a card cut off, keeps it', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.track('bossOvercome', BOSS_DOWN, NOW);
    const card = k.peek()!;
    expect(k.peek()).toBe(card);
    expect(k.pending).toBe(1);
    // the card is cut off (a restart, a death, another banner): nothing confirmed, so it is still the next card
    expect(k.peek()).toBe(card);
    expect(k.pending).toBe(1);
    k.confirm(card);
    expect(k.pending).toBe(0);
    expect(k.peek()).toBeUndefined();
  });

  it('a late confirmation of a card that already left the queue removes nothing else', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.track('bossOvercome', BOSS_DOWN, NOW);
    k.track('bossOvercome', { boss: 'verdict', floor: 3, how: 'converted' }, NOW + 1);
    const first = k.peek()!, second = k.peek()!;
    expect(first).toBe(second);
    k.confirm(first);
    const next = k.peek()!;
    k.confirm(first);
    expect(k.peek()).toBe(next);
    expect(k.pending).toBe(1);
  });

  it('a second destruction of the same boss gives nothing: no level, no notice, no write', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.track('bossOvercome', BOSS_DOWN, NOW);
    k.confirm(k.peek()!);
    const writes = store.writes;
    expect(k.track('bossOvercome', BOSS_DOWN, NOW + 9)).toEqual([]);
    expect(k.pending).toBe(0);
    expect(k.level).toBe(1);
    expect(store.writes).toBe(writes);
  });

  it('the Shadow ended by stillness is turned to your side, and never destroyed', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('bossOvercome', { boss: 'shadow', floor: 9, how: 'stillness' }, NOW))).toEqual(['boss.shadow.converted']);
    expect(record.achievements['boss.shadow.destroyed']).toBeUndefined();
  });
});

describe('meditations: three completed sittings, across runs (ACHIEVEMENTS §1)', () => {
  it('three completed sittings of one meditation unlock it; a quick reward and a cancel do not count', () => {
    expect(sittingPayload('quick', 'ground', 'roots', 20)).toBeNull();
    expect(sittingPayload('cancel', 'ground', 'roots', 20)).toBeNull();
    const done = sittingPayload('complete', 'ground', 'roots', 20);
    expect(done).toEqual({ meditation: 'ground', source: 'roots', seconds: 20 });

    const { record, store } = fresh();
    const k = session(record, store);
    k.track('meditationComplete', done!, NOW);
    k.track('meditationComplete', sittingPayload('complete', 'ground', 'vault', 20)!, NOW + 1);
    expect(k.pending).toBe(0);
    expect(record.counts).toEqual({ 'meditation.ground': 2, 'meditation.hour': 40 });
    const third = k.track('meditationComplete', done!, NOW + 2);
    expect(ids(third)).toEqual(['meditation.ground']);
    expect(record.counts).toEqual({ 'meditation.hour': 60 });
  });

  it('a count is kept in the save while the achievement is locked', () => {
    const { record, store } = fresh();
    session(record, store).track('meditationComplete', { meditation: 'box', source: 'roots', seconds: 20 }, NOW);
    expect(loadMeta(store).counts).toEqual({ 'meditation.box': 1, 'meditation.hour': 20 });
    expect(mastery(record)).toBe(0);
  });
});

describe('stations and pages (ACHIEVEMENTS §1)', () => {
  it('the first brew unlocks brew.first once', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('brew', { potion: 'plain-tonic', iced: false, contents: 1, x: 0, y: 0, z: 0 }, NOW))).toEqual(['brew.first']);
    expect(k.track('brew', { potion: 'plain-tonic', iced: false, contents: 1, x: 0, y: 0, z: 0 }, NOW)).toEqual([]);
  });

  it('the first meal unlocks cook.first', () => {
    const { record, store } = fresh();
    expect(ids(session(record, store).track('cook', { meal: 'meal-small', part: 'flesh' }, NOW))).toEqual(['cook.first']);
  });

  it('recognises each section independently and only once', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    for (const section of ['tutorial', 'achievements', 'practices']) {
      expect(ids(k.track('bookSectionReached', { section }, NOW))).toEqual(['book.section.' + section]);
    }
    const restored = session(loadMeta(store), store);
    expect(restored.track('bookSectionReached', { section: 'tutorial' }, NOW + 1)).toEqual([]);
    expect(restored.level).toBe(3);
  });


  it('a notice for the page reached at a run\'s end waits in the queue for the next run', () => {
    const { record, store } = fresh();
    const endOfRun = session(record, store);
    endOfRun.track('pageReached', { page: 82, final: true }, NOW);
    expect(endOfRun.pending).toBe(1);
    // the queue is the session's, not the run's: the next run's keeper is the same one
    const card = endOfRun.peek();
    expect(card?.id).toBe('book.complete');
    endOfRun.confirm(card!);
  });
});

describe('blocks, projections and chakras (ACHIEVEMENTS §1)', () => {
  it('Kundalini progress persists across sessions without counting partial or unrelated sittings', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    for (const partial of ['cancel', 'quick'] as const) {
      expect(sittingPayload(partial, 'fire', 'vault', 0)).toBeNull();
    }
    for (const id of ['mula', 'mula', 'sufi', 'sufi', 'sufi', 'fire', 'fire', 'fire', 'ground']) {
      k.track('meditationComplete', sittingPayload('complete', id, 'vault', 36)!, NOW);
    }
    expect(record.achievements['meditation.kundalini']).toBeUndefined();
    const saved = loadMeta(store);
    expect(saved.counts['meditation.kundalini:mula']).toBe(2);
    expect(ids(session(saved, store).track('meditationComplete', sittingPayload('complete', 'mula', 'vault', 36)!, NOW + 1))).toEqual(['meditation.kundalini']);
    const done = loadMeta(store);
    expect(Object.keys(done.counts).filter(key => key.startsWith('meditation.kundalini:'))).toEqual([]);
  });


  it('keeps retired earned history without granting replacements', () => {
    const { record, store } = fresh();
    for (const id of ['projections.converted', 'projections.destroyed', 'book.page.7', 'book.page.69']) {
      record.achievements[id] = NOW;
    }
    const k = session(record, store);
    expect(k.level).toBe(0);
    expect(k.track('pageReached', { page: 69 }, NOW + 1)).toEqual([]);
    expect(k.track('projectionConverted', { def: 'doubt', boss: false }, NOW + 1)).toEqual([]);
    expect(ids(k.track('bookSectionReached', { section: 'achievements' }, NOW + 1))).toEqual(['book.section.achievements']);
    expect(loadMeta(store).achievements['book.page.69']).toBe(NOW);
  });


  it('each chakra unlocks the first time its synergy turns on, in any run, and a second time gives nothing', () => {
    const { record, store } = fresh();
    expect(ids(session(record, store).track('synergyOn', { synergy: 'chakra_solar' }, NOW))).toEqual(['chakra.solar']);
    const later = session(loadMeta(store), store);
    expect(later.track('synergyOn', { synergy: 'chakra_solar' }, NOW + 1)).toEqual([]);
    expect(ids(later.track('synergyOn', { synergy: 'chakra_heart' }, NOW + 2))).toEqual(['chakra.heart']);
    expect(later.level).toBe(2);
    expect(later.pending).toBe(1);
  });

  it('the seven chakras, opened across runs, let chakra.all unlock once, saved, and the save then reads every chakra', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    for (const c of ['root', 'sacral', 'solar', 'heart', 'throat', 'brow']) k.track('synergyOn', { synergy: `chakra_${c}` }, NOW);
    expect(chakrasComplete(id => k.unlocked(id))).toBe(false);
    const later = session(loadMeta(store), store);
    later.track('synergyOn', { synergy: 'chakra_crown' }, NOW + 1);
    expect(chakrasComplete(id => later.unlocked(id))).toBe(true);
    expect(ids(later.track('chakrasAll', { chakras: 7 }, NOW + 2))).toEqual(['chakra.all']);
    expect(later.track('chakrasAll', { chakras: 7 }, NOW + 3)).toEqual([]);
    expect(loadMeta(store).achievements['chakra.all']).toBe(NOW + 2);
    expect(later.level).toBe(8);
  });

  it('the sandbox and the lab unlock none of them and write nothing', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.live = false;
    for (let i = 0; i < 1000; i++) k.track('blockPlaced', { afterPact: true }, NOW);
    expect(k.track('synergyOn', { synergy: 'chakra_root' }, NOW)).toEqual([]);
    expect(k.track('chakrasAll', { chakras: 7 }, NOW)).toEqual([]);
    expect(k.track('projectionConverted', { def: 'doubt', boss: false }, NOW)).toEqual([]);
    expect(k.track('projectionDestroyed', { def: 'doubt', boss: false }, NOW)).toEqual([]);
    expect(k.pending).toBe(0);
    expect(store.writes).toBe(0);
    expect(record.counts['mind.crafter']).toBeUndefined();
    expect(k.track('deityWon', { animal: 'lion', floor: 4 }, NOW)).toEqual([]);
  });
});

describe('the sandbox and the lab (ACHIEVEMENTS §2)', () => {
  it('unlock nothing, queue nothing and write nothing', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.live = false;
    const before = JSON.stringify(record);
    expect(k.track('bossOvercome', BOSS_DOWN, NOW)).toEqual([]);
    expect(k.track('brew', { potion: 'x', iced: false, contents: 1, x: 0, y: 0, z: 0 }, NOW)).toEqual([]);
    expect(k.pending).toBe(0);
    expect(store.writes).toBe(0);
    expect(JSON.stringify(record)).toBe(before);
  });

  it('the Shadow at the maximum difficulty (#353) unlocks in a live run at level 99, never in the sandbox, and carving at difficulty 2 writes nothing', () => {
    const SHADOW_99: Payload = { boss: 'shadow', floor: 9, how: 'converted', mastery: 99 };
    const sandbox = fresh();
    const s = session(sandbox.record, sandbox.store);
    s.live = false;
    expect(s.track('bossOvercome', SHADOW_99, NOW)).toEqual([]);
    expect(sandbox.store.writes).toBe(0);

    const { record, store } = fresh();
    const k = session(record, store);
    const before = JSON.stringify(record);
    buildRun(5, 4, undefined, { mastery: 99, difficulty: 1.99 });
    expect(store.writes).toBe(0);
    expect(JSON.stringify(record)).toBe(before);
    expect(k.track('bossOvercome', { ...SHADOW_99, mastery: 98 }, NOW).map(n => n.id)).toEqual(['boss.shadow.converted']);
    expect(k.track('bossOvercome', SHADOW_99, NOW + 1).map(n => n.id)).toEqual([]);
    expect(k.track('bossOvercome', SHADOW_99, NOW + 2)).toEqual([]);
  });

  it('a record from a newer build is read-only: nothing is tracked or written', () => {
    const store = memory(JSON.stringify({ ...defaultMeta(), v: 5 }));
    const record = loadMeta(store);
    expect(record.readOnly).toBe(true);
    const k = session(record, store);
    expect(k.track('bossOvercome', BOSS_DOWN, NOW)).toEqual([]);
    expect(store.writes).toBe(0);
  });
});

describe('the Roots and the way up, the Listener, the book and bedrock (ACHIEVEMENTS §1, issue #179)', () => {
  it('a death unlocks nothing: death.roots is removed (issue #361)', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    for (const floor of [-1, 0, 1]) expect(ids(k.track('playerDied', { floor, source: 'bomb' }, NOW))).toEqual([]);
  });

  it('a deity of the sky won unlocks its achievement once, saved at once (issue #361)', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('deityWon', { animal: 'elephant', floor: 3 }, NOW))).toEqual(['sky.elephant.won']);
    expect(loadMeta(store).achievements['sky.elephant.won']).toBe(NOW);
    expect(k.track('deityWon', { animal: 'elephant', floor: 3 }, NOW + 1)).toEqual([]);
  });

  it('Root to Crown: a climb from the Roots into the surface unlocks it once', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('surfaceEnter', { from: 1 }, NOW))).toEqual(['climb.surface']);
    expect(ids(k.track('surfaceEnter', { from: 0 }, NOW))).toEqual([]);
    expect(ids(k.track('surfaceEnter', { from: 0 }, NOW + 1))).toEqual([]);
  });

  it('Into the Crown: entering the canopy story unlocks it; the trunk and the branches do not', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('treeStory', { story: 'roots' }, NOW))).toEqual([]);
    expect(ids(k.track('treeStory', { story: 'branches' }, NOW))).toEqual([]);
    expect(ids(k.track('treeStory', { story: 'canopy' }, NOW))).toEqual(['climb.crown']);
    expect(ids(k.track('treeStory', { story: 'canopy' }, NOW + 1))).toEqual([]);
  });

  it('Made Omh is historical and cannot be unlocked anymore', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('completionFull', { percent: 100 }, NOW))).toEqual([]);
    expect(ids(k.track('completionFull', { percent: 100 }, NOW + 1))).toEqual([]);
  });

  it('the four categories (issue #361): each category at 100% unlocks its achievement once, and nothing else', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('completionPart', { part: 'bosses' }, NOW))).toEqual(['completion.bosses']);
    expect(ids(k.track('completionPart', { part: 'bosses' }, NOW + 1))).toEqual([]);
    expect(ids(k.track('completionPart', { part: 'practices' }, NOW + 2))).toEqual(['completion.practices']);
    expect(ids(k.track('completionPart', { part: 'floors' }, NOW + 3))).toEqual(['completion.floors']);
    expect(ids(k.track('completionPart', { part: 'recipes' }, NOW + 4))).toEqual(['completion.recipes']);
    // the bestiary's category is bestiary.full (issue #360): its 100% unlocks that achievement, and nothing else
    expect(ids(k.track('completionPart', { part: 'bestiary' }, NOW + 5))).toEqual(['bestiary.full']);
  });

  it('the sandbox unlocks no category achievement and writes nothing (issue #361)', () => {
    let writes = 0;
    const store: MetaStore = { read: () => null, write: () => { writes++; } };
    const sandbox = session(loadMeta(store), store);
    sandbox.live = false;
    for (const part of ['floors', 'bosses', 'practices', 'recipes', 'bestiary']) expect(sandbox.track('completionPart', { part }, NOW)).toEqual([]);
    expect(writes).toBe(0);
  });

  it('Know Thyself: the bestiary part at 100% unlocks bestiary.full once, and nothing else', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('completionPart', { part: 'bestiary' }, NOW))).toEqual(['bestiary.full']);
    expect(ids(k.track('completionPart', { part: 'bestiary' }, NOW + 1))).toEqual([]);
  });

  it('Know Thyself stays locked while one creature is missing, even with every variation of every projection seen', () => {
    const content = contentIds();
    const variations = content.variations ?? {};
    const projections = Object.keys(variations);
    const others = content.bestiary.filter(id => !(id in variations));
    const withoutOne = [...projections.flatMap(id => variationsOf(id)), ...others.slice(1)];
    const incomplete = completion({ achievements: {}, roots: { page: 1 }, firsts: { bestiary: withoutOne } }, content);
    expect(bestiaryVariations({ bestiary: withoutOne }, content).complete).toBe(projections.length);
    expect(incomplete.parts.bestiary).toEqual({ done: content.bestiary.length - 1, total: content.bestiary.length });
    const { record, store } = fresh();
    const k = session(record, store);
    // the game emits completionPart only for the categories at 100% (completedCategories, completion.ts)
    const due = completedCategories(incomplete, id => k.unlocked(id));
    expect(due).not.toContain('bestiary');
    for (const part of due) k.track('completionPart', { part }, NOW);
    expect(k.unlocked(BESTIARY_ACHIEVEMENT)).toBe(false);
    // the last creature seen completes the part, and the achievement follows once
    const complete = completion({ achievements: {}, roots: { page: 1 }, firsts: { bestiary: [...withoutOne, others[0]] } }, content);
    expect(completedCategories(complete, id => k.unlocked(id))).toContain('bestiary');
    expect(ids(k.track('completionPart', { part: 'bestiary' }, NOW + 1))).toEqual([BESTIARY_ACHIEVEMENT]);
  });

  it('once a bedrock achievement is in the save, the check can stop: unlocked() says so', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(k.unlocked('bedrock.touch')).toBe(false);
    k.track('bedrockTouch', { side: 'below' }, NOW);
    expect(k.unlocked('bedrock.touch')).toBe(true);
  });

  it('The Unbreakable Floor and Turning Back unlock on their one event', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(ids(k.track('bedrockTouch', { side: 'west' }, NOW))).toEqual(['bedrock.touch']);
    expect(ids(k.track('bookBack', { from: 2, page: 1 }, NOW))).toEqual(['book.back']);
  });

  it('no longer tracks Mind Crafter after a pact', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.recordPact();
    expect(loadMeta(store).pact).toBe(true);
    for (let i = 0; i < 1000; i++) expect(k.track('blockPlaced', { afterPact: true }, NOW)).toEqual([]);
    expect(record.counts['mind.crafter']).toBeUndefined();
    expect(record.achievements['mind.crafter']).toBeUndefined();
  });

  it('the first pact is saved once, and a later pact writes nothing; the sandbox saves no pact', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(k.pact).toBe(false);
    k.recordPact();
    const writes = store.writes;
    k.recordPact();
    expect(store.writes).toBe(writes);
    expect(k.pact).toBe(true);
    const lab = fresh();
    const off = session(lab.record, lab.store);
    off.live = false;
    off.recordPact();
    expect(lab.store.writes).toBe(0);
    expect(lab.record.pact).toBeUndefined();
  });

  it('two tabs keep the pact: the merge is an OR, and a stored pact is never lost', () => {
    const base = defaultMeta();
    expect(mergeMeta(base, { ...base, pact: true }).pact).toBe(true);
    expect(mergeMeta({ ...base, pact: true }, base).pact).toBe(true);
    expect(mergeMeta(base, base).pact).toBeUndefined();
  });

  it('the pact is kept in the save as an optional field, and a record without it reads as not made', () => {
    expect(loadMeta(memory(JSON.stringify({ v: 2, staircase: false, roots: { page: 1 }, achievements: {}, counts: {}, pact: true }))).pact).toBe(true);
    expect(loadMeta(memory(JSON.stringify({ v: 2, staircase: false, roots: { page: 1 }, achievements: {}, counts: {} }))).pact).toBeUndefined();
  });
});

describe('the notice (ACHIEVEMENTS §4)', () => {
  /** Every key a notice of any achievement, at any level from 1 to 100, can use. */
  function everyKey(): Set<MessageKey> {
    const keys = new Set<MessageKey>();
    for (const d of ACHIEVEMENTS) for (let level = 1; level <= 100; level++) {
      for (const k of noticeKeys({ id: d.id, level, gains: gainsAt(level) })) keys.add(k);
    }
    return keys;
  }

  it('the card shows the name, what the achievement does, the kicker and the mastery count, and no gain line (issue #191)', () => {
    for (const d of ACHIEVEMENTS) for (const level of [1, 36, 100]) {
      const c = cardKeys({ id: d.id, level, gains: gainsAt(level) });
      expect(c).toEqual({ name: `achievement.${d.id}.name`, desc: `achievement.${d.id}.desc`, kicker: 'achievement.card.kicker', mastery: 'achievement.card.mastery' });
      expect(Object.values(c)).not.toContain('achievement.card.gain');
    }
  });

  it('stays on screen 5 s, or 7 s when its description is long (issue #191)', () => {
    expect(noticeMillis('Short.')).toBe(5000);
    expect(noticeMillis('x'.repeat(NOTICE_LONG_CHARS))).toBe(5000);
    expect(noticeMillis('x'.repeat(NOTICE_LONG_CHARS + 1))).toBe(7000);
    setLocale('en');
    const lengths = ACHIEVEMENTS.map(d => t(`achievement.${d.id}.desc` as MessageKey).length);
    expect(lengths.some(n => n > NOTICE_LONG_CHARS)).toBe(true);
    expect(lengths.some(n => n <= NOTICE_LONG_CHARS)).toBe(true);
  });

  it('every word of every notice exists in English and in Spanish', () => {
    for (const key of everyKey()) {
      expect(key in EN.messages, `English ${key}`).toBe(true);
      expect(key in ES.messages, `Spanish ${key}`).toBe(true);
    }
  });

  it('the gain line of each level names the stars and counts through the table, with no placeholder left', () => {
    for (const lang of ['en', 'es'] as const) {
      setLocale(lang);
      for (let level = 1; level <= 100; level++) {
        const text = gainText(gainsAt(level), t);
        if (gainsAt(level).length) expect(text, `${lang} level ${level}`).not.toMatch(/\{[a-z]+\}/);
      }
    }
  });

  it('stars are drawn with the game\'s own star marks, and percentages stay numbers', () => {
    const params = gainParams({ stars: 3, lo: 5, hi: 30 });
    expect(params.stars).toBe('★★★☆');
    expect(params.lo).toBe(5);
  });

  it('the gain line of a level with a practice names it up to ★★★, as the table gives', () => {
    const level = 25;
    const line = gainsAt(level).find(g => g.key === 'mastery.gain.practice')!;
    expect(line.params.stars).toBe(EXTRA_PRACTICE_BAND.max);
  });

  it('the card reads its words in the language it is drawn in: a change of language changes them', () => {
    const line = gainsAt(25).find(g => g.key === 'mastery.gain.practice')!;
    setLocale('en');
    const en = gainText([line], t);
    setLocale('es');
    const es = gainText([line], t);
    expect(en).not.toBe(es);
    expect(es).toContain('pedestal');
  });

  it('a level past the last step gives no gain line', () => {
    expect(gainsAt(0)).toEqual([]);
  });
});

describe('the toll waits for an open card (ACHIEVEMENTS §4)', () => {
  it('the toll may open with no card queued and none on screen', () => {
    expect(tollMayOpen(0, false)).toBe(true);
  });

  it('it waits while a card is queued, and while one is on screen', () => {
    expect(tollMayOpen(1, false)).toBe(false);
    expect(tollMayOpen(0, true)).toBe(false);
  });

  it('it opens once the queue is empty and the card is closed', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.track('bossOvercome', BOSS_DOWN, NOW);
    expect(tollMayOpen(k.showable, false)).toBe(false);
    k.confirm(k.peek()!);
    expect(tollMayOpen(k.showable, false)).toBe(true);
  });

  it('a card queued by a real run does not hold a toll in a sandbox or a lab, which show no card', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    k.track('bossOvercome', BOSS_DOWN, NOW);
    expect(k.pending).toBe(1);
    // the same session now plays a sandbox: its keeper is not live, and the queued card can never be shown there
    k.live = false;
    expect(k.showable).toBe(0);
    expect(tollMayOpen(k.showable, false)).toBe(true);
  });
});

describe('the Roots\' mastery on floor 0 (REWARDS §3-§6)', () => {
  it('the crate chance of floor 0 is the base times the factor at level 0 and at level 100, capped', () => {
    const base = 0.3;
    expect(crateChanceInBand(base, 0, rootsRewards(0).crateFactor, CRATE_CHANCE_CAP)).toBeCloseTo(base * 0.79, 10);
    expect(crateChanceInBand(0.5, 0, rootsRewards(100).crateFactor, CRATE_CHANCE_CAP)).toBe(CRATE_CHANCE_CAP);
    expect(crateChanceInBand(CRATE_DROP_MIN, 0, rootsRewards(100).crateFactor, CRATE_CHANCE_CAP)).toBeCloseTo(CRATE_DROP_MIN * 2, 10);
  });

  it('the crate chance of floor 1 and of the surface is unchanged at every level', () => {
    for (const level of [0, 10, 100]) {
      for (const band of [1, 5, SURFACE]) {
        expect(crateChanceInBand(0.2, band, rootsRewards(level).crateFactor, CRATE_CHANCE_CAP)).toBe(0.2);
      }
    }
  });

  it('the game\'s crate chance of floor 0 agrees with the table\'s own rootsCrateChance', () => {
    for (const level of [0, 25, 100]) {
      expect(crateChanceInBand(0.25, 0, rootsRewards(level).crateFactor, CRATE_CHANCE_CAP)).toBeCloseTo(rootsCrateChance(0.25, level), 10);
    }
  });

  it('the Roots\' practices are fixed or drawn from the treasure pool, in the band, a drawn one never reserved, and each once', () => {
    const run = buildRun(0xBEEF, 1, undefined, { mastery: 25 });
    const f0 = run.floors[0];
    expect(f0.practices).toHaveLength(2);
    const drawn = drawRootsItems(run.pools, run.rr, f0, 25);
    expect(drawn.size).toBe(2);
    const reserved = new Set(pedestalSlots(run.dungeon).map(s => run.pools.reservedFor(s.key)).filter((x): x is string => !!x));
    const values = [...drawn.values()];
    expect(new Set(values).size).toBe(values.length);
    for (const id of values) {
      if (!FIXED_PRACTICES.some(p => p.item === id)) expect(reserved.has(id), `${id} is reserved`).toBe(false);
      const q = ITEM_BY_ID.get(id)?.quality ?? 0;
      expect(q).toBeGreaterThanOrEqual(EXTRA_PRACTICE_BAND.min);
      expect(q).toBeLessThanOrEqual(EXTRA_PRACTICE_BAND.max);
    }
    for (const spot of f0.practices) expect(drawn.has(spotKey(spot))).toBe(true);
  });

  it('the draws are a function of the seed and the level: the same run draws the same practices', () => {
    const a = buildRun(7, 1, undefined, { mastery: 10 });
    const b = buildRun(7, 1, undefined, { mastery: 10 });
    const da = [...drawRootsItems(a.pools, a.rr, a.floors[0], 10).values()];
    const db = [...drawRootsItems(b.pools, b.rr, b.floors[0], 10).values()];
    expect(da).toEqual(db);
  });

  it('gives Fartlek from level 0 to 15, while the curves of saved runs keep level 4 without it', () => {
    for (const mastery of [0, 4, 15]) {
      const f = buildRun(3, 1, undefined, { mastery });
      expect([...drawRootsItems(f.pools, f.rr, f.floors[0], mastery).values()]).toEqual(['fartlek']);
    }
    for (const rootsCurve of [ROOTS_CURVE_PROGRESSIVE, ROOTS_CURVE_STARTER]) {
      const f = buildRun(3, 1, undefined, { mastery: 4, rootsCurve });
      expect(drawRootsItems(f.pools, f.rr, f.floors[0], 4, undefined, rootsCurve).size).toBe(0);
    }
  });
});


// A keeper that is handed a record with the default fields reads them as the save does (SAVE §2).
describe('the record the keeper writes', () => {
  it('reads back as the same fields, version 4', () => {
    const { record, store } = fresh();
    session(record, store).track('cook', { meal: 'meal-small', part: 'flesh' }, NOW);
    const back = loadMeta(store);
    expect(back.v).toBe(4);
    expect(back.achievements).toEqual({ 'cook.first': NOW });
    expect(back.roots.page).toBe(1);
  });

});


it('preserves achievements earned before a debug command and resumes tracking next run', () => {
  const { record, store } = fresh();
  const k = session(record, store);
  k.track('bossOvercome', BOSS_DOWN, NOW);
  k.debugRun = true;
  const turned: Payload = { ...BOSS_DOWN, how: 'converted' };
  const writes = store.writes;
  expect(k.track('bossOvercome', turned, NOW + 1)).toEqual([]);
  expect(store.writes).toBe(writes);
  expect(k.pending).toBe(1);
  expect(k.unlocked('boss.resistance.destroyed')).toBe(true);
  k.debugRun = false;
  expect(k.track('bossOvercome', turned, NOW + 2)).toHaveLength(1);
});

describe('the post-it of the dimension is complete (issue #595): kept across runs like the pact', () => {
  it('is recorded once, through the keeper, and a sandbox or a read-only record writes nothing', () => {
    const { record, store } = fresh();
    const k = session(record, store);
    expect(k.postit).toBe(false);
    k.recordPostit();
    expect(k.postit).toBe(true);
    const writes = store.writes;
    k.recordPostit();
    expect(store.writes).toBe(writes);
    expect(loadMeta(store).postit).toBe(true);

    const lab = fresh();
    const off = session(lab.record, lab.store);
    off.live = false;
    off.recordPostit();
    expect(lab.store.writes).toBe(0);
    expect(lab.record.postit).toBeUndefined();

    const ro = fresh();
    ro.record.readOnly = true;
    session(ro.record, ro.store).recordPostit();
    expect(ro.store.writes).toBe(0);
  });

  it('two tabs keep it: the merge is an OR, and a stored completion is never lost', () => {
    const base = defaultMeta();
    expect(mergeMeta(base, { ...base, postit: true }).postit).toBe(true);
    expect(mergeMeta({ ...base, postit: true }, base).postit).toBe(true);
    expect(mergeMeta(base, base).postit).toBeUndefined();
  });

  it('is an optional field of the save: absent reads as not complete', () => {
    expect(loadMeta(memory(JSON.stringify({ v: 2, staircase: false, roots: { page: 1 }, achievements: {}, counts: {}, postit: true }))).postit).toBe(true);
    expect(loadMeta(memory(JSON.stringify({ v: 2, staircase: false, roots: { page: 1 }, achievements: {}, counts: {} }))).postit).toBeUndefined();
  });
});
