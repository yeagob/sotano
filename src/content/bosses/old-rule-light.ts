import type { ModelPart } from '../../enemies/types';
import { pal } from '../palette';
import { box } from './resistance-light';

const shade = pal('mat.slate.dark');
const slate = pal('mat.slate.base');
const edge = pal('mat.slate.hi');
const cut = pal('mat.slate.outline');
const wood = pal('mat.crate.hi');
const chalk = pal('bone.paper');
const socket = pal('ink.void');
const light = pal('cold.white');

export const oldRuleLight: ModelPart[] = [
  box([0, 2, 0], [25, 4, 15], shade),
  box([0, 5, 0], [22, 4, 12], edge),
  box([0, 20, 0], [17, 30, 7], slate, { name: 'body' }),
  box([-1.5, 38, 0], [13, 7, 8], slate),
  box([-1.5, 43, 0], [10, 5, 7], edge),
  box([-9, 21.5, 0], [3, 31, 9], shade),
  box([9, 17.5, 0], [3, 23, 9], shade),

  box([-0.5, 34, 4], [15.5, 3, 5], shade),
  box([-4.5, 30, 3.5], [6, 4, 2], socket, { inlay: true }),
  box([4, 30, 3.5], [5, 4, 2], socket, { inlay: true }),
  box([-4, 30, 4.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([4, 30, 4.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([0, 23.5, 3.5], [11, 2, 1.5], socket, { inlay: true }),

  box([2, 19, 3.5], [9, 1, 1], cut),
  box([2, 16, 3.5], [9, 1, 1], cut),
  box([3.5, 13, 3.5], [6, 1, 1], cut),
  box([-5, 17.5, 3.5], [3, 3, 1.5], chalk),
  box([-5, 14.5, 3.5], [1, 4, 1], chalk),
  box([-5, 14.75, 3.5], [5, 1, 2], chalk, { rot: [0, 0, 0.5] }),
  box([-6, 11.5, 3.5], [1, 4, 1.5], chalk, { rot: [0, 0, -0.5] }),
  box([-4, 11.5, 3.5], [1, 4, 2], chalk, { rot: [0, 0, 0.5] }),

  box([11.5, 21, 5], [4, 36, 1.5], wood, { rot: [0, 0, 0.06] }),
  box([10.5, 35, 5.5], [2, 1, 1.5], cut, { rot: [0, 0, 0.06] }),
  box([10.75, 30, 5.5], [2, 1, 1.5], cut, { rot: [0, 0, 0.06] }),
  box([11, 25, 5.5], [2, 1, 1.5], cut, { rot: [0, 0, 0.06] }),
];
