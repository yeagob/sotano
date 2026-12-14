import { boxHits, type Body } from './voxel-collide';

/** Yielding to the Wall (WALL-SLIDE.md, owner review of #891): the cling is glue. A body that falls against a wall while
 *  leaning into it sticks there and stays until it jumps. These are the two tests the Player makes. */
const SIDE_PROBE = 0.045;
const TOWARD_WALL = 0.05;

/** A solid block against the body's side in direction (dx, dz), one of the four axis steps. */
export function wallAt(b: Body, solid: (x: number, y: number, z: number) => boolean, side: readonly [number, number]): boolean {
  return boxHits(solid, b.x + side[0] * SIDE_PROBE, b.y, b.z + side[1] * SIDE_PROBE, b.hw, b.h);
}

/** The side of the wall a falling body leans into (its step, (dx, dz)), or null: never on the ground, never while it rises
 *  (a cling never climbs), never without a deliberate lean toward a wall that touches that side. */
export function clingSide(b: Body, solid: (x: number, y: number, z: number) => boolean, wishX: number, wishZ: number): [number, number] | null {
  if (b.onGround || b.vy > 0) return null;
  const sides: [number, number, number][] = [[1, 0, wishX], [-1, 0, -wishX], [0, 1, wishZ], [0, -1, -wishZ]];
  for (const [dx, dz, toward] of sides) if (toward > TOWARD_WALL && wallAt(b, solid, [dx, dz])) return [dx, dz];
  return null;
}
