import { expect, it } from 'vitest';
import { Mesh } from 'three';
import alarm from '../src/content/enemies/alarm';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the bell, the mallet, the horn and the legs seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++) {
    const { floor, ...rest } = inspect(alarm, tier, { legL: i / 20, legR: -i / 20 });
    expect(rest, tier + i).toEqual({ clashes: [], loose: [] });
    expect(floor, tier + i).toBeGreaterThanOrEqual(-1e-6);
  }
});

it('keeps its numbers, both eyes, the captive light and a small draw', () => {
  expect(alarm).toMatchObject({ surface: '01L', hp: 28, speed: 2.4, size: [0.38, 0.9], contactDamage: 0, cost: 2 });
  const v = buildModel(alarm, 'black', true, true);
  expect(['tell', 'core', 'legL', 'legR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(6);
});
