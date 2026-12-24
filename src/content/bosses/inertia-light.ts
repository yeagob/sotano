import type { ModelPart } from '../../enemies/types';
import { pal } from '../palette';
import { box } from './resistance-light';

const shade = pal('mat.oldbark.dark');
const earth = pal('mat.oldbark.base');
const worn = pal('mat.oldbark.hi');
const moss = pal('mat.leaf.base');
const tuft = pal('mat.leaf.hi');
const root = pal('mat.rootbark.dark');
const socket = pal('ink.void');

export const inertiaLight: ModelPart[] = [
  box([0, 14, 0], [20, 19, 20], earth, { name: 'body' }),
  box([0, 13, 0], [24, 12.5, 14], shade),
  box([0, 13.5, 0], [17, 15, 24], worn),
  box([0, 2.75, 0], [17, 4.5, 17], shade),

  box([1, 25, -1], [19, 4, 17], moss),
  box([3, 27.5, -2], [12, 3, 11], tuft),
  box([9, 21, -3], [7, 7, 11], moss),
  box([11, 15, -4.5], [4, 7, 6], tuft),
  box([-7.5, 22, 7.5], [6, 5, 6], moss),

  box([-4.5, 15, 11.5], [6, 4, 2], socket, { inlay: true }),
  box([4.5, 15.5, 11.5], [6, 4, 2], socket, { inlay: true }),
  box([-4.5, 14, 12.5], [4, 1, 1], pal('cold.dim'), { glow: true, name: 'tell' }),
  box([4.5, 15, 12.5], [4, 1, 1], pal('cold.dim'), { glow: true, name: 'tell' }),
  box([-4.5, 16.5, 12], [7, 3, 4], moss),
  box([4.5, 18, 12], [7, 3, 4], tuft),
  box([1, 9.5, 11.5], [6, 1, 2], socket),

  box([-9, 3, 8], [4, 6, 7], root),
  box([10, 2, 5], [6, 4, 4], root),
  box([-10.5, 2, -5], [6, 4, 4], root),

  box([-6.5, 29.5, 0.5], [2, 8, 2], root),
  box([-9, 32, 0.5], [6, 2, 4], pal('mat.youngleaf.base')),
  box([-4.5, 33.5, 0.5], [5, 2, 3], pal('mat.youngleaf.hi')),
  box([-12, 15.5, 2], [5, 1.5, 6], pal('bone.faded')),
];
