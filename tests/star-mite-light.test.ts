import { expect, it } from 'vitest';
import def from '../src/content/creatures/star-mite';
import { pal } from '../src/content/palette';
import { TX } from '../src/enemies/types';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/star-mite';
import { perform } from './helpers/being-motion';
import { drawn, loose, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'star-mite', kind: 'creature', responds: 'positive', behaviour: { name: 'wander' }, hp: 2, speed: 0.7,
    size: [0.12, 0.16], contactDamage: 0, cost: 99, minFloor: 1, maxFloor: 5, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(8);
  expect(cost.triangles).toBeLessThanOrEqual(222);
  expect([...view.parts.keys()].sort()).toEqual(['tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(4);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('keeps three stars, two joined threads and one still open', () => {
  const view = buildModel(def, 'black', true, true);
  expect(view.tells).toHaveLength(3);
  const threads = def.model.filter(p => p.color === pal('living.glow') && !p.glow);
  expect(threads).toHaveLength(3);
  expect(threads.filter(p => Math.max(...p.size) < 2 * TX)).toHaveLength(1);
  expect(entry.pose(view, 1)).toBe('wander');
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

it('wheels its constellation one whole turn and lands where it began', () => {
  const wheel = perform(def, 'stars');
  expect(wheel.y[0]).toBeCloseTo(0);
  expect(wheel.y[1]).toBeCloseTo(Math.PI * 2);
  expect(wheel.attached).toBe(true);
  expect(wheel.low).toBeGreaterThanOrEqual(0);
  expect(wheel.every).toBeGreaterThanOrEqual(5);
  expect(wheel.peak).toBe(1);
});
