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

const stone = pal('el.water.fog');
const leaf = pal('el.water.body');
const edge = pal('el.water.surface');
const socket = pal('ink.void');
const diamond: Triple = [0, 0, Math.PI / 4];

function side(sign: -1 | 1): ModelPart[] {
  const leg = sign < 0 ? 'legL' : 'legR';
  const pivot = 5.75;
  // A corner rests on the floor. Rolling it about the ankle lifts the sole
  // on either half of the stock ±0.5 radian walk instead of cutting the floor.
  const radius = 5 / Math.SQRT2;
  return [
    box([sign * 8, pivot, 0], [7, 6, 6], stone, { name: leg }),
    box([0, radius - pivot, 0], [8, 5, 5], leaf, { parent: leg, tilt: Math.PI / 4 }),
    box([sign * 5.5, 16, 2], [10.5, 17.5, 8], leaf),
    box([sign * 12, 16, -0.5], [3.5, 17, 12.5], edge),
    // Leaves end at z=6. Each socket is buried 0.25 texel, each lens 0.25.
    box([sign * 6, 21.25, 6.75], [5, 3.5, 2], socket, { inlay: true }),
    box([sign * 6, 21.5, 7.75], [2, 2, 0.5], pal('cold.white'), { glow: true, name: 'tell' }),
  ];
}

/** 01L, in texels, +Z forward. The lock and its seam sit in both leaves. */
export const resistanceLight: ModelPart[] = [
  box([0, 16.25, -1.5], [24.5, 18.5, 9.5], stone, { name: 'body' }),
  ...side(-1), ...side(1),
  box([0, 25, -0.25], [28, 3.5, 14], leaf),
  box([0, 27, -0.5], [28.5, 2, 15], edge),
  box([0, 17, 7], [6, 6, 2.5], socket, { rot: diamond }),
  box([0, 17, 8.5], [4.5, 4.5, 1.5], edge, { rot: diamond }),
  box([0, 17, 9.5], [3, 3, 1], pal('el.water.foam'), { rot: diamond, glow: true }),
  box([0, 17, 10], [1, 2, 0.5], socket, { inlay: true }),
  // The seam echoes the existing windup. No extra target, halo or timer.
  box([0, 11, 6.25], [1, 6.5, 1.5], edge, { name: 'core', glow: true }),
];
