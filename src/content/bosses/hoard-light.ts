import type { ModelPart } from '../../enemies/types';
import { pal } from '../palette';
import { box } from './resistance-light';

const shale = pal('mat.deepstone.hi');
const shadow = pal('husk.doubt.dark');
const slate = pal('cold.deep');
const binding = pal('cold.rim');
const oak = pal('mat.crate.base');
const plank = pal('mat.crate.hi');
const bundle = pal('el.water.body');

// Two crates jammed into opposite corners. The braces and hoops share the
// tilt of their loads. All of the cargo swells with the same rigid pile.
function crate(side: -1 | 1, y: number, angle: number): ModelPart[] {
  const x = side * 9, z = -side * 7;
  const rot: ModelPart['rot'] = [0, 0, angle];
  return [
    box([x, y, z], [11, 10, 10], oak, { rot }),
    ...[-3.5, 3.5].map(d =>
      box([x + d * Math.cos(angle), y + d * Math.sin(angle), z], [1.5, 11, 11], binding, { rot })),
    box([x, y, z - side * 5.5], [10, 2, 1.5], plank, { rot: [0, 0, angle + 0.72] }),
  ];
}

/** 01L, in texels, +Z forward. It has saved so much that only its eyes
 * can peer out through the slit between two layers of freight. */
export const hoardLight: ModelPart[] = [
  box([0, 10, 0], [18, 18, 14], shadow, { name: 'body' }),
  box([0, 2, 0], [25, 4, 21], shale),
  box([0, 15, 0], [20, 2, 18], bundle),
  box([0, 15, 9], [4.5, 4.5, 2], binding, { rot: [0, 0, Math.PI / 4] }),
  box([0, 15, 10], [2.5, 2.5, 1], slate, { rot: [0, 0, Math.PI / 4] }),
  ...crate(-1, 8, 0.17), ...crate(1, 11, -0.25),

  // A roll tied twice, wedged under a leaning stone on the right.
  box([8, 7, 7], [13, 9, 11], bundle),
  box([5, 7, 7], [2, 10, 12], binding),
  box([11, 7, 7], [2, 10, 12], binding),
  box([10.5, 16.25, 3], [9, 8, 9], shale, { rot: [0, 0.2, -0.21] }),
  box([-9, 10, -7], [10, 13, 10], shale, { rot: [-0.18, -0.25, 0.13] }),
  box([-9, 18, 2], [8, 10, 11], bundle, { rot: [0, 0, 0.42] }),
  box([-9, 18, 2], [9, 2, 12], binding, { rot: [0, 0, 0.42] }),

  // Mask ends at z=9. The socket spans 8..10, each core 9.5..10.5.
  box([0, 21, 2], [15, 9, 14], slate),
  box([0, 21, 9], [13, 5, 2], pal('ink.void'), { inlay: true }),
  box([-3, 21, 10], [2, 2, 1], pal('cold.white'), { glow: true, name: 'core' }),
  box([3, 21, 10], [2, 2, 1], pal('cold.white'), { glow: true, name: 'core' }),

  // The weight overhead leaves a level seat for the tier marks.
  box([0, 25, 2], [18, 3, 17], pal('mat.stone.base'), { rot: [0, 0, 0.085] }),
  box([0, 28, -1], [13, 6, 12], bundle),
  box([0, 28, -1], [2, 7, 13], binding),
  box([-3.5, 19.5, -7], [10, 9, 9], pal('mat.stone.base'), { rot: [-0.14, 0.13, 0.32] }),
];
