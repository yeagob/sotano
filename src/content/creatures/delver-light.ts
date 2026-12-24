import { TX, type ModelPart } from '../../enemies/types';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 1.125, 3.5, 2.75], [1, 1, 0.5], 'living.glow', { name: 'tell', glow: true }),
    box([s * 1.25, 1.025, -1.25], [1.5, 1.75, 1], 'living.dark', { name: s < 0 ? 'legL' : 'legR' }),

    // Broad digging mitts. The paired tines stay in the rigid batch with the shoulders.
    box([s * 2.375, 2, 1.25], [1.5, 2, 2.25], 'living.hi', { rot: [0.2, 0, s * 0.25] }),
    box([s * 1.875, 1.25, 2.375], [0.5, 0.875, 1.5], 'mat.bough.hi', { rot: [0.42, 0, 0] }),
    box([s * 2.625, 1.25, 2.25], [0.5, 0.875, 1.25], 'mat.bough.hi', { rot: [0.42, 0, 0] }),
  ];
}

export const delverLight: ModelPart[] = [
  box([0, 3, -0.25], [4.5, 3.5, 4.75], 'living.base', { name: 'body' }),

  // +Z section in texels: body ends at 2.125, mask spans 1.75–2.75,
  // both eyes span 2.5–3. The cap starts above them and the snout ends below.
  box([0, 3.5, 2.25], [4, 2, 1], 'ink.void', { glow: true }),
  box([0, 2.125, 2.5], [2.25, 1.25, 2], 'mat.dirt.hi'),
  box([0, 2.25, 3.5], [1.25, 0.75, 0.75], 'mat.dirt.outline'),
  ...side(-1), ...side(1),

  // A tilted clod rides on the broad dirt brim, trailing a tuft of turf.
  box([0, 5, -0.25], [5.25, 1.25, 5.5], 'mat.dirt.base'),
  box([-0.25, 5.875, -0.625], [4, 1.25, 4], 'mat.dirt.hi', { rot: [-0.12, 0, -0.1] }),
  box([0.625, 6.375, -1.375], [2.75, 1, 2.25], 'living.hi', { rot: [-0.15, 0, -0.24] }),
  box([-0.5, 6.875, -1.375], [1.75, 0.625, 1], 'mat.youngleaf.hi', { rot: [0, -0.3, -0.48] }),
  box([0, 3.875, -2.625], [3.75, 2.5, 1.25], 'mat.dirt.dark', { rot: [-0.25, 0, 0] }),
  box([0.75, 4.5, -3.125], [2, 1.5, 1], 'mat.dirt.hi', { rot: [-0.32, 0, -0.18] }),
];
