import { expect, it } from 'vitest';
import def from '../src/content/enemies/resentment';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/resentment';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps the layers, the nails and the tier marks seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    expect(inspect(def, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 28, speed: 0.8, size: [0.38, 0.9], contactDamage: 4, cost: 2, minFloor: 3, maxFloor: 4, behaviour: { name: 'grudge-trail' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['tell', 'head'].map(k => view.parts.get(k)?.length)).toEqual([2, 1]);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view)).toEqual({ calls: 4, triangles: 210 });
});

it('broods, grows by the grudge up to its limit and never leaves the floor', () => {
  const view = buildModel(def, 'black', true, true);
  expect(entry.pose(view, 0, true)).toBe('walk');
  const small = view.group.scale.x;
  expect(entry.pose(view, 2.65, true)).toBe('brood');
  expect(view.group.scale.x).toBeCloseTo(1.175);
  entry.pose(view, 12, true);
  expect(view.group.scale.x / small).toBeCloseTo(1.35);
  expect(lowest(view)).toBeCloseTo(0);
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
