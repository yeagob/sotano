import { TX, type ModelPart } from '../../../src/enemies/types';
import type { Motion } from '../../../src/render/rig';
import { memory, toward } from '../../../src/render/ease';
import { pal, type PalToken } from '../../../src/content/palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

export const menderLight: ModelPart[] = [
  box([0, 14.5, 0], [6, 11, 6], 'ink.void', { name: 'body' }),
  box([0, 1.5, 0], [6.5, 3, 6], 'mat.ashlar.dark'),
  box([0, 6, 0], [8, 6.5, 7.5], 'mat.ashlar.base'),
  box([0, 20.75, 0], [7, 3, 6.5], 'mat.ashlar.base'),
  box([0, 23, 0], [4, 3, 4], 'mat.ashlar.dark'),
  box([-0.25, 6.75, 3.75], [0.75, 4.5, 0.5], 'light.gold', { rot: [0, 0, -0.45] }),
  box([-0.25, 11, 4.25], [0.75, 4.75, 1], 'light.gold', { rot: [0, 0, 0.5] }),
  box([-0.25, 14.5, 4.25], [0.75, 4.75, 0.75], 'light.gold', { rot: [0, 0, -0.5] }),
  box([-0.25, 18, 4.25], [0.75, 4.75, 1], 'light.gold', { rot: [0, 0, 0.5] }),
  box([0, 14.5, -4], [0.75, 11.5, 0.75], 'light.gold'),
  box([-2.375, 14.5, 0], [4.5, 10, 8.5], 'mat.ashlar.hi', { joint: 'left' }),
  box([-5, 16, 0.5], [1.75, 7.5, 2.25], 'mat.ashlar.base', { rot: [0, 0, -0.12], joint: 'left' }),
  box([2.375, 14.25, 0], [4.5, 10, 8], 'bone.paper', { joint: 'right' }),
  box([0, 27.25, 0], [6.5, 6.5, 5.5], 'bone.paper', { joint: 'head' }),
  box([2.25, 29.5, 0], [3, 3.25, 5.75], 'mat.ashlar.hi', { joint: 'head' }),
  box([0.5, 29.5, 2.75], [0.75, 3.5, 0.75], 'light.gold', { rot: [0, 0, -0.2], joint: 'head' }),
  box([0, 27, 2.5], [5, 2, 1], 'ink.void', { joint: 'head' }),
  box([-1.25, 27, 3.25], [1.25, 1.25, 0.5], 'bone.paper', { name: 'eye', glow: true, joint: 'head' }),
  box([1.25, 27, 3.25], [1.25, 1.25, 0.5], 'bone.paper', { name: 'eye', glow: true, joint: 'head' }),
  box([5, 16.5, 0.5], [2, 7, 2.5], 'mat.ashlar.base', { rot: [0, 0, 0.12], joint: 'hand' }),
  box([5, 13.75, 3.25], [2, 2, 4.5], 'mat.ashlar.hi', { joint: 'hand' }),
  box([2.75, 14, 5.75], [5, 0.5, 0.5], 'light.gold', { joint: 'hand' }),
  box([5, 11.75, 5.5], [0.5, 4, 0.5], 'light.gold', { joint: 'hand' }),
];

export const menderJoints = {
  left: blocks([-2.375, 9.5, 0]), right: blocks([2.375, 9.25, 0]), head: blocks([0, 24, 0]), hand: blocks([5, 19.5, 0.5]),
} as const;

const STITCH = 3.2;
const feel = memory({ joy: 0, hush: 0 });
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const menderMotion: Motion = r => {
  const own = feel(r), hushed = r.hurt > 0 || !!r.signs?.silent, leaving = r.signs?.leaving ?? 0;
  own.joy = toward(own.joy, r.touched > 0 ? 1 : 0, r.touched > 0 ? 12 : 3, r.dt);
  own.hush = toward(own.hush, hushed ? 1 : 0, hushed ? 14 : 2.5, r.dt);
  const calm = 1 - own.hush, glad = Math.max(own.joy * calm, ease(leaving / 0.3)), rest = calm * (1 - glad);
  const at = r.t % STITCH, dip = ease(at / 0.5) * ease((1.1 - at) / 0.4) * rest, pull = ease((at - 1) / 0.6) * ease((STITCH - at) / 0.8) * rest;
  const breath = 0.5 + 0.5 * r.wave(0.18);
  const gap = 0.12 * breath * rest + 0.9 * own.hush * (1 - ease(leaving / 0.3));
  r.shift('left', -gap, 0, 0);
  r.turn('left', 0, 0, 0.05 * gap);
  r.shift('right', gap, 0, 0);
  r.turn('right', 0, 0, -0.05 * gap);
  r.turn('head', 0.16 * dip + 0.26 * own.hush - 0.1 * own.joy * calm + 0.24 * Math.sin(Math.PI * Math.min(1, leaving / 0.6)), 0.12 * pull, 0.05 * r.wave(0.11) * calm + 0.1 * own.hush);
  r.turn('hand', -0.22 * pull - 0.3 * glad + 0.12 * own.hush, 0.12 * dip, 0.1 * pull);
  r.shift('hand', gap - 0.6 * dip, 2 * glad, -0.35 * dip);
  if (r.signs?.silent) r.express({ open: 0.55, slant: -0.25 });
  if ((r.touched > 0 && r.every(0.3)) || (leaving > 0 && r.every(0.18))) {
    r.mote(null, [0, 14, 5], { color: pal('light.gold'), size: 0.7, life: 0.9, v: [0, 0.6, 0.2], spread: 2.5, drift: 0.2 });
  }
};

export default { model: menderLight, joints: menderJoints, motion: menderMotion, face: { blink: 5.5, glance: 4 } };
