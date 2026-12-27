import type * as THREE from 'three';
import { pal, type PalToken } from '../../../src/content/palette';
import type { ModelPart } from '../../../src/enemies/types';
import type { DeityShow, Parts } from '../../../src/sky/types';

const T = 1 / 16;
const c = (t: PalToken) => pal(t);

export const LION_BODY: readonly ModelPart[] = [
  { name: 'body', size: [16 * T, 14 * T, 20 * T], pos: [0, 12 * T, 0], color: c('plush.lion.felt.base') },
  { name: 'belly', parent: 'body', size: [12 * T, 4 * T, 16 * T], pos: [0, -6 * T, 0], color: c('plush.lion.felt.hi') },
  { name: 'legFL', parent: 'body', size: [5 * T, 6 * T, 5 * T], pos: [-5 * T, -9 * T, 7 * T], color: c('plush.lion.felt.dark') },
  { name: 'legFR', parent: 'body', size: [5 * T, 6 * T, 5 * T], pos: [5 * T, -9 * T, 7 * T], color: c('plush.lion.felt.dark') },
  { name: 'legHL', parent: 'body', size: [5 * T, 6 * T, 5 * T], pos: [-5 * T, -9 * T, -7 * T], color: c('plush.lion.felt.dark') },
  { name: 'legHR', parent: 'body', size: [5 * T, 6 * T, 5 * T], pos: [5 * T, -9 * T, -7 * T], color: c('plush.lion.felt.dark') },
  { name: 'tail', parent: 'body', size: [2 * T, 2 * T, 10 * T], pos: [0, 2 * T, -15 * T], color: c('plush.lion.felt.dark') },
  { name: 'tuft', parent: 'tail', size: [4 * T, 4 * T, 4 * T], pos: [0, 0, -6 * T], color: c('plush.lion.mane.dark') },
];

export const LION_HEAD: readonly ModelPart[] = [
  { name: 'head', parent: 'body', size: [24 * T, 22 * T, 20 * T], pos: [0, 18 * T, 8 * T], color: c('plush.lion.felt.base') },
  { name: 'mane', parent: 'head', size: [36 * T, 34 * T, 10 * T], pos: [0, T, -7 * T], color: c('plush.lion.mane.base') },
  { name: 'ray', parent: 'mane', size: [8 * T, 8 * T, 8 * T], pos: [-16 * T, 15 * T, 0], rot: [0, 0, Math.PI / 4], color: c('plush.lion.mane.dark') },
  { name: 'ray', parent: 'mane', size: [8 * T, 8 * T, 8 * T], pos: [16 * T, 15 * T, 0], rot: [0, 0, Math.PI / 4], color: c('plush.lion.mane.dark') },
  { name: 'ray', parent: 'mane', size: [8 * T, 8 * T, 8 * T], pos: [-16 * T, -15 * T, 0], rot: [0, 0, Math.PI / 4], color: c('plush.lion.mane.dark') },
  { name: 'ray', parent: 'mane', size: [8 * T, 8 * T, 8 * T], pos: [16 * T, -15 * T, 0], rot: [0, 0, Math.PI / 4], color: c('plush.lion.mane.dark') },
  { name: 'earL', parent: 'head', size: [6 * T, 6 * T, 4 * T], pos: [-8 * T, 12 * T, 2 * T], color: c('plush.lion.felt.dark') },
  { name: 'earR', parent: 'head', size: [6 * T, 6 * T, 4 * T], pos: [8 * T, 12 * T, 2 * T], color: c('plush.lion.felt.dark') },
  { name: 'muzzle', parent: 'head', size: [14 * T, 8 * T, 4 * T], pos: [0, -6 * T, 12 * T], color: c('plush.lion.muzzle') },
  { name: 'nose', parent: 'muzzle', size: [6 * T, 3 * T, 2 * T], pos: [0, 2 * T, 2 * T], color: c('plush.lion.nose'), inlay: true },
  { name: 'eyeL', parent: 'head', size: [4 * T, 4 * T, T], pos: [-6 * T, 3 * T, 10 * T + T / 2], color: c('plush.lion.eye'), inlay: true },
  { name: 'eyeR', parent: 'head', size: [4 * T, 4 * T, T], pos: [6 * T, 3 * T, 10 * T + T / 2], color: c('plush.lion.eye'), inlay: true },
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
const BODY_Y = 12 * T;

export function poseLion(parts: Parts, p: LionPose, _show?: DeityShow) {
  const body = parts.get('body'), head = parts.get('head'), mane = parts.get('mane'), tail = parts.get('tail');
  if (!body || !head || !mane || !tail) return;
  let maneK = 1.12 - 0.14 * Math.min(1, Math.max(0, p.ratio));
  let bodyY = BODY_Y, bodySy = 1, headTilt = 0, tailYaw = 0, tailPitch = 0.3, legRake = 0;
  const flick = Math.sin(p.clock * 2 * Math.PI * 0.8);
  switch (p.pose) {
    case 'lift': maneK *= 1.2; break;
    case 'fluff': maneK *= 1.3; break;
    case 'lash': tailYaw = 0.7 * Math.sin(p.clock * 2 * Math.PI * 1.8); break;
    case 'crouch': bodySy = 0.82; bodyY -= 2 * T; headTilt = 0.15; tailPitch = 0.6; break;
    case 'sink': bodyY -= 4 * T; tailYaw = 0.25 * flick; break;
    case 'rake': legRake = -0.6 * Math.abs(Math.sin(p.clock * 2 * Math.PI)); break;
    case 'chest': bodySy = 1.1; maneK *= 1.1; headTilt = -0.15; break;
    case 'yawn': headTilt = -0.4; break;
    default:
      if (p.state === 'Basking') { headTilt = 0.3; tailYaw = 0.35 * flick; }
      else if (p.state === 'Recovering') headTilt = 0.25;
      else if (p.state === 'Hurt') maneK *= 1.15;
  }
  const warn = STARE_FLARE;
  const flare = Math.max(0, (p.stare - (1 - warn)) / warn);
  if (p.stare > 0) maneK *= 1 + 0.08 * p.stare;
  body.position.y = bodyY;
  body.scale.set(1, bodySy, 1);
  body.rotation.y = p.state === 'Basking' ? 0 : p.yaw;
  head.rotation.x = headTilt;
  mane.scale.set(maneK, maneK, 1);
  tail.rotation.set(tailPitch, tailYaw, 0);
  parts.get('legHL')?.rotation.set(legRake, 0, 0);
  parts.get('legHR')?.rotation.set(legRake, 0, 0);
  const eyeH = p.blink > 0 ? 0.2 : 1 + 0.5 * flare;
  for (const e of [parts.get('eyeL'), parts.get('eyeR')]) e?.scale.set(1 + 0.5 * flare, eyeH, 1);
  const mat = (mane as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined;
  mat?.color?.setHex(pal(flare > 0 ? 'plush.lion.mane.hi' : 'plush.lion.mane.base'));
}
