import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { memory, toward } from '../../render/ease';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

const X = -2.5, TOWER = 3;

const side = (s: -1 | 1): ModelPart[] => [
  box([X + s * 1.25, 0.75, 0.5], [1.75, 1.5, 3.5], 'mat.bough.dark', { joint: 'torso' }),
  box([X + s * 1.1, 10.5, 3], [1, 1.5, 0.5], 'bone.paper', { name: 'eye', glow: true, joint: 'head' }),
];

export const childLight: ModelPart[] = [
  box([X, 4.5, 0], [4.5, 6.5, 4], 'mat.youngleaf.hi', { name: 'body', joint: 'torso' }),
  box([X - 2.5, 5.5, 0.5], [1.5, 3.5, 1.75], 'mat.bough.hi', { rot: [0, 0, -0.35], joint: 'torso' }),
  box([X, 3, -3], [1.5, 1.5, 3], 'mat.youngleaf.base', { rot: [0.45, 0, 0], joint: 'torso' }),
  ...side(-1), ...side(1),
  box([X, 10, 0], [5.5, 5.5, 5], 'mat.bough.hi', { joint: 'head' }),
  box([X, 10.5, 2.25], [4.5, 2.5, 1], 'ink.void', { joint: 'head' }),
  box([X, 8.25, 2.5], [2, 0.75, 0.5], 'ink.void', { joint: 'head' }),
  box([X, 13, 0], [6, 2, 5.5], 'bone.paper', { joint: 'crown' }),
  box([X - 2, 14.5, 2.25], [1.5, 2, 1.25], 'bone.paper', { joint: 'crown' }),
  box([X + 0.25, 15, 2.25], [1.5, 3, 1.25], 'bone.paper', { joint: 'crown' }),
  box([X + 2.25, 14.25, 2.25], [1.25, 1.5, 1.25], 'bone.paper', { joint: 'crown' }),
  box([0.25, 5.75, 2.75], [3, 1.5, 1.75], 'mat.bough.hi', { joint: 'arm' }),
  box([TOWER, 2, -0.5], [4.5, 4, 4.5], 'limestone.hi', { rot: [0, 0.12, 0] }),
  box([TOWER - 0.25, 5.75, -0.5], [4, 4, 4], 'el.water.surface', { rot: [0, -0.3, 0], joint: 'second' }),
  box([TOWER + 0.25, 9.25, -0.5], [3.5, 3.5, 3.5], 'copper.hi', { rot: [0, 0.35, 0.08], joint: 'third' }),
];

export const childJoints = {
  torso: blocks([X, 0, 0]), head: blocks([X, 7.5, 0]), crown: blocks([X, 7.5, 0]), arm: blocks([X + 1.75, 5.75, 2.5]),
  second: blocks([TOWER, 4, -0.5]), third: blocks([TOWER, 7.75, -0.5]),
} as const;

const ROUND = 5;
const TOYS = ['copper.hi', 'el.water.surface', 'mat.youngleaf.hi'] as const;
const feel = memory({ joy: 0, hush: 0 });
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };
const arc = (n: number) => n > 0 && n < 1 ? Math.sin(n * Math.PI) : 0;

export const childMotion: Motion = r => {
  const own = feel(r), hushed = r.hurt > 0 || !!r.signs?.silent, leaving = r.signs?.leaving ?? 0;
  own.joy = toward(own.joy, r.touched > 0 ? 1 : 0, r.touched > 0 ? 14 : 4, r.dt);
  own.hush = toward(own.hush, hushed ? 1 : 0, hushed ? 14 : 4, r.dt);
  const calm = 1 - own.hush, glad = Math.max(own.joy * calm, ease(leaving / 0.2)), rest = calm * (1 - glad);
  const at = r.t % ROUND, turn = Math.floor(r.t / ROUND) % 2 ? 1 : -1;
  const reach = ease(at / 0.5) * ease((2 - at) / 0.4) * rest, place = ease((at - 0.6) / 0.3) * ease((1.6 - at) / 0.3) * rest;
  const shake = at > 1.6 ? Math.sin((at - 1.6) * 11) * Math.exp(-(at - 1.6) * 2.4) : 0;
  const hop = 2.4 * glad * Math.abs(r.wave(1.6)) + 1.4 * arc((at - 2.6) / 0.35) * rest;
  const low = 0.8 * own.hush, breath = 0.03 * r.wave(0.45) * calm;
  r.shift('torso', 0, hop, 0);
  r.grow('torso', 1, 1 - 0.1 * own.hush + breath, 1);
  const nod = 0.1 * own.hush, look = 0.45 * reach, tilt = 0.1 * r.wave(0.3) * rest + 0.16 * r.wave(1.6) * glad;
  for (const name of ['head', 'crown'] as const) {
    r.turn(name, nod, look, tilt);
    r.shift(name, 0, hop - low + breath * 6 - (name === 'crown' ? 2 * own.hush : 0), 0);
  }
  r.turn('arm', 0, -0.35 * reach, 0.75 * reach + 1.2 * glad - 0.4 * own.hush);
  r.shift('arm', 0, hop - low * 0.5, 0);
  r.turn('second', 0, 0.05 * shake * calm, 0);
  r.shift('second', 0, 4 * arc((leaving - 0.25) / 0.7), 0);
  r.turn('third', 0, 0.3 * turn * place, 0.05 * shake * calm);
  r.shift('third', 0, 1.5 * place + 1.8 * own.joy * calm * Math.abs(r.wave(1.6)) + 7 * arc((leaving - 0.1) / 0.9), 0);
  if (hushed) r.express({ open: 0.6, cheek: 0 });
  if ((r.touched > 0 && r.every(0.25)) || (leaving > 0 && r.every(0.14))) {
    r.mote('third', [0, 3, 0], { color: pal(TOYS[Math.floor(r.t * 7) % TOYS.length]!), size: 0.9, life: 0.9, v: [0, 1, 0.3], spread: 3, falls: true });
  }
};
