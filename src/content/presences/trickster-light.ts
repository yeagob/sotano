import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

export const tricksterLight: ModelPart[] = [
  box([-1.75, 3.25, 0], [2.5, 6, 2.5], 'ink.bevel', { name: 'body' }),
  box([-1.75, 0.75, 1], [3, 1.5, 5.5], 'copper.dark'),
  box([-1.75, 1.75, 4], [2, 2, 1.5], 'copper.dark'),
  ...on('step', [
    box([2.5, 3.5, 1], [2.5, 6.5, 2.5], 'bone.dim'),
    box([2.5, 0.75, 2], [3, 1.5, 5], 'ink.bevel'),
    box([2.5, 1.75, 4.75], [2, 2, 1.5], 'ink.bevel'),
  ]),
  ...on('coat', [
    box([0, 13, -0.5], [9, 14.5, 6], 'bone.dim'),
    box([-4.25, 9.5, -1], [2.5, 12, 5.5], 'copper.dark'),
    box([0.25, 21.5, -0.5], [10, 3.5, 6.5], 'copper.dark'),
    box([0.25, 23.75, -0.5], [7.5, 1.5, 8], 'bone.paper'),
    box([0, 12.5, 2.5], [5.25, 9.5, 0.75], 'ink.void'),
    box([-3, 13, 3], [1, 10, 1.25], 'bone.paper'),
    box([3, 13, 3], [1, 10, 1.25], 'bone.paper'),
    box([0, 18.5, 3], [7.5, 1, 1.5], 'bone.paper'),
    box([0, 8.25, 3], [6.5, 1.5, 1], 'bone.faded'),
    box([1, 10, 2.5], [3.5, 1.5, 1.25], 'bone.dim'),
    box([1.75, 11.5, 2.75], [2.25, 1.5, 0.5], 'bone.paper'),
  ]),
  ...on('door', [
    box([0, 13, 3], [5, 9, 0.5], 'mat.rootbark.hi'),
    box([-0.25, 13, 3.25], [3, 6.5, 0.5], 'mat.rootbark.base'),
    box([1.75, 13, 3.5], [1, 1, 1], 'copper.hi'),
  ]),
  ...on('mask', [
    box([0.25, 27.5, -0.5], [6.5, 7, 6], 'ink.bevel'),
    box([-1.5, 27.25, 2.75], [3.5, 7, 1], 'bone.paper'),
    box([2, 27.75, 2.5], [3.5, 6.25, 1], 'copper.dark'),
    box([-1.5, 28.5, 3.25], [1.5, 1.5, 0.5], 'ink.void'),
    box([2, 28.75, 3], [2, 0.75, 0.5], 'bone.paper'),
    box([0.25, 25.5, 3.25], [4.5, 0.75, 0.75], 'ink.void'),
    box([2.75, 26.25, 3.25], [0.75, 1.25, 0.5], 'ink.void'),
    box([0.25, 31, -0.5], [9.5, 1, 8.5], 'ink.bevel'),
    box([0.5, 33, -0.5], [6, 3.5, 5], 'copper.dark', { rot: [0, 0, -0.15] }),
    box([2, 35.75, -0.5], [4, 3.5, 3.5], 'bone.dim', { rot: [0, 0, -0.55] }),
    box([4.5, 36.5, -0.5], [3.5, 2, 2], 'copper.dark', { rot: [0, 0, -0.75] }),
    box([6, 34.75, -0.5], [1.5, 1.5, 1.5], 'copper.hi'),
  ]),
  ...on('arm', [
    box([5.75, 19.25, 0], [2.5, 5.5, 3], 'bone.dim'),
    box([5.75, 17, 2.75], [2, 2, 5], 'copper.dark'),
    box([5.75, 17, 5.25], [3, 1, 3], 'bone.paper'),
  ]),
  ...on('coin', [
    box([5.75, 18, 5.25], [2.5, 0.5, 1.75], 'copper.hi'),
    box([5.75, 18, 5.25], [1.75, 0.75, 2.5], 'copper.hi'),
  ]),
];

export const tricksterJoints = {
  step: [2 * TX, 6 * TX, 0], coat: [0, 6 * TX, 0], door: [-2.5 * TX, 13 * TX, 3 * TX], mask: [0.25 * TX, 24 * TX, 0],
  arm: [5.75 * TX, 21 * TX, 0], coin: [5.75 * TX, 18 * TX, 5.25 * TX],
} as const;

const TOSS = 3.6, FLIGHT = 0.9;
const state = memory({ near: 0, shut: 0 });
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

export const tricksterMotion: Motion = r => {
  const own = state(r), silent = r.signs?.silent ?? 0, leaving = r.signs?.leaving ?? 0;
  own.near = toward(own.near, r.touched > 0 ? 1 : 0, r.touched > 0 ? 12 : 2.4, r.dt);
  own.shut = toward(own.shut, r.hurt > 0 || silent ? 1 : 0, r.hurt > 0 ? 18 : 3, r.dt);
  const open = 1 - own.shut, at = r.t % TOSS, up = Math.max(0, Math.min(1, (at - 1) / FLIGHT));
  const laugh = leaving > 0 ? smooth(leaving / 0.12) * (1 - smooth((leaving - 0.5) / 0.1)) : 0, ha = Math.abs(Math.sin(leaving * Math.PI * 5));
  const through = smooth((leaving - 0.5) / 0.42), stay = 1 - through;
  const sway = r.wave(0.14), cock = (0.09 + 0.06 * sway) * open + 0.16 * own.near;
  const toss = up > 0 && up < 1 ? open * (leaving ? 0 : 1) : 0, height = 9 * 4 * up * (1 - up) * toss;
  const dip = 0.9 * own.shut - 0.4 * laugh * ha;
  r.turn('coat', 0, 0.03 * sway * open, 0);
  r.turn('mask', 0.12 * own.shut - 0.24 * laugh * ha, -0.85 * own.shut + 0.05 * sway * open, -cock * stay + 0.1 * laugh * Math.sin(leaving * Math.PI * 10));
  r.shift('mask', -0.25 * through, -dip * stay - 11 * through, 3 * through);
  const gap = Math.max(own.near, smooth((leaving - 0.3) / 0.2)) * (1 - own.shut * (leaving ? 0 : 1));
  r.turn('door', 0, -1.9 * gap, 0);
  const dart = -0.12 * smooth((at - 0.85) / 0.15) * (1 - smooth((at - 1.05) / 0.2)) * open;
  r.turn('arm', dart - 0.12 * own.near, -0.5 * own.shut, 0);
  const swing = 5.25 * Math.sin(-0.5 * own.shut);
  r.shift('coin', swing, height - 5 * dart, -5.25 * (1 - Math.cos(0.5 * own.shut)));
  r.turn('coin', up * Math.PI * 4 * toss, -0.5 * own.shut, 0);
  if (through) {
    const small = Math.max(0.02, stay);
    r.grow('mask', small);
    r.grow('coat', Math.max(0.55, stay), 1, Math.max(0.6, stay));
    r.grow('arm', small);
    r.shift('arm', -5.5 * through, -7 * through, 0);
    r.grow('coin', small);
    r.shift('coin', -5.5 * through, -5 * through, -3 * through);
  }
  if (own.near > 0.5 && r.every(0.35)) r.mote('door', [2.5, -3, -0.5], { color: pal('bone.paper'), size: 0.9, life: 0.8, spread: 1.5, v: [0, 0.2, 0.5] });
  if (leaving > 0.05 && r.every(0.24)) r.mote('door', [2.5, 0, 1], { color: pal('copper.hi'), size: 0.9, life: 1, spread: 2, v: [0.2, 0.5, 0.4] });
};
