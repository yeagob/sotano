import type { ModelPart } from '../../enemies/types';
import { pal } from '../palette';
import { box } from './resistance-light';

const mire = pal('mat.loam.outline');
const mud = pal('mat.loam.dark');
const hide = pal('mat.loam.base');
const shell = pal('mat.deepstone.base');
const plate = pal('mat.deepstone.hi');
const bone = pal('bone.dim');
const socket = pal('ink.void');
const light = pal('cold.white');

function mark(z: number): ModelPart {
  return box([13.5, 9, z], [1, 4, 1], bone);
}

export const grudgeLight: ModelPart[] = [
  box([0, 4, -1], [31, 7, 16], mud, { name: 'body' }),
  box([0, 1, 0], [36, 2, 21], mire),
  box([0, 8.5, -1.5], [27, 6, 14], shell),
  box([-2, 12, -2.5], [19, 4, 10], plate),
  box([-10, 12, -2], [4, 6, 4], plate, { rot: [0, 0, 0.5] }),
  box([-4, 14.5, -2.5], [4, 5, 4], shell, { rot: [0, 0, 0.35] }),

  box([0, 6, 8], [18, 9, 7], hide),
  box([0, 2.75, 9.25], [17, 4, 9], mud),
  box([-5, 7, 11.5], [6, 4, 2], socket, { inlay: true }),
  box([5, 7, 11.5], [6, 4, 2], socket, { inlay: true }),
  box([-4.5, 6.5, 12.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([4.5, 6.5, 12.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([-5, 9.5, 12], [8.5, 3, 4], hide, { rot: [0, 0, -0.3] }),
  box([5, 9.5, 12], [8.5, 3, 4], hide, { rot: [0, 0, 0.3] }),
  box([-7.25, 4.5, 13.5], [2, 4, 2], bone),
  box([7.25, 4, 13.5], [2, 3, 2], bone),

  mark(-6.5), mark(-4), mark(-1.5), mark(1),
  box([13.75, 9, -2.75], [1, 1, 10], bone, { rot: [0.35, 0, 0] }),

  box([6, 15, -3], [2, 10, 1], pal('iron.hi'), { rot: [0, 0, -0.35] }),
  box([7.75, 19.75, -3], [6, 1.5, 2], pal('brass.base'), { rot: [0, 0, -0.35] }),
  box([8.5, 22, -3], [1.5, 4, 1.5], pal('mat.crate.dark'), { rot: [0, 0, -0.35] }),
  box([2.5, 16, -5], [1, 8, 1], pal('mat.crate.base'), { rot: [-0.45, 0, 0.2] }),
  box([1.75, 19, -6.5], [3, 3.5, 2], pal('paper.base'), { rot: [-0.45, 0, 0.2] }),
];
