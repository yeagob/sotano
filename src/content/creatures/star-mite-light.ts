import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function leg(side: -1 | 1, z: number): ModelPart {
  return box([side * 2.4, 1.25, z], [2, 0.5, 0.5], 'mat.obsidian.accent', { rot: [0, 0, -side * 0.6] });
}

export const starMiteLight: ModelPart[] = [
  box([0, 2, 0], [3.5, 2, 4], 'mat.slate.base', { name: 'body' }),
  box([0, 3, -0.25], [4.5, 1, 4.75], 'mat.obsidian.accent'),
  box([0, 3.5, -0.25], [3.75, 0.5, 3.75], 'ink.void', { glow: true }),

  box([-1.25, 4, -1.25], [1, 1, 1], 'living.glow', { name: 'tell', eye: false, glow: true, joint: 'stars' }),
  box([1.25, 5.5, -1.25], [1.25, 1.25, 1.25], 'living.glow', { name: 'tell', eye: false, glow: true, joint: 'stars' }),
  box([0, 4, 1.25], [1, 1, 1], 'living.glow', { name: 'tell', eye: false, glow: true, joint: 'stars' }),
  box([0, 4.75, -1.25], [2.75, 0.25, 0.25], 'living.glow', { rot: [0, 0, 0.54], joint: 'stars' }),
  box([0.625, 4.75, 0], [0.25, 0.25, 3], 'living.glow', { rot: [0.54, -0.4, 0], joint: 'stars' }),
  box([-0.75, 4, -0.25], [0.25, 0.25, 1.25], 'living.glow', { rot: [0, 0.46, 0], joint: 'stars' }),

  box([0, 2, 2.5], [2.5, 1.5, 1.5], 'mat.obsidian.accent'),
  box([-0.75, 2.25, 3.25], [0.75, 0.75, 0.5], 'ink.void', { glow: true, eye: true }),
  box([0.75, 2.25, 3.25], [0.75, 0.75, 0.5], 'ink.void', { glow: true, eye: true }),
  box([-1.25, 1.25, 3.75], [0.5, 0.5, 2.5], 'mat.obsidian.accent', { rot: [0, 0.3, 0] }),
  box([1.25, 1.25, 3.75], [0.5, 0.5, 2.5], 'mat.obsidian.accent', { rot: [0, -0.3, 0] }),
  leg(-1, -1.25), leg(-1, 0.75), leg(1, -1.25), leg(1, 0.75),
];

export const starMiteJoints = { stars: [0, 3.75 * TX, -0.25 * TX] } as const;

const WHEEL = 5.6;
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const starMiteMotion: Motion = r => {
  const at = r.t % WHEEL;
  r.turn('stars', 0, Math.PI * 2 * ease(at / 2.2));
  if (r.every(WHEEL, 1 - 1.1 / WHEEL)) {
    r.mote(null, [-2, 6.5, 0], { color: pal('paper.hi'), size: 0.35, life: 0.45, v: [1.1, -0.5, 0], len: 2.2 });
  }
};
