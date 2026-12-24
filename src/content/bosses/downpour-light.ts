import type { ModelPart } from '../../enemies/types';
import { pal } from '../palette';
import { box } from './resistance-light';

const belly = pal('cloth.cuff');
const mist = pal('cloth.base');
const storm = pal('cloth.base');
const vapour = pal('cloth.hi');
const crest = pal('cold.rim');
const socket = pal('ink.void');
const rain = pal('el.water.surface');
const foam = pal('el.water.foam');

export const downpourLight: ModelPart[] = [
  box([0, 25, 0], [27, 8, 26], storm, { name: 'body' }),
  box([0, 22, -1], [23, 4, 23], belly, { glow: true }),
  box([-3.5, 20.5, -4.5], [13, 4, 11], mist, { glow: true }),
  box([4.5, 20, 2.5], [11, 3.5, 12], mist, { glow: true }),
  box([-13, 25.5, -2], [6, 5, 17], vapour),
  box([13.5, 24, 1], [5, 5, 14], storm),
  box([1, 25.5, -13], [18, 5, 5], vapour),
  box([-4.5, 30, -2], [19, 6, 16], storm),
  box([-5, 32.5, -4], [9, 3, 9], crest),
  box([7.5, 29.5, 2], [11, 4, 13], vapour),

  box([-6, 24, 13.5], [7, 5, 2], socket, { inlay: true }),
  box([6, 24, 13.5], [7, 5, 2], socket, { inlay: true }),
  box([-5.5, 23.5, 14.5], [2, 2, 1], pal('cold.white'), { glow: true, name: 'tell' }),
  box([5.5, 23.5, 14.5], [2, 2, 1], pal('cold.white'), { glow: true, name: 'tell' }),
  box([-6.5, 27, 14], [9, 3, 4], vapour, { rot: [0, 0, 0.3] }),
  box([6.5, 27, 14], [9, 3, 4], vapour, { rot: [0, 0, -0.3] }),

  box([-7.5, 17.5, 13.5], [2, 9, 1.5], rain),
  box([-7.5, 12.5, 13.5], [3, 2, 2.5], foam),

  box([6, 19, -5], [1, 5, 1], rain),
  box([-4, 17, -8], [1, 6, 1], rain),
  box([9, 18, 5], [1, 6, 1], rain),

  box([2.5, 18, 4], [2.5, 6, 2.5], foam, { rot: [0, 0, -0.45], glow: true, name: 'core' }),
  box([2, 13.5, 4], [2, 6, 2], foam, { rot: [0, 0, 0.5], glow: true, name: 'core' }),
  box([2.5, 9.5, 4], [1.5, 5, 1.5], foam, { rot: [0, 0, -0.35], glow: true, name: 'core' }),
];
