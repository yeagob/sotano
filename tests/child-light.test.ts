import { expect, it } from 'vitest';
import { Box3, Mesh, type Object3D } from 'three';
import def from '../src/content/presences/child';
import { buildModel } from '../src/entities/enemies';
import type { RigInput } from '../src/render/rig';
import type { MoteSpec } from '../src/render/particles';
import entry from '../tools/creature-viewer/entries/presences/child';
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
    id: 'child', kind: 'creature', responds: 'positive', behaviour: { name: 'still' }, hp: 1, speed: 0, size: [0.35, 2.4],
    contactDamage: 0, cost: 99, minFloor: 99, presence: true, surface: '01L',
  });
  const view = buildModel(def, 'black', false, true), cost = drawn(view);
  expect(cost.calls).toBeLessThanOrEqual(10);
  expect(cost.triangles).toBeLessThanOrEqual(228);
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

it('puts the top block back crooked at rest', () => {
  const { pivots } = perform(1.2);
  expect(pivots.get('third')!.position.y).toBeGreaterThan(def.joints!.third![1] + 0.05);
  expect(Math.abs(pivots.get('third')!.rotation.y)).toBeGreaterThan(0.1);
});

it('pulls its crown over its eyes for a negative intention and never cries', () => {
  const rest = perform(4), hushed = perform(4, false, { signs: { silent: 1 } });
  expect(hushed.pivots.get('crown')!.position.y).toBeLessThan(rest.pivots.get('crown')!.position.y - 0.12);
  expect(hushed.motes).toEqual([]);
});

it('throws its blocks up as it leaves', () => {
  expect(perform(0.5, undefined, { signs: { leaving: 0.55 } }).pivots.get('third')!.position.y).toBeGreaterThan(def.joints!.third![1] + 0.3);
});
