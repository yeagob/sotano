import { expect, it } from 'vitest';
import { Mesh } from 'three';
import doubt from '../src/content/enemies/doubt';
import { buildModel } from '../src/entities/enemies';
import { act, calls } from './fixtures/projection-motion';
import { inspect } from './projection-light-check';

it('keeps the hook, the stones and both arms seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -6; i <= 6; i++)
    expect(inspect(doubt, tier, { armL: i / 20, armR: -i / 20 }), tier + i).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both tells, both arms and a small draw', () => {
  expect(doubt).toMatchObject({ surface: '01L', hp: 24, speed: 1.7, size: [0.32, 1.6], contactDamage: 4, cost: 1 });
  const v = buildModel(doubt, 'black', true, true);
  expect(['tell', 'armL', 'armR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(5);
});

it('rocks its question while it decides, drives it forward and drops one stone per hesitation', () => {
  expect(calls(doubt)).toBe(1);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const a = act(doubt, tier, [{ for: 0.5 }, { for: 0.44, state: 'flinch' }, { for: 0.72, state: 'decide' }, { for: 0.6, state: 'commit' }, { for: 0.85, state: 'recover' }, { for: 1 }]);
    expect(a.last(0).turn).toEqual([0, 0, 0]);
    const lean = a.at(2).map(f => f.turn[2]);
    expect(Math.max(...lean) - Math.min(...lean)).toBeGreaterThan(0.1);
    expect(a.last(2).turn[0]).toBeLessThan(-0.15);
    expect(a.last(3).turn[0]).toBeGreaterThan(0.3);
    expect(a.last(4).turn[2]).toBeGreaterThan(0.1);
    expect(a.floor).toBeGreaterThanOrEqual(-0.001);
    expect(a.loose).toEqual([]);
    expect(a.motes).toHaveLength(1);
  }
});
