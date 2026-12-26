import { expect, it } from 'vitest';
import { Mesh } from 'three';
import scarcity from '../src/content/enemies/scarcity';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps every part seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -6; i <= 6; i++)
    expect(inspect(scarcity, tier, { armL: -i / 20, armR: i / 20 }), tier + i).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both eyes and a small draw', () => {
  expect(scarcity).toMatchObject({ surface: '01L', hp: 20, speed: 1.6, size: [0.24, 0.3], contactDamage: 0, cost: 2 });
  const v = buildModel(scarcity, 'black', true, true);
  expect(['tell', 'armL', 'armR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  expect(v.group.children.filter(m => m instanceof Mesh).length).toBeLessThanOrEqual(6);
});
