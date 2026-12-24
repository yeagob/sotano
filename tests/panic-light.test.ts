import { expect, it } from 'vitest';
import { Mesh } from 'three';
import panic from '../src/content/enemies/panic';
import { buildModel } from '../src/entities/enemies';
import { act, calls } from './fixtures/projection-motion';
import { inspect } from './projection-light-check';

it('keeps the split shell, the stitches and the legs seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++)
    expect(inspect(panic, tier, { legL: i / 20, legR: -i / 20 }), tier + i).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both eyes, the captive light and a small draw', () => {
  expect(panic).toMatchObject({ surface: '01L', hp: 14, speed: 2.4, size: [0.38, 0.9], contactDamage: 0, cost: 2 });
  const v = buildModel(panic, 'black', true, true);
  expect(['eye', 'core', 'legL', 'legR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(6);
});

it('comes apart at the seam in three steps, a stitch at a time, and closes when calmed', () => {
  expect(calls(panic)).toBe(1);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const a = act(panic, tier, [{ for: 0.4 }, ...[1, 2, 3].map(i => ({ for: 0.3, state: 'swell', pulse: i / 3 })), { for: 1, state: 'calm', pulse: 0.05 }]);
    const open = [0, 1, 2, 3, 4].map(i => a.last(i).at.x - 3.5);
    expect(open[0]).toBeCloseTo(0);
    expect(open[1]).toBeGreaterThan(0.5);
    expect(open[2]).toBeGreaterThan(open[1]! + 0.5);
    expect(open[3]).toBeGreaterThan(open[2]! + 0.5);
    expect(open[4]).toBeCloseTo(0);
    expect(a.floor).toBeGreaterThanOrEqual(-0.001);
    expect(a.loose).toEqual([]);
    expect(a.motes).toHaveLength(3);
  }
});
