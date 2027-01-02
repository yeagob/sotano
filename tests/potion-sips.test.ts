import { describe, expect, it } from 'vitest';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { potionGuidePhrase } from '../src/content/book/potion-guide';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { afterSip, ASCENTS, ascended, carriedDef, DRINK_IDS, flaskIcon, flaskSips, POTION_IDS, POTIONS, sipsLeft, type Flask, type PotionId } from '../src/content/potions';
import { brewOf } from '../src/content/recipes';
import { brew, feed, newAlembic } from '../src/game/alembic';
import { createBus } from '../src/game/events';
import { LOCALES } from '../src/i18n/locales';
import { withoutRetiredPotions } from '../src/save/retired-potions';
import { sampleSnapshot } from './helpers/run-snapshot';

const part = PARTS.find(p => p.source === 'panic' && p.kind === 'essence')!;

describe('sips', () => {
  it('gives several sips to what helps for a while, and one drink to what transforms', () => {
    for (const id of ['ember-tonic', 'spring-tonic', 'echo-draught', 'mending-tonic', 'kairos-elixir'] as const) expect(flaskSips(id), id).toBe(3);
    expect(flaskSips('restoring-draught')).toBe(2);
    for (const id of ['plain-tonic', 'berserker-draught', 'rebirth-draught', 'elixir-of-choice', 'twinning-draught', 'homeward-draught', 'meal-small'] as const) expect(flaskSips(id), id).toBe(1);
  });

  it('heals in whole quarter hearts with each sip', () => {
    for (const id of POTION_IDS) if (POTIONS[id].heal) expect(Number.isInteger(POTIONS[id].heal! / flaskSips(id)), id).toBe(true);
  });

  it('keeps its echo and its ice until the last sip, and empties the drawn bottle', () => {
    const full: Flask = { potion: 'echo-draught', echo: 'stoic', iced: true };
    const two = afterSip(full)!;
    expect(two).toEqual({ ...full, sips: 2 });
    const one = afterSip(two)!;
    expect(sipsLeft(one)).toBe(1);
    expect(afterSip(one)).toBeNull();
    expect(new Set([full, two, one].map(f => carriedDef(f).id)).size).toBe(3);
    expect(flaskIcon('ember-tonic', 3)).not.toEqual(flaskIcon('ember-tonic', 1));
  });
});

describe('a phrase for every potion and meal', () => {
  it('is written in every language, and no two are the same', () => {
    for (const l of LOCALES) {
      const phrases = POTION_IDS.map(id => l.messages[POTIONS[id].phrase]);
      phrases.forEach((p, i) => expect(p, `${l.code} ${POTION_IDS[i]}`).toBeTruthy());
      expect(new Set(phrases).size).toBe(phrases.length);
    }
  });

  it('is what the wall panel of each potion says', () => {
    for (const code of ['es', 'en'] as const) {
      const messages = LOCALES.find(l => l.code === code)!.messages;
      for (const id of DRINK_IDS) expect(potionGuidePhrase(code, id), `${code} ${id}`).toBe(messages[POTIONS[id].phrase]);
    }
  });
});

describe('a potion alone in the alembic becomes the best version of itself', () => {
  const ripen = (flask: Flask) => {
    const lab = newAlembic();
    expect(feed(lab, flask)).toBe('fed');
    expect(brew(lab, 'negative', createBus(), 0, 0, 0).result).toBe('needs-positive');
    lab.cool = 0;
    return { lab, out: brew(lab, 'positive', createBus(), 0, 0, 0).flask };
  };

  it.each(Object.entries(ASCENTS).filter(([id]) => !POTIONS[id as PotionId].meal))('%s becomes %s with a positive intention, and spends one brew', (from, to) => {
    const before = newAlembic().brews;
    const { lab, out } = ripen({ potion: from as PotionId });
    expect(out?.potion).toBe(to);
    expect(lab.brews).not.toBe(before);
  });

  it('never refills the bottle', () => {
    expect(ripen({ potion: 'nimble-tincture', sips: 1 }).out).toEqual({ potion: 'nimble-cordial', sips: 1 });
  });

  it('takes nothing beside it, and not a potion that is already fulfilled', () => {
    const lab = newAlembic();
    expect(feed(lab, { potion: 'nimble-elixir' })).toBe('fulfilled');
    expect(feed(lab, MAT.stone)).toBe('fed');
    expect(feed(lab, { potion: 'nimble-tincture' })).toBe('alone');
    const other = newAlembic();
    feed(other, { potion: 'nimble-tincture' });
    expect(feed(other, MAT.stone)).toBe('alone');
  });

  it('cooks a small meal again into a hearty one', () => {
    expect(ascended({ potion: 'meal-small' })).toEqual({ potion: 'meal-hearty' });
    expect(ascended({ potion: 'meal-hearty' })).toBeNull();
  });
});

describe('the Elixir of Opportunity', () => {
  it('has one recipe with a being and one without', () => {
    expect(brewOf([part, MAT.starstone])).toBe('kairos-elixir');
    expect(brewOf([MAT.starstone, MAT.quicksilverore])).toBe('kairos-elixir');
  });

  it('is no longer a practice', () => {
    expect(ITEM_BY_ID.has('kairos')).toBe(false);
    expect(ITEMS.some(i => i.id === 'kairos')).toBe(false);
  });

  it('turns the practice of an older run, held or laid, into the potion', () => {
    const old = sampleSnapshot(), copy = structuredClone(old);
    const now = withoutRetiredPotions(old);
    expect(old).toEqual(copy);
    expect(now.practices.items).toEqual([{ id: 'stack-item', stacks: 2 }]);
    expect(now.practices.memory).not.toHaveProperty('kairos');
    const flasks = now.things.pickups.filter(p => p.type === 'flask');
    expect(flasks.map(p => p.carried)).toEqual([{ potion: 'kairos-elixir' }, { potion: 'kairos-elixir' }]);
    expect(now.things.pickups.some(p => p.item === 'kairos')).toBe(false);
    expect(withoutRetiredPotions(now)).toBe(now);
  });
});
