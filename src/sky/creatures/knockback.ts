// Sky minions react to a hit without losing health or being pushed off their floor.
import { boxHits, type Body } from '../../physics/voxel-collide';

type Solid = (x: number, y: number, z: number) => boolean;
export const SKY_HIT_PUSH = 0.3;

/** A short, horizontal displacement only when the complete destination box and its support are safe. */
export function pushSkyMinion(body: Body, fromX: number, fromZ: number, solid: Solid): boolean {
  if (!body.onGround) return false;
  const dx = body.x - fromX, dz = body.z - fromZ, length = Math.hypot(dx, dz);
  if (length < 1e-6) return false;
  const x = body.x + SKY_HIT_PUSH * dx / length, z = body.z + SKY_HIT_PUSH * dz / length;
  if (boxHits(solid, x, body.y, z, body.hw, body.h)) return false;
  const y = Math.floor(body.y - 0.02), eps = 1e-4;
  for (let cx = Math.floor(x - body.hw + eps); cx <= Math.floor(x + body.hw - eps); cx++) {
    for (let cz = Math.floor(z - body.hw + eps); cz <= Math.floor(z + body.hw - eps); cz++) {
      if (!solid(cx, y, cz)) return false;
    }
  }
  body.x = x; body.z = z;
  return true;
}
