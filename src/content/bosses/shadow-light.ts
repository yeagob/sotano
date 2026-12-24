import type { ModelPart } from '../../enemies/types';
import { pal } from '../palette';
import { box } from './resistance-light';

const ink = pal('ink.void');
const cloth = pal('cold.deep');
const edge = pal('cold.rim');
const pale = pal('cold.body');
const cast = pal('cold.dim');

export const shadowLight: ModelPart[] = [
  box([0, 14.5, 0], [8, 11, 5], cloth, { name: 'body' }),
  box([0, 9.5, 0], [9, 1.5, 6], edge),
  box([0, 19.25, 0], [12, 2, 4], edge),
  box([0, 24.5, -0.5], [9, 10, 8], cloth),
  box([0, 29, 3.5], [10.5, 2, 2], edge),
  box([-4.25, 24.5, 3.5], [1.5, 8, 1.5], edge),
  box([4.25, 24.5, 3.5], [1.5, 8, 1.5], edge),
  box([0, 24, 3.5], [7.5, 8, 1], ink, { inlay: true }),

  box([-2, 5.375, 0], [3, 10.25, 4], ink, { name: 'legL' }),
  box([2, 5.375, 0], [3, 10.25, 4], ink, { name: 'legR' }),
  box([-5.75, 14.5, 0], [2.5, 10, 3.5], cloth, { name: 'armL' }),
  box([5.75, 14.5, 0], [2.5, 10, 3.5], cloth, { name: 'armR' }),
  box([0, -5.5, 0], [3, 3, 4], pale, { parent: 'armL' }),
  box([0, -5.5, 0], [3, 3, 4], pale, { parent: 'armR' }),

  box([0, 14, 2.5], [5, 5, 1], ink, { inlay: true }),
  box([0, 13.5, 3], [4, 1, 1], pal('cold.dim'), { glow: true, name: 'tell' }),

  box([2, 0.375, -4.5], [9, 0.75, 12], cast, { rot: [0, -0.4, 0] }),
  box([5.5, 0.625, -12.5], [6, 0.75, 6], cast, { rot: [0, -0.4, 0] }),
];
