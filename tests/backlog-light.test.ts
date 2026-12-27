import { expect, it } from 'vitest';
import def from '../src/content/enemies/backlog';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/backlog';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps the jar, its hoard, both arms and the tier marks seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    for (let i = -4; i <= 4; i++)
      expect(inspect(def, tier, { armL: i / 4 * 0.3, armR: -i / 4 * 0.3 }), tier + i).toMatchObject({ clashes: [], loose: [] });
    expect(inspect(def, tier).floor).toBe(0);
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 120, speed: 0.5, size: [0.5, 1.6], contactDamage: 4, cost: 4, minFloor: 5, maxFloor: 9, behaviour: { name: 'two-crates' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['tell', 'armL', 'armR'].map(k => view.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view)).toEqual({ calls: 5, triangles: 240 });
});

it('stands on its foot through both throws and swings its arms as it walks', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state, pulse] of [[0.2, 'walk', 0], [3.03, 'tell', 0.5], [3.97 - 0.38, 'second', 0.5]] as const) {
    expect(entry.pose(view, t, true)).toBe(state);
    expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * pulse);
    expect(lowest(view)).toBeCloseTo(0);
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
