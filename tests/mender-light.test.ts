import { expect, it } from 'vitest';
import { Box3, Mesh, type Object3D } from 'three';
import def from '../src/content/presences/mender';
import elder from '../src/content/presences/elder';
import { pal } from '../src/content/palette';
import { buildModel } from '../src/entities/enemies';
import type { RigInput } from '../src/render/rig';
import type { MoteSpec } from '../src/render/particles';
import entry from '../tools/creature-viewer/entries/presences/mender';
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
    id: 'mender', kind: 'creature', responds: 'positive', behaviour: { name: 'still' }, hp: 1, speed: 0, size: [0.35, 2.4],
    contactDamage: 0, cost: 99, minFloor: 99, presence: true, surface: '01L',
  });
  const view = buildModel(def, 'black', false, true), cost = drawn(view);
  expect(cost.calls).toBeLessThanOrEqual(9);
  expect(cost.triangles).toBeLessThanOrEqual(494);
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

it('opens the mended vessel for a negative intention and closes it for a positive one', () => {
  const [rest] = def.joints!.shard!;
  expect(perform(3, false, { signs: { silent: 1 } }).pivots.get('shard')!.position.x).toBeGreaterThan(rest + 0.05);
  expect(perform(0.6, true).pivots.get('shard')!.position.x).toBeCloseTo(rest, 2);
});

it('keeps the warm seam inside the robe until a positive intention brings it out', () => {
  const [, , rest] = def.joints!.warm!;
  expect(perform(3).pivots.get('warm')!.position.z).toBeCloseTo(rest, 5);
  expect(perform(3, false).pivots.get('warm')!.position.z).toBeCloseTo(rest, 2);
  expect(perform(0.6, true).pivots.get('warm')!.position.z).toBeGreaterThan(rest + 0.045);
});

it('mends at rest with a moving beard and lifts the vessel for a positive intention', () => {
  const { turned } = perform(3.6);
  expect(turned.get('right')).toBeGreaterThan(0.2);
  expect(turned.get('beard')).toBeGreaterThan(0.08);
  expect(perform(0.6, true).pivots.get('left')!.position.y).toBeGreaterThan(def.joints!.left![1] + 0.06);
});

it('leaves whole, with the vessel raised and the seam warm', () => {
  const { pivots } = perform(1.4, undefined, {}, true);
  expect(pivots.get('left')!.position.y).toBeGreaterThan(def.joints!.left![1] + 0.06);
  expect(pivots.get('shard')!.position.x).toBeCloseTo(def.joints!.shard![0], 3);
  expect(pivots.get('warm')!.position.z).toBeGreaterThan(def.joints!.warm![2] + 0.045);
});

it('stands taller than the Elder shown beside it and keeps its own colours', () => {
  const top = (model: typeof def.model) => Math.max(...model.filter(p => p.joint === 'head').map(p => p.pos[1] + p.size[1] / 2));
  expect(top(def.model)).toBeGreaterThan(top(elder.model) + 0.25);
  const colours = new Set(elder.model.map(p => p.color));
  for (const token of ['light.gold', 'mat.ashlar.base', 'copper.hi'] as const) {
    expect(def.model.some(p => p.color === pal(token))).toBe(true);
    expect(colours.has(pal(token))).toBe(false);
  }
});
