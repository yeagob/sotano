import type * as THREE from 'three';
import { PlushRig, blend, ease, perform, stance, wave, type FaceKit, type Move, type Pose } from '../../render/plush-pose';
import { FACE_JOINED, box, face, pair, side } from '../../render/plush-parts';
import type { PlushPart } from '../../render/plush';
import type { DeityShow, Parts } from '../../types';

export interface HorsePose {
  yaw: number;
  head: number;
  swing: number;
  rear: number;
  crouch: number;
  stride: number; gait: number;
  tail: number;
  ears: number;
  mane: number;
  flare: number;
  tremble: number;
  t: number;
  hurt: number;
}

export const restPose = (): HorsePose => ({ yaw: 0, head: 0, swing: 0, rear: 0, crouch: 0, stride: 0, gait: 0, tail: 0, ears: 0, mane: 0, flare: 0, tremble: 0, t: 0, hurt: 0 });

const COAT = 'plush.horse.coat.base', DARK = 'plush.horse.coat.dark', HI = 'plush.horse.coat.hi';
const MANE = 'plush.horse.mane', TUFT = 'plush.horse.mane.hi', EYE = 'plush.horse.eye', SHINE = 'plush.horse.shine';

const leg = (parent: string, x: number, y: number, z: number, wide: number): PlushPart[] => [
  box([wide + 1.1, 5, 6.9], [x, y - 7.3, z + 0.2], HI, { parent, taper: [0.7, 0.7] }),
  box([wide + 0.4, 3, 7], [x, y - 9.5, z + 0.7], MANE, { parent, bevel: 0.9 }),
];

export const HORSE_BODY: readonly PlushPart[] = [
  box([0, 0, 0], [0, 0, 0], COAT, { name: 'root' }),
  box([14, 13, 22], [0, 14, -1], COAT, { name: 'body', parent: 'root', bevel: 3.8 }),
  box([10.5, 9, 6], [0, 0.4, 9.2], HI, { parent: 'body', bevel: 2.4 }),
  ...pair(s => [
    box([5.8, 11, 5.8], [s * 4.3, 11, 6.4], COAT, { name: side(s, 'legF'), parent: 'root', bevel: 1.9, off: [0, -3.6, 0] }),
    ...leg(side(s, 'legF'), 0, 0, 0, 5.8),
  ]),
  box([0, 0, 0], [0, 11, -7.6], COAT, { name: 'legsB', parent: 'root' }),
  ...pair(s => [box([6.6, 11, 8], [s * 4.5, -3.2, 0], COAT, { parent: 'legsB', bevel: 2.2 }), ...leg('legsB', s * 4.5, 0, 0, 5.8)]),
  box([4.4, 5, 6], [0, 17.6, -10.6], MANE, { name: 'tail', parent: 'root', off: [0, 0.4, -2.4] }),
  box([7.4, 14, 7], [0, -6, -6.4], MANE, { parent: 'tail', rot: [0.26, 0, 0], bevel: 2.4, taper: [0.8, 0.8] }),
  box([5, 7, 4.6], [0, -14, -8.8], TUFT, { parent: 'tail', rot: [Math.PI + 0.3, 0, 0], taper: [0.4, 0.4] }),
];

export const HORSE_HEAD: readonly PlushPart[] = [
  box([11.9, 16, 10.6], [0, 17, 6], COAT, { name: 'neck', parent: 'root', bevel: 2.8, off: [0, 5.4, 0] }),
  box([4, 15, 4.4], [0, 6, -6.4], MANE, { parent: 'neck', taper: [1, 0.7] }),
  box([28, 23, 20], [0, 16, 2], COAT, { name: 'head', parent: 'neck', bevel: 6 }),
  ...pair(s => [box([7.4, 9.6, 11], [s * 9.6, -5.2, 2.4], COAT, { parent: 'head', bevel: 3 })]),
  box([18, 12.6, 17], [0, -5.2, 13.4], HI, { parent: 'head', bevel: 4.2 }),
  box([12.6, 5, 11], [0, -11.6, 13], HI, { parent: 'head', bevel: 1.9 }),
  box([7.4, 13, 2.4], [0, 4.4, 9.8], HI, { parent: 'head', taper: [0.56, 0.7] }),
  box([0, 0, 0], [0, -3.4, 21.7], EYE, { name: 'nostrils', parent: 'head' }),
  ...pair(s => [box([2.7, 2.4, 1], [s * 4.1, 0, 0], EYE, { parent: 'nostrils', rot: [0, 0, s * 0.35], matte: true })]),
  ...pair(s => [
    box([6.6, 11, 4.8], [s * 9, 10, 0], COAT, { name: side(s, 'ear'), parent: 'head', off: [0, 4.6, 0], taper: [0.42, 0.5] }),
    box([3.8, 7.4, 1], [0, 4.2, 2], DARK, { parent: side(s, 'ear'), rot: [-0.11, 0, 0], taper: [0.4, 1] }),
  ]),
  box([9, 7, 20], [0, 10.6, -2.4], MANE, { name: 'mane', parent: 'head', bevel: 2.6 }),
  ...[-9, -3, 3].map((z, i) => box([6.4 - i * 0.3, 8, 6.4], [0, 4.4 - Math.abs(z + 3) * 0.16, z], i % 2 ? TUFT : MANE, { parent: 'mane', rot: [-0.4, 0, 0], taper: [0.6, 0.35] })),
  ...[-4.2, 0, 4.2].map((x, i) => box([5, i === 1 ? 10 : 8, 3.6], [x, 0.4 - Math.abs(x) * 0.1, 12.2], i === 1 ? TUFT : MANE, { parent: 'mane', rot: [2.78, 0, x * -0.05], taper: [0.35, 0.5], bevel: 0.9 })),
  ...pair(s => [
    box([6.4, 13, 8], [s * 11.6, -3.6, -4.2], MANE, { parent: 'mane', rot: [Math.PI - 0.1, 0, s * 0.14], taper: [0.76, 0.8], bevel: 1.8 }),
    box([6, 13, 7.4], [s * 10, -12.4, -5.6], TUFT, { parent: 'mane', rot: [Math.PI - 0.16, 0, s * 0.05], taper: [0.5, 0.5], bevel: 1.8 }),
  ]),
  box([5.6, 1.5, 4], [0, -9.4, 20.2], 'plush.horse.mouth', { name: 'mouth', parent: 'head', off: [0, -0.75, 0], matte: true }),
  ...face({
    x: 8.2, y: 3.2, z: 10, w: 5, h: 6.4, iris: 'plush.horse.iris', eye: EYE, shine: SHINE, lid: COAT, line: MANE,
    mouth: 'plush.horse.mouth', tongue: 'plush.horse.cheek', mouthAt: [-9.4, 21.2], mouthWide: 5.4, cheek: [11.4, -2.4, 9.6], blush: 'plush.horse.cheek', joined: true,
  }),
];

const FACE: FaceKit = { ...FACE_JOINED, hides: ['mouth'] };

export const HORSE_DEITY_PARTS: readonly PlushPart[] = [...HORSE_BODY, ...HORSE_HEAD];

const REST: Pose = {
  root: [0, 0, 0, 0, 0, 0], body: [1, 1], neck: [0, 0, 0], head: [0, 0, 0, 0, 0, 0], legFL: [0, 0, 0], legFR: [0, 0, 0], legsB: [0, 0, 0],
  tail: [0, 0, 0], mane: [1, 1], nostrils: [1, 1], earL: [0, 0, 0.12], earR: [0, 0, -0.12], mouth: [1, 1], shut: [0.16], joy: [0], look: [0, 0], eyes: [1, 1],
};
const ears = (back: number, out = 0.12): Pose => ({ earL: [-back, 0, out], earR: [-back, 0, -out] });
const back = (a: number): Pose => ({ legsB: [a, 0, 0] });
const front = (a: number, wide = 0): Pose => ({ legFL: [a, 0, -wide], legFR: [a, 0, wide] });

const MOVES: Readonly<Record<string, Move>> = {
  stamp: {
    warn: { root: [0, 3, -1, -0.78, 0, 0], ...back(0.78), legFL: [-0.7, 0, -0.1], legFR: [-1.35, 0, 0.1], neck: [0.32, 0, 0], head: [0, 0, 0, 0.36, 0, 0], tail: [0.4, 0, 0], shut: [0], ...ears(-0.15) },
    hit: { root: [0, -1, 2, 0.12, 0, 0], ...back(-0.12), ...front(-0.12, 0.14), neck: [0.35, 0, 0], head: [0, 0, 0, 0.1, 0, 0], shut: [0.6], ...ears(0.5) },
  },
  gust: {
    warn: { root: [-2, 0, 0, 0, 1.15, 0], neck: [0, -0.35, 0], head: [0, 0, 0, 0, -0.75, 0.1], tail: [1.5, 0.2, 0], shut: [0.25], ...ears(0.2, 0.3) },
    hit: { root: [2, 0, 0, 0, 1.45, 0], neck: [0, -0.4, 0], head: [0, 0, 0, 0, -0.8, -0.05], tail: [1.1, -1.1, 0], shut: [0.6] },
  },
  send: {
    warn: { root: [-1, 1, 0, -0.1, 0.12, 0.08], ...back(0.1), legFR: [-1.5, 0, 0.12], legFL: [0.1, 0, 0], neck: [-0.06, 0.2, 0], head: [0, 0, 0, -0.1, 0.5, 0.12], shut: [0.1], ...ears(-0.2), tail: [0.7, 0, 0] },
    hit: { root: [0, 0, 2, 0.05, 0, 0], legFR: [-1.1, 0, 0.1], neck: [0.2, 0, 0], head: [0, 0, 0, 0.12, -0.2, 0], shut: [0.2] },
  },
  dust: {
    warn: { root: [7, -3, 0, 0, 0.1, 0.86], ...front(-1.1, 0.35), ...back(0.9), neck: [0, 0, -0.2], head: [0, 0, 0, 0, 0, -0.3], shut: [1], ...ears(0.3, 0.5), tail: [0.8, 0.4, 0] },
    hit: { root: [-6, -2, 0, 0, -0.1, -0.7], ...front(-0.9, 0.35), ...back(0.9), neck: [0, 0, 0.2], head: [0, 0, 0, 0, 0, 0.2], shut: [1], tail: [0.8, -0.4, 0] },
  },
  snort: {
    warn: { root: [0, 0, -3, 0, 0, 0], ...front(-0.3, 0.1), ...back(-0.08), neck: [0.1, 0, 0], head: [0, 0, 0, -0.42, 0, 0], nostrils: [1.4, 1.4], ...ears(0.75, 0.3), shut: [0.42], body: [1.1, 1.05] },
    hit: { root: [0, 0, 4, 0.05, 0, 0], neck: [0.62, 0, 0], head: [0, 0, 2, -0.3, 0, 0], nostrils: [1.5, 1.5], shut: [0.85], ...ears(0.4) },
  },
  leap: {
    warn: { root: [0, -5.6, -2, 0.1, 0, 0], ...front(-1.25, 0.12), ...back(-0.95), body: [1.08, 0.88], neck: [0.5, 0, 0], head: [0, 0, 0, -0.42, 0, 0], ...ears(-0.2), shut: [0], tail: [0.2, 0, 0] },
    hit: { root: [0, 6, 6, -0.28, 0, 0], ...front(-1.3), ...back(1.1), neck: [0.3, 0, 0], head: [0, 0, 0, 0.02, 0, 0], ...ears(0.6), tail: [1.1, 0, 0] },
  },
  shake: {
    warn: { neck: [0.34, 0, 0], head: [0, 0, 0, 0.16, 0, 0.42], mane: [1.24, 1.24], ...ears(0.2, 0.55), shut: [1], ...front(0, 0.2) },
    hit: { neck: [-0.1, 0, 0], head: [0, 0, 0, -0.16, 0, -0.16], mane: [1.32, 1.32], ...front(0, 0.2), shut: [0.4], ...ears(0.2, 0.4) },
  },
  gallop: {
    warn: { root: [0, -1, -2, 0.14, 0, 0], ...back(-0.3), legFL: [-0.3, 0, 0], legFR: [0.5, 0, 0], neck: [0.72, 0, 0], head: [0, 0, 0, -0.1, 0, 0], ...ears(0.8, 0), shut: [0.42], tail: [0.9, 0, 0], nostrils: [1.2, 1.2] },
    hit: { root: [0, 2, 6, -0.08, 0, 0], ...front(-1.2), ...back(0.9), neck: [0.55, 0, 0], head: [0, 0, 0, -0.25, 0, 0], ...ears(0.7, 0), shut: [0.2], tail: [1.3, 0, 0] },
  },
  wave: {
    warn: { root: [0, 1, 0, -0.16, 0, 0], ...back(0.16), legFL: [0.16, 0, 0], legFR: [0.16, 0, 0], neck: [-0.12, 0, 0], head: [0, 0, 0, -0.16, 0, 0.24], mouth: [1.4, 2.6], shut: [1], ...ears(0.6, 0.35), tail: [0.7, 0.3, 0] },
    hit: { root: [0, 0, 2, 0, 0, 0], neck: [0.25, 0, 0], head: [0, 0, 1, -0.1, 0, 0], mouth: [1.6, 2.7], shut: [0.6], mane: [1.12, 1.12] },
  },
  panic: {
    warn: { root: [0, 0, -3, -0.2, 0, 0], ...back(-0.1), ...front(-0.15, 0.4), neck: [-0.2, 0, 0], head: [0, 0, 0, 0.28, 0, 0], eyes: [1.24, 1.24], shut: [0], ...ears(1.05, 0.5), mane: [1.14, 1.14], mouth: [1, 1.5] },
    hit: { root: [0, 3, -3, -0.55, 0, 0], ...back(0.5), ...front(-0.9, 0.3), neck: [0.1, 0, 0], head: [0, 0, 0, 0.3, 0, 0], eyes: [1.2, 1.2], shut: [0], ...ears(1, 0.5) },
  },
  snaking: {
    warn: { root: [0, -1.5, 0, 0.06, 0, 0], ...front(-0.2, 0.2), ...back(-0.2), neck: [1.05, 0, 0], head: [0, 0, 0, -0.78, 0, 0], ...ears(1.2, 0), shut: [0.4], tail: [0.2, 0, 0] },
    hit: { root: [0, -1, 5, 0.05, 0, 0], neck: [0.95, 0, 0], head: [0, 0, 1, -0.85, 0, 0], ...ears(1.1, 0), shut: [0.3], ...front(-0.5), ...back(0.4) },
  },
  fade: { warn: { shut: [1], neck: [0.3, 0, 0], head: [0, 0, 0, 0.16, 0, 0], ...ears(0.5, 0.3) }, hit: {} },
};

const STATES: Readonly<Record<string, Pose>> = {
  Grazing: { neck: [1.22, 0, 0], head: [0, 0, 0, -0.52, 0, 0], shut: [0.5], ...ears(0.2, 0.4) },
  Recovering: { neck: [0.75, 0, 0], head: [0, 0, 0, -0.4, 0, 0.08], shut: [0.7], ...ears(0.6, 0.5) },
  Gentled: { neck: [0.6, 0, 0], head: [0, 0, 0, -0.24, 0, 0.14], shut: [0.8], ...ears(0.3, 0.45), joy: [0] },
  Leaping: { root: [0, 0, 0, -0.16, 0, 0], ...front(-1.1), ...back(0.9), neck: [0.25, 0, 0], ...ears(0.6), tail: [1, 0, 0] },
  Rallying: { root: [0, 3, -1, -0.7, 0, 0], ...back(0.7), ...front(-1.1, 0.2), neck: [0.1, 0, 0], head: [0, 0, 0, 0.16, 0, 0], mouth: [1.4, 2.2], shut: [1], mane: [1.12, 1.12], tail: [0.8, 0, 0] },
  Won: { neck: [0.4, 0, 0], head: [0, 0, 0, -0.18, 0, 0.1], shut: [0.36], ...ears(-0.1), tail: [0.3, 0, 0] },
};
const SMILE: Pose = { joy: [1], root: [0, 2, 0, -0.18, 0, 0], ...back(0.18), legFL: [0.18, 0, 0], legFR: [-1.15, 0, 0.12], neck: [0.08, 0, 0], tail: [0.8, 0, 0], ...ears(-0.18, 0.2), shut: [0], mane: [1.05, 1.05] };

const byPose = (p: HorsePose) => p.rear ? 'stamp' : p.crouch ? 'leap' : p.tail ? 'gust' : p.flare ? 'snort' : p.swing ? 'snaking' : p.tremble ? 'panic' : p.mane ? 'shake' : null;

export function poseHorse(parts: Parts, _root: THREE.Object3D | null, p: HorsePose, ratio: number, show?: DeityShow) {
  const rig = PlushRig.of(parts), m = rig.mood(ratio, show && { ...show, yaw: p.yaw }, show ? undefined : p.head > 0.5 ? 'Grazing' : p.head > 0.4 ? 'Gentled' : 'Watching', p.t), t = m.t;
  if (!show) { m.yaw = p.yaw; m.warning = byPose(p); if (m.warning) m.warn = 1; }
  const id = m.warning;
  let pose = blend(REST, { ...ears(0.24 - 0.34 * Math.max(m.ratio, p.ears), 0.2), shut: [0.2 - 0.14 * m.ratio] }, 1);
  pose = blend(pose, STATES[m.state] ?? {}, 1);
  if (m.state !== 'Leaping' && m.state !== 'Rallying') {
    const chew = m.state === 'Grazing' ? 0.05 * wave(t, 0.9) : 0, nod = m.state === 'Won' ? 0.07 * wave(t, 0.5) : 0.03 * wave(t, 0.25);
    const flick = t % 4.7 < 0.4 ? 0.4 * Math.sin(Math.PI * (t % 4.7) / 0.4) : 0;
    pose = {
      ...pose, neck: [pose.neck![0]! + nod, pose.neck![1]! + 0.05 * wave(t, 0.1), 0], head: [0, 0, 0, pose.head![3]! + chew, 0.05 * wave(t, 0.08), pose.head![5]!],
      tail: [pose.tail![0]! + 0.08 * wave(t, 0.3), 0.32 * wave(t, 0.35), 0], earL: [pose.earL![0]!, 0, pose.earL![2]! + flick],
    };
  }
  if (p.gait > 0.02 && m.warn <= 0) {
    const beat = p.t * Math.max(0.5, p.gait) + p.stride * 0.1, g = p.gait;
    const a = 0.85 * g * wave(beat, 2.1), b = 0.85 * g * wave(beat, 2.1, 0.12), c = 0.85 * g * wave(beat, 2.1, 0.5);
    pose = {
      ...pose, legFL: [a - 0.1 * g, 0, 0], legFR: [b - 0.1 * g, 0, 0], legsB: [c, 0, 0],
      root: [0, 1.6 * g * Math.abs(wave(beat, 2.1)), 0, 0.07 * g * wave(beat, 2.1, 0.25), 0, 0], tail: [0.95 * g, 0.2 * wave(beat, 1), 0],
      neck: [Math.max(pose.neck![0]!, 0.4 * g), 0, 0], head: [0, 0, 0, -0.2 * g + 0.05 * g * wave(beat, 2.1), 0, 0], ...ears(0.5 * g, 0.1),
    };
  }
  if (id) pose = { ...pose, shut: [0.1], look: [0, 0] };
  pose = perform(pose, MOVES, m);
  const live = m.strike <= 0 ? ease(m.warn * 2) : 0, n = pose.neck!, h = pose.head!, r = pose.root!;
  if (live) {
    if (id === 'stamp') pose = { ...pose, legFL: [pose.legFL![0]! - 0.3 * live * wave(t, 1.5), 0, -0.1], legFR: [pose.legFR![0]! + 0.3 * live * wave(t, 1.5), 0, 0.1] };
    if (id === 'gust') pose = { ...pose, tail: [pose.tail![0]!, pose.tail![1]! + 0.6 * live * wave(t, 1.6), 0] };
    if (id === 'send') pose = { ...pose, legFR: [pose.legFR![0]! + 0.18 * live * wave(t, 1.4), 0, 0.12] };
    if (id === 'dust') pose = { ...pose, root: [r[0]!, r[1]!, 0, 0, r[4]!, r[5]! + 0.12 * live * wave(t, 1.2)] };
    if (id === 'shake') pose = { ...pose, head: [0, 0, 0, h[3]!, 0, 0.42 * live * wave(t, 1.8, 0.25)] };
    if (id === 'gallop') pose = { ...pose, legFR: [pose.legFR![0]! - 0.55 * live * (1 + wave(t, 1.5)), 0, 0] };
    if (id === 'panic') pose = { ...pose, root: [0.8 * live * wave(t, 2.2), r[1]!, r[2]!, r[3]!, 0, 0.03 * live * wave(t, 2.2)] };
    if (id === 'snaking') pose = { ...pose, neck: [n[0]!, 0.5 * live * wave(t, 0.8, 0.12), 0], head: [0, 0, 0, h[3]!, -0.3 * live * wave(t, 0.8, 0.12), 0] };
  }
  if (m.smile > 0) {
    const k = ease(m.smile * 2.2);
    pose = id || p.gait > 0.02 ? { ...pose, joy: [k] } : blend(pose, { ...SMILE, head: [0, 0, 0, 0.1 + 0.06 * wave(t, 1.4), 0, 0.12] }, k);
  }
  if (m.block > 0 && !id && m.smile <= 0) {
    pose = blend(pose, { neck: [0.05, 0.2 * m.from[0], 0], head: [0, 0, 0, -0.14 * m.from[1], 0.32 * m.from[0], 0.08 * m.from[0]], shut: [0.25], look: [m.from[0] * 1.4, m.from[1]] }, ease(m.block * 2.5));
  }
  if (p.hurt > 0.15 && !id && m.smile <= 0 && m.block <= 0) pose = { ...pose, neck: [pose.neck![0]!, pose.neck![1]!, 0.1] };
  stance(rig, pose, m, { pivot: [0, 10, -7], arms: {}, face: FACE });
  rig.commit(t, m.strike > 0 ? 24 : 12);
}
