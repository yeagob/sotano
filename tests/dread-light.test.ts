import { expect, it } from 'vitest';
import { Mesh } from 'three';
import dread from '../src/content/enemies/dread';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the sword hung from its own tail and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const r = inspect(dread, tier);
    expect(r, tier).toMatchObject({ clashes: [], loose: [] });
    expect(r.floor).toBeCloseTo(0);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(dread).toMatchObject({ surface: '01L', hp: 80, speed: 0, size: [0.5, 0.5], contactDamage: 0, cost: 3 });
  const v = buildModel(dread, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});
