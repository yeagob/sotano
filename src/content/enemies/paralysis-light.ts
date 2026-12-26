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

const iron = pal('cold.dim'), edge = pal('cold.rim'), husk = pal('husk.doubt.hi');
const rope = pal('limestone.hi'), tail = pal('limestone.base');

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 8, 6, -3], [3.5, 8, 3.5], iron, { rot: [0, 0, -s * 0.4] }),
    box([s * 9, 9.5, -3], [6, 3, 3], edge, { rot: [0, 0, -s * 0.4] }),
    box([s * 2.5, 34.5, -3], [1.5, 4, 2], iron),
    box([s * 2, 26, 5.5], [2.5, 3, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
    box([s * 1.5, 13.5, 5], [1.5, 6, 1.75 + s * 0.25], tail, { rot: [0, 0, s * 0.3] }),
  ];
}

export const paralysisLight: ModelPart[] = [
  box([0, 12.5, 0.5], [8, 19, 6], husk, { name: 'body' }),
  box([0, 1.5, 1.5], [9.5, 3, 8], pal('husk.doubt.base')),
  box([0, 25.5, 1], [9.5, 8, 8], pal('cold.body'), { name: 'head' }),
  box([0, 26, 5], [8, 4.5, 1], pal('ink.void'), { inlay: true }),

  box([0, 17, -3], [4, 30, 4], iron),
  box([0, 2.5, -3], [16, 4, 4.5], iron),
  box([0, 31.5, -3], [16, 2.5, 3], pal('mat.bough.base')),
  box([0, 36.5, -3], [7, 1.5, 2.5], iron),
  ...side(-1), ...side(1),

  box([0, 7, 0], [9.5, 1.5, 10.5], rope, { rot: [0, 0, 0.12] }),
  box([0, 11, 0], [9.5, 1.5, 10.5], rope, { rot: [0, 0, -0.12] }),
  box([0, 17.5, 0], [9.5, 2, 10.5], rope, { rot: [0, 0, 0.08] }),
  box([0, 17, 5], [4, 4, 2.5], rope, { rot: [0, 0, 0.7] }),
];
