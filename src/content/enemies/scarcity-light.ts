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

const fur = pal('mat.dirt.base');
const back = pal('mat.dirt.dark');
const worn = pal('mat.dirt.hi');
const cloth = pal('mat.bough.hi');
const bowl = pal('limestone.base');

function eye(x: number): ModelPart {
  return { ...box([x, 5.75, 3.25], [2, 2.5, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const scarcityLight: ModelPart[] = [
  box([0, 4.5, -1], [8, 6, 7], fur, { name: 'body' }),
  box([0, 5.5, 2.5], [7, 3.5, 1], pal('ink.void'), { inlay: true }),
  eye(-2), eye(2),
  box([0, 8, -1], [9, 2, 6.5], back),
  box([-4, 9, -1.5], [2.5, 4, 1.5], worn, { rot: [0, 0, 0.3] }),
  box([4.5, 8, -1.5], [4, 2, 1.5], worn, { rot: [0, 0, -0.4] }),
  box([-3, 1, -1.5], [3, 2, 5.5], back),
  box([3, 1, -1.5], [3, 2, 5.5], back),

  box([0, 1, 6], [6, 2, 5], bowl),
  box([0, 2.5, 6], [7, 1.5, 6], pal('limestone.hi')),
  box([0, 3.25, 6], [5, 0.5, 4], pal('ink.line')),
  box([1, 3.5, 6.5], [1, 1.5, 1], pal('brass.hi')),
  box([-4, 3, 4], [2, 3.5, 6], fur, { name: 'armL' }),
  box([4, 3, 4], [2, 3.5, 6], fur, { name: 'armR' }),

  box([1, 5.5, -5.5], [6, 5.5, 4], cloth, { rot: [0, 0, 0.12] }),
  box([1, 8.5, -5.5], [3, 2, 2.5], pal('mat.bough.dark'), { rot: [0, 0, 0.12] }),
  box([2, 4.5, -7.5], [2.5, 2.5, 1], back, { rot: [0, 0, 0.12] }),
];
