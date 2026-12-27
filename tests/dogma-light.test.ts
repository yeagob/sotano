import { expect, it } from 'vitest';
import { Mesh } from 'three';
import dogma from '../src/content/enemies/dogma';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the raised stone finger, its ring and the moss seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const r = inspect(dogma, tier);
    expect(r, tier).toMatchObject({ clashes: [], loose: [] });
    expect(r.floor).toBeCloseTo(0);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(dogma).toMatchObject({ surface: '01L', hp: 120, speed: 0, size: [0.8, 2.6], contactDamage: 0, armor: 0.2 });
  const v = buildModel(dogma, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});
