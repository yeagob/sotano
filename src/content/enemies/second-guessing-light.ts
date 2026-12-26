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

const yes = pal('mat.darkbrick.hi');
const no = pal('cold.deep');
const limb = pal('mat.darkbrick.dark');
const hand = pal('cold.rim');
const board = pal('bone.dim');
const wood = pal('mat.crate.dark');

function eye(x: number, y: number, tall: number): ModelPart {
  return { ...box([x, y, 4.25], [2, tall, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const secondGuessingLight: ModelPart[] = [
  box([-2.5, 7, 0], [5, 10, 6], yes),
  box([2.5, 6.5, 0], [5.5, 8, 6.5], no),
  box([-3.5, 1.5, 1], [4, 3, 7], limb),
  box([3, 1.5, -0.5], [4, 3, 7], limb),

  box([-2.5, 15, 0], [5.5, 7, 7], yes),
  box([2.5, 14, 0], [5, 7, 7.5], no),
  box([0, 14.5, 3.5], [8.5, 4, 1], pal('ink.void'), { inlay: true }),
  eye(-2.25, 14.75, 2.5), eye(2.25, 14.25, 1.5),
  box([-2.5, 18, 3.5], [5, 1.5, 2], limb, { rot: [0, 0, 0.2] }),
  box([0, 18.5, 0], [8, 2, 6], limb, { name: 'head' }),

  box([-6, 9, 0.5], [2, 7, 3], yes, { name: 'armL' }),
  box([6, 9, 0.5], [2, 7, 3], no, { name: 'armR' }),
  box([-1.5, 8, 4], [9, 2, 2], yes, { rot: [0, 0, 0.35] }),
  box([1.5, 8, 5], [9, 2, 2], no, { rot: [0, 0, -0.35] }),
  box([3, 9.5, 4.5], [2.5, 2.5, 2.5], hand),
  box([-3, 9.5, 5.5], [2.5, 2.5, 2.5], hand),

  box([0, 23, 0], [1.5, 8, 1.5], wood),
  box([-1.5, 25, 0], [8, 2.5, 2.5], board, { rot: [0, 0, 0.1] }),
  box([-5.5, 24.5, 0], [3, 3, 2], board, { rot: [0, 0, 0.885] }),
  box([1.5, 22, 0], [8, 2.5, 3], pal('bone.faded'), { rot: [0, 0, -0.1] }),
  box([5.5, 21.5, 0], [3, 3, 2.5], pal('bone.faded'), { rot: [0, 0, 0.685] }),
];
