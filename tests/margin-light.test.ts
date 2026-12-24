import { expect, it } from 'vitest';
import def from '../src/content/enemies/margin';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/margin';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps the folds, the paper strip and the notes seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    expect(inspect(def, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 56, speed: 0, size: [0.3, 1.9], contactDamage: 0, cost: 2, minFloor: 3, maxFloor: 6, behaviour: { name: 'margin-note' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['tell'].map(k => view.parts.get(k)?.length)).toEqual([1]);
  expect(view.halos).toHaveLength(1);
  expect(drawn(view)).toEqual({ calls: 3, triangles: 250 });
});

it('stands on the floor through the mark, the shot and the wait', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state, pulse] of [[0, 'wait', 0], [1.075, 'tell', 0.5], [2, 'recover', 0.08], [3.8, 'wait', 0]] as const) {
    expect(entry.pose(view, t, true)).toBe(state);
    expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * pulse);
    expect(lowest(view)).toBeCloseTo(0);
  }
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
