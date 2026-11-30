import type { RunRandom } from '../../core/rng';

/** The Gardener's place (GARDENER.md, owner's ruling of 2026-12-02): it waits once per run in one seeded quiet spot of a
 *  forest of the far zones, the Outer Void's forest (the zone the flocks already name 'forest'; world/garden-ground.ts).
 *  The world answers the ground's questions (`GardenGround`); this file only draws the spot from the run's root, so the
 *  same seed waits in the same place, and it never reads the player. A seed with no suitable spot in its tries has no
 *  Gardener in that run. */

export interface GardenSpot { x: number; y: number; z: number }

export interface GardenGround {
  /** The tree's axis (the far zones are centred on it). */
  cx: number;
  cz: number;
  /** The cell a presence stands in on column (x, z): the air over the grass of a forest, or null where there is no such
   *  ground. */
  standY(x: number, z: number): number | null;
  /** Whether the stand cell and the cell above it are air, with no trunk or leaf within two cells of it. */
  clear(x: number, y: number, z: number): boolean;
}

/** How many columns are drawn before the Gardener does not appear in the run. The forests are a fraction of the far
 *  zones, so the draw is generous: the cheap test comes first. */
export const GARDEN_TRIES = 400;
/** Its distance from the tree's axis, in blocks: the far zones begin at the flocks' edge (habitats.ts BIOME_LIFE_FROM,
 *  1250) and the draw stays in the first 600 blocks beyond it. */
export const GARDEN_NEAR = 1250;
export const GARDEN_FAR = 1850;

/** The spot of this run's Gardener, or null when no try finds a clear forest column. */
export function gardenerSpotOf(run: RunRandom, ground: GardenGround): GardenSpot | null {
  const r = run.fork('presence', 'gardener', 'surface');
  for (let k = 0; k < GARDEN_TRIES; k++) {
    const a = r.range(0, Math.PI * 2);
    const d = r.range(GARDEN_NEAR, GARDEN_FAR);
    const x = Math.floor(ground.cx + Math.cos(a) * d), z = Math.floor(ground.cz + Math.sin(a) * d);
    const y = ground.standY(x, z);
    if (y !== null && ground.clear(x, y, z)) return { x, y, z };
  }
  return null;
}
