import { pal, type PalToken } from '../palette';
import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion, Rig } from '../../render/rig';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

export const VIGIL_FLAME = 'vigil-flame';
const TIP = 5.75;
const flame = ([x, y, z]: Triple, s: number): ModelPart[] => {
  const lit = (joint: string, pos: Triple, size: Triple, token: PalToken) =>
    box([x + pos[0] * s, y + pos[1] * s, z + pos[2] * s], [size[0] * s, size[1] * s, size[2] * s], token, { glow: true, joint, name: VIGIL_FLAME });
  return [
    lit('flame', [0, 0.75, 0], [3.5, 1.5, 3.5], 'light.ember'),
    lit('flame', [0, 3, 0], [6, 3.5, 5.5], 'light.gold'),
    lit('flame', [0, 5.25, 0], [4.25, 2.5, 4], 'light.gold'),
    lit('flame', [0, 2.75, 0], [3.75, 2.5, 6.25], 'light.hot'),
    lit('flame', [0, 2.75, 0], [6.75, 2, 3.25], 'light.hot'),
    lit('flame', [0, 2.6, 0], [2, 1.5, 7], 'light.core'),
    lit('tip', [0.5, 7, 0], [2.75, 2, 2.75], 'light.ember'),
    lit('tip', [1.5, 8.5, 0], [1.5, 1.75, 1.5], 'light.ember'),
  ];
};

const PITCH = 0.72;
const shutter = (s: 1 | -1) => on(s > 0 ? 'right' : 'left', [
  box([s * 5.75, 8.75, 6.75], [0.75, 8, 3.75], 'cloth.hi'),
  box([s * 5.75, 10.75, 6.75], [1.25, 2.25, 2.25], 'cloth.base'),
  box([s * 5.75, 7, 6.75], [1.25, 2.25, 2.25], 'cloth.base'),
]);
export const vigilLight: ModelPart[] = [
  ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, z]) =>
    box([x * 3.75, 1, z * 2.75 + 0.25], [2.5, 2, 3], 'mat.rootbark.hi')),
  box([0, 2.75, 0], [12, 1.75, 10], 'copper.base', { name: 'body' }),
  box([0, 8.75, -3.75], [10, 10.5, 1.5], 'bone.dim'),
  box([-4.75, 8.75, 0], [1.25, 10.25, 8.5], 'bone.paper'),
  box([4.75, 8.75, 0], [1.25, 10.25, 8.5], 'bone.paper'),
  box([0, 8.5, -2.75], [8.5, 9.5, 1], 'copper.dark'),
  box([0, 4.25, 4], [9, 1.5, 1.75], 'bone.paper'),
  box([0, 5.25, 4.75], [9.5, 0.75, 2.25], 'copper.hi'),
  box([0, 13.25, 0.25], [10.5, 1.75, 8.75], 'bone.paper'),
  box([-3.5, 11.75, 4], [1.75, 1.75, 1], 'bone.paper'),
  box([3.5, 11.75, 4], [1.75, 1.75, 1], 'bone.paper'),
  box([-5, 9, -0.25], [1.25, 3.5, 3.25], 'light.gold', { glow: true }),
  box([5, 9, -0.25], [1.25, 3.5, 3.25], 'light.gold', { glow: true }),
  ...shutter(-1), ...shutter(1),
  ...on('roof', [
    box([0, 15, 0], [9, 2.25, 7.75], 'bone.dim'),
    box([0, 17, 0], [5, 2.25, 7.25], 'bone.dim'),
    box([-3.5, 17, 0], [10, 1.5, 11.5], 'copper.base', { rot: [0, 0, PITCH] }),
    box([3.5, 17, 0], [10, 1.5, 11.25], 'copper.base', { rot: [0, 0, -PITCH] }),
    box([0, 20, 0], [2.5, 1.5, 12], 'copper.hi'),
    box([-1.5, 21.5, 0], [0.75, 2.25, 1.25], 'copper.dark'),
    box([1.5, 21.5, 0], [0.75, 2.25, 1.25], 'copper.dark'),
    box([0, 22.75, 0], [4.25, 1, 1.5], 'copper.dark'),
  ]),
  ...flame([0, 4.5, 1], 0.85),
];
export const vigilJoints = {
  roof: blocks([-5, 14, 0]), left: blocks([-5.75, 8.75, 5]), right: blocks([5.75, 8.75, 5]),
  flame: blocks([0, 4.5, 1]), tip: blocks([0, 4.5 + TIP * 0.85, 1]),
};

const feel = memory({ glad: 0, small: 0 });
type Feeling = ReturnType<typeof feel>;
const swing = ([x, y, z]: Triple, turn: number, lean: number): Triple => {
  const across = x * Math.cos(lean) - y * Math.sin(lean), up = x * Math.sin(lean) + y * Math.cos(lean);
  return [across - x, up * Math.cos(turn) - z * Math.sin(turn) - y, up * Math.sin(turn) + z * Math.cos(turn) - z];
};

const sense = (r: Rig) => {
  const own = feel(r), hushed = r.hurt > 0 || !!r.signs?.silent, warm = r.touched > 0 && !hushed;
  own.glad = toward(own.glad, warm ? 1 : 0, warm ? 8 : 1.8, r.dt);
  own.small = toward(own.small, hushed ? 1 : 0, hushed ? 9 : 1.6, r.dt);
  return own;
};

const burn = (r: Rig, own: Feeling, s: number, room: number, carry: Triple, turn: number, lean: number) => {
  const breath = r.wave(0.22), wide = 1 + 0.03 * breath + 0.1 * room * own.glad - 0.42 * own.small;
  const tall = 1 + 0.06 * r.wave(0.22, 0.2) + 0.24 * room * own.glad - 0.46 * own.small;
  const drift = lean + 0.05 * r.wave(0.17, 0.3), at = swing([0, TIP * s * tall, 0], turn, drift);
  r.shift('flame', ...carry);
  r.turn('flame', turn, 0, drift);
  r.grow('flame', wide, tall, wide);
  r.shift('tip', carry[0] + at[0], carry[1] + at[1] + TIP * s * (tall - 1), carry[2] + at[2]);
  r.turn('tip', turn, 0, drift + 0.16 * r.wave(0.31) - 0.25 * own.small);
  r.grow('tip', wide, tall, wide);
  if (own.glad > 0.4 && r.every(0.28)) {
    r.mote('tip', [0, 2, 0], { color: pal('light.gold'), size: 0.8, life: 1, spread: 1.5, drift: 0.15, v: [0, 0.7, 0] });
  }
};

export const vigilMotion: Motion = r => {
  const own = sense(r), breath = r.wave(0.16), rest = (1 - own.glad) * (1 - own.small);
  const open = 0.42 + 0.05 * breath * rest + 0.4 * own.glad - 1.2 * own.small;
  r.turn('left', 0, -open, 0);
  r.turn('right', 0, open, 0);
  r.shift('roof', 0, 0.12 + 0.12 * breath * rest + 0.35 * own.glad, 0);
  r.turn('roof', 0, 0, 0.16 * own.glad);
  burn(r, own, 0.85, 0.6, [0.5 * r.wave(0.07) * rest, 0, 0.6 * own.glad - 0.5 * own.small], 0.06 * own.glad, 0.05 * r.wave(0.07, 0.25) * rest);
};

export const vigilSpark: ModelPart[] = flame([0, 0, 0], 0.85);
export const vigilSparkJoints = { flame: blocks([0, 0, 0]), tip: blocks([0, TIP * 0.85, 0]) };
export const vigilSparkMotion: Motion = r => burn(r, sense(r), 0.85, 0.6, [0, 0, 0], 0, 0.05 * r.wave(0.07, 0.25));
