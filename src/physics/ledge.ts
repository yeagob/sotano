import { boxHits, type Body } from './voxel-collide';

type Solid = (x: number, y: number, z: number) => boolean;
const REACH = 0.18;
const HEAD_PAST = 0.24;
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
  if (!clear(l.hangX, l.hangY, l.hangZ, b.h + l.y - l.hangY)) return false;
  // The traverse only crosses the face of the supporting voxel and its centre.
  return clear((l.x + l.hangX) / 2, l.y, (l.z + l.hangZ) / 2) && clear(l.x, l.y, l.z);
}

/** Finds a ledge reached by the head this step; works when falling past one or narrowly missing a jump. */
export function findLedge(solid: Solid, b: Body, oldHead: number, side?: readonly [number, number]): Ledge | null {
  const head = b.y + b.h;
  for (const [dx, dz] of side ? [side] : SIDES) {
    const ix = Math.floor(b.x + dx * (b.hw + REACH)), iz = Math.floor(b.z + dz * (b.hw + REACH));
    const faceX = dx > 0 ? ix : ix + 1, faceZ = dz > 0 ? iz : iz + 1;
    const dist = dx ? dx * (faceX - b.x) : dz * (faceZ - b.z);
    if (dist < b.hw - CLEAR || dist > b.hw + REACH) continue;
    for (let y = Math.floor(Math.max(head, oldHead)); y > b.y + 0.2 && y >= head - HEAD_PAST; y--) {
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
