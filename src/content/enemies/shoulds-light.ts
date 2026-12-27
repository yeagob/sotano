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

const ivory = pal('paper.hi');
const wood = pal('mat.bough.hi');
const frame = pal('mat.bough.base');
const night = pal('cold.deep');
const clamp = pal('cold.dim');

function eye(x: number, y: number, height = 2): ModelPart {
  return { ...box([x, y, 3.75], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

function bracket(sign: -1 | 1): ModelPart[] {
  return [
    box([sign * 7, 4.5, 0], [2, 9, 3], clamp),
    box([sign * 5.5, 7.5, 0], [3, 1.5, 2.5], clamp),
    box([sign * 6, 1, 0], [3.5, 1.5, 3.5], clamp),
  ];
}

export const shouldsLight: ModelPart[] = [
  box([0, 1, 0], [11, 2, 9], night, { name: 'body' }),
  box([0, 4.5, 0], [10, 5, 7], wood),
  box([0, 9, 0], [8.5, 5, 6], frame),
  box([0, 13, 0], [6.5, 5, 5], wood),
  box([0, 15.5, 0], [3.5, 1.5, 3.5], night),
  box([0, 12, 2.5], [3, 6.5, 1.5], ivory),
  box([-0.5, 11, 3.25], [1, 0.5, 0.5], night),
  box([-0.5, 13, 3.25], [1, 0.5, 0.5], night),
  box([0, 4.5, 3], [8, 3.5, 1.5], pal('ink.void'), { inlay: true }),
  eye(-2, 4.5), eye(2, 4.5),
  box([0, 8, 3.5], [2.5, 2, 1.5], night),
  box([2, 13.5, 3.5], [1, 13, 1], night, { rot: [0, 0, -0.35] }),
  box([2.5, 14.5, 3.5], [3, 2.5, 2.5], pal('brass.hi'), { rot: [0, 0, -0.35] }),
  ...bracket(-1), ...bracket(1),
];
