import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { CENTRAL_TEMPLE_GENERATION, SUN_GIFT_GENERATION } from '../src/core/seed';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { LUCID_DREAM_ID, lucidDreamPoolItems } from '../src/content/items/luciddream';
import { ItemPools, isHandedOut } from '../src/items/pool';

describe('Lucid Dream eligibility', () => {
  it('does not draw Lucid Dream even when all other eligible practices are exhausted', () => {
    const def = ITEM_BY_ID.get(LUCID_DREAM_ID)!;
    expect(isHandedOut(def)).toBe(true);
    const rng = new Rng(2697);
    const alternative = ITEM_BY_ID.get('acceptance')!;
    const pool = new ItemPools(lucidDreamPoolItems([def, alternative], SUN_GIFT_GENERATION));
    pool.reserve([{ key: 'vault', pool: 'vault' }, { key: 'boss', pool: 'boss' }], rng);
    expect(pool.reservedFor('vault')).toBe(alternative.id);
    expect(pool.reservedFor('boss')).toBe(alternative.id);
    for (let i = 0; i < 10; i++) expect(pool.drawRuntime('vault', rng)).toBe(alternative.id);

    expect(lucidDreamPoolItems(ITEMS, CENTRAL_TEMPLE_GENERATION).find(i => i.id === LUCID_DREAM_ID)?.pools).toEqual({ vault: 1, boss: 0.5 });
    expect(lucidDreamPoolItems(ITEMS, SUN_GIFT_GENERATION).find(i => i.id === LUCID_DREAM_ID)?.pools).toEqual({ unlock: 1 });
    expect(lucidDreamPoolItems(ITEMS, SUN_GIFT_GENERATION, false).find(i => i.id === LUCID_DREAM_ID)?.pools).toEqual({ unlock: 1 });
    const allowed = lucidDreamPoolItems([def], SUN_GIFT_GENERATION, true);
    expect(new ItemPools(allowed).drawRuntime('treasure', rng)).toBe(LUCID_DREAM_ID);
  });
});
