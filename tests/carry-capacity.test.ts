// Carrying capacity (issue #563): the base two hands, the practices that add to them and how the
// bonuses stack. Every carry bonus is an additive stat ('add' layer): it adds to the capacity the
// player has, it never sets a total. The cap is the `carry` limit of 9 (STAT_LIMITS).
import { afterEach, describe, expect, it } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { BASE_STATS, STAT_LIMITS, StatSheet, computeStats, type StatMod } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { itemText } from '../src/i18n/content';
import { setLocale } from '../src/i18n';

afterEach(() => setLocale('en'));

/** The stat mods a practice gives while it is held (its own `stats` list, tagged with its id). */
function mods(id: string): StatMod[] {
  return (ITEM_BY_ID.get(id)?.stats ?? []).map(s => ({ ...s, source: id }));
}

/** The real bus, stat sheet and inventory, as items.test builds them. */
function setup() {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
    heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => ({ next: () => 0.5, pick: (xs: unknown[]) => xs[0] }),
    message: () => {}, has: (id: string) => inv.has(id), toast: () => {}, consumeCopy: () => {},
    playerFeet: () => ({ x: 0, y: 0, z: 0 }), checkpoint: () => null, setCheckpoint: () => {},
    teleportPlayer: () => {}, invulnerable: () => {}, grantStatus: () => {}, burst: () => {}, chime: () => {},
  } as unknown as HostApi;
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  return { stats, inv };
}

describe('carrying capacity (issue #563)', () => {
  it('the base capacity is two blocks, one per hand, with no practice held', () => {
    expect(BASE_STATS.carry).toBe(2);
    expect(computeStats([]).carry).toBe(2);
    expect(new StatSheet().get('carry')).toBe(2);
  });

  it('Chunking adds exactly one block, as an additive modifier', () => {
    expect(mods('chunking')).toEqual([{ stat: 'carry', layer: 'add', value: 1, source: 'chunking' }]);
    expect(computeStats(mods('chunking')).carry).toBe(BASE_STATS.carry + 1);
  });

  it('adds to the capacity already held, it does not set a total', () => {
    // Furoshiki alone is 4 (base 2 + 2); Chunking on top makes 5, not 3
    expect(computeStats([...mods('furoshiki')]).carry).toBe(4);
    expect(computeStats([...mods('furoshiki'), ...mods('chunking')]).carry).toBe(5);
  });

  it('stacks with each existing carry bonus', () => {
    expect(computeStats([...mods('chunking'), ...mods('secondbrain')]).carry).toBe(4);
    expect(computeStats([...mods('chunking'), ...mods('furoshiki')]).carry).toBe(5);
    expect(computeStats([...mods('chunking'), ...mods('senecaletters')]).carry).toBe(6);
  });

  it('all four carry practices reach exactly the carry limit, and a further bonus is clamped to it', () => {
    const all = ['furoshiki', 'secondbrain', 'senecaletters', 'chunking'].flatMap(mods);
    expect(computeStats(all).carry).toBe(9);
    expect(STAT_LIMITS.carry).toEqual([1, 9]);
    expect(computeStats([...all, { stat: 'carry', layer: 'add', value: 2, source: 'test' }]).carry).toBe(9);
  });

  it('holding and losing Chunking moves the count with the inventory, alone and with Letters from a Stoic', () => {
    const { stats, inv } = setup();
    inv.gain('chunking');
    expect(Math.floor(stats.get('carry'))).toBe(3);
    inv.gain('senecaletters');
    expect(Math.floor(stats.get('carry'))).toBe(6);
    inv.lose('chunking');
    expect(Math.floor(stats.get('carry'))).toBe(5);
    inv.lose('senecaletters');
    expect(Math.floor(stats.get('carry'))).toBe(2);
  });

  it('the effect states the one-block benefit in both languages and both copies stack in play', () => {
    const def = ITEM_BY_ID.get('chunking')!;
    expect(def.effect).toMatch(/lets you carry one more block\.$/);
    setLocale('es');
    expect(itemText(def).effect).toMatch(/Te permite llevar un bloque más\.$/);
    const { stats, inv } = setup();
    inv.gain('chunking');
    inv.gain('chunking');
    expect(stats.get('carry')).toBe(4);
    inv.lose('chunking');
    expect(stats.get('carry')).toBe(3);
  });
});
