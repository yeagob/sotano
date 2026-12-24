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

const works = pal('mat.wetbrick.dark');
const skin = pal('mat.wetbrick.base');
const flank = pal('mat.wetbrick.hi');
const spark = pal('el.water.foam');

function side(sign: -1 | 1): ModelPart[] {
  return [
    box([sign * 4, 1, 1], [3.5, 2, 5.5], flank),
    box([sign * 3.5, 4, -0.5], [2, 6, 3], works, { rot: [0, 0, sign * 0.3], name: sign < 0 ? 'legL' : 'legR' }),
    box([sign * 4.5, 8.5, -3], [1.5, 2, 6], flank, { rot: [0.45, sign * -0.2, 0] }),
  ];
}

export const impulseLight: ModelPart[] = [
  box([0, 8, 0.5], [7.5, 5, 6], skin, { name: 'body' }),
  ...side(-1), ...side(1),
  box([0, 3.5, 0], [2.5, 5, 2.5], works),
  box([0.5, 4.5, 0.5], [5, 1, 5.5], spark),
  box([-0.5, 2.5, 0.5], [4.5, 1, 4.5], spark),
  box([0, 8, 3.5], [6.5, 3.5, 1.5], pal('ink.void'), { inlay: true }),
  { ...box([-1.75, 8.25, 4.25], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true },
  { ...box([1.75, 8, 4.25], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true },
  box([0, 10.5, 2], [7, 1.5, 5], flank, { rot: [0.15, 0, 0] }),
  box([2.5, 12.5, 1], [2.5, 4, 2], spark, { rot: [-0.3, 0, 0.5] }),
  box([3, 14, -1], [5, 1.5, 2.5], spark, { rot: [-0.3, 0, -0.2] }),
  box([1.5, 16, -2], [2, 4, 1.5], spark, { rot: [-0.5, 0, 0.5] }),
];
