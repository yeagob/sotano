import * as THREE from 'three';
import { TX } from '../../enemies/types';
import type { DeityShow, Parts } from '../types';

export type Point = readonly [number, number, number];

interface Joint { object: THREE.Object3D; p: THREE.Vector3; q: THREE.Euler; s: THREE.Vector3; pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; aim: THREE.Quaternion | null }

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (u: number) => { const k = clamp01(u); return k * k * (3 - 2 * k); };
export const ramp = (u: number, a: number, b: number) => ease((u - a) / (b - a));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixPoint = (a: Point, b: Point, k: number): Point => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const wave = (t: number, hz: number, at = 0) => Math.sin(2 * Math.PI * (hz * t + at));

export interface Face {
  shut: number;
  joy: number;
  look: readonly [number, number];
  wide: number;
}

export interface FaceKit { eyes: string; lids: readonly string[]; joy: string; doze?: string; grin?: string; hides?: readonly string[]; reach: readonly [number, number] }

export interface Mood {
  t: number;
  state: string;
  ratio: number;
  warning: string | null;
  warn: number;
  strike: number;
  smile: number;
  block: number;
  yaw: number;
  from: readonly [number, number];
  won: boolean;
}

const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
const RIGS = new WeakMap<Parts, PlushRig>();

export class PlushRig {
  private joints = new Map<string, Joint>();
  private last: number | null = null;
  private seen = 'Idle';

  constructor(parts: Parts) {
    for (const [name, object] of parts) {
      if (name.startsWith('@')) continue;
      this.joints.set(name, {
        object, p: object.position.clone(), q: object.rotation.clone(), s: object.scale.clone(),
        pos: object.position.clone(), rot: object.rotation.clone(), scale: object.scale.clone(), aim: null,
      });
    }
  }

  static of(parts: Parts): PlushRig {
    let rig = RIGS.get(parts);
    if (!rig) RIGS.set(parts, rig = new PlushRig(parts));
    return rig;
  }

  mood(ratio: number, show: DeityShow | undefined, state?: string, t = 0): Mood {
    const now = show?.actor.state ?? state ?? 'Idle';
    if (state) this.seen = state;
    else if (now !== 'Hurt') this.seen = now;
    const yaw = show?.yaw ?? 0, from = show?.blockFrom, turn = from ? Math.atan2(from.x, from.z) - yaw : 0;
    return {
      t: show?.time ?? t, state: this.seen, ratio: clamp01(ratio), warning: show?.warning ?? null, warn: show?.warn ?? 0,
      strike: show?.strike ?? 0, smile: show?.smile ?? 0, block: show?.block ?? 0, yaw,
      from: [Math.sin(turn), from?.y ?? 0], won: this.seen === 'Won',
    };
  }

  begin() {
    for (const j of this.joints.values()) {
      j.pos.copy(j.p); j.rot.copy(j.q); j.scale.copy(j.s); j.aim = null;
      j.object.visible = true;
    }
  }

  turn(name: string, x: number, y = 0, z = 0) {
    const j = this.joints.get(name);
    if (j) { j.rot.x += x; j.rot.y += y; j.rot.z += z; }
  }

  shift(name: string, x: number, y = 0, z = 0) {
    const j = this.joints.get(name);
    if (j) { j.pos.x += x * TX; j.pos.y += y * TX; j.pos.z += z * TX; }
  }

  grow(name: string, x: number, y = x, z = x) {
    const j = this.joints.get(name);
    if (j) { j.scale.x *= x; j.scale.y *= y; j.scale.z *= z; }
  }

  reach(name: string, from: Point, to: Point, length: number, roll = 0) {
    const j = this.joints.get(name);
    if (!j) return;
    j.pos.set(from[0] * TX, from[1] * TX, from[2] * TX);
    const way = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const span = way.length();
    if (span < 1e-6) return;
    way.divideScalar(span);
    j.aim = new THREE.Quaternion().setFromUnitVectors(DOWN, way);
    if (roll) j.aim.multiply(new THREE.Quaternion().setFromAxisAngle(DOWN, roll));
    j.scale.y *= span / length;
  }

  point(name: string, held: string, way: Point, roll = 0) {
    const j = this.joints.get(name), hand = this.joints.get(held)?.aim;
    if (!j || !hand) return;
    j.aim = hand.clone().invert().multiply(new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...way).normalize()));
    if (roll) j.aim.multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll));
  }

  spin(name: string, pivot: Point, turn: Point, by: Point) {
    const j = this.joints.get(name);
    if (!j) return;
    j.rot.set(turn[0], turn[1], turn[2], 'YXZ');
    const p = new THREE.Vector3(...pivot), q = p.clone().applyEuler(j.rot);
    j.pos.set(p.x - q.x + by[0], p.y - q.y + by[1], p.z - q.z + by[2]).multiplyScalar(TX);
  }

  about(name: string, yaw: number) {
    const j = this.joints.get(name);
    if (!j) return;
    j.pos.applyAxisAngle(UP, yaw);
    j.rot.set(j.rot.x, j.rot.y + yaw, j.rot.z, 'YXZ');
  }

  hide(name: string) {
    const j = this.joints.get(name);
    if (j) j.object.visible = false;
  }

  face(kit: FaceKit, f: Face, t: number) {
    const beat = t % 4.3, blink = beat > 4.1 ? 1 - Math.abs(beat - 4.2) / 0.1 : 0;
    const joy = f.joy > 0.28;
    if (joy) {
      this.hide(kit.eyes);
      for (const lid of kit.lids) this.hide(lid);
      const s = 0.75 + 0.25 * ease(f.joy * 1.6);
      this.grow(kit.joy, 1, s, 1);
    } else {
      this.hide(kit.joy);
      if (kit.grin) this.hide(kit.grin);
      this.shift(kit.eyes, kit.reach[0] * Math.max(-1, Math.min(1, f.look[0])), kit.reach[1] * Math.max(-1, Math.min(1, f.look[1])));
      const asleep = !!kit.doze && f.shut > 0.96;
      if (kit.doze && !asleep) this.hide(kit.doze);
      if (asleep) this.hide(kit.eyes);
      const shut = Math.max(0.04, Math.min(1, Math.max(f.shut, blink)));
      for (const lid of kit.lids) this.grow(lid, 1, shut, 1);
    }
    if (joy) for (const name of [...(kit.hides ?? []), ...(kit.doze ? [kit.doze] : [])]) this.hide(name);
  }

  commit(t: number, rate = 14) {
    const dt = this.last === null ? -1 : t - this.last;
    this.last = t;
    const k = dt < 0 || dt > 0.3 ? 1 : 1 - Math.exp(-rate * dt);
    const want = new THREE.Quaternion();
    for (const j of this.joints.values()) {
      want.setFromEuler(j.rot);
      if (j.aim) want.copy(j.aim);
      j.object.position.lerp(j.pos, k);
      j.object.quaternion.slerp(want, k);
      j.object.scale.lerp(j.scale, k);
    }
  }
}

export type Pose = Readonly<Record<string, readonly number[]>>;
export interface Move { warn: Pose; hit: Pose }

export function blend(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  const out: Record<string, readonly number[]> = { ...a };
  for (const [name, to] of Object.entries(b)) out[name] = to.map((v, i) => mix(a[name]?.[i] ?? 0, v, k));
  return out;
}

export function perform(base: Pose, moves: Readonly<Record<string, Move>>, m: Mood): Pose {
  const move = m.warning ? moves[m.warning] : undefined;
  if (!move) return base;
  const ready = blend(base, move.warn, 0.86 * ease(m.warn / 0.4) + 0.14 * clamp01(m.warn));
  if (m.strike <= 0) return ready;
  const hit = blend(ready, move.hit, ease((1 - m.strike) / 0.22));
  return blend(hit, base, ease(1 - m.strike / 0.45));
}

export interface Stance { pivot: Point; arms: Readonly<Record<string, number>>; held?: Readonly<Record<string, string>>; face: FaceKit; rise?: number }

export function stance(rig: PlushRig, pose: Pose, m: Mood, o: Stance) {
  rig.begin();
  const at = pose.root ?? [0, 0, 0, 0, 0, 0], breath = 0.02 * wave(m.t, m.state === 'Asleep' || m.state === 'Dozing' ? 0.25 : 0.4);
  rig.spin('root', o.pivot, [at[3]!, m.yaw + at[4]!, at[5]!], [at[0]!, at[1]! + (o.rise ?? 0.5) * wave(m.t, 0.4), at[2]!]);
  for (const [name, v] of Object.entries(pose)) {
    if (name === 'root' || name === 'look' || name.endsWith('Way')) continue;
    if (name in o.arms) rig.reach(name, [v[0]!, v[1]!, v[2]!], [v[3]!, v[4]!, v[5]!], o.arms[name]!);
    else if (v.length === 6) { rig.shift(name, v[0]!, v[1]!, v[2]!); rig.turn(name, v[3]!, v[4]!, v[5]!); }
    else if (v.length === 3) rig.turn(name, v[0]!, v[1]!, v[2]!);
    else if (v.length === 2) rig.grow(name, v[0]!, v[1]!, name === 'mouth' ? 1 : v[0]!);
  }
  for (const [name, arm] of Object.entries(o.held ?? {})) {
    const way = pose[name + 'Way'];
    if (way) rig.point(name, arm, [way[0]!, way[1]!, way[2]!]);
  }
  rig.grow('body', 1 - breath * 0.5, 1 + breath, 1);
  const look = pose.look ?? [0, 0];
  rig.face(o.face, { shut: pose.shut?.[0] ?? 0, joy: pose.joy?.[0] ?? 0, look: [look[0]!, look[1]!], wide: 0 }, m.t);
}
