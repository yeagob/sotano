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

const shell = pal('brass.hi'), stripe = pal('ink.line'), jack = pal('cold.rim');
const loud = pal('cold.body'), low = pal('cold.dim');

function bar(x: number, height: number, color: number, extra: Partial<ModelPart> = {}): ModelPart {
  return box([x, 3, -0.5], [1, height, 2.5], color, extra);
}

export const noiseLight: ModelPart[] = [
  box([0, 2.5, 0], [6, 4, 5], shell, { name: 'body' }),
  box([0, 2.5, 2.5], [5.5, 3.5, 1], pal('ink.void'), { inlay: true }),
  box([-1.5, 2.5, 3], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  box([1.5, 2.5, 3], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  box([0, 2.5, -0.5], [6.5, 4.5, 1.5], stripe),
  box([0, 2.5, -3.5], [4.5, 3, 3], shell),
  box([0, 2.5, -4], [5, 3.5, 1], stripe),
  box([0, 2.5, -6], [1, 1, 3], jack),

  box([0, 3, -0.5], [15, 1, 1], low),
  bar(-4.5, 3, low), bar(-6, 7, loud, { name: 'armL' }), bar(-7.5, 4, jack),
  bar(4.5, 5, jack), bar(6, 8, loud, { name: 'armR' }), bar(7.5, 2, low),
  box([1.5, 6, 0.5], [0.5, 4, 0.5], jack, { rot: [0, 0, -0.35] }),
  box([2.5, 8, 0.5], [1.5, 1.5, 1.5], pal('el.water.foam'), { rot: [0, 0, -0.35] }),
  box([-1.5, 5.5, 0.5], [0.5, 3, 0.5], jack, { rot: [0, 0, 0.6] }),
];
