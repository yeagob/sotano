import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

export const elderLight: ModelPart[] = [
  box([0, 1.5, -1], [10, 3, 9], 'limestone.dark', { name: 'body' }),
  box([0, 8, -1.25], [8.5, 11, 7], 'bone.faded'),
  box([0, 13.5, -1.5], [7.5, 3, 8], 'cloth.base'),
  ...on('back', [
    box([0, 18.5, -1.5], [9, 9, 6.5], 'bone.faded', { rot: [0.35, 0, 0] }),
    box([0, 23, -2.5], [8, 5, 6], 'bone.dim', { rot: [0.5, 0, 0] }),
    box([4.5, 19.5, 0.5], [3, 3.5, 6.5], 'bone.faded', { rot: [0.35, 0, 0] }),
    box([-4.5, 18.5, 0.5], [3, 3.5, 6.5], 'bone.faded', { rot: [0.45, 0, 0] }),
    box([-2.75, 16.5, 3.5], [2.5, 2.5, 2.5], 'bone.paper'),
  ]),
  ...on('head', [
    box([0, 24.5, 1.75], [6.5, 6.5, 5.5], 'bone.dim'),
    box([0, 28, 1.5], [7.5, 1.5, 6.5], 'bone.paper'),
    box([0, 24, 4.5], [5, 4.5, 0.5], 'ink.void'),
    box([0, 23.5, 5], [1.5, 2.5, 1], 'bone.faded'),
  ]),
  ...on('brows', [
    box([-1.75, 25.75, 5], [2.5, 1, 1.25], 'bone.paper', { rot: [0, 0, 0.25] }),
    box([1.75, 25.75, 5], [2.5, 1, 1.25], 'bone.paper', { rot: [0, 0, -0.25] }),
  ]),
  ...on('scroll', [
    box([0, 21.5, 5.25], [5.5, 1.5, 1.5], 'bone.paper'),
    box([0, 14.5, 5.25], [4.5, 13, 0.5], 'bone.paper'),
    box([-0.25, 18.75, 5.5], [3, 0.5, 0.5], 'ink.ash'),
    box([0.25, 17, 5.5], [3, 0.5, 0.5], 'ink.ash'),
    box([-0.5, 13.5, 5.5], [2.5, 0.5, 0.5], 'ink.ash'),
    box([0.25, 11.75, 5.5], [3, 0.5, 0.5], 'ink.ash'),
  ]),
  ...on('roll', [
    box([0, 8, 5.25], [5.5, 2, 2], 'bone.dim'),
    box([0, 8, 5.25], [7.5, 1, 1], 'mat.rootbark.base'),
  ]),
  ...on('staff', [
    box([5.5, 17.25, 4], [1.5, 34, 1.5], 'mat.rootbark.hi'),
    box([5.5, 35, 4], [3, 3.5, 3], 'mat.rootbark.base'),
    box([5.5, 36.5, 4], [2, 2, 2], 'mat.rootbark.hi'),
    box([5.5, 31, 4], [2.25, 1, 2.25], 'cloth.hi'),
    box([5.5, 29, 4], [2.25, 1, 2.25], 'cloth.hi'),
    box([5.25, 20, 4], [3, 2.5, 3], 'bone.paper'),
  ]),
];

export const elderJoints = {
  back: [0, 14 * TX, -1.5 * TX], head: [0, 23 * TX, -0.5 * TX], brows: [0, 25.75 * TX, 5 * TX],
  scroll: [0, 22 * TX, 5.25 * TX], roll: [0, 8 * TX, 5.25 * TX], staff: [5.5 * TX, 0, 4 * TX],
} as const;

const LINE = 2.6, TAP = 9;
const state = memory({ near: 0, shut: 0 });
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

export const elderMotion: Motion = r => {
  const own = state(r), silent = r.signs?.silent ?? 0;
  own.near = toward(own.near, r.touched > 0 ? 1 : 0, r.touched > 0 ? 7 : 1.6, r.dt);
  own.shut = toward(own.shut, r.hurt > 0 || silent ? 1 : 0, r.hurt > 0 ? 12 : 2.2, r.dt);
  const open = 1 - own.shut, reading = open * (1 - own.near);
  const line = (r.t % LINE) / LINE, across = line < 0.82 ? -1 + 2 * line / 0.82 : 1 - 2 * smooth((line - 0.82) / 0.18);
  const breath = r.wave(0.13), yaw = 0.16 * across * reading, nod = 0.1 * reading - 0.24 * own.near + 0.26 * own.shut;
  const tap = r.t % TAP, lift = open * (smooth(tap / 0.7) - smooth((tap - 1) / 0.14)) * (tap < 1.2 ? 1 : 0);
  const drop = 0.25 * breath - 0.8 * own.shut;
  r.turn('back', 0.012 * breath + 0.03 * own.shut - 0.04 * own.near);
  for (const joint of ['head', 'brows', 'scroll'] as const) r.shift(joint, 0, drop, 0);
  r.turn('head', nod, yaw, 0);
  const dy = 2.75, dz = 5.5;
  r.shift('brows', dz * yaw, -dz * nod + 0.9 * own.near - 0.6 * own.shut, dy * nod);
  r.turn('brows', nod, yaw, 0);
  const curl = 0.72 * own.shut;
  r.shift('scroll', dz * yaw * 0.9, -dz * nod, -nod);
  r.grow('scroll', 1, 1 - curl, 1);
  r.shift('roll', dz * yaw * 0.9, drop - dz * nod + 14 * curl, -nod);
  r.turn('roll', -5 * curl + 0.08 * breath * open);
  r.shift('staff', 0, 1.25 * lift, 0);
  if (open > 0.6 && tap >= 1.12 && tap - r.dt < 1.12) {
    r.mote('staff', [0, 0.5, 0], { color: pal('limestone.base'), size: 0.9, life: 0.7, spread: 1, drift: 0.25, v: [0, 0.25, 0] });
  }
};
