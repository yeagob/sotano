import { expect, it } from 'vitest';
import def from '../src/content/enemies/paralysis';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/paralysis';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps the anchor, its ropes and the tier marks seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    expect(inspect(def, tier), tier).toMatchObject({ clashes: [], loose: [], floor: 0 });
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 100, speed: 0, size: [0.4, 2.4], contactDamage: 0, cost: 3, minFloor: 6, maxFloor: 9, behaviour: { name: 'anchor-knot' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['tell', 'head'].map(k => view.parts.get(k)?.length)).toEqual([2, 1]);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view)).toEqual({ calls: 4, triangles: 250 });
});

it('stays moored to the ground through its whole pull', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state, pulse] of [[0.2, 'wait', 0], [1.16, 'tell', 0.5], [2, 'recover', 0.08], [3.6, 'wait', 0]] as const) {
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
