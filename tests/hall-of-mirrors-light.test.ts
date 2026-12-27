import { expect, it } from 'vitest';
import { Mesh } from 'three';
import hallOfMirrors from '../src/content/enemies/hall-of-mirrors';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps every part seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) expect(inspect(hallOfMirrors, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both eyes and a small draw', () => {
  expect(hallOfMirrors).toMatchObject({ surface: '01L', hp: 44, speed: 0, size: [1, 2], contactDamage: 0, cost: 5 });
  const v = buildModel(hallOfMirrors, 'black', true, true);
  expect(['tell'].map(k => v.parts.get(k)?.length)).toEqual([2]);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  expect(v.group.children.filter(m => m instanceof Mesh).length).toBeLessThanOrEqual(6);
});
