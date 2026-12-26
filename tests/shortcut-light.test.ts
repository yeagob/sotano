import { expect, it } from 'vitest';
import { Mesh } from 'three';
import shortcut from '../src/content/enemies/shortcut';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';
import { calls, film } from './fixtures/moving-solids';
import { tellShortcutRing } from '../src/content/enemies/shortcut-tell';

it('keeps every part seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++) {
    const { floor, ...rest } = inspect(shortcut, tier, { legL: i / 20, legR: -i / 20 });
    expect(rest, tier + i).toEqual({ clashes: [], loose: [] });
    expect(floor, tier + i).toBeGreaterThanOrEqual(-1e-6);
  }
});

it('keeps its numbers, both eyes and a small draw', () => {
  expect(shortcut).toMatchObject({ surface: '01L', hp: 18, speed: 1.8, size: [0.24, 0.4], contactDamage: 0, cost: 2 });
  const v = buildModel(shortcut, 'black', true, true);
  expect(['tell', 'legL', 'legR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  expect(v.group.children.filter(m => m instanceof Mesh).length).toBeLessThanOrEqual(6);
});

it.each(['black', 'yellow', 'red'] as const)('slams its door on the warning and bursts it open on the ring in %s', tier => {
  const { extremes, floor, loose, peak } = film(shortcut, [{ seconds: 1, pulse: 0 }, { seconds: 1.6, pulse: 0.5, cue: () => tellShortcutRing(0) }], tier);
  expect(extremes.leaf!.spin[0]).toBeLessThan(-2.6);
  expect(extremes.leaf!.spin[1]).toBeGreaterThan(0.4);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(5);
  expect(calls(shortcut)).toBeLessThanOrEqual(calls({ ...shortcut, joints: undefined, motion: undefined, model: shortcut.model.map(p => ({ ...p, joint: undefined })) }) + 1);
});
