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

const stone = pal('limestone.hi');
const worn = pal('limestone.base');
const old = pal('limestone.dark');
const moss = pal('living.base');

function eye(x: number, y: number, height = 2): ModelPart {
  return { ...box([x, y, 6.25], [3, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const dogmaLight: ModelPart[] = [
  box([0, 2, 0], [22, 4, 15], old),
  box([0, 5, 0], [18, 3, 12.5], worn),
  box([0, 8.5, 0], [13, 6, 9.5], old),
  box([0, 17.5, 0], [19, 14, 11], worn, { name: 'body' }),
  box([-5.5, 28, -0.5], [6.5, 9, 7.5], stone),
  box([-5.5, 37, -0.5], [5, 9.5, 6], stone),
  box([-5.5, 32.5, -0.5], [6, 1, 7], old),
  box([-5.5, 27, -0.5], [7.5, 2, 8.5], pal('brass.hi')),
  box([-5.5, 39, 3], [3.5, 4, 1], pal('paper.hi')),
  box([0.5, 23.5, 1], [3.5, 6, 11], stone),
  box([4.5, 23, 1], [3.5, 5.5, 10.5], stone),
  box([8, 22.5, 1], [2.5, 5, 10], stone),
  box([0.5, 20, 5.5], [3, 4.5, 3.5], stone),
  box([4.5, 20, 5.5], [3, 4, 3], stone),
  box([8, 20, 5.5], [2, 3.5, 2.5], stone),
  box([-9.5, 18, 2.5], [3.5, 8, 7], stone),
  box([-2.5, 16.5, 6], [14, 3, 4], stone, { rot: [0, 0, -0.1] }),
  box([0, 13.5, 5.5], [13, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye(-3, 13), eye(3, 13),
  box([7, 6.5, 4.5], [6, 1.5, 4], moss),
  box([-9, 4, 4], [4.5, 1.5, 5], moss),
  box([6, 25.5, -1], [5, 1, 6], moss),
];
