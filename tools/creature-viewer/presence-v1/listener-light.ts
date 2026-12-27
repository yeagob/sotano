import { TX, type ModelPart } from '../../../src/enemies/types';
import { memory, toward } from '../../../src/render/ease';
import type { Motion } from '../../../src/render/rig';
import { pal, type PalToken } from '../../../src/content/palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

export const listenerLight: ModelPart[] = [
  box([0, 1.5, -0.5], [10.5, 3, 8.5], 'bone.faded', { name: 'body' }),
  ...on('robe', [
    box([0, 7, -0.5], [8.5, 9, 6.5], 'bone.dim'),
    box([0, 14.5, -0.5], [7, 8, 5.5], 'bone.dim'),
    box([0, 20, -0.5], [8.5, 5.5, 6], 'bone.dim'),
    box([0, 22.75, -0.5], [7, 2, 7], 'bone.paper'),
    box([-4.5, 18, 0.75], [2.5, 6.5, 4], 'bone.dim'),
    box([-2.5, 16, 3.5], [5, 2, 2], 'bone.paper'),
    box([0, 25, -0.5], [3.5, 3.5, 3.5], 'bone.faded'),
  ]),
  ...on('ear', [
    box([-0.5, 34, -0.5], [9, 7.5, 3], 'bone.faded'),
    box([1, 28.75, -0.5], [5, 5, 2.5], 'bone.faded'),
    box([-0.25, 37.75, 0.5], [6, 1.5, 4.5], 'bone.paper'),
    box([-4, 36.25, 0.25], [2.5, 2.5, 3.5], 'bone.paper'),
    box([-5.25, 33, 0.75], [2, 5, 5], 'bone.paper'),
    box([-3.25, 29.75, 0.5], [2.5, 2.5, 4], 'bone.paper'),
    box([-1.25, 27.75, 0.5], [2.5, 2.5, 3.5], 'bone.paper'),
    box([1, 26.5, 1], [3.5, 3, 4], 'bone.paper'),
    box([3.75, 36.25, 0.5], [2.5, 2.5, 3.5], 'bone.paper'),
    box([0.25, 28.75, 1.25], [1.5, 2.5, 1.25], 'copper.dark'),
    box([-1, 30.5, 1.25], [1.5, 2, 1.5], 'copper.dark'),
    box([-2.25, 33.25, 1.25], [1.5, 4.5, 2], 'copper.dark'),
    box([0, 35.5, 1.25], [4, 1.5, 1.75], 'copper.dark'),
    box([2.25, 33.75, 1.25], [1.5, 3.5, 1.5], 'copper.dark'),
    box([0.75, 32.5, 1.25], [2, 1.5, 2.25], 'copper.base'),
  ]),
  ...on('hand', [
    box([4.75, 20.25, 0.25], [2.5, 4.5, 2.5], 'bone.dim'),
    box([5.25, 24.75, 0.5], [2, 5, 2.5], 'bone.dim'),
    box([6, 29, 1], [1, 5, 3], 'bone.paper'),
  ]),
];

export const listenerJoints = {
  robe: [0, 3.5 * TX, -0.5 * TX], ear: [0, 25.5 * TX, 0], hand: [4.75 * TX, 20.5 * TX, 0.25 * TX],
} as const;

const HUSH = 7;
const state = memory({ near: 0, shut: 0 });
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

export const listenerMotion: Motion = r => {
  const own = state(r), silent = r.signs?.silent ?? 0, leaving = r.signs?.leaving ?? 0;
  own.near = toward(own.near, r.touched > 0 ? 1 : 0, r.touched > 0 ? 12 : 2.5, r.dt);
  own.shut = toward(own.shut, r.hurt > 0 || silent ? 1 : 0, r.hurt > 0 ? 16 : 3, r.dt);
  const open = 1 - own.shut, at = r.t % HUSH;
  const seek = (smooth(at / 0.9) - smooth((at - 2.8) / 0.9)) - (smooth((at - 3.9) / 0.9) - smooth((at - 6.1) / 0.9));
  const breath = r.wave(0.16), sink = smooth(leaving / 0.75);
  const lean = (0.1 + 0.02 * breath + 0.2 * own.near) * open + 0.3 * own.shut;
  const yaw = 0.3 * seek * open * (1 - own.near) - 0.45 * own.shut, tilt = -0.12 * seek * open + 0.16 * own.near - 0.14 * own.shut;
  const fall = -20.5 * sink;
  r.grow('robe', 1, 1 + 0.012 * breath - 0.9 * sink, 1);
  r.turn('ear', lean * (1 - sink), yaw * (1 - sink), tilt * (1 - sink));
  r.shift('ear', 0, fall + 0.25 * breath, 0);
  r.turn('hand', 0.06 * own.near + 0.34 * own.shut, -0.5 * own.shut, 0.08 * own.near + 0.2 * own.shut);
  r.shift('hand', -1.5 * sink, -16 * sink, 0);
  if (sink) r.grow('hand', 1, 1 - 0.5 * sink);
  if (own.near > 0.5 && r.every(0.3)) {
    r.mote('ear', [-0.5, 7, 9], { color: pal('copper.hi'), size: 0.9, life: 0.7, spread: 3, v: [0, 0, -0.6] });
  }
  if (leaving > 0.1 && r.every(0.22)) r.mote('ear', [0, 6, 2], { color: pal('bone.paper'), size: 0.9, life: 1.1, spread: 3, v: [0, 0.35, 0] });
};

export default { model: listenerLight, joints: listenerJoints, motion: listenerMotion };
