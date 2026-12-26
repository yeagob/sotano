import { expect, it } from 'vitest';
import { Mesh } from 'three';
import notYet from '../src/content/enemies/not-yet';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the unfinished tower, its scaffold and its next brick seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const r = inspect(notYet, tier);
    expect(r, tier).toMatchObject({ clashes: [], loose: [] });
    expect(r.floor).toBeCloseTo(0);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(notYet).toMatchObject({ surface: '01L', hp: 80, speed: 0.7, size: [0.5, 1.6], contactDamage: 4, armor: 0.7 });
  const v = buildModel(notYet, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});
