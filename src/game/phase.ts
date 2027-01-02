// Lucid Dream (docs/design/built/practices/MIRACLES.md): while the phase lasts the body flies (no gravity; it moves
// where the player steers, jump lifts it and crouch lowers it) and passes through every block of the world, bedrock
// included. Doors and the space outside the world stay solid. When the phase ends inside a block, the body moves to the
// nearest free standing cell. Pure functions: the game passes its world in.
import { boxHits } from '../physics/voxel-collide';

/** The status timer's id, shared by the item (grantStatus) and the game (flight, HUD). */
export const PHASE_STATUS = 'phase';
/** A pickup starts the phase for this many seconds; more pickups add time up to the cap. */
/** Added seconds for this successful key, irrespective of how much phase time remains. */
export const lucidExtension = (copies: number, linkedKeys: number) => 3 + 2 * (copies - 1) + 2 * linkedKeys;

/** The last seconds of a phase, when the warning tick sounds once. */
export const PHASE_WARN_S = 1;
/** How far, in cells, the rescue looks for a free standing cell from where the phase ends. */
export const RESCUE_RADIUS = 48;

type Solid = (x: number, y: number, z: number) => boolean;
export interface Feet { x: number; y: number; z: number }

/**
 * The nearest free standing spot for a body of half width `hw` and height `h`, searched outward from the feet cell by
 * cell distance up to `radius`. A spot is free when the body's box is clear of solid cells; one with solid ground
 * below is preferred. Returns the centre of the feet, or null when no free spot lies within the radius.
 */
export function rescueSpot(solid: Solid, feet: Feet, hw = 0.3, h = 1.8, radius = RESCUE_RADIUS, liquid: Solid = () => false): Feet | null {
  const fx = Math.floor(feet.x), fy = Math.floor(feet.y), fz = Math.floor(feet.z);
  let bx = 0, by = 0, bz = 0, bestScore = Infinity;
  const flooded = (cx: number, cy: number, cz: number) => {
    for (let y = cy; y < cy + h; y++) if (liquid(cx, y, cz)) return true;
    for (let y = cy - 1; !solid(cx, y, cz); y--) if (liquid(cx, y, cz)) return true;
    return false;
  };
  const test = (cx: number, cy: number, cz: number) => {
    const x = cx + 0.5, z = cz + 0.5;
    if (boxHits(solid, x, cy, z, hw, h)) return;
    const ground = solid(cx, cy - 1, cz);
    const d2 = (x - feet.x) ** 2 + (cy - feet.y) ** 2 + (z - feet.z) ** 2 + (ground ? 0 : 16);
    if (d2 < bestScore && !flooded(cx, cy, cz)) { bestScore = d2; bx = x; by = cy; bz = z; }
  };
  for (let r = 0; r <= radius; r++) {
    // the cells of the cube's shell at distance r: whole faces, then only the two columns of the sides
    for (let dz = -r; dz <= r; dz++) for (let dy = -r; dy <= r; dy++) {
      const face = Math.abs(dz) === r || Math.abs(dy) === r;
      for (let dx = -r; dx <= r; dx += face ? 1 : 2 * r || 1) test(fx + dx, fy + dy, fz + dz);
    }
    // a cell at distance r + 1 or more cannot score below r * r (the feet sit inside their own cell)
    if (bestScore <= r * r) break;
  }
  return bestScore === Infinity ? null : { x: bx, y: by, z: bz };
}
