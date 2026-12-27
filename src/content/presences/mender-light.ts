import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { memory, toward } from '../../render/ease';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

const SEAM: readonly (readonly [Triple, number, number])[] = [
  [[2, 11.25, 3.75], 5, 0.65], [[0.75, 7, 4.25], 6.5, -0.65], [[-1.75, 2.75, 4.5], 4.25, 0.4],
];

export const menderLight: ModelPart[] = [
  box([0, 7.5, -0.25], [9, 14, 7], 'bone.faded', { name: 'body' }),
  box([0, 7.25, 3.5], [8.5, 14, 1], 'bone.paper', { rot: [-0.08, 0, 0] }),
  box([0, 7.25, -4], [8.5, 14, 1], 'bone.dim', { rot: [0.08, 0, 0] }),
  box([-4.75, 7.25, -0.25], [1, 14, 7.5], 'bone.dim', { rot: [0, 0, -0.09] }),
  box([4.75, 7.25, -0.25], [1, 14, 7.5], 'bone.dim', { rot: [0, 0, 0.09] }),
  box([0, 14.75, -0.25], [9.75, 1.75, 7.75], 'mat.rootbark.hi'),
  box([0, 20.25, -0.5], [9, 10, 6.25], 'bone.paper'),
  box([0, 24, -0.5], [11, 3, 7], 'bone.dim'),
  box([0, 19.75, 2.5], [7.5, 9.5, 1.25], 'mat.ashlar.base'),
  box([6, 12.5, 0.25], [2.5, 5.5, 5], 'mat.rootbark.base'),
  box([6.5, 16.75, -0.5], [0.75, 4.5, 2.25], 'living.hi', { rot: [0.2, 0, -0.2] }),
  box([6.5, 16.5, 1.75], [0.75, 3.75, 1.5], 'living.base', { rot: [-0.3, 0, -0.35] }),
  box([7, 13.75, 0.25], [1.25, 2.5, 5.5], 'mat.rootbark.hi'),
  box([-3.25, 13.5, 4.25], [1.5, 3.25, 1.5], 'mat.ashlar.hi'),
  ...SEAM.map(([at, long, lean]) => box(at, [0.75, long, 0.75], 'light.gold', { rot: [-0.08, 0, lean] })),
  ...on('warm', SEAM.map(([[x, y, z], long, lean], i) => box([x, y, z - (i === 2 ? 1.125 : 1)], [1.75, long + 0.75, 0.75], 'light.ember', { rot: [-0.08, 0, lean] }))),
  ...on('head', [
    box([0, 29.25, 0.5], [6.5, 7.5, 6], 'copper.hi'),
    box([0, 33.25, 0], [5, 1.5, 4.5], 'copper.hi'),
    box([0, 28, -1.5], [8, 7.5, 4.5], 'sky.albedo'),
    box([1.25, 32, 3.5], [0.5, 3, 0.75], 'light.gold', { rot: [0, 0, -0.5] }),
    box([0, 25.75, 2.75], [7, 3.25, 3], 'sky.albedo'),
    box([0, 28, 3.75], [1.5, 2.25, 1.5], 'copper.base'),
    box([-1.75, 30.25, 3.75], [2.5, 1, 1], 'sky.albedo', { rot: [0, 0, 0.06] }),
    box([1.75, 30.25, 3.75], [2.5, 1, 1], 'sky.albedo', { rot: [0, 0, -0.06] }),
    box([-1.75, 28.75, 3.5], [1.25, 1.25, 0.5], 'ink.void', { name: 'eye', eye: true }),
    box([1.75, 28.75, 3.5], [1.25, 1.25, 0.5], 'ink.void', { name: 'eye', eye: true }),
  ]),
  ...on('beard', [
    box([0, 21.75, 3], [5, 6, 2], 'sky.albedo'),
    box([0, 16, 3], [2.75, 7, 1.5], 'sky.albedo'),
  ]),
  ...on('left', [
    box([-6, 21.75, 1.25], [3, 4, 5.5], 'bone.dim', { rot: [0.25, 0, -0.15] }),
    box([-6.25, 21, 4], [3.75, 4.5, 1.5], 'sky.albedo', { rot: [0.1, 0, -0.1] }),
    box([-6, 21, 5.5], [2.75, 2, 4.5], 'copper.hi'),
    box([-7.25, 24, 6.25], [2.5, 4.5, 3.5], 'bone.paper'),
    box([-6.25, 26.75, 6.25], [3, 1.5, 2.75], 'mat.ashlar.base'),
    box([-6.25, 24, 8], [0.75, 4.75, 0.5], 'light.gold', { rot: [0, 0, 0.4] }),
  ]),
  box([-5, 24, 6.25], [2.25, 4.25, 3.25], 'mat.ashlar.hi', { joint: 'shard' }),
  ...on('right', [
    box([5.75, 21.5, 0.5], [3, 6.5, 4], 'bone.dim', { rot: [-0.5, 0, 0.2] }),
    box([5.75, 19, 3], [3.5, 1.75, 4], 'sky.albedo', { rot: [-0.7, 0, 0.1] }),
    box([4.25, 19.75, 5.5], [2, 2, 5.25], 'copper.hi', { rot: [-0.15, -0.5, 0] }),
    box([0, 21.5, 7], [6.5, 0.5, 0.5], 'light.gold', { rot: [0, 0, -0.25] }),
  ]),
];

export const menderJoints = {
  head: blocks([0, 25, 0]), beard: blocks([0, 26, 0.5]), left: blocks([-5, 22, 0]), shard: blocks([-5, 24, 6.25]),
  right: blocks([5, 22, 0]), warm: blocks([0, 7, 3.5]),
} as const;

const STITCH = 3.6;
const feel = memory({ joy: 0, hush: 0 });
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const menderMotion: Motion = r => {
  const own = feel(r), hushed = r.hurt > 0 || !!r.signs?.silent, leaving = r.signs?.leaving ?? 0;
  own.joy = toward(own.joy, r.touched > 0 ? 1 : 0, r.touched > 0 ? 12 : 2.4, r.dt);
  own.hush = toward(own.hush, hushed ? 1 : 0, hushed ? 14 : 2.5, r.dt);
  const parting = ease(leaving / 0.3), calm = 1 - own.hush, glad = Math.max(own.joy * calm, parting);
  const hush = own.hush * (1 - parting), rest = calm * (1 - glad);
  const at = r.t % STITCH, touch = ease(at / 0.6) * ease((1.5 - at) / 0.4) * rest;
  const draw = ease((at - 1.3) / 0.7) * ease((STITCH - at) / 0.9) * rest;
  const breath = r.wave(0.16), sway = r.wave(0.21, 0.2), stride = Math.min(1, r.speed) * r.wave(0.8);
  const bow = Math.sin(Math.PI * Math.min(1, leaving / 0.7));

  const yaw = -0.2 * touch - 0.1 * draw, nod = 0.07 * touch - 0.09 * glad + 0.24 * hush + 0.2 * bow;
  r.turn('head', nod, yaw, 0.03 * breath * calm + 0.05 * hush);
  r.turn('beard', -0.035 - 0.03 * sway - 0.06 * draw - 0.12 * glad - 0.1 * hush - 0.12 * bow, yaw * 0.6, 0.055 * sway * calm + 0.05 * draw + 0.05 * stride);

  const lift = 0.3 * breath * rest + 1.25 * glad - 1.25 * hush;
  r.shift('left', 0, lift, 0);
  r.shift('shard', 0.12 * rest * (1 - touch) + 1.1 * hush, lift - 0.5 * hush, 0.25 * hush);
  r.turn('shard', 0, 0, -0.16 * hush);
  r.turn('right', -0.08 * draw - 0.1 * glad + 0.24 * hush, -0.11 * touch + 0.13 * draw + 0.1 * glad + 0.14 * hush, 0.1 * draw + 0.08 * glad);
  r.shift('warm', 0, 0, 0.875 * glad);
  if (r.signs?.silent && !leaving) r.express({ open: 0.55, slant: -0.25 });
  if ((r.touched > 0 && r.every(0.3)) || (leaving > 0 && r.every(0.18))) {
    r.mote(null, [0, 8, 5], { color: pal('light.gold'), size: 0.7, life: 0.9, v: [0, 0.6, 0.2], spread: 2.5, drift: 0.2 });
  }
};
