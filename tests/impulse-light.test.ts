import { expect, it } from 'vitest';
import { Mesh } from 'three';
import impulse from '../src/content/enemies/impulse';
import { buildModel } from '../src/entities/enemies';
import { act, calls } from './fixtures/projection-motion';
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

it('holds its bolt back, fires the coil at the leap and rocks as it lands', () => {
  expect(calls(impulse)).toBe(2);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const beats = [{ for: 0.4 }, { for: 0.6, state: 'marked', ramp: true }, { for: 0.25, state: 'air' }, { for: 0.55, state: 'air' }, { for: 1.2 }];
    const coil = act(impulse, tier, beats), bolt = act(impulse, tier, beats, 4, 'bolt');
    expect(bolt.last(1).turn[0]).toBeLessThan(-0.7);
    expect(coil.last(2).grow.y).toBeGreaterThan(1.9);
    expect(coil.last(3).grow.y).toBeLessThan(1.05);
    expect(bolt.last(4).turn[0]).toBeCloseTo(0, 1);
    expect(coil.loose).toEqual([]);
    expect(coil.motes).toHaveLength(2);
    expect(act(impulse, tier, beats.slice(0, 2)).floor).toBeGreaterThanOrEqual(-0.001);
  }
});
