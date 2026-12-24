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

const bell = pal('brass.base');
const rim = pal('brass.hi');
const night = pal('cold.deep');
const iron = pal('iron.hi');

function eye(x: number, y: number, z: number, height = 2): ModelPart {
  return { ...box([x, y, z], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const alarmLight: ModelPart[] = [
  box([0, 8, 0], [9, 6, 8], bell, { name: 'body' }),
  box([0, 4.5, 0], [13, 2.5, 11], rim),
  box([-4, 4.5, 0], [2, 1.5, 11.5], night),
  box([4, 4.5, 0], [2, 1.5, 11.5], night),
  box([0, 11.5, 0], [7, 3, 6.5], bell),
  box([0, 11, 0], [9.5, 1, 8.5], night),
  box([0, 13.5, 0], [4, 2, 4], night),
  box([0, 15, 0], [8, 1.5, 2.5], rim),
  box([0, 8, 3.5], [7.5, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye(-1.75, 8, 4.25, 2.5), eye(1.75, 8, 4.25, 2.5),
  box([0, 2, 3], [3, 3, 3], pal('captive.ember'), { glow: true, name: 'core', eye: false }),
  box([6.5, 9, 0], [2, 8, 2.5], night, { rot: [0, 0, -0.35] }),
  box([8.5, 13.5, 0], [6, 3.5, 4], iron, { rot: [0, 0, -0.35] }),
  box([-5.5, 8.5, 0], [3, 2.5, 2.5], night, { rot: [0, 0, -0.3] }),
  box([-7, 9, 0], [1.5, 4, 4], bell, { rot: [0, 0, -0.3] }),
  box([-8, 9.5, 0], [1.5, 6, 6], rim, { rot: [0, 0, -0.3] }),
  box([-4, 2, -0.5], [2.5, 3.5, 1.5], night, { name: 'legL' }),
  box([4, 2, -0.5], [2.5, 3.5, 1.5], night, { name: 'legR' }),
];
