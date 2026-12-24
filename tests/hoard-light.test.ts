import { Raycaster, Vector3 } from 'three';
import { TX } from '../src/enemies/types';
import { expect, it } from 'vitest';
import hoard from '../src/content/bosses/hoard';
import { buildModel } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { drawn, lowest } from './helpers/light-model';
import entry from '../tools/creature-viewer/entries/bosses/hoard';

it.each(['black', 'yellow', 'red'] as const)('anchors the %s pile and keeps its faces apart', tier => {
  const { close, loose, floor } = audit(hoard, tier);
  expect({ close, loose }).toEqual({ close: [], loose: [] });
  expect(floor).toBeCloseTo(0);
});

it('preserves the encounter and keeps the packed pile cheaper to draw than the original', () => {
  expect(hoard).toMatchObject({
    id: 'hoard', kind: 'boss', surface: '01L', speed: 2.6, size: [1.2, 2.2],
    minFloor: 3, maxFloor: 4, contactDamage: 8, breaks: { tier: 0, power: 5 },
  });
  const view = buildModel(hoard, 'black', true, true);
  expect(view.parts.get('core')).toHaveLength(2);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view).calls).toBeLessThan(entry.before.length);
  expect(drawn(view).triangles).toBeLessThanOrEqual(324);
});

it('plants both versions through the inhale and returns them to rest', () => {
  for (const def of [hoard, { ...hoard, surface: undefined, model: entry.before }]) {
    const view = buildModel(def, 'black', true, !!def.surface);
    const states = new Set<string>();
    for (let frame = 0; frame <= 210; frame++) {
      states.add(entry.pose(view, frame / 60, true));
      expect(lowest(view)).toBeCloseTo(0);
    }
    expect([...states]).toEqual(['move', 'windup', 'act', 'recover']);
    expect(entry.pose(view, 1.19, true)).toBe('windup');
    expect(view.group.scale.x).toBeGreaterThan(1.34);
    expect(entry.pose(view, 1.19, false)).toBe('idle');
    expect(view.group.scale.toArray()).toEqual([1, 1, 1]);
  }
});

it('keeps all four corners of each lens clear of the cargo throughout the pull', () => {
  const view = buildModel(hoard, 'black', false, true);
  const ray = new Raycaster();
  for (const t of [0, 0.9, 1.199, 1.46, 1.99, 3.2]) {
    entry.pose(view, t, true);
    view.group.updateMatrixWorld(true);
    for (const eye of view.parts.get('core')!) {
      for (const dx of [-0.99, 0.99]) for (const dy of [-0.99, 0.99]) {
        const point = eye.localToWorld(new Vector3(dx * TX, dy * TX, 0.49 * TX));
        for (const yaw of [-1, 0, 1]) {
          const direction = new Vector3(yaw, 0, -1).normalize();
          ray.set(point.clone().addScaledVector(direction, -3), direction);
          expect(ray.intersectObject(view.group)[0]?.object === eye).toBe(true);
        }
      }
    }
  }
});
