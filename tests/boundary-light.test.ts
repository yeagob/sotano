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
  expect(cost.calls).toBeLessThanOrEqual(10);
  expect(cost.triangles).toBeLessThanOrEqual(432);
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

const swing = (pose: ReturnType<typeof perform>) => pose.pivots.get('left')!.rotation.y;
const size = (pose: ReturnType<typeof perform>, name: string) => pose.pivots.get(name)!.scale;

it('rests ajar with a little warm light between its leaves', () => {
  const rest = perform(6);
  expect(swing(rest)).toBeGreaterThan(0.35);
  expect(swing(rest)).toBeLessThan(0.5);
  expect(rest.pivots.get('right')!.rotation.y).toBeCloseTo(-swing(rest));
  expect(size(rest, 'warm').y).toBeGreaterThan(0.95);
  expect(size(rest, 'bolt').x).toBeLessThan(0.05);
  expect(size(rest, 'cold').x).toBeLessThan(0.01);
});

it('opens for a positive intention and leaves a way through', () => {
  const open = perform(0.6, true);
  expect(swing(open)).toBeGreaterThan(1.1);
  expect(size(open, 'warm').y).toBeLessThan(0.02);
  expect(size(open, 'spill').x).toBeGreaterThan(2.5);
  expect(size(open, 'lid').y).toBeLessThan(0.25);
});

it('closes firmly for a negative intention and stays closed in silence', () => {
  for (const shut of [perform(0.3, false), perform(3, false, { signs: { silent: 1 } })]) {
    expect(swing(shut)).toBeLessThan(0.02);
    expect(size(shut, 'spill').x).toBeLessThan(0.02);
    expect(size(shut, 'lid').y).toBeGreaterThan(0.95);
  }
});

it('wakes shut and barred without warm light, and shows a cold seam before each cube', () => {
  const awake = perform(1.5, undefined, { kin: 'hostile' }), wound = perform(1.5, undefined, { kin: 'hostile', pulse: 1 });
  expect(swing(awake)).toBeLessThan(0.02);
  expect(size(awake, 'cold').x).toBeLessThan(0.01);
  for (const pose of [awake, wound]) {
    expect(size(pose, 'bolt').x).toBeGreaterThan(0.98);
    expect(size(pose, 'lid').y).toBeLessThan(0.15);
    for (const light of ['warm', 'spill']) expect(size(pose, light).x).toBeLessThan(0.01);
    expect(pose.motes).toEqual([]);
  }
  expect(swing(wound)).toBeGreaterThan(0.5);
  expect(size(wound, 'cold').x).toBeGreaterThan(0.98);
});

it('never lets its leaves or handles cross the middle, at any angle', () => {
  const { view, pivots } = perform(0.1), right = pivots.get('right')!;
  for (let angle = 0; angle <= 1.5; angle += 0.05) {
    right.rotation.y = -angle;
    view.group.updateMatrixWorld(true);
    expect(new Box3().setFromObject(right, true).min.x).toBeGreaterThan(0);
  }
});

it('opens wide as it leaves, then goes through its own doorway', () => {
  const wide = perform(0.7, undefined, { signs: { leaving: 0.45 } }), gone = perform(1.4, undefined, {}, true);
  expect(swing(wide)).toBeGreaterThan(1.4);
  expect(size(wide, 'frame').x).toBeGreaterThan(0.98);
  expect(size(gone, 'frame').x).toBeLessThan(0.1);
});
