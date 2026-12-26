import { expect, it } from 'vitest';
import def from '../src/content/enemies/noise';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/noise';
import { drawn, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps the wings, the plug and the aerials seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    for (let i = -4; i <= 4; i++)
      expect(inspect(def, tier, { armL: i / 4 * 0.3, armR: -i / 4 * 0.3 }), tier + i).toMatchObject({ clashes: [], loose: [] });
    expect(inspect(def, tier).floor).toBe(-1);
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 8, speed: 2.4, size: [0.2, 0.2], contactDamage: 2, cost: 3, minFloor: 4, maxFloor: 9, behaviour: { name: 'one-buzz' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['tell', 'armL', 'armR'].map(k => view.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view)).toEqual({ calls: 5, triangles: 202 });
});

it('flickers twice, darts and rocks both wing bars', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state, pulse] of [[0.2, 'flit', 0], [0.92, 'tell', 1], [1.5, 'dart', 1], [2.5, 'recover', 0.08]] as const) {
    expect(entry.pose(view, t, true)).toBe(state);
    expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * pulse);
  }
  entry.pose(view, 0.2, true);
  const [left, right] = ['armL', 'armR'].map(k => view.parts.get(k)![0].rotation.x);
  expect(left).not.toBe(0);
  expect(left).toBeCloseTo(-right);
});

it('restores its hostile colours after an alliance and a frost', () => {
  const view = buildModel(def, 'black', true, true);
  const colours = () => view.paints.map(p => p.mat.color.getHex());
  const original = colours();
  paintAllied(view, true);
  expect(colours()).not.toEqual(original);
  paintAllied(view, false, true);
  paintAllied(view, false, false);
  expect(colours()).toEqual(original);
});
