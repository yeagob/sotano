import { TX, type ModelPart } from '../../enemies/types';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s, 5.25, 2.625], [1.25, 1.25, 0.5], 'ink.void', { glow: true }),
    box([s, 5.25, 3], [0.875, 0.875, 0.375], 'living.glow', { name: 'tell', glow: true }),
    box([s * 1.5, 0.6, 1.75], [2, 0.875, 2.75], 'copper.hi', { name: s < 0 ? 'legL' : 'legR' }),
  ];
}

export const huddlerLight: ModelPart[] = [
  box([0, 2.4, 0], [6, 3.2, 5.25], 'paper.dark', { name: 'body' }),
  box([0, 2.375, 2.5], [4.5, 2.75, 0.75], 'bone.paper'),
  box([0, 5.25, 0.25], [4.5, 2.75, 4], 'mat.deepstone.hi'),
  box([0, 5, 2.125], [4, 2, 0.75], 'bone.paper'),
  box([0, 4.375, 3], [1, 0.75, 1], 'copper.hi'),
  ...side(-1), ...side(1),
  box([-3.125, 2.5, 0], [0.75, 2.75, 2.5], 'paper.dark', { rot: [0, 0, -0.25] }),
  box([3.5, 3, 0], [2.75, 0.75, 2.25], 'paper.dark', { rot: [0, 0, 0.2] }),

  box([0, 4, 0.25], [5.25, 1, 5.5], 'living.hi'),
  box([3.5, 3.875, 0.5], [3.25, 0.625, 1.75], 'living.hi', { rot: [0, 0, 0.1] }),
  box([4.75, 2.75, 0.5], [0.625, 2.75, 1.5], 'living.glow'),

  box([0, 6.75, 0.25], [3.75, 0.75, 3.25], 'cold.body'),
  box([-0.75, 7.25, -0.25], [1.75, 0.75, 1.5], 'paper.hi'),
];
