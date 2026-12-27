import { expect, it } from 'vitest';
import { Mesh } from 'three';
import pretence from '../src/content/enemies/pretence';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps every part seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++) {
    const { floor, ...rest } = inspect(pretence, tier, { legL: i / 20, legR: -i / 20, armR: i / 33 });
    expect(rest, tier + i).toEqual({ clashes: [], loose: [] });
    expect(floor, tier + i).toBeGreaterThanOrEqual(-1e-6);
  }
});

it('keeps its numbers, both eyes and a small draw', () => {
  expect(pretence).toMatchObject({ surface: '01L', hp: 32, speed: 1.7, size: [0.32, 0.9], contactDamage: 6, cost: 3 });
  const v = buildModel(pretence, 'black', true, true);
  expect(['tell', 'legL', 'legR', 'armR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  expect(v.group.children.filter(m => m instanceof Mesh).length).toBeLessThanOrEqual(6);
});
