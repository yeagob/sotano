import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

const DIAL = 31.25, MAP = 16.5, REACH = 6.5, HAND = 7;
const ring = [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
  const a = i * Math.PI / 4, slant = i % 2 > 0, x = Math.round(Math.sin(a)), y = Math.round(Math.cos(a)), r = slant ? 4.25 : 6;
  return box([x * r, DIAL + y * r, slant ? 0 : 0.25], [6, 2.25, 3], 'brass.base', { rot: [0, 0, -a] });
});
const half = (up: number, token: PalToken) => [-1, 1].map(side =>
  box([side * 0.5, DIAL + up * 2.25, 1.5 + side * up * 0.25], [1.5, 4.5, 0.5], token, { rot: [0, 0, side * up * 0.17] }));

export const cartographerLight: ModelPart[] = [
  box([0, 20.5, -1], [9, 6, 5.5], 'mat.rootbark.hi', { name: 'body' }),
  box([0, 12.5, -1], [11, 11, 7], 'mat.rootbark.base'),
  box([0, 5.25, -3.5], [2, 10, 2], 'mat.bough.base', { rot: [0.25, 0, 0] }),
  box([0, 16, -5], [2, 11, 2], 'bone.faded', { rot: [0, 0, 0.6] }),
  ...on('legL', [box([-3.75, 4.5, 1], [2, 8.5, 2], 'mat.bough.base', { rot: [-0.12, 0, -0.2] })]),
  ...on('legR', [box([3.75, 4.5, 1], [2, 8.5, 2], 'mat.bough.base', { rot: [-0.12, 0, 0.2] })]),
  ...on('head', [
    ...ring,
    box([0, DIAL, 0], [9.75, 9.75, 1.5], 'bone.paper'),
    box([0, DIAL, -0.75], [9.5, 9.5, 0.5], 'brass.dark'),
    box([0, 24, 0], [3, 3, 2], 'brass.dark'),
    box([0, DIAL + 7, 0], [2.5, 2.5, 2], 'brass.hi', { rot: [0, 0, Math.PI / 4] }),
    box([0, DIAL + 3.5, 0.75], [2, 2.25, 0.5], 'ink.line'),
    box([0, DIAL - 3.5, 0.75], [1, 2.25, 0.5], 'ink.line'),
    box([-3.5, DIAL, 0.75], [2.25, 1, 0.5], 'ink.line'),
    box([3.5, DIAL, 0.75], [2.25, 1, 0.5], 'ink.line'),
  ]),
  ...on('needle', [
    ...half(1, 'cloth.cuff'),
    ...half(-1, 'copper.dark'),
    box([0, DIAL, 1.5], [1.5, 1.5, 2], 'brass.hi', { rot: [0, 0, Math.PI / 4] }),
  ]),
  ...on('map', [
    box([0, MAP, HAND], [13.5, 11.5, 0.5], 'bone.paper'),
    box([0, MAP, HAND + 0.25], [12.5, 9.5, 0.5], 'cloth.base'),
    box([-3.25, MAP + 2.25, HAND + 0.5], [5, 4.5, 0.5], 'living.hi'),
    box([-1.75, MAP - 0.25, HAND + 0.75], [5, 4, 0.5], 'living.hi'),
    box([3.5, MAP + 3, HAND + 0.75], [2.5, 1.5, 0.5], 'living.hi'),
    box([3.25, MAP - 2.25, HAND + 0.75], [4.5, 4, 0.5], 'bone.paper'),
    box([-3.5, MAP + 2.75, HAND + 1], [2, 2, 0.5], 'copper.dark', { rot: [0, 0, Math.PI / 4] }),
    box([-2.75, MAP + 0.5, HAND + 1.25], [1.5, 1, 0.5], 'ink.line'),
    box([-1.5, MAP - 0.75, HAND + 1.25], [1.5, 1, 0.5], 'ink.line'),
    box([0, MAP - 1.75, HAND + 1.25], [1.5, 1, 0.5], 'ink.line'),
  ]),
  ...[-1, 1].flatMap(side => [
    ...on(side < 0 ? 'rollL' : 'rollR', [
      box([side * REACH, MAP, HAND + 0.25], [1.75, 12.5, 1.75], 'bone.dim'),
      box([side * (REACH + 0.75), MAP - 0.25, HAND], [2, 2.5, 3], 'mat.bough.hi'),
    ]),
    ...on(side < 0 ? 'armL' : 'armR', [
      box([side * 5.5, 19.5, 2.75], [2.5, 3, 8], 'mat.rootbark.hi', { rot: [0.7, side * 0.3, 0] }),
    ]),
  ]),
];

export const cartographerJoints = {
  legL: [-3 * TX, 8 * TX, 0], legR: [3 * TX, 8 * TX, 0], head: [0, 24 * TX, 0], needle: [0, DIAL * TX, 1.5 * TX],
  map: [0, MAP * TX, HAND * TX], rollL: [-REACH * TX, MAP * TX, HAND * TX], rollR: [REACH * TX, MAP * TX, HAND * TX],
  armL: [-4.5 * TX, 22 * TX, 0], armR: [4.5 * TX, 22 * TX, 0],
} as const;

const ROUND = 9, GUIDE = Math.PI * 2 - 0.75, AWAY = Math.PI / 2, TILT = -0.18;
const state = memory({ near: 0, shut: 0, spin: Math.PI, speed: 0, pace: 0 });
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

export const cartographerMotion: Motion = r => {
  const own = state(r), silent = r.signs?.silent ?? 0, leaving = r.signs?.leaving ?? 0, dt = Math.min(0.05, r.dt);
  own.near = toward(own.near, r.touched > 0 ? 1 : 0, r.touched > 0 ? 10 : 2.2, r.dt);
  own.shut = toward(own.shut, r.hurt > 0 || silent ? 1 : 0, r.hurt > 0 ? 14 : 2.6, r.dt);
  own.pace = toward(own.pace, Math.min(1, r.speed / 0.6), 6, r.dt);
  const open = 1 - own.shut, fold = smooth(leaving / 0.6), at = r.t % ROUND;
  const guide = (smooth((at - 2.4) / 0.6) - smooth((at - 7.6) / 0.6)) * open * (1 - fold);
  const goal = (Math.PI + (GUIDE - Math.PI) * guide) * open + AWAY * own.shut;
  own.speed += ((goal - own.spin) * 26 - own.speed * 3.2) * dt;
  own.spin += own.speed * dt;
  const whirl = r.touched > 0 ? Math.PI * 2 * smooth((0.8 - r.touched) / 0.75) : 0;
  const breath = r.wave(0.17) * open;
  const bow = 0.06 * open + 0.3 * own.shut - 0.14 * own.near + 0.16 * fold, look = 0.24 * guide - 0.4 * own.shut;
  const away = 1.5 * Math.cos(look);
  r.turn('head', bow, look, 0);
  r.shift('needle', 1.5 * Math.sin(look), 7.25 * (Math.cos(bow) - 1) - away * Math.sin(bow), 7.25 * Math.sin(bow) + away * Math.cos(bow) - 1.5);
  r.turn('needle', bow, look, own.spin + whirl + leaving * 9);
  const rolled = Math.max(own.shut, fold), slide = 5.5 * rolled, lift = 1.5 * own.near + 0.2 * breath + 0.4 * guide - 0.75 * rolled;
  r.shift('map', 0, lift, 0);
  r.turn('map', TILT);
  r.grow('map', 1 - slide / 6.75, 1, 1 - 0.5 * Math.min(1, rolled * 2.5));
  for (const side of [-1, 1]) {
    const roll = side < 0 ? 'rollL' : 'rollR', arm = side < 0 ? 'armL' : 'armR';
    r.shift(roll, -side * slide, lift, 0);
    r.turn(roll, TILT);
    r.turn(arm, -0.11 * lift, -side * 0.7 * rolled);
  }
  const step = 0.2 * own.pace * r.wave(1.1);
  r.turn('legL', step + 0.1 * fold, 0, 0.24 * fold);
  r.turn('legR', -step + 0.1 * fold, 0, -0.24 * fold);
  if (own.near > 0.4 && r.every(0.35)) r.mote('map', [0, 2, 2], { color: pal('cloth.hi'), size: 0.9, life: 0.9, spread: 4, v: [0, 0.4, 0.1] });
  if (leaving > 0.1 && r.every(0.22)) r.mote('map', [0, 2, 2], { color: pal('bone.paper'), size: 1, life: 1, spread: 4, v: [0, 0.35, 0.1] });
};
