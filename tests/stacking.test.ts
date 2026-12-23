import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { BASE_STATS, StatSheet, type StatName } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { duplicateChoices } from '../src/items/pool';
import { validateCatalogue } from '../src/items/validate';
import type { HostApi, ItemDef } from '../src/items/types';

const FAMILY = [
  { id: 'teaceremony', stats: ['moveSpeed'], kind: 'potion' },
  { id: 'herbalism', stats: ['damage'], kind: 'potion' },
  { id: 'distillation', stats: ['jump'], kind: 'potion' },
  { id: 'spagyric', stats: ['fireRate'], kind: 'potion' },
  { id: 'mindfuleating', stats: ['moveSpeed'], kind: 'meal' },
  { id: 'harahachibu', stats: ['jump'], kind: 'meal' },
  { id: 'grace', stats: ['fireRate'], kind: 'meal' },
  { id: 'nourishment', stats: ['moveSpeed', 'damage', 'jump', 'fireRate'], kind: 'any' },
] as const;

function setup() {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const toasts: { owner: string; id: string; params?: Record<string, string | number> }[] = [];
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
    heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1),
    message: (owner: { id: string }, id: string, params?: Record<string, string | number>) => toasts.push({ owner: owner.id, id, params }),
  } as unknown as HostApi;
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  return { bus, stats, inv, toasts, drink: (potion: string) => bus.emit('drink', { potion, rooms: 1 }) };
}

it('the whole catalogue validates', () => expect(validateCatalogue(ITEMS, SYNERGIES)).toEqual([]));
it('rejects a multiplier without a positive step', () => {
  const bad: ItemDef = { ...ITEM_BY_ID.get('teaceremony')!, id: 'bad-stack', stack: { max: 2, stats: [{ stat: 'moveSpeed', layer: 'mul', value: 1 }] } };
  expect(validateCatalogue([bad], []).join(' ')).toMatch(/additive/);
});

describe.each(FAMILY)('$id: standardized consumable progression', ({ id, stats: affected, kind }) => {
  it('starts at 14%, grows six times by 7 percentage points, and caps at 56%', () => {
    const { inv, stats, drink, toasts } = setup();
    const instance = inv.gain(id)?.instance;
    expect(instance?.stacks).toBe(1);
    expect(inv.gain(id)).toBeNull();
    expect(duplicateChoices(inv)).not.toContain(id);
    for (const stat of affected) expect(stats.all[stat as StatName]).toBeCloseTo(BASE_STATS[stat as StatName] * 1.14);
    const correct = kind === 'meal' ? 'meal-small' : 'plain-tonic';
    if (kind !== 'any') { drink(kind === 'meal' ? 'plain-tonic' : 'meal-small'); expect(instance?.stacks).toBe(1); }
    for (let i=1; i<=6; i++) {
      drink(kind === 'any' && i % 2 === 0 ? 'meal-small' : correct);
      expect(instance?.stacks).toBe(i + 1);
      for (const stat of affected) expect(stats.all[stat as StatName]).toBeCloseTo(BASE_STATS[stat as StatName] * (1.14 + i * 0.07));
    }
    expect(toasts).toHaveLength(6);
    expect(toasts.at(-1)?.params?.value).toBe(56);
    drink(correct);
    expect(instance?.stacks).toBe(7);
    expect(toasts).toHaveLength(6);
  });
  it('retains the highest legacy tier without duplicating and restores the baseline', () => {
    const {inv, stats} = setup();
    inv.restore([id, {id, stacks: 5}, {id, stacks: 3}]);
    expect(inv.serialize()).toEqual([{id, stacks: 5}]);
    for (const stat of affected) expect(stats.all[stat as StatName]).toBeCloseTo(BASE_STATS[stat as StatName] * 1.42);
    inv.restore([id]);
    expect(inv.serialize()).toEqual([{id, stacks: 1}]);
    for (const stat of affected) expect(stats.all[stat as StatName]).toBeCloseTo(BASE_STATS[stat as StatName] * 1.14);
    inv.lose(id);
    for (const stat of affected) expect(stats.all[stat as StatName]).toBeCloseTo(BASE_STATS[stat as StatName]);
  });
});


it('legacy Share Your Food behavior is untouched pending its separately approved redesign', () => {
  const {inv, stats, drink} = setup();
  inv.gain('breakingbread');
  expect(stats.all.damage).toBeCloseTo(BASE_STATS.damage + 0.35);
  drink('meal-small');
  expect(stats.all.damage).toBeCloseTo(BASE_STATS.damage + 0.7);
});

describe('generic stackable practice engine compatibility', () => {
  it('keeps per-copy stacks independent through rebuild and loss', () => {
    const {inv, drink, stats} = setup();
    inv.gain('breakingbread'); drink('meal-small'); inv.gain('breakingbread');
    expect(inv.items.map(i => i.stacks)).toEqual([2, 1]);
    const before = stats.all.damage;
    inv.rebuild(); expect(inv.items.map(i => i.stacks)).toEqual([2, 1]);
    expect(stats.all.damage).toBeCloseTo(before);
    inv.lose('breakingbread'); expect(inv.items.length).toBe(1);
    inv.lose('breakingbread'); expect(stats.all.damage).toBeCloseTo(BASE_STATS.damage);
  });
  it('round-trips separate copy stacks, clamps legacy input and ignores removed instances', () => {
    const a=setup(); a.inv.gain('breakingbread'); a.drink('meal-small'); a.inv.gain('breakingbread');
    const saved=a.inv.serialize(); const b=setup(); b.inv.restore(saved);
    expect(b.inv.serialize()).toEqual(saved); expect(b.stats.all.damage).toBeCloseTo(a.stats.all.damage);
    const removed=b.inv.items.at(-1)!; b.inv.lose('breakingbread'); expect(b.inv.addStack(removed,1)).toBe(0);
    b.inv.restore([{id:'breakingbread',stacks:99}]); expect(b.inv.items[0].stacks).toBe(6);
  });
});

it('Practicing Alchemy has seven total steps, +14% cadence and +0.2s invulnerability on pickup', () => {
  const { inv, stats, drink } = setup();
  inv.gain('spagyric');
  expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 1.14);
  expect(stats.all.invuln).toBeCloseTo(BASE_STATS.invuln + 0.2);
  drink('meal-small');
  expect(stats.all.invuln).toBeCloseTo(BASE_STATS.invuln + 0.2);
  for (let i=1; i<=6; i++) {
    drink('plain-tonic');
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * (1.14 + 0.07 * i));
    expect(stats.all.invuln).toBeCloseTo(BASE_STATS.invuln + 0.2 + i * 0.1);
  }
  drink('plain-tonic');
  expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 1.56);
  expect(stats.all.invuln).toBeCloseTo(BASE_STATS.invuln + 0.8);
  expect(inv.gain('spagyric')).toBeNull();
  inv.restore(inv.serialize());
  expect(stats.all.invuln).toBeCloseTo(BASE_STATS.invuln + 0.8);
});
