import { Raycaster, Vector3 } from 'three';
import { TX } from '../src/enemies/types';
import { expect, it } from 'vitest';
import hoard from '../src/content/bosses/hoard';
import { buildModel } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { extraCalls, hold, perform } from './fixtures/boss-motion';
import { drawn, lowest } from './helpers/light-model';
import entry from '../tools/creature-viewer/entries/bosses/hoard';

it.each(['black', 'yellow', 'red'] as const)('anchors the %s pile and keeps its faces apart', tier => {
  const { close, loose, floor } = audit(hoard, tier);
  expect({ close, loose }).toEqual({ close: [], loose: [] });
  expect(floor).toBeCloseTo(0);
});

it('preserves the encounter and keeps the pile and its three joints cheap to draw', () => {
  expect(hoard).toMatchObject({
    id: 'hoard', kind: 'boss', surface: '01L', speed: 2.6, size: [1.2, 2.2],
    minFloor: 3, maxFloor: 4, contactDamage: 8, breaks: { tier: 0, power: 5 },
  });
  const view = buildModel(hoard, 'black', true, true);
  expect(view.parts.get('core')).toHaveLength(2);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view).calls).toBeLessThanOrEqual(7);
  expect(drawn(view).triangles).toBeLessThanOrEqual(324);
});

it('plants both versions through the inhale and returns them to rest', () => {
  for (const def of [hoard, { ...hoard, surface: undefined, model: entry.before }]) {
    const view = buildModel(def, 'black', true, !!def.surface);
    const states = new Set<string>();
    for (let frame = 0; frame <= 210; frame++) {
      states.add(entry.pose(view, frame / 60, true).state);
      expect(lowest(view)).toBeCloseTo(0);
    }
    expect([...states]).toEqual(['move', 'windup', 'act', 'recover']);
    expect(entry.pose(view, 0.64, true).state).toBe('windup');
    expect(view.group.scale.x).toBeGreaterThan(1.34);
    expect(entry.pose(view, 0.64, false).state).toBe('idle');
    expect(view.group.scale.toArray()).toEqual([1, 1, 1]);
  }
});

it('keeps all four corners of each lens clear of the cargo throughout the pull', () => {
  const view = buildModel({ ...hoard, model: hoard.model.map(p => ({ ...p, eye: false })) }, 'black', false, true);
  const ray = new Raycaster();
  for (let frame = 0; frame < 360; frame++) {
    const beat = entry.pose(view, frame / 60, true);
    view.rig!.play(hoard.motion!, { dt: 1 / 60, speed: 0, health: 1, flash: 0, allied: false, ...beat }, null);
    if (frame % 7) continue;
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

it('hugs its freight through the pull and lets it burst open', () => {
  const pull = perform(hoard, [...hold(0.6, p => ({ state: 'windup', stage: 1, move: 1, pulse: p })),
    ...hold(2, (_, t) => ({ state: 'act', stage: 1, move: 1, act: t, pulse: 0.5 + 0.3 * Math.sin(t * 6) })), ...hold(1.4, { state: 'recover', stage: 1, move: 1 })]);
  expect(pull.at(2).joint.load.lift).toBeLessThan(-0.15);
  expect(pull.at(2.75).joint.load.lift).toBeGreaterThan(3);
  expect(Math.abs(pull.at(3.95).joint.load.lift)).toBeLessThan(0.5);
  expect(pull.floor).toBeGreaterThanOrEqual(-1e-6);
  expect(pull.peak).toBeLessThanOrEqual(8);
  expect(extraCalls(hoard)).toBe(3);
});
