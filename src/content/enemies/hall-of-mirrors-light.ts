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

const frame = pal('mat.starresin.base');
const trim = pal('mat.starresin.hi');
const glass = pal('el.water.body');
const face = pal('mat.cloud.base');
const coat = pal('mat.heartwood.hi');
const hat = pal('mat.heartwood.base');
const FOLD = 0.5;
const half = (n: number) => Math.round(n * 2) / 2;

function wing(side: number, along: number, y: number, out: number, size: Triple, color: number): ModelPart {
  const c = Math.cos(FOLD), s = Math.sin(FOLD);
  return box([side * half(6 + along * c + out * s), y, half(2 - along * s + out * c)], size, color, { rot: [0, side * FOLD, 0] });
}

function eye(x: number): ModelPart {
  return { ...box([x, 18.5, 6], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const hallOfMirrorsLight: ModelPart[] = [
  box([0, 1, -1], [19, 2, 9], pal('mat.wetbrick.base'), { name: 'body' }),
  box([0, 16, 1], [12, 30, 4], frame),
  box([0, 16.5, 3], [9, 26, 1], glass),
  box([0, 31.5, 1], [8, 3, 5], trim),
  box([0, 9.5, 3.5], [6, 11, 2.5], coat),
  box([0, 18, 4], [7, 7, 2.5], face),
  box([0, 22, 4], [8, 2, 3.5], hat),
  box([0, 18.5, 5], [6, 3.5, 1.5], pal('ink.void'), { inlay: true }),
  eye(-1.5), eye(1.5),

  wing(-1, 5, 14.5, 0, [9, 28, 3], frame),
  wing(-1, 5, 14.5, 1.5, [6.5, 24, 1.5], glass),
  wing(-1, 5, 28.5, 0, [6, 2, 4.5], trim),
  wing(-1, 5, 10, 2, [2.5, 14, 2], coat),
  wing(-1, 5, 19.5, 2, [3, 6.5, 3.5], face),
  wing(-1, 5, 23.5, 2, [3.5, 3, 4.5], hat),

  wing(1, 5, 11, 0, [9, 21, 3], frame),
  wing(1, 5, 11, 1.5, [6.5, 17, 1.5], glass),
  wing(1, 5, 21.5, 0, [6, 2, 4.5], trim),
  wing(1, 5, 6, 2, [5.5, 6, 2], coat),
  wing(1, 5, 10, 2, [5, 3.5, 3.5], face),
  wing(1, 5, 12, 2, [5.5, 1.5, 4.5], hat),
];
