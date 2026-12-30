import * as THREE from 'three';
import { fx } from '../core/fx';
import { TX, type ModelPart } from '../enemies/types';
import { HURT_SECONDS, TOUCHED_SECONDS, moodOf, type Expression, type Face, type Mood } from './face';
import type { MoteSpec } from './particles';

export type Triple = [number, number, number];

export interface RigMote {
  color: number;
  size: number;
  life: number;
  v?: Triple;
  spread?: number;
  drift?: number;
  falls?: boolean;
  len?: number;
}

export interface RigInput {
  dt: number;
  state: string;
  stage: number;
  move: number;
  act: number;
  pulse: number;
  speed: number;
  health: number;
  flash: number;
  allied: boolean;
  kin?: 'hostile' | 'friend' | 'peace';
  warm?: boolean;
  imagination?: boolean;
  prismaJoy?: number;
  plates?: number;
  signs?: Readonly<Record<string, number>>;
}

export type Motion = (rig: Rig) => void;

export const MOTES_PER_SECOND = 40;
export const MOTE_LIFE_MAX = 1.4;
export const MOTE_REACH = 20;
export const MOTION_REACH = 30;
const RATE = { boss: 14, other: 5 } as const;

export class MoteBudget {
  private left = MOTES_PER_SECOND / 2;
  refill(dt: number) { this.left = Math.min(MOTES_PER_SECOND / 2, this.left + dt * MOTES_PER_SECOND); }
  take() {
    if (this.left < 1) return false;
    this.left--;
    return true;
  }
}

export class Rig implements RigInput {
  t = 0;
  dt = 0;
  state = '';
  stage = 0;
  move = -1;
  act = 0;
  pulse = 0;
  speed = 0;
  health = 1;
  flash = 0;
  allied = false;
  kin?: 'hostile' | 'friend' | 'peace';
  warm?: boolean;
  plates?: number;
  signs?: Readonly<Record<string, number>>;
  mood: Mood = 'calm';
  hurt = 0;
  touched = 0;
  private eyes: Partial<Expression> | null = null;
  private gaze: readonly [number, number] | null = null;
  private left = 0;
  private rate: number;
  private emit: ((m: MoteSpec) => void) | null = null;
  private point = new THREE.Vector3();
  private turnBy = new THREE.Quaternion();
  private joints: { pivot: THREE.Object3D; at: THREE.Vector3 }[] = [];
  private byName = new Map<string, THREE.Object3D>();

  constructor(private group: THREE.Object3D, joints: ReadonlyMap<string, THREE.Object3D>, readonly seed = 0, boss = false, private face?: Face) {
    this.rate = boss ? RATE.boss : RATE.other;
    this.left = this.rate / 2;
    this.t = (seed * 0.61803) % 7;
    for (const [name, pivot] of joints) {
      this.byName.set(name, pivot);
      this.joints.push({ pivot, at: pivot.position.clone() });
    }
  }

  /** Explicit polarity, not an ambiguous hit flash or a health delta. The latest intention wins. */
  reactToIntention(positive: boolean) {
    this.hurt = positive ? 0 : HURT_SECONDS;
    this.touched = positive ? TOUCHED_SECONDS : 0;
  }

  play(motion: Motion | undefined, input: RigInput, emit: ((m: MoteSpec) => void) | null) {
    const blow = input.flash > this.flash + 0.001, love = input.warm || input.health > this.health + 1e-4;
    Object.assign(this, input);
    this.hurt = !input.imagination && blow && !love ? HURT_SECONDS : Math.max(0, this.hurt - input.dt);
    this.touched = !input.imagination && blow && love ? TOUCHED_SECONDS : Math.max(0, this.touched - input.dt);
    this.mood = input.imagination && this.touched > 0 ? 'happy'
      : moodOf(input.kin ?? (input.allied ? 'friend' : 'hostile'), input.health, input.pulse, this.hurt, this.touched);
    this.eyes = this.gaze = null;
    this.t += input.dt;
    this.left = Math.min(this.rate, this.left + input.dt * this.rate);
    this.emit = emit;
    for (const { pivot, at } of this.joints) {
      pivot.position.copy(at);
      pivot.rotation.set(0, 0, 0);
      pivot.scale.setScalar(1);
    }
    motion?.(this);
    this.emit = null;
    this.face?.play(input.dt, this.mood, this.gaze, this.eyes, input.prismaJoy);
  }

  mirrorPose(source: Rig, joy: number) {
    this.t = source.t;
    this.dt = source.dt;
    this.mood = source.mood;
    for (const [name, pivot] of this.byName) {
      const other = source.byName.get(name);
      if (!other) continue;
      pivot.position.copy(other.position);
      pivot.quaternion.copy(other.quaternion);
      pivot.scale.copy(other.scale);
    }
    if (this.face && source.face) this.face.mirror(source.face);
    else this.face?.play(source.dt, source.mood, source.gaze, source.eyes, joy);
  }

  look(x: number, y = 0) { this.gaze = [x, y]; }

  express(face: Partial<Expression>) { this.eyes = { ...this.eyes, ...face }; }

  blink(seconds?: number) { this.face?.blink(seconds); }

  turn(joint: string, x: number, y = 0, z = 0) { this.byName.get(joint)?.rotation.set(x, y, z); }

  shift(joint: string, x: number, y: number, z: number) {
    const pivot = this.byName.get(joint);
    if (pivot) pivot.position.set(pivot.position.x + x * TX, pivot.position.y + y * TX, pivot.position.z + z * TX);
  }

  grow(joint: string, x: number, y = x, z = x) { this.byName.get(joint)?.scale.set(x, y, z); }

  wave(hertz: number, phase = 0) { return Math.sin((this.t * hertz + phase) * Math.PI * 2); }

  every(seconds: number, phase = 0) {
    return Math.floor(this.t / seconds + phase) !== Math.floor((this.t - this.dt) / seconds + phase);
  }

  mote(joint: string | null, at: Triple, m: RigMote) {
    if (!this.emit || this.left < 1) return;
    this.left--;
    const host = (joint && this.byName.get(joint)) || this.group;
    const spread = (m.spread ?? 0) * TX, drift = m.drift ?? 0;
    const jitter = (by: number) => (fx.random() - 0.5) * 2 * by;
    host.updateWorldMatrix(true, false);
    this.point.set(at[0] * TX + jitter(spread), at[1] * TX + jitter(spread), at[2] * TX + jitter(spread));
    host.localToWorld(this.point);
    const { x, y, z } = this.point;
    this.group.getWorldQuaternion(this.turnBy);
    this.point.set(...(m.v ?? [0, 0, 0])).applyQuaternion(this.turnBy);
    const vx = this.point.x + jitter(drift), vy = this.point.y + jitter(drift), vz = this.point.z + jitter(drift);
    const pace = Math.hypot(vx, vy, vz);
    this.emit({
      x, y, z, vx, vy, vz, color: m.color, size: m.size * TX, life: Math.min(MOTE_LIFE_MAX, m.life), calm: !m.falls,
      ...(m.len && pace > 0.01 ? { len: m.len * TX, dir: { x: vx / pace, y: vy / pace, z: vz / pace } } : {}),
    });
  }
}

export const jointed = (parts: readonly ModelPart[], joint: string) =>
  parts.filter(p => p.joint === joint && !p.name && !p.parent && !p.glow && !p.inlay);
