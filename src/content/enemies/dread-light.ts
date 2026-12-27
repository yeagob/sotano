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

const night = pal('mood.held');
const hood = pal('cloth.hi');
const pale = pal('bone.dim');
const ash = pal('bone.faded');
const steel = pal('iron.hi');
const brass = pal('brass.hi');

function eye(x: number, y: number, height = 3): ModelPart {
  return { ...box([x, y, 5], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const dreadLight: ModelPart[] = [
  box([0, 0.5, 0], [19, 1, 16], pal('cold.deep')),
  box([0, 1.5, 0], [15, 1.5, 13], ash),
  box([0, 2.5, 0], [12, 1.5, 11], pal('cold.deep')),
  box([0, 6, 0], [10, 7, 8], night, { name: 'body' }),
  box([0, 9.5, -0.5], [11, 3, 8.5], hood),
  box([0, 11, -1], [8, 2, 6.5], hood),
  box([0, 6.5, 4], [7.5, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye(-2, 6.5), eye(2, 6.5),
  box([-5, 5.5, 4], [2, 5, 2.5], pale, { rot: [0, 0, -0.2] }),
  box([5, 5.5, 4], [2, 5, 2.5], pale, { rot: [0, 0, 0.2] }),
  box([3, 7, -5], [3.5, 4.5, 3.5], hood),
  box([3, 11.5, -6.5], [3, 7.5, 3], night, { rot: [-0.3, 0, 0] }),
  box([3, 18.5, -7.5], [2.5, 9, 2.5], hood, { rot: [0.1, 0, 0] }),
  box([3, 23.5, -5.5], [3, 5.5, 3], night, { rot: [1, 0, 0] }),
  box([3, 24, -3], [2, 3, 2], pale, { rot: [0.35, 0, 0] }),
  box([3, 22, -3], [0.5, 3, 0.5], pal('paper.hi')),
  box([3, 20.5, -3], [1.5, 2.5, 1.5], pal('mat.bough.dark')),
  box([3, 19, -3], [5, 1.5, 2], brass),
  box([3, 16.5, -3], [2.5, 5, 1], steel),
  box([3, 14, -3], [2, 2, 0.5], steel, { rot: [0, 0, Math.PI / 4] }),
];
