import { expect, it } from 'vitest';
import def from '../src/content/creatures/leafling';
import { pal } from '../src/content/palette';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/leafling';
import { perform } from './helpers/being-motion';
import { drawn, loose, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'leafling', kind: 'creature', responds: 'positive', behaviour: { name: 'wander' }, hp: 3, speed: 0.5,
    size: [0.16, 0.22], contactDamage: 0, cost: 99, minFloor: 1, maxFloor: 5, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(4);
  expect(cost.triangles).toBeLessThanOrEqual(222);
  expect([...view.parts.keys()].sort()).toEqual(['tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(3);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('keeps one single light under a leaf of two seasons', () => {
  const view = buildModel(def, 'black', true, true);
  expect(def.model.filter(p => p.color === pal('living.glow') && p.glow)).toHaveLength(1);
  expect(view.tells).toHaveLength(1);
  for (const token of ['mat.youngleaf.hi', 'mat.dryleaf.hi'] as const) expect(def.model.some(p => p.color === pal(token))).toBe(true);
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

it('tips its leaf back to peek and spills one drop of dew', () => {
  const peek = perform(def, 'leaf');
  expect(peek.x[0]).toBeCloseTo(-0.32);
  expect(peek.x[1]).toBeCloseTo(0);
  expect(peek.attached).toBe(true);
  expect(peek.low).toBeGreaterThanOrEqual(0);
  expect(peek.motes.every(m => m.calm === false)).toBe(true);
  expect(peek.every).toBeGreaterThan(5);
  expect(peek.peak).toBe(1);
});
