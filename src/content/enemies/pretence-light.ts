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

const cheer = pal('mat.bamboo.hi');
const under = pal('mat.shadebough.base');
const limb = pal('mat.shadebough.hi');
const plaster = pal('mat.palestone.hi');
const party = pal('el.water.surface');
const ink = pal('ink.line');

function eye(x: number): ModelPart {
  return { ...box([x, 12.5, 3.75], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const pretenceLight: ModelPart[] = [
  box([0, 5.5, -1.5], [8, 7, 4], under, { name: 'body' }),
  box([0, 5.5, 1.5], [9, 6, 3], cheer),
  box([0, 11.5, -1.5], [7.5, 6, 3.5], under),
  box([0, 11.5, 1.5], [9.5, 6.5, 3.5], cheer),
  box([0, 12.5, 3], [7.5, 3, 1], pal('ink.void'), { inlay: true }),
  eye(-1.75), eye(1.75),
  box([-2, 1.5, 0], [2.5, 2.5, 1.5], limb, { name: 'legL' }),
  box([2, 1.5, 0], [2.5, 2.5, 1.5], limb, { name: 'legR' }),

  box([0, 8.5, 5.5], [8, 4, 1], pal('mat.sunseal.hi')),
  box([0, 7.5, 6], [4, 1, 0.5], ink),
  box([-2.5, 8.5, 6], [1, 1.5, 0.5], ink),
  box([2.5, 8.5, 6], [1, 1.5, 0.5], ink),
  box([4, 5.5, 5.5], [1, 5, 0.5], pal('mat.crate.dark')),
  box([5, 5, 3], [2, 2.5, 5], limb, { name: 'armR' }),
  box([-5, 5.5, -0.5], [2, 5.5, 2.5], limb),

  box([3, 15, 0.5], [5, 2.5, 4], party, { rot: [0, 0, -0.25] }),
  box([3.5, 17, 0.5], [3, 2.5, 2.5], pal('el.water.foam'), { rot: [0, 0, -0.25] }),
  box([4, 18.5, 0.5], [1.5, 1.5, 1.5], party, { rot: [0, 0, -0.25] }),

  box([0, 6, -3.5], [7, 1.5, 0.5], plaster, { rot: [0, 0, 0.6] }),
  box([0, 6, -3.75], [7, 1.5, 0.5], plaster, { rot: [0, 0, -0.6] }),
];
