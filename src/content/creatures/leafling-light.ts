import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

const diamond: Triple = [0, 0, Math.PI / 4];

export const leaflingLight: ModelPart[] = [
  box([0, 3.25, 0], [4, 3, 3], 'mat.breathleaf.base', { name: 'body' }),
  box([-0.75, 1.25, 0], [0.75, 1.5, 0.75], 'mat.breathleaf.hi'),
  box([0.75, 1, 0.25], [0.75, 1.5, 0.75], 'mat.breathleaf.hi'),
  box([0, 3.25, 1.5], [2, 2, 1], 'ink.void', { glow: true, rot: diamond }),
  box([0, 3.5, 2], [1.25, 1.25, 0.5], 'living.glow', { name: 'tell', glow: true, rot: diamond }),
  box([0, 4.75, -0.25], [1.25, 1.5, 1.5], 'mat.breathleaf.hi'),
  box([-2.5, 3.75, 0.5], [0.75, 2.5, 0.75], 'mat.breathleaf.hi', { rot: [0, 0, 0.4] }),
  box([2.5, 3.75, 0.5], [0.75, 2.5, 0.75], 'mat.breathleaf.hi', { rot: [0, 0, -0.4] }),

  box([-2.25, 5, -0.5], [5, 0.75, 6], 'mat.youngleaf.hi', { rot: [0, 0, 0.3], joint: 'leaf' }),
  box([-5, 4, -0.5], [1.5, 0.75, 3.5], 'mat.youngleaf.base', { rot: [0, 0, 0.45], joint: 'leaf' }),
  box([2.25, 5, 0.75], [5, 0.75, 3], 'mat.dryleaf.hi', { rot: [0, 0, -0.3], joint: 'leaf' }),
  box([1.25, 5, -2], [2.5, 0.75, 3.5], 'mat.dryleaf.base', { rot: [0, 0, -0.3], joint: 'leaf' }),
  box([0, 5.75, 2.75], [3, 0.75, 3], 'mat.youngleaf.base', { rot: [-0.3, Math.PI / 4, 0], joint: 'leaf' }),
  box([0, 5.5, -4], [3, 0.75, 3], 'mat.youngleaf.base', { rot: [0.15, Math.PI / 4, 0], joint: 'leaf' }),
  box([0, 6, -0.75], [0.75, 0.75, 8.5], 'living.glow', { joint: 'leaf' }),
  box([0, 6.75, -5.75], [0.5, 0.75, 2.5], 'living.glow', { rot: [0.7, 0, 0], joint: 'leaf' }),
  box([0.25, 8.25, -6.25], [0.75, 2, 0.75], 'living.glow', { rot: [0.3, 0, -0.3], joint: 'leaf' }),
  box([-2.5, 5.75, 0.75], [1, 1, 1], 'el.water.foam', { rot: [0, 0, 0.3], joint: 'leaf' }),
];

export const leaflingJoints = { leaf: [0, 5 * TX, -0.25 * TX] } as const;

const PEEK = 6.2;
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const leaflingMotion: Motion = r => {
  const at = r.t % PEEK, peek = ease(at / 0.7) * ease((2.4 - at) / 0.9);
  r.turn('leaf', -0.32 * peek, 0, 0.07 * r.wave(0.4));
  if (r.every(PEEK, 1 - 1.1 / PEEK)) {
    r.mote('leaf', [0, 0, -5.5], { color: pal('paper.base'), size: 0.7, life: 0.8, falls: true });
  }
};
