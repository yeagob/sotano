import { expect, it } from 'vitest';
import { Mesh } from 'three';
import spark from '../src/content/enemies/spark';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';
import { calls, film } from './fixtures/moving-solids';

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

it.each(['black', 'yellow', 'red'] as const)('stands its bristles and tail before the lane and drops them on the snap in %s', tier => {
  const { extremes, floor, loose, peak } = film(spark, [{ seconds: 1, pulse: 0 }, { seconds: 0.36, pulse: 0, to: 1 }, { seconds: 1, pulse: 0.08 }], tier);
  expect(extremes.static!.tall[0]).toBeLessThan(0.65);
  expect(extremes.static!.tall[1]).toBeGreaterThan(1.5);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(5);
  expect(calls(spark)).toBeLessThanOrEqual(calls({ ...spark, joints: undefined, motion: undefined, model: spark.model.map(p => ({ ...p, joint: undefined })) }) + 1);
});
