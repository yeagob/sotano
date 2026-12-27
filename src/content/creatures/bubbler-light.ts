import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function eye(side: -1 | 1): ModelPart[] {
  return [
    box([side * 2.25, 4.75, 2.25], [1.5, 1.75, 1.75], 'ink.void', { glow: true }),
    box([side * 2.25, 5, 3], [1, 1, 0.5], 'living.glow', { name: 'tell', glow: true }),
  ];
}

export const bubblerLight: ModelPart[] = [
  box([0, 4, 0], [5, 4, 5], 'ore.verdigris.base', { name: 'body' }),
  box([0, 3.75, -0.25], [5.5, 2.5, 3.5], 'ore.verdigris.hi'),
  box([0, 2, 0.25], [4, 1, 4], 'mat.breathleaf.hi'),
  box([0, 3.75, 2.75], [3, 3, 1.5], 'ore.verdigris.hi'),
  ...eye(-1), ...eye(1),
  box([0, 3.25, 3.75], [2, 1.25, 1], 'copper.hi'),
  box([0.5, 3, 4.75], [1.5, 1.5, 1.5], 'el.water.foam', { joint: 'bubble' }),
  box([1.25, 4, 5], [0.75, 0.75, 0.75], 'el.water.foam', { joint: 'bubble' }),

  box([0, 4, -3.25], [2, 2.5, 2.5], 'ore.verdigris.hi'),
  box([0, 5.5, -5], [0.75, 3, 2], 'copper.base', { rot: [-0.6, 0, 0] }),
  box([0, 2.75, -5], [0.5, 2.5, 1.75], 'copper.base', { rot: [0.6, 0, 0] }),
  box([0.25, 6.5, -0.25], [0.75, 2, 3], 'copper.base', { rot: [-0.3, 0, -0.3] }),
  box([-3.5, 3, 0.25], [2.5, 0.5, 2], 'copper.base', { name: 'armL', rot: [0, 0, 0.4] }),
  box([3.5, 3, 0.25], [2.5, 0.5, 2], 'copper.base', { name: 'armR', rot: [0, 0, -0.4] }),
];

export const bubblerJoints = { bubble: [0.5 * TX, 3 * TX, 4 * TX] } as const;

const BREATH = 4;
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const bubblerMotion: Motion = r => {
  const at = r.t % BREATH;
  r.grow('bubble', at < 1.5 ? 1 + 1.2 * ease(at / 1.5) : 0.5 + 1.7 * ease((1.62 - at) / 0.12) + 0.5 * ease((at - 1.7) / 0.7));
  if (r.every(BREATH, 1 - 1.5 / BREATH)) {
    r.mote(null, [0.5, 4, 7], { color: pal('paper.hi'), size: 1.6, life: 1.3, v: [0, 0.35, 0.2] });
  }
};
