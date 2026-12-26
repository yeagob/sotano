import { expect, it } from 'vitest';
import distraction from '../src/content/enemies/distraction';
import { act, calls } from './fixtures/projection-motion';

it('opens its shards on the wind-up, folds them behind the dart and lets them hang in recovery', () => {
  expect(calls(distraction)).toBe(1);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const a = act(distraction, tier, [{ for: 3.4 }, { for: 0.5, state: 'windup' }, { for: 0.8, state: 'dart', pulse: 1 }, { for: 0.7, state: 'recover' }]);
    expect(new Set(a.at(0).map(f => Math.round(f.turn[2] * 10))).size).toBeGreaterThan(4);
    expect(a.last(1).grow.x).toBeGreaterThan(1.3);
    expect(a.last(2).grow.x).toBeLessThan(0.75);
    expect(a.last(2).grow.z).toBeGreaterThan(1.5);
    expect(a.last(3).grow.z).toBeLessThan(1);
    expect(a.floor / 16).toBeGreaterThan(-0.7);
    expect(a.loose).toEqual([]);
    expect(a.motes.length).toBeGreaterThan(1);
    expect(a.peak).toBeLessThanOrEqual(4);
  }
});
