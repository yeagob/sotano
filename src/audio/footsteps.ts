// Footfalls are presentation only: stride follows horizontal distance actually travelled, never simulation RNG.
import { AIR, MAT } from '../content/materials';
import type { Body } from '../physics/voxel-collide';
import type { VoxelSpace } from '../world/space';

export type FootstepMaterial = 'stone' | 'earth' | 'vegetation' | 'wood' | 'ice' | 'cloud' | 'metal';
const FAMILY: FootstepMaterial[] = Array.from({ length: 256 }, () => 'stone');
for (const k of ['dirt','loam','sand','softloam']) FAMILY[MAT[k]] = 'earth';
for (const k of ['grass','leaves','youngleaf','dryleaf','breathleaf','skyleaf','moss','cavemoss']) FAMILY[MAT[k]] = 'vegetation';
for (const k of ['crate','chest','chestopen','log','bough','rootbark','oldbark','root','skywood','heartwood','bamboo','fencewood','raftwood','palebough','shadebough']) FAMILY[MAT[k]] = 'wood';
for (const k of ['cloud','mist']) FAMILY[MAT[k]] = 'cloud';
for (const k of ['goldframe','alembic','kitchen','starresin','meteorglass','solarglass','sunseal','diamond']) FAMILY[MAT[k]] = 'metal';
FAMILY[MAT.ice] = 'ice';

/** AIR is no footstep. Future unknown solid materials use the conservative stone voice. */
export function footstepFamily(id: number): FootstepMaterial | null {
  return id === AIR ? null : FAMILY[id] ?? 'stone';
}

/** At most five voxel reads, only after a stride completes; the centre, then the body's support corners. */
export function footstepUnder(world: Pick<VoxelSpace, 'get'>, body: Body): FootstepMaterial | null {
  const y = Math.floor(body.y - 0.02), x = body.x, z = body.z, h = body.hw - 0.001;
  const centre = world.get(Math.floor(x), y, Math.floor(z));
  if (centre !== AIR) return footstepFamily(centre);
  for (const [dx, dz] of [[-h,-h], [h,-h], [-h,h], [h,h]]) {
    const id = world.get(Math.floor(x + dx), y, Math.floor(z + dz));
    if (id !== AIR) return footstepFamily(id);
  }
  return null;
}

/** 1.15 blocks per foot; a cooldown bounds voices at 3.3/s even at boosted running speed.
 * Position is passed from the real movement step: blocked keys, teleports, falls and carrying cannot make steps. */
export class FootstepPace {
  private stride = 0;
  private cooldown = 0;
  reset() { this.stride = 0; this.cooldown = 0; }
  update(dt: number, dx: number, dz: number, enabled: boolean): boolean {
    if (!(dt > 0) || !Number.isFinite(dx + dz)) { this.reset(); return false; }
    this.cooldown = Math.max(0, this.cooldown - dt);
    const distance = Math.hypot(dx, dz);
    if (!enabled || distance > Math.max(0.65, dt * 30)) { this.stride = 0; return false; }
    if (distance < 0.0001) { this.stride = 0; return false; }
    this.stride = Math.min(1.15, this.stride + distance);
    if (this.stride < 1.15 || this.cooldown > 0) return false;
    this.stride = 0;
    this.cooldown = 0.30;
    return true;
  }
}
