import { expect, it } from 'vitest';
import def from '../src/content/creatures/drifter';
import { TX } from '../src/enemies/types';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/drifter';
import { perform } from './helpers/being-motion';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'drifter', kind: 'creature', behaviour: { name: 'wander' }, hp: 5, speed: 0.5,
    size: [0.34, 0.12], contactDamage: 0, cost: 99, minFloor: 5, maxFloor: 6, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(7);
  expect(cost.triangles).toBeLessThanOrEqual(222);
  expect([...view.parts.keys()].sort()).toEqual(['tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(4);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('is a thin kite whose bowed tail trails behind it', () => {
  const [sail] = def.model;
  expect(sail.rot).toEqual([0, Math.PI / 4, 0]);
  expect(sail.size[1] / TX).toBe(1);
  const tail = def.model.filter(p => p.pos[2] / TX < -8);
  expect(tail).toHaveLength(4);
  expect(lowest(buildModel(def, 'black', true, true))).toBeGreaterThanOrEqual(0);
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

it('catches a gust with its tail and its wing tips', () => {
  const tail = perform(def, 'tail'), tips = perform(def, 'tips');
  expect(tail.y[0]).toBeLessThan(-0.6);
  expect(tail.y[1]).toBeGreaterThan(0.6);
  expect(tail.x[1]).toBeCloseTo(0.7);
  expect(tips.tall[1]).toBeGreaterThan(2.8);
  expect(tail.attached && tips.attached).toBe(true);
  expect(tail.low).toBeGreaterThanOrEqual(0);
  expect(tail.every).toBeGreaterThan(4);
  expect(tail.peak).toBe(1);
});
