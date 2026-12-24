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

const jamb = pal('mat.palestone.hi');
const wall = pal('mat.palestone.base');
const door = pal('mat.meteorglass.hi');
const brass = pal('brass.hi');
const brick = pal('copper.base');
const ajar: Triple = [0, -0.35, 0];

function eye(x: number): ModelPart {
  return { ...box([x, 6.5, 2.75], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const shortcutLight: ModelPart[] = [
  box([0, 6, -0.5], [8, 8, 3], wall, { name: 'body' }),
  box([0, 6, 1.5], [6, 7, 2], pal('ink.void'), { inlay: true }),
  eye(-1.25), eye(1.25),
  box([-3.5, 6, 0.5], [1.5, 8.5, 3.5], jamb),
  box([3.5, 6, 0.5], [1.5, 8.5, 3.5], jamb),
  box([0, 10.5, 0.5], [9.5, 1.5, 5.5], jamb, { rot: [0, 0, 0.1] }),
  box([-2.5, 1.5, 0.5], [2.5, 2.5, 1.5], pal('mat.heartwood.hi'), { name: 'legL' }),
  box([2.5, 1.5, 0.5], [2.5, 2.5, 1.5], pal('mat.heartwood.hi'), { name: 'legR' }),
  box([0, 2.5, 3], [5.5, 0.5, 3], pal('mat.heartwood.base'), { rot: [0.3, 0, 0] }),

  box([6.5, 6, 3.5], [5.5, 7.5, 1], door, { rot: ajar }),
  box([6.5, 7.5, 4], [3, 2.5, 1], pal('mat.meteorglass.base'), { rot: ajar }),
  box([8, 5, 5], [1, 1, 1], brass, { rot: ajar }),

  box([-1.5, 8, -2], [4, 1.5, 1], brick),
  box([1.5, 6, -2], [4, 1.5, 1], brick),
  box([-1, 4, -2], [4, 1.5, 1], brick),
];
