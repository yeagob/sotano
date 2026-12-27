import { expect, it } from 'vitest';
import { Mesh } from 'three';
import secondGuessing from '../src/content/enemies/second-guessing';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps every part seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -6; i <= 6; i++)
    expect(inspect(secondGuessing, tier, { armL: -i / 20, armR: i / 20 }), tier + i).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both eyes and a small draw', () => {
  expect(secondGuessing).toMatchObject({ surface: '01L', hp: 52, speed: 1.7, size: [0.34, 1.6], contactDamage: 4, cost: 2 });
  const v = buildModel(secondGuessing, 'black', true, true);
  expect(['tell', 'armL', 'armR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  expect(v.group.children.filter(m => m instanceof Mesh).length).toBeLessThanOrEqual(6);
});
