import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { memory, toward } from '../../render/ease';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

const HIP = 10, TOE = 2.5, HEEL = 1.5;

const leg = (s: -1 | 1): ModelPart[] => {
  const joint = s < 0 ? 'left' : 'right';
  return [
    box([s * 1.75, 5.5, 0], [2, 9, 2.5], 'mat.bough.dark', { joint }),
    box([s * 1.75, 1.25, 0.5], [2.75, 2.5, 4], 'mat.rootbark.dark', { joint }),
    box([s * 1.25, 28.75, 3.25], [1, 1, 0.5], 'bone.paper', { name: 'eye', glow: true, joint: 'head' }),
  ];
};

export const wandererLight: ModelPart[] = [
  box([0, 17, -0.25], [7.5, 14, 5], 'cloth.base', { name: 'body' }),
  box([0, 23.5, -0.25], [9, 3, 6], 'cloth.hi'),
  box([0, 25.5, 0], [6.5, 2, 6], 'copper.hi'),
  box([0.25, 18, -4], [6, 8, 3], 'mat.bough.base'),
  box([0.25, 23, -4.5], [8, 2.5, 2.5], 'copper.base'),
  box([-2.25, 18, 2.25], [1, 10, 0.5], 'mat.bough.base', { rot: [0, 0, 0.35] }),
  ...leg(-1), ...leg(1),
  box([0, 10.5, -0.25], [9.5, 5.5, 7], 'cloth.cuff', { joint: 'hem' }),
  box([0, 29, -0.25], [6, 6, 6], 'cloth.base', { joint: 'head' }),
  box([0, 31.75, -1.5], [4.5, 2, 5], 'cloth.hi', { rot: [0.35, 0, 0], joint: 'head' }),
  box([0, 28.75, 2.5], [4.5, 2, 1], 'ink.void', { joint: 'head' }),
  box([0, 26.75, 3], [4, 2.5, 1.5], 'bone.dim', { joint: 'head' }),
  box([0, 24.75, 3], [2.5, 2.5, 1], 'bone.dim', { joint: 'head' }),
  box([5.5, 16, 3.5], [1, 32, 1], 'mat.bough.hi', { joint: 'staff' }),
  box([4.75, 31.5, 3.5], [3, 1.5, 1.5], 'mat.bough.hi', { joint: 'staff' }),
  box([3.5, 29.75, 3.5], [1.5, 2, 1], 'copper.hi', { joint: 'staff' }),
  box([4.75, 20.25, 1.25], [2, 2.25, 6], 'cloth.hi', { rot: [0.5, 0, 0], joint: 'staff' }),
  box([5.5, 18.5, 3.5], [2, 2, 2], 'bone.dim', { joint: 'staff' }),
  box([-4.5, 19.5, 0], [2, 7.5, 2.5], 'cloth.hi', { joint: 'arm' }),
  box([-4.5, 15.25, 0], [1.5, 1.5, 2], 'bone.dim', { joint: 'arm' }),
];

export const wandererJoints = {
  left: blocks([-1.75, HIP, 0]), right: blocks([1.75, HIP, 0]), hem: blocks([0, 13, -0.25]), head: blocks([0, 26, 0]),
  staff: blocks([4.75, 22, 0]), arm: blocks([-4.5, 23, 0]),
} as const;

const STRIDE = 2.2, REST = 8;
const feel = memory({ joy: 0, hush: 0, pace: 0, step: 0 });
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };
const drop = (a: number) => HIP * Math.cos(a) + (a > 0 ? TOE : HEEL) * Math.abs(Math.sin(a));

export const wandererMotion: Motion = r => {
  const own = feel(r), hushed = r.hurt > 0 || !!r.signs?.silent, leaving = r.signs?.leaving ?? 0;
  own.joy = toward(own.joy, r.touched > 0 ? 1 : 0, r.touched > 0 ? 12 : 3, r.dt);
  own.hush = toward(own.hush, hushed ? 1 : 0, hushed ? 14 : 4, r.dt);
  own.pace = toward(own.pace, Math.min(1, r.speed / 3), 8, r.dt);
  own.step = (own.step + r.dt * STRIDE) % 1;
  const swing = Math.sin(own.step * Math.PI * 2) * 0.55 * own.pace, calm = 1 - own.hush, still = 1 - own.pace;
  const at = r.t % REST, tap = ease(at / 0.35) * ease((0.9 - at) / 0.25) * calm * still * (1 - own.joy);
  const gaze = Math.sin(r.t * Math.PI * 2 / REST) * still * calm, wave = ease(leaving / 0.25);
  r.turn('left', swing);
  r.shift('left', 0, drop(swing) - HIP, 0);
  r.turn('right', -swing);
  r.shift('right', 0, drop(-swing) - HIP, 0);
  r.turn('hem', 0.1 * own.pace + 0.05 * Math.abs(swing), 0, 0.02 * r.wave(0.2) * still);
  r.turn('arm', -0.9 * swing - 0.5 * own.hush, 0, -0.04);
  r.turn('head', 0.08 * own.pace + 0.34 * own.hush - 0.14 * own.joy * calm + 0.25 * Math.sin(Math.PI * Math.min(1, leaving / 0.5)), 0.4 * gaze, 0);
  const lift = 1.6 * tap + 3.5 * Math.max(own.joy * calm, wave) + 1.4 * own.pace * Math.max(0, Math.sin(own.step * Math.PI * 2));
  r.shift('staff', 0, lift, 0);
  if (r.signs?.silent) { r.look(0, -1); r.express({ open: 0.5, slant: -0.2 }); }
  if (own.pace > 0.6 && r.every(0.6)) r.mote(null, [0, 0.5, -2], { color: pal('mat.loam.hi'), size: 0.7, life: 0.6, v: [0, 0.3, -0.3], spread: 2, drift: 0.1 });
  if (leaving > 0 && r.every(0.2)) r.mote(null, [0, 1, 0], { color: pal('mat.loam.hi'), size: 0.8, life: 1, v: [0, 0.4, -0.3], spread: 4, drift: 0.2 });
};
