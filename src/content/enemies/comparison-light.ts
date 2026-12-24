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

const slab = pal('mat.obsidian.hi');
const rival = pal('mat.obsidian.accent');
const shade = pal('husk.doubt.dark');
const silver = pal('paper.base');
const gold = pal('brass.hi');

function eye(x: number, y: number, z: number, height = 2): ModelPart {
  return { ...box([x, y, z], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const comparisonLight: ModelPart[] = [
  box([0, 1, 0], [12, 2, 9], pal('mat.obsidian.dark'), { name: 'body' }),
  box([0.5, 3, 0], [9, 2.5, 7], pal('mat.slate.base'), { rot: [0, 0.15, 0] }),
  box([-0.5, 5, 0], [8, 2.5, 6], pal('cold.dim'), { rot: [0, -0.12, 0] }),
  box([0, 15.5, 0], [10, 19, 4.5], slab),
  box([0, 13, 2], [7, 12, 1], pal('el.water.foam')),
  box([-0.5, 9.5, 2.5], [3, 3, 1], shade),
  box([-0.5, 12, 2.5], [2, 2, 1], shade),
  box([2, 15.5, 2.5], [1, 5, 0.5], pal('paper.hi'), { rot: [0, 0, -0.5] }),
  box([0, 22, 2], [8, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye(-1.75, 22.5, 2.75), eye(2, 22.5, 2.75),
  box([0, 25.5, 0], [11.5, 1.5, 6], silver),
  box([4.5, 16, -3], [6, 28, 3.5], rival),
  box([4.5, 30, -3], [7, 1.5, 4.5], gold),
  box([2, 31.5, -3], [1.5, 2.5, 1.5], gold),
  box([4.5, 32, -3], [1.5, 3.5, 2], gold),
  box([7, 31.5, -3], [1.5, 2.5, 1.5], gold),
  box([-6, 15.5, 1.5], [2.5, 7, 3], rival),
  box([-6.5, 13, 3.5], [1.5, 12, 1], silver),
  box([-6.5, 10, 3.5], [1, 0.5, 1.5], shade),
  box([-6.5, 16, 3.5], [1, 0.5, 1.5], shade),
];
