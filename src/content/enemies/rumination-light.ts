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

const coil = pal('mat.rubble.base');
const under = pal('mat.rubble.dark');
const belly = pal('mat.rubble.hi');
const worn = pal('bone.faded');

function eye(x: number, y: number): ModelPart {
  return { ...box([x, y, 4.75], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const ruminationLight: ModelPart[] = [
  box([-1.5, 10.5, 0.5], [10, 6, 7], coil, { name: 'body' }),
  box([-1.5, 10.5, 4], [8.5, 3.5, 1], pal('ink.void'), { inlay: true }),
  eye(-3.75, 10.5), eye(0.75, 10.5),
  box([-1.5, 13, 3.5], [10.5, 2, 3], under),
  box([-1, 11, -4], [8, 4.5, 3], under),
  box([-0.5, 11.5, -6], [6, 4, 2.5], pal('mat.rubble.outline')),

  box([-6.5, 6, 0], [3.5, 8, 5], coil),
  box([-5, 2, 0], [5, 4, 5.5], coil),
  box([0.5, 2, 0], [8, 3, 4.5], belly),
  box([5.5, 2, 0], [4.5, 4, 5], coil),
  box([6.5, 6.5, 0.5], [3, 6, 3.5], belly),
  box([5.5, 8.5, 3], [3, 3, 4.5], belly),
  box([1.5, 7.5, 4.5], [7, 2, 2], pal('bone.dim')),
  box([-2.5, 5.5, 2.5], [6, 2, 5], coil),

  box([-6.5, 7.5, 0], [4, 1.5, 6.5], worn),
  box([-6.5, 4.5, 0], [4, 1.5, 6], worn),
  box([1, 2, 0], [1.5, 4, 5.5], worn),
];
