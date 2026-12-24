import { expect, it } from 'vitest';
import { Mesh } from 'three';
import impulse from '../src/content/enemies/impulse';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the spring, the bolt and both legs seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++)
    expect(inspect(impulse, tier, { legL: i / 20, legR: -i / 20 }), tier + i).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both tells, both legs and a small draw', () => {
  expect(impulse).toMatchObject({ surface: '01L', hp: 16, speed: 1.4, size: [0.22, 0.6], contactDamage: 3, cost: 1, climber: true });
  const v = buildModel(impulse, 'black', true, true);
  expect(['tell', 'legL', 'legR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(5);
});
