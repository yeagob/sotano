import { expect, it } from 'vitest';
import { Mesh } from 'three';
import rumination from '../src/content/enemies/rumination';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps every part seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) expect(inspect(rumination, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both eyes and a small draw', () => {
  expect(rumination).toMatchObject({ surface: '01L', hp: 32, speed: 0.9, size: [0.3, 0.5], contactDamage: 4, cost: 2 });
  const v = buildModel(rumination, 'black', true, true);
  expect(['tell'].map(k => v.parts.get(k)?.length)).toEqual([2]);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  expect(v.group.children.filter(m => m instanceof Mesh).length).toBeLessThanOrEqual(6);
});
