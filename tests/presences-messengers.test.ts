import { MAT } from '../src/content/materials';
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { RunRandom } from '../src/core/rng';
import {
  DWELLERS, PRESENCE_CHOICE, WALKERS, directionOf, dwellerFloorOf, GIFT_OFFER, PRESENCE_KEY, PRESENCE_OFFER_QUESTION, PRESENCE_TALK, TRICKSTER_FIRST_FLOOR, findPresenceOffer, leavesAfterOffer, leavesOnDecline,
  placeMessengers, placePresences, tricksterFloorOf, unlocksPresence, wandererFloorsOf, wandererRoomOf, type PlacedRoom,
} from '../src/content/presences';
import { GARDEN_FAR, GARDEN_NEAR, gardenerSpotOf } from '../src/content/presences/gardener-spot';
import { gardenGroundOf } from '../src/world/garden-ground';
import { BIOME_LIFE_FROM, biomeTerrainOf, zoneAt } from '../src/world/habitats';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { buildRun } from './helpers';
import { LAST_FLOOR } from '../src/content/levels';
import { GIFT_HEART_KINDS } from '../src/content/tables/heart-gifts';
import { ITEMS } from '../src/content/items';
import { TRICKSTER_DEAL_TABLE, WANDERER_GIFT_TABLE, rollTricksterPractice, rollWandererGift } from '../src/content/tables/heart-gifts';
import { echoPractice, echoReleases, keepForEcho, keepablePractices, type EchoKept } from '../src/content/presences/echo';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { PARTS } from '../src/content/parts';
import { POTION_IDS } from '../src/content/potions';
import { adoptMeta, defaultMeta, loadMeta, resetMeta, saveMeta, type MetaStore } from '../src/game/meta';

const memory = (initial: string | null = null): MetaStore & { raw: string | null } => {
  const store = { raw: initial, read() { return store.raw; }, write(s: string) { store.raw = s; } };
  return store;
};

const rooms = (types: string[], enemies: string[][] = [], deadEnds: number[] = []): { rooms: PlacedRoom[]; deadEnds: boolean[] } => ({
  rooms: types.map((type, i) => ({ type, enemies: enemies[i] ?? [] })),
  deadEnds: types.map((_, i) => deadEnds.includes(i)),
});

describe('the Trickster: where its floor is (TRICKSTER.md)', () => {
  it('a run draws one floor from TRICKSTER_FIRST_FLOOR to the last floor, the same from the same root', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const k = tricksterFloorOf(new RunRandom(seed));
      expect(k).toBeGreaterThanOrEqual(TRICKSTER_FIRST_FLOOR);
      expect(k).toBeLessThanOrEqual(LAST_FLOOR);
      expect(tricksterFloorOf(new RunRandom(seed))).toBe(k);
    }
  });

  it('different runs meet the Trickster on different floors', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) seen.add(tricksterFloorOf(new RunRandom(seed)));
    expect(seen.size).toBeGreaterThan(3);
  });
});

describe('the Trickster and the Echo: where they wait', () => {
  it('the Trickster waits in a quiet dead end of its floor, in a normal room, and never on another floor', () => {
    const set = rooms(['start', 'normal', 'normal', 'treasure'], [[], ['doubt'], [], []], [1]);
    placeMessengers(set.rooms, 4, new RunRandom(3).fork('floor', 4, 'messenger'), { deadEnds: set.deadEnds, tricksterFloor: 4 });
    expect(set.rooms[1].presence).toBe('trickster');
    expect(set.rooms[1].enemies).toEqual([]);
    expect(set.rooms.filter(r => r.presence)).toHaveLength(1);
    const other = rooms(['normal', 'normal'], [[], []], [0, 1]);
    placeMessengers(other.rooms, 5, new RunRandom(3).fork('floor', 5, 'messenger'), { deadEnds: other.deadEnds, tricksterFloor: 4 });
    expect(other.rooms.some(r => r.presence)).toBe(false);
  });

  it('the Trickster prefers a dead end, and falls back to any normal room when the floor has none', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const withDead = rooms(['normal', 'normal', 'normal'], [[], [], []], [2]);
      placeMessengers(withDead.rooms, 3, new RunRandom(seed).fork('floor', 3, 'messenger'), { deadEnds: withDead.deadEnds, tricksterFloor: 3 });
      expect(withDead.rooms[2].presence).toBe('trickster');
      const noDead = rooms(['normal', 'normal'], [[], []]);
      placeMessengers(noDead.rooms, 3, new RunRandom(seed).fork('floor', 3, 'messenger'), { deadEnds: noDead.deadEnds, tricksterFloor: 3 });
      expect(noDead.rooms.filter(r => r.presence === 'trickster')).toHaveLength(1);
    }
  });

  it('the Trickster never takes the Listener room, and no floor gets a presence in the start room', () => {
    const set = rooms(['normal', 'start'], [[], []], [0]);
    placePresences(set.rooms, 2, new RunRandom(1).fork('floor', 2, 'presence'));
    placeMessengers(set.rooms, 2, new RunRandom(1).fork('floor', 2, 'messenger'), { deadEnds: set.deadEnds, tricksterFloor: 2 });
    expect(set.rooms[1].presence).toBeUndefined();
    expect(set.rooms.filter(r => r.presence)).toHaveLength(1);
  });

  it('the Echo waits once, on the floor where the last run faded, in a quiet normal room; no other floor gets it', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const set = rooms(['normal', 'normal', 'start'], [['doubt'], [], []]);
      placeMessengers(set.rooms, 4, new RunRandom(seed).fork('floor', 4, 'messenger'), { deadEnds: set.deadEnds, tricksterFloor: 9, echoFloor: 4 });
      const placed = set.rooms.filter(r => r.presence === 'echo');
      expect(placed).toHaveLength(1);
      expect(placed[0].enemies).toEqual([]);
      const elsewhere = rooms(['normal', 'normal'], [[], []]);
      placeMessengers(elsewhere.rooms, 5, new RunRandom(seed).fork('floor', 5, 'messenger'), { deadEnds: elsewhere.deadEnds, tricksterFloor: 9, echoFloor: 4 });
      expect(elsewhere.rooms.some(r => r.presence)).toBe(false);
    }
  });

  it('with no fade on record, no Echo waits; the Trickster and the Echo never share a room', () => {
    const none = rooms(['normal', 'normal'], [[], []]);
    placeMessengers(none.rooms, 6, new RunRandom(2).fork('floor', 6, 'messenger'), { deadEnds: none.deadEnds, tricksterFloor: 3 });
    expect(none.rooms.some(r => r.presence === 'echo')).toBe(false);
    for (let seed = 1; seed <= 30; seed++) {
      const both = rooms(['normal', 'normal'], [[], []], [0, 1]);
      placeMessengers(both.rooms, 4, new RunRandom(seed).fork('floor', 4, 'messenger'), { deadEnds: both.deadEnds, tricksterFloor: 4, echoFloor: 4 });
      expect(both.rooms.map(r => r.presence).sort()).toEqual(['echo', 'trickster']);
    }
  });

  it('the floor 0 tutorial never gets a messenger', () => {
    const set = rooms(['normal', 'normal'], [[], []], [0, 1]);
    placeMessengers(set.rooms, 0, new RunRandom(4).fork('floor', 0, 'messenger'), { deadEnds: set.deadEnds, tricksterFloor: 0, echoFloor: 0 });
    expect(set.rooms.some(r => r.presence)).toBe(false);
  });
});

describe('the Trickster and the Echo: what they take and give', () => {
  it('the Trickster asks for no part (its price is a red container); the Echo asks for no part either, and no part opens its card', () => {
    const heart = PARTS.find(p => p.kind === 'heart')!;
    expect(unlocksPresence('trickster', heart)).toBe(false);
    expect(unlocksPresence('trickster', PARTS.find(p => p.kind === 'flesh')!)).toBe(false);
    for (const part of PARTS) expect(unlocksPresence('echo', part)).toBe(false);
    expect(unlocksPresence('echo', 3)).toBe(false);
    expect(unlocksPresence('echo', { potion: POTION_IDS[0] })).toBe(false);
    expect(unlocksPresence('echo', undefined)).toBe(true);
    expect(findPresenceOffer('echo', PARTS)).toEqual({ index: -1 });
  });

  it('a trade (the Trickster) leaves the room when its reward appears; the Echo leaves by its touch; the Gardener leaves once whole', () => {
    expect(leavesAfterOffer('trickster')).toBe(true);
    expect(leavesAfterOffer('echo')).toBe(false);
    expect(PRESENCE_TALK.echo.drops).toBe(false);
    expect(leavesAfterOffer('gardener')).toBe(true);
  });

  it('the Trickster has a laugh for a declined trade, and the Echo asks no question on a card', () => {
    expect(PRESENCE_TALK.trickster.farewell).toBe('presence.trickster.laugh');
    expect(PRESENCE_TALK.echo.farewell).toBeUndefined();
    expect(PRESENCE_OFFER_QUESTION.trickster).toBe('presence.offer.trade.question');
    expect(PRESENCE_OFFER_QUESTION.echo).toBeUndefined();
    expect(PRESENCE_OFFER_QUESTION.listener).toBeUndefined();
  });

  it('the Trickster gives a practice of quality three, and its health outcome is a health practice (weights 4 to 1)', () => {
    expect(TRICKSTER_DEAL_TABLE.entries.map(e => [e.value, e.weight])).toEqual([['practice', 4], ['health', 1]]);
    const rng = new RunRandom(11).fork('trickster-test');
    let healthy = 0;
    for (let i = 0; i < 2000; i++) {
      const item = rollTricksterPractice(rng);
      expect(item.quality).toBe(3);
      if (item.stats?.some(stat => stat.stat === 'maxHearts')) healthy++;
    }
    expect(healthy / 2000).toBeGreaterThan(0.1);
    expect(healthy / 2000).toBeLessThan(0.3);
  });
});

describe('the Echo keeps one thing at a death (ECHO.md)', () => {
  const bombs = (n: number) => ({ bombs: n, keys: 0, practices: [] as typeof ITEMS });
  const keys = (n: number) => ({ bombs: 0, keys: n, practices: [] as typeof ITEMS });
  const quality = (q: 0 | 1 | 2 | 3 | 4) => ITEMS.filter(item => item.quality === q);

  it('a death keeps exactly one thing, and each of the three kinds comes up across seeds', () => {
    const carried = { bombs: 6, keys: 4, practices: quality(1).slice(0, 1) };
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const kept = keepForEcho(carried, new RunRandom(seed).stream('echo'));
      expect(kept).toBeDefined();
      seen.add(kept!.kind === 'practice' ? 'practice' : kept!.kind);
      if (kept!.kind === 'practice') expect(Object.keys(kept!).sort()).toEqual(['item', 'kind', 'pool']);
      else expect(Object.keys(kept!).sort()).toEqual(['count', 'kind']);
    }
    expect([...seen].sort()).toEqual(['bomb', 'key', 'practice']);
  });

  it('the draw is the same from the same root and stream', () => {
    const carried = { bombs: 6, keys: 4, practices: quality(2).slice(0, 2) };
    expect(keepForEcho(carried, new RunRandom(31).stream('echo'))).toEqual(keepForEcho(carried, new RunRandom(31).stream('echo')));
  });

  it('half of the bombs or of the keys is kept, rounded down', () => {
    expect(keepForEcho(bombs(5), new RunRandom(1).stream('echo'))).toEqual({ kind: 'bomb', count: 2 });
    expect(keepForEcho(bombs(2), new RunRandom(1).stream('echo'))).toEqual({ kind: 'bomb', count: 1 });
    expect(keepForEcho(keys(7), new RunRandom(1).stream('echo'))).toEqual({ kind: 'key', count: 3 });
    expect(keepForEcho(keys(99), new RunRandom(1).stream('echo'))).toEqual({ kind: 'key', count: 49 });
  });

  it('zero or one bomb (or key) means another kind: never a count of zero, and the other kinds are drawn', () => {
    for (let seed = 1; seed <= 50; seed++) {
      expect(keepForEcho(bombs(1), new RunRandom(seed).stream('echo'))).toBeUndefined();
      expect(keepForEcho(keys(1), new RunRandom(seed).stream('echo'))).toBeUndefined();
      expect(keepForEcho(bombs(0), new RunRandom(seed).stream('echo'))).toBeUndefined();
      const one = { bombs: 1, keys: 0, practices: quality(1).slice(0, 1) };
      expect(keepForEcho(one, new RunRandom(seed).stream('echo'))?.kind).toBe('practice');
      const withKeys = { bombs: 1, keys: 4, practices: [] as typeof ITEMS };
      expect(keepForEcho(withKeys, new RunRandom(seed).stream('echo'))).toEqual({ kind: 'key', count: 2 });
    }
  });

  it('nothing to keep means nothing kept, so no Echo waits', () => {
    expect(keepForEcho({ bombs: 1, keys: 1, practices: [] }, new RunRandom(3).stream('echo'))).toBeUndefined();
  });

  it('a practice kept is of quality one or two; quality three and four are never kept', () => {
    expect(keepablePractices(quality(3))).toEqual([]);
    expect(keepablePractices(quality(4))).toEqual([]);
    for (const item of keepablePractices(ITEMS)) expect([1, 2]).toContain(item.quality);
    for (let seed = 1; seed <= 50; seed++) {
      const kept = keepForEcho({ bombs: 0, keys: 0, practices: [...quality(1).slice(0, 1), ...quality(3).slice(0, 1)] }, new RunRandom(seed).stream('echo'));
      expect(kept).toEqual({ kind: 'practice', item: quality(1)[0].id, pool: [quality(1)[0].id] });
    }
  });

  it('a kept practice carries its pool: every keepable practice the death carried, the drawn one among them', () => {
    const carried = { bombs: 0, keys: 0, practices: [...quality(1).slice(0, 2), ...quality(2).slice(0, 2), ...quality(3).slice(0, 1)] };
    const pool = [...quality(1).slice(0, 2), ...quality(2).slice(0, 2)].map(item => item.id);
    for (let seed = 1; seed <= 20; seed++) {
      const kept = keepForEcho(carried, new RunRandom(seed).stream('echo'));
      expect(kept?.kind).toBe('practice');
      if (kept?.kind === 'practice') {
        // the death's draw is the first entry; the others follow in carried order
        expect(kept.pool?.[0]).toBe(kept.item);
        expect([...(kept.pool ?? [])].sort()).toEqual([...pool].sort());
        expect(new Set(kept.pool).size).toBe(pool.length);
      }
    }
  });
});

describe('the Echo prefers a practice the player does not hold (ECHO.md)', () => {
  const byId = (id: string) => ITEMS.find(item => item.id === id);
  const [first, second, third] = ITEMS;
  const exists = (id: string) => byId(id) !== undefined;

  it('an unowned practice is chosen: the death draw when it is free, else the first free one of the pool', () => {
    const kept: EchoKept = { kind: 'practice', item: first.id, pool: [first.id, second.id, third.id] };
    expect(echoPractice(kept, () => false, exists)).toBe(first.id);
    expect(echoPractice(kept, id => id === first.id, exists)).toBe(second.id);
    expect(echoPractice(kept, id => id === first.id || id === second.id, exists)).toBe(third.id);
    expect(echoReleases(kept, byId, id => id === first.id)).toEqual([{ type: 'item', item: second }]);
  });

  it('one rule: the first pool entry the player does not hold, the death draw being the first entry', () => {
    const kept: EchoKept = { kind: 'practice', item: second.id, pool: [second.id, first.id, third.id] };
    expect(echoPractice(kept, id => id === second.id, exists)).toBe(first.id);
    expect(echoPractice(kept, id => id === second.id || id === first.id, exists)).toBe(third.id);
    expect(echoPractice({ item: second.id, pool: [] }, id => id === second.id, exists)).toBe(second.id);
  });

  it('when every practice of the pool is held, the death draw is given again (a random one of the previous run)', () => {
    const kept: EchoKept = { kind: 'practice', item: second.id, pool: [first.id, second.id, third.id] };
    const owns = () => true;
    expect(echoPractice(kept, owns, exists)).toBe(second.id);
    expect(echoReleases(kept, byId, owns)).toEqual([{ type: 'item', item: second }]);
  });

  it('an empty pool, or an older record with no pool, does not crash and gives the death draw', () => {
    expect(echoPractice({ item: first.id, pool: [] }, () => false, exists)).toBe(first.id);
    expect(echoPractice({ item: first.id }, () => true, exists)).toBe(first.id);
    expect(echoReleases({ kind: 'practice', item: first.id, pool: [] }, byId, () => false)).toEqual([{ type: 'item', item: first }]);
    expect(echoReleases({ kind: 'practice', item: first.id }, byId)).toEqual([{ type: 'item', item: first }]);
    expect(echoReleases({ kind: 'practice', item: 'no-such-practice', pool: [] }, byId, () => false)).toEqual([]);
  });

  it('a pool entry no longer in the catalogue is skipped, never given', () => {
    const kept: EchoKept = { kind: 'practice', item: first.id, pool: ['no-such-practice', second.id] };
    expect(echoReleases(kept, byId, id => id === first.id)).toEqual([{ type: 'item', item: second }]);
  });

  it('a record saved with its pool reads back with it; an empty pool is not written', () => {
    const store = memory(JSON.stringify({ v: 3, fade: { floor: 4, kept: { kind: 'practice', item: 'x', pool: ['x', 'y', 3, '', 'y'] } } }));
    expect(loadMeta(store).fade).toEqual({ floor: 4, kept: { kind: 'practice', item: 'x', pool: ['x', 'y'] } });
    expect(loadMeta(memory(JSON.stringify({ v: 3, fade: { floor: 4, kept: { kind: 'practice', item: 'x', pool: [] } } }))).fade)
      .toEqual({ floor: 4, kept: { kind: 'practice', item: 'x' } });
  });
});

describe('the Echo gives back what was kept, and forgets it (ECHO.md)', () => {
  const byId = (id: string) => ITEMS.find(item => item.id === id);

  it('the stored bombs or keys come back as one pickup each; a stored practice as that practice', () => {
    expect(echoReleases({ kind: 'bomb', count: 3 }, byId)).toEqual([{ type: 'bomb' }, { type: 'bomb' }, { type: 'bomb' }]);
    expect(echoReleases({ kind: 'key', count: 2 }, byId)).toEqual([{ type: 'key' }, { type: 'key' }]);
    const item = ITEMS[0];
    expect(echoReleases({ kind: 'practice', item: item.id }, byId)).toEqual([{ type: 'item', item }]);
  });

  it('a practice no longer in the catalogue gives nothing', () => {
    expect(echoReleases({ kind: 'practice', item: 'no-such-practice' }, byId)).toEqual([]);
  });

  it('a death records the place with what it kept; the touch releases it and clears the place', () => {
    const store = memory();
    const keeper = new AchievementKeeper(defaultMeta(), store);
    const kept: EchoKept = { kind: 'bomb', count: 2 };
    keeper.recordFade(4, kept);
    expect(keeper.fade).toBe(4);
    expect(keeper.fadeKept).toEqual(kept);
    expect(loadMeta(store).fade).toEqual({ floor: 4, kept });
    expect(echoReleases(keeper.fadeKept!, byId)).toEqual([{ type: 'bomb' }, { type: 'bomb' }]);
    keeper.clearFade();
    expect(keeper.fade).toBeUndefined();
    expect(keeper.fadeKept).toBeUndefined();
    expect(loadMeta(store).fade).toBeUndefined();
  });

  it('a death that kept nothing forgets the place: no Echo waits for it; a floor 0 death records nothing', () => {
    const store = memory();
    const keeper = new AchievementKeeper(defaultMeta(), store);
    keeper.recordFade(3, { kind: 'key', count: 1 });
    keeper.recordFade(5);
    expect(keeper.fade).toBeUndefined();
    keeper.recordFade(0, { kind: 'key', count: 1 });
    expect(keeper.fade).toBeUndefined();
  });

  it('a record with no kept thing (an older build) reads as no Echo; a valid one is read back', () => {
    expect(loadMeta(memory(JSON.stringify({ v: 3, fade: { floor: 4 } }))).fade).toBeUndefined();
    expect(loadMeta(memory(JSON.stringify({ v: 3, fade: { floor: 0, kept: { kind: 'bomb', count: 1 } } }))).fade).toBeUndefined();
    expect(loadMeta(memory(JSON.stringify({ v: 3, fade: { floor: 4, kept: { kind: 'bomb', count: 0 } } }))).fade).toBeUndefined();
    expect(loadMeta(memory(JSON.stringify({ v: 3, fade: { floor: 4, kept: { kind: 'practice', item: 'x' } } }))).fade)
      .toEqual({ floor: 4, kept: { kind: 'practice', item: 'x' } });
    expect(loadMeta(memory(JSON.stringify({ v: 3, fade: 3 }))).fade).toBeUndefined();
  });

  it('a kept place is saved, adopted and survives a reset of the Roots', () => {
    const store = memory();
    const kept: EchoKept = { kind: 'key', count: 3 };
    const record = { ...defaultMeta(), fade: { floor: 6, kept } };
    saveMeta(record, store);
    expect(loadMeta(store).fade).toEqual({ floor: 6, kept });
    const target = { ...defaultMeta(), readOnly: undefined } as ReturnType<typeof loadMeta>;
    adoptMeta(target, record);
    expect(target.fade).toEqual({ floor: 6, kept });
    adoptMeta(target, defaultMeta());
    expect(target.fade).toBeUndefined();
    const reset = resetMeta({ ...defaultMeta(), fade: { floor: 2, kept } }, memory());
    expect(reset.fade).toEqual({ floor: 2, kept });
  });
});

describe('the Wanderer: where it is (WANDERER.md)', () => {
  it('a run draws one or two floors from floor 1 to the last floor, the same from the same root', () => {
    const counts = new Map<number, number>();
    for (let seed = 1; seed <= 200; seed++) {
      const floors = wandererFloorsOf(new RunRandom(seed));
      counts.set(floors.length, (counts.get(floors.length) ?? 0) + 1);
      expect(floors.length === 1 || floors.length === 2).toBe(true);
      for (const k of floors) { expect(k).toBeGreaterThanOrEqual(1); expect(k).toBeLessThanOrEqual(LAST_FLOOR); }
      expect(new Set(floors).size).toBe(floors.length);
      expect(wandererFloorsOf(new RunRandom(seed))).toEqual(floors);
    }
    expect(counts.get(1)).toBeGreaterThan(counts.get(2) ?? 0);
    expect(counts.get(2)).toBeGreaterThan(0);
  });

  it('the Wanderer waits in one candidate room of its own floors, never on floor 0 (its room is chosen before the carve)', () => {
    const candidates = [1, 2, 3];
    for (let seed = 1; seed <= 50; seed++) {
      const floors = wandererFloorsOf(new RunRandom(seed));
      for (let k = 0; k <= LAST_FLOOR; k++) {
        const at = wandererRoomOf(new RunRandom(seed), k, candidates);
        if (floors.includes(k)) expect(candidates).toContain(at);
        else expect(at).toBe(-1);
      }
      expect(wandererRoomOf(new RunRandom(seed), 5, [])).toBe(-1);
    }
  });

  it('a room that already holds the Wanderer is never given another presence by the messengers', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const set = rooms(['normal', 'normal', 'normal'], [[], [], []], [0, 2]);
      set.rooms[1].presence = 'wanderer';
      placeMessengers(set.rooms, 5, new RunRandom(seed).fork('floor', 5, 'messenger'), {
        deadEnds: set.deadEnds, tricksterFloor: 5, echoFloor: 5,
      });
      expect(set.rooms[1].presence).toBe('wanderer');
      expect(set.rooms[0].presence).toBeDefined();
      expect(set.rooms[2].presence).toBeDefined();
    }
  });
});

describe('the Wanderer: what it asks and gives', () => {
  it('asks for no part: it is met with an empty hand, and a carried part never stops it', () => {
    expect(unlocksPresence('wanderer', undefined)).toBe(true);
    expect(unlocksPresence('wanderer', PARTS.find(p => p.kind === 'heart')!)).toBe(false);
    expect(findPresenceOffer('wanderer', [])).toEqual({ index: -1 });
    expect(findPresenceOffer('wanderer', [PARTS[0]])).toEqual({ index: -1 });
  });

  it('is never an offer: its first meeting is a line and a walk, so no consent card asks for it (WANDERER.md)', () => {
    expect(GIFT_OFFER.has('wanderer')).toBe(false);
    expect(PRESENCE_OFFER_QUESTION.wanderer).toBeUndefined();
    expect(PRESENCE_TALK.wanderer.farewell).toBeUndefined();
    // the Wanderer walks its circuit, and the gift comes at the end of one lap: it does not leave after a meeting
    expect(leavesAfterOffer('wanderer')).toBe(false);
    expect(WALKERS.has('wanderer')).toBe(true);
    expect(leavesOnDecline('wanderer')).toBe(false);
  });

  it('only the Trickster leaves on a refusal', () => {
    expect(leavesOnDecline('trickster')).toBe(true);
    expect(leavesOnDecline('echo')).toBe(false);
    expect(leavesOnDecline('listener')).toBe(false);
    expect(leavesOnDecline('gardener')).toBe(false);
  });

  it('its gift is a practice of quality one (weight 3) or one special heart (weight 1), and both come up', () => {
    expect(WANDERER_GIFT_TABLE.entries.map(e => [e.value, e.weight])).toEqual([['practice', 3], ['heart', 1]]);
    const rng = new RunRandom(21).fork('wanderer-test');
    let practices = 0;
    for (let i = 0; i < 2000; i++) {
      const gift = rollWandererGift(rng);
      if (gift.kind === 'item') { practices++; expect(gift.item.quality).toBe(1); }
      else expect(GIFT_HEART_KINDS).toContain(gift.heart);
    }
    expect(practices / 2000).toBeGreaterThan(0.68);
    expect(practices / 2000).toBeLessThan(0.82);
  });

  it('the same seed gives the same gift', () => {
    const a = [1, 2, 3].map(() => rollWandererGift(new RunRandom(88).fork('same')));
    const b = [1, 2, 3].map(() => rollWandererGift(new RunRandom(88).fork('same')));
    expect(a).toEqual(b);
  });
});

describe('the Gardener: where it waits on the surface, and what it asks (GARDENER.md, owner\'s ruling of 2026-12-02)', () => {
  // a flat grass ground round the axis (0, 0), every column clear: the spot draw alone decides where it stands
  const plain = { cx: 0, cz: 0, standY: () => 168, clear: () => true };

  it('its spot is drawn from the run\'s root: the same seed, the same spot, in the far zones, past the flocks\' edge', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const spot = gardenerSpotOf(new RunRandom(seed), plain)!;
      expect(spot).not.toBeNull();
      expect(gardenerSpotOf(new RunRandom(seed), plain)).toEqual(spot);
      const d = Math.hypot(spot.x, spot.z);
      expect(d).toBeGreaterThanOrEqual(GARDEN_NEAR - 1);
      expect(d).toBeLessThanOrEqual(GARDEN_FAR + 1);
      expect(spot.y).toBe(168);
      seen.add(`${spot.x},${spot.z}`);
    }
    expect(seen.size).toBeGreaterThan(150);
  });

  it('a seed with no suitable ground in any try has no Gardener: no spot', () => {
    expect(gardenerSpotOf(new RunRandom(7), { ...plain, standY: () => null })).toBeNull();
    expect(gardenerSpotOf(new RunRandom(7), { ...plain, clear: () => false })).toBeNull();
  });

  it('in the seeded far zones the spot is a forest column (the flocks\' label), grass with the air above it, for most seeds', () => {
    let placed = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const run = buildRun(seed);
      const t = run.w.terrain!;
      const ground = gardenGroundOf(run.w)!;
      const spot = gardenerSpotOf(new RunRandom(seed), ground);
      if (!spot) continue;
      placed++;
      expect(zoneAt(biomeTerrainOf(t), spot.x, spot.z)).toBe('forest');
      expect(Math.hypot(spot.x - t.cx, spot.z - t.cz)).toBeGreaterThanOrEqual(BIOME_LIFE_FROM);
      expect(t.topAt(spot.x, spot.z)).toBe(MAT.grass);
      expect(spot.y).toBe(t.surfaceY + t.height(spot.x, spot.z) + 1);
    }
    expect(placed).toBeGreaterThanOrEqual(6);
  });

  it('never on a dungeon floor: no floor\'s plan holds a Gardener, whatever the seed', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (let k = 0; k <= LAST_FLOOR; k++) {
        const set = rooms(['start', 'normal', 'normal', 'normal'], [[], ['doubt'], [], []]);
        placeMessengers(set.rooms, k, new RunRandom(seed).fork('floor', k, 'messenger'), { deadEnds: set.deadEnds, tricksterFloor: 9 });
        expect(set.rooms.some(r => r.presence === 'gardener')).toBe(false);
      }
    }
  });

  it('asks for three living things on one card, gives nothing, and leaves once all three are given (owner, #640)', () => {
    expect(PRESENCE_KEY.gardener).toBe('garden');
    expect(unlocksPresence('gardener', MAT.leaves)).toBe(true);
    expect(unlocksPresence('gardener', PARTS.find(p => p.kind === 'flesh')!)).toBe(false);
    expect(unlocksPresence('gardener', MAT.stone)).toBe(false);
    expect(leavesAfterOffer('gardener')).toBe(true);
    expect(leavesOnDecline('gardener')).toBe(false);
    expect(DWELLERS.has('gardener')).toBe(false);
    expect(PRESENCE_OFFER_QUESTION.gardener).toBe('presence.offer.gardener.question');
  });

  it('has no trust meter and no idle window: the modules are gone and no question follows the exchange', () => {
    expect(existsSync(resolve(process.cwd(), 'src/content/presences/trust.ts'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'src/content/presences/idle.ts'))).toBe(false);
    for (const cat of [EN, ES]) expect((cat.messages as Record<string, string>)['request.done.question']).toBeUndefined();
  });
});

describe('the choice card: the Cartographer (CARTOGRAPHER.md; the Elder has no choice card since ELDER.md)', () => {
  it('the Cartographer asks for the map of its floor; the Elder asks no choice', () => {
    expect(PRESENCE_CHOICE.cartographer!.options).toEqual(['presence.cartographer.opt.map']);
    expect(PRESENCE_CHOICE.elder).toBeUndefined();
    expect(PRESENCE_CHOICE.listener).toBeUndefined();
  });

  it('the Cartographer names a direction from the map: the larger axis, or in this room', () => {
    expect(directionOf(0, 0)).toBe('here');
    expect(directionOf(3, 1)).toBe('east');
    expect(directionOf(-3, 1)).toBe('west');
    expect(directionOf(1, 3)).toBe('south');
    expect(directionOf(1, -3)).toBe('north');
    expect(directionOf(2, 2)).toBe('east');
  });

  it('only the Elder keeps its place after its exchange; the Cartographer leaves on its chart (owner, #640), and gets its own floor', () => {
    expect(DWELLERS.has('elder')).toBe(true);
    expect(DWELLERS.has('cartographer')).toBe(false);
    expect(leavesAfterOffer('elder')).toBe(false);
    // the Cartographer's exit is its chart (acceptCartographerMind), not the reward rule: it is not an offer that drops one
    expect(leavesAfterOffer('cartographer')).toBe(false);
    expect(PRESENCE_TALK.cartographer.drops).toBe(false);
    expect(leavesAfterOffer('listener')).toBe(true);
    for (let seed = 1; seed <= 50; seed++) {
      const k = dwellerFloorOf(new RunRandom(seed), 'cartographer');
      expect(k).toBeGreaterThanOrEqual(1);
      expect(k).toBeLessThanOrEqual(LAST_FLOOR);
    }
  });

  it('a dweller waits in a quiet normal room of its floor, and only there', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const set = rooms(['start', 'normal', 'normal'], [[], ['doubt'], []]);
      placeMessengers(set.rooms, 2, new RunRandom(seed).fork('floor', 2, 'messenger'), {
        deadEnds: set.deadEnds, tricksterFloor: 9, elderFloor: 2, cartographerFloor: 2,
      });
      expect(set.rooms.filter(r => r.presence === 'elder')).toHaveLength(1);
      expect(set.rooms.filter(r => r.presence === 'cartographer')).toHaveLength(1);
      expect(set.rooms[0].presence).toBeUndefined();
      expect(set.rooms.filter(r => r.presence === 'elder' || r.presence === 'cartographer').every(r => r.enemies.length === 0)).toBe(true);
    }
  });
});
