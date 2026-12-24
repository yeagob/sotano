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

const fur = pal('mat.deepstone.hi');
const shade = pal('mat.deepstone.base');
const wire = pal('copper.hi');
const jolt = pal('el.water.foam');

function eye(x: number, y: number, height = 3): ModelPart {
  return { ...box([x, y, 8.25], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

function side(sign: -1 | 1): ModelPart[] {
  return [
    box([sign * 2, 2, 3], [1.5, 4, 1.5], wire),
    box([sign * 2, 2, -4], [1.5, 4, 1.5], wire),
    box([sign * 2.5, 12.5, 4.5], [2.5, 3.5, 2], shade, { rot: [-0.2, 0, sign * -0.2] }),
    box([sign * 3, 14.5, 4], [1.5, 2, 1], jolt, { rot: [-0.2, 0, sign * -0.2] }),
  ];
}

export const sparkLight: ModelPart[] = [
  box([0, 9, -1], [5.5, 5, 6], fur, { name: 'body' }),
  box([0, 6, -4], [5, 5, 3.5], shade),
  box([0, 5.5, 2.5], [5, 4, 3.5], shade),
  box([0, 9, 5], [8, 5.5, 5], fur),
  ...side(-1), ...side(1),
  box([0, 9, 7.5], [7, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye(-1.75, 9), eye(1.75, 9),
  box([-1.5, 12, 0.5], [1, 4, 1], jolt, { rot: [0.3, 0, 0.35] }),
  box([1.5, 12.5, -1], [1, 5, 1], jolt, { rot: [-0.1, 0, -0.35] }),
  box([-1.5, 12, -3], [1, 4, 1], jolt, { rot: [-0.5, 0, 0.35] }),
  box([2, 8.5, -6], [1.5, 7, 1.5], wire, { rot: [0, 0, -0.45] }),
  box([2, 11.5, -6], [3.5, 1.5, 2], wire, { rot: [0, 0, 0.3] }),
  box([2, 14.5, -6], [1.5, 7, 1.5], jolt, { rot: [0, 0, -0.45] }),
];
