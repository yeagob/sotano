import { expect, it } from 'vitest';
import def from '../src/content/creatures/bubbler';
import { pal } from '../src/content/palette';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/bubbler';
import { perform } from './helpers/being-motion';
import { drawn, loose, shimmers } from './helpers/light-model';

it('keeps the definition, the animated parts and a small budget', () => {
  expect(def).toMatchObject({
    id: 'bubbler', kind: 'creature', behaviour: { name: 'wander' }, hp: 4, speed: 0.9, elements: { water: { path: 'dwell', speed: 1.1 } },
    size: [0.18, 0.18], contactDamage: 0, cost: 99, minFloor: 3, maxFloor: 4, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true), cost = drawn(view);
  expect(cost.calls).toBe(8);
  expect(cost.triangles).toBeLessThanOrEqual(222);
  expect([...view.parts.keys()].sort()).toEqual(['armL', 'armR', 'tell']);
  expect(view.halos).toHaveLength(0);
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined })).calls).toBe(5);
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('paddles with both fins and holds its bubble in front of the lips', () => {
  const view = buildModel(def, 'black', true, true);
  const bubbles = def.model.filter(p => p.color === pal('el.water.foam')), lips = def.model.find(p => p.color === pal('copper.hi'))!;
  expect(bubbles).toHaveLength(2);
  expect(bubbles[0].pos[2]).toBeGreaterThan(lips.pos[2]);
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

it('blows its bubble big, lets it go and starts a small one', () => {
  const breath = perform(def, 'bubble');
  expect(breath.tall[0]).toBeCloseTo(0.5);
  expect(breath.tall[1]).toBeCloseTo(2.2, 1);
  expect(breath.attached).toBe(true);
  expect(breath.low).toBeGreaterThan(-0.05);
  expect(breath.every).toBeGreaterThan(3.7);
  expect(breath.peak).toBe(1);
});
