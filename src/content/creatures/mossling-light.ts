import { TX, type ModelPart } from '../../enemies/types';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function face(side: -1 | 1, open: number): ModelPart[] {
  return [
    box([side * 2, 3.5, 4.5], [2, 1.5, 1], 'ink.void', { glow: true }),
    box([side * 2, 3 + open / 2, 5], [1.5, open, 0.5], 'living.glow', { name: 'tell', glow: true }),
    box([side * 2, 4.25, 4.5], [2.5, 1, 1.5], 'living.base'),
    box([side * 1.25, 0.75, 5], [2, 1.5, 1.5], 'mat.youngleaf.base'),
  ];
}

export const mosslingLight: ModelPart[] = [
  box([0, 3, 0], [7, 5, 9], 'living.hi', { name: 'body' }),
  box([0, 2, 0], [9, 3.5, 7], 'living.base'),
  box([0, 5.5, -0.25], [6.5, 1.5, 7], 'living.base'),
  ...face(-1, 0.5), ...face(1, 0.75),
  box([0, 2, 4.5], [1, 0.5, 0.5], 'ink.line'),
  box([0.5, 2, -5], [2.5, 2, 1.5], 'mat.youngleaf.base'),

  box([0.25, 6.5, -0.25], [7.5, 1, 7.5], 'living.glow'),
  box([0.5, 7.5, -0.5], [6, 1.5, 6], 'mat.youngleaf.base'),
  box([1.5, 8.75, -0.5], [4.5, 2, 4.5], 'mat.youngleaf.hi', { rot: [0, 0, -0.2] }),
  box([4.25, 8.5, -0.5], [3, 1.5, 2.5], 'mat.youngleaf.base', { rot: [0, 0, -0.7] }),
  box([5.5, 6.5, -0.5], [1.5, 3, 1.5], 'mat.youngleaf.hi', { rot: [0, 0, 0.1] }),
  box([5.75, 4.5, -0.5], [2, 2, 2], 'living.glow', { glow: true }),
];
