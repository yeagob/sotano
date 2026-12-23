// Stacks (docs/design/built/practices/STACKING.md): per-copy stacks that grow with drinks, the
// meal-or-potion routing of the drink family, and the save format that carries them.

import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { duplicateChoices } from '../src/items/pool';
import { validateCatalogue } from '../src/items/validate';
import type { HostApi, ItemDef } from '../src/items/types';

const DRINK_FAMILY = ['teaceremony', 'herbalism', 'distillation', 'spagyric', 'mindfuleating', 'breakingbread', 'harahachibu', 'grace', 'nourishment'];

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
  const drink = (potion: string) => bus.emit('drink', { potion, rooms: 1 });
  return { bus, stats, inv, toasts, drink };
}

const stackOf = (id: string) => ITEM_BY_ID.get(id)!;

describe('practice definitions', () => {
  it('the nine drink practices exist with a stack, a drink hook and a stack message', () => {
    for (const id of DRINK_FAMILY) {
      const d = stackOf(id);
      expect(d, id).toBeDefined();
      expect(d.stack, id).toBeDefined();
      expect(d.hooks?.some(h => h.event === 'drink' && h.id === 'stack'), id).toBe(true);
      expect(d.messages?.stack, id).toBeTruthy();
      expect(d.tags, id).toContain('nourish');
    }
  });

  it('the eight practices start at quality 1 and Nourishment at 2, with the stated maximums', () => {
    for (const id of DRINK_FAMILY.filter(i => i !== 'nourishment')) expect(stackOf(id).quality, id).toBe(1);
    expect(stackOf('nourishment').quality).toBe(2);
    expect(stackOf('nourishment').stack?.max).toBe(8);
    for (const id of DRINK_FAMILY.filter(i => i !== 'nourishment' && i !== 'distillation' && i !== 'spagyric')) expect(stackOf(id).stack?.max, id).toBe(6);
    expect(stackOf('distillation').stack?.max).toBe(7);
    expect(stackOf('spagyric').stack?.max).toBe(7);
  });

  it('the catalogue validates with the stack rules (no problems reported)', () => {
    expect(validateCatalogue(ITEMS, SYNERGIES)).toEqual([]);
  });

  it('a multiplier with no positive stack step is refused by validation', () => {
    const bad: ItemDef = { ...stackOf('teaceremony'), id: 'bad-stack', stack: { max: 2, stats: [{ stat: 'moveSpeed', layer: 'mul', value: 1 }] } };
    expect(validateCatalogue([bad], []).join(' ')).toMatch(/additive/);
  });
});

describe('Macerate', () => {
  it('starts at +7%, counts six potions to +49%, and cannot be duplicated', () => {
    const { inv, stats, drink, toasts } = setup();
    expect(inv.gain('distillation')?.instance.stacks).toBe(1);
    expect(stats.all.jump).toBeCloseTo(1.07);
    expect(inv.gain('distillation')).toBeNull();
    expect(duplicateChoices(inv)).not.toContain('distillation');
    drink('meal-small');
    expect(inv.items[0].stacks).toBe(1);
    for (let i = 1; i <= 6; i++) {
      drink('plain-tonic');
      expect(stats.all.jump).toBeCloseTo(1 + 0.07 * (i + 1));
    }
    drink('plain-tonic');
    expect(inv.items[0].stacks).toBe(7);
    expect(stats.all.jump).toBeCloseTo(1.49);
    expect(toasts.at(-1)?.params).toEqual({ n: 7, value: 49 });
  });

  it('retains the highest restored tier from old copies, and applies the baseline to a plain ID', () => {
    const { inv, stats, drink } = setup();
    inv.restore(['distillation', { id: 'distillation', stacks: 5 }, { id: 'distillation', stacks: 3 }]);
    expect(inv.serialize()).toEqual([{ id: 'distillation', stacks: 5 }]);
    expect(stats.all.jump).toBeCloseTo(1.35);
    drink('plain-tonic');
    expect(stats.all.jump).toBeCloseTo(1.42);
    inv.restore(['distillation']);
    expect(stats.all.jump).toBeCloseTo(1.07);
  });
});

describe('Give Thanks for Your Food', () => {
  it('grants one percentage step on pickup and one for the first five meals, never for a potion', () => {
    const { inv, stats, drink, toasts } = setup();
    expect(inv.gain('grace')?.instance.stacks).toBe(1);
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 1.13);
    expect(inv.gain('grace')).toBeNull();
    expect(duplicateChoices(inv)).not.toContain('grace');
    drink('plain-tonic');
    expect(inv.items[0].stacks).toBe(1);
    for (let i = 1; i <= 5; i++) {
      drink('meal-small');
      expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * (1 + 0.13 * (i + 1)));
    }
    drink('meal-small');
    expect(inv.items[0].stacks).toBe(6);
    expect(toasts).toHaveLength(5);
    expect(toasts.at(-1)?.params).toEqual({ n: 6, value: 78 });
    inv.restore([{ id: 'grace', stacks: 3 }, { id: 'grace', stacks: 6 }]);
    expect(inv.serialize()).toEqual([{ id: 'grace', stacks: 6 }]);
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 1.78);
  });
});

describe('stacks per drink', () => {
  it('gaining a practice starts it at one stack, and each potion adds one', () => {
    const { inv, drink, stats } = setup();
    inv.gain('teaceremony');
    expect(inv.items[0].stacks).toBe(1);
    expect(stats.all.moveSpeed).toBeCloseTo(BASE_STATS.moveSpeed + 0.05, 9);
    drink('plain-tonic');
    expect(inv.items[0].stacks).toBe(2);
    expect(stats.all.moveSpeed).toBeCloseTo(BASE_STATS.moveSpeed + 0.1, 9);
  });

  it('stacks cap at the maximum, and the stat stops growing there', () => {
    const { inv, drink, stats } = setup();
    inv.gain('teaceremony');
    for (let i = 0; i < 10; i++) drink('plain-tonic');
    expect(inv.items[0].stacks).toBe(6);
    expect(stats.all.moveSpeed).toBeCloseTo(BASE_STATS.moveSpeed + 0.3, 9);
  });

  it('a drink adds one stack, not two, even though the hook runs once per copy', () => {
    const { inv, drink } = setup();
    inv.gain('herbalism');
    drink('plain-tonic');
    expect(inv.items[0].stacks).toBe(2);
  });

  it('each stack toasts the practice message with its total', () => {
    const { inv, drink, toasts } = setup();
    inv.gain('teaceremony');
    drink('plain-tonic');
    const last = toasts.at(-1)!;
    expect(last.id).toBe('stack');
    expect(last.owner).toBe('teaceremony');
    expect(last.params).toMatchObject({ n: 2, value: 10 });
  });


});

describe.each([
  { id: 'harahachibu', stat: 'jump', right: ['meal-small', 'meal-hearty'], wrong: 'plain-tonic' },
  { id: 'herbalism', stat: 'damage', right: ['plain-tonic', 'ember-tonic'], wrong: 'meal-small' },
] as const)('one copy of $id grows through its own consumables', ({ id, stat, right, wrong }) => {
  it('starts at +13%, adds five 13-point steps, and ignores wrong consumables and the sixth correct one', () => {
    const { inv, stats, drink, toasts } = setup();
    expect(inv.gain(id)?.instance.stacks).toBe(1);
    expect(stats.all[stat]).toBeCloseTo(BASE_STATS[stat] * 1.13);
    expect(inv.gain(id)).toBeNull();
    expect(duplicateChoices(inv)).not.toContain(id);
    drink(wrong);
    expect(inv.items[0].stacks).toBe(1);
    for (let i = 1; i <= 5; i++) {
      drink(right[i % right.length]!);
      expect(stats.all[stat]).toBeCloseTo(BASE_STATS[stat] * (1 + 0.13 * (i + 1)));
    }
    drink(right[0]!);
    expect(inv.serialize()).toEqual([{ id, stacks: 6 }]);
    expect(stats.all[stat]).toBeCloseTo(BASE_STATS[stat] * 1.78);
    expect(toasts).toHaveLength(5);
    expect(toasts.at(-1)?.params).toEqual({ n: 6, value: 78 });
    const restored = setup();
    restored.inv.restore(inv.serialize());
    expect(restored.inv.serialize()).toEqual(inv.serialize());
    expect(restored.stats.all[stat]).toBeCloseTo(stats.all[stat]);
  });

  it('keeps the highest saved tier of any legacy duplicates; plain IDs retain the pickup tier', () => {
    const { inv, stats, drink } = setup();
    inv.restore([id, { id, stacks: 5 }, { id, stacks: 3 }]);
    expect(inv.serialize()).toEqual([{ id, stacks: 5 }]);
    expect(stats.all[stat]).toBeCloseTo(BASE_STATS[stat] * 1.65);
    drink(right[0]!);
    expect(stats.all[stat]).toBeCloseTo(BASE_STATS[stat] * 1.78);
    inv.restore([id]);
    expect(inv.serialize()).toEqual([{ id, stacks: 1 }]);
    expect(stats.all[stat]).toBeCloseTo(BASE_STATS[stat] * 1.13);
  });
});

it('Keep Memories keeps its Roots source and cannot be granted or restored twice', () => {
  const { inv } = setup();
  expect(stackOf('instant-camera').pools).toEqual({ roots: 1 });
  expect(inv.gain('instant-camera')).not.toBeNull();
  expect(inv.gain('instant-camera')).toBeNull();
  expect(duplicateChoices(inv)).not.toContain('instant-camera');
  inv.restore(['instant-camera', 'instant-camera']);
  expect(inv.serialize()).toEqual(['instant-camera']);
});

describe('meal and potion routing', () => {
  it('a meal never stacks a potion practice', () => {
    const { inv, drink } = setup();
    inv.gain('teaceremony');
    drink('meal-small');
    expect(inv.items[0].stacks).toBe(1);
  });

  it('a potion never stacks a meal practice', () => {
    const { inv, drink } = setup();
    inv.gain('mindfuleating');
    drink('plain-tonic');
    expect(inv.items[0].stacks).toBe(1);
  });

  it('a meal stacks a meal practice, and a potion stacks a potion practice', () => {
    const { inv, drink } = setup();
    inv.gain('mindfuleating');
    inv.gain('teaceremony');
    drink('meal-hearty');
    expect(inv.items.find(i => i.def.id === 'mindfuleating')!.stacks).toBe(2);
    expect(inv.items.find(i => i.def.id === 'teaceremony')!.stacks).toBe(1);
    drink('ember-tonic');
    expect(inv.items.find(i => i.def.id === 'teaceremony')!.stacks).toBe(2);
    expect(inv.items.find(i => i.def.id === 'mindfuleating')!.stacks).toBe(2);
  });

  it('Nourishment stacks on a potion and on a meal alike, with its four stats', () => {
    const { inv, drink, stats } = setup();
    inv.gain('nourishment');
    drink('plain-tonic');
    drink('meal-small');
    expect(inv.items[0].stacks).toBe(3);
    expect(stats.all.moveSpeed).toBeCloseTo(BASE_STATS.moveSpeed + 0.02 * 3, 9);
    expect(stats.all.jump).toBeCloseTo(BASE_STATS.jump + 0.025 * 3, 9);
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate + 0.05 * 3, 9);
  });

  it('Nourishment caps at eight stacks', () => {
    const { inv, drink } = setup();
    inv.gain('nourishment');
    for (let i = 0; i < 12; i++) drink(i % 2 ? 'meal-small' : 'plain-tonic');
    expect(inv.items[0].stacks).toBe(8);
  });
});

describe('stacks and the copy they belong to', () => {
  it('each copy counts its own stacks, and a rebuild keeps them', () => {
    const { inv, drink, stats } = setup();
    inv.gain('teaceremony');
    drink('plain-tonic');
    inv.gain('teaceremony');
    expect(inv.items.map(i => i.stacks)).toEqual([2, 1]);
    const before = stats.all.moveSpeed;
    inv.rebuild();
    expect(inv.items.map(i => i.stacks)).toEqual([2, 1]);
    expect(stats.all.moveSpeed).toBeCloseTo(before, 9);
  });

  it('losing a practice removes its stack modifiers: no residue', () => {
    const { inv, drink, stats } = setup();
    inv.gain('teaceremony');
    drink('plain-tonic');
    drink('plain-tonic');
    inv.lose('teaceremony');
    expect(inv.items.length).toBe(0);
    expect(stats.all.moveSpeed).toBe(BASE_STATS.moveSpeed);
  });

  it('losing one of two copies removes only that copy\'s stacks', () => {
    const { inv, drink, stats } = setup();
    inv.gain('teaceremony');
    inv.gain('teaceremony');
    drink('plain-tonic');
    expect(inv.items.map(i => i.stacks)).toEqual([2, 2]);
    inv.lose('teaceremony');
    expect(inv.items.map(i => i.stacks)).toEqual([2]);
    expect(stats.all.moveSpeed).toBeCloseTo(BASE_STATS.moveSpeed + 0.1, 9);
  });

  it('addStack on a copy that is no longer held does nothing', () => {
    const { inv } = setup();
    const { instance } = inv.gain('teaceremony')!;
    inv.lose('teaceremony');
    expect(inv.addStack(instance, 1)).toBe(0);
  });
});

describe('save and restore', () => {
  it('serialize keeps stacks, and restore brings them back identically', () => {
    const a = setup();
    a.inv.gain('teaceremony');
    a.drink('plain-tonic');
    a.drink('plain-tonic');
    a.inv.gain('grace');
    const saved = a.inv.serialize();
    expect(saved).toEqual([{ id: 'teaceremony', stacks: 3 }, { id: 'grace', stacks: 1 }]);
    const b = setup();
    b.inv.restore(saved);
    expect(b.inv.items.map(i => [i.def.id, i.stacks])).toEqual([['teaceremony', 3], ['grace', 1]]);
    expect(b.stats.all.moveSpeed).toBeCloseTo(a.stats.all.moveSpeed, 9);
  });

  it('an old save (a plain list of ids) restores with zero stacks', () => {
    const { inv, stats } = setup();
    inv.restore(['teaceremony', 'nourishment']);
    expect(inv.items.map(i => i.stacks)).toEqual([0, 0]);
    expect(stats.all.moveSpeed).toBe(BASE_STATS.moveSpeed);
  });

  it('restore clamps stacks to the maximum and ignores garbage', () => {
    const { inv } = setup();
    inv.restore([{ id: 'teaceremony', stacks: 99 }, { id: 'teaceremony', stacks: Number.NaN }]);
    expect(inv.items.map(i => i.stacks)).toEqual([6, 0]);
  });

  it('restore does not run onGain again (no extra stack on load)', () => {
    const { inv } = setup();
    inv.restore([{ id: 'teaceremony', stacks: 2 }]);
    expect(inv.items[0].stacks).toBe(2);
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
