import { expect, it } from 'vitest';
import { Mesh } from 'three';
import avoidance from '../src/content/enemies/avoidance';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the shell seated, every plane clear and its base on the floor', () => {
  for (const tier of ['black', 'yellow', 'red'] as const)
    expect(inspect(avoidance, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(avoidance).toMatchObject({ surface: '01L', hp: 20, speed: 2.5, size: [0.42, 0.42], contactDamage: 0, cost: 2 });
  const v = buildModel(avoidance, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});
