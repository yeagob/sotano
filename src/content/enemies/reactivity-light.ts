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

const rage = pal('el.ember.dead');
const char = pal('el.lava.crust2');
const iron = pal('iron.base');
const steel = pal('iron.hi');
const sprout = pal('living.hi');

function eye(x: number, y: number, height = 2): ModelPart {
  return { ...box([x, y, 4.75], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

function side(sign: -1 | 1): ModelPart[] {
  return [
    box([sign * 5.5, 3, -4], [3, 6, 5], char),
    box([sign * 4.5, 2, 1.5], [3, 3.5, 1.5], char, { name: sign < 0 ? 'legL' : 'legR' }),
    box([sign * 5.5, 10, 1], [3, 3, 3], char),
    box([sign * 6.5, 11, 4], [2, 2, 6], steel, { rot: [-0.2, sign * 0.15, 0] }),
    box([sign * 3, 11, 4.5], [5, 1.5, 2], iron, { rot: [0, 0, sign * 0.3] }),
  ];
}

export const reactivityLight: ModelPart[] = [
  box([0, 6.5, -1], [11, 7, 10], rage, { name: 'body' }),
  box([0, 9.5, 1], [9.5, 5, 7], rage),
  box([0, 5, 5.5], [13, 5, 3.5], iron),
  box([0, 4.5, 8], [6, 3, 3], steel),
  ...side(-1), ...side(1),
  box([0, 9, 4], [8, 3, 1.5], pal('ink.void'), { inlay: true }),
  eye(-2, 9, 1.5), eye(2, 9, 1.5),
  box([0, 10.5, -4.5], [7, 2, 4.5], pal('mat.bough.hi')),
  box([2.5, 12.5, -4.5], [1, 4, 1], pal('living.base')),
  box([4, 14, -4.5], [3, 1, 2], sprout, { rot: [0, 0, 0.3] }),
  box([1.5, 13, -4.5], [2.5, 1, 1.5], sprout, { rot: [0, 0, -0.3] }),
];
