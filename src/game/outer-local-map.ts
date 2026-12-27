// Local slice of an exterior landmark. It reads the live voxel world rather than dungeon rooms.
import type { PalToken } from '../content/palette';
import { BIOME } from '../world/biomes';
import type { OuterLandmarks, OuterLandmarkKey } from '../world/outer-landmark';

export const OUTER_MAP_RADIUS = 15;
const MARK_CLEAR = 2;
export interface OuterMapCell { x: number; z: number; wall: boolean; supported: boolean }

/** Prefer the nearest real structure within a viewport of its footprint (including approaches).
 * Beyond it, use the actual saved world's biome, never a hard-coded compass direction. */
export function outerMapZone(plans: OuterLandmarks | undefined, surfaceY: number, x: number, y: number, z: number, biome = 0): OuterLandmarkKey | null {
  let nearest: OuterLandmarkKey | null = null, best = Infinity;
  for (const key of ['port', 'ice', 'desert', 'mountain'] as const) {
    const s = plans?.[key]?.structure;
    if (!s || y < surfaceY + s.d0 - OUTER_MAP_RADIUS || y > surfaceY + s.d1 + OUTER_MAP_RADIUS) continue;
    const dx = Math.max(s.x0 - x, 0, x - s.x1 - 1), dz = Math.max(s.z0 - z, 0, z - s.z1 - 1);
    const distance = dx * dx + dz * dz;
    if (distance <= OUTER_MAP_RADIUS ** 2 && distance < best) { best = distance; nearest = key; }
  }
  if (nearest) return nearest;
  return biome === BIOME.sea ? 'port' : biome === BIOME.ice ? 'ice' : biome === BIOME.mountains ? 'mountain' : biome === BIOME.desert ? 'desert' : null;
}

export const outerMapInk = (cell: OuterMapCell): PalToken =>
  cell.wall ? 'bone.faded' : cell.supported ? 'bone.paper' : 'ink.void';

/** North-up, walk-height cross-section. Actual changed blocks are visible immediately, including after Continue. */
export function outerMapSlice(x: number, y: number, z: number, solid: (x: number, y: number, z: number) => boolean): OuterMapCell[] {
  const cx = Math.floor(x), cy = Math.floor(y + 0.1), cz = Math.floor(z);
  const cells: OuterMapCell[] = [];
  for (let dz = -OUTER_MAP_RADIUS; dz <= OUTER_MAP_RADIUS; dz++) for (let dx = -OUTER_MAP_RADIUS; dx <= OUTER_MAP_RADIUS; dx++) {
    const wall = solid(cx + dx, cy, cz + dz) || solid(cx + dx, cy + 1, cz + dz);
    cells.push({ x: dx, z: dz, wall, supported: !wall && solid(cx + dx, cy - 1, cz + dz) });
  }
  return cells;
}

/** Bound expensive voxel reads to at most 5 Hz while moving, 2 Hz when still; turning never triggers a read. */
export function outerMapSampleDue(elapsed: number): boolean { return elapsed <= 0; }
export function outerMapNextSample(moved: boolean): number { return moved ? 0.2 : 0.5; }

export interface OuterMapMark { x: number; z: number; castle: boolean; followed: boolean }

export function outerMapMarks(x: number, z: number, places: readonly { id: string; castle: boolean; x: number; z: number }[], followed: string | null): OuterMapMark[] {
  const marks = places.map(p => {
    const dx = p.x - Math.floor(x), dz = p.z - Math.floor(z), reach = OUTER_MAP_RADIUS - 1, over = Math.max(Math.abs(dx), Math.abs(dz)) / reach;
    const k = over > 1 ? 1 / over : 1;
    return { x: Math.round(dx * k), z: Math.round(dz * k), castle: p.castle, followed: p.id === followed };
  }).sort((a, b) => Number(a.followed) - Number(b.followed) || Number(a.castle) - Number(b.castle));
  const way = marks.find(q => q.followed);
  return marks.filter(q => !way || q === way || Math.max(Math.abs(q.x - way.x), Math.abs(q.z - way.z)) > MARK_CLEAR);
}
