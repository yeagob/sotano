import { MAT } from '../content/materials';
import { pal } from '../content/palette';
import type { DuneFooting } from '../physics/sand-travel';
import type { SkyWorldApi } from './types';

export const CLOUD_JOURNEY_RAMP: [number, number, number] = [
  pal('sky.journey.trace.base'), pal('sky.journey.trace.dark'), pal('sky.journey.trace.hi'),
];

/** The real Sky voxel, not its fog, decorative layer, mist or a cage's transient copy.
 * Even a block placed back into the formula's cloud cell is still a recorded edit.
 * A supporting cell must leave the player's feet below the Totality band. */
export function cloudDuneFooting(
  world: Pick<SkyWorldApi, 'base' | 'get' | 'idx' | 'kindAt'>,
  totalityY: number,
  blocked: DuneFooting['blocked'],
): DuneFooting {
  const native = (x: number, y: number, z: number) =>
    y + 1 < totalityY && world.get(x, y, z) === MAT.cloud && world.kindAt(world.idx(x, y, z)) === 0 &&
    world.base(x, y, z) === MAT.cloud;
  return { sand: native, dune: native, blocked };
}

/** A real Journey stride must move across eligible Sky footing, not merely stand on it. */
export function cloudJourneyGliding(cloud: boolean, gliding: boolean, dx: number, dz: number): boolean {
  return cloud && gliding && Math.hypot(dx, dz) > 0.001;
}
