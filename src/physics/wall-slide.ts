import { boxHits, type Body } from './voxel-collide';

export const WALL_SLIDE_SPEED = 3;
const SIDE_PROBE = 0.045;
const TOWARD_WALL = 0.05;

/** A deliberate lean into a solid side slows a fall, without granting or resetting a jump. */
export function wallSlideSpeed(b: Body, solid: (x: number, y: number, z: number) => boolean, wishX: number, wishZ: number): number {
  if (b.onGround || b.vy >= -WALL_SLIDE_SPEED) return b.vy;
  const d = SIDE_PROBE;
  const side = (dx: number, dz: number) => boxHits(solid, b.x + dx, b.y, b.z + dz, b.hw, b.h);
  return (wishX > TOWARD_WALL && side(d, 0)) || (wishX < -TOWARD_WALL && side(-d, 0))
    || (wishZ > TOWARD_WALL && side(0, d)) || (wishZ < -TOWARD_WALL && side(0, -d)) ? -WALL_SLIDE_SPEED : b.vy;
}
