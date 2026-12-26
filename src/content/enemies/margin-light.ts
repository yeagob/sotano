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

const sheet = pal('paper.base'), chalk = pal('paper.hi'), fold = pal('paper.dark');
const binding = pal('cold.deep'), rule = pal('cold.dim'), ink = pal('ink.line');

function stretch(y: number, height: number, width: number, bend: number, line: number, color: number): ModelPart[] {
  const rot: Triple = [bend, 0, 0];
  return [
    box([0, y, 0], [width, height, 3], color, { rot }),
    box([line, y, 0], [0.5, height - 0.5, 3.5], rule, { rot }),
    box([0.5, y - 1, 0], [4, 1, 4], ink, { rot }),
  ];
}

export const marginLight: ModelPart[] = [
  box([0, 1, 0.5], [10, 2, 8], fold),
  box([0.5, 2.5, 0], [9, 2, 7], chalk, { rot: [0, 0.12, 0] }),
  box([-0.5, 4, 0.5], [8, 2, 6], sheet, { rot: [0, -0.1, 0] }),
  ...stretch(9, 11, 7, 0.14, -2.5, sheet),
  ...stretch(16, 8, 8, -0.16, -2.25, chalk),
  ...stretch(21.5, 7, 7, 0.14, -2.5, sheet),
  box([4, 10, 0.5], [3.5, 2, 1.5], pal('mat.darkbrick.hi')),
  box([5, 15.5, 0], [4, 2.5, 1.5], pal('ore.verdigris.hi')),
  box([5.5, 20.5, 0.5], [6, 3, 1.5], pal('cold.body')),

  box([0, 26, 0], [8, 6, 5], chalk),
  box([-4.5, 26, 0], [2, 5, 4], binding),
  box([4.5, 26, 0], [2, 5, 4], binding),
  box([0, 29, -0.5], [7, 1.5, 4.5], binding),
  box([0, 26, 2.5], [6, 4, 1], pal('ink.void'), { inlay: true }),
  box([0.5, 26, 3], [3, 2.5, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  box([0.5, 28, 3.5], [6, 1, 2], rule, { rot: [0, 0, -0.16] }),
];
