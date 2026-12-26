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

const sheet = pal('paper.base'), fold = pal('paper.hi'), edge = pal('paper.dark');
const shadow = pal('cold.deep'), dusk = pal('cold.dim'), glint = pal('cold.body');
const eye = { name: 'tell', glow: true };

// One sheet curling back on itself, followed by the shorter, darker echo
// of the path it could have taken. Both trails are fixed to the same fold.
export const whatIfLight: ModelPart[] = [
  box([0, 16, -0.5], [9, 9.5, 4], edge, { name: 'body', rot: [0, 0, 0.09] }),
  box([0.5, 20, 1], [10, 7, 5], sheet, { rot: [0, 0, -0.05] }),

  // The sleeve enters the tilted shell at z=3 and clears its front by
  // half a texel. Both eyes straddle the sleeve's z=4 face by 0.25.
  box([0.5, 20, 3.5], [8.5, 4.5, 1], pal('ink.void'), { inlay: true }),
  box([-1.5, 20.25, 4], [2, 2, 0.5], pal('cold.white'), eye),
  box([2.5, 19.75, 4], [2, 2, 0.5], pal('cold.white'), eye),

  // Stepped roll above the eyes. Both tier silhouettes ride on the roll.
  box([0, 23.5, 0], [11, 2.5, 5.5], fold, { rot: [0, 0, 0.14] }),
  box([-4.5, 21, 0.5], [3, 5.5, 5], glint, { rot: [0, 0, -0.3] }),
  box([-5.5, 18.5, -0.5], [2, 4, 4.5], dusk, { rot: [0, 0, -0.16] }),
  box([4.5, 18, 0], [3, 5.5, 5.5], edge, { rot: [0, 0, 0.22] }),

  // Near fold sweeps out in front and curls toward the other trail.
  box([-3, 13, 1], [3.5, 10, 4.5], fold, { rot: [0, 0, -0.23] }),
  box([-3.5, 7, 1.5], [3, 5.5, 4], sheet, { rot: [0, 0, 0.39] }),
  box([-1, 4, 1.5], [5, 3, 3.5], fold, { rot: [0, 0, -0.34] }),
  box([2, 2.5, 2], [3.5, 3, 3], glint, { rot: [0, 0, -0.21] }),
  box([4, 2, 2.5], [2, 2.5, 2.5], edge, { rot: [0, 0, 0.34] }),

  // Far fold trails behind the opening, tapering into a broken diagonal.
  box([2, 12, -1.5], [3, 8, 3.5], dusk, { rot: [0.15, 0, 0.18] }),
  box([3.5, 8.5, -2.5], [3, 5, 3], shadow, { rot: [0.12, 0, 0.49] }),
  box([5, 6, -3], [2.5, 3, 2], dusk, { rot: [0, 0, 0.54] }),
  box([6, 4.5, -3.5], [1.5, 2, 1.5], glint, { rot: [0, 0, 0.42] }),

  // A folded return on the reverse, visible when drifting past the player.
  box([0, 19, -2.5], [8, 6, 2], dusk, { rot: [0, 0, -0.12] }),
  box([0, 20, -3.5], [5, 1.5, 1], glint, { rot: [0, 0, 0.5] }),
  box([0, 18, -3.5], [5, 1.5, 1.5], glint, { rot: [0, 0, -0.5] }),
];
