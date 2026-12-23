import { describe, expect, it, vi } from 'vitest';
import practice from '../src/content/items/selfcompassion';
import { StatSheet } from '../src/core/stats';
import { Rng } from '../src/core/rng';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
function rig(hp0: number, max = 3) {
  const stats = new StatSheet(); if (max !== 3) stats.add({stat:'maxHearts',layer:'add',value:max-3,source:'test'});
  const bus = createBus(); let hp=hp0;
  const heal=vi.fn((halfHearts:number) => { hp=Math.min(stats.get('maxHearts')*8,hp+halfHearts*4); });
  const host={bus,stats:()=>stats.all,heal,rng:()=>new Rng(1),message:()=>{}} as unknown as HostApi;
  const inv=new Inventory(new Map([[practice.id,practice]]),[],stats,()=>bus,()=>host);
  return {inv,stats,heal,hp:()=>hp};
}
describe('Self-Compassion pickup',()=>{
  it.each([[16,32],[20,32],[24,32]])('fills the added container and up to one prior heart from %i HP', (before,after)=>{
    const r=rig(before); r.inv.gain(practice.id); expect(r.stats.get('maxHearts')).toBe(4); expect(r.hp()).toBe(after); expect(r.heal).toHaveBeenCalledWith(4,'selfcompassion');
  });
  it('at 15 containers heals one existing heart only',()=>{ const r=rig(104,15); r.inv.gain(practice.id); expect(r.stats.get('maxHearts')).toBe(15); expect(r.hp()).toBe(112); expect(r.heal).toHaveBeenCalledWith(2,'selfcompassion'); });
  it('does not repeat healing when restoring a saved run',()=>{const r=rig(16);r.inv.restore([practice.id]);expect(r.heal).not.toHaveBeenCalled();});
});
