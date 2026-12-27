import { pal } from '../../src/content/palette';
import { TX, type ModelPart } from '../../src/enemies/types';

export const figureBefore: ModelPart[] = [
  { size: [6 * TX, 26 * TX, 6 * TX], pos: [0, 13 * TX, 0], color: pal('bone.dim'), name: 'body' },
  { size: [8 * TX, 2 * TX, 8 * TX], pos: [0, TX, 0], color: pal('bone.faded') },
  { size: [6 * TX, 6 * TX, 6 * TX], pos: [0, 29 * TX, 0], color: pal('bone.paper') },
  { size: [TX, 3 * TX, 3 * TX], pos: [-3.5 * TX, 29.5 * TX, 0.5 * TX], color: pal('bone.dim') },
  { size: [TX, 2 * TX, 2 * TX], pos: [-3.5 * TX, 27 * TX, 0], color: pal('bone.dim') },
  { size: [TX, 3 * TX, 3 * TX], pos: [3.5 * TX, 29.5 * TX, 0.5 * TX], color: pal('bone.dim') },
  { size: [TX, 2 * TX, 2 * TX], pos: [3.5 * TX, 27 * TX, 0], color: pal('bone.dim') },
];

export const gardenerBefore: ModelPart[] = [
  { size: [6 * TX, 12 * TX, 4 * TX], pos: [0, 8 * TX, 0], color: pal('bone.dim'), name: 'body' },
  { size: [8 * TX, 2 * TX, 6 * TX], pos: [0, TX, 0], color: pal('bone.faded') },
  { size: [2 * TX, 6 * TX, 4 * TX], pos: [-4 * TX, 11 * TX, 0], color: pal('bone.paper') },
  { size: [2 * TX, 6 * TX, 4 * TX], pos: [4 * TX, 11 * TX, 0], color: pal('bone.paper') },
  { size: [10 * TX, 2 * TX, 3 * TX], pos: [0, 9 * TX, 1.5 * TX], color: pal('bone.paper') },
  { size: [4 * TX, 4 * TX, 4 * TX], pos: [0, 16 * TX, 0], color: pal('bone.paper') },
  { size: [6 * TX, 2 * TX, 6 * TX], pos: [0, 19 * TX, 0], color: pal('bone.dim') },
  { size: [TX, 4 * TX, TX], pos: [0.5 * TX, 12 * TX, 2.5 * TX], color: pal('living.hi') },
  { size: [2 * TX, TX, TX], pos: [-1 * TX, 13.5 * TX, 2.5 * TX], color: pal('living.hi') },
  { size: [2 * TX, TX, TX], pos: [2 * TX, 12.5 * TX, 2.5 * TX], color: pal('living.hi') },
];

export const boundaryBefore: ModelPart[] = [
  { size: [6 * TX, 34 * TX, 6 * TX], pos: [0, 17 * TX, 0], color: pal('limestone.dark'), name: 'body' },
  { size: [16 * TX, 4 * TX, 3 * TX], pos: [0, 2 * TX, 6.5 * TX], color: pal('limestone.dark') },
  { size: [16 * TX, 4 * TX, 3 * TX], pos: [0, 2 * TX, -6.5 * TX], color: pal('limestone.dark') },
  { size: [3 * TX, 4 * TX, 10 * TX], pos: [-6.5 * TX, 2 * TX, 0], color: pal('limestone.dark') },
  { size: [3 * TX, 4 * TX, 10 * TX], pos: [6.5 * TX, 2 * TX, 0], color: pal('limestone.dark') },
  { size: [16 * TX, TX, 3 * TX], pos: [0, 4.5 * TX, 6.5 * TX], color: pal('limestone.base') },
  { size: [16 * TX, TX, 3 * TX], pos: [0, 4.5 * TX, -6.5 * TX], color: pal('limestone.base') },
  { size: [3 * TX, TX, 10 * TX], pos: [-6.5 * TX, 4.5 * TX, 0], color: pal('limestone.base') },
  { size: [3 * TX, TX, 10 * TX], pos: [6.5 * TX, 4.5 * TX, 0], color: pal('limestone.base') },
  { size: [8 * TX, 6 * TX, 8 * TX], pos: [0, 37 * TX, 0], color: pal('limestone.dark') },
  { size: [8 * TX, TX, 8 * TX], pos: [0, 40.5 * TX, 0], color: pal('limestone.base') },
  { size: [4 * TX, TX, TX], pos: [0, 38.5 * TX, 4.5 * TX], color: pal('husk.doubt.dark') },
  { size: [4 * TX, TX, TX], pos: [0, 35.5 * TX, 4.5 * TX], color: pal('husk.doubt.dark') },
  { size: [TX, 2 * TX, TX], pos: [-1.5 * TX, 37 * TX, 4.5 * TX], color: pal('husk.doubt.dark') },
  { size: [TX, 2 * TX, TX], pos: [1.5 * TX, 37 * TX, 4.5 * TX], color: pal('husk.doubt.dark') },
  { size: [2 * TX, 2 * TX, TX], pos: [0, 37 * TX, 4.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
];
