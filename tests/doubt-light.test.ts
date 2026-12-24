import { expect, it } from 'vitest';
import { Mesh } from 'three';
import doubt from '../src/content/enemies/doubt';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the hook, the stones and both arms seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -6; i <= 6; i++)
    expect(inspect(doubt, tier, { armL: i / 20, armR: -i / 20 }), tier + i).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both tells, both arms and a small draw', () => {
  expect(doubt).toMatchObject({ surface: '01L', hp: 24, speed: 1.7, size: [0.32, 1.6], contactDamage: 4, cost: 1 });
  const v = buildModel(doubt, 'black', true, true);
  expect(['tell', 'armL', 'armR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(5);
});
