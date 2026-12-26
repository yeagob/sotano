import { expect, it } from 'vitest';
import def from '../src/content/creatures/rootling';
import { TX } from '../src/enemies/types';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/rootling';
import { perform } from './helpers/being-motion';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'rootling', kind: 'creature', behaviour: { name: 'wander' }, hp: 4, speed: 0.9,
    size: [0.16, 0.3], contactDamage: 0, cost: 99, minFloor: 0, maxFloor: 0, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(8);
  expect(cost.triangles).toBeLessThanOrEqual(230); // #1279: smiling eye midpoint, no extra eye draw calls
  expect([...view.parts.keys()].sort()).toEqual(['legL', 'legR', 'tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(6);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('peers with one big eye and keeps its steps on the floor', () => {
  const view = buildModel(def, 'black', true, true);
  const eyes = def.model.filter(p => p.name === 'tell');
  expect(eyes[0].size[0]).toBeGreaterThan(eyes[1].size[0]);
  for (let t = 0; t < 3; t += 0.02) {
    entry.pose(view, t);
    expect(lowest(view)).toBeGreaterThanOrEqual(0);
    expect(lowest(view)).toBeLessThan(0.2 * TX);
  }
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

it('sniffs three times to each side and blows out one crumb of earth', () => {
  const search = perform(def, 'scent');
  expect(search.x[0]).toBeLessThan(-0.2);
  expect(search.x[1]).toBeCloseTo(0);
  expect([search.y[0], search.y[1]].map(n => +n.toFixed(2))).toEqual([-0.5, 0.5]);
  expect(search.attached).toBe(true);
  expect(search.low).toBeGreaterThanOrEqual(0);
  expect(search.motes.every(m => m.calm === false)).toBe(true);
  expect(search.every).toBeGreaterThan(4);
  expect(search.peak).toBe(1);
});
