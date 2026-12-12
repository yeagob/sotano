import { GRAVITY } from '../physics/jump';
import { bodySweepHits, type Body } from '../physics/voxel-collide';

export type WormImpulse = { x: number; y: number; z: number };
type Solid = (x: number, y: number, z: number) => boolean;
const SPEED = 13, LIFT = 11;
/** The actual voxel solver still owns all movement. This reach is only for choosing an open flank direction. */
const REACH = 4.5;
const ANGLES = [.56, .28, .79, -.25, -.56] as const;

/** Project the bite diagonally forward/up and toward the half of the mouth it caught. If
 * terrain blocks that diagonal, angle along the same flank instead of pushing through it. */
export function wormReleaseImpulse(b: Body, hx: number, hz: number, side: number, solid?: Solid): WormImpulse {
  const sign = side < 0 ? -1 : 1;
  let best: WormImpulse | undefined, furthest = -1;
  for (const forward of ANGLES) {
    const flank = sign * Math.sqrt(1 - forward * forward);
    const x = hx * forward - hz * flank, z = hz * forward + hx * flank;
    const push = { x: x * SPEED, y: LIFT, z: z * SPEED };
    if (!solid) return push;
    let last = b, clear = 0;
    for (let d = .5; d <= REACH; d += .5) {
      // Approximate Player.push's air drag for the look-ahead; never move the actual body here.
      const t = -Math.log1p(-2 * d / SPEED) / 2;
      const px = b.x + x * d, pz = b.z + z * d;
      const py = b.y + Math.max(.05, LIFT * t - GRAVITY * t * t / 2);
      if (bodySweepHits(solid, last, px, py, pz)) break;
      clear = d;
      last = { ...b, x: px, y: py, z: pz };
    }
    if (clear === REACH) return push;
    if (clear > furthest) { furthest = clear; best = push; }
  }
  // With no open route on this flank, try the safest remaining vector; the worm releases
  // its hold regardless, and ordinary movement, jumps and Irimi can take any free way out.
  return best!;
}
