import { expect, it } from 'vitest';
import { Mesh } from 'three';
import shoulds from '../src/content/enemies/shoulds';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the metronome held in its wall bracket and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const r = inspect(shoulds, tier);
    expect(r, tier).toMatchObject({ clashes: [], loose: [] });
    expect(r.floor).toBeCloseTo(0);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(shoulds).toMatchObject({ surface: '01L', hp: 32, speed: 0, size: [0.3, 0.4], contactDamage: 0, cost: 2 });
  const v = buildModel(shoulds, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});
