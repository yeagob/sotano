import { expect, it } from 'vitest';
import def from '../src/content/creatures/wonder';
import { pal } from '../src/content/palette';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/wonder';
import { perform } from './helpers/being-motion';
import { drawn, loose, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'wonder', kind: 'creature', behaviour: { name: 'flee' }, hp: 3, speed: 1.4,
    size: [0.2, 0.4], contactDamage: 0, cost: 99, minFloor: 99, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(11);
  expect(cost.triangles).toBeLessThanOrEqual(238); // #1279: smiling eye midpoint, no extra eye draw calls
  expect([...view.parts.keys()].sort()).toEqual(['armL', 'armR', 'eyeL', 'eyeR']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(8);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('carries its marks on the beating wings and gives no light', () => {
  const view = buildModel(def, 'black', true, true);
  expect(def.model.filter(p => p.glow).every(p => p.color === pal('ink.void'))).toBe(true);
  expect(view.tells).toHaveLength(0);
  const [left, right] = ['armL', 'armR'].map(name => view.parts.get(name)![0]);
  expect([left.children.length, right.children.length]).toEqual([1, 2]);
  entry.pose(view, 0.2, true);
  expect(left.rotation.x).toBeCloseTo(-right.rotation.x);
  expect(left.rotation.x).not.toBe(0);
  expect([left.rotation.z, right.rotation.z]).toEqual([-0.6, 0.6]);
});

it('keeps its dark eyes under frost and returns to the baked colours', () => {
  const view = buildModel(def, 'black', true, true);
  const state = () => JSON.stringify([view.paints.map(p => p.mat.color.getHex()), view.group.children.map(c =>
    'geometry' in c ? (c as import('three').Mesh).geometry.getAttribute('color')?.array : 0)]);
  const original = state();
  const dark = view.paints.filter(p => !p.frosts).map(p => p.mat.color.getHex());
  paintAllied(view, false, true);
  expect(state()).not.toBe(original);
  expect(view.paints.filter(p => !p.frosts).map(p => p.mat.color.getHex())).toEqual(dark);
  paintAllied(view, false, false);
  expect(state()).toBe(original);
});

it('glides on slow hind wings and flutters them when it flees', () => {
  const calm = perform(def, 'hind', { speed: 0.84 }), scared = perform(def, 'hind', { speed: 1.4 });
  expect(calm.tall.map(n => +n.toFixed(1))).toEqual([0.7, 1.3]);
  expect(scared.tall.map(n => +n.toFixed(1))).toEqual([0.4, 1.6]);
  expect(calm.attached && scared.attached).toBe(true);
  expect(calm.every).toBeGreaterThan(3);
  expect(scared.every).toBeGreaterThan(0.8);
  expect([calm.peak, scared.peak]).toEqual([1, 2]);
});
