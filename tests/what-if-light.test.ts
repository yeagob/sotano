import { expect, it } from 'vitest';
import def from '../src/content/enemies/what-if';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/what-if';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('seats both folds, the lenses and the tier marks without shared planes', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const { clashes, loose, floor } = inspect(def, tier);
    expect({ clashes, loose }, tier).toEqual({ clashes: [], loose: [] });
    expect(floor).toBeGreaterThan(0);
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its phase, both tells and a single rigid batch', () => {
  expect(def).toMatchObject({ hp: 68, speed: 0.9, size: [0.32, 1.4], contactDamage: 4, cost: 3,
    minFloor: 9, maxFloor: 9, behaviour: { name: 'counterfactual-replay' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(view.parts.get('tell')).toHaveLength(2);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view)).toEqual({ calls: 3, triangles: 246 });
});

it('shows both ring warnings, their strike and the return to drift', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state, pulse] of [
    [0, 'drift', 0], [2.265, 'memory', 0.5], [2.74, 'strike', 1], [3, 'drift', 1],
    [4.995, 'prediction', 0.5], [5.47, 'strike', 1],
  ] as const) {
    expect(entry.pose(view, t, true)).toBe(state);
    expect(view.group.scale.x).toBeCloseTo(1 + pulse * 0.35);
    expect(view.group.scale.y).toBeCloseTo(1 + pulse * 0.2);
    expect(lowest(view)).toBeGreaterThan(0);
  }
  paintAllied(view, true);
  expect(entry.pose(view, 2.3, true)).toBe('drift');
  expect(view.group.scale.toArray()).toEqual([1, 1, 1]);
  paintAllied(view, false);
  expect(entry.pose(view, 2.3, true)).toBe('memory');
  expect(entry.pose(view, 2.3, false)).toBe('drift');
  expect(view.group.scale.toArray()).toEqual([1, 1, 1]);
});
