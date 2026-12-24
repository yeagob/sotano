import type { ModelPart } from '../../enemies/types';
import { pal } from '../palette';
import { box } from './resistance-light';

const shade = pal('limestone.dark');
const stone = pal('limestone.base');
const worn = pal('limestone.hi');
const iron = pal('iron.dark');
const helm = pal('mat.deepstone.base');
const socket = pal('ink.void');
const light = pal('cold.white');

export const thresholdGuardianLight: ModelPart[] = [
  box([-9, 19, 0], [6.5, 32, 8], stone, { name: 'body' }),
  box([-9, 2, 0], [9, 4, 11], shade),
  box([-9, 34, 0], [9, 4, 10], worn),
  box([9, 11, 0], [7, 16, 8.5], stone),
  box([8, 26.75, -0.25], [6.5, 17.5, 7], stone),
  box([9, 2, 0], [9, 4, 11], shade),
  box([9, 34, 0], [9, 4, 10], worn),
  box([0, 38.5, 0], [28, 6, 9], stone),
  box([0, 42, 0], [30, 2.5, 11.5], worn),
  box([-10, 44.5, 0], [6, 4, 8], shade),

  box([0, 30, 1], [11, 14, 9], helm),
  box([0, 33.5, 4.5], [12.5, 2.5, 5], pal('mat.deepstone.hi')),
  box([0, 30, 5.5], [9.5, 4, 2], socket, { inlay: true }),
  box([-2.5, 30, 6.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([2.5, 30, 6.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([0, 28, 5.25], [2, 5, 4], pal('mat.deepstone.hi')),

  box([-3.5, 17, 0.5], [1.5, 14, 1.5], iron),
  box([0, 15.5, 0.5], [1.5, 17, 1.5], iron),
  box([3.5, 17.5, 0.5], [1.5, 13, 1.5], iron),
  box([0, 16, 0.5], [13, 1.5, 1], iron),

  box([9.5, 17, 7], [5, 5, 10], shade),
  box([9.5, 19, 12.5], [8.5, 7, 3], worn),
  box([6.5, 24, 12.5], [2, 6, 2.5], worn),
  box([9.5, 25, 12.5], [2, 7, 2.5], worn),
  box([12.5, 24, 12.5], [2, 5, 2.5], worn),
  box([4.5, 18.5, 12.5], [4, 2, 2.5], worn),
];
