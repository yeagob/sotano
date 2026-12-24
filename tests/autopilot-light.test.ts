import { expect, it } from 'vitest';
import { Mesh } from 'three';
import autopilot from '../src/content/enemies/autopilot';
import { buildModel } from '../src/entities/enemies';
import { act, calls } from './fixtures/projection-motion';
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

it('winds its own key back in the warning and lets it run in the charge', () => {
  expect(calls(autopilot)).toBe(1);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const a = act(autopilot, tier, [{ for: 0.5 }, { for: 0.31, pulse: 0.5 }, { for: 0.31, pulse: 0.95 }, { for: 0.83, pulse: 1, speed: 4.2 }, { for: 1, pulse: 0.12 }]);
    expect(a.last(0).turn[2]).toBeCloseTo(0);
    expect(a.last(2).turn[2]).toBeLessThan(-2.5);
    expect(a.last(3).turn[2] - a.last(2).turn[2]).toBeGreaterThan(8);
    expect(Math.abs(Math.sin(a.last(4).turn[2]))).toBeLessThan(0.02);
    expect(a.floor).toBeGreaterThanOrEqual(0);
    expect(a.loose).toEqual([]);
    expect(a.peak).toBeGreaterThan(0);
    expect(a.peak).toBeLessThanOrEqual(3);
  }
});
