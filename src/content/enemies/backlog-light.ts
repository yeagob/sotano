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

const glaze = pal('mat.darkbrick.base'), dark = pal('mat.darkbrick.dark'), line = pal('limestone.hi');
const wood = pal('mat.bough.base'), canvas = pal('ore.verdigris.base'), iron = pal('cold.dim');
const chair: Triple = [0, 0, 0.3];

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 2.5 - 0.5, 10, 6.5], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
    box([s * 8, 10, 3], [2.5, 9, 3], pal('cold.rim'), { name: s < 0 ? 'armL' : 'armR', rot: [0, 0, -s * 0.2] }),
  ];
}

export const backlogLight: ModelPart[] = [
  box([0, 10, 0], [15, 9, 12], glaze, { name: 'body' }),
  box([0, 1, 0], [8, 2, 7], line),
  box([0, 4, 0], [11, 4.5, 9], dark),
  box([0, 7, 0], [15.5, 1, 12.5], line),
  box([0, 15.5, 0], [12, 3, 10], dark),
  box([0, 17.5, 0], [13.5, 2, 11], line),
  box([-0.5, 10, 6], [9, 4, 1], pal('ink.void'), { inlay: true }),
  box([-0.5, 12.5, 6], [10, 1.5, 2], dark, { rot: [0, 0, 0.1] }),
  ...side(-1), ...side(1),

  box([0.5, 20.5, 1], [7.5, 5, 7], pal('brass.hi')),
  box([0.5, 23.5, 1], [8.5, 1.5, 8], pal('brass.base')),
  box([5.5, 22, -2], [1.5, 13, 1.5], canvas, { rot: [0, 0, -0.35] }),
  box([4.5, 20.5, -2], [3, 6, 3], canvas, { rot: [0, 0, -0.35] }),
  box([-5, 21.5, -2.5], [1, 10, 1], wood, { rot: chair }),
  box([-1.5, 22.5, -3.5], [1, 10, 1], wood, { rot: chair }),
  box([-4.5, 24.5, -3], [6, 2, 0.5], wood, { rot: chair }),
  box([-7.5, 18.5, 2], [5, 1, 1], iron),
  box([-9.5, 16.5, 2], [2.5, 3.5, 2.5], pal('el.water.foam')),
  box([-9.5, 14.5, 2], [3, 1, 3], iron),
];
