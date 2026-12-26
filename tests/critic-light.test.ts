import { expect, it } from 'vitest';
import critic from '../src/content/enemies/critic';
import entry from '../tools/creature-viewer/entries/enemies/critic';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { act, calls } from './fixtures/projection-motion';
import { inspect } from './projection-light-check';
import { tierModel } from '../src/enemies/tiers';

it('keeps pages, pen, mask and tier marks seated without overlapping planes', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const report = inspect(critic, tier);
    expect(report, tier).toEqual({ clashes: [], loose: [], floor: 0 });
    expect(shimmers({ ...critic, model: tierModel(critic, tier) })).toEqual([]);
  }
});

it('preserves the lectern, both eyes, the glowing nib and the ground through the verdict', () => {
  expect(critic).toMatchObject({ surface: '01L', hp: 18, speed: 1.5, size: [0.28, 1.9], contactDamage: 4, cost: 2 });
  const v = buildModel(critic, 'black', true, true);
  expect(['tell', 'head', 'point'].map(k => v.parts.get(k)?.length)).toEqual([3, 1, 1]);
  expect(v.halos).toHaveLength(3);
  expect(drawn(v)).toEqual({ calls: 7, triangles: 266 });
  for (const [t, state, pulse] of [
    [0, 'orbit', 0], [0.41, 'tell', 0.5], [0.72, 'tell', 1], [0.74, 'recover', 0.08], [2.8, 'orbit', 0.08],
  ] as const) {
    expect(entry.pose(v, t, true)).toMatchObject({ state });
    expect(v.group.scale.x).toBeCloseTo(1 + 0.35 * pulse);
    expect(v.group.scale.y).toBeCloseTo(1 + 0.2 * pulse);
    expect(lowest(v)).toBeCloseTo(0);
  }
  expect(entry.pose(v, 1.6, false)).toMatchObject({ state: 'orbit' });
  expect(v.group.scale.toArray()).toEqual([1, 1, 1]);
});

it('switches to the allied ranged cycle and restores both lights and the nib after relapse', () => {
  const v = buildModel(critic, 'black', true, true);
  const colors = () => v.paints.map(p => p.mat.color.getHex());
  const original = colors();
  paintAllied(v, true);
  expect(colors()).not.toEqual(original);
  expect(entry.pose(v, 0.3, true)).toMatchObject({ state: 'windup' });
  expect(v.group.scale.y).toBeCloseTo(1.1);
  expect(entry.pose(v, 0.61, true)).toMatchObject({ state: 'strafe' });
  expect(v.group.scale.y).toBe(1);
  paintAllied(v, false, true);
  expect(colors()).not.toEqual(original);
  paintAllied(v, false, false);
  expect(colors()).toEqual(original);
  expect(entry.pose(v, 0.3, true)).toMatchObject({ state: 'tell' });
});

it('raises the quill through the tell, slashes on the shot and then takes notes', () => {
  expect(calls(critic)).toBe(1);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const a = act(critic, tier, [{ for: 0.5 }, { for: 0.62, ramp: true }, { for: 0.3, pulse: 0.08 }, { for: 1.4, pulse: 0.08 }, { for: 0.8 }]);
    expect(a.last(0).turn[2]).toBeCloseTo(0);
    expect(a.last(1).turn[2]).toBeGreaterThan(0.6);
    expect(a.last(2).turn[2]).toBeLessThan(-0.6);
    expect(a.last(4).turn[2]).toBeCloseTo(0, 1);
    expect(a.floor).toBeGreaterThanOrEqual(-0.001);
    expect(a.loose).toEqual([]);
    expect(a.motes).toHaveLength(1);
  }
});
