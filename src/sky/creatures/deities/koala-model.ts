import { clamp01, PlushRig, blend, ease, perform, stance, wave, type Move, type Point, type Pose } from '../../render/plush-pose';
import { FACE, box, face, pair, side } from '../../render/plush-parts';
import type { PlushPart } from '../../render/plush';
import type { DeityShow, Parts } from '../../types';

const FUR = 'plush.koala.base', DARK = 'plush.koala.dark', HI = 'plush.koala.hi', CREAM = 'plush.koala.cream';
const LINE = 'plush.koala.outline', NOSE = 'plush.koala.nose', CLAW = 'plush.koala.claw', PAD = 'plush.koala.pad';
const WOOD = 'mat.skywood.base', LEAF = 'mat.skyleaf.base';

const leaf = (parent: string, at: Point, turn: number, size = 9): PlushPart =>
  box([3.4, size, 1], at, LEAF, { parent, rot: [0.2, 0, turn], taper: [0.2, 1] });

const BODY: readonly PlushPart[] = [
  box([6, 52, 6], [0, 26, -13], WOOD, { name: 'branch', bevel: 1.8 }),
  box([34, 4.5, 5], [0, -23.4, 5], WOOD, { parent: 'branch' }),
  ...pair(s => [leaf('branch', [s * 17, -18.6, 5.4], s * -0.5)]),
  leaf('branch', [0, 29, 0], -0.4),
  box([0, 0, 0], [0, 0, 0], FUR, { name: 'root' }),
  box([16, 16, 14], [0, 13, 0], FUR, { name: 'body', parent: 'root', bevel: 4 }),
  box([20, 11, 17], [0, -3.4, 0], FUR, { parent: 'body', bevel: 4 }),
  box([12, 14, 4], [0, -1.2, 7.4], CREAM, { parent: 'body', bevel: 1.9 }),
  box([18, 11, 14.4], [0, 6.2, -0.2], FUR, { parent: 'body', bevel: 3 }),
  box([11, 9, 4], [0, 6.6, 5.7], CREAM, { parent: 'body' }),
  box([0, 0, 0], [0, 6, 3], DARK, { name: 'legs', parent: 'root' }),
  ...pair(s => [
    box([8, 7.5, 12], [s * 7.6, 0, 3], FUR, { parent: 'legs', bevel: 2.5 }),
    box([8.6, 8.6, 4], [s * 7.6, 0.8, 9], DARK, { parent: 'legs', bevel: 1.9 }),
    box([4.4, 3.6, 1], [s * 7.6, -0.2, 11], PAD, { parent: 'legs' }),
    ...[-2.4, 0, 2.4].map(x => box([1.4, 1.6, 1], [s * 7.6 + x, 3 - Math.abs(x) * 0.2, 11], PAD, { parent: 'legs' })),
  ]),
  ...pair(s => [
    box([7, 14, 7], [s * 8.5, 17, 1], FUR, { name: side(s, 'arm'), parent: 'root', bevel: 2.4, off: [0, -5.5, 0] }),
    box([8, 6.5, 8], [0, -12, 0], DARK, { parent: side(s, 'arm'), bevel: 2.4 }),
    ...[-2.5, 0, 2.5].map(x => box([1.4, 3.6, 1.6], [x, -16, 0.8], CLAW, { parent: side(s, 'arm'), rot: [Math.PI, 0, 0], taper: [0.4, 0.4] })),
  ]),
  box([0, 0, 0], [0, -14, 4.5], LEAF, { name: 'sprig', parent: 'armR' }),
  ...[-0.5, 0.5].map(z => box([4.6, 13, 1], [z * -7, 5.4, z], LEAF, { parent: 'sprig', rot: [0, 0, z], taper: [0.2, 1] })),
];

const HEAD: readonly PlushPart[] = [
  box([35, 26, 26], [0, 35, 1], FUR, { name: 'head', parent: 'root', bevel: 7 }),
  ...pair(s => [box([10, 14, 17], [s * 14.2, -5, 1], HI, { parent: 'head', bevel: 4.8 })]),
  box([17, 9.5, 7], [0, -7.6, 12], CREAM, { parent: 'head', bevel: 2.6 }),
  ...[-2, 2.2].map(x => box([4.4, 6, 3.8], [x, 14 - x * 0.2, 2 + x * 0.05], HI, { parent: 'head', rot: [0.3, 0, x * -0.16], taper: [0.3, 0.3] })),
  ...pair(s => [
    box([15, 14, 6.5], [s * 15, 7.5, -2], FUR, { name: side(s, 'ear'), parent: 'head', bevel: 3.1, off: [s * 6, 4, 0] }),
    box([9.5, 9, 2], [s * 6, 3.8, 3.2], CREAM, { parent: side(s, 'ear') }),
    ...[-0.75, 0.05, 0.85].map((a, i) => box([5, 5.4, 4.4], [s * (6 + 6.6 * Math.cos(a)), 4 + 6.2 * Math.sin(a), 1 + i * 0.13], HI, { parent: side(s, 'ear'), rot: [0, 0, s * (a - 0.4 * i)] })),
  ]),
  box([8.4, 12, 6], [0, -2.4, 14.4], NOSE, { name: 'nose', parent: 'head', bevel: 2.5 }),
  box([3, 1.1, 0.8], [-0.8, 3.2, 3], PAD, { parent: 'nose', matte: true }),
  ...face({
    x: 9.4, y: 1.4, z: 13.2, w: 5.6, h: 6.6, iris: 'plush.koala.iris', eye: NOSE, shine: CREAM, lid: FUR, line: LINE,
    mouth: 'plush.koala.mouth', tongue: 'plush.koala.cheek', mouthAt: [-9.3, 14], mouthWide: 5.4, cheek: [13, -3.6, 9.6], blush: 'plush.koala.cheek',
  }),
  box([9, 8, 7], [0, 19.5, 0], FUR, { name: 'joey', parent: 'head' }),
  box([12, 9, 8.6], [0, 7, 0.6], FUR, { parent: 'joey', bevel: 2.6 }),
  ...pair(s => [
    box([5, 5, 2.4], [s * 6.4, 11, 0], CREAM, { parent: 'joey' }),
    box([1.8, 2, 0.8], [s * 3.3, 7.6, 5], NOSE, { parent: 'joey', matte: true }),
  ]),
  box([2.8, 3.8, 1.6], [0, 6, 5], NOSE, { parent: 'joey', matte: true }),
];

export const KOALA_MODEL = { body: BODY, head: HEAD };

const grip = (s: number): number[] => [s * 8, 17, -1, s * 5, 20, -14];
const REST: Pose = {
  root: [0, 0, 0, 0, 0, 0], body: [1, 1], head: [0, 0, 0, 0, 0, 0], legs: [0, 0, 0], armL: grip(-1), armR: grip(1),
  earL: [0, 0, 0], earR: [0, 0, 0], branch: [0, 0, 0, 0, 0, 0], joey: [0, 0, 0, 0, 0, 0], mouth: [1, 1], shut: [0.45], joy: [0], look: [0, 0], sprigWay: [0, 1, 0.1], toy: [0], leaf: [0],
};
const arms = (x: number, y: number, z: number, from: Point = [8.5, 17, 3]): Pose => ({ armL: [-from[0], from[1], from[2], -x, y, z], armR: [from[0], from[1], from[2], x, y, z] });
const ears = (z: number): Pose => ({ earL: [0, 0, z], earR: [0, 0, -z] });
const SPIN = 2.55;

const MOVES: Readonly<Record<string, Move>> = {
  'let-go': {
    warn: { root: [5, 3, 5, 0, 0, -0.42], armL: [-8, 18, 0, -15, 34, -9], armR: [9, 17, 3, 27, 25, 10], head: [0, 0, 0, 0, 0, 0.3], legs: [-0.25, 0, 0], shut: [0.05], mouth: [1, 1.7] },
    hit: { root: [0, -7, 8, 0.1, 0, 0], ...arms(24, 36, 6), legs: [-0.6, 0, 0], shut: [0], mouth: [1.2, 2.6], ...ears(0.5) },
  },
  'leaf-drop': {
    warn: { root: [0, 3, 2, -0.24, 0, 0], armL: [-8, 18, -1, -7, 24, -14], armR: [9.5, 18, 2, 25, 41, 7], leaf: [1], sprigWay: [0.15, 1, 0.1], head: [0, 0, 0, -0.12, -0.2, 0.14], legs: [-0.5, 0, 0], shut: [0.1], mouth: [1.2, 1.6] },
    hit: { root: [0, -3, 3, 0.2, 0, 0], armL: [-8, 18, -1, -7, 24, -14], armR: [9.5, 17, 6, 20, 14, 19], leaf: [1], sprigWay: [0.3, 0.1, 1], head: [0, 0, 0, 0.1, 0, 0], shut: [0.6] },
  },
  'scent-mark': {
    warn: { root: [0, 0, 7, 0.05, SPIN, 0], ...arms(6, 21, 18, [8.5, 17, 5]), head: [0, 0, -2, 0, -0.75, -0.12], shut: [0.75] },
    hit: { root: [0, 4, 7, 0, SPIN, 0], ...arms(6, 26, 18, [8.5, 17, 5]), head: [0, 0, -2, 0, -0.9, 0], shut: [1] },
  },
  haze: {
    warn: { ...arms(8, 20, 22, [8.5, 16, 8]), leaf: [1], sprigWay: [-0.62, 0.78, 0.1], head: [0, 1, -2, 0.1, 0, 0.1], shut: [0.6], mouth: [1.3, 1.6] },
    hit: { ...arms(13, 14, 17, [8.5, 16, 8]), leaf: [1], sprigWay: [0.2, 1, 0.1], head: [0, 0, 4, 0.14, 0, 0], shut: [0.8], mouth: [0.8, 2.6] },
  },
  hug: {
    warn: { ...arms(28, 17, 13), root: [0, 0, 6, 0.14, 0, 0], head: [0, 0, 0, -0.1, 0, 0.18], shut: [0.1], mouth: [1.3, 1.6], ...ears(-0.2) },
    hit: { armL: [-8, 16, 10, 4, 14, 22], armR: [8, 16, 10, -4, 17, 25], root: [0, 0, 7, 0.12, 0, 0], head: [0, 1, -2, 0.12, 0, 0.12], shut: [1] },
  },
  joey: {
    warn: { ...arms(16.5, 49, 4, [10, 18, 2]), toy: [1], shut: [0], look: [0, 1], head: [0, 0, 0, -0.08, 0, 0], mouth: [1.1, 1.5], ...ears(-0.35) },
    hit: { ...arms(12, 30, 26, [9, 17, 8]), toy: [0], root: [0, 0, 4, 0.26, 0, 0], shut: [0], mouth: [1.2, 2] },
  },
  bellow: {
    warn: { body: [1.24, 1.1], root: [0, 1, 0, -0.1, 0, 0], ...arms(22, 8, 6, [10.5, 17, 2]), head: [0, 2, -3, -0.38, 0, 0], shut: [0.7], mouth: [0.8, 0.8], ...ears(0.45) },
    hit: { body: [0.96, 0.94], root: [0, 0, 5, 0.14, 0, 0], ...arms(22, 10, -6, [9, 17, 2]), head: [0, 0, 5, 0.1, 0, 0], shut: [0.5], mouth: [1.9, 2.6], ...ears(-0.3) },
  },
  sigh: {
    warn: { body: [1.08, 1.12], armL: [-8.5, 17, 6, -3, 15, 13], armR: [8.5, 17, 6, 3, 13, 14.5], head: [0, 3, 0, -0.3, 0, -0.16], shut: [1], mouth: [0.6, 0.6], ...ears(-0.4) },
    hit: { body: [1.05, 0.9], armL: [-8.5, 15, 5, -14, 4, 11], armR: [8.5, 15, 5, 14, 4, 11], head: [0, -2, 3, 0.26, 0, 0], shut: [0.9], mouth: [0.9, 2], ...ears(0.5) },
  },
  lullaby: {
    warn: { armL: [-8.5, 16, 9, 8, 11, 18], armR: [8.5, 16, 9, -8, 14, 20], head: [0, 0, 1, 0.14, 0, 0.32], root: [0, 0, 3, 0, 0, 0.12], shut: [1], ...ears(0.3) },
    hit: { armL: [-8.5, 16, 7, -17, 17, 19], armR: [8.5, 16, 7, 17, 17, 19], head: [0, 0, 2, 0.06, 0, 0], shut: [1], mouth: [1.2, 2] },
  },
  'hold-fast': {
    warn: { ...arms(22, 41, 14, [9, 18, 6]), root: [0, 3, 4, 0.08, 0, 0], head: [0, -1, 0, 0.06, 0, 0], legs: [-0.4, 0, 0], shut: [0], mouth: [1.4, 2], ...ears(-0.3) },
    hit: { armL: [-8, 16, 10, -4, 13, 25], armR: [8, 16, 10, 4, 13, 25], root: [0, -1, 8, 0.24, 0, 0], shut: [0.6] },
  },
  dive: {
    warn: { ...arms(24, 7, -8, [9, 16, 0]), root: [0, 5, 0, -0.34, 0, 0], legs: [-0.7, 0, 0], shut: [0], mouth: [1.2, 2.1] },
    hit: { ...arms(25, 21, 12, [9, 16, 5]), root: [0, -1, 9, 0.6, 0, 0], legs: [0.25, 0, 0], shut: [0.7] },
  },
  fade: { warn: { shut: [1], head: [0, -1, 1, 0.16, 0, 0], armL: [-8.5, 16, 8, -3, 12, 13], armR: [8.5, 16, 8, 3, 12, 14.5] }, hit: {} },
};

const NAP: Pose = { shut: [1], head: [0, -2, 0, 0.2, 0, 0.24], root: [0, -1, 0, 0, 0, 0.06], ...ears(0.35) };
const STATES: Readonly<Record<string, Pose>> = {
  Asleep: NAP,
  Dozing: { ...NAP, armL: [-8.5, 15, 6, -5, 9, 12.5], armR: [8.5, 15, 6, 6, 9, 12.5] },
  Stirring: { shut: [0.7], armR: [9, 18, 3, 24, 36, 5], head: [0, 0, 0, -0.18, 0, -0.14], mouth: [1.5, 2.1] },
  Clinging: { root: [0, 0, 7, 0.04, SPIN, 0], armL: [-8.5, 17, 5, -6, 21, 18], armR: [8.5, 17, 5, 6, 21, 18], head: [0, 0, -2, 0.1, -0.7, 0], shut: [0.5], ...ears(0.4) },
  Recovering: { shut: [0.8], head: [0, -2, 1, 0.16, 0, -0.14], armL: [-8.5, 15, 5, -14, 4, 11], armR: [8.5, 15, 5, 14, 4, 11], ...ears(0.45) },
  Rallying: { ...arms(23, 36, 2, [9, 18, 1]), shut: [1], head: [0, 1, 0, -0.24, 0, 0.1], mouth: [1.8, 2.7], root: [0, 2, 0, 0, 0, -0.07] },
  Won: { armL: [-8.5, 15, 8, -5, 9, 13], armR: [8.5, 15, 8, 5, 9, 14.5], shut: [0.1], head: [0, 0, 0, -0.04, 0, 0.1] },
};
const SMILE: Pose = { ...arms(14, 23, 17, [8.5, 16, 10]), joy: [1], root: [0, 2.5, 3, -0.05, 0, 0], legs: [-0.35, 0, 0], ...ears(-0.3), shut: [0] };
const HELD = { sprig: 'armR' };

export function koalaProgress(parts: Parts, ratio: number, show?: DeityShow) {
  const rig = PlushRig.of(parts), m = rig.mood(ratio, show), t = m.t, id = m.warning, r = m.ratio;
  let pose = blend(REST, {
    armL: grip(-1).map((v, i) => v + ([-8.5, 15, 6, -7, 9, 13][i]! - v) * ease(r * 3)),
    armR: grip(1).map((v, i) => v + ([8.5, 15, 6, 7, 9, 13][i]! - v) * ease(r * 3 - 1)),
    shut: [0.45 - 0.4 * clamp01(r * 1.2)],
  }, 1);
  pose = blend(pose, STATES[m.state] ?? {}, 1);
  if (m.state === 'Watching' || m.state === 'Idle' || m.won) {
    pose = { ...pose, head: [0, 0, 0, 0.02 * wave(t, 0.25), 0.07 * wave(t, 0.08), pose.head![5]! + 0.06 * wave(t, 0.11)], look: [0.7 * Math.round(wave(t, 0.1)), 0], legs: [0.08 * wave(t, 0.3), 0, 0] };
  }
  if (id) pose = { ...pose, shut: [0.15], look: [0, 0] };
  pose = perform(pose, MOVES, m);
  const live = m.strike <= 0 ? ease(m.warn * 2) : 0, add = (name: string, i: number, v: number) => { pose = { ...pose, [name]: pose[name]!.map((q, k) => (k === i ? q + v * live : q)) }; };
  if (id === 'leaf-drop') { add('root', 5, 0.09 * wave(t, 2)); add('branch', 5, 0.05 * wave(t, 2)); }
  if (id === 'scent-mark') add('root', 1, 2 * wave(t, 1.3));
  if (id === 'haze') add('mouth', 1, 0.7 * Math.max(0, wave(t, 1.6)));
  if (id === 'lullaby') { add('head', 5, 0.32 * (wave(t, 0.5, 0.25) - 1)); add('root', 5, 0.12 * (wave(t, 0.5, 0.25) - 1)); }
  if (id === 'let-go') add('armR', 4, 4 * wave(t, 1.6));
  if (id === 'joey') add('joey', 1, 1.5 * Math.abs(wave(t, 1)));
  if (m.smile > 0) {
    const k = ease(m.smile * 2.2);
    pose = id ? { ...pose, joy: [k] } : blend(pose, { ...SMILE, head: [0, 0, 0, 0, 0, 0.16 * wave(t, 1.3)] }, k);
  }
  if (m.block > 0 && !id && m.smile <= 0) {
    pose = blend(pose, { head: [0, 0, 0, -0.18 * m.from[1], 0.4 * m.from[0], 0.08 * m.from[0]], shut: [0.25], mouth: [1, 1], look: [m.from[0] * 1.4, m.from[1]] }, ease(m.block * 2.5));
  }
  const { toy, leaf: leaves, ...body } = pose;
  stance(rig, body, m, { pivot: [0, 15, 0], arms: { armL: 15.5, armR: 15.5 }, held: HELD, face: FACE });
  rig.about('branch', m.yaw);
  if (toy![0]! < 0.5) rig.hide('joey');
  if (leaves![0]! < 0.5) rig.hide('sprig');
  rig.commit(t, m.strike > 0 ? 24 : 12);
}
