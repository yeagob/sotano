import { pal, type PalToken } from '../palette';
import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion, Rig } from '../../render/rig';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

export const VIGIL_FACE = 16.75 * TX;
const TIP = 5.75;
const flame = ([x, y, z]: Triple, s: number): ModelPart[] => {
  const lit = (joint: string, pos: Triple, size: Triple, token: PalToken) =>
    box([x + pos[0] * s, y + pos[1] * s, z + pos[2] * s], [size[0] * s, size[1] * s, size[2] * s], token, { glow: true, joint });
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

const pair = (make: (s: 1 | -1) => ModelPart) => [make(-1), make(1)];
export const vigilLight: ModelPart[] = [
  ...pair(s => box([s * 2.75, 1, 7.25], [3.25, 2, 3.5], 'copper.hi')),
  box([0, 1.5, 0.5], [13.75, 1.5, 12.75], 'bone.paper'),
  box([0, 4, 0.5], [13, 4, 12], 'cloth.hi', { name: 'body' }),
  box([0, 7, 0.25], [11.5, 3.5, 10.5], 'copper.hi'),
  box([-4.25, 4.25, 6.5], [4, 3.25, 0.75], 'bone.dim'),
  box([4.25, 4.25, 6.5], [4, 3.25, 0.75], 'bone.dim'),
  box([6.5, 4.25, 0.5], [0.75, 3.25, 4.5], 'bone.dim'),
  box([-6.5, 4.25, 0.5], [0.75, 3.25, 4.5], 'bone.dim'),
  ...on('chest', [
    box([0, 10.25, -0.75], [9.75, 4.5, 8], 'cloth.hi'),
    box([0, 13.75, -0.75], [8.25, 4, 7.25], 'cloth.hi'),
    ...pair(s => box([s * 4.75, 11.25, 1], [2.75, 8, 5], 'cloth.hi', { rot: [-0.12, 0, s * 0.3] })),
    box([-1.75, 12.75, 3.1], [3.25, 3.25, 0.75], 'bone.dim'),
    box([1.75, 13.25, 3], [3, 2.75, 0.75], 'copper.hi'),
    box([0, 9.5, 3.75], [4.75, 2.75, 2.75], 'bone.paper'),
  ]),
  ...on('hood', [
    box([0, 20.25, -4], [7.75, 9, 2.25], 'cloth.hi'),
    ...pair(s => box([s * 4.75, 20, -0.5], [2, 6.75, 7.25], 'cloth.hi')),
    ...pair(s => box([s * 3.4, 23.95, -0.5], [4, 2, 6.9], 'cloth.hi', { rot: [0, 0, -s * 0.8] })),
    box([0, 25.25, -0.5], [6, 2, 7.5], 'cloth.hi'),
    box([0, 20, -2.5], [7.5, 8, 1], 'cloth.cuff'),
    ...pair(s => box([s * 4.25, 20, 3.25], [1.5, 6, 1.25], 'bone.paper')),
    ...pair(s => box([s * 3.2, 23.4, 3.25], [3.25, 1.4, 1.15], 'bone.paper', { rot: [0, 0, -s * 0.8] })),
    box([0, 24.4, 3.25], [4.75, 1.4, 1.35], 'bone.paper'),
    box([0, 16.75, 2.5], [7.75, 1.5, 2.5], 'bone.paper'),
    box([1.75, 26.75, -1.25], [5, 1.75, 5], 'cloth.hi'),
    box([5, 26.25, -1.25], [4.25, 2, 3.5], 'cloth.hi', { rot: [0, 0, -0.6] }),
  ]),
  ...on('tassel', [
    box([7, 22.75, -1.25], [0.75, 4, 0.75], 'bone.paper'),
    box([7, 20.5, -1.25], [2.25, 2.5, 2.25], 'copper.hi'),
  ]),
  ...flame([0, 16.75, 1.25], 0.8),
];
export const vigilJoints = {
  chest: blocks([0, 9.5, 0]), hood: blocks([0, 16, -0.5]), tassel: blocks([7, 24.75, -1.25]),
  flame: blocks([0, 16.75, 1.25]), tip: blocks([0, 16.75 + TIP * 0.8, 1.25]),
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
  const own = sense(r), breath = r.wave(0.15), rest = (1 - own.glad) * (1 - own.small);
  const rise = 1 + 0.014 * breath + 0.04 * own.glad - 0.07 * own.small, up = 6.5 * (rise - 1);
  const nod = 0.03 * r.wave(0.08) * rest - 0.08 * own.glad + 0.2 * own.small, lean = 0.05 * r.wave(0.065, 0.2) * rest + 0.07 * own.glad;
  r.grow('chest', 1, rise, 1);
  r.shift('hood', 0, up, 0);
  r.turn('hood', nod, 0, lean);
  const knot = swing([7, 8.75, -0.75], nod, lean), light = swing([0, 0.75, 1.75], nod, lean);
  r.shift('tassel', knot[0], knot[1] + up, knot[2]);
  r.turn('tassel', 0.05 * r.wave(0.19), 0, 0.07 * r.wave(0.23) + 0.3 * own.glad * r.wave(0.9));
  burn(r, own, 0.8, 0.4, [light[0], light[1] + up, light[2]], nod, lean);
};
