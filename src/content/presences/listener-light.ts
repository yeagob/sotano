import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

const TIP = 22;
const ear = (side: 1 | -1) => on(side > 0 ? 'left' : 'right', [
  box([3.75, 10.75, -1.25], [6.5, 7, 4], 'bone.faded'),
  box([3, 5.75, side > 0 ? -1.25 : -1.5], [5, 7, 3.25], 'bone.faded', { rot: [0, 0, -0.75] }),
  box([3.75, 10.75, -4], [5, 5.5, 2.5], 'bone.dim'),
  box([2, 13.5, 0.75], [3.5, 2, 4], 'bone.paper', { rot: [0, 0, 0.75] }),
  box([4.25, 15.25, 1], [4, 2, 4], 'bone.paper'),
  box([6.75, 13.5, 0.75], [4, 2, 4], 'bone.paper', { rot: [0, 0, -0.8] }),
  box([7.75, 10, 1], [2, 5, 4], 'bone.paper'),
  box([4.5, 4.75, 0.75], [2, 10, 4], 'bone.paper', { rot: [0, 0, -0.78] }),
  box([1.25, 3, 0.5], [2.5, 4, 4], 'bone.paper'),
  box([0.75, 8.5, 0.5], [1, 8, 3], 'bone.paper'),
  box([4, 10.25, 0.25], [6.5, 6.75, 2], 'copper.hi'),
  box([3.5, 12.5, 1], [3.5, 1.5, 2.5], 'copper.dark'),
  box([5.5, 10.5, 0.75], [1.5, 4, 2.5], 'copper.dark'),
  box([4, 7.75, 1], [1.5, 3.5, 2.5], 'copper.dark', { rot: [0, 0, -0.8] }),
  box([2.75, 5.75, 0.75], [1.5, 3, 2.5], 'copper.dark'),
  box([1.75, 8.75, 1], [1.5, 2.5, 2.5], 'copper.dark'),
].map(p => ({ ...p, pos: [p.pos[0] * side, p.pos[1] + TIP * TX, p.pos[2]] as Triple, ...(p.rot ? { rot: [0, 0, p.rot[2] * side] as Triple } : {}) })));

export const listenerLight: ModelPart[] = [
  box([0, 1.25, -0.5], [11.5, 2.5, 9.5], 'bone.faded', { name: 'body' }),
  ...on('robe', [
    box([0, 5, -0.5], [10.25, 6, 8.25], 'bone.faded'),
    box([0, 10.5, -0.5], [9.25, 6, 7.25], 'bone.faded'),
    box([0, 15.5, -0.5], [8, 5.5, 6.25], 'bone.faded'),
    box([0, 18.75, -0.25], [10.5, 2.5, 7.5], 'bone.dim'),
    box([0, 20.5, -0.5], [7, 2, 6], 'bone.paper'),
    box([0, 22.75, -0.75], [3.5, 4, 4], 'bone.faded'),
    box([-4.25, 14.75, 1.75], [3, 7, 4], 'bone.dim', { rot: [-0.2, 0, 0.18] }),
    box([4.25, 14.75, 1.75], [3, 7, 4], 'bone.dim', { rot: [-0.2, 0, -0.18] }),
    box([0, 13, 3.5], [6, 2.5, 4], 'bone.paper'),
  ]),
  ...on('spine', [box([0, TIP + 7.25, -0.5], [3, 11, 2.75], 'bone.faded')]),
  ...ear(1),
  ...ear(-1),
];

const hinge = [0, (TIP + 1) * TX, 3 * TX] as const;
export const listenerJoints = { robe: [0, 3.5 * TX, -0.5 * TX], spine: hinge, left: hinge, right: hinge } as const;

const HUSH = 7, BEAT = 0.55, HEARD = 0.8;
const state = memory({ near: 0, shut: 0, beat: 0 });
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

export const foldedTurn = (x: number, y: number, z: number, fold: number): Triple => {
  const cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), cf = Math.cos(fold), sf = Math.sin(fold);
  return [
    x + Math.atan2(-sz * sf, cy * cf - sy * cz * sf),
    Math.asin(cy * cz * sf + sy * cf),
    Math.atan2(cy * sz, cy * cz * cf - sy * sf),
  ];
};

export const listenerMotion: Motion = r => {
  const own = state(r), silent = r.signs?.silent ?? 0, leaving = r.signs?.leaving ?? 0;
  const age = HEARD - r.touched;
  own.near = toward(own.near, r.touched > 0 ? 1 : 0, r.touched > 0 ? 9 : 2.2, r.dt);
  own.shut = toward(own.shut, r.hurt > 0 || silent ? 1 : 0, r.hurt > 0 ? 14 : 3, r.dt);
  own.beat = toward(own.beat, r.touched > 0 && age < BEAT ? Math.sin(Math.PI * age / BEAT) : 0, 24, r.dt);
  const open = 1 - own.shut, quiet = open * (1 - own.near), at = r.t % HUSH;
  const one = smooth(at / 0.9) - smooth((at - 2.8) / 0.9), other = smooth((at - 3.6) / 0.9) - smooth((at - 6) / 0.9);
  const breath = r.wave(0.16), sink = smooth(leaving / 0.75), up = 1 - sink;
  const lean = ((0.17 + 0.02 * breath + 0.12 * own.near) * open + 0.44 * own.shut) * up;
  const yaw = (0.14 * (one - other) * quiet - 0.3 * own.shut) * up;
  const tilt = (0.13 * (other - one) * quiet + 0.13 * own.near * open) * up;
  const swell = 1 + 0.09 * own.beat, fall = -20 * sink + 0.25 * breath * up - 6 * (swell - 1);
  const rest = 0.04 * open, shut = 0.62 * own.shut;
  r.grow('robe', 1, 1 + 0.012 * breath - 0.9 * sink, 1);
  r.turn('spine', lean, yaw, tilt);
  r.turn('left', ...foldedTurn(lean, yaw, tilt, -(rest + 0.24 * one * quiet + shut)));
  r.turn('right', ...foldedTurn(lean, yaw, tilt, rest + 0.24 * other * quiet + shut));
  for (const joint of ['spine', 'left', 'right']) {
    r.shift(joint, 0, fall, 0);
    r.grow(joint, swell);
  }
  if (own.near > 0.5 && r.every(0.3)) {
    r.mote('spine', [0, 9, 8], { color: pal('copper.hi'), size: 0.9, life: 0.7, spread: 4, v: [0, 0, -0.6] });
  }
  if (leaving > 0.1 && r.every(0.22)) r.mote('spine', [0, 9, 1], { color: pal('bone.paper'), size: 0.9, life: 1.1, spread: 4, v: [0, 0.35, 0] });
};
