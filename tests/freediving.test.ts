import { describe, expect, it } from 'vitest';
import freediving, { divingVisibility } from '../src/content/items/freediving';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { echoable } from '../src/content/echo';
import { ItemPools, isSecretGift } from '../src/items/pool';
import { computeStats } from '../src/core/stats';
import { Rng, RunRandom } from '../src/core/rng';
import { AIR, MAT } from '../src/content/materials';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { BIOME } from '../src/world/biomes';
import { createPortVillage } from '../src/world/port-village';

describe('Freediving, the optional practice below the eastern pier', () => {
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
  it('places a single reward on firm sand beneath an unobstructed water column, including on different seeds', () => {
    for(const seed of [0,1,2,12,76,613,1761,1234567,0xffffffff,0xc0ffee,0xb00b,0x195d]) {
      const t=new Mountains(new RunRandom(seed).fork('mountains'),WORLD_SIZE.sx>>1,WORLD_SIZE.sz>>1,SURFACE_Y,WORLD_SIZE);
      const b=t.biomes, plan=createPortVillage(b.village.x,b.village.z);
      b.structures[b.structures.findIndex(s=>s.key==='village')]=plan.structure;
      const r=plan.reward;
      expect([r.id,r.item,r.d]).toEqual(['port:freediving','freediving',-3]);
      expect(t.biomeAt(r.x,r.z)).toBe(BIOME.sea);
      expect(t.block(r.x,SURFACE_Y+r.d-1,r.z)).toBe(MAT.sand);
      for(let d=r.d;d<=0;d++) {
        expect(t.block(r.x,SURFACE_Y+d,r.z)).toBe(AIR);
        expect(t.elemAt(r.x,SURFACE_Y+d,r.z)).toBeGreaterThan(0);
      }
      expect(t.block(r.x,SURFACE_Y+2,r.z)).toBe(AIR);
      expect(t.elemAt(r.x,SURFACE_Y+2,r.z)).toBe(0);
    }
  });
});
