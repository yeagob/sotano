import type { WormState } from '../entities/sand-worm';

/** Sample breathing, not the camera: brief crossings at the surface shouldn't restart the boss cue. */
export const DIVE_CONFIRM_SECONDS = .3;
export const SURFACE_CONFIRM_SECONDS = .85;

export function portWaterColumn(x: number, z: number, port: { x: number; z: number }, seaAxis: 1 | -1): boolean {
  const u = (x - port.x) * seaAxis;
  return u >= -38 && u <= 60 && Math.abs(z - port.z) <= 31;
}

/** The live attack, not waiting in the desert, distant cruising, a rider, or a retiring/tame worm. */
export function wormBattle(state: WormState, tamed: boolean, riding: boolean, inDesert: boolean, distance: number): boolean {
  if (tamed || riding || !inDesert) return false;
  switch (state) {
    case 'rear': case 'aim': case 'crush': case 'recover': return true;
    case 'breach': case 'cruise': return distance <= 22;
    default: return false;
  }
}

export class OuterEpicCue {
  private diving = false;
  private transition = 0;

  update(dt: number, inPortWater: boolean, headWet: boolean, worm: boolean, ice: boolean): boolean {
    if (!inPortWater) {
      this.diving = false;
      this.transition = 0;
    } else if (headWet === this.diving) {
      this.transition = 0;
    } else {
      this.transition += dt;
      if (this.transition >= (headWet ? DIVE_CONFIRM_SECONDS : SURFACE_CONFIRM_SECONDS)) {
        this.diving = headWet;
        this.transition = 0;
      }
    }
    return this.diving || worm || ice;
  }
}
