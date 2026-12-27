import { Box3, Vector3 } from 'three';
import { expect, it } from 'vitest';
import def from '../src/content/presences/cartographer';
import { TX } from '../src/enemies/types';
import { buildModel } from '../src/entities/enemies';
import { isImaginationBeing } from '../src/entities/growth';
import entry from '../tools/creature-viewer/entries/presences/cartographer';
import { drawn, loose, lowest, shimmers } from './helpers/light-model';

type Signs = { silent?: number; leaving?: number };

function act(seconds: number, signs: Signs | ((t: number) => Signs) = {}, start?: (rig: NonNullable<ReturnType<typeof buildModel>['rig']>) => void, speed = 0) {
  const view = buildModel(def, 'black', false, true), rig = view.rig!, motes: number[] = [];
  const joints = Object.keys(def.joints), pivots = joints.map((_, i) => view.group.children[i]!);
  rig.t = 0;
  start?.(rig);
  let low = Infinity, wide = 0, high = 0;
  const track: number[][] = [];
  for (let i = 0; i < seconds * 60; i++) {
    rig.play(def.motion, {
      dt: 1 / 60, state: '', stage: 0, move: -1, act: 0, pulse: 0, speed, health: 0.5, flash: 0, allied: false, kin: 'peace', imagination: true,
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
    id: 'cartographer', kind: 'creature', responds: 'positive', name: 'The Cartographer', pattern: 'Knowing where you stand', hp: 1, size: [0.35, 2.4],
    contactDamage: 0, cost: 99, minFloor: 99, presence: true, surface: '01L',
  });
  expect(isImaginationBeing({ spec: def })).toBe(false);
  const cost = drawn(buildModel(def, 'black', false, true));
  expect(cost.calls).toBeLessThanOrEqual(10);
  expect(cost.triangles).toBeLessThanOrEqual(500);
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
  expect(rest.wide).toBeLessThan(9 * TX);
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

function placed(play: ReturnType<typeof act>, joint: keyof typeof def.joints) {
  play.view.group.updateMatrixWorld(true);
  return play.view.group.children[Object.keys(def.joints).indexOf(joint)]!;
}

it('keeps the needle seated on the dial in every pose', () => {
  for (const play of [act(1.5), act(5), act(0.4, {}, r => r.reactToIntention(true)), act(4, { silent: 1 }), act(1, t => ({ leaving: t }))]) {
    const seat = new Vector3(0, 7.25, 1.5).multiplyScalar(TX).applyMatrix4(placed(play, 'head').matrixWorld);
    expect(seat.distanceTo(new Vector3().setFromMatrixPosition(placed(play, 'needle').matrixWorld))).toBeLessThan(1e-6);
  }
});

it('points at the player, then guides, and turns away and rolls up the map when silenced', () => {
  const north = (play: ReturnType<typeof act>) => {
    const spin = placed(play, 'needle').rotation.z;
    return [-Math.sin(spin), Math.cos(spin)];
  };
  expect(north(act(1.5))[1]).toBeLessThan(-0.95);
  const guide = north(act(6.5));
  expect(guide[0]).toBeGreaterThan(0.5);
  expect(guide[1]).toBeGreaterThan(0.5);
  expect(north(act(8, { silent: 1 }))[0]).toBeLessThan(-0.95);
  expect(placed(act(3), 'map').scale.x).toBeGreaterThan(0.99);
  const shut = act(8, { silent: 1 }), left = placed(shut, 'rollL').position.x, right = placed(shut, 'rollR').position.x;
  expect(placed(shut, 'map').scale.x).toBeLessThan(0.2);
  expect(right - left).toBeGreaterThanOrEqual(1.75 * TX);
  expect(right - left).toBeLessThan(2.5 * TX);
});

it('steps on two legs of the tripod while it walks at home', () => {
  const walk = act(6, {}, undefined, 0.9), stand = act(6);
  const at = Object.keys(def.joints).indexOf('legL') * 9 + 3, swing = (track: number[][]) => Math.max(...track.map(f => f[at]!));
  expect(swing(walk.track)).toBeGreaterThan(0.15);
  expect(swing(stand.track)).toBeLessThan(0.01);
  expect(walk.low).toBeGreaterThan(-0.05);
});
