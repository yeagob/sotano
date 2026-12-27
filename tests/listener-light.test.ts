import { Box3, Euler, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { expect, it } from 'vitest';
import def from '../src/content/presences/listener';
import { foldedTurn } from '../src/content/presences/listener-light';
import { TX } from '../src/enemies/types';
import { buildModel } from '../src/entities/enemies';
import { isImaginationBeing } from '../src/entities/growth';
import entry from '../tools/creature-viewer/entries/presences/listener';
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
    id: 'listener', kind: 'creature', responds: 'positive', name: 'The Listener', pattern: 'Being heard', hp: 1, size: [0.35, 2.4],
    contactDamage: 0, cost: 99, minFloor: 99, presence: true, surface: '01L',
  });
  expect(isImaginationBeing({ spec: def })).toBe(false);
  const cost = drawn(buildModel(def, 'black', false, true));
  expect(cost.calls).toBeLessThanOrEqual(6);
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
  expect(rest.wide).toBeLessThan(11.5 * TX);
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

it('beats once, softly, for a positive intention', () => {
  const spine = Object.keys(def.joints).indexOf('spine') * 9 + 6;
  const beat = act(1.5, {}, r => r.reactToIntention(true)).track.map(f => f[spine]!);
  expect(Math.max(...beat)).toBeGreaterThan(1.05);
  expect(Math.max(...beat)).toBeLessThan(1.1);
  expect(beat.filter((n, i) => i > 0 && i < beat.length - 1 && n > beat[i - 1]! && n >= beat[i + 1]!)).toHaveLength(1);
  expect(beat.at(-1)).toBeCloseTo(1, 3);
});

it('folds each ear about the tilted seam of the head', () => {
  const head = new Quaternion().setFromEuler(new Euler(0.3, -0.25, 0.15));
  for (const fold of [-0.6, 0, 0.6]) {
    const ear = new Quaternion().setFromEuler(new Euler(...foldedTurn(0.3, -0.25, 0.15, fold)));
    expect(ear.angleTo(head)).toBeCloseTo(Math.abs(fold), 5);
    const seam = new Vector3(0, 1, 0);
    expect(seam.clone().applyQuaternion(ear).distanceTo(seam.clone().applyQuaternion(head))).toBeLessThan(1e-6);
  }
});

it('keeps the parts of different joints off one plane in every pose', () => {
  const joints = Object.keys(def.joints);
  const poses = [act(7), act(1, {}, r => r.reactToIntention(true)), act(1, {}, r => r.reactToIntention(false)), act(3, { silent: 1 })];
  for (const { track } of poses) for (let i = 0; i < track.length; i += 12) {
    const frame = track[i]!, model = def.model.map(p => {
      const k = joints.indexOf(p.joint ?? '');
      if (k < 0) return p;
      const at = new Object3D(), n = frame.slice(k * 9, k * 9 + 9);
      at.position.set(n[0]!, n[1]!, n[2]!);
      at.rotation.set(n[3]!, n[4]!, n[5]!);
      at.updateMatrix();
      const [x, y, z] = def.joints[p.joint as keyof typeof def.joints];
      const own = new Matrix4().makeRotationFromEuler(new Euler(...(p.rot ?? [0, 0, 0]))).setPosition(p.pos[0] - x, p.pos[1] - y, p.pos[2] - z).premultiply(at.matrix);
      const pos = new Vector3().setFromMatrixPosition(own), rot = new Euler().setFromRotationMatrix(own);
      return { ...p, name: undefined, pos: pos.toArray(), rot: [rot.x, rot.y, rot.z] as [number, number, number] };
    });
    const bad = shimmers({ ...def, model }, 0.02).filter(s => {
      const [a, b] = s.split(' ')[0]!.split('/').map(Number);
      return def.model[a!]!.joint !== def.model[b!]!.joint;
    });
    expect(bad, 'frame ' + i).toEqual([]);
  }
}, 30000);
