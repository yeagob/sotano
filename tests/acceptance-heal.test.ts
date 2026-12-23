import { describe, expect, it, vi } from 'vitest';
import acceptance from '../src/content/items/acceptance';
import { ITEM_BY_ID } from '../src/content/items';
import { echoReleases } from '../src/content/presences/echo';
import { StatSheet } from '../src/core/stats';
import { Rng } from '../src/core/rng';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { ItemPools, choiceOffers, duplicateChoices, duplicatePractice, gainChosen, isDuplicable } from '../src/items/pool';
import { type HostApi, isStackable } from '../src/items/types';

const fallback = ITEM_BY_ID.get('fartlek')!;
function rig(hp0: number, max = 3) {
  const stats = new StatSheet();
  if (max !== 3) stats.add({ stat: 'maxHearts', layer: 'add', value: max - 3, source: 'test' });
  const bus = createBus(); let hp = hp0;
  const heal = vi.fn((halfHearts: number) => { hp = Math.min(stats.get('maxHearts') * 8, hp + halfHearts * 4); });
  const host = { bus, stats: () => stats.all, heal, rng: () => new Rng(1), message: () => {}, isPlayer: (owner: unknown) => owner === 1 } as unknown as HostApi;
  const inv = new Inventory(new Map([[acceptance.id, acceptance], [fallback.id, fallback]]), [], stats, () => bus, () => host);
  return { inv, stats, bus, heal, hp: () => hp, pools: new ItemPools([acceptance, fallback]) };
}

describe('Acceptance: single acquisition, full new container and healing', () => {
  it.each([[8, 32], [12, 32], [24, 32]])('fills the added container and up to two prior hearts from %i HP', (before, after) => {
    const r = rig(before);
    expect(r.inv.gain(acceptance.id)).not.toBeNull();
    expect(r.stats.get('maxHearts')).toBe(4);
    expect(r.hp()).toBe(after);
    expect(r.heal).toHaveBeenCalledWith(6, 'acceptance');
  });
  it('only heals two hearts if the 15 red-container cap is reached', () => {
    const r = rig(96, 15); r.inv.gain(acceptance.id);
    expect(r.stats.get('maxHearts')).toBe(15);
    expect(r.hp()).toBe(112);
    expect(r.heal).toHaveBeenCalledWith(4, 'acceptance');
  });
  it('continues saving all legitimately acquired historical copies without granting new ones or replaying healing', () => {
    const r = rig(16);
    r.inv.restore([acceptance.id, acceptance.id, acceptance.id], true);
    expect(r.inv.copyCount(acceptance.id)).toBe(3);
    expect(r.stats.get('maxHearts')).toBe(6);
    expect(r.inv.serialize()).toEqual([acceptance.id, acceptance.id, acceptance.id]);
    expect(r.inv.gain(acceptance.id)).toBeNull();
    expect(r.heal).not.toHaveBeenCalled();
    r.pools.reconcileHeld(r.inv.items.map(i => i.def));
    expect(r.pools.isTaken(acceptance.id)).toBe(true);
    expect(r.pools.drawRuntime('treasure', new Rng(1))).toBe(fallback.id);
    r.inv.restore(r.inv.serialize(true)); // Rebirth starts a new run, has one copy, and does not run onGain.
    expect(r.inv.copyCount(acceptance.id)).toBe(1);
    expect(r.stats.get('maxHearts')).toBe(4);
    expect(r.heal).not.toHaveBeenCalled();
  });
  it('prevents ordinary grants, exhausted-pool fallback, Choice, Twinning, Reflecting and Echo duplicates', () => {
    const r = rig(8);
    expect(isStackable(acceptance)).toBe(false);
    expect(gainChosen(r.inv, r.pools, acceptance.id)).not.toBeNull();
    expect(r.pools.isTaken(acceptance.id)).toBe(true);
    expect(r.inv.gain(acceptance.id)).toBeNull();
    expect(gainChosen(r.inv, r.pools, acceptance.id)).toBeNull();
    expect(choiceOffers([acceptance, fallback], r.inv, r.pools)).not.toContain(acceptance.id);
    expect(isDuplicable(acceptance)).toBe(false);
    expect(duplicateChoices(r.inv)).not.toContain(acceptance.id);
    expect(duplicatePractice(r.inv, acceptance.id)).toBeNull();
    const rng = new Rng(7);
    // Including when all ordinary remaining choices are already taken, fallback never returns Acceptance.
    r.pools.remove(fallback.id);
    for (let i = 0; i < 10; i++) expect(r.pools.drawRuntime('treasure', rng)).toBe(fallback.id);
    const kept = { kind: 'practice' as const, item: acceptance.id };
    expect(echoReleases(kept, id => ITEM_BY_ID.get(id))).toEqual([{type:'item', item:acceptance}]);
    expect(echoReleases(kept, id => ITEM_BY_ID.get(id), id => r.inv.has(id))).toEqual([]);
    expect(echoReleases({...kept, pool:[acceptance.id, fallback.id]}, id => ITEM_BY_ID.get(id), id => r.inv.has(id))).toEqual([{type:'item',item:fallback}]);
    expect(r.heal).toHaveBeenCalledTimes(1);
  });
  it('keeps self-explosion immunity, without protecting against other owners or damage kinds', () => {
    const r = rig(8); r.inv.gain(acceptance.id);
    const hit = {target:1, targetKind:'player' as const, def:'player', amount:8, kind:'explosion' as const, source:'bomb', owner:1, knockback:0, polarity:null};
    expect(r.bus.emit('actorDamage', hit).cancelled).toBe(true);
    expect(r.bus.emit('actorDamage', {...hit, owner:'world'}).cancelled).toBe(false);
    expect(r.bus.emit('actorDamage', {...hit, kind:'contact'}).cancelled).toBe(false);
    expect(r.bus.emit('actorDamage', {...hit,target:2,targetKind:'projection'}).cancelled).toBe(false);
  });
});
