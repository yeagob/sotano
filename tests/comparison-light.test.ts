import { expect, it } from 'vitest';
import { Mesh } from 'three';
import comparison from '../src/content/enemies/comparison';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the small one, its mirror and the better copy above it seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const)
    expect(inspect(comparison, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(comparison).toMatchObject({ surface: '01L', hp: 60, speed: 1, size: [0.3, 2], contactDamage: 0, cost: 3 });
  const v = buildModel(comparison, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(5);
});

it('repeats one figure twice, the lower facing up and the upper facing down, with light only in the lower eyes', () => {
  const shapes = (rise: number) => comparison.model
    .filter(p => p.rot && Math.sign(p.rot[0]) === rise).map(p => p.size.join());
  expect(shapes(-1).sort()).toEqual(shapes(1).sort());
  const glowing = comparison.model.filter(p => p.glow);
  expect(glowing).toHaveLength(2);
  for (const p of glowing) expect(p).toMatchObject({ name: 'tell', rot: [expect.closeTo(-0.37), expect.anything(), 0] });
});
