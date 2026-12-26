import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { memory, toward } from '../../render/ease';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

const NECK: Triple = [0, 11.5, -0.5], ARMS: Triple = [0, 10, 0], SPROUT: Triple = [0, 7, 4.5];

const side = (s: -1 | 1): ModelPart[] => [
  box([s * 4, 1, 1.5], [3.5, 1.5, 2], 'mat.rootbark.hi', { rot: [0, s * -0.5, s * -0.25] }),
  box([s * 3.5, 1, -3], [3.5, 1.5, 2], 'mat.rootbark.hi', { rot: [0, s * 0.6, s * -0.25] }),
  box([s * 3.5, 8.25, 2], [1.5, 1.5, 5.5], 'mat.rootbark.hi', { rot: [0.45, s * -0.25, 0], joint: 'arms' }),
  box([s * 2.25, 6.75, 4.5], [1, 2, 2.5], 'bone.paper', { joint: 'arms' }),
  box([s * 1, 13.5, 2], [1, 1, 0.5], 'living.glow', { name: 'eye', glow: true, joint: 'head' }),
  box([s * 1.25, 9.75, 4.5], [2, 0.5, 1.5], 'living.glow', { rot: [0, 0, s * 0.45], joint: 'sprout' }),
];

export const gardenerLight: ModelPart[] = [
  box([0, 6.25, -1], [5.5, 8.5, 4.5], 'bone.dim', { name: 'body' }),
  box([0, 1.5, -0.5], [7, 3, 6], 'mat.rootbark.base'),
  box([0, 10.25, -0.75], [7, 1.5, 5.5], 'living.base'),
  box([0.75, 4.5, 1.25], [2, 4, 1], 'living.base', { rot: [0, 0, 0.12] }),
  ...side(-1), ...side(1),
  box([0, 6.25, 4.5], [4, 1.5, 3], 'mat.dirt.base', { joint: 'arms' }),
  box([0, 8.25, 4.5], [0.5, 3, 0.5], 'living.hi', { joint: 'sprout' }),
  box([0, 13, -0.25], [4, 4.5, 3.5], 'bone.paper', { joint: 'head' }),
  box([0, 13.5, 1.25], [3.5, 1.5, 1], 'ink.void', { joint: 'head' }),
  box([0, 16, -0.25], [11, 2, 10], 'mat.leaf.base', { joint: 'head' }),
  box([-0.5, 17.75, -0.5], [8, 2.5, 7], 'mat.leaf.hi', { joint: 'head' }),
  box([0.75, 19.5, -0.75], [4.5, 2, 4], 'mat.youngleaf.base', { joint: 'head' }),
  box([-4.25, 14.5, 0.75], [2, 2, 3.5], 'mat.leaf.hi', { joint: 'head' }),
  box([4.25, 14.75, -2.25], [2, 1.5, 3.5], 'mat.youngleaf.base', { joint: 'head' }),
];

export const gardenerJoints = { head: blocks(NECK), arms: blocks(ARMS), sprout: blocks(SPROUT) } as const;

const TEND = 7;
const feel = memory({ joy: 0, hush: 0 });
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const gardenerMotion: Motion = r => {
  const own = feel(r), at = r.t % TEND, leaving = r.signs?.leaving ?? 0;
  const hushed = r.hurt > 0 || !!r.signs?.silent;
  own.joy = toward(own.joy, r.touched > 0 ? 1 : 0, r.touched > 0 ? 12 : 3, r.dt);
  own.hush = toward(own.hush, hushed ? 1 : 0, hushed ? 14 : 4, r.dt);
  const calm = 1 - own.hush, plant = ease(leaving / 0.45);
  const tend = ease(at / 1.1) * ease((3.6 - at) / 1.1) * calm * (1 - own.joy) * (1 - plant);
  const lower = 0.15 * plant - 0.14 * own.joy * calm + 0.1 * own.hush + 0.03 * r.wave(0.2);
  r.turn('head', 0.2 * tend + 0.42 * own.hush - 0.16 * own.joy * calm + 0.3 * plant, 0, 0.05 * r.wave(1 / TEND) * calm + 0.12 * own.joy * calm * r.wave(1.6));
  r.turn('arms', lower);
  r.shift('arms', 0, -3.2 * plant, plant);
  const y = SPROUT[1] - ARMS[1], z = SPROUT[2] - ARMS[2], c = Math.cos(lower), s = Math.sin(lower);
  r.shift('sprout', 0, y * c - z * s - y - 3.2 * plant, y * s + z * c - z + plant);
  r.turn('sprout', 0.05 * r.wave(0.31) * calm, 0, 0.1 * r.wave(0.23) * calm);
  const tall = 1 + 0.18 * tend + 0.35 * own.joy * calm - 0.38 * own.hush + 0.45 * plant;
  r.grow('sprout', tall, tall, tall);
  if (tend > 0) r.look(0, -1);
  if (r.every(TEND, 1 - 3.4 / TEND) && calm > 0.9) r.mote('head', [3.5, 3, 4], { color: pal('mat.leaf.hi'), size: 0.7, life: 1.4, v: [0.1, -0.5, 0.1] });
  if (leaving > 0 && r.every(0.18)) r.mote('sprout', [0, 2, 0], { color: pal('living.glow'), size: 0.6, life: 1, v: [0, 0.4, 0], spread: 2, drift: 0.2 });
};
