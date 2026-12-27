import { TX, type ModelPart } from '../../enemies/types';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 0.75, 2.5, 1.5], [1, 1.25, 0.75], 'living.glow', { name: 'tell', glow: true }),
    box([s * 0.625, 2.375, 1.875], [0.5, 0.75, 0.25], 'ink.void', { glow: true }),
    box([s * 1.5, 0.5, 1.1], [1.25, 1, 1], 'heart.blue.dark'),
    box([s * 1.5, 0.5, -1.1], [1.25, 1, 1], 'heart.blue.dark'),
  ];
}

export const inkmiteLight: ModelPart[] = [
  box([0, 1.75, 0], [3.5, 2, 3], 'ink.void', { name: 'body', glow: true }),
  box([0, 3, -0.25], [2.5, 1, 2.25], 'heart.blue.dark'),
  box([0.25, 4, -0.5], [1.25, 1.5, 1.25], 'heart.blue.dark', { rot: [0, 0, -0.4] }),
  box([-0.75, 3.375, -0.5], [0.5, 0.5, 1], 'cloth.hi'),
  ...side(-1), ...side(1),
  box([0.25, 1.375, 2.25], [2.75, 0.25, 1.5], 'bone.paper', { rot: [0.2, 0.2, 0] }),
  box([-0.25, 1, 3.5], [1.5, 0.25, 1.25], 'bone.paper', { rot: [0.4, 0.2, 0] }),
  box([0.5, 1.5, 2.5], [1.75, 0.25, 0.25], 'cloth.base', { rot: [0.2, 0.2, 0] }),
];
