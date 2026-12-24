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

const works = pal('iron.dark');
const plate = pal('iron.base');
const copper = pal('copper.base');
const worn = pal('copper.hi');
const turn: Triple = [0, 0, -0.46];

function side(sign: -1 | 1): ModelPart[] {
  return [
    box([sign * 2.5, 6, 0], [3, 11, 3], works, { name: sign < 0 ? 'legL' : 'legR' }),
    box([sign * 5, 14.5, 2.5], [1, 6, 6], plate),
    { ...box([sign * 2, 13.75, 4], [2, 1, 0.5], pal('cold.white')), name: 'tell', glow: true },
  ];
}

export const autopilotLight: ModelPart[] = [
  box([0, 9, 0], [9, 6, 9], copper, { name: 'body' }),
  ...side(-1), ...side(1),
  box([0, 6.5, 0], [10, 2, 10], works),
  box([0, 14.5, 0], [8.5, 6, 7], copper),
  box([0, 14, 3.5], [7.5, 3, 1], pal('ink.void'), { inlay: true }),
  box([0, 16, 3.5], [9, 2, 3.5], plate),
  box([0, 17.5, 2], [2, 1.5, 2.5], worn),
  box([0, 17.5, -1.5], [2, 1.5, 2.5], worn),
  box([0, 9.5, 4.5], [4.5, 3.5, 1], works),
  box([0.5, 9.5, 5], [2, 1.5, 1], worn),
  box([0, 11.5, -5.5], [1.5, 1.5, 3], works),
  box([0, 11.5, -7], [5.5, 1.5, 2], worn, { rot: turn }),
  box([-4, 13.5, -7], [4.5, 5, 1], worn, { rot: turn }),
  box([4, 9.5, -7], [4.5, 5, 1], worn, { rot: turn }),
  box([-4, 13.5, -7], [2, 2.5, 1.5], works, { rot: turn }),
  box([4, 9.5, -7], [2, 2.5, 1.5], works, { rot: turn }),
];
