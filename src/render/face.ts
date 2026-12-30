import * as THREE from 'three';
import { pal } from '../content/palette';
import { TX, type ModelPart } from '../enemies/types';
import { EYE_GLOW_SIZE } from './eye-glow';

export type Mood = 'calm' | 'attack' | 'hurt' | 'touched' | 'furious' | 'soft' | 'friend' | 'afraid' | 'happy';

export interface Expression {
  open: number;
  slant: number;
  cheek: number;
}

export interface FaceStyle {
  blink?: number;
  glance?: number;
  reach?: number;
  moods?: Partial<Record<Mood, Partial<Expression>>>;
}

export const FURIOUS_UNDER = 0.25;
export const SOFT_OVER = 0.75;
export const HURT_SECONDS = 0.45;
export const TOUCHED_SECONDS = 0.8;

const BASE: Record<Mood, Expression> = {
  calm: { open: 1, slant: 0, cheek: 0 },
  attack: { open: 0.82, slant: 0.6, cheek: 0 },
  hurt: { open: 0.5, slant: 0.35, cheek: 0.28 },
  touched: { open: 1, slant: -0.45, cheek: 0 },
  furious: { open: 0.86, slant: 0.95, cheek: 0.05 },
  soft: { open: 0.84, slant: -0.5, cheek: 0.14 },
  friend: { open: 0.88, slant: -0.25, cheek: 0.24 },
  afraid: { open: 1, slant: -0.7, cheek: 0 },
  // Joy lifts both cheeks into relaxed, level smiling eyes, never the sad inner tilt of touched.
  happy: { open: 0.94, slant: 0, cheek: 0.66 },
};
const PACE: Record<Mood, { blink: number; glance: number; lid: number }> = {
  calm: { blink: 1, glance: 1, lid: 0.16 },
  attack: { blink: 4, glance: 0, lid: 0.12 },
  hurt: { blink: 4, glance: 0, lid: 0.12 },
  touched: { blink: 0.4, glance: 0, lid: 0.3 },
  furious: { blink: 1.8, glance: 0.55, lid: 0.12 },
  soft: { blink: 0.8, glance: 1.5, lid: 0.5 },
  friend: { blink: 0.9, glance: 1.2, lid: 0.3 },
  afraid: { blink: 0.6, glance: 0.4, lid: 0.12 },
  happy: { blink: 1.4, glance: 0, lid: 0.18 },
};
const RATE: Record<Mood, number> = { calm: 4, attack: 12, hurt: 30, touched: 12, furious: 6, soft: 3, friend: 4, afraid: 14, happy: 20 };
const EYE_NAMES = new Set(['eye', 'tell', 'core']);

interface Eye {
  spot: THREE.BufferAttribute;
  from: number;
  corners: number[];
  fitted?: boolean;
  at: readonly [number, number, number];
  half: readonly [number, number, number];
  wide: 0 | 2;
  inner: number;
  room: readonly [number, number, number, number];
  halo?: THREE.Sprite;
  details: { node: THREE.Object3D; at: THREE.Vector3; scale: THREE.Vector3 }[];
}

export interface EyeSeat { fitted?: boolean; part: ModelPart; spot: THREE.BufferAttribute; from: number; count?: number; at: readonly [number, number, number]; halo?: THREE.Sprite; mesh?: THREE.Mesh }

export const isEye = (p: ModelPart) => p.eye ?? (!!p.glow && !!p.name && EYE_NAMES.has(p.name));

const socketOf = (eye: ModelPart, model: readonly ModelPart[], wide: 0 | 2) => {
  if (eye.rot || eye.tilt) return undefined;
  const deep = wide === 0 ? 2 : 0;
  return model.filter(p => p !== eye && p.color === pal('ink.void') && !p.rot && !p.tilt && p.joint === eye.joint
    && [wide, 1].every(k => Math.abs(p.pos[k]! - eye.pos[k]!) + eye.size[k]! / 2 <= p.size[k]! / 2 + 1e-4)
    && Math.abs(p.pos[deep]! - eye.pos[deep]!) <= (p.size[deep]! + eye.size[deep]!) / 2 + 1e-4)
    .sort((a, b) => a.size[wide]! - b.size[wide]!)[0];
};

export class Face {
  private eyes: Eye[];
  private now: Expression = { ...BASE.calm };
  private gaze = [0, 0];
  private aim = [0, 0];
  private arch = 0;
  private lid = 0;
  private shut = 0;
  private count = 0;
  private nextBlink: number;
  private nextGlance: number;
  private last = '';

  constructor(seats: readonly EyeSeat[], model: readonly ModelPart[], private style: FaceStyle = {}, private seed = 0) {
    const eyes = seats.map(({ part, spot, from, count: pairedCount, at, halo, mesh, fitted }): Eye => {
      const wide = part.size[0] < part.size[2] - 1e-6 ? 2 : 0;
      const socket = socketOf(part, model, wide);
      const room = (k: 0 | 1 | 2, sign: number) => socket ? Math.max(0, Math.min(1.5 * TX, socket.size[k]! / 2 - part.size[k]! / 2 + sign * (socket.pos[k]! - part.pos[k]!))) : 0;
      const mate = seats.filter(s => s.part !== part && s.part.joint === part.joint && Math.abs(s.part.pos[1] - part.pos[1]) <= 1.5 * TX)
        .sort((a, b) => Math.abs(a.part.pos[0] - part.pos[0]) - Math.abs(b.part.pos[0] - part.pos[0]))[0];
      const count = mesh ? spot.count : pairedCount ?? 24;
      const corners = Array.from({ length: count * 3 }, (_, i) => {
        const axis = i % 3, n = from + Math.floor(i / 3);
        return ((axis === 0 ? spot.getX(n) : axis === 1 ? spot.getY(n) : spot.getZ(n)) - at[axis]!) / (part.size[axis]! / 2);
      });
      return {
        spot, from, at, halo, wide, corners, fitted, details: (mesh?.children ?? []).filter(node => node instanceof THREE.Mesh).map(node => ({ node, at: node.position.clone(), scale: node.scale.clone() })), half: [part.size[0] / 2, part.size[1] / 2, part.size[2] / 2],
        inner: wide === 0 && mate ? Math.sign(mate.part.pos[0] - part.pos[0]) : 0,
        room: [room(wide, -1), room(wide, 1), room(1, -1), room(1, 1)],
      };
    });
    const least = (i: number) => Math.min(...eyes.map(e => e.room[i]!));
    const shared = [least(0), least(1), least(2), least(3)] as const;
    this.eyes = eyes.map(e => ({ ...e, room: shared }));
    this.nextBlink = this.wait(style.blink ?? 4);
    this.nextGlance = this.wait(style.glance ?? 3);
  }

  private chance() {
    const n = Math.sin((this.seed * 12.9898 + ++this.count * 78.233) % 6283.18) * 43758.5453;
    return n - Math.floor(n);
  }

  private wait(mean: number) { return mean * (0.6 + 0.8 * this.chance()); }

  blink(seconds = 0.16) { if (this.lid <= 0) this.lid = this.shut = seconds; }

  play(dt: number, mood: Mood, look: readonly [number, number] | null, given: Partial<Expression> | null, joy?: number) {
    const pace = PACE[mood], { style } = this;
    if ((this.nextBlink -= dt) <= 0) {
      this.nextBlink = this.wait((style.blink ?? 4) * pace.blink);
      this.blink(pace.lid);
    } else this.nextBlink = Math.min(this.nextBlink, 1.4 * (style.blink ?? 4) * pace.blink);
    if (!pace.glance) this.aim = [0, 0];
    else if ((this.nextGlance -= dt) <= 0) {
      const away = this.aim[0] === 0 && this.aim[1] === 0;
      this.aim = away ? [this.chance() < 0.5 ? -1 : 1, (this.chance() - 0.5) * 1.4] : [0, 0];
      this.nextGlance = this.wait((style.glance ?? 3) * pace.glance * (away ? 0.45 : 1));
    }
    const to = { ...BASE[mood], ...style.moods?.[mood], ...given };
    if (joy !== undefined) {
      const happy = { ...BASE.happy, ...style.moods?.happy };
      to.open += (happy.open - to.open) * joy;
      to.slant += (happy.slant - to.slant) * joy;
      to.cheek += (happy.cheek - to.cheek) * joy;
    }
    const near = 1 - Math.exp(-RATE[mood] * dt), turn = 1 - Math.exp(-9 * dt), aim = look ?? this.aim;
    this.now.open += (to.open - this.now.open) * near;
    this.now.slant += (to.slant - this.now.slant) * near;
    this.now.cheek += (to.cheek - this.now.cheek) * near;
    this.arch += ((joy ?? (mood === 'happy' ? 1 : 0)) - this.arch) * near;
    this.gaze[0]! += (Math.max(-1, Math.min(1, aim[0])) * (style.reach ?? 1) - this.gaze[0]!) * turn;
    this.gaze[1]! += (Math.max(-1, Math.min(1, aim[1])) * (style.reach ?? 1) - this.gaze[1]!) * turn;
    this.lid = Math.max(0, this.lid - dt);
    const lid = this.shut && this.lid > 0 ? Math.min(1, 2.2 * Math.sin(Math.PI * this.lid / this.shut)) : 0;
    this.draw(lid);
  }

  mirror(source: Face) {
    this.now.open = source.now.open;
    this.now.slant = source.now.slant;
    this.now.cheek = source.now.cheek;
    this.arch = source.arch;
    this.gaze[0] = source.gaze[0]!;
    this.gaze[1] = source.gaze[1]!;
    const lid = source.shut && source.lid > 0 ? Math.min(1, 2.2 * Math.sin(Math.PI * source.lid / source.shut)) : 0;
    this.draw(lid);
  }

  private draw(lid: number) {
    const open = this.now.open * (1 - lid), { slant, cheek } = this.now, [gx, gy] = this.gaze as [number, number];
    const key = [open, slant, cheek, gx, gy, this.arch].map(v => v.toFixed(2)).join();
    if (key === this.last) return;
    this.last = key;
    for (const { spot, from, at, half, wide, inner, room, halo, details, corners, fitted } of this.eyes) {
      const hw = half[wide], hy = half[1], slim = 1 - 0.18 * Math.abs(gx);
      const dx = gx * ((gx < 0 ? room[0] : room[1]) + hw * 0.18), dy = gy * (gy < 0 ? room[2] : room[3]);
      const low = -hy + 2 * hy * Math.max(cheek, 0.28 * lid);
      // A smiling eye is a small raised arch (∧), not a sad diagonal or a sleepy flat slit.
      // Its middle and ends lie within the original eye height.
      const curve = (px: number) => -0.65 * hy * this.arch * Math.abs(px);
      for (let i = from; i < from + corners.length / 3; i++) {
        const px = corners[(i - from) * 3 + wide]!, py = corners[(i - from) * 3 + 1]!;
        const drop = inner * px * slant > 0 ? 0.62 * Math.abs(slant) : 0;
        const high = Math.max(low + 0.16 * hy, -hy + 2 * hy * open * (1 - drop));
        // Merged Prisma eyes include their catchlight inside the same vertex span.
        const level = fitted ? low + (py + 1) * .5 * (high - low) : py > 0 ? high : low;
        const x = at[wide] + px * hw * slim + dx, y = at[1] + level + dy + curve(fitted ? 1 : px);
        if (wide === 0) spot.setX(i, x); else spot.setZ(i, x);
        spot.setY(i, y);
      }
      // Attached eye details (e.g. Wonder's catchlights) follow the same local lid and gaze.
      // Their normalized position stays on the eye instead of floating above a closed eyelid.
      for (const { node, at: loc, scale } of details) {
        const axis = wide === 0 ? 'x' : 'z', px = loc[axis] / hw;
        const drop = inner * px * slant > 0 ? 0.62 * Math.abs(slant) : 0;
        const high = Math.max(low + 0.16 * hy, -hy + 2 * hy * open * (1 - drop));
        node.position.copy(loc);
        node.position[axis] = loc[axis] * slim + dx;
        node.position.y = low + (loc.y + hy) / (2 * hy) * (high - low) + dy + curve(px);
        node.scale.copy(scale);
        node.scale[axis] *= slim;
        node.scale.y *= (high - low) / (2 * hy);
      }
      spot.needsUpdate = true;
      halo?.scale.setScalar(EYE_GLOW_SIZE * (0.4 + 0.6 * Math.min(1, open)));
    }
  }
}

export const moodOf = (kin: 'hostile' | 'friend' | 'peace', health: number, pulse: number, hurt: number, touched: number): Mood =>
  hurt > 0 ? 'hurt' : touched > 0 ? 'touched' : kin === 'friend' ? 'friend'
    : kin === 'peace' ? health < FURIOUS_UNDER ? 'afraid' : 'calm'
      : pulse > 0.12 ? 'attack' : health < FURIOUS_UNDER ? 'furious' : health > SOFT_OVER ? 'soft' : 'calm';
