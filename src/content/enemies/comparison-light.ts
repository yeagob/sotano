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

const frame = pal('mat.obsidian.hi');
const self = pal('mat.obsidian.accent');
const silver = pal('paper.base');
const gold = pal('brass.hi');
const socket = pal('ink.void');
const upward: Triple = [-0.37, 0.2, 0];
const downward: Triple = [0.32, -0.21, 0];

function eye(pos: Triple, rot: Triple): ModelPart {
  return { ...box(pos, [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true, rot };
}

export const comparisonLight: ModelPart[] = [
  box([0, 1, -0.5], [13, 2, 11], pal('mat.obsidian.dark'), { name: 'body' }),
  box([0.5, 3, 0], [10, 2.5, 8], pal('mat.slate.base'), { rot: [0, 0.15, 0] }),
  box([-0.5, 5, 0], [9, 2.5, 7], pal('cold.dim'), { rot: [0, -0.12, 0] }),

  box([0.5, 17.5, -4.5], [13, 31, 2], frame),
  box([0.5, 18, -3.5], [11, 27, 1], pal('el.water.foam')),
  box([0.5, 32.5, -4], [15.5, 2, 4.5], gold),
  box([-6, 18, -4], [1.5, 27.5, 3.5], gold),
  box([7, 18, -4], [1.5, 27.5, 3.5], gold),

  box([-2.5, 8.5, 1.5], [5.5, 6, 4], self),
  box([-2.5, 13.5, 2.5], [7, 5.5, 5.5], self, { rot: upward }),
  box([-2.5, 16.5, 1.5], [8.5, 1.5, 6.5], silver, { rot: upward }),
  box([-2, 14, 5], [5.5, 3, 1.5], socket, { rot: upward, inlay: true }),
  eye([-3.25, 14.5, 6], upward), eye([-0.5, 14.25, 5.5], upward),
  box([1.5, 12, 1.5], [1.5, 6, 1.5], self, { rot: [0, 0, -0.7] }),

  box([2.5, 20, -1.5], [5.5, 8, 4], self),
  box([2.5, 26, 0], [7, 5.5, 5.5], self, { rot: downward }),
  box([2.5, 29, 1], [8.5, 1.5, 6.5], silver, { rot: downward }),
  box([2, 25, 2.5], [5.5, 3, 1.5], socket, { rot: downward, inlay: true }),
  box([0.5, 24.75, 3], [2, 2, 0.5], pal('cold.rim'), { rot: downward }),
  box([3, 24.5, 3.5], [2, 2, 0.5], pal('cold.rim'), { rot: downward }),
  box([5.5, 20.5, -1], [1.5, 6, 1.5], self, { rot: [0, 0, 0.5] }),
  box([2.5, 20.5, 0.5], [2, 2, 1], gold),
];
