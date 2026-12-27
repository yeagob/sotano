import { expect, it } from 'vitest';
import def from '../src/content/creatures/inkmite';
import { pal } from '../src/content/palette';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/inkmite';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'inkmite', kind: 'creature', behaviour: { name: 'wander' }, hp: 2, speed: 1.3,
    size: [0.1, 0.14], contactDamage: 0, cost: 99, minFloor: 5, maxFloor: 6, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(6);
  expect(cost.triangles).toBeLessThanOrEqual(222);
  expect([...view.parts.keys()].sort()).toEqual(['body', 'tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(3);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('is an ink body on the floor with a written scrap in its mouth', () => {
  expect(def.model[0].color).toBe(pal('ink.void'));
  const paper = def.model.filter(p => p.color === pal('bone.paper'));
  expect(paper).toHaveLength(2);
  expect(paper[1].pos[2]).toBeGreaterThan(paper[0].pos[2]);
  expect(lowest(buildModel(def, 'black', true, true))).toBeCloseTo(0);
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
