import { expect, it } from 'vitest';
import { Mesh } from 'three';
import avoidance from '../src/content/enemies/avoidance';
import { buildModel } from '../src/entities/enemies';
import { act, calls } from './fixtures/projection-motion';
import { inspect } from './projection-light-check';

it('keeps the shell seated, every plane clear and its base on the floor', () => {
  for (const tier of ['black', 'yellow', 'red'] as const)
    expect(inspect(avoidance, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(avoidance).toMatchObject({ surface: '01L', hp: 20, speed: 2.5, size: [0.42, 0.42], contactDamage: 0, cost: 2 });
  const v = buildModel(avoidance, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(3);
});

it('lifts its lid to aim, slams it on the shot and slowly peeks again', () => {
  expect(calls(avoidance)).toBe(1);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const a = act(avoidance, tier, [{ for: 0.55, state: 'emerge', pulse: 0.2 }, { for: 0.3, state: 'aim' }, { for: 0.25, state: 'peek', pulse: 0.5 }, { for: 2.4, state: 'peek', pulse: 0.5 }], 2);
    expect(a.last(0).turn[0]).toBeGreaterThan(0.1);
    expect(a.last(1).turn[0]).toBeLessThan(-0.3);
    expect(a.last(2).turn[0]).toBeGreaterThan(0.1);
    expect(a.last(3).turn[0]).toBeCloseTo(0, 2);
    expect(a.floor).toBeGreaterThanOrEqual(-0.001);
    expect(a.loose).toEqual([]);
    expect(a.motes).toHaveLength(2);
  }
});
