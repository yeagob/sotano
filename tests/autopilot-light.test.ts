import { expect, it } from 'vitest';
import { Mesh } from 'three';
import autopilot from '../src/content/enemies/autopilot';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps every joint seated, every plane clear and both boots above the floor through the stride', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++) {
    const { clashes, loose, floor } = inspect(autopilot, tier, { legL: i / 20, legR: -i / 20 });
    expect(clashes, tier + i).toEqual([]);
    expect(loose, tier + i).toEqual([]);
    expect(floor).toBeGreaterThanOrEqual(0);
    if (!i) expect(floor).toBeLessThanOrEqual(0.5);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(autopilot).toMatchObject({ surface: '01L', hp: 20, speed: 0.8, size: [0.34, 1.2], contactDamage: 4, cost: 2 });
  const v = buildModel(autopilot, 'black', true, true);
  expect(['tell', 'legL', 'legR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(5);
});
