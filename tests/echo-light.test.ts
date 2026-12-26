import { Box3 } from 'three';
import { expect, it } from 'vitest';
import def from '../src/content/presences/echo';
import { TX } from '../src/enemies/types';
import { buildModel } from '../src/entities/enemies';
import { isImaginationBeing } from '../src/entities/growth';
import entry from '../tools/creature-viewer/entries/presences/echo';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

type Signs = { silent?: number; leaving?: number };

function act(seconds: number, signs: Signs | ((t: number) => Signs) = {}, start?: (rig: NonNullable<ReturnType<typeof buildModel>['rig']>) => void) {
  const view = buildModel(def, 'black', false, true), rig = view.rig!, motes: number[] = [];
  const joints = Object.keys(def.joints), pivots = joints.map((_, i) => view.group.children[i]!);
  rig.t = 0;
  start?.(rig);
  let low = Infinity, wide = 0, high = 0;
  const track: number[][] = [];
  for (let i = 0; i < seconds * 60; i++) {
    rig.play(def.motion, {
      dt: 1 / 60, state: '', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 0.5, flash: 0, allied: false, kin: 'peace', imagination: true,
      signs: { silent: 0, met: 0, leaving: 0, ...(typeof signs === 'function' ? signs(i / 60) : signs) },
    }, m => motes.push(m.life));
    track.push(pivots.flatMap(p => [...p.position.toArray(), p.rotation.x, p.rotation.y, p.rotation.z, ...p.scale.toArray()]));
    if (i % 4) continue;
    low = Math.min(low, lowest(view));
    const box = new Box3().setFromObject(view.group, true);
    wide = Math.max(wide, -box.min.x, box.max.x);
    high = Math.max(high, box.max.y);
  }
  const pose = track.at(-1)!;
  const travel = pose.map((_, k) => Math.max(...track.map(f => f[k]!)) - Math.min(...track.map(f => f[k]!)));
  return { view, motes, low, wide, high, pose, travel: Math.max(...travel), track };
}

const apart = (a: number[], b: number[]) => Math.max(...a.map((n, i) => Math.abs(n - b[i]!)));

it('keeps the facts of the Presence and a small budget', () => {
  expect(def).toMatchObject({
    id: 'echo', kind: 'creature', responds: 'positive', name: 'The Echo', pattern: 'Learning from failure', hp: 1, size: [0.35, 2.4],
    contactDamage: 0, cost: 99, minFloor: 99, presence: true, surface: '01L',
  });
  expect(isImaginationBeing({ spec: def })).toBe(false);
  const cost = drawn(buildModel(def, 'black', false, true));
  expect(cost.calls).toBeLessThanOrEqual(6);
  expect(cost.triangles).toBeLessThanOrEqual(210);
  expect(entry.before).toHaveLength(7);
});

it('is one connected body on the texel grid, with no faces fighting for the same plane', () => {
  expect(loose(def)).toEqual([]);
  expect(shimmers(def)).toEqual([]);
  for (const p of def.model) for (const v of [...p.size, ...p.pos]) expect(Math.abs(v / TX * 4 - Math.round(v / TX * 4))).toBeLessThan(1e-6);
});

it('rests with a slow gesture of its own, on the floor and inside its space', () => {
  const rest = act(16);
  expect(rest.travel).toBeGreaterThan(0.1);
  expect(rest.low).toBeGreaterThan(-0.03);
  expect(rest.wide).toBeLessThan(11 * TX);
  expect(rest.high).toBeLessThan(42 * TX);
});

it('answers a positive and a negative intention in different ways, then rests again', () => {
  const calm = act(0.4), warm = act(0.4, {}, r => r.reactToIntention(true)), cold = act(0.4, {}, r => r.reactToIntention(false));
  expect(apart(warm.pose, calm.pose)).toBeGreaterThan(0.08);
  expect(apart(cold.pose, calm.pose)).toBeGreaterThan(0.08);
  expect(apart(cold.pose, warm.pose)).toBeGreaterThan(0.12);
  expect(apart(act(12, {}, r => r.reactToIntention(true)).pose, act(12).pose)).toBeLessThan(0.03);
  for (const seen of [warm, cold]) expect(seen.low).toBeGreaterThan(-0.03);
});

it('holds one closed pose while it is silent', () => {
  const held = act(8, { silent: 1 });
  expect(apart(held.pose, act(8).pose)).toBeGreaterThan(0.1);
  expect(apart(held.track[300]!, held.track[470]!)).toBeLessThan(0.06);
  expect(held.motes).toHaveLength(0);
  expect(held.low).toBeGreaterThan(-0.03);
});

it('leaves with its own gesture and few motes', () => {
  const gone = act(1.4, t => ({ leaving: t / 1.4 }));
  expect(gone.travel).toBeGreaterThan(0.5);
  expect(gone.motes.length).toBeLessThanOrEqual(9);
  expect(gone.low).toBeGreaterThan(-0.05);
});

it('repeats each movement of the figure later, one copy after the other', () => {
  const rest = act(6), joints = Object.keys(def.joints);
  const start = (joint: string) => rest.track.findIndex(f => Math.abs(f[joints.indexOf(joint) * 9 + 5]!) > 0.05);
  expect(start('self')).toBeGreaterThanOrEqual(0);
  expect(start('near') - start('self')).toBeGreaterThan(20);
  expect(start('far') - start('near')).toBeGreaterThan(20);
});
