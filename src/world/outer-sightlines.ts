import type { Mountains } from './mountains';
import { BIOME } from './biomes';
import type { LandmarkPoint, OuterLandmarkKey } from './outer-landmark';

export interface ExteriorPoint { x: number; y: number; z: number }
export interface Sightline {
  key: OuterLandmarkKey;
  // Actual authored entrance/approach, not the debug bench's arrival column.
  entrance: ExteriorPoint;
  arrival: ExteriorPoint;
  center: ExteriorPoint;
  markers: ExteriorPoint[];
}

export const OUTER_SIGHTLINE_START = 600;
export const OUTER_SILHOUETTE_LIMIT = 500;

export function outerSightlineReveal(distance: number): number {
  const t = Math.max(0, Math.min(1, (OUTER_SILHOUETTE_LIMIT - distance) / 82));
  return t * t * (3 - 2 * t);
}
const LANDMARK_BIOMES = { ice: BIOME.ice, mountain: BIOME.mountains, desert: BIOME.desert, port: BIOME.sea } as const;

export function approachAxis(t: Mountains, key: OuterLandmarkKey): { x: number; z: number } {
  const d = t.biomes.directionOf(LANDMARK_BIOMES[key]);
  return d ? { x: d.x, z: d.z } : { x: 0, z: 0 };
}

export function exteriorApproach(x: number, z: number, t: Mountains): OuterLandmarkKey {
  let nearest: OuterLandmarkKey = 'ice', best = -Infinity;
  for (const key of Object.keys(LANDMARK_BIOMES) as OuterLandmarkKey[]) {
    const a = approachAxis(t, key), dot = x * a.x + z * a.z;
    if (dot > best) { best = dot; nearest = key; }
  }
  return nearest;
}

export function outerSightline(t: Mountains, key: OuterLandmarkKey): Sightline | undefined {
  const plan = t.biomes.outerLandmarks?.[key];
  if (!plan) return;
  const { cx, cz, surfaceY } = t, { structure: s } = plan;
  const coast = t.biomes.coastAxis;
  const axis = approachAxis(t, key);
  const markerPos = plan.entrance;
  // Use the land end of the actual harbour boardwalk and the mountain's approach stair, not the centres.
  const arrival: LandmarkPoint = key === 'port' ? { ...markerPos, x: coast < 0 ? s.x1 : s.x0 }
    : key === 'mountain' ? { ...markerPos, x: markerPos.x - axis.x * 10 } : markerPos;
  const radial = (markerPos.x - cx) * axis.x + (markerPos.z - cz) * axis.z;
  const sideways = (markerPos.x - cx) * axis.z - (markerPos.z - cz) * axis.x;
  const approach = (arrival.x - cx) * axis.x + (arrival.z - cz) * axis.z;
  // At the point where walking exactly straight puts the gate 450 blocks away, there should
  // be a light ahead on that same axis, even across a large seed-dependent sideways offset.
  const sight = radial - Math.sqrt(Math.max(0, 450 ** 2 - sideways ** 2));
  const lead = Math.round(Math.min(approach - 32, Math.max(OUTER_SIGHTLINE_START + 18, sight + 72)));
  const first = { x: cx + lead * axis.x, z: cz + lead * axis.z };
  const markers = [0, 0.42, 0.77].map(k => {
    const x = Math.round(first.x + (arrival.x - first.x) * k);
    const z = Math.round(first.z + (arrival.z - first.z) * k);
    return { x: x + 0.5, z: z + 0.5, y: surfaceY + 1 + Math.max(0, t.heightOf(x, z)) };
  });
  const point = (p: LandmarkPoint): ExteriorPoint => ({ x: p.x + 0.5, z: p.z + 0.5, y: surfaceY + p.d });
  const center = { x: key === 'port' ? markerPos.x : (s.x0 + s.x1) / 2, z: (s.z0 + s.z1) / 2, d: s.d1 };
  return { key, entrance: point(markerPos), arrival: point(arrival), center: point(center), markers };
}

/** The minimum height still visible at a target column. Relies on true world relief, including terrain outside the
 *  loaded voxels. Foreground mesh depth still gets the final say (placed walls, trees, the shoreline, etc.). */
export function sightlineFloor(eye: ExteriorPoint, to: Pick<ExteriorPoint, 'x' | 'z'>,
  relief: (x: number, z: number) => number): number {
  const dx = to.x - eye.x, dz = to.z - eye.z, distance = Math.hypot(dx, dz);
  let min = -1e4;
  for (let d = 8; d < distance - 12; d += 7) {
    const f = d / distance, x = Math.floor(eye.x + f * dx), z = Math.floor(eye.z + f * dz);
    min = Math.max(min, eye.y + (relief(x, z) - eye.y) / f);
  }
  return min;
}

export function landmarkInFront(eye: ExteriorPoint, target: ExteriorPoint, yaw: number): boolean {
  const x = target.x - eye.x, z = target.z - eye.z, distance = Math.hypot(x, z);
  // Focus the clear centre of the frame. The route might need an anchor if a visible landmark is far to one side.
  return distance > 0 && (-Math.sin(yaw) * x - Math.cos(yaw) * z) / distance >= 0.92;
}

/** A nearby boulder, placed wall or canopy can obscure a roof even when the broad terrain profile is clear. */
export function nearSightlineBlocked(eye: ExteriorPoint, to: ExteriorPoint,
  solid: (x: number, y: number, z: number) => boolean): boolean {
  const dx = to.x - eye.x, dy = to.y - eye.y, dz = to.z - eye.z, distance = Math.hypot(dx, dz);
  for (let d = 0.8; d < Math.min(distance - 1, 96); d += 1.25) {
    const f = d / distance;
    if (solid(Math.floor(eye.x + f * dx), Math.floor(eye.y + f * dy), Math.floor(eye.z + f * dz))) return true;
  }
  return false;
}
