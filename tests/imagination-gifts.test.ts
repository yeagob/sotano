import { describe, expect, it } from 'vitest';
import { IMAGINATION_GIFTS, imaginationGiftRate, claimCreatureGrowthGift } from '../src/content/tables/heart-gifts';
import { IMAGINATION_NAMES, PART_BY_ID, PART_KINDS, rollParts } from '../src/content/parts';
import { Rng } from '../src/core/rng';
import { resolve } from '../src/content/recipes';
import { POTIONS } from '../src/content/potions';

describe('imagination gifts', () => {
  it('has a different real consumable per species and no practice', () => {
    expect(Object.keys(IMAGINATION_GIFTS).sort()).toEqual(Object.keys(IMAGINATION_NAMES).sort());
    const gifts = Object.values(IMAGINATION_GIFTS);
    expect(new Set(gifts).size).toBe(gifts.length);
    for (const gift of gifts) if (gift !== 'bomb') expect(POTIONS[gift]).toBeDefined();
  });
  it('chooses a deterministic 3–7% rate from each run seed', () => {
    const rates = Array.from({ length: 100 }, (_, i) => imaginationGiftRate(i * 991));
    expect(Math.min(...rates)).toBeGreaterThanOrEqual(.03);
    expect(Math.max(...rates)).toBeLessThanOrEqual(.07);
    expect(new Set(rates).size).toBeGreaterThan(50);
    expect(imaginationGiftRate(1234)).toBe(imaginationGiftRate(1234));
  });
  it('each of four kinds is a valid bilingual carried part, works in real brewing and is not a defeat drop', () => {
    for (const source of Object.keys(IMAGINATION_NAMES)) {
      for (const kind of PART_KINDS) {
        const part = PART_BY_ID.get(`${source}.${kind}`);
        expect(part).toBeDefined();
        expect(resolve([part!]).potion).not.toBe('plain-tonic');
      }
      for (let seed = 0; seed < 20; seed++) expect(rollParts(new Rng(seed), source)).toEqual([]);
    }
  });
  it('does not re-roll an existing growth claim', () => {
    const tags = new Set<string>();
    expect(claimCreatureGrowthGift(tags)).toBe(true);
    expect(claimCreatureGrowthGift(tags)).toBe(false);
  });
});
