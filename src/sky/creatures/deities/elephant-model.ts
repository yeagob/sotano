import { PlushRig, blend, ease, perform, stance, wave, type Move, type Pose } from '../../render/plush-pose';
import { FACE_JOINED, box, face, pair, side } from '../../render/plush-parts';
import type { PlushPart } from '../../render/plush';
import type { DeityShow, Parts } from '../../types';
import type { ElephantMind } from './elephant';

const FELT = 'plush.elephant.body', DARK = 'plush.elephant.dark', HI = 'plush.elephant.hi';
const MAUVE = 'plush.elephant.ear', TUSK = 'plush.elephant.tusk', EYE = 'plush.elephant.eye', LINE = 'plush.elephant.line';

const nails = (parent: string, x: number, y: number, z: number): PlushPart[] =>
  [-2.2, 0, 2.2].map(d => box([1.7, 1.8, 1], [x + d, y, z - Math.abs(d) * 0.12], TUSK, { parent }));

export const ELEPHANT_BODY: readonly PlushPart[] = [
  box([0, 0, 0], [0, 0, 0], FELT, { name: 'root' }),
  box([16, 14, 20], [0, 12, -1], FELT, { name: 'body', parent: 'root', bevel: 4.5 }),
  box([17.2, 9.5, 17], [0, -2.4, 0], FELT, { parent: 'body', bevel: 2.9 }),
  box([11, 4, 14], [0, -6.2, 1], HI, { parent: 'body', bevel: 1.8 }),
  box([14, 11, 11], [0, 7, 5.5], FELT, { parent: 'body', bevel: 3 }),
  box([1.6, 8, 1.6], [0, 1, -11.4], DARK, { parent: 'body', rot: [0.45, 0, 0] }),
  box([3, 3.6, 3], [0, -3.4, -13.4], LINE, { parent: 'body', rot: [0.45, 0, 0], taper: [0.5, 0.5] }),
  ...pair(s => [
    box([7.4, 10, 7.4], [s * 5.4, 9.5, 5.2], FELT, { name: side(s, 'legF'), parent: 'root', bevel: 2.2, off: [0, -3.5, 0] }),
    box([8.2, 4, 8.2], [0, -7.2, 0.2], DARK, { parent: side(s, 'legF'), bevel: 1.8 }),
    ...nails(side(s, 'legF'), 0, -7.6, 4.2),
  ]),
  box([0, 0, 0], [0, 9.5, -7], FELT, { name: 'legsB', parent: 'root' }),
  ...pair(s => [
    box([7.6, 10, 7.6], [s * 5.6, -3.5, 0], FELT, { parent: 'legsB', bevel: 2.2 }),
    box([8.4, 4, 8.4], [s * 5.6, -7.2, 0.2], DARK, { parent: 'legsB', bevel: 1.8 }),
  ]),
];

export const ELEPHANT_HEAD: readonly PlushPart[] = [
  box([35, 27, 25], [0, 32, 5], FELT, { name: 'head', parent: 'root', bevel: 8 }),
  box([18.8, 4, 8.8], [0, 15.2, 0], FELT, { parent: 'head', taper: [0.62, 0.55] }),
  ...[-2.6, 0.4, 3].map((x, i) => box([2, 5, 2], [x, 18.4 - i * 0.4, 1 - i], LINE, { parent: 'head', rot: [0.3 - i * 0.2, 0, x * -0.13], taper: [0.3, 0.3] })),
  ...pair(s => [
    box([11, 12, 15], [s * 12.4, -5.6, 2.6], HI, { parent: 'head', bevel: 4.8 }),
    box([3.2, 8, 3.2], [s * 7.8, -10.6, 13.4], TUSK, { parent: 'head', rot: [2.05, 0, s * 0.12], taper: [0.45, 0.45] }),
  ]),
  box([14, 6.6, 9], [0, -11.4, 8.4], HI, { parent: 'head', bevel: 2.4 }),
  ...pair(s => [
    box([21, 29, 3.6], [s * 15, 2.5, -3], FELT, { name: side(s, 'ear'), parent: 'head', cut: 7.5, taper: [1.22, 1], off: [s * 9.5, -1.5, 0] }),
    box([14.6, 22, 1], [s * 9.8, -1.2, 1.9], MAUVE, { parent: side(s, 'ear'), cut: 5.4, taper: [1.22, 1] }),
  ]),
  box([10, 10, 9], [0, -4.6, 12.4], FELT, { name: 'trunk', parent: 'head', bevel: 3, off: [0, -2, 1.4] }),
  box([8, 11, 8], [0, -6, 1.6], FELT, { name: 'trunk2', parent: 'trunk', bevel: 2.4, off: [0, -4, 0] }),
  box([8.6, 1.2, 8.6], [0, -3.4, 0], DARK, { parent: 'trunk2' }),
  box([6.8, 10.5, 6.8], [0, -8, 0], FELT, { name: 'trunk3', parent: 'trunk2', bevel: 2, off: [0, -4, 0] }),
  box([7.3, 1.2, 7.3], [0, -3.2, 0], DARK, { parent: 'trunk3' }),
  box([6, 7, 6], [0, -8, 0], HI, { name: 'tip', parent: 'trunk3', bevel: 1.8, off: [0, -2.4, 0] }),
  ...pair(s => [box([1.4, 1, 2.2], [s * 1.2, -5.6, 0], EYE, { parent: 'tip', matte: true })]),
  box([11, 10, 10], [0, -9.5, 0], 'mat.palestone.base', { name: 'stone', parent: 'tip', bevel: 2.8, matte: true }),
  ...face({
    x: 9.8, y: 1.8, z: 12.5, w: 5.4, h: 6.4, iris: 'plush.elephant.iris', eye: EYE, shine: TUSK, lid: FELT, line: LINE,
    mouth: 'plush.elephant.mouth', tongue: 'plush.elephant.cheek', mouthAt: [-9.4, 11.6], mouthWide: 7, cheek: [13.6, -3.4, 10.2], blush: 'plush.elephant.cheek', joined: true,
  }),
];

const trunk = (a: number, b: number, c: number, d: number, z = 0): Pose => ({ trunk: [a, 0, z], trunk2: [b, 0, z * 0.35], trunk3: [c, 0, z * 0.25], tip: [d, 0, 0] });
const ears = (back: number, lift = 0): Pose => ({ earL: [0, back, -lift], earR: [0, -back, lift] });
const REST: Pose = {
  root: [0, 0, 0, 0, 0, 0], body: [1, 1], head: [0, 0, 0, 0, 0, 0], legFL: [0, 0, 0], legFR: [0, 0, 0], legsB: [0, 0, 0],
  ...ears(0.42), ...trunk(-0.3, 0.1, -0.25, -0.55), shut: [0.42], joy: [0], look: [0, 0], stoned: [0],
};

const MOVES: Readonly<Record<string, Move>> = {
  'trunk-spray': {
    warn: { ...trunk(-1.75, -0.75, -0.7, -0.5), head: [0, 0, 0, -0.1, 0, 0], body: [1.08, 1.06], shut: [0.1], ...ears(0.6) },
    hit: { ...trunk(-1.5, 0.05, -0.1, 0.1), head: [0, 0, 2, 0.1, 0, 0], body: [0.96, 0.96], ...ears(0.2) },
  },
  'trunk-swat': {
    warn: { trunk: [-0.5, 0, 1.35], trunk2: [0, 0, 0.35], trunk3: [0, 0, 0.35], tip: [0, 0, 0.4], head: [0, 0, 0, 0, 0.32, -0.14], root: [-2, 0, 0, 0, 0.1, -0.12], shut: [0.05], ...ears(0.3) },
    hit: { trunk: [-0.7, 0, -1.3], trunk2: [0, 0, -0.35], trunk3: [0, 0, -0.35], tip: [0, 0, -0.3], head: [0, 0, 2, 0, -0.35, 0.14], root: [2, 0, 2, 0, -0.1, 0.1] },
  },
  'mud-wallow': {
    warn: { root: [0, -1, 2, 0.3, 0, 0], head: [0, -2, 3, 0.16, 0, 0], ...trunk(-0.5, 0.2, 0.3, -1), legFL: [-0.6, 0, -0.25], legFR: [-0.6, 0, 0.25], legsB: [-0.25, 0, 0], shut: [0.55], ...ears(0.15, -0.3) },
    hit: { root: [0, 2, 0, -0.12, 0, 0], head: [0, 0, 0, -0.16, 0, 0], ...trunk(-2.1, -0.2, 0.1, 0.1), ...ears(0.5, 0.2) },
  },
  'dust-bath': {
    warn: { ...trunk(-0.75, 0.05, -0.2, -0.5, 0.85), head: [0, -1, 1, 0.12, 0, -0.16], shut: [0.6], ...ears(0.75) },
    hit: { ...trunk(-2.5, -0.5, -0.4, -0.3), head: [0, 0, 0, -0.14, 0, 0.1], shut: [1], ...ears(0.2) },
  },
  'memory-stone': {
    warn: { ...trunk(-2.35, -0.25, -0.05, 0), head: [0, 0, -1, -0.16, 0, 0], root: [0, 0, -1, -0.07, 0, 0], shut: [0], look: [0, 1], stoned: [1], ...ears(0.5) },
    hit: { ...trunk(-1.2, 0.1, 0.1, 0), head: [0, 0, 3, 0.16, 0, 0], root: [0, 0, 2, 0.1, 0, 0] },
  },
  'ear-fan': {
    warn: { ...ears(-0.35, 0.42), ...trunk(-0.15, 0.7, 0.6, 0.4), head: [0, -1, 2, 0.1, 0, 0], shut: [0.3] },
    hit: { ...ears(1.05, -0.1), ...trunk(-0.15, 0.7, 0.6, 0.4), head: [0, 0, 4, 0.05, 0, 0], shut: [0.7] },
  },
  'low-rumble': {
    warn: { root: [0, 1, 0, -0.14, 0, 0.09], legFR: [-1.25, 0, 0], head: [0, 0, 0, 0.12, 0, -0.1], ...trunk(-0.05, 0.12, 0.05, 0), shut: [0.3], ...ears(0.35, -0.3) },
    hit: { root: [0, -2, 1, 0.14, 0, 0], legFR: [0, 0, 0], head: [0, -2, 2, 0.12, 0, 0], ...trunk(-0.1, 0.1, 0, -0.2), shut: [0.8], ...ears(0.3, 0.2) },
  },
  trumpet: {
    warn: { root: [0, 3, -1, -0.38, 0, 0], legFL: [-0.9, 0, 0], legFR: [-0.6, 0, 0], legsB: [0.38, 0, 0], ...trunk(-1.9, -0.7, 0.5, 0.7), ...ears(0.05, 0.3), shut: [0] },
    hit: { root: [0, 0, 3, 0.05, 0, 0], ...trunk(-1.95, -0.1, -0.1, -0.3), ...ears(-0.2, 0.42), head: [0, 0, 3, -0.08, 0, 0], shut: [0.9] },
  },
  'heavy-water': {
    warn: { head: [0, -5, 4, 0.52, 0, 0], root: [0, -1, 0, 0.06, 0, 0], ...trunk(-0.5, 0.5, 0.5, 0.5), ...ears(0.25, -0.6), shut: [1], legFL: [-0.15, 0, 0], legFR: [-0.15, 0, 0] },
    hit: { head: [0, -1, 2, 0.05, 0, 0], ...trunk(-0.7, 0.1, -0.1, -0.3), ...ears(0.35, -0.4), shut: [0.85] },
  },
  'trunk-lift': {
    warn: { ...trunk(-0.95, -0.15, -0.35, -0.95, -0.38), head: [0, 0, 2, 0.02, -0.12, 0.2], root: [0, 0, 3, 0.05, 0, 0], legFL: [-0.45, 0, 0], shut: [0.05], ...ears(0.1, 0.1) },
    hit: { ...trunk(-1.7, -0.5, -0.9, -1), head: [0, 0, 1, -0.12, 0, 0.1], shut: [0.2] },
  },
  dive: {
    warn: { root: [0, 4, -3, -0.26, 0, 0], legFL: [-0.7, 0, -0.2], legFR: [-0.7, 0, 0.2], legsB: [0.6, 0, 0], ...ears(0.95, 0.3), ...trunk(0.05, 0.5, 0.6, 0.5), shut: [0] },
    hit: { root: [0, 0, 7, 0.42, 0, 0], legFL: [-0.9, 0, 0], legFR: [-0.9, 0, 0], legsB: [0.9, 0, 0], ...ears(1.1), ...trunk(-1.1, 0.1, 0.1, 0), shut: [0.6] },
  },
  fade: { warn: { shut: [1], head: [0, -1, 1, 0.14, 0, 0] }, hit: {} },
};

const DRINK: Pose = { ...trunk(-0.95, 1.15, 1.25, 0.6), head: [0, -1, 1, 0.1, 0, 0], shut: [0.75], ...ears(0.4, -0.25) };
const STATES: Readonly<Record<string, Pose>> = {
  Listening: { ...ears(-0.1, 0.25), head: [0, 0, 0, 0, 0, 0.16], shut: [0.2], ...trunk(-0.1, 0.1, 0.05, -0.2) },
  Recovering: DRINK,
  Rallying: { ...ears(0.05, 0.3), ...trunk(-2, -0.4, 0.3, 0.5), shut: [1], root: [0, 2, 0, -0.16, 0, 0], legFL: [-0.6, 0, 0], legsB: [0.16, 0, 0] },
  Won: { ...ears(0.35, -0.15), ...trunk(-0.4, 0.05, -0.4, -0.8), head: [0, 0, 0, 0, 0, 0.09], shut: [0.1] },
};
const SMILE: Pose = { joy: [1], ...trunk(-2.2, -0.35, 0.2, 0.7, 0.14), root: [0, 3, 0, -0.08, 0, 0], legFL: [-0.55, 0, 0], legFR: [-0.25, 0, 0], shut: [0] };

const BY_POSE: Readonly<Record<string, string>> = {
  'curl-up': 'trunk-spray', 'swing-back': 'trunk-swat', blow: 'mud-wallow', sweep: 'dust-bath', 'lift-stone': 'memory-stone', beat: 'ear-fan', press: 'low-rumble', raise: 'trumpet', lower: 'heavy-water', reach: 'trunk-lift',
};

export function poseElephant(parts: Parts, ratio: number, mind: ElephantMind | null, show?: DeityShow) {
  const own = mind?.pose === 'Listening' || mind?.pose === 'Rallying' || mind?.pose === 'Recovering' || mind?.pose === 'Won' ? mind.pose : undefined;
  const rig = PlushRig.of(parts), m = rig.mood(ratio, show, own, mind?.clock ?? 0), t = m.t;
  if (!show && mind) { m.yaw = mind.yaw; m.warning = BY_POSE[mind.pose ?? ''] ?? null; if (m.warning) m.warn = 1; }
  const id = m.warning;
  let pose = blend(REST, { ...ears(0.42, -0.35 * m.ratio), shut: [0.42 - 0.34 * m.ratio] }, 1);
  pose = blend(pose, STATES[m.state] ?? {}, 1);
  if (m.state === 'Watching' || m.state === 'Idle' || m.won) {
    const sway = wave(t, 0.22);
    pose = { ...pose, ...trunk(pose.trunk![0]! + 0.08 * wave(t, 0.3), 0.1 + 0.08 * wave(t, 0.3, 0.8), pose.trunk3![0]!, pose.tip![0]! + 0.1 * wave(t, 0.3, 0.6), 0.16 * sway), head: [0, 0, 0, 0.02 * wave(t, 0.3), 0.06 * wave(t, 0.09), pose.head![5]! + 0.03 * sway], root: [0, 0, 0, 0, 0, 0.025 * sway], look: [0.7 * Math.round(wave(t, 0.1)), 0] };
    const flap = t % 6.1 < 0.8 ? 0.25 * Math.sin(Math.PI * ((t % 6.1) / 0.8)) : 0;
    pose = { ...pose, earL: [0, pose.earL![1]! - flap, pose.earL![2]!], earR: [0, pose.earR![1]! + flap, pose.earR![2]!] };
  }
  if (m.state === 'Recovering') pose = { ...pose, tip: [0.6 + 0.12 * wave(t, 0.8), 0, 0] };
  if (id) pose = { ...pose, shut: [0.15], look: [0, 0], root: [0, 0, 0, 0, 0, 0] };
  pose = perform(pose, MOVES, m);
  const live = m.strike <= 0 ? ease(m.warn * 2) : 0;
  if (id === 'dust-bath' && live) { const k = pose.trunk![2]! * wave(t, 0.9, 0.25); pose = { ...pose, trunk: [pose.trunk![0]!, 0, k], head: [0, -1, 1, 0.12, 0, -0.16 * wave(t, 0.9, 0.25)] }; }
  if (id === 'ear-fan' && live) { const k = 0.3 * live * (1 - wave(t, 1.5, 0.25)); pose = { ...pose, earL: [0, pose.earL![1]! + k, pose.earL![2]!], earR: [0, pose.earR![1]! - k, pose.earR![2]!] }; }
  if (id === 'mud-wallow' && live) pose = { ...pose, root: [1.5 * live * wave(t, 1.1), pose.root![1]!, pose.root![2]!, pose.root![3]!, 0, 0.07 * live * wave(t, 1.1)] };
  if (id === 'trunk-lift' && live) pose = { ...pose, tip: [pose.tip![0]! + 0.25 * live * wave(t, 1.2), 0, 0] };
  if (m.smile > 0) {
    const k = ease(m.smile * 2.2);
    pose = id ? { ...pose, joy: [k] } : blend(pose, { ...SMILE, ...ears(0.15 + 0.25 * wave(t, 1.6), 0.25), head: [0, 0, 0, -0.06, 0, 0.12 * wave(t, 1.3)] }, k);
  }
  if (m.block > 0 && !id && m.smile <= 0) {
    pose = blend(pose, { head: [0, 0, 0, -0.18 * m.from[1], 0.4 * m.from[0], 0.08 * m.from[0]], shut: [0.25], look: [m.from[0] * 1.4, m.from[1]], ...ears(0.6) }, ease(m.block * 2.5));
  }
  const { stoned, ...body } = pose;
  stance(rig, body, m, { pivot: [0, 11, -2], arms: {}, face: FACE_JOINED });
  if (stoned![0]! < 0.5) rig.hide('stone');
  rig.commit(t, m.strike > 0 ? 24 : 12);
}
