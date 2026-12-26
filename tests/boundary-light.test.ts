import { expect, it } from 'vitest';
import { Box3, Mesh, type Object3D } from 'three';
import def from '../src/content/presences/boundary';
import { buildModel } from '../src/entities/enemies';
import type { RigInput } from '../src/render/rig';
import type { MoteSpec } from '../src/render/particles';
import entry from '../tools/creature-viewer/entries/presences/boundary';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

function perform(seconds: number, react?: boolean, input: Partial<RigInput> = {}, leave = false) {
  const view = buildModel(def, 'black', false, true), motes: MoteSpec[] = [];
  const pivots = new Map(Object.keys(def.joints!).map((name, i) => [name, view.group.children[i] as Object3D]));
  const turned = new Map([...pivots.keys()].map(name => [name, 0]));
  if (react !== undefined) view.rig!.reactToIntention(react);
  let low = Infinity, wide = 0;
  for (let i = 0; i < seconds * 60; i++) {
    view.rig!.play(def.motion!, { dt: 1 / 60, state: 'move', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 0.5, flash: 0, allied: false,
      kin: 'peace', imagination: true, ...input, signs: { silent: 0, met: 0, leaving: leave ? i / seconds / 60 : 0, ...input.signs } }, m => motes.push(m));
    for (const [name, pivot] of pivots) turned.set(name, Math.max(turned.get(name)!, Math.abs(pivot.rotation.x) + Math.abs(pivot.rotation.y) + Math.abs(pivot.rotation.z)));
    if (i % 4) continue;
    low = Math.min(low, lowest(view));
    const box = new Box3().setFromObject(view.group, true);
    wide = Math.max(wide, box.max.x, -box.min.x, box.max.z, -box.min.z);
  }
  return { view, pivots, turned, motes, low, wide };
}

it('keeps its facts, its body and a small budget', () => {
  expect(def).toMatchObject({
    id: 'boundary', kind: 'projection', responds: 'negative', hp: 9999, armor: 1, speed: 0, size: [0.5, 2.6],
    contactDamage: 0, cost: 99, minFloor: 99, swells: false, presence: true, surface: '01L',
  });
  const view = buildModel(def, 'black', false, true), cost = drawn(view);
  expect(cost.calls).toBeLessThanOrEqual(5);
  expect(cost.triangles).toBeLessThanOrEqual(268);
  expect(drawn(buildModel({ ...def, model: entry.before, joints: undefined, motion: undefined, surface: undefined })).calls).toBe(entry.before.length);
  view.group.traverse(o => { if (o instanceof Mesh) expect(o.geometry.getAttribute('position').count).toBeGreaterThan(0); });
});

it('is one connected body with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
});

it('stays on the floor and near its box in every mood', () => {
  for (const pose of [perform(15), perform(3, true), perform(3, false), perform(3, false, { signs: { silent: 1 } }), perform(1.4, undefined, {}, true)]) {
    expect(pose.low).toBeGreaterThan(-0.02);
    expect(pose.wide).toBeLessThan(def.size[0] + 0.2);
    expect(pose.motes.length).toBeLessThanOrEqual(12);
  }
});

it('covers its eye for a negative intention and lifts the lid for a positive one', () => {
  expect(perform(1, false, { signs: { silent: 1 } }).pivots.get('lid')!.scale.y).toBeGreaterThan(0.95);
  expect(perform(0.6, true).pivots.get('lid')!.scale.y).toBeLessThan(0.25);
  expect(perform(6).pivots.get('lid')!.scale.y).toBeGreaterThan(0.38);
});

it('wakes with the lid up and the leaves ajar, and closes them as it winds up a cube', () => {
  const awake = perform(1.5, undefined, { kin: 'hostile' }).pivots, wound = perform(1.5, undefined, { kin: 'hostile', pulse: 1 }).pivots;
  expect(awake.get('lid')!.scale.y).toBeLessThan(0.15);
  expect(awake.get('right')!.rotation.y).toBeGreaterThan(0.45);
  expect(wound.get('right')!.rotation.y).toBeLessThan(0.02);
});

it('opens its leaves wide as it leaves', () => {
  const { pivots } = perform(1.4, undefined, {}, true);
  expect(pivots.get('left')!.rotation.y).toBeLessThan(-1.5);
  expect(pivots.get('right')!.rotation.y).toBeGreaterThan(1.5);
});
