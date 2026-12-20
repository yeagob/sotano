import { horizontalSweepHits, type Body } from '../physics/voxel-collide';

export const GROUNDING_ID = 'grounding';
export const GROUNDING_PUSH_SCALE = 0.5;
export const GROUNDING_THROW_SPEED = 1.5;
export const GROUNDING_REPEL_BLOCKS = 2.1;

type Solid = (x: number, y: number, z: number) => boolean;

/** A short collision-swept separation, not damage or a new contact. Normal AI drag cannot swallow the outward move. */
export function repelGroundingContact(b: Body, fromX: number, fromZ: number, solid: Solid): number {
  let dx = b.x - fromX, dz = b.z - fromZ;
  if (Math.hypot(dx, dz) < 1e-6) { dx = -b.vx; dz = -b.vz; }
  if (Math.hypot(dx, dz) < 1e-6) dx = 1;
  const length = Math.hypot(dx, dz), ux = dx / length, uz = dz / length;
  const canMove = (d: number) => !horizontalSweepHits(solid, b, b.x + ux * d, b.y, b.z + uz * d);
  let move = GROUNDING_REPEL_BLOCKS;
  if (!canMove(move)) {
    let high = move;
    move = 0;
    for (let i = 0; i < 12; i++) {
      const probe = (move + high) / 2;
      if (canMove(probe)) move = probe;
      else high = probe;
    }
  }
  b.x += ux * move; b.z += uz * move;
  // Do not immediately pull the stopped contact back into the player with an inherited inward velocity.
  const inward = Math.min(0, b.vx * ux + b.vz * uz);
  b.vx -= inward * ux; b.vz -= inward * uz;
  return move;
}
