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

const husk = pal('husk.doubt.dark'), seam = pal('husk.doubt.hi');
const glaze = pal('cold.body'), trim = pal('paper.hi'), stone = pal('paper.dark');

function plate(x: number, y: number, extra: Partial<ModelPart> = {}): ModelPart {
  return box([x, y, 3.5], [4.5, 4, 1.5], glaze, { name: 'plate', ...extra });
}

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 2.5, 4.5, 0], [4, 4, 5], seam, { name: s < 0 ? 'legL' : 'legR' }),
    plate(s * 2.5, 8.5), plate(s * 2.5, 13),
    box([s * 6.5, 18, 0], [4, 3.5, 6.5], trim),
    box([s * 6.5, 13, 0], [2.5, 8.5, 4], seam),
    box([s * 1.5, 24.5, 4], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  ];
}

export const perfectionismLight: ModelPart[] = [
  box([0, 13, 0], [10, 14, 6], husk, { name: 'body' }),
  box([0, 1, 0], [13, 2, 9], stone),
  box([0, 2.5, 0], [11, 1.5, 7.5], trim),
  ...side(-1), ...side(1),
  plate(-2.5, 17.5),
  plate(2.5, 17.5, { rot: [0, 0, -0.16] }),
  box([0, 21, 0], [9, 2.5, 7.5], stone),
  box([0, 24.5, 0], [7.5, 6, 7], trim),
  box([0, 24.5, 3.5], [6, 3, 1], pal('ink.void'), { inlay: true }),
  box([0, 27, 0], [8.5, 1.5, 8], stone),
  box([0, 28.5, 0], [12, 2, 2.5], pal('cold.deep')),
  box([1.5, 28.5, 0], [2, 1, 3], glaze),
  box([-8.5, 13, 2], [1.5, 20, 1], pal('ore.verdigris.base')),
];
