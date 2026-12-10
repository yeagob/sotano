// Local slice of an exterior landmark. It reads the live voxel world rather than dungeon rooms.
import type { OuterLandmarks } from '../world/outer-landmark';

export const OUTER_MAP_RADIUS = 15;
export interface OuterMapCell { x: number; z: number; wall: boolean }

/** An authored castle or the port at the body height, without retrofitting old worlds. */
export function outerMapZone(plans: OuterLandmarks | undefined, surfaceY: number, x: number, y: number, z: number): string | null {
  for (const [name, plan] of Object.entries(plans ?? {})) {
    if (!plan) continue;
    const s = plan.structure;
    if (x >= s.x0 && x <= s.x1 + 1 && z >= s.z0 && z <= s.z1 + 1 && y >= surfaceY + s.d0 - 2 && y <= surfaceY + s.d1 + 2) return name;
  }
  return null;
}

/** North-up, walk-height cross-section. Actual changed blocks are visible immediately, including after Continue. */
export function outerMapSlice(x: number, y: number, z: number, solid: (x: number, y: number, z: number) => boolean): OuterMapCell[] {
  const cx = Math.floor(x), cy = Math.floor(y + 0.1), cz = Math.floor(z);
  const cells: OuterMapCell[] = [];
  for (let dz = -OUTER_MAP_RADIUS; dz <= OUTER_MAP_RADIUS; dz++) for (let dx = -OUTER_MAP_RADIUS; dx <= OUTER_MAP_RADIUS; dx++) {
    cells.push({ x: dx, z: dz, wall: solid(cx + dx, cy, cz + dz) || solid(cx + dx, cy + 1, cz + dz) });
  }
  return cells;
}

/** Bound expensive voxel reads to at most 5 Hz while moving, 2 Hz when still; turning never triggers a read. */
export function outerMapSampleDue(elapsed: number): boolean { return elapsed <= 0; }
export function outerMapNextSample(moved: boolean): number { return moved ? 0.2 : 0.5; }
