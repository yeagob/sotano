import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

const kite: Triple = [0, Math.PI / 4, 0];

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 3.35, 2, 0], [4.25, 1.75, 4.25], 'sky.horizon', { rot: kite }),
    box([s * 7.5, 2.75, -0.25], [2.5, 0.75, 2.5], 'copper.base', { rot: [0, Math.PI / 4, s * 0.45], joint: 'tips' }),
    box([s * 1.5, 3, 6.5], [2, 1.75, 0.75], 'ink.void', { glow: true, rot: [0, s * Math.PI / 4, 0] }),
    box([s * 1.75, 3, 6.75], [1.25, 1.25, 0.5], 'living.glow', { name: 'tell', glow: true, rot: [0, s * Math.PI / 4, 0] }),
  ];
}

export const drifterLight: ModelPart[] = [
  box([0, 2, 0], [9.75, 1, 9.75], 'copper.hi', { name: 'body', rot: kite }),
  ...side(-1), ...side(1),
  box([0, 2, 0], [14.5, 2.25, 0.5], 'copper.dark'),
  box([0, 2, -0.75], [0.5, 2.5, 12.5], 'copper.dark'),
  box([0, 3.5, 0], [3, 1.25, 3], 'copper.hi', { rot: kite }),
  box([0, 3, 5], [4, 2.5, 4], 'copper.hi', { rot: kite }),

  box([0.5, 2.25, -8.25], [0.5, 0.5, 4], 'copper.dark', { rot: [0.2, -0.3, 0], joint: 'tail' }),
  box([0.5, 3, -11.5], [0.5, 0.5, 4], 'copper.dark', { rot: [0.3, 0.4, 0], joint: 'tail' }),
  box([1, 2.75, -9.75], [3.5, 1.5, 0.75], 'living.glow', { rot: [0, 0, 0.4], joint: 'tail' }),
  box([-0.25, 3.75, -13.25], [3, 1.25, 0.75], 'sky.horizon', { rot: [0, 0, -0.5], joint: 'tail' }),
];

export const drifterJoints = { tail: [0.25 * TX, 2.25 * TX, -6.5 * TX], tips: [0, 2.25 * TX, -0.25 * TX] } as const;

const GUST = 5;
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const drifterMotion: Motion = r => {
  const at = r.t % GUST, gust = ease(at / 0.25) * ease((2.4 - at) / 0.8);
  r.turn('tail', 0.7 * gust, 0.1 * r.wave(0.4) + 0.75 * Math.sin(at * Math.PI * 2 / 0.8) * gust);
  r.grow('tips', 1, 1 + 2 * gust * Math.sin(at * Math.PI / 0.8) ** 2, 1);
  if (r.every(GUST, 1 - 0.3 / GUST)) {
    r.mote(null, [7, 3.5, 2], { color: pal('sky.horizon'), size: 0.4, life: 0.8, v: [0, 0.25, -1.3], len: 3.5 });
  }
};
