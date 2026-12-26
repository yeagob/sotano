import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

export const rootlingLight: ModelPart[] = [
  box([0, 3.75, 0], [4, 2.5, 3.5], 'mat.bough.dark', { name: 'body' }),
  box([-1, 1.65, 0.25], [1.5, 3, 1.5], 'mat.bough.base', { name: 'legL' }),
  box([1, 1.65, -0.25], [1.5, 3, 1.5], 'mat.bough.base', { name: 'legR' }),

  box([0, 6.25, 0.5], [5, 3, 4], 'mat.bough.base'),
  box([1, 8, 1.25], [3, 1, 3], 'mat.bough.hi', { rot: [0, 0, 0.14] }),
  box([-3, 7, -0.25], [1.25, 3.5, 1.25], 'mat.bough.hi', { rot: [0, 0, 0.5] }),

  box([1, 6.25, 2.5], [2.5, 2.5, 1], 'ink.void', { glow: true }),
  box([1, 6.5, 3], [1.5, 1.5, 0.5], 'living.glow', { name: 'tell', glow: true }),
  box([-1.5, 6, 2.5], [1.5, 1.5, 1], 'ink.void', { glow: true }),
  box([-1.5, 6, 3], [1, 1, 0.5], 'living.glow', { name: 'tell', glow: true }),

  box([-1.5, 7.75, -0.5], [2.5, 1, 2.5], 'living.hi'),
  box([-0.25, 4.5, 3.25], [1, 1, 3.5], 'mat.bough.hi', { rot: [0.12, 0, 0], joint: 'scent' }),
  box([-0.25, 5, 5.25], [0.75, 2, 0.75], 'mat.bough.hi', { rot: [0.6, 0, 0], joint: 'scent' }),
  box([0.25, 3.5, 5], [0.5, 1.75, 0.5], 'mat.bough.dark', { rot: [-0.5, 0, 0.3], joint: 'scent' }),
  box([0.5, 3.25, -2.75], [1.5, 1.5, 3], 'mat.bough.base', { rot: [-0.4, -0.2, 0] }),

  box([-0.5, 8.6, -0.25], [0.75, 3, 0.75], 'mat.youngleaf.base', { rot: [0, 0, 0.12], joint: 'scent' }),
  box([-2.1, 9.7, -0.25], [3, 0.5, 2], 'mat.youngleaf.base', { rot: [0, 0, 0.3], joint: 'scent' }),
  box([1, 10.75, -0.25], [3.5, 0.5, 2], 'mat.youngleaf.hi', { rot: [0, 0, 0.5], joint: 'scent' }),
];

export const rootlingJoints = { scent: [-0.25 * TX, 4.5 * TX, -0.25 * TX] } as const;

const SEARCH = 4.4;
const SNIFF = 1.35;

export const rootlingMotion: Motion = r => {
  const at = r.t % SEARCH, side = Math.floor(r.t / SEARCH) % 2 ? 1 : -1;
  const up = at < SNIFF ? Math.sin(at / SNIFF * Math.PI) ** 0.5 : 0;
  const sniff = at < SNIFF ? Math.sin(at / SNIFF * Math.PI * 3) ** 2 : 0;
  r.turn('scent', -0.05 * up - 0.18 * sniff, 0.5 * side * up);
  r.grow('scent', 1, 1, 1 + 0.12 * up);
  if (r.every(SEARCH, 1 - SNIFF / SEARCH)) {
    r.mote('scent', [0, 1, 6.5], { color: pal('mat.dirt.hi'), size: 0.7, life: 0.5, v: [side * 0.25, 1, 0.45], falls: true });
  }
};
