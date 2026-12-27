import { TX, type ModelPart } from '../../enemies/types';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function bank(s: -1 | 1): ModelPart[] {
  return [
    // The outer bank folds inward. The lighter broken edge stops short of the eye.
    box([s * 6, 7.5, 1], [4, 13.5, 8.5], 'el.water.body'),
    box([s * 6.5, 14, 1], [3.5, 4, 7.5], 'el.water.surface', { rot: [0, 0, s * 0.24] }),
    box([s * 5, 9.5, 5], [3.5, 13, 3.5], 'outer.ice.rim', { rot: [0, 0, s * 0.13] }),
    box([s * 4, 15.5, 5], [3, 3.5, 4], 'outer.hint.ice', { rot: [0, 0, s * 0.34] }),
    box([s * 3.5, 5, 6.5], [5, 2, 2], 'outer.ice.light', { rot: [0, 0, s * 0.36] }),
    // The rift continues down the back of the shelter.
    box([s * 7.5, 9, 0], [1.5, 10, 2], 'outer.ice.rim', { rot: [0.42, 0, 0] }),
    box([s * 4.5, 9, -4], [2.5, 13, 2], 'el.water.body', { rot: [0, 0, -s * 0.16] }),
  ];
}

export const isolationLight: ModelPart[] = [
  box([0, 9, 0], [13, 17, 9], 'cold.deep', { name: 'body' }),
  box([0, 17, 0], [11.5, 2, 8], 'outer.ice.rim'),
  box([0, 2, 1], [15, 4, 8], 'outer.ice.zenith'),
  box([0, 3, 4.5], [10, 5.5, 5], 'el.water.surface'),
  box([0, 5.5, 6.5], [5, 2, 2.5], 'el.water.foam'),

  // +Z in texels. The stepped opening overlaps the husk at 4.5 and seats
  // the socket at 5.5. The lens straddles 7, the stock halo sits at 8.
  box([0, 10, 4.5], [8, 8, 2], 'outer.ice.zenith'),
  box([0, 10, 6], [5, 5, 2], 'ink.void', { inlay: true }),
  box([0, 10, 7], [2, 2, 0.5], 'cold.white', { glow: true, name: 'tell' }),
  ...bank(-1), ...bank(1),
  box([-0.5, 13, -4.5], [1, 7, 1.5], 'outer.ice.rim', { rot: [0, 0, 0.29] }),
  box([-0.5, 7, -4.5], [1, 7, 1], 'el.water.surface', { rot: [0, 0, -0.33] }),
];
