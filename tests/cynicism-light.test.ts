import { expect, it } from 'vitest';
import { Mesh } from 'three';
import cynicism from '../src/content/enemies/cynicism';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';
import { calls, film } from './fixtures/moving-solids';

it('keeps the snuffer on the candle and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const r = inspect(cynicism, tier);
    expect(r, tier).toMatchObject({ clashes: [], loose: [] });
    expect(r.floor).toBeCloseTo(0);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(cynicism).toMatchObject({ surface: '01L', hp: 52, speed: 0.9, size: [0.3, 1.2], contactDamage: 0, cost: 3 });
  const v = buildModel(cynicism, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});

it.each(['black', 'yellow', 'red'] as const)('tips its snuffer before the field and presses it down in %s', tier => {
  const { extremes, floor, loose, peak } = film(cynicism, [{ seconds: 1, pulse: 0 }, { seconds: 0.7, pulse: 0, to: 1 }, { seconds: 1.4, pulse: 0.08 }], tier);
  expect(extremes.snuffer!.turn[1]).toBeGreaterThan(0.55);
  expect(extremes.snuffer!.y[0]).toBeLessThan(15.5);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(5);
  expect(calls(cynicism)).toBeLessThanOrEqual(calls({ ...cynicism, joints: undefined, motion: undefined, model: cynicism.model.map(p => ({ ...p, joint: undefined })) }) + 1);
});
