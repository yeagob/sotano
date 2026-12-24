import { expect, it } from 'vitest';
import { Mesh } from 'three';
import craving from '../src/content/enemies/craving';
import { buildModel } from '../src/entities/enemies';
import { act, calls } from './fixtures/projection-motion';
import { inspect } from './projection-light-check';

it('keeps the cup, the teeth and both reaching arms seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -6; i <= 6; i++) {
    const { clashes, loose, floor } = inspect(craving, tier, { armL: i / 20, armR: -i / 20 });
    expect(clashes, tier + i).toEqual([]);
    expect(loose, tier + i).toEqual([]);
    expect(floor).toBeGreaterThanOrEqual(-0.5);
  }
});

it('keeps its numbers, both tells, both arms and a small draw', () => {
  expect(craving).toMatchObject({ surface: '01L', hp: 18, speed: 1.2, size: [0.3, 1.1], contactDamage: 3, cost: 2 });
  const v = buildModel(craving, 'black', true, true);
  expect(['tell', 'armL', 'armR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(v.halos).toHaveLength(2);
  let draws = 0;
  v.group.traverse(m => { if (m instanceof Mesh) draws++; });
  expect(draws).toBe(7);
});

it('gapes with each swell of the pull and snaps shut on nothing', () => {
  expect(calls(craving)).toBe(1);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const breath = Array.from({ length: 126 }, (_, i) => ({ for: 1 / 60, pulse: 0.2 + 0.2 * Math.sin(i / 20) }));
    const a = act(craving, tier, [{ for: 0.5 }, ...breath, ...breath]);
    expect(a.last(0).turn[0]).toBeCloseTo(0);
    expect(a.last(1 + 126 + 31).turn[0]).toBeGreaterThan(0.6);
    expect(a.last(1 + 126 + 60).turn[0]).toBeLessThan(0.02);
    expect(a.floor).toBeGreaterThanOrEqual(-0.001);
    expect(a.loose).toEqual([]);
    expect(a.motes).toEqual([]);
  }
});
