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

const husk = pal('husk.panic.base');
const crust = pal('husk.panic.hi');
const flare = pal('captive.ember');
const bone = pal('cold.rim');

function eye(x: number, y: number): ModelPart {
  return { ...box([x, y, 4.75], [2, 2.5, 0.5], pal('cold.white')), name: 'eye', glow: true };
}

export const panicLight: ModelPart[] = [
  box([-2, 8, 0], [8, 8.5, 8.5], husk, { name: 'body' }),
  box([4.5, 8.5, 0], [3, 8.5, 8], crust, { rot: [0, 0, -0.1] }),
  box([2.5, 8, 0], [1.5, 8, 7.5], flare, { glow: true, name: 'core', eye: false }),
  box([-2, 8.5, 4], [6.5, 7, 1.5], pal('ink.void'), { inlay: true }),
  eye(-3.75, 9.25), eye(-0.5, 9.75),
  box([-2, 6, 4], [4.5, 1, 2], bone),
  box([2.5, 10.5, 4], [3.5, 1, 2], bone, { rot: [0, 0, 0.2] }),
  box([2.5, 6, 4], [3.5, 1, 2], bone, { rot: [0, 0, -0.25] }),
  box([2.5, 8.5, -4], [3.5, 1, 1.5], bone, { rot: [0, 0, 0.2] }),
  box([-6.5, 8.5, 0.5], [2, 7, 3], crust, { rot: [0, 0, -0.1] }),
  box([7, 8.5, 0.5], [2, 7, 3], crust, { rot: [0, 0, 0.1] }),
  box([-5.5, 12, 2.5], [4.5, 2.5, 5], bone),
  box([5.5, 13, 2.5], [4.5, 2.5, 5], bone),
  box([-2.5, 14, -1], [2, 5, 2], flare, { rot: [0, 0, 0.35] }),
  box([1.5, 14.5, -1.5], [2, 6, 2], flare, { rot: [-0.3, 0, -0.1] }),
  box([4, 14, -1.5], [1.5, 5, 2], flare, { rot: [-0.2, 0, -0.5] }),
  box([-3.5, 2.5, 2], [2, 4, 2], crust, { name: 'legL' }),
  box([3.5, 2.5, 2], [2, 4, 2], crust, { name: 'legR' }),
  box([-4, 2.5, -2.5], [2, 5, 2], crust),
  box([4, 2.5, -2.5], [2, 5, 2], crust),
];
