import { expect, it } from 'vitest';
import { Euler, Matrix4, Mesh, Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import def from '../src/content/creatures/delver';
import { pal } from '../src/content/palette';
import { TX, type ModelPart } from '../src/enemies/types';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/creatures/delver';
import { perform } from './helpers/being-motion';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

it('retains the floor walker, two tells and a single baked shell', () => {
  expect(def).toMatchObject({
    id: 'delver', kind: 'creature', pattern: 'Play', behaviour: { name: 'wander' },
    hp: 5, speed: 1.1, size: [0.2, 0.22], contactDamage: 0, cost: 99,
    minFloor: 1, maxFloor: 3, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true);
  expect(view.parts.get('tell')).toHaveLength(2);
  expect(view.halos).toHaveLength(0);
  expect(drawn(view).calls).toBeLessThanOrEqual(7);
  expect(drawn(view).triangles).toBeLessThanOrEqual(246); // #1279: smiling eye midpoint, no extra eye draw calls
  expect(drawn(buildModel({ ...def, model: entry.before, surface: undefined }))).toEqual({ calls: 5, triangles: 60 });
});

it('buries both lenses in the mask with margins above the nose and under the brim', () => {
  const edge = (p: ModelPart, axis: number, sign: number) => (p.pos[axis] + sign * p.size[axis] / 2) / TX;
  const mask = def.model.find(p => p.color === pal('ink.void'))!;
  const eyes = def.model.filter(p => p.name === 'tell');
  expect(eyes).toHaveLength(2);
  for (const eye of eyes) {
    expect(eye.color).toBe(pal('living.glow'));
    expect(edge(mask, 2, 1) - edge(eye, 2, -1)).toBeCloseTo(0.25);
    expect(edge(eye, 2, 1) - edge(mask, 2, 1)).toBeCloseTo(0.25);
    for (const axis of [0, 1]) for (const s of [-1, 1]) {
      expect(s * (edge(mask, axis, s) - edge(eye, axis, s))).toBeGreaterThanOrEqual(0.375);
    }
    // Include the rotated shoulders and soil. Grow each lens by 0.1 TX in all directions.
    const clearance = new OBB(new Vector3(...eye.pos), new Vector3(...eye.size).multiplyScalar(0.5).addScalar(TX * 0.1));
    for (const part of def.model) {
      if (part === eye) continue;
      const frame = new Matrix4().makeRotationFromEuler(new Euler(...(part.rot ?? [0, 0, 0]))).setPosition(...part.pos);
      const solid = new OBB(new Vector3(), new Vector3(...part.size).multiplyScalar(0.5)).applyMatrix4(frame);
      expect(clearance.intersectsOBB(solid)).toBe(part === mask);
    }
  }
});

it('keeps both feet seated at every step including the full speed limit', () => {
  const view = buildModel(def, 'black', true, true);
  for (let i = -20; i <= 20; i++) {
    const model = def.model.map((p): ModelPart => {
      if (p.name !== 'legL' && p.name !== 'legR') return p;
      const angle = (p.name === 'legL' ? i : -i) / 40;
      view.parts.get(p.name)![0].rotation.x = angle;
      return { ...p, rot: [angle, 0, 0] };
    });
    expect(loose({ ...def, model })).toEqual([]);
    expect(shimmers({ ...def, model })).toEqual([]);
    expect(lowest(view)).toBeGreaterThanOrEqual(0);
    expect(lowest(view)).toBeLessThan(0.24 * TX);
  }
});

it('restores the original colours and stride after frost and repeated scrubbing', () => {
  const view = buildModel(def, 'black', true, true);
  const state = () => JSON.stringify(view.group.children.map(o => o instanceof Mesh
    ? [o.rotation.x, o.material.color.getHex(), o.geometry.getAttribute('color')?.array] : null));
  entry.pose(view, 0.14);
  const original = state();
  const left = view.parts.get('legL')![0].rotation.x;
  expect(left).toBeGreaterThan(0);
  expect(view.parts.get('legR')![0].rotation.x).toBeCloseTo(-left);
  paintAllied(view, false, true);
  expect(state()).not.toBe(original);
  entry.pose(view, 1.5);
  paintAllied(view, false, false);
  entry.pose(view, 0.14);
  expect(state()).toBe(original);
});

it('lifts its cap to greet, hinged at the nape', () => {
  const greet = perform(def, 'cap');
  expect(greet.x[0]).toBeCloseTo(-0.62);
  expect(greet.x[1]).toBeCloseTo(0);
  expect(greet.attached).toBe(true);
  expect(greet.low).toBeGreaterThanOrEqual(0);
  expect(greet.every).toBeGreaterThanOrEqual(5);
  expect(greet.peak).toBe(1);
});
