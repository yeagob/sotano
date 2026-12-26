import { expect, it } from 'vitest';
import def from '../src/content/enemies/tribunal';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/tribunal';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps three voices in one robe seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    expect(inspect(def, tier), tier).toMatchObject({ clashes: [], loose: [], floor: 0 });
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 144, speed: 0, size: [1.2, 2.2], contactDamage: 0, cost: 4, minFloor: 6, maxFloor: 9, behaviour: { name: 'three-voices' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['tell'].map(k => view.parts.get(k)?.length)).toEqual([3]);
  expect(view.halos).toHaveLength(3);
  expect(drawn(view)).toEqual({ calls: 4, triangles: 264 });
});

it('stands on its bench while the three voices speak in turn', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state, pulse] of [[0.1, 'wait', 0], [0.5, 'tell', 1], [1, 'volley', 0.6], [1.3, 'volley', 0.9], [2, 'wait', 0]] as const) {
    expect(entry.pose(view, t, true)).toBe(state);
    expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * pulse);
    expect(lowest(view)).toBeCloseTo(0);
  }
});

it('repaints the packed body for a frozen ally and restores the baked colours', () => {
  const view = buildModel(def, 'black', true, true);
  const state = () => JSON.stringify([view.paints.map(p => p.mat.color.getHex()), view.group.children.map(c =>
    'geometry' in c ? (c as import('three').Mesh).geometry.getAttribute('color')?.array : 0)]);
  const original = state();
  paintAllied(view, true);
  const allied = state();
  expect(allied).not.toBe(original);
  paintAllied(view, true, true);
  expect(state()).not.toBe(allied);
  paintAllied(view, false, false);
  expect(state()).toBe(original);
});
