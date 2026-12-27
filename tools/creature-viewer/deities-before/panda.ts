import type * as THREE from 'three';
import { pal, type PalToken } from '../../../src/content/palette';
import type { ModelPart } from '../../../src/enemies/types';
import type { DeityShow, Parts } from '../../../src/sky/types';
import type { Kind } from '../../../src/sky/creatures/deities/panda';

const TX = 1 / 16;
const box = (size: [number, number, number], pos: [number, number, number], t: PalToken, more: Partial<ModelPart> = {}): ModelPart =>
  ({ size: [size[0] * TX, size[1] * TX, size[2] * TX], pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX], color: pal(t), ...more });

export const PANDA_BODY: readonly ModelPart[] = [
  box([6, 5, 6], [-4, 2.5, 1], 'plush.panda.black.base'),
  box([6, 5, 6], [4, 2.5, 1], 'plush.panda.black.base'),
  box([16, 14, 14], [0, 11, 0], 'plush.panda.white.base', { name: 'body' }),
  box([10, 8, 1], [0, 10, 7.25], 'plush.panda.white.hi', { inlay: true }),
  box([17, 5, 15], [0, 16, 0], 'plush.panda.black.base'),
  box([1, 1, 1], [-10.5, 16.5, 1], 'plush.panda.black.base', { name: 'armL' }),
  box([5, 11, 5], [0, -5, 0], 'plush.panda.black.base', { parent: 'armL' }),
  box([1, 1, 1], [10.5, 16.5, 1], 'plush.panda.black.base', { name: 'armR' }),
  box([5, 11, 5], [0, -5, 0], 'plush.panda.black.base', { parent: 'armR' }),
  box([2, 22, 2], [0, -6, 3.5], 'mat.bamboo.base', { parent: 'armR', name: 'stalk' }),
  box([4, 1, 3], [2, 10, 0], 'mat.skyleaf.base', { parent: 'stalk' }),
];

export const PANDA_HEAD: readonly ModelPart[] = [
  box([36, 30, 32], [0, 33, 0], 'plush.panda.white.base', { name: 'head' }),
  box([34, 2, 30], [0, -14.5, 0], 'plush.panda.white.dark', { parent: 'head' }),
  box([9, 9, 7], [-14, 16, -2], 'plush.panda.black.base', { parent: 'head', name: 'earL' }),
  box([9, 9, 7], [14, 16, -2], 'plush.panda.black.base', { parent: 'head', name: 'earR' }),
  box([5, 5, 1], [-14, 16, 1.6], 'plush.panda.black.hi', { parent: 'head', inlay: true }),
  box([5, 5, 1], [14, 16, 1.6], 'plush.panda.black.hi', { parent: 'head', inlay: true }),
  box([10, 11, 1], [-8, 1, 16.5], 'plush.panda.black.base', { parent: 'head', inlay: true, rot: [0, 0, 0.35] }),
  box([10, 11, 1], [8, 1, 16.5], 'plush.panda.black.base', { parent: 'head', inlay: true, rot: [0, 0, -0.35] }),
  box([3, 3, 1], [-8, 1, 17.1], 'plush.panda.eye', { parent: 'head', inlay: true }),
  box([3, 3, 1], [8, 1, 17.1], 'plush.panda.eye', { parent: 'head', inlay: true }),
  box([1, 1, 1], [-7, 2, 17.6], 'plush.panda.glint', { parent: 'head', inlay: true }),
  box([1, 1, 1], [9, 2, 17.6], 'plush.panda.glint', { parent: 'head', inlay: true }),
  box([6, 4, 1], [-8, 2.5, 17.8], 'plush.panda.black.dark', { parent: 'head', name: 'lidL' }),
  box([6, 4, 1], [8, 2.5, 17.8], 'plush.panda.black.dark', { parent: 'head', name: 'lidR' }),
  box([14, 9, 4], [0, -7, 17], 'plush.panda.white.hi', { parent: 'head' }),
  box([6, 3, 2], [0, -4, 19.5], 'plush.panda.black.base', { parent: 'head' }),
  box([6, 2, 1], [0, -9.5, 19.1], 'plush.panda.mouth', { parent: 'head', name: 'mouth' }),
];

interface Rest { px: number; py: number; pz: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number }
const RESTS = new WeakMap<THREE.Object3D, Rest>();

export function atRest(o: THREE.Object3D | undefined): THREE.Object3D | null {
  if (!o) return null;
  let r = RESTS.get(o);
  if (!r) {
    r = { px: o.position.x, py: o.position.y, pz: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z };
    RESTS.set(o, r);
  }
  o.position.set(r.px, r.py, r.pz);
  o.rotation.set(r.rx, r.ry, r.rz);
  o.scale.set(r.sx, r.sy, r.sz);
  return o;
}

const ease = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const on = (t: number, hz: number) => (Math.sin(2 * Math.PI * hz * t) > 0 ? 1 : 0);

export interface PandaPose { core: string; tell: Kind | null; u: number; still: boolean; won: boolean }

export function posePanda(parts: Parts, ratio: number, p: PandaPose, clock: number, _show?: DeityShow) {
  const t = Math.floor(clock * 12) / 12;
  const body = atRest(parts.get('body')), head = atRest(parts.get('head'));
  const armL = atRest(parts.get('armL')), armR = atRest(parts.get('armR'));
  const mouth = atRest(parts.get('mouth'));
  const lidL = atRest(parts.get('lidL')), lidR = atRest(parts.get('lidR'));
  atRest(parts.get('earL')); atRest(parts.get('earR')); atRest(parts.get('stalk'));
  if (body) body.scale.y *= 1 + 0.03 * Math.sin(2 * Math.PI * 0.4 * t);

  let shut = 1 - 0.8 * ratio;
  if (p.core === 'Napping') shut = 1.4;
  else if (p.won) shut = 0.15;
  else if (p.core === 'Watching' && p.still) shut = Math.min(1.4, shut + 0.3);
  if (p.tell === 'chew') shut = Math.max(shut, 0.6 + 0.8 * p.u);
  for (const lid of [lidL, lidR]) {
    if (!lid) continue;
    lid.scale.y = Math.max(0.15, shut);
    lid.position.y += (1 - lid.scale.y) * 2 * TX;
  }
  const u = ease(p.u);
  switch (p.tell) {
    case null:
      if (mouth && p.core !== 'Napping') mouth.scale.y = 1 + 0.6 * on(t, 1.5);
      if (armR && (p.core === 'Idle' || p.core === 'Watching')) armR.rotation.x = -1.1;
      if (head && p.core === 'Napping') head.rotation.x = 0.3;
      if (armL && armR && p.core === 'Rallying') { armL.rotation.z = -2.6; armR.rotation.z = 2.6; if (mouth) mouth.scale.y = 3.5; }
      break;
    case 'toss': if (armR) armR.rotation.x = -Math.PI * u; break;
    case 'press': if (armL && armR) { armL.rotation.x = armR.rotation.x = -0.6 * (1 - u); } if (body) body.scale.y *= 1 - 0.08 * u; break;
    case 'sit': if (body) body.position.x += (on(t, 1.5) * 2 - 1) * TX * u; if (head) head.position.y -= 2 * TX * u; break;
    case 'yawn': if (mouth) mouth.scale.y = 1 + 3 * u; if (head) head.rotation.x = -0.3 * u; break;
    case 'shove': if (armL) armL.rotation.z = -2.4 * u; break;
    case 'thicket': if (armR) armR.rotation.x = -0.6 * (0.4 + 0.6 * on(t, 2)); break;
    case 'chew': if (mouth) mouth.scale.y = 1 + 0.8 * on(t, 2); break;
    case 'peekaboo': if (armL && armR) { armL.rotation.x = armR.rotation.x = -2.5 * u; } break;
    case 'tumble': if (head) head.rotation.x = 0.5 * u; if (body) body.scale.set(1 - 0.1 * u, 1 - 0.15 * u, 1 - 0.1 * u); break;
    case 'cradle': if (armL && armR) { armL.rotation.z = -1.3 * u; armR.rotation.z = 1.3 * u; } if (head) head.rotation.x = -0.25 * u; break;
  }
}
