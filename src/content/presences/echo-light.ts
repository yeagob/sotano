import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

const copy = (joint: string, z: number, robe: number, shoulder: number, headAt: number, wide: number, tall: number, token: PalToken) => on(joint, [
  box([0, (shoulder + 0.5) / 2, z], [robe, shoulder - 0.5, 1.5], token),
  box([0, shoulder, z], [robe + 2, 3, 2], token),
  box([0, headAt + 0.75, z], [wide, tall - 3, 2], token),
  box([0, headAt, z], [wide - 3, tall, 1.5], token),
]);

export const echoLight: ModelPart[] = [
  box([0, 0.5, -0.5], [11.5, 1, 11], 'limestone.dark', { name: 'body' }),
  ...on('self', [
    box([0, 5.75, 1.75], [6.5, 10, 5], 'bone.dim'),
    box([0, 12.75, 1.75], [5.5, 5.5, 4.5], 'bone.paper'),
    box([0, 15, 1.75], [7.5, 2.5, 5.25], 'bone.dim'),
  ]),
  ...on('head', [
    box([0, 18.75, 1.75], [5, 5.5, 4.5], 'bone.paper'),
    box([0, 21, 1.75], [5.5, 2, 5], 'bone.dim'),
  ]),
  ...on('hold', [
    box([-3, 12, 4], [1.5, 2, 5.5], 'bone.dim'),
    box([3, 12, 4], [1.5, 2, 5.5], 'bone.dim'),
    box([0, 11, 6], [5, 1, 2.5], 'bone.paper'),
    box([0, 13, 6], [2.5, 3, 2.5], 'cloth.hi', { rot: [0, Math.PI / 4, 0] }),
  ]),
  ...copy('near', -2.25, 8, 17.5, 23.5, 7, 9, 'bone.faded'),
  ...copy('far', -4.75, 10, 25, 31.75, 8.5, 10.5, 'limestone.dark'),
];

export const echoJoints = {
  self: [0, TX, 1.75 * TX], head: [0, 16 * TX, 1.5 * TX], hold: [0, 13 * TX, 2 * TX], near: [0, TX, -2.5 * TX], far: [0, TX, -4.75 * TX],
} as const;

const ROUND = 6, LATE = 0.45;
const state = memory({ near: [0, 0, 0], shut: [0, 0, 0] });
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const gesture = (t: number) => {
  const at = ((t % ROUND) + ROUND) % ROUND;
  return (smooth((at - 0.5) / 0.6) - smooth((at - 1.8) / 0.6)) - (smooth((at - 3.2) / 0.6) - smooth((at - 4.5) / 0.6));
};

export const echoMotion: Motion = r => {
  const own = state(r), silent = r.signs?.silent ?? 0, leaving = r.signs?.leaving ?? 0;
  for (let i = 0; i < 3; i++) {
    own.near[i] = toward(own.near[i]!, i ? own.near[i - 1]! : r.touched > 0 ? 1 : 0, i ? 7 : r.touched > 0 ? 12 : 2.6, r.dt);
    own.shut[i] = toward(own.shut[i]!, i ? own.shut[i - 1]! : r.hurt > 0 || silent ? 1 : 0, i ? 16 : r.hurt > 0 ? 18 : 3, r.dt);
  }
  const warm = own.near[0]!, cold = own.shut[0]!;
  const roll = 0.11 * gesture(r.t) * (1 - cold), give = smooth(leaving / 0.25), gone = smooth((leaving - 0.2) / 0.28);
  const bow = 0.3 * cold - 0.16 * warm - 0.12 * give, left = Math.max(0.02, 1 - gone);
  r.turn('self', 0.05 * cold, 0, roll);
  r.grow('self', left, left, left);
  r.turn('head', bow, 0, roll * 2);
  r.shift('head', -15 * Math.sin(roll), -15 * gone - 0.4 * cold, 0.75 * cold);
  r.grow('head', left);
  const lift = 2.25 * warm + 1.5 * give - 0.5 * cold;
  r.turn('hold', -0.1 * warm, 0, roll);
  r.shift('hold', -12 * Math.sin(roll), lift - 12 * gone, -1.5 * cold);
  r.grow('hold', left);
  for (const [i, joint] of (['near', 'far'] as const).entries()) {
    const step = i + 1, answer = own.near[step]!, held = own.shut[step]!, fade = smooth((leaving - 0.32 - 0.22 * i) / 0.24);
    const swell = 1 + 0.06 * answer + 0.08 * smooth((leaving - 0.12 - 0.2 * i) / 0.18), close = 1 - (i ? 0.33 : 0.17) * held;
    r.turn(joint, 0, 0, 0.11 * gesture(r.t - LATE * step) * (1 - held));
    r.grow(joint, swell * close, Math.max(0.02, (1 + 0.02 * answer) * close * (1 - fade)), 1);
  }
  if (warm > 0.5 && r.every(0.32)) r.mote('hold', [0, 2, 4], { color: pal('cloth.hi'), size: 0.9, life: 0.8, spread: 1.5, v: [0, 0.35, 0.1] });
  if (leaving > 0.1 && r.every(0.24)) r.mote('far', [0, 14, 1], { color: pal('bone.paper'), size: 0.9, life: 1, spread: 5, v: [0, 0.35, 0] });
};
