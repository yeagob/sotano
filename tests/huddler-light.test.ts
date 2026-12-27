import { expect, it } from 'vitest';
import def from '../src/content/creatures/huddler';
import { pal } from '../src/content/palette';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/huddler';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'huddler', kind: 'creature', behaviour: { name: 'wander' }, responds: 'positive', hp: 4, speed: 0.7, elements: { water: { path: 'cross', speed: 0.9 } },
    size: [0.2, 0.22], contactDamage: 0, cost: 99, minFloor: 9, maxFloor: 9, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(7);
  expect(cost.triangles).toBeLessThanOrEqual(222);
  expect([...view.parts.keys()].sort()).toEqual(['legL', 'legR', 'tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(4);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('walks without cutting the floor and holds its scarf out to one side', () => {
  const scarf = def.model.filter(p => p.color === pal('living.hi') || (p.color === pal('living.glow') && !p.glow));
  expect(scarf).toHaveLength(3);
  expect(scarf.reduce((sum, p) => sum + p.pos[0], 0)).toBeGreaterThan(0);
  const view = buildModel(def, 'black', true, true);
  const [left, right] = ['legL', 'legR'].map(name => view.parts.get(name)![0]);
  let low = Infinity;
  for (let t = 0; t < 1; t += 0.02) {
    entry.pose(view, t);
    low = Math.min(low, lowest(view));
  }
  expect(low).toBeGreaterThanOrEqual(0);
  entry.pose(view, 0.2);
  expect(left.rotation.x).toBeCloseTo(-right.rotation.x);
  expect(left.rotation.x).not.toBe(0);
});

it('keeps its lit eyes under frost and returns to the baked colours', () => {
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
