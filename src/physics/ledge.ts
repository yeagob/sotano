import { boxHits, type Body } from './voxel-collide';

type Solid = (x: number, y: number, z: number) => boolean;
const REACH = 0.18;
const HEAD_PAST = 0.24;
// A small fingertip allowance covers the discretised apex of a normal jump at 30-120 Hz.
const HAND_REACH = 0.10;
const CLEAR = 0.002;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

export interface Ledge {
  dx: number; dz: number;
  x: number; y: number; z: number;
  hangX: number; hangY: number; hangZ: number;
}

/** True while the supporting block exists and lifting up, then over, stays clear. */
export function ledgeOpen(solid: Solid, b: Body, l: Ledge): boolean {
  if (!solid(Math.floor(l.x), l.y - 1, Math.floor(l.z))) return false;
  const clear = (x: number, y: number, z: number, height = b.h) => !boxHits(solid, x, y, z, b.hw, height);
  const bottom = Math.min(b.y, l.hangY);
  if (!clear(l.hangX, bottom, l.hangZ, b.h + l.y - bottom)) return false;
  // The traverse only crosses the face of the supporting voxel and its centre.
  return clear((l.x + l.hangX) / 2, l.y, (l.z + l.hangZ) / 2) && clear(l.x, l.y, l.z);
}

/** Finds a ledge reached by the head this step; works when falling past one or narrowly missing a jump. */
export function findLedge(solid: Solid, b: Body, oldHead: number, side?: readonly [number, number]): Ledge | null {
  const head = b.y + b.h;
  return scanLedges(solid, b, head - HEAD_PAST, Math.max(head, oldHead) + (side ? 0 : HAND_REACH), side);
}

/** A deliberate move into a visible lip: do not steal an ascending jump beside or away from it. */
export function eyeLedge(solid: Solid, b: Body, oldEye: number, eye: number, wx: number, wz: number): Ledge | null {
  if (Math.abs(wx) <= 0.3 && Math.abs(wz) <= 0.3) return null;
  return scanLedges(solid, b, Math.min(oldEye, eye) - HEAD_PAST, Math.max(oldEye, eye), undefined, wx, wz);
}

function scanLedges(solid: Solid, b: Body, low: number, high: number, side?: readonly [number, number],
  wx?: number, wz = 0): Ledge | null {
  for (const [dx, dz] of side ? [side] : SIDES) {
    if (wx !== undefined && wx * dx + wz * dz <= 0.3) continue;
    const ix = Math.floor(b.x + dx * (b.hw + REACH)), iz = Math.floor(b.z + dz * (b.hw + REACH));
    const faceX = dx > 0 ? ix : ix + 1, faceZ = dz > 0 ? iz : iz + 1;
    const dist = dx ? dx * (faceX - b.x) : dz * (faceZ - b.z);
    if (dist < b.hw - CLEAR || dist > b.hw + REACH) continue;
    for (let y = Math.floor(high); y > b.y + 0.2 && y >= low; y--) {
      const l = {
        dx, dz, x: dx ? ix + 0.5 : b.x, y, z: dz ? iz + 0.5 : b.z,
        hangX: dx ? faceX - dx * (b.hw + CLEAR) : b.x,
        hangY: y - b.h + CLEAR,
        hangZ: dz ? faceZ - dz * (b.hw + CLEAR) : b.z,
      };
      if (ledgeOpen(solid, b, l)) return l;
    }
  }
  return null;
}
