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

const ice = pal('el.water.foam'), blue = pal('el.water.surface'), deep = pal('el.water.body');
const rime = pal('paper.hi'), pale = pal('cold.body'), edge = pal('cold.rim');

function flank(s: -1 | 1): ModelPart[] {
  return [
    box([s * 5, 13, 0], [3, 17, 8], blue, { rot: [0, s * 0.17, -s * 0.06] }),
    box([s * 5, 14, 4], [1.5, 13, 1.5], ice, { rot: [0, 0, -s * 0.06] }),
    box([s * 3, 4, 0], [3.5, 6, 7.5], pale),
    box([s * 4.5, 25, -1], [2, 7, 5], blue, { rot: [0.28, 0, -s * 0.32] }),
    box([s * 1.5, 27, 4], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  ];
}

/** Apathy, sealed in a standing slab of ice. The two shelves at the neck
 * repeat the two slowing circles. The broken front edge stops mid-thaw. */
export const numbnessLight: ModelPart[] = [
  box([0, 13, 0], [9, 20, 7], edge, { name: 'body' }),
  box([0, 1, 0], [14, 2, 10], deep),
  box([0, 2.5, 0], [12, 2, 9], ice),
  ...flank(-1), ...flank(1),
  box([0, 21, 0], [13, 2, 9], deep),
  box([0, 23, 0], [14, 3, 10.5], pale),
  box([-1.5, 15.5, 4], [2, 14, 2], ice, { rot: [0, 0, -0.12] }),
  box([1.5, 18, 4], [2, 9, 1.5], rime, { rot: [0, 0, -0.12] }),
  box([-2.5, 8.5, 4], [1.5, 1.5, 1.5], ice, { rot: [0, 0, Math.PI / 4] }),
  box([-0.5, 15, -3.5], [3, 13, 1.5], pale, { rot: [0, 0, 0.18] }),
  box([2, 16.5, -3.5], [1, 8, 1.5], ice, { rot: [0, 0, 0.18] }),

  // +Z section in texels. Cheeks stop at 3.5, socket spans 3..4.
  // Both lenses have 0.25 embedded and 0.25 exposed.
  box([0, 27, 0], [8, 7, 7], ice),
  box([0, 27, 3.5], [7, 3.5, 1], pal('ink.void'), { inlay: true }),
  box([0, 30, 0], [9.5, 2, 8], pale),
  box([0, 29.5, 4], [8, 0.5, 1], rime, { rot: [0, 0, -0.07] }),
];
