import { expect, it } from 'vitest';
import def from '../src/content/creatures/mossling';
import { TX } from '../src/enemies/types';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/mossling';
import { perform } from './helpers/being-motion';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'mossling', kind: 'creature', responds: 'positive', behaviour: { name: 'wander' }, hp: 6, speed: 0.35,
    size: [0.22, 0.3], contactDamage: 0, cost: 99, minFloor: 0, maxFloor: 0, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(7);
  expect(cost.triangles).toBeLessThanOrEqual(240); // #1279: smiling eye midpoint, no extra eye draw calls
  expect([...view.parts.keys()].sort()).toEqual(['tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(5);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('sleeps lopsided, breathes at rest', () => {
  const view = buildModel(def, 'black', true, true);
  expect(def.model.filter(p => p.name === 'tell').map(p => p.size[1] / TX)).toEqual([0.5, 0.75]);
  expect(entry.pose(view, 0, true)).toBe('rest');
  for (let t = 0; t < 3; t += 0.1) {
    entry.pose(view, t, true);
    expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * (0.4 + 0.35 * Math.sin(t * 4)));
    expect(lowest(view)).toBeCloseTo(0);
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

it('snores: the cap rises with the breath, never sinks, and one spore leaves its tassel', () => {
  const sleep = perform(def, 'cap');
  expect(sleep.z[1]).toBeCloseTo(0.42);
  expect(sleep.z[0]).toBeCloseTo(0);
  expect(sleep.attached).toBe(true);
  expect(sleep.low).toBeGreaterThan(-0.001);
  expect(sleep.every).toBeGreaterThan(4);
  expect(sleep.peak).toBe(1);
});

it('snores deeper while it rests beside the player', () => {
  const rest = perform(def, 'cap', { state: 'rest' });
  expect(rest.z[1]).toBeCloseTo(0.62, 1);
  expect(rest.attached).toBe(true);
  expect(rest.every).toBeGreaterThan(2.2);
  expect(rest.peak).toBe(2);
});
