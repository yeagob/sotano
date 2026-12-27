import { expect, it } from 'vitest';
import { Mesh } from 'three';
import sulk from '../src/content/enemies/sulk';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the pout, the plaster and the mud seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const r = inspect(sulk, tier);
    expect(r, tier).toMatchObject({ clashes: [], loose: [] });
    expect(r.floor).toBeCloseTo(0);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(sulk).toMatchObject({ surface: '01L', hp: 36, speed: 0, size: [0.6, 0.5], contactDamage: 0, cost: 2 });
  const v = buildModel(sulk, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(4);
});
