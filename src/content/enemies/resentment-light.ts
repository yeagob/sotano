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

const bile = pal('mat.cavemoss.base'), rind = pal('mat.cavemoss.hi'), lead = pal('ore.lead.base');
const iron = pal('cold.rim'), dull = pal('cold.dim');

function nail(pos: Triple, head: Triple, rot: Triple): ModelPart[] {
  return [box(pos, [1, 6, 1], iron, { rot }), box(head, [3, 1, 3], dull, { rot })];
}

export const resentmentLight: ModelPart[] = [
  box([0, 5.5, -0.5], [11, 7, 8], bile, { name: 'body' }),
  box([0, 1.5, 0], [13, 3, 10], lead),
  box([0.5, 10, -1.5], [9, 3.5, 7.5], rind),
  box([1, 12.5, -2], [7.5, 2.5, 6], lead),
  box([1.5, 14.5, -2], [6, 2.5, 4], rind, { name: 'head' }),

  box([-0.5, 8, 3], [8, 3.5, 2], pal('ink.void'), { inlay: true }),
  box([-2.5, 8, 4], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  box([1.5, 8, 4], [2, 1.5, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  box([-0.5, 10, 3.5], [9.5, 2, 3.5], lead, { rot: [0, 0, 0.08] }),

  box([-3.5, 4.5, 4.5], [7, 2.5, 3], rind, { rot: [0, 0, 0.2] }),
  box([3.5, 4.5, 5], [7, 2.5, 3], rind, { rot: [0, 0, -0.2] }),
  box([0, 6, 6.5], [10, 1, 1.5], iron, { rot: [0, 0, 0.1] }),
  box([5, 6.5, 6.5], [1, 3, 3], dull, { rot: [0, 0, 0.1] }),

  ...nail([5, 12.5, -1], [6.5, 15.5, -1], [0, 0, -0.45]),
  ...nail([3, 16, -2], [3.5, 19, -2], [0, 0, -0.17]),
  ...nail([-3, 12, -4], [-4, 14.5, -5.5], [-0.5, 0, 0.35]),
];
