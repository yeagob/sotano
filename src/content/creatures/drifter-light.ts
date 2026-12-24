import { TX, type ModelPart } from '../../enemies/types';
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
    box([s * 7.5, 2.75, -0.25], [2.5, 0.75, 2.5], 'copper.base', { rot: [0, Math.PI / 4, s * 0.45] }),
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

  box([0.5, 2.25, -8.25], [0.5, 0.5, 4], 'copper.dark', { rot: [0.2, -0.3, 0] }),
  box([0.5, 3, -11.5], [0.5, 0.5, 4], 'copper.dark', { rot: [0.3, 0.4, 0] }),
  box([1, 2.75, -9.75], [3.5, 1.5, 0.75], 'living.glow', { rot: [0, 0, 0.4] }),
  box([-0.25, 3.75, -13.25], [3, 1.25, 0.75], 'sky.horizon', { rot: [0, 0, -0.5] }),
];
