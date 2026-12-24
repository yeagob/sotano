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

const enamel = pal('paper.hi'), rim = pal('cold.body'), tap = pal('brass.hi');
const deep = pal('el.water.body'), water = pal('el.water.surface'), foam = pal('el.water.foam');

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 4.5, 1, 2.5], [2.5, 2, 2.5], tap),
    box([s * 4.5, 1, -2.5], [2.5, 2, 2.5], tap),
    box([s * 1.75 - 1.5, 9.25, 3], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  ];
}

export const undertowLight: ModelPart[] = [
  box([0, 5, 0], [15, 3.5, 9], enamel, { name: 'body' }),
  box([0, 2.5, 0], [12.5, 2.5, 7], enamel),
  box([0, 7, 0], [16.5, 1.5, 10.5], rim),
  ...side(-1), ...side(1),
  box([0, 7.5, 0], [14.5, 1.5, 8.5], water),
  box([-1.5, 9, 0], [7.5, 4, 5], deep),
  box([-1.5, 9, 2.5], [6.5, 3, 1], pal('ink.void'), { inlay: true }),
  box([-1.5, 11.5, 0], [8.5, 1.5, 6.5], water, { rot: [0, 0, -0.1] }),
  box([-4, 12.5, 0.5], [4, 1.5, 5], foam, { rot: [0, 0, 0.2] }),
  box([-5.5, 6.5, 5], [2.5, 4, 2], water, { name: 'armL' }),
  box([2.5, 6.5, 5], [2.5, 4, 2], water, { name: 'armR' }),

  box([8, 7.5, 0], [3, 2, 6], water),
  box([8.5, 4, 0], [1.5, 6, 5], water),
  box([8.5, 0.5, 0.5], [5, 1, 8], foam),
  box([-7, 10, -3], [1.5, 6, 1.5], tap),
  box([-7, 13, -1.5], [2, 1.5, 5], tap),
  box([-7, 10, 0], [1, 5, 1], foam),
];
