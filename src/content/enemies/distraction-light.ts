import { TX, type ModelPart } from '../../enemies/types';
import { pal } from '../palette';

type Voxel = ModelPart['size'];

function box(pos: Voxel, size: Voxel, color: number, rot?: Voxel): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color,
    ...(rot && { rot }),
  };
}

const body = pal('husk.distraction.dark');
const facet = pal('husk.distraction.base');
const rim = pal('husk.distraction.hi');

function eye(x: number, y: number): ModelPart {
  return { ...box([x, y, 2.5], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

/** The sparse 01L prism. All dimensions below are texels, with +Z toward the player. */
export const distractionLight: ModelPart[] = [
  { ...box([0, 2.5, 0], [6, 4, 4], body), name: 'body' },
  // The sleeve overlaps the shell at the rear. Its width and height step out by
  // a quarter texel on every edge. No sleeve wall shares a plane with the shell.
  { ...box([0, 2.5, 2], [6.5, 4.5, 1], pal('ink.void')), inlay: true },
  // Both lenses sink 0.25 texel into the sleeve and stand 0.25 texel proud.
  eye(-1.5, 2.75),
  eye(1.5, 3),

  // Crown stepped inside the shell, then two angled cheeks ending behind the sleeve.
  box([0, 4.5, 0], [5.5, 1.5, 2.5], facet),
  box([-3, 3.5, -0.6], [1.5, 3.5, 2.5], facet, [-0.18, -0.12, 0.27]),
  box([3, 2.5, -0.4], [1, 3.5, 2.5], facet, [0.05, 0.06, -0.06]),

  // Two swept banks of tumbling crystal, fixed in the same diagonal as the dart.
  box([-4, 4, -2], [4, 3, 4], body, [0.18, 0.24, 0.55]),
  box([-4.75, 5, -3.5], [3, 2.5, 3], facet, [0.36, 0.09, 0.26]),
  box([-6.5, 5.5, -4.5], [2, 1.5, 2], rim, [0.18, -0.06, -0.03]),
  box([3.5, 1, -1.5], [2.5, 2, 2.5], body, [0.18, 0.24, 0.55]),
  box([5, 0.5, -2.5], [2, 1.5, 2], facet, [0.36, 0.09, 0.26]),
  // The two loose sparks trail the tip of each bank in the opaque batch, never across the eyes.
  box([-7.6, 6.3, -6.1], [.5, .5, .5], rim, [.4, .15, .54]),
  box([6.1, 0.1, -4.2], [.5, .5, .5], rim, [.25, .19, .42]),
];
