import { TX, type ModelPart } from '../../../src/enemies/types';
import { memory, toward } from '../../../src/render/ease';
import type { Motion } from '../../../src/render/rig';
import { pal, type PalToken } from '../../../src/content/palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

const TILT = 0.7;
const quarter = (n: number) => Math.round(n * 4) / 4;
const inked = (x: number, along: number, size: Triple, token: PalToken): ModelPart =>
  box([x, quarter(19.5 + 0.45 * Math.cos(TILT) - along * Math.sin(TILT)), quarter(5.5 + 0.45 * Math.sin(TILT) + along * Math.cos(TILT))], size, token, { rot: [TILT, 0, 0] });

export const cartographerLight: ModelPart[] = [
  box([0, 13.75, -0.5], [6, 3, 5], 'mat.rootbark.hi', { name: 'body' }),
  box([0, 9.5, -0.5], [0.5, 7, 0.5], 'bone.faded'),
  box([0, 5, -0.5], [1.5, 3, 1.5], 'brass.base'),
  ...on('legL', [
    box([-3.75, 7, 1.5], [1.5, 14, 1.5], 'mat.rootbark.hi', { rot: [-0.2, 0, -0.24] }),
    box([-5.25, 0.5, 3], [2.5, 1, 2.5], 'bone.faded'),
  ]),
  ...on('legR', [
    box([3.75, 7, 1.5], [1.5, 14, 1.5], 'mat.rootbark.hi', { rot: [-0.2, 0, 0.24] }),
    box([5.25, 0.5, 3], [2.5, 1, 2.5], 'bone.faded'),
  ]),
  ...on('legB', [
    box([0, 7, -3.5], [1.5, 14, 1.5], 'mat.rootbark.hi', { rot: [0.3, 0, 0] }),
    box([0, 0.5, -5.25], [2.5, 1, 2.5], 'bone.faded'),
  ]),
  ...on('coat', [
    box([0, 19.5, -0.5], [8, 10, 5.5], 'bone.dim'),
    box([0, 25, -0.5], [9.5, 3, 6.5], 'bone.paper'),
    box([2.25, 22, -4.25], [2, 13, 2], 'bone.faded', { rot: [0, 0, -0.35] }),
    box([4.5, 28.25, -4.25], [2.5, 1.5, 2.5], 'brass.dark', { rot: [0, 0, -0.35] }),
    box([-4.75, 20.25, 1], [2.5, 3, 6.5], 'bone.dim', { rot: [0.25, 0, 0] }),
    box([-4.5, 19, 4.25], [1.5, 2, 2], 'bone.paper'),
  ]),
  ...on('chart', [
    box([0, 19.5, 5.5], [8, 0.5, 6.5], 'bone.paper', { rot: [TILT, 0, 0] }),
    box([0, 21.5, 3], [9, 1.25, 1.25], 'bone.faded', { rot: [TILT, 0, 0] }),
    box([0, 17.25, 8], [9, 1.25, 1.25], 'bone.faded', { rot: [TILT, 0, 0] }),
    inked(-2, -1, [2, 0.5, 1.5], 'cloth.hi'),
    inked(2, -0.25, [1.5, 0.75, 2.5], 'cloth.hi'),
    inked(-0.5, 2, [2, 0.5, 1], 'cloth.hi'),
    inked(0.25, -1, [2.5, 0.25, 0.5], 'cloth.base'),
  ]),
  ...on('dial', [
    box([0, 28, -0.5], [3, 4, 3], 'bone.faded'),
    box([0, 33.5, -0.5], [9.5, 5.5, 2], 'brass.base'),
    box([0, 33.5, -0.5], [5.5, 9.5, 2.25], 'brass.base'),
    box([0, 33.5, -0.5], [7.75, 7.75, 1.75], 'brass.dark'),
    box([0, 33.5, 0.5], [7.5, 4, 1], 'bone.paper'),
    box([0, 33.5, 0.5], [4, 7.5, 1.25], 'bone.paper'),
  ]),
  ...on('needle', [
    box([0, 35, 1.5], [1, 3, 0.5], 'cloth.hi'),
    box([0, 32, 1.5], [1, 3, 0.5], 'ink.ash'),
    box([0, 33.5, 1.5], [1.5, 1.5, 1], 'brass.dark'),
  ]),
  ...on('arm', [
    box([5.25, 22.25, -0.25], [2.5, 6.5, 3], 'bone.dim'),
    box([5.25, 18, 0], [2, 2.5, 2], 'bone.paper'),
    box([5.25, 13.5, 0], [1, 7, 1], 'brass.base'),
    box([5.25, 10, 0], [1.5, 1, 1.5], 'brass.hi'),
  ]),
];

export const cartographerJoints = {
  legL: [-2 * TX, 13.5 * TX, 0], legR: [2 * TX, 13.5 * TX, 0], legB: [0, 13.5 * TX, -1.5 * TX], coat: [0, 14.5 * TX, -0.5 * TX],
  chart: [0, 21 * TX, 3 * TX], dial: [0, 27 * TX, -0.5 * TX], needle: [0, 33.5 * TX, 1.5 * TX], arm: [5.25 * TX, 24.5 * TX, -0.25 * TX],
} as const;

const SIGHT = 9;
const state = memory({ near: 0, shut: 0, spin: 0, speed: 0, turns: 0 });
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

export const cartographerMotion: Motion = r => {
  const own = state(r), silent = r.signs?.silent ?? 0, leaving = r.signs?.leaving ?? 0;
  if (r.touched > 0 && own.near < 0.3 && own.turns === 0) own.turns = 1;
  if (r.touched <= 0) own.turns = 0;
  own.near = toward(own.near, r.touched > 0 ? 1 : 0, r.touched > 0 ? 10 : 2.2, r.dt);
  own.shut = toward(own.shut, r.hurt > 0 || silent ? 1 : 0, r.hurt > 0 ? 14 : 2.6, r.dt);
  const open = 1 - own.shut, fold = smooth(leaving / 0.6), at = r.t % SIGHT;
  const sight = (smooth((at - 1) / 0.9) - smooth((at - 4.2) / 0.9)) * open * (1 - fold);
  const read = (1 - sight) * open * (1 - fold) * (1 - own.near);
  const goal = own.shut * Math.PI + sight * 0.7 - 0.35 * read;
  own.speed += ((goal - own.spin) * 26 - own.speed * 3.2) * Math.min(0.05, r.dt);
  own.spin += own.speed * Math.min(0.05, r.dt);
  const whirl = r.touched > 0 ? Math.PI * 2 * smooth((0.8 - r.touched) / 0.75) : 0;
  const bow = 0.3 * read + 0.42 * own.shut - 0.12 * own.near - 0.16 * fold, turn = -0.22 * sight;
  const breath = r.wave(0.17);
  r.turn('coat', 0.012 * breath);
  r.turn('dial', bow, turn, 0);
  r.shift('needle', 2 * turn, -2 * bow, 6.5 * bow);
  r.turn('needle', bow, turn, -own.spin - whirl - leaving * 9);
  r.turn('arm', -1.42 * sight - 0.35 * own.near + 0.12 * own.shut, 0.12 * sight, 0.05 * own.shut);
  const rolled = Math.max(own.shut, fold);
  r.turn('chart', -0.14 * own.near + 0.72 * rolled - 0.015 * breath);
  r.grow('chart', 1, 1, 1 - 0.55 * rolled);
  const rise = 0.35 * fold;
  r.turn('legL', 0.17 * fold, 0, 0.2 * fold);
  r.turn('legR', 0.17 * fold, 0, -0.2 * fold);
  r.turn('legB', -0.26 * fold);
  for (const joint of ['legL', 'legR', 'legB', 'coat', 'chart', 'arm', 'dial', 'needle'] as const) r.shift(joint, 0, rise, 0);
  if (own.near > 0.4 && r.every(0.35)) r.mote('chart', [0, 1, 3], { color: pal('cloth.hi'), size: 0.9, life: 0.9, spread: 3, v: [0, 0.4, 0] });
  if (leaving > 0.1 && r.every(0.22)) r.mote('chart', [0, 0, 3], { color: pal('bone.paper'), size: 1, life: 1, spread: 4, v: [0, 0.35, 0.1] });
};

export default { model: cartographerLight, joints: cartographerJoints, motion: cartographerMotion };
