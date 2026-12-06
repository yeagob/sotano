// Issue #520: the item rebuild removes all of its sources in one pass (EventBus.offSources, StatSheet.removeSources).
// These tests prove the batch gives the same results as removing one source at a time, and that a rebuilt inventory
// matches a freshly restored one (no effect is left behind after a pickup or a loss).
import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { StatSheet } from '../src/core/stats';
import { Rng } from '../src/core/rng';
import { Inventory } from '../src/items/inventory';
import { createBus } from '../src/game/events';
import type { HostApi } from '../src/items/types';

/** A host whose unused members do nothing: enough for the items' hooks to be installed and their stats read. */
function hostFor(bus: ReturnType<typeof createBus>, stats: StatSheet): HostApi {
  const api: Record<string, unknown> = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn), rng: () => new Rng(7),
    has: () => false, hasTag: () => false, held: () => [], time: () => 0, memory: () => ({}),
    counts: () => ({ keys: 0, bombs: 1, hp: 24, maxHp: 24 }), isPlayer: () => true, player: () => 0, toast: () => {},
  };
  for (const k of ['actorAt', 'arc', 'burst', 'checkpoint', 'chime', 'collect', 'convertFluid', 'damageBlock', 'damagePlayer', 'explode', 'freeze', 'frighten', 'grantStatus', 'heal', 'igniteArea', 'intentsHere', 'invulnerable', 'launch', 'materialAt', 'nearestProjection', 'placeBlock', 'playerFeet', 'pulse', 'setCheckpoint', 'shieldFire', 'shove', 'spawnDebris', 'spawnPickup', 'tagCube', 'teleportPlayer', 'tempWater', 'message', 'consumeCopy']) api[k] = () => undefined;
  return api as unknown as HostApi;
}

function inventoryOn() {
  const bus = createBus();
  const stats = new StatSheet();
  const inv = new Inventory(ITEM_BY_ID, SYNERGIES, stats, () => bus, () => hostFor(bus, stats));
  return { bus, stats, inv };
}

/** Hook lists per event with the item uids removed (a restored inventory renumbers its items). */
function hookShape(bus: ReturnType<typeof createBus>) {
  const norm = (s: string) => s.replace(/item:\d+/g, 'item:#');
  return Object.fromEntries(Object.entries(bus.dump()).map(([k, list]) => [k, list.map(h => ({ ...h, source: norm(h.source) }))]));
}

describe('batched removal of an item rebuild', () => {
  it('EventBus.offSources removes the same hooks and deferred calls as off, source by source', () => {
    const make = () => {
      const bus = createBus();
      const noop = () => {};
      for (const src of ['a', 'b', 'c']) {
        bus.on('fire', { priority: 10, source: src, fn: noop });
        bus.on('jump', { priority: 50, source: src, fn: noop });
        bus.defer(noop, src);
      }
      bus.on('fire', { priority: 20, source: 'keep', fn: noop });
      bus.defer(noop, 'keep');
      return bus;
    };
    const one = make(), batch = make();
    for (const src of ['a', 'b']) one.off(null, src);
    batch.offSources(new Set(['a', 'b']));
    expect(batch.dump()).toEqual(one.dump());
    expect(batch.pending).toBe(one.pending);
  });

  it('StatSheet.removeSources leaves the same modifiers as removeSource, source by source', () => {
    const fill = (s: StatSheet) => {
      s.add({ stat: 'damage', layer: 'add', value: 1, source: 'a' });
      s.add({ stat: 'damage', layer: 'mul', value: 2, source: 'b' });
      s.add({ stat: 'range', layer: 'add', value: 3, source: 'keep' });
      s.add({ stat: 'luck', layer: 'add', value: 4, source: 'c' });
    };
    const one = new StatSheet(), batch = new StatSheet();
    fill(one); fill(batch);
    one.removeSource('a'); one.removeSource('c');
    batch.removeSources(new Set(['a', 'c']));
    expect(batch.all).toEqual(one.all);
    expect(batch.modsOf('keep')).toEqual(one.modsOf('keep'));
  });

  it('a rebuilt inventory matches a freshly restored one after gains and losses', () => {
    const { bus, stats, inv } = inventoryOn();
    const seq = [...ITEMS.slice(0, 40).map(i => i.id), ...ITEMS.slice(5, 20).map(i => i.id)];
    seq.forEach((id, k) => {
      try { inv.gain(id); } catch { /* an onGain that needs a real host: the rebuild has already run */ }
      if (k % 6 === 5) inv.lose(seq[k - 2]);
    });
    const restored = inventoryOn();
    restored.inv.restore(inv.serialize());
    expect(restored.stats.all).toEqual(stats.all);
    expect(hookShape(restored.bus)).toEqual(hookShape(bus));
    expect(restored.inv.synergiesActive.map(s => s.id)).toEqual(inv.synergiesActive.map(s => s.id));
    expect(restored.inv.weapon).toBe(inv.weapon);
  });
});
