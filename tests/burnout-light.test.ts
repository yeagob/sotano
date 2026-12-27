import { expect, it } from 'vitest';
import def from '../src/content/enemies/burnout';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/burnout';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps the candle, both flames, every limb and the tier marks seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    for (let i = -4; i <= 4; i++) {
      const walk = i / 4 * 0.5;
      expect(inspect(def, tier, { legL: walk, legR: -walk, armL: -0.6 * walk, armR: 0.6 * walk }), tier + i).toMatchObject({ clashes: [], loose: [] });
    }
    expect(inspect(def, tier).floor).toBe(0);
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 52, speed: 1.2, size: [0.3, 0.9], contactDamage: 4, cost: 3, minFloor: 7, maxFloor: 8, elements: { fire: { path: 'cross', harm: 0, speed: 1 }, lava: { path: 'avoid' } }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['tell', 'legL', 'legR', 'armL', 'armR'].map(k => view.parts.get(k)?.length)).toEqual([2, 1, 1, 1, 1]);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view)).toEqual({ calls: 9, triangles: 224 });
});

it('carries both flames through the walk, the leap and the rest', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state, pulse] of [[0.2, 'walk', 0], [1.075, 'tell', 0.5], [1.85, 'dash', 1], [3, 'rest', 0]] as const) {
    expect(entry.pose(view, t, true)).toBe(state);
    expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * pulse);
    expect(lowest(view)).toBeGreaterThan(-0.001);
  }
  entry.pose(view, 1.85, true);
  expect(view.group.position.y).toBeGreaterThan(1);
  entry.pose(view, 0.2, true);
  expect(view.group.position.y).toBe(0);
  const [left, right] = ['armL', 'armR'].map(k => view.parts.get(k)![0]);
  expect(left.rotation.x).toBeCloseTo(-right.rotation.x);
  expect([left, right].map(arm => arm.children.length)).toEqual([1, 1]);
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
