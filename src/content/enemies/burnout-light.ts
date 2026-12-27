import { TX, type ModelPart } from '../../enemies/types';
import { pal } from '../palette';

type Triple = ModelPart['size'];
function box(pos: Triple, size: Triple, color: number, extra: Partial<ModelPart> = {}): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color, ...extra,
  };
}

const wax = pal('paper.hi'), melt = pal('cold.body'), wick = pal('husk.doubt.hi');
const flame = { glow: true, rot: [0, 0, Math.PI / 4] as Triple };

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 5.5, 7, 0], [4, 4, 5], wax),
    box([s * 2.5, 2, 0], [2.5, 3.5, 2], wick, { name: s < 0 ? 'legL' : 'legR' }),
    box([s * 1.75, 7, 3.5], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
    box([s * 2, 9, 3], [4, 1.5, 2.25 + s * 0.25], melt, { rot: [0, 0, -s * 0.15] }),
  ];
}

export const burnoutLight: ModelPart[] = [
  box([0, 6.5, 0], [9, 6, 6], wax, { name: 'body' }),
  box([0, 0.25, 0], [8, 0.5, 7], melt),
  box([0, 7, 3], [7.5, 3, 1], pal('ink.void'), { inlay: true }),
  ...side(-1), ...side(1),
  box([-6.5, 11.5, 0], [3, 8, 4], wax, { name: 'armL' }),
  box([6.5, 9.5, 0], [3, 4, 4], wax, { name: 'armR' }),
  box([0, 5, 0], [3, 3, 2.5], pal('el.water.foam'), { parent: 'armL', ...flame }),
  box([0, 3.5, 0], [4, 4, 2.5], pal('el.water.foam'), { parent: 'armR', ...flame }),
  box([-3.5, 4, 3], [1.5, 3.5, 1.5], melt),
  box([2.5, 4, 3], [2, 2, 1.5], melt),
  box([1.5, 6, -3], [2.5, 5.5, 1.5], melt),
  box([-8, 9, 1.5], [1, 5, 2], melt),
];
