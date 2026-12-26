import { expect, it } from 'vitest';
import { Mesh } from 'three';
import gloom from '../src/content/enemies/gloom';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the cloud, its water, the hidden sun and the drops seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const)
    expect(inspect(gloom, tier), tier).toMatchObject({ clashes: [], loose: [] });
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(gloom).toMatchObject({ surface: '01L', hp: 28, speed: 0.6, size: [0.6, 0.4], contactDamage: 0, cost: 2 });
  const v = buildModel(gloom, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});
