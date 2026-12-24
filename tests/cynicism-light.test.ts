import { expect, it } from 'vitest';
import { Mesh } from 'three';
import cynicism from '../src/content/enemies/cynicism';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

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
