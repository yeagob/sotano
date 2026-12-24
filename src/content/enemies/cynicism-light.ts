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

const wax = pal('bone.faded');
const drip = pal('bone.dim');
const soot = pal('mat.flagstone.base');
const iron = pal('iron.dark');
const edge = pal('iron.base');
const tilt: Triple = [0, 0, -0.12];

function eye(x: number, y: number, height = 1.5): ModelPart {
  return { ...box([x, y, 5], [2, height, 0.5], pal('cold.body')), name: 'tell', glow: true };
}

export const cynicismLight: ModelPart[] = [
  box([0, 0.5, 0], [15, 1, 13], edge),
  box([0, 1.5, 0], [12, 1.5, 10.5], iron),
  box([0, 9, 0], [9, 14, 8], wax, { name: 'body' }),
  box([0, 15, 0], [10, 3, 9], drip),
  box([-4.5, 11.5, 1.5], [1.5, 7, 3], drip),
  box([4.5, 11, -1], [1.5, 9, 3.5], drip),
  box([-3, 2.5, 3.5], [5, 1.5, 4.5], drip),
  box([0, 11, 4], [7, 3, 1.5], pal('ink.void'), { inlay: true }),
  eye(-2, 10.75), eye(2, 10.75),
  box([-2, 13, 5], [4, 1.5, 2.5], soot, { rot: [0, 0, 0.2] }),
  box([2, 12, 4.5], [4, 1.5, 2], soot),
  box([0.5, 7, 4.5], [11, 2.5, 3], drip, { rot: [0, 0, 0.14] }),
  box([-1.5, 7, 6], [7, 2, 2], wax, { rot: [0, 0, -0.35] }),
  box([0, 16.5, 0], [7, 2, 7], pal('captive.ember')),
  box([0, 18, 0], [12, 2.5, 11], iron, { rot: tilt }),
  box([0.5, 20.5, 0], [9, 3, 8.5], edge, { rot: tilt }),
  box([0.5, 23, 0], [7.5, 3, 5.5], iron, { rot: tilt }),
  box([9, 20, 0], [10, 1, 1.5], edge, { rot: [0, 0, 0.35] }),
  box([13.5, 22, 0], [3, 3, 1], iron, { rot: [0, 0, 0.35] }),
];
