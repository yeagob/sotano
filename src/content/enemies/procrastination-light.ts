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

const husk = pal('husk.doubt.hi');
const lid = pal('mat.darkbrick.dark');
const wine = pal('mat.darkbrick.hi');
const mustard = pal('brass.hi');
const brass = pal('brass.base');
const cord = pal('paper.base');
const pillow = pal('paper.hi');

function eye(pos: Triple, height: number): ModelPart {
  return { ...box(pos, [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const procrastinationLight: ModelPart[] = [
  box([0, 3, 0], [12, 6, 8.5], husk),
  box([0, 6.5, 0], [13, 1.5, 9.5], lid),
  box([0.5, 3.5, 4], [9, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye([-1.75, 3, 4.75], 1.5), eye([2.5, 2.75, 4.75], 1),
  box([0.5, 4.5, 4.5], [9.5, 2, 1.5], lid, { rot: [0, 0, -0.05] }),
  box([-1.5, 9.5, -0.5], [9, 5, 7], wine, { rot: [0, 0, 0.07] }),
  box([-2.5, 9.5, -0.5], [1.5, 6, 7.5], cord, { rot: [0, 0, 0.07] }),
  box([4.5, 9, 0.5], [3.5, 3.5, 4.5], mustard, { rot: [0, 0, -0.15] }),
  box([1, 14, 0.5], [8.5, 4.5, 6.5], wine, { rot: [0, 0, -0.1] }),
  box([2.5, 14, 0.5], [1.5, 5.5, 7], cord, { rot: [0, 0, -0.1] }),
  box([-4.5, 13.5, 0.5], [3.5, 3.5, 4], mustard, { rot: [0, 0, 0.2] }),
  box([-6, 2.5, 5], [5, 3, 4], pillow, { rot: [0, 0, 0.15] }),
  box([-6.5, 4, 3.5], [2.5, 1.5, 6], husk, { rot: [0, 0.15, 0] }),
];

export const excuseLight: ModelPart[] = [
  box([0, 3, 0], [9, 6, 7], wine),
  box([3, 3.5, 0], [1.5, 6.5, 7.5], cord),
  box([-1, 3.5, 3], [6.5, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye([-2.5, 3.5, 3.75], 2), eye([0.5, 3.25, 3.75], 1.5),
  box([-1, 5, 3.5], [7, 1.5, 1.5], lid, { rot: [0, 0, 0.06] }),
  box([-2, 7.5, 0.5], [3.5, 3.5, 4], mustard, { rot: [0, 0, 0.15] }),
  box([2, 7.5, 0], [3.5, 3.5, 4.5], mustard, { rot: [0, 0, -0.12] }),
  box([-0.5, 10, -0.5], [9.5, 1.5, 7.5], lid, { rot: [0, 0, 0.14] }),
  box([4.75, 3, 1.5], [0.5, 3, 2], pillow, { rot: [0.2, 0, 0] }),
];

export const lesserExcuseLight: ModelPart[] = [
  box([0, 4, 0], [6.5, 4, 6], mustard),
  box([0, 2, 0], [7, 1, 6.5], cord),
  box([0, 4, 2.5], [6, 3, 1.5], pal('ink.void'), { inlay: true }),
  eye([-1.5, 4, 3.25], 2), eye([1.5, 4.25, 3.25], 2),
  box([0, 6, 0.5], [4.5, 1.5, 4], pal('captive.ember')),
  box([0, 7.5, -3], [7, 1, 6], brass, { rot: [0.7, 0, 0] }),
  box([1.5, 7.5, 0.5], [2.5, 3, 0.5], pillow, { rot: [0, 0, -0.2] }),
  box([-2, 1.5, 0], [2, 2.5, 1.5], brass, { name: 'legL' }),
  box([2, 1.5, 0], [2, 2.5, 1.5], brass, { name: 'legR' }),
];
