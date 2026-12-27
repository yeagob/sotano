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

const hide = pal('mat.darkbrick.base');
const back = pal('mat.darkbrick.hi');
const lip = pal('mat.slate.hi');
const mud = pal('mat.loam.dark');
const wet = pal('mat.loam.base');
const plaster = pal('paper.hi');

function eye(x: number, y: number, height = 1.5): ModelPart {
  return { ...box([x, y, 6.75], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

function brow(sign: -1 | 1): ModelPart[] {
  return [
    box([sign * 5, 9.5, 3], [6, 5.5, 6.5], back),
    box([sign * 5, 9.5, 6], [4.5, 2.5, 1.5], pal('ink.void'), { inlay: true }),
    eye(sign * 5 - 0.5, 9.25),
    box([sign * 5, 11.5, 4], [6.5, 1.5, 7], hide, { rot: [0, 0, sign * -0.22] }),
  ];
}

export const sulkLight: ModelPart[] = [
  box([0, 4.5, 0], [17, 7, 12], hide, { name: 'body' }),
  box([0, 1, 0], [23, 2, 18], mud),
  box([1.5, 2, 1.5], [18, 1.5, 16], wet),
  box([0, 8, -2.5], [13, 3, 6], back),
  ...brow(-1), ...brow(1),
  box([0, 4, 7], [12, 2.5, 4], lip),
  box([-6.5, 3, 6.5], [3, 2.5, 3.5], lip, { rot: [0, 0, 0.35] }),
  box([6.5, 3, 6.5], [3, 2.5, 3.5], lip, { rot: [0, 0, -0.35] }),
  box([-3, 9.5, -3.5], [6, 1.5, 7], mud, { rot: [0, 0, 0.1] }),
  box([-6.5, 7, -3.5], [5.5, 6, 3.5], mud),
  box([8.5, 6.5, 2.5], [1, 1.5, 5], plaster, { rot: [0.7, 0, 0] }),
  box([8.5, 6.5, 2.5], [1.5, 1.5, 5], plaster, { rot: [-0.7, 0, 0] }),
];
