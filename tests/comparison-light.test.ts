import { expect, it } from 'vitest';
import { Mesh } from 'three';
import comparison from '../src/content/enemies/comparison';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the mirror, the gauge and the taller rival seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const)
    expect(inspect(comparison, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(comparison).toMatchObject({ surface: '01L', hp: 60, speed: 1, size: [0.3, 2], contactDamage: 0, cost: 3 });
  const v = buildModel(comparison, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});
