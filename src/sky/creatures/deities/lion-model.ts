import { PlushRig, blend, clamp01, ease, perform, stance, wave, type Move, type Pose } from '../../render/plush-pose';
import { FACE, box, face, pair, side } from '../../render/plush-parts';
import type { PlushPart } from '../../render/plush';
import type { DeityShow, Parts } from '../../types';

const FELT = 'plush.lion.felt.base', DARK = 'plush.lion.felt.dark', HI = 'plush.lion.felt.hi';
const MANE = 'plush.lion.mane.base', SHADE = 'plush.lion.mane.dark', GLOW = 'plush.lion.mane.hi';
const CREAM = 'plush.lion.muzzle', NOSE = 'plush.lion.nose', EYE = 'plush.lion.eye';

const petals = (n: number, r: number, size: readonly [number, number, number], z: number, t: 'plush.lion.mane.dark' | 'plush.lion.mane.hi', off: number): PlushPart[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i + off) / n * 2 * Math.PI;
    return box([size[0], size[1], size[2]], [Math.sin(a) * r, Math.cos(a) * r * 0.97, z + (i % 2) * 0.5], t, { parent: 'mane', rot: [0, 0, -a], taper: [0.34, 0.6] });
  });

export const LION_BODY: readonly PlushPart[] = [
  box([0, 0, 0], [0, 0, 0], FELT, { name: 'root' }),
  box([16, 14, 21], [0, 12, -1], FELT, { name: 'body', parent: 'root', bevel: 4 }),
  box([13, 13, 7], [0, 2, 8.4], MANE, { parent: 'body', rot: [Math.PI, 0, 0], taper: [0.5, 0.66] }),
  box([9, 7, 4], [0, -3.4, 10], SHADE, { parent: 'body', rot: [Math.PI - 0.2, 0, 0], taper: [0.45, 0.6] }),
  ...pair(s => [
    box([6.6, 11, 6.8], [s * 5.65, 10.5, 6], FELT, { name: side(s, 'legF'), parent: 'root', bevel: 2, off: [0, -3.6, 0] }),
    box([7.8, 4.4, 9], [0, -8.3, 1.2], HI, { parent: side(s, 'legF'), bevel: 1.8 }),
    ...[-1.4, 1.4].map(x => box([0.7, 2, 0.7], [x, -8.2, 5.6], DARK, { parent: side(s, 'legF'), matte: true })),
  ]),
  box([0, 0, 0], [0, 10.5, -7], FELT, { name: 'legsH', parent: 'root' }),
  ...pair(s => [
    box([7.4, 9.6, 10.4], [s * 5.6, -3, 0.4], FELT, { parent: 'legsH', bevel: 2.5 }),
    box([7.6, 4.4, 9], [s * 5.8, -8.3, 2.4], HI, { parent: 'legsH', bevel: 1.8 }),
  ]),
  box([2.6, 2.6, 12], [0, 15, -10.5], FELT, { name: 'tail', parent: 'root', off: [0, 0, -5.4] }),
  box([2.3, 9, 2.3], [0, 3.6, -10.4], FELT, { parent: 'tail', rot: [-0.15, 0, 0] }),
  box([5.6, 7, 5.6], [0, 9.8, -11.2], SHADE, { parent: 'tail', taper: [0.6, 0.6] }),
];

export const LION_HEAD: readonly PlushPart[] = [
  box([24, 22, 20], [0, 30, 8], FELT, { name: 'head', parent: 'root', bevel: 6 }),
  ...pair(s => [
    box([8.4, 9, 11], [s * 9, -4.6, 2], HI, { parent: 'head', bevel: 3.4 }),
    box([8.4, 7.4, 6.4], [s * 3.5, -5.2, 10.6], CREAM, { parent: 'head', bevel: 2.4 }),
    box([0.9, 0.9, 0.6], [s * 4.6, -5.2, 13.75], DARK, { parent: 'head', matte: true }),
    box([4, 1.6, 1.4], [s * 6.4, 7.2, 9.4], DARK, { parent: 'head', rot: [0, 0, s * -0.04], matte: true }),
  ]),
  box([8.6, 4.6, 6], [0, -10, 8.4], HI, { name: 'jaw', parent: 'head', bevel: 1.9 }),
  box([7.2, 4.8, 0.8], [0, 4.2, 3.2], EYE, { parent: 'jaw', matte: true }),
  ...pair(s => [box([1.7, 2.6, 1.3], [s * 2.7, 3.4, 3.5], CREAM, { parent: 'jaw', taper: [0.4, 0.5], matte: true })]),
  box([7, 12, 1.4], [0, 1, 9.6], HI, { parent: 'head', taper: [0.6, 1] }),
  box([6.6, 4, 4], [0, -2.2, 13], NOSE, { parent: 'head', bevel: 1.5 }),
  box([36, 35, 12.6], [0, 0.5, -5], MANE, { name: 'mane', parent: 'head', cut: 10.5 }),
  box([29, 28, 5], [0, 0, 6], GLOW, { parent: 'mane', cut: 8.5 }),
  ...petals(12, 17.6, [12, 12, 6.4], -0.4, SHADE, 0),
  ...petals(10, 14, [11, 9.4, 4], 5.7, GLOW, 0.5),
  ...[-4.6, 0, 4.6].map(x => box([6, 8, 4.4], [x, 12.2 - Math.abs(x) * 0.12, 11.5 + x * 0.05], MANE, { parent: 'mane', rot: [2.5, 0, x * -0.06], taper: [0.35, 0.5] })),
  ...pair(s => [
    box([8.4, 8, 4], [s * 9.4, 10.4, 5.4], FELT, { name: side(s, 'ear'), parent: 'head', cut: 2.6, off: [s * 1.4, 2.4, 0] }),
    box([5, 4.8, 1], [s * 1.4, 2, 2.1], CREAM, { parent: side(s, 'ear'), cut: 1.6 }),
  ]),
  ...face({
    x: 6.5, y: 2.6, z: 10, w: 4.8, h: 5.8, iris: 'plush.lion.iris', eye: EYE, shine: CREAM, lid: FELT, line: SHADE,
    mouth: 'plush.lion.mouth', tongue: 'plush.lion.cheek', mouthAt: [-7.15, 11], mouthWide: 5, cheek: [9.6, -1.4, 7.4], blush: 'plush.lion.cheek',
  }),
];

export interface LionPose {
  ratio: number;
  pose: string | null;
  state: string;
  stare: number;
  blink: number;
  yaw: number;
  clock: number;
}

export const STARE_FLARE = 1.2 / 5;

const REST: Pose = {
  root: [0, 0, 0, 0, 0, 0], body: [1, 1], head: [0, 0, 0, 0, 0, 0], legFL: [0, 0, 0], legFR: [0, 0, 0], legsH: [0, 0, 0], tail: [0.15, 0.3, 0],
  jaw: [0, 0, 0, 0, 0, 0], mane: [1, 1], earL: [0, 0, 0], earR: [0, 0, 0], mouth: [1, 1], shut: [0.2], joy: [0], look: [0, 0], eyes: [1, 1],
};
const mane = (k: number): Pose => ({ mane: [k, k] });
const ears = (back: number, out = 0): Pose => ({ earL: [-back, 0, out], earR: [-back, 0, -out] });

const MOVES: Readonly<Record<string, Move>> = {
  roar: {
    warn: { ...mane(1.17), root: [0, 1, -2, -0.2, 0, 0], legsH: [0.2, 0, 0], legFL: [0.12, 0, 0], legFR: [0.12, 0, 0], head: [0, 1, -2, -0.24, 0, 0], body: [1.1, 1.06], mouth: [1.9, 5.4], jaw: [0, -6, 1.6, 0.2, 0, 0], shut: [0.55], tail: [0.7, 0.4, 0] },
    hit: { ...mane(1.26), root: [0, 0, 3, 0.1, 0, 0], legsH: [-0.1, 0, 0], legFL: [-0.2, 0, -0.12], legFR: [-0.2, 0, 0.12], head: [0, 0, 5, 0.02, 0, 0], mouth: [2, 5.8], jaw: [0, -6.6, 1.6, 0.2, 0, 0], shut: [0.45], ...ears(0.5) },
  },
  crosswind: {
    warn: { root: [-2, 0, 0, 0, 0.95, 0], head: [0, 0, 0, 0, -0.75, -0.1], tail: [1, 0.2, 0], shut: [0.05], ...ears(0, 0.3) },
    hit: { root: [1, 0, 0, 0, 0.5, 0], head: [0, 0, 1, 0, -0.45, 0.1], tail: [0.1, -1.2, 0], shut: [0.5] },
  },
  'long-grass': {
    warn: { root: [0, -4.5, 0, 0, 0, 0], body: [1.08, 0.82], legFL: [-1.25, 0, -0.16], legFR: [-1.25, 0, 0.16], legsH: [-0.8, 0, 0], head: [0, -7, 3, 0.12, 0, 0], ...mane(0.95), ...ears(0.9, 0.5), shut: [0.05], tail: [0.05, 0.8, 0] },
    hit: { root: [0, -1, 4, -0.05, 0, 0], legFL: [-0.5, 0, 0], legFR: [-0.5, 0, 0], head: [0, -2, 4, 0, 0, 0], shut: [0] },
  },
  pounce: {
    warn: { root: [-5, -1, -3, 0.4, 0.8, 0], legFL: [-1.45, 0, -0.1], legFR: [-1.45, 0, 0.1], legsH: [-0.42, 0, 0], head: [4, -1, 3, -0.26, -0.7, 0], shut: [0], tail: [1.25, 0, 0], ...ears(-0.1, -0.2) },
    hit: { root: [0, 5, 9, -0.35, 0, 0], legFL: [-1.5, 0, -0.35], legFR: [-1.5, 0, 0.35], legsH: [0.9, 0, 0], head: [0, 0, 2, 0.2, 0, 0], ...mane(1.12), mouth: [1.4, 1.9], tail: [0.2, 0, 0] },
  },
  scrape: {
    warn: { root: [-2, 1, 0, -0.08, 0.12, 0.12], legFR: [-1.95, 0, 0.35], head: [0, 0, 1, 0.12, 0, -0.16], shut: [0.3], tail: [0.6, -0.6, 0] },
    hit: { root: [1, -1, 3, 0.14, -0.12, -0.08], legFR: [-0.5, 0, -0.35], head: [0, -1, 3, 0.16, 0, 0], shut: [0.5] },
  },
  'dusk-call': {
    warn: { root: [0, 1, -1, -0.4, 0, 0], legFL: [0.4, 0, 0.1], legFR: [0.4, 0, -0.1], legsH: [0.1, 0, 0], head: [0, 2, 0, -0.2, 0, 0.12], ...mane(0.92), body: [1.06, 1.1], shut: [1], mouth: [0.8, 1.7], tail: [0.15, 0, 0], ...ears(0.7) },
    hit: { root: [0, 0, 0, -0.3, 0, 0], legFL: [0.3, 0, 0.1], legFR: [0.3, 0, -0.1], head: [0, 1, 2, -0.3, 0, 0], ...mane(1.05), shut: [1], mouth: [1.2, 2.7] },
  },
  'mane-flare': {
    warn: { ...mane(1.34), head: [0, -2, 2, 0.24, 0, 0.34], root: [0, 0, 0, 0.04, 0, 0], legFL: [-0.1, 0, -0.22], legFR: [-0.1, 0, 0.22], shut: [1], ...ears(0.3) },
    hit: { ...mane(1.42), head: [0, 1, 1, -0.16, 0, 0], shut: [0], legFL: [-0.1, 0, -0.22], legFR: [-0.1, 0, 0.22] },
  },
  'noon-sun': {
    warn: { head: [0, 1, 0, -0.16, 0, -0.42], mouth: [1.7, 2.9], shut: [1], legFL: [-1.1, 0, -0.2], root: [0, 0, 0, -0.06, 0, 0.07], ...ears(0.8, 0.3), tail: [0.35, 0.9, 0] },
    hit: { head: [0, 0, 4, 0.08, 0, 0], ...mane(1.18), shut: [0], eyes: [1.22, 1.22], mouth: [1, 0.8] },
  },
  'scruff-hold': {
    warn: { root: [0, 5, 0, -0.72, 0, 0], legsH: [0.72, 0, 0], legFL: [-1.15, 0, -0.62], legFR: [-1.15, 0, 0.62], head: [0, 0, 0, 0.6, 0, 0.16], shut: [0.2], mouth: [1.2, 1.5], tail: [0.9, 0.5, 0] },
    hit: { root: [0, 0, 6, -0.12, 0, 0], legsH: [0.12, 0, 0], legFL: [-1.45, 0, 0.32], legFR: [-1.45, 0, -0.32], head: [0, -1, 4, 0.24, 0, 0], shut: [0.9] },
  },
  dive: {
    warn: { root: [0, 5, -4, -0.3, 0, 0], legFL: [-0.5, 0, -0.85], legFR: [-0.5, 0, 0.85], legsH: [0.7, 0, 0], head: [0, 0, 1, 0.22, 0, 0], ...mane(1.1), shut: [0], tail: [1, 0, 0], ...ears(0.8, 0.4) },
    hit: { root: [0, 0, 9, 0.4, 0, 0], legFL: [-1.6, 0, -0.2], legFR: [-1.6, 0, 0.2], legsH: [1, 0, 0], head: [0, 0, 2, -0.25, 0, 0], shut: [0.3], tail: [0.4, 0, 0] },
  },
  fade: { warn: { shut: [1], head: [0, -1, 1, 0.14, 0, 0] }, hit: {} },
};

const LYING: Pose = { root: [0, -4.5, 0, 0, 0, 0], body: [1.06, 0.86], legFL: [-1.35, 0, 0.14], legFR: [-1.35, 0, -0.14], legsH: [-0.8, 0, 0], tail: [0.05, 0.9, 0] };
const STATES: Readonly<Record<string, Pose>> = {
  Basking: { ...LYING, head: [0, -7, 4, 0.16, 0, 0.2], shut: [1], ...ears(0.4, 0.2) },
  Recovering: { ...LYING, head: [0, -4, 2, 0.06, 0, -0.12], shut: [0.7], mouth: [1.1, 1.5] },
  Rallying: { ...mane(1.22), root: [0, 2, 0, -0.3, 0, 0], legsH: [0.3, 0, 0], legFL: [-0.5, 0, -0.1], legFR: [0.2, 0, 0], head: [0, 1, 1, -0.16, 0, 0], mouth: [1.7, 2.8], shut: [1] },
  Pouncing: { root: [0, 2, 5, -0.25, 0, 0], legFL: [-1.4, 0, -0.3], legFR: [-1.4, 0, 0.3], legsH: [0.8, 0, 0], head: [0, 0, 1, 0.16, 0, 0], shut: [0] },
  Scruffing: { root: [0, 0, 4, -0.1, 0, 0], legsH: [0.1, 0, 0], legFL: [-1.4, 0, 0.3], legFR: [-1.4, 0, -0.3], head: [0, -1, 3, 0.2, 0, 0], shut: [0.85] },
  Glaring: { ...mane(1.18), head: [0, 0, 3, 0.1, 0, 0], shut: [0], eyes: [1.22, 1.22] },
  Won: { root: [0, 0, 0, -0.1, 0, 0], legFL: [0.1, 0, 0], legFR: [0.1, 0, 0], legsH: [0.02, 0, 0], head: [0, 0, 0, 0.06, 0, 0.1], shut: [0.3], tail: [0.4, 0.6, 0], mouth: [1.2, 1.2] },
};
const SMILE: Pose = { joy: [1], ...mane(1.1), root: [0, 2, 1, -0.12, 0, 0], legsH: [0.12, 0, 0], legFR: [-1.75, 0, 0.3], legFL: [0.12, 0, 0], tail: [1, 0.3, 0], ...ears(-0.1, -0.15), shut: [0] };
const BY_POSE: Readonly<Record<string, string>> = { lift: 'roar', lash: 'crosswind', crouch: 'pounce', sink: 'long-grass', rake: 'scrape', chest: 'dusk-call', fluff: 'mane-flare', yawn: 'noon-sun' };

export function poseLion(parts: Parts, p: LionPose, show?: DeityShow) {
  const rig = PlushRig.of(parts), m = rig.mood(p.ratio, show, p.state === 'Hurt' ? undefined : p.state, p.clock), t = m.t;
  if (!show) { m.yaw = p.yaw; if (p.pose) { m.warning = BY_POSE[p.pose] ?? null; m.warn = 1; } }
  const id = m.warning, soft = 1.05 - 0.1 * m.ratio;
  let pose = blend(REST, { ...mane(soft), shut: [0.24 - 0.14 * m.ratio] }, 1);
  pose = blend(pose, STATES[m.state] ?? {}, 1);
  if (m.state === 'Watching' || m.state === 'Idle' || m.won) {
    pose = { ...pose, head: [0, 0, 0, pose.head![3]! + 0.02 * wave(t, 0.25), 0.07 * wave(t, 0.08), pose.head![5]! + 0.04 * wave(t, 0.12)], look: [0.7 * Math.round(wave(t, 0.1)), 0], tail: [pose.tail![0]! + 0.12 * wave(t, 0.3), 0.55 * wave(t, 0.22), 0] };
    const flick = t % 5.3 < 0.4 ? 0.3 * Math.sin(Math.PI * (t % 5.3) / 0.4) : 0;
    pose = { ...pose, earR: [0, 0, -flick] };
  }
  if (m.state === 'Basking') pose = { ...pose, tail: [0.05, 0.9 + 0.3 * wave(t, 0.2), 0] };
  if (p.stare > 0) {
    const flare = clamp01((p.stare - (1 - STARE_FLARE)) / STARE_FLARE);
    pose = { ...pose, ...mane(soft * (1 + 0.08 * p.stare + 0.12 * flare)), shut: [0], look: [0, 0], head: [0, 0, 3 * p.stare, 0.08 * p.stare, 0, 0], eyes: [1 + 0.22 * flare, 1 + 0.22 * flare] };
  }
  if (id) pose = { ...pose, shut: [0.1], look: [0, 0], eyes: [1, 1] };
  pose = perform(pose, MOVES, m);
  const live = m.strike <= 0 ? ease(m.warn * 2) : 0;
  if (id === 'crosswind' && live) pose = { ...pose, tail: [pose.tail![0]!, pose.tail![1]! + 0.75 * live * wave(t, 1.6), 0] };
  if (id === 'pounce' && live) pose = { ...pose, root: [pose.root![0]! + 1.6 * live * wave(t, 1.8), pose.root![1]!, pose.root![2]!, pose.root![3]!, pose.root![4]!, 0.05 * live * wave(t, 1.8)] };
  if (id === 'scrape' && live) pose = { ...pose, legFR: [pose.legFR![0]! + 0.35 * live * (1 - wave(t, 1.4, 0.25)), 0, pose.legFR![2]!] };
  if (id === 'mane-flare' && live) pose = { ...pose, head: [0, -2, 2, 0.24, 0, 0.34 * live * wave(t, 1.6, 0.25)] };
  if (m.smile > 0) {
    const k = ease(m.smile * 2.2);
    pose = id ? { ...pose, joy: [k] } : blend(pose, { ...SMILE, head: [0, 0, 1, 0.06, 0, 0.14 * wave(t, 1.3)] }, k);
  }
  if (m.block > 0 && !id && m.smile <= 0) {
    pose = blend(pose, { head: [0, 0, 0, -0.18 * m.from[1], 0.4 * m.from[0], 0.08 * m.from[0]], shut: [0.25], mouth: [1, 1], look: [m.from[0] * 1.4, m.from[1]] }, ease(m.block * 2.5));
  }
  if (p.blink > 0) pose = { ...pose, shut: [1] };
  stance(rig, pose, m, { pivot: [0, 9, -5], arms: {}, face: FACE });
  rig.commit(t, m.strike > 0 ? 24 : 12);
}
