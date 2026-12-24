import { Mesh, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import def from '../src/content/enemies/numbness';
import { TX } from '../src/enemies/types';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/numbness';
import { audit } from './fixtures/light-solids';
import { drawn, lowest, shimmers } from './helpers/light-model';

it.each(['black', 'yellow', 'red'] as const)('seats every %s ice facet, eye and tier mark', tier => {
  expect(audit(def, tier)).toEqual({ close: [], loose: [], floor: 0 });
  expect(shimmers({ ...def, model: tierModel(def, tier) })).toEqual([]);
});

it('preserves the two light anchors and the floor-nine encounter', () => {
  expect(def).toMatchObject({
    id: 'numbness', hp: 60, speed: 0.5, size: [0.4, 1.8], minFloor: 9, maxFloor: 9,
    contactDamage: 4, cost: 3, elements: { water: { path: 'cross', speed: 0.7 } },
    behaviour: { name: 'numb-circle' }, surface: '01L',
  });
  const view = buildModel(def, 'black', true, true);
  expect(view.halos).toHaveLength(2);
  expect(view.parts.get('tell')).toHaveLength(2);
  expect(drawn(view).calls).toBe(3);
  expect(drawn(view).triangles).toBeLessThanOrEqual(256);
});

it('swells only for the warning and plants the slab through both slowing fields', () => {
  const view = buildModel(def, 'black', true, true);
  const states = new Set<string>();
  for (let frame = 0; frame <= 272; frame++) {
    states.add(entry.pose(view, frame / 60, true));
    expect(lowest(view)).toBeCloseTo(0);
  }
  expect([...states]).toEqual(['walk', 'tell', 'inner', 'outer', 'rest']);
  expect(entry.pose(view, 1.629, true)).toBe('tell');
  expect(view.group.scale.x).toBeGreaterThan(1.34);
  expect(entry.pose(view, 1.64, true)).toBe('inner');
  expect(view.group.scale.x).toBeCloseTo(1.028);
  paintAllied(view, true);
  expect(entry.pose(view, 1.629, true)).toBe('walk');
  expect(view.group.scale.toArray()).toEqual([1, 1, 1]);
});

it('leaves the front of both tells clear at every tier and through both pulses', () => {
  const ray = new Raycaster();
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const view = buildModel(def, tier, false, true);
    const lenses = view.tells[0];
    for (const t of [0, 1.2, 1.629, 1.64, 2.24, 3.3, 4.54]) {
      entry.pose(view, t, true);
      view.group.updateMatrixWorld(true);
      for (const eye of view.parts.get('tell')!) {
        for (const x of [-0.99, 0.99]) for (const y of [-0.99, 0.99]) {
          const point = eye.localToWorld(new Vector3(x * TX, y * TX, 0.25 * TX));
          for (const side of [-1, 0, 1]) {
            const dir = new Vector3(side * 1.5, y * 0.35, -1).normalize();
            ray.set(point.clone().addScaledVector(dir, -3), dir);
            const hit = ray.intersectObject(view.group)[0];
            expect(hit?.object instanceof Mesh && hit.object.material === lenses).toBe(true);
          }
        }
      }
    }
  }
});
