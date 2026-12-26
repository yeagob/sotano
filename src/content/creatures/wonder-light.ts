import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

const droop = 0.45;
function hind(side: -1 | 1, along: number, z: number, size: Triple, token: PalToken): ModelPart {
  return box([side * (3.25 + along * Math.cos(droop)), 3 - along * Math.sin(droop), z], size, token, { rot: [0, 0, -side * droop], joint: 'hind' });
}

export const wonderLight: ModelPart[] = [
  box([0, 4, -0.5], [2.5, 2.5, 5], 'paper.base', { name: 'body' }),
  box([0, 3.75, -3.75], [2, 2, 2.5], 'paper.dark', { rot: [-0.2, 0, 0] }),
  box([0, 4.75, 1.5], [4, 3.5, 2], 'bone.paper'),
  box([0, 5.25, 3], [3, 3, 2.5], 'paper.hi'),
  box([-1.25, 5.5, 4], [1.5, 1.75, 1], 'ink.void', { glow: true, eye: true, name: 'eyeL' }),
  box([1.25, 5.5, 4], [1.5, 1.75, 1], 'ink.void', { glow: true, eye: true, name: 'eyeR' }),
  box([0.25, 0.25, 0.5], [0.5, 0.5, 0.5], 'paper.hi', { parent: 'eyeL' }),
  box([0.25, 0.25, 0.5], [0.5, 0.5, 0.5], 'paper.hi', { parent: 'eyeR' }),
  box([-1.25, 7.5, 3.75], [0.5, 3, 1], 'paper.dark', { rot: [0.5, 0, 0.4] }),
  box([1.25, 7.5, 3.75], [0.5, 3, 1], 'paper.dark', { rot: [0.5, 0, -0.4] }),

  box([-4.25, 7.25, 0.5], [7.5, 0.5, 5.5], 'paper.hi', { name: 'armL', rot: [0, 0, -0.6] }),
  box([4.25, 7.25, 0.5], [7.5, 0.5, 5.5], 'paper.hi', { name: 'armR', rot: [0, 0, 0.6] }),
  box([-1, 0, 0.25], [2.5, 1, 2.5], 'ink.line', { parent: 'armL' }),
  box([1, 0, 0.25], [2.5, 1, 2.5], 'ink.line', { parent: 'armR' }),
  box([3.25, 0.5, 2], [2.5, 0.5, 2.5], 'bone.paper', { parent: 'armR', rot: [0, 0.6, 0] }),

  hind(-1, 0, -2.5, [5.5, 0.5, 4.5], 'paper.base'), hind(1, 0, -2.5, [5.5, 0.5, 4.5], 'paper.base'),
  hind(-1, 0.25, -1.5, [3.5, 1, 0.5], 'ink.line'),
  hind(1, 0.25, -1.5, [3.5, 1, 0.5], 'ink.line'),
];

export const wonderJoints = { hind: [0, 3 * TX, -2.5 * TX] } as const;

export const wonderMotion: Motion = r => {
  const flight = Math.min(1, Math.max(0, (r.speed - 0.85) / 0.45));
  r.grow('hind', 1, 1 + 0.3 * (1 - flight) * r.wave(0.45) + 0.6 * flight * r.wave(4.3), 1);
  if (r.every(flight > 0.5 ? 0.9 : 3.4)) {
    r.mote('hind', [r.wave(0.31) > 0 ? 6 : -6, -2, -2], { color: pal('bone.paper'), size: 0.6, life: 1.4, v: [0, -0.22, -0.1], drift: 0.1 });
  }
};
