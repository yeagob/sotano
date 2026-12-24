import { expect, it } from 'vitest';
import { Mesh } from 'three';
import big, { procrastinationB as excuse, procrastinationC as lesser } from '../src/content/enemies/procrastination';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

const forms = [big, excuse, lesser];

it('keeps every box, cord and leg seated and every plane clear in the three forms', () => {
  for (const def of forms) for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++) {
    const { floor, ...rest } = inspect(def, tier, { legL: i / 20, legR: -i / 20 });
    expect(rest, def.id + tier + i).toEqual({ clashes: [], loose: [] });
    expect(floor, def.id + tier + i).toBeGreaterThanOrEqual(-1e-6);
  }
});

it('carries two parcels in the big form and two small boxes in the excuse, the colours they leave with', () => {
  const count = (def: typeof big, of: typeof big) => def.model.filter(p => p.color === of.model[0]!.color).length;
  expect(count(big, excuse)).toBe(2);
  expect(count(excuse, lesser)).toBe(2);
  expect(big.split).toEqual([excuse.id, excuse.id]);
  expect(excuse.split).toEqual([lesser.id, lesser.id]);
});

it('keeps the numbers, both tells and a small draw', () => {
  expect(forms.map(d => [d.surface, d.hp, d.speed, d.size, d.contactDamage, d.cost, d.splitOnHit])).toEqual([
    ['01L', 36, 0.9, [0.3, 0.9], 3, 2, true],
    ['01L', 18, 1.4, [0.3 * 0.75, 0.9 * 0.75], 3, 1, true],
    ['01L', 8, 1.9, [0.15, 0.45], 3, 1, false],
  ]);
  expect(forms.map(d => buildModel(d, 'black', true, true)).map(v => [v.parts.get('tell')?.length, v.halos.length,
    v.group.children.filter(m => m instanceof Mesh).length])).toEqual([[2, 2, 3], [2, 2, 3], [2, 2, 5]]);
});
