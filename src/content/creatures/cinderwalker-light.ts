import { TX, type ModelPart } from '../../enemies/types';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function side(s: -1 | 1): ModelPart[] {
  const lead = s < 0 ? 'legL' : 'legR', trail = s < 0 ? 'legR' : 'legL';
  return [
    box([s, 4, 4.5], [1, 1.125, 0.5], 'living.glow', { name: 'tell', glow: true }),
    box([s * 1.25, 5.25, 3], [1, 1.5, 0.5], 'mat.deepstone.dark', { rot: [-0.2, 0, -s * 0.35] }),
    box([s * 1.75, 1.15, 1.5], [1.25, 2, 1.25], 'mat.deepstone.dark', { name: lead }),
    box([s * 1.75, 1.15, -2.75], [1.25, 2, 1.25], 'mat.deepstone.dark', { name: trail }),
  ];
}

export const cinderwalkerLight: ModelPart[] = [
  box([0, 2.75, -0.75], [4.5, 2, 6.5], 'mat.deepstone.dark', { name: 'body' }),
  box([0, 3.875, -1.25], [5.25, 2.75, 5.75], 'living.glow'),
  box([0, 4, 1.25], [5.75, 3.25, 2], 'limestone.base'),
  box([0, 4.25, -1.25], [6.25, 3.75, 2], 'mat.stone.hi'),
  box([0, 3.75, -3.75], [5.75, 3.5, 2], 'limestone.base'),
  box([0, 3.5, 3.25], [3.25, 2.5, 2.5], 'mat.deepstone.dark'),
  box([0, 2.875, 4.75], [2, 1, 1.5], 'limestone.base'),
  ...side(-1), ...side(1),
  box([0, 3.5, -5.5], [2.25, 1.5, 2.5], 'mat.stone.base', { rot: [0.4, 0, 0] }),
  box([1.25, 6.375, -2.5], [0.5, 3, 0.5], 'mat.youngleaf.base'),
  box([2.25, 7.75, -2.5], [2.5, 0.5, 2], 'mat.youngleaf.hi', { rot: [0, 0, 0.3] }),
  box([0.25, 7.375, -2.5], [1.75, 0.5, 1.5], 'mat.youngleaf.base', { rot: [0, 0, -0.5] }),
];
