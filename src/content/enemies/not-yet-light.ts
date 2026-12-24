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

const stone = pal('mat.ashlar.hi');
const fresh = pal('limestone.hi');
const dark = pal('mat.ashlar.dark');
const pole = pal('mat.bough.base');
const plank = pal('mat.bough.hi');
const seam = pal('brass.hi');
const hollow = pal('ink.void');

function eye(x: number, y: number, height = 2): ModelPart {
  return { ...box([x, y, 5.25], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const notYetLight: ModelPart[] = [
  box([0, 13, 0], [13, 16, 9], fresh, { name: 'body' }),
  box([0, 6, 0], [14.5, 4, 10.5], stone),
  box([-3.5, 2.5, 0], [4, 5, 5.5], dark),
  box([3.5, 2.5, 0], [4, 5, 5.5], dark),
  box([0, 20.5, 0], [15, 2, 11], stone),
  box([-5, 23.5, 0], [4, 5, 10], fresh),
  box([1, 22.5, 0], [6, 3, 9.5], fresh),
  box([0, 16, 4.5], [8.5, 4, 1.5], hollow, { inlay: true }),
  eye(-2, 16), eye(2, 16),
  box([4, 11, 4], [4, 3, 1.5], hollow),
  box([-3, 11.5, 4.5], [1, 5, 1], seam, { rot: [0, 0, 0.5] }),
  box([-3, 8.5, 5], [1, 4.5, 1.5], seam, { rot: [0, 0, -0.6] }),
  box([-9, 12, 3], [1, 24, 1], pole),
  box([-9, 12, -3], [1, 24, 1], pole),
  box([-8, 9, 0], [4, 1, 9.5], plank),
  box([-8.5, 18, 0], [5, 1, 10], plank),
  box([-9, 13.5, 0], [0.5, 1, 11], pole, { rot: [0.9, 0, 0] }),
  box([7.5, 13.5, 1.5], [3, 7, 4], stone, { rot: [-0.5, 0, 0] }),
  box([8, 11, 6], [2.5, 2.5, 5], stone),
  box([8, 11.5, 9.5], [4, 1, 5], pal('iron.hi')),
  box([8, 13.5, 9.5], [3.5, 3, 3], fresh),
];
