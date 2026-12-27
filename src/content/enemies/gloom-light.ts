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

const ash = pal('mat.stone.base');
const mist = pal('mat.stone.hi');
const deep = pal('el.water.body');
const water = pal('el.water.surface');
const sun = pal('brass.hi');
const brow = pal('mat.stone.dark');

function eye(x: number, y: number, z: number, height = 2): ModelPart {
  return { ...box([x, y, z], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const gloomLight: ModelPart[] = [
  box([0, 6, 0], [16, 5, 9], ash, { name: 'body' }),
  box([-3.5, 9, -0.5], [8, 4, 7], mist),
  box([3.5, 8.5, 0.5], [6.5, 3.5, 6], mist),
  box([-9, 5, 0], [4.5, 4, 6.5], mist),
  box([9, 6, 0.5], [4, 3.5, 5.5], mist),
  box([7, 10, -2.5], [5, 5, 2], sun, { rot: [0, 0, 0.4] }),
  box([7, 10, -2.5], [5, 5, 1], sun, { rot: [0, 0, 1.2] }),
  box([1, 2.5, 0], [11, 3, 7.5], deep),
  box([2, 0.5, 0], [6.5, 2.5, 5], water),
  box([2, -1, 0], [2, 2, 2], pal('el.water.foam')),
  box([0, 5.5, 4], [9, 3, 1.5], pal('ink.void'), { inlay: true }),
  eye(-2.25, 5.5, 4.75), eye(2.25, 5.5, 4.75),
  box([-2.5, 7.5, 4.5], [4.5, 1.5, 2], brow, { rot: [0, 0, 0.2] }),
  box([2.5, 7.5, 4.5], [4.5, 1.5, 2], brow, { rot: [0, 0, -0.2] }),
  box([-6.5, 2.5, 1.5], [1.5, 3, 1.5], water),
  box([-9.5, 2.5, -1], [1.5, 3, 1.5], water),
  box([9, 3, 1.5], [1.5, 3, 1.5], water),
];
