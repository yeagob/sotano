import { pal, type PalToken } from '../../../content/palette';
import { TX } from '../../../enemies/types';
import { PlushRig, blend, ease, perform, wave, type FaceKit, type Move, type Point, type Pose } from '../../render/plush-pose';
import type { PlushPart } from '../../render/plush';
import type { DeityShow, Parts } from '../../types';
import type { Kind } from './panda';

type Size = readonly [number, number, number];
const box = (size: Size, pos: Size, t: PalToken, more: Partial<PlushPart> = {}): PlushPart => ({
  ...more, size: [size[0] * TX, size[1] * TX, size[2] * TX], pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX], color: pal(t),
  ...(more.off ? { off: [more.off[0] * TX, more.off[1] * TX, more.off[2] * TX] as const } : {}),
  ...(more.bevel ? { bevel: more.bevel * TX } : {}),
});
const pair = (make: (s: number) => PlushPart[]): PlushPart[] => [...make(-1), ...make(1)];
const side = (s: number, name: string) => name + (s < 0 ? 'L' : 'R');

const WHITE = 'plush.panda.white.base', PALE = 'plush.panda.white.hi';
const BLACK = 'plush.panda.black.base', SOFT = 'plush.panda.black.hi', DEEP = 'plush.panda.black.dark';
const PAD = 'plush.panda.pad';

export const PANDA_BODY: readonly PlushPart[] = [
  box([0, 0, 0], [0, 0, 0], WHITE, { name: 'root' }),
  box([16, 15, 14], [0, 11, 0], WHITE, { name: 'body', parent: 'root', bevel: 4 }),
  box([20, 10, 17], [0, -4, 0], WHITE, { parent: 'body', bevel: 4 }),
  box([13, 11, 4], [0, -2.5, 7.5], PALE, { parent: 'body', bevel: 1.9 }),
  box([19, 6, 16], [0, 5, 0], BLACK, { parent: 'body', bevel: 2.8 }),
  box([12, 8, 10.5], [0, 10, 0.4], BLACK, { parent: 'body' }),
  box([7, 6, 5], [0, -4, -9.5], WHITE, { parent: 'body', bevel: 2.2 }),
  ...pair(s => [
    box([8, 7, 12], [s * 7.5, 5.5, 5], BLACK, { name: side(s, 'leg'), parent: 'root', bevel: 2.4, off: [0, -0.5, 4.5] }),
    box([8, 8, 4], [0, 0.5, 10], BLACK, { parent: side(s, 'leg'), bevel: 1.9 }),
    box([4, 3, 1], [0, -0.7, 11.9], PAD, { parent: side(s, 'leg') }),
    ...[-2, 0, 2].map(x => box([1.4, 1.4, 1], [x, 2.4 - Math.abs(x) * 0.25, 11.9], PAD, { parent: side(s, 'leg') })),
  ]),
  ...pair(s => [
    box([7, 14, 7], [s * 8.5, 16, 3], BLACK, { name: side(s, 'arm'), parent: 'root', bevel: 2.4, off: [0, -5.5, 0] }),
    box([8, 7, 8], [0, -12, 0], BLACK, { parent: side(s, 'arm'), bevel: 2.4 }),
    box([4, 3, 1], [0, -12, 3.9], PAD, { parent: side(s, 'arm') }),
    box([4, 1, 4], [0, -15.3, 0], PAD, { parent: side(s, 'arm') }),
  ]),
  box([0, 0, 0], [0, -12, 5.2], 'mat.bamboo.base', { name: 'stalk', parent: 'armR' }),
  box([2.5, 26, 2.5], [0, 4, 0], 'mat.bamboo.base', { parent: 'stalk' }),
  ...[-5, 3, 11].map(y => box([3.2, 1, 3.2], [0, y, 0], 'mat.bamboo.dark', { parent: 'stalk' })),
  box([3, 8, 1], [3, 14.5, 0], 'mat.skyleaf.base', { parent: 'stalk', rot: [0, 0, -0.9], taper: [0.25, 1] }),
  box([3, 8, 1], [-2.6, 18, 0.2], 'mat.skyleaf.base', { parent: 'stalk', rot: [0, 0, 0.6], taper: [0.25, 1] }),
  box([2.6, 7, 1], [1.4, 20.5, -0.2], 'mat.skyleaf.hi', { parent: 'stalk', rot: [0, 0, -0.25], taper: [0.25, 1] }),
];

export const PANDA_HEAD: readonly PlushPart[] = [
  box([36, 27, 30], [0, 33, 0], WHITE, { name: 'head', parent: 'root', bevel: 7 }),
  box([17, 4, 16], [0, 12.6, -1], PALE, { parent: 'head', bevel: 1.9 }),
  box([4, 5, 4], [0, 16.5, 2], PALE, { parent: 'head', rot: [0.35, 0, 0], taper: [0.3, 0.3] }),
  box([3.4, 4.4, 3.4], [-3, 15.8, 0.5], PALE, { parent: 'head', rot: [0.2, 0, 0.5], taper: [0.3, 0.3] }),
  box([3.4, 4.4, 3.4], [3, 15.8, 0.5], PALE, { parent: 'head', rot: [0.2, 0, -0.5], taper: [0.3, 0.3] }),
  ...pair(s => [
    box([12, 12, 7], [s * 14, 11, -2], BLACK, { name: side(s, 'ear'), parent: 'head', bevel: 3.3, off: [s * 0.5, 3.5, 0] }),
    box([6.5, 6.5, 2], [s * 0.3, 4, 3.2], SOFT, { parent: side(s, 'ear'), bevel: 0.9 }),
  ]),
  ...pair(s => [
    box([12, 14.5, 7], [s * 8.8, 0, 13], BLACK, { parent: 'head', bevel: 3.2, rot: [0, 0, s * -0.42] }),
    box([10, 15, 19], [s * 14.2, -5, 1.5], WHITE, { parent: 'head', bevel: 4.9 }),
  ]),
  box([15, 9.5, 8], [0, -7.5, 14.5], PALE, { parent: 'head', bevel: 2.6 }),
  box([7, 4, 4], [0, -4.6, 18], DEEP, { parent: 'head', bevel: 1.5 }),
  box([2.6, 0.8, 0.6], [-0.8, -3.6, 20], 'plush.panda.glint', { parent: 'head', matte: true }),
  box([1, 2.4, 0.8], [0, -7.4, 18.4], DEEP, { parent: 'head', matte: true }),
  box([0, 0, 0], [0, 0.6, 16.5], WHITE, { name: 'eyes', parent: 'head' }),
  ...pair(s => [
    box([6.4, 7.4, 1.4], [s * 7.8, 0, 0], 'plush.panda.iris', { parent: 'eyes', matte: true }),
    box([4.6, 5.6, 1], [s * 7.8, 0, 0.6], 'plush.panda.eye', { parent: 'eyes', matte: true }),
    box([2.2, 2.2, 0.6], [s * 7.8 - 0.9, 1.6, 1.1], PALE, { parent: 'eyes', matte: true }),
    box([1.1, 1.1, 0.6], [s * 7.8 + 1.3, -1.5, 1.1], 'plush.panda.glint', { parent: 'eyes', matte: true }),
  ]),
  ...pair(s => [
    box([7.4, 8.2, 1.6], [s * 7.8, 4.5, 17.6], SOFT, { name: side(s, 'lid'), parent: 'head', off: [0, -4.1, 0] }),
  ]),
  box([0, 0, 0], [0, 0.2, 17.1], WHITE, { name: 'joy', parent: 'head' }),
  ...pair(s => arc(s * 7.8, 1, PALE, 'joy')),
  box([0, 0, 0], [0, -0.6, 18.4], WHITE, { name: 'doze', parent: 'head' }),
  ...pair(s => arc(s * 7.8, -1, 'plush.panda.glint', 'doze')),
  box([6, 1.6, 4], [0, -8.4, 17.1], 'plush.panda.mouth', { name: 'mouth', parent: 'head', off: [0, -0.8, 0], matte: true }),
  box([0, 0, 0], [0, -8.6, 17.1], WHITE, { name: 'grin', parent: 'head' }),
  box([8.6, 1.4, 4], [0, -0.2, 0], DEEP, { parent: 'grin', matte: true }),
  box([6.8, 3.4, 4.2], [0, -1.8, 0], 'plush.panda.mouth', { parent: 'grin', matte: true }),
  box([4, 1.4, 4.6], [0, -2.6, 0], 'plush.panda.cheek', { parent: 'grin', matte: true }),
  ...pair(s => [
    box([1.5, 1.6, 3.4], [s * 4.6, 0.7, 0], DEEP, { parent: 'grin', matte: true }),
    box([5, 3, 2], [s * 14.3, 0.9, -3.3], 'plush.panda.cheek', { parent: 'grin' }),
  ]),
];

function arc(x: number, s: number, t: PalToken, parent: string): PlushPart[] {
  return [
    box([3.4, 1.6, 1], [x, s * 1.3, 0], t, { parent, matte: true }),
    box([3.6, 1.6, 0.9], [x - 2.7, s * 0.1, 0], t, { parent, matte: true, rot: [0, 0, s * 0.8] }),
    box([3.6, 1.6, 0.9], [x + 2.7, s * 0.1, 0], t, { parent, matte: true, rot: [0, 0, s * -0.8] }),
  ];
}

const FACE: FaceKit = { eyes: 'eyes', lids: ['lidL', 'lidR'], joy: 'joy', grin: 'grin', doze: 'doze', hides: ['mouth'], reach: [0.8, 0.6] };
const ARM = 15.5;

const REST: Pose = {
  root: [0, 0, 0, 0, 0, 0], body: [0, 1], head: [0, 0, 0, 0, 0, 0], legL: [0, 0, 0], legR: [0, 0, 0],
  armL: [-8.5, 16, 4, -10, 5.5, 12], armR: [8.5, 16, 4, 18, 12, 13], stalk: [0.3, 0.95, 0.12], ear: [0], mouth: [1, 1], shut: [0], joy: [0], look: [0, 0],
};

const HIGH = { armL: [-9, 17, 3, -26, 33, 6], armR: [9, 17, 3, 26, 33, 6] };

const MOVES: Readonly<Record<Kind | 'dive' | 'fade', Move>> = {
  toss: {
    warn: { armR: [9, 17, 3, 25, 34, 0], stalk: [0.12, 1, -0.25], root: [0, 0, 0, -0.1, 0.25, -0.16], head: [0, 0, 0, -0.1, 0, 0.12], armL: [-9, 16, 5, -20, 21, 14], ear: [0.2] },
    hit: { armR: [9, 15, 8, 12, 14, 25], stalk: [0.1, 0.25, 1], root: [0, 0, 2, 0.25, -0.3, 0.1] },
  },
  press: {
    warn: { ...HIGH, root: [0, 4, 0, -0.14, 0, 0], head: [0, 0, 0, -0.12, 0, 0], legL: [-0.5, 0.2, 0], legR: [-0.5, -0.2, 0], mouth: [1.1, 1.6], stalk: [-1, 0.35, 0.1] },
    hit: { armL: [-9, 14, 8, -11, -1, 19], armR: [9, 14, 8, 11, -1, 19], root: [0, -3, 2, 0.3, 0, 0], body: [0, 0.86], stalk: [-1, 0.1, 0.25] },
  },
  sit: {
    warn: { root: [0, 7, 0, -0.05, 0, 0.34], legL: [-0.9, 0.35, 0], legR: [0.1, -0.2, 0], armL: [-9, 16, 3, -24, 22, 6], armR: [9, 16, 3, 23, 12, 8], head: [0, 0, 0, 0, 0, -0.2], stalk: [0.75, 0.7, 0.2] },
    hit: { stalk: [0.8, 0.5, 0.1], root: [0, -5, 0, 0.05, 0, 0], body: [0, 0.78], legL: [-0.14, 0.34, 0], legR: [-0.06, -0.38, 0], head: [0, -2, 0, 0.12, 0, 0], armL: [-9, 14, 3, -22, 6, 8], armR: [9, 14, 3, 22, 6, 8], shut: [0.8] },
  },
  yawn: {
    warn: { armL: [-9, 17, 1, -27, 25, 2], armR: [9, 17, 1, 27, 25, 2], head: [0, 1, -1, -0.34, 0, 0], mouth: [1.75, 3.1], shut: [1], stalk: [0.3, 1, 0], ear: [-0.3] },
    hit: { stalk: [0.5, 0.9, 0.3], armL: [-9, 16, 5, -21, 14, 14], armR: [9, 16, 5, 21, 14, 14], head: [0, 0, 3, 0.16, 0, 0], mouth: [1.4, 2.7], shut: [0.9] },
  },
  shove: {
    warn: { armL: [-9, 17, 4, -26, 27, 9], armR: [8.5, 16, 4, 12, 6, 11], root: [2, 0, 0, 0, -0.42, 0.1], head: [0, 0, 0, 0, 0.36, -0.1], stalk: [0.45, 0.9, 0] },
    hit: { stalk: [0.45, 0.9, 0], armL: [-7, 15, 10, -9, 17, 32], root: [0, 0, 5, 0.12, 0.28, 0], armR: [8.5, 16, 4, 12, 6, 11] },
  },
  thicket: {
    warn: { armR: [8, 15, 9, 11, 11, 23], stalk: [0, 1, 0.05], armL: [-8, 15, 9, 1, 11, 24], root: [0, 0, 0, 0.1, 0, 0], head: [0, 3, -3, 0.1, 0, 0] },
    hit: { armR: [8, 14, 9, 11, 3, 22], armL: [-8, 14, 9, 1, 3, 23], stalk: [0, 1, 0.05], root: [0, -2, 0, 0.18, 0, 0] },
  },
  chew: {
    warn: { armL: [-8.5, 15, 11, -11, 23.5, 21.5], armR: [8.5, 15, 11, 11, 23.5, 21.5], stalk: [-1, 0.12, 0], shut: [0.62], mouth: [1.2, 1.4], head: [0, 1.5, -2, 0.08, 0, 0] },
    hit: { armL: [-8.5, 15, 11, -11, 23.5, 21.5], armR: [8.5, 15, 11, 11, 23.5, 21.5], stalk: [-1, 0.12, 0], shut: [0], mouth: [1.4, 3] },
  },
  peekaboo: {
    warn: { armL: [-8.5, 15.5, 13, -7.5, 35, 23], armR: [8.5, 15.5, 13, 7.5, 35, 23], head: [0, 1, -3, 0.06, 0, 0], away: [1], shut: [1], ear: [0.35], legL: [-0.25, 0, 0], legR: [-0.25, 0, 0] },
    hit: { armL: [-9, 16, 6, -26, 30, 14], armR: [9, 16, 6, 26, 30, 14], head: [0, 0, 4, 0.05, 0, 0], away: [1], shut: [0], mouth: [1.3, 3.2], ear: [-0.2] },
  },
  tumble: {
    warn: { root: [0, 5, 0, 0.62, 0, 0], head: [0, -3, 2, 0.34, 0, 0], armL: [-9, 15, 6, -8, 6, 19], armR: [9, 15, 6, 8, 6, 19], legL: [-1.15, 0, 0], legR: [-1.15, 0, 0], shut: [1], away: [1], ear: [0.5] },
    hit: { root: [0, 5, 0, 6.28, 0, 0], head: [0, -3, 2, 0.34, 0, 0], armL: [-9, 15, 6, -8, 6, 19], armR: [9, 15, 6, 8, 6, 19], legL: [-1.15, 0, 0], legR: [-1.15, 0, 0], shut: [1], away: [1] },
  },
  cradle: {
    warn: { armL: [-9, 16, 4, -27, 17, 15], armR: [9, 16, 4, 27, 17, 15], head: [0, 0, 0, 0, 0, 0.26], root: [0, 0, 2, 0.08, 0, 0], away: [1], shut: [0.3], legL: [-0.2, -0.35, 0], legR: [-0.2, 0.35, 0], mouth: [1.2, 1] },
    hit: { armL: [-8, 15, 11, 3, 12, 22], armR: [8, 15, 11, -3, 15, 24], head: [0, 2, -2, 0.18, 0, 0.1], away: [1], shut: [1] },
  },
  dive: {
    warn: { root: [0, 6, -3, -0.36, 0, 0], armL: [-9, 15, 0, -23, 7, -8], armR: [9, 15, 0, 23, 7, -8], legL: [-0.7, 0.3, 0], legR: [-0.7, -0.3, 0], mouth: [1.2, 2.1], stalk: [0.95, 0.25, -0.2] },
    hit: { stalk: [0.7, 0.8, 0], root: [0, -2, 6, 0.75, 0, 0], armL: [-9, 16, 5, -25, 20, 12], armR: [9, 16, 5, 25, 20, 12], legL: [0.3, 0.2, 0], legR: [0.3, -0.2, 0], shut: [0.8] },
  },
  fade: { warn: { shut: [1], head: [0, -1, 0, 0.15, 0, 0] }, hit: {} },
};

const STATES: Readonly<Record<string, Pose>> = {
  Recovering: { root: [0, -1, 0, -0.16, 0, 0], armL: [-8.5, 15, 4, -15, 3, 10], armR: [8.5, 15, 4, 15, 3, 10], stalk: [0.85, 0.5, 0.3], shut: [0.55], head: [0, -1, 0, 0.05, 0, 0.08] },
  Rallying: { armL: [-9, 17, 1, -20, 35, -2], armR: [9, 17, 1, 27, 29, -2], stalk: [0.2, 1, 0], head: [0, 1, 0, -0.26, 0, 0.1], mouth: [1.6, 2.9], shut: [1], root: [0, 3, 0, 0, 0, -0.07] },
  Napping: { root: [0, -2, 0, 0.1, 0, 0.12], head: [0, -2, 1, 0.3, 0, 0.22], shut: [1], armL: [-8, 14, 8, -3, 8, 12], armR: [8, 14, 8, 6, 10, 14], stalk: [0.95, 0.35, 0.2], mouth: [0.8, 1], ear: [0.3] },
  Won: { armL: [-8.5, 15, 8, -5, 9, 12.5], armR: [8.5, 16, 4, 18, 12, 13], head: [0, 0, 0, -0.04, 0, 0.08], shut: [0.08] },
};
const SMILE: Pose = { armL: [-8.5, 15, 12, -14, 24.5, 20.5], armR: [8.5, 15, 12, 14, 24.5, 20.5], away: [1], joy: [1], root: [0, 2.5, 0, -0.05, 0, 0], legL: [-0.45, 0.2, 0], legR: [-0.45, -0.2, 0], ear: [-0.25] };

export interface PandaPose { core: string; tell: Kind | null; u: number; still: boolean; won: boolean }

export function posePanda(parts: Parts, ratio: number, p: PandaPose, clock: number, show?: DeityShow) {
  const rig = PlushRig.of(parts), m = rig.mood(ratio, show, p.won ? 'Won' : p.core, clock);
  if (!show && p.tell) { m.warning = p.tell; m.warn = p.u; }
  const t = m.t, id = m.warning;
  const munch = Math.max(0, wave(t, 1.5));
  let pose = blend(REST, STATES[m.state] ?? {}, 1);
  if (m.state === 'Idle' || m.state === 'Watching' || m.won) {
    const heavy = m.won ? 0.05 : 0.5 - 0.4 * m.ratio + (p.still ? 0.2 : 0);
    pose = { ...pose, mouth: [1, 1 + 0.9 * munch], shut: [heavy], head: [0, 0.4 * munch, 0, 0.02 * wave(t, 0.25), 0.08 * wave(t, 0.09), pose.head![5]! + 0.05 * wave(t, 0.13)], legL: [-0.1 + 0.1 * wave(t, 0.4), 0, 0], legR: [-0.1 - 0.1 * wave(t, 0.4), 0, 0], look: [0.7 * Math.round(wave(t, 0.11)), 0] };
  }
  if (id) pose = { ...pose, shut: [0.1], look: [0, 0] };
  pose = perform(pose, MOVES, m);
  if (id === 'chew') pose = { ...pose, mouth: [1.2, 1 + 1.4 * munch * m.warn], look: [0, -0.6] };
  if (id === 'thicket' && m.strike <= 0) pose = blend(pose, MOVES.thicket.hit, 0.75 * Math.max(0, wave(t, 1.6)) * ease(m.warn * 3));
  if (id === 'sit' && m.strike <= 0) pose = { ...pose, root: [pose.root![0]!, pose.root![1]!, 0, pose.root![3]!, 0, pose.root![5]! * wave(t, 1.1)] };
  if (id === 'tumble' && m.strike <= 0) pose = { ...pose, root: [0, pose.root![1]!, 0, pose.root![3]! + 0.16 * m.warn * wave(t, 1.8), 0, 0] };
  if (id === 'tumble' && m.strike > 0 && m.strike < 0.75) pose = { ...pose, root: [0, pose.root![1]!, 0, 0, 0, 0] };
  if (id === 'cradle' && m.strike <= 0) pose = { ...pose, head: [0, 0, 0, 0, 0, pose.head![5]! * wave(t, 0.5, 0.25)] };
  if (m.smile > 0) {
    const k = ease(m.smile * 2.2);
    pose = id ? { ...pose, joy: [k] } : blend(pose, { ...SMILE, head: [0, 0, 0, 0, 0, 0.16 * wave(t, 1.3)] }, k);
  }
  if (m.block > 0 && !id && m.smile <= 0) {
    const k = ease(m.block * 2.5);
    pose = blend(pose, { head: [0, 0, 0, -0.18 * m.from[1], 0.4 * m.from[0], 0.08 * m.from[0]], shut: [0.22], mouth: [1, 1], look: [m.from[0] * 1.4, m.from[1]] }, k);
  }
  const g = (name: string) => pose[name] ?? REST[name] ?? [0, 0, 0, 0, 0, 0];
  rig.begin();
  const [x, y, z, rx, ry, rz] = g('root') as [number, number, number, number, number, number];
  rig.spin('root', [0, 20, 2], [rx, m.yaw + ry, rz], [x, y + 0.5 * wave(t, 0.4), z]);
  const breath = 0.02 * wave(t, m.state === 'Napping' ? 0.25 : 0.4);
  const squash = g('body')[1]!;
  rig.grow('body', 1 + (1 - squash) * 0.6 - breath * 0.5, squash + breath, 1 + (1 - squash) * 0.6);
  const h = g('head');
  rig.shift('head', h[0]!, h[1]! + breath * 12 - (1 - squash) * 12, h[2]!);
  rig.turn('head', h[3]!, h[4]!, h[5]!);
  const a = g('armL'), b = g('armR');
  rig.reach('armL', a.slice(0, 3) as unknown as Point, a.slice(3) as unknown as Point, ARM);
  rig.reach('armR', b.slice(0, 3) as unknown as Point, b.slice(3) as unknown as Point, ARM);
  for (const s of ['L', 'R']) { const l = g('leg' + s); rig.turn('leg' + s, l[0]!, l[1]!, l[2]!); }
  const st = g('stalk');
  rig.point('stalk', 'armR', [st[0]!, st[1]!, st[2]!]);
  if ((pose.away?.[0] ?? 0) > 0.5) rig.hide('stalk');
  const flick = t % 5.7 < 0.3 ? 0.25 * wave(t, 6) : 0;
  rig.turn('earL', 0, 0, g('ear')[0]! + flick);
  rig.turn('earR', 0, 0, -g('ear')[0]!);
  const mouth = g('mouth');
  rig.grow('mouth', mouth[0]!, mouth[1]!, 1);
  const look = g('look');
  rig.face(FACE, { shut: g('shut')[0]!, joy: g('joy')[0]!, look: [look[0]!, look[1]!], wide: 0 }, t);
  rig.commit(t, m.strike > 0 ? 24 : 12);
}
