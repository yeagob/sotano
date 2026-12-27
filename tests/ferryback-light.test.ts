import { expect, it } from 'vitest';
import def from '../src/content/creatures/ferryback';
import { pal } from '../src/content/palette';
import { TX, type ModelPart } from '../src/enemies/types';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/ferryback';
import { perform } from './helpers/being-motion';
import { drawn, loose, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'ferryback', kind: 'creature', behaviour: { name: 'wander' }, hp: 14, speed: 0.6, elements: { water: { path: 'dwell', speed: 1 } },
    size: [0.42, 0.2], contactDamage: 0, cost: 99, minFloor: 3, maxFloor: 4, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(8);
  expect(cost.triangles).toBeLessThanOrEqual(240); // #1279: smiling eye midpoint, no extra eye draw calls
  expect([...view.parts.keys()].sort()).toEqual(['armL', 'armR', 'tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(4);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('keeps a level deck at the original height, clear of the lantern, and paddles', () => {
  const planks = def.model.filter(p => p.color === pal('mat.bough.hi') || p.color === pal('mat.bough.base'));
  const top = (p: ModelPart) => (p.pos[1] + p.size[1] / 2) / TX;
  expect(planks.map(top)).toEqual([8, 8]);
  for (const p of def.model.filter(p => top(p) > 8)) expect((p.pos[2] + p.size[2] / 2) / TX).toBeLessThanOrEqual(-3.75);
  const view = buildModel(def, 'black', true, true);
  const [left, right] = ['armL', 'armR'].map(name => view.parts.get(name)![0]);
  entry.pose(view, 0.2);
  expect(left.rotation.x).toBeCloseTo(-right.rotation.x);
  expect(left.rotation.x).not.toBe(0);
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

it('waves its lantern clear of the still deck and leaves a wake only when it moves', () => {
  const wood = [pal('mat.bough.hi'), pal('mat.bough.base')];
  expect(def.model.filter(p => wood.includes(p.color)).every(p => !p.joint)).toBe(true);
  const call = perform(def, 'lamp', { speed: 0.36 });
  expect(call.z[1]).toBeGreaterThan(0.4);
  expect(call.z[0]).toBeLessThan(-0.35);
  expect([...call.x, ...call.y]).toEqual([0, 0, 0, 0]);
  expect(call.attached).toBe(true);
  expect(call.low).toBeGreaterThanOrEqual(0);
  expect(call.every).toBeGreaterThan(2.7);
  expect(call.peak).toBe(1);
  expect(perform(def, 'lamp').motes).toHaveLength(0);
});
