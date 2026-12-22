import { describe, expect, it } from 'vitest';
import freediving, { divingVisibility } from '../src/content/items/freediving';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { echoable } from '../src/content/echo';
import { ItemPools, isSecretGift } from '../src/items/pool';
import { computeStats } from '../src/core/stats';
import { Rng } from '../src/core/rng';

describe('Freediving, the optional practice in the Wave Gate cave', () => {
  it('is Body, fixed-source only, including after the ordinary pools have exhausted', () => {
    expect(ITEM_BY_ID.get('freediving')).toBe(freediving);
    expect(isSecretGift(freediving)).toBe(true);
    expect(freediving.tags).toContain('body');
    expect(echoable(freediving)).toBe(false);
    const old = new ItemPools(ITEMS.filter(i => i.id !== freediving.id));
    const next = new ItemPools(ITEMS);
    const a = new Rng(7624), b = new Rng(7624);
    for(let i=0;i<ITEMS.length*2;i++) {
      const pool = (['treasure','boss','vault'] as const)[i%3];
      expect(next.drawRuntime(pool,a)).toBe(old.drawRuntime(pool,b));
    }
  });
  it('multiplies breath, honours other modifiers and the normal cap, and changes only blue water fog', () => {
    const mods = freediving.stats!.map(m=>({...m,source:freediving.id}));
    expect(computeStats([]).breath).toBe(8);
    expect(computeStats(mods).breath).toBe(32);
    expect(computeStats([{stat:'breath',layer:'add',value:2,source:'other'},...mods]).breath).toBe(40);
    expect(computeStats([{stat:'breath',layer:'add',value:80,source:'other'},...mods]).breath).toBe(120);
    expect(divingVisibility('water',10,false)).toBe(10);
    expect(divingVisibility('water',10,true)).toBe(24);
    for(const key of ['air','lava','fire']) { expect(divingVisibility(key,5,true)).toBe(5); }
  });
});
