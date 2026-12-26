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

const robe = pal('mat.slate.dark'), bald = pal('cold.body');
const ruff = pal('paper.hi'), beak = pal('brass.hi');

function voice(x: number, y: number, width: number): ModelPart[] {
  const height = y - 12;
  return [
    box([x, 9 + height / 2, -0.5], [width, height, 7], robe),
    box([x, y - 4, 0], [10, 3, 9], ruff),
    box([x, y, 0.5], [7.5, 6, 7], bald),
    box([x, y + 0.5, 3.5], [6.5, 3, 1.5], pal('ink.void')),
    box([x, y + 0.5, 4.25], [6, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
    box([x, y - 1, 5.5], [1.5, 2.5, 4], beak, { rot: [0.45, 0, 0] }),
  ];
}

export const tribunalLight: ModelPart[] = [
  box([0, 8, -0.5], [34, 8, 8], robe, { name: 'body' }),
  box([0, 1.5, 0], [37, 3, 10], pal('paper.dark')),
  box([-0.5, 7, 3.5], [10, 7.5, 1], ruff, { rot: [0, 0, 0.08] }),
  box([-3.5, 6, 4.25], [2, 2, 0.5], beak),
  box([-0.5, 6.25, 4.25], [2, 2, 0.5], beak),
  box([2.5, 6.5, 4.25], [2, 2, 0.5], beak),
  ...voice(-12, 21, 8),
  ...voice(0, 30, 8.5),
  ...voice(12, 25, 8),
];
