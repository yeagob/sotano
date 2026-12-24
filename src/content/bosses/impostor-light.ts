import type { ModelPart } from '../../enemies/types';
import { pal } from '../palette';
import { box } from './resistance-light';

const dark = pal('brass.dark');
const brass = pal('brass.base');
const shine = pal('brass.hi');
const wood = pal('mat.crate.dark');
const smile = pal('paper.base');
const ink = pal('ink.void');
const light = pal('cold.white');

export const impostorLight: ModelPart[] = [
  box([0, 18, -0.5], [17, 28, 3], dark, { name: 'body' }),
  box([-9.5, 18, 0], [4, 29, 5], brass),
  box([9.5, 18, 0], [4, 29, 5], brass),
  box([0, 33.5, 0], [25, 4, 7], shine),
  box([0, 4.5, 0], [22, 4, 6], brass),
  box([-9, 1.5, 0], [7, 3, 11], dark),
  box([9, 1.5, 0], [7, 3, 11], dark),
  box([0, 37, 0], [11, 5, 5], brass),
  box([-10.5, 37, 0], [3, 4, 3], shine),
  box([11, 36.25, 0], [3, 4, 3], shine, { rot: [0, 0, -0.6] }),

  box([0, 19, 1.5], [15.5, 25, 1.5], ink, { inlay: true }),
  box([-3.5, 23, 2.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([3.5, 23, 2.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([0, 13, 3], [22.5, 4, 2], smile),
  box([-12, 16, 3], [4, 5, 2.5], smile),
  box([12, 16, 3], [4, 5, 2.5], smile),
  box([-6, 13, 3.75], [1, 3, 1], ink),
  box([0, 13, 3.75], [1, 3, 1], ink),
  box([6, 13, 3.75], [1, 3, 1], ink),

  box([1.5, 5, 3.5], [11, 3, 1], pal('paper.hi'), { rot: [0, 0, -0.14] }),
  box([1.5, 5, 4], [8, 1, 1], ink, { rot: [0, 0, 0.1] }),

  box([0, 12, -1.25], [4, 6, 3.5], pal('husk.doubt.hi')),
  box([-6.5, 12.25, -5.25], [1.5, 25, 1.5], wood, { rot: [0.3, 0, 0] }),
  box([6.5, 12.25, -5.25], [1.5, 25, 1.5], wood, { rot: [0.3, 0, 0] }),
];
