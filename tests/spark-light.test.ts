import { expect, it } from 'vitest';
import { Mesh } from 'three';
import spark from '../src/content/enemies/spark';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the arched back, the bristles and the bolt tail seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const r = inspect(spark, tier);
    expect(r, tier).toMatchObject({ clashes: [], loose: [] });
    expect(r.floor).toBeCloseTo(0);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(spark).toMatchObject({ surface: '01L', hp: 24, speed: 1.5, size: [0.2, 0.5], contactDamage: 2, cost: 2 });
  const v = buildModel(spark, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});
