import { describe, expect, it, vi } from 'vitest';
import { PART_BY_ID } from '../src/content/parts';
import { RunRandom } from '../src/core/rng';
import {
  ALLY_GIFT_ROOMS, ALLY_GIFT_TRIALS, ALLY_STATION_CHANCE, countAllyRoom,
  missingAllyExchangeParts, newAllyGiftMemory, rejoinForGifts, rollAllyExchange, rollAllyStation,
} from '../src/game/ally-gifts';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot, parseRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';

function seededRoll(wins: boolean) {
  const run = new RunRandom(123), r = run.fork('test');
  const fork = vi.spyOn(run, 'fork').mockReturnValue(r);
  const chance = vi.spyOn(r, 'chance').mockReturnValue(wins);
  vi.spyOn(r, 'pick').mockImplementation(list => list[0]);
  return { run, fork, chance };
}

function ally(rooms = ALLY_GIFT_ROOMS) {
  const a = newAllyGiftMemory(0, 1000);
  for (let i = 1; i <= rooms; i++) countAllyRoom(a, i, 1000 + i);
  return a;
}

describe('allied projection gifts', () => {
  it('requires four distinct rooms after conversion, independently for each ally', () => {
    const a = ally(3), b = ally(0), { run, chance } = seededRoll(true);
    expect(countAllyRoom(a, 4, 1000)).toBe(false); // final enemy turned at the completion frame
    expect(countAllyRoom(a, 2, 1010)).toBe(false);
    expect(rollAllyStation(a, 'doubt', run).changed).toBe(false);
    expect(countAllyRoom(a, 4, 1010)).toBe(true);
    expect(rollAllyStation(a, 'doubt', run).part?.id).toBe('doubt.flesh');
    expect(rollAllyStation(b, 'doubt', run).changed).toBe(false);
    expect(chance).toHaveBeenCalledExactlyOnceWith(ALLY_STATION_CHANCE);
  });

  it('counts attempts 1 to 50, records a miss, and never attempts 51 or uses the legacy RNG', () => {
    const a = ally(), { run, fork, chance } = seededRoll(false);
    for (let i = 1; i <= ALLY_GIFT_TRIALS; i++) {
      expect(rollAllyStation(a, 'doubt', run)).toEqual({ changed: true, part: null });
      expect(fork).toHaveBeenLastCalledWith('ally-gift', 0, 'station', i);
    }
    expect(rollAllyStation(a, 'doubt', run).changed).toBe(false);
    expect(chance).toHaveBeenCalledTimes(50);
    expect(chance).toHaveBeenLastCalledWith(0.01);
  });

  it('draws one available catalog part of the ally, and does not restore spent gifts on a relapse', () => {
    const a = ally(), { run } = seededRoll(true);
    expect(rollAllyStation(a, 'fabricated projection', run).changed).toBe(false);
    expect(rollAllyStation(a, 'doubt', run).part?.id).toBe('doubt.flesh');
    rejoinForGifts(a, 2000);
    expect(a.rooms).toEqual([]);
    expect(a.trials).toBe(1);
    expect(a.given).toEqual(['flesh']);
    for (let i = 5; i <= 8; i++) countAllyRoom(a, i, 2000 + i);
    const later = ['heart', 'mind', 'essence'].map(() => rollAllyStation(a, 'doubt', run).part?.id);
    expect(later).toEqual(['doubt.heart', 'doubt.mind', 'doubt.essence']);
    expect(rollAllyStation(a, 'doubt', run).changed).toBe(false);
    expect(a.trials).toBe(4);
  });

  it('gives the exact exchange ingredient with no roll, only to a companion that has the part, once per demand', () => {
    const a = ally(), { run, fork, chance } = seededRoll(false);
    const silk = missingAllyExchangeParts('silk', [], new Set())!;
    expect(rollAllyExchange(a, 'doubt', run, '103:cartographer:silk', silk).changed).toBe(false);
    expect(rollAllyExchange(a, 'critic', run, '103:cartographer:silk', silk).part).not.toBeNull();
    expect(rollAllyExchange(a, 'critic', run, '103:cartographer:silk', silk).changed).toBe(false);
    expect(fork).toHaveBeenCalledExactlyOnceWith('ally-gift', 0, 'exchange', '103:cartographer:silk');
    expect(chance).not.toHaveBeenCalled();
    expect(a.exchanges).toEqual(['103:cartographer:silk']);
    expect(a.trials).toBe(0);
    const shell = missingAllyExchangeParts('shell', [], new Set())!;
    expect(rollAllyExchange(a, 'panic', run, '103:cartographer:shell', shell).part?.id).toBe('panic.flesh');
  });

  it('gives the Listener heart for every run seed, with no roll, to a companion with four closed rooms', () => {
    const heart = missingAllyExchangeParts('heart', [], new Set())!;
    for (let seed = 1; seed <= 40; seed++) {
      const a = ally();
      const gift = rollAllyExchange(a, 'doubt', new RunRandom(seed), '103:listener:heart', heart);
      expect(gift.part?.id, `seed ${seed}`).toBe('doubt.heart');
    }
  });

  it('does not replace a part in the hand, an offered secret, or the Mender’s already available kinds', () => {
    const heart = PART_BY_ID.get('doubt.heart')!, mind = PART_BY_ID.get('doubt.mind')!, flesh = PART_BY_ID.get('critic.flesh')!;
    expect(missingAllyExchangeParts('heart', [heart], new Set())).toBeNull();
    expect(missingAllyExchangeParts('shell', [], new Set(['shell']))).toBeNull();
    expect(missingAllyExchangeParts('mender', [heart, mind], new Set())).toBeNull();
    const matches = missingAllyExchangeParts('mender', [heart, 1, { potion: 'plain-tonic' }], new Set())!;
    expect(matches(heart)).toBe(false);
    expect(matches(flesh)).toBe(true);
  });

  it('round-trips an ally state, trial history and next stable slot, without changing old saves', () => {
    const snapshot = sampleSnapshot(), a = ally(), run = new RunRandom(408);
    const before = run.streamState('drops');
    rollAllyStation(a, 'doubt', run);
    rollAllyExchange(a, 'doubt', run, '103:listener:heart', p => p.kind === 'heart');
    expect(run.streamState('drops')).toEqual(before);
    expect(decodeRunSnapshot(encodeRunSnapshot(snapshot))).toEqual(snapshot);
    snapshot.projections.list[0].allyGifts = a;
    snapshot.projections.nextAllyGiftSlot = 1;
    const resumed = decodeRunSnapshot(encodeRunSnapshot(snapshot));
    expect(resumed).toEqual(snapshot);
    expect(rollAllyStation(resumed!.projections.list[0].allyGifts!, 'doubt', run)).toEqual(rollAllyStation(a, 'doubt', run));
    expect(rollAllyExchange(resumed!.projections.list[0].allyGifts!, 'doubt', run, '103:listener:heart', p => p.kind === 'heart').changed).toBe(false);
    for (const corrupt of [{ ...a, trials: 51 }, { ...a, rooms: [1, 1] }, { ...a, slot: 1 }, { ...a, exchanges: ['bad'] }]) {
      snapshot.projections.list[0].allyGifts = corrupt;
      expect(parseRunSnapshot(snapshot)).toBeNull();
    }
  });
});
