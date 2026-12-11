import { describe, expect, it } from 'vitest';
import { RunRandom } from '../src/core/rng';
import {
  DWELLERS, GIFT_OFFER, MENDER_FLOORS, PRESENCE_KEY, PRESENCE_PARTS, PRESENCE_OFFER_QUESTION, PRESENCE_TALK, findPresenceOffer, leavesAfterOffer,
  leavesOnDecline, menderComesTo, menderFloorOf, unlocksPresence,
} from '../src/content/presences';
import {
  GIFT_HEART_KINDS, MENDER_GIFT_TABLE, rollMenderGift,
} from '../src/content/tables/heart-gifts';
import { PARTS } from '../src/content/parts';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';

describe('the Mender: the first vault the player opens on its floor (MENDER.md, proposed)', () => {
  it('its floor is one of the vault floors 3 to 5, the same from the same root', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const k = menderFloorOf(new RunRandom(seed));
      expect(MENDER_FLOORS).toContain(k);
      expect(menderFloorOf(new RunRandom(seed))).toBe(k);
    }
  });

  it('comes once per run, and only to a vault of its own floor', () => {
    const run = new RunRandom(4242);
    const k = menderFloorOf(run);
    expect(menderComesTo(run, k, false)).toBe(true);
    expect(menderComesTo(run, k, true)).toBe(false);
    for (const other of [1, 2, 3, 4, 5].filter(f => f !== k)) expect(menderComesTo(run, other, false)).toBe(false);
  });

  it('asks for two parts of different kinds on one card (multi-part agreement, #228 D11); a material or a flask does not count', () => {
    expect(PRESENCE_KEY.mender).toBe('any');
    expect(PRESENCE_PARTS.mender).toBe(2);
    expect(unlocksPresence('mender', PARTS[0])).toBe(true);
    expect(unlocksPresence('mender', 3)).toBe(false);
    expect(unlocksPresence('mender', undefined)).toBe(false);
    const a = PARTS[0], b = PARTS.find(p => p.kind !== a.kind)!, same = PARTS.find(p => p !== a && p.kind === a.kind)!;
    // one part, or two of the same kind, is no offer: nothing is named
    expect(findPresenceOffer('mender', [3, a])).toBeUndefined();
    expect(findPresenceOffer('mender', [a, same])).toBeUndefined();
    // the two named parts are read from the interaction item down, each of a new kind
    expect(findPresenceOffer('mender', [b, 3, same, a])).toEqual({ index: 3, carried: a, rest: [{ index: 0, carried: b }] });
    expect(findPresenceOffer('mender', [3])).toBeUndefined();
    // a one-part presence keeps its one-object card (the Listener takes a heart; the Echo takes nothing, ECHO.md)
    expect(findPresenceOffer('listener', [3, PARTS.find(p => p.kind === 'heart')!])).toEqual({ index: 1, carried: PARTS.find(p => p.kind === 'heart')! });
    expect(findPresenceOffer('echo', [3, a])).toEqual({ index: -1 });
  });

  it('is a Give or Keep card (not a gift), with its own question, and it leaves once the Give is complete (owner, #640)', () => {
    expect(GIFT_OFFER.has('mender')).toBe(false);
    expect(PRESENCE_OFFER_QUESTION.mender).toBe('presence.offer.mender.question');
    expect(DWELLERS.has('mender')).toBe(false);
    expect(leavesAfterOffer('mender')).toBe(true);
    expect(leavesOnDecline('mender')).toBe(false);
    expect(PRESENCE_TALK.mender.drops).toBe(true);
  });
});

describe('the gift of the Mender (proposed, seeded and weighted)', () => {
  it('the Mender: three draws in four a practice of quality three, one in four a special heart', () => {
    expect(MENDER_GIFT_TABLE.entries.map(e => [e.value, e.weight])).toEqual([['practice', 3], ['heart', 1]]);
    const rng = new RunRandom(91).stream('drops');
    let practice = 0, heart = 0;
    for (let i = 0; i < 4000; i++) {
      const gift = rollMenderGift(rng);
      if (gift.kind === 'item') { practice++; expect(gift.item.quality).toBe(3); }
      else { heart++; expect(GIFT_HEART_KINDS).toContain(gift.heart); }
    }
    expect(practice / 4000).toBeGreaterThan(0.7);
    expect(practice / 4000).toBeLessThan(0.8);
    expect(heart).toBeGreaterThan(0);
  });

  it('the messages of the Mender exist in English and Spanish', () => {
    for (const key of [PRESENCE_TALK.mender.name, ...PRESENCE_TALK.mender.lines, PRESENCE_TALK.mender.silent, PRESENCE_TALK.mender.hint]) {
      expect(Object.keys(EN.messages), key).toContain(key);
      expect(Object.keys(ES.messages), key).toContain(key);
    }
    for (const key of [PRESENCE_OFFER_QUESTION.mender!]) {
      expect(Object.keys(EN.messages), key).toContain(key);
      expect(Object.keys(ES.messages), key).toContain(key);
    }
  });
});
