import { expect, it } from 'vitest';
import def from '../src/content/enemies/undertow';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/undertow';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps the bath, the spill, both arms and the tier marks seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    for (let i = -4; i <= 4; i++)
      expect(inspect(def, tier, { armL: i / 4 * 0.4, armR: -i / 4 * 0.4 }), tier + i).toMatchObject({ clashes: [], loose: [] });
    expect(inspect(def, tier).floor).toBe(0);
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 28, speed: 0.7, size: [0.5, 0.6], contactDamage: 4, cost: 2, minFloor: 3, maxFloor: 4, elements: { water: { path: 'dwell', speed: 1.5 } }, behaviour: { name: 'undertow-corridor' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['tell', 'armL', 'armR'].map(k => view.parts.get(k)?.length)).toEqual([2, 1, 1]);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view)).toEqual({ calls: 5, triangles: 246 });
});

it('stands on its feet through the surge and splashes with both arms', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state, pulse] of [[0.2, 'wade', 0], [1.375, 'tell', 0.5], [2.5, 'recover', 0.08], [3.8, 'wade', 0]] as const) {
    expect(entry.pose(view, t, true)).toBe(state);
    expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * pulse);
    expect(lowest(view)).toBeCloseTo(0);
  }
  entry.pose(view, 0.2, true);
  const [left, right] = ['armL', 'armR'].map(k => view.parts.get(k)![0].rotation.x);
  expect(left).not.toBe(0);
  expect(left).toBeCloseTo(-right);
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
