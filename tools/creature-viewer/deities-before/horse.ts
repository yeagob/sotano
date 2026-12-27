import type * as THREE from 'three';
import { pal } from '../../../src/content/palette';
import { TX, type ModelPart } from '../../../src/enemies/types';
import type { DeityShow, Parts } from '../../../src/sky/types';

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

const c = {
  coat: pal('plush.horse.coat.base'), dark: pal('plush.horse.coat.dark'), hi: pal('plush.horse.coat.hi'),
  mane: pal('plush.horse.mane'), eye: pal('plush.horse.eye'), shine: pal('plush.horse.shine'),
};
const T = (n: number) => n * TX;

export const HORSE_BODY: readonly ModelPart[] = [
  { size: [T(14), T(12), T(18)], pos: [0, T(13), 0], color: c.coat, name: 'body' },
  ...([['FL', -4, 6], ['FR', 4, 6], ['BL', -4, -6], ['BR', 4, -6]] as const).flatMap(([n, x, z]): ModelPart[] => [
    { size: [T(1), T(1), T(1)], pos: [T(x), T(8), T(z)], color: c.coat, name: `hip${n}` },
    { size: [T(4), T(8), T(4)], pos: [0, T(-4), 0], color: c.dark, parent: `hip${n}`, name: `leg${n}` },
  ]),
  { size: [T(1), T(1), T(1)], pos: [0, T(17), T(-8)], color: c.coat, name: 'tailRoot' },
  { size: [T(4), T(12), T(4)], pos: [0, T(-4), T(-3)], color: c.mane, parent: 'tailRoot', name: 'tail', tilt: 0.5 },
];
export const HORSE_HEAD: readonly ModelPart[] = [
  { size: [T(1), T(1), T(1)], pos: [0, T(18), T(6)], color: c.coat, name: 'neck' },
  { size: [T(28), T(24), T(32)], pos: [0, T(14), T(4)], color: c.coat, parent: 'neck', name: 'head' },
  { size: [T(20), T(13), T(10)], pos: [0, T(-6), T(19)], color: c.hi, parent: 'head', name: 'muzzle' },
  { size: [T(3), T(3), T(1)], pos: [T(-5), T(1), T(5)], color: c.eye, parent: 'muzzle', name: 'nostrilL', inlay: true },
  { size: [T(3), T(3), T(1)], pos: [T(5), T(1), T(5)], color: c.eye, parent: 'muzzle', name: 'nostrilR', inlay: true },
  { size: [T(6), T(7), T(1)], pos: [T(-8), T(3), T(16)], color: c.eye, parent: 'head', name: 'eyeL', inlay: true },
  { size: [T(6), T(7), T(1)], pos: [T(8), T(3), T(16)], color: c.eye, parent: 'head', name: 'eyeR', inlay: true },
  { size: [T(2), T(2), T(1)], pos: [T(1), T(2), T(0.5)], color: c.shine, parent: 'eyeL', inlay: true },
  { size: [T(2), T(2), T(1)], pos: [T(1), T(2), T(0.5)], color: c.shine, parent: 'eyeR', inlay: true },
  { size: [T(5), T(9), T(4)], pos: [T(-10), T(15), T(2)], color: c.coat, parent: 'head', name: 'earL' },
  { size: [T(5), T(9), T(4)], pos: [T(10), T(15), T(2)], color: c.coat, parent: 'head', name: 'earR' },
  { size: [T(8), T(6), T(30)], pos: [0, T(14), T(-3)], color: c.mane, parent: 'head', name: 'mane' },
  { size: [T(10), T(6), T(4)], pos: [0, T(11), T(15)], color: c.mane, parent: 'head', name: 'forelock' },
];

export const HORSE_DEITY_PARTS: readonly ModelPart[] = [...HORSE_BODY, ...HORSE_HEAD];

const step12 = (t: number) => Math.floor(t * 12) / 12;
const wave = (t: number, hz: number) => Math.sin(2 * Math.PI * hz * step12(t));

export function poseHorse(parts: Parts, root: THREE.Object3D | null, p: HorsePose, ratio: number, _show?: DeityShow) {
  const g = (n: string) => parts.get(n);
  if (root) {
    root.rotation.y = p.yaw;
    root.rotation.x = -0.35 * p.rear;
    root.scale.y = 1 - 0.1 * p.crouch;
    root.rotation.z = 0.04 * p.tremble * wave(p.t, 2.5);
  }
  const swing = wave(p.t * Math.max(0.5, p.gait) + p.stride * 0.1, 2.2) * 0.7 * p.gait;
  const front = -0.9 * p.rear;
  g('hipFL')?.rotation.set(front + swing, 0, 0);
  g('hipFR')?.rotation.set(front - swing, 0, 0);
  g('hipBL')?.rotation.set(-swing + 0.5 * p.crouch, 0, 0);
  g('hipBR')?.rotation.set(swing + 0.5 * p.crouch, 0, 0);
  g('tailRoot')?.rotation.set(0, 0.6 * p.tail * wave(p.t, 2), 0);
  const neck = g('neck');
  if (neck) {
    neck.rotation.x = p.head + 0.25 * p.crouch;
    neck.rotation.y = 0.4 * p.swing * wave(p.t, 1.5);
    neck.rotation.z = p.hurt > 0.15 ? 0.14 : 0;
  }
  const ear = Math.max(p.ears, ratio) * -0.35 + (p.ears < 0 ? 0.7 : 0);
  g('earL')?.rotation.set(ear, 0, 0.15);
  g('earR')?.rotation.set(ear, 0, -0.15);
  g('mane')?.rotation.set(0, 0, 0.15 * p.mane * wave(p.t, 2.5));
  const flare = 1 + 0.4 * p.flare;
  g('nostrilL')?.scale.set(flare, flare, 1);
  g('nostrilR')?.scale.set(flare, flare, 1);
  const lid = 1 - 0.35 * Math.min(1, Math.max(0, ratio)) + 0.15 * p.tremble;
  g('eyeL')?.scale.set(1, lid, 1);
  g('eyeR')?.scale.set(1, lid, 1);
}
