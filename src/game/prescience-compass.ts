import { OUTER_LANDMARK_KEYS, type OuterLandmarks, type OuterLandmarkKey } from '../world/outer-landmark';

type PointXZ = Readonly<{ x: number; z: number }>;

/** CSS degrees from the current view, positive clockwise. At the arrival cell, show a dot, not an unstable arrow. */
export type CompassBearing = number | null;

export interface PrescienceFrame {
  readonly markers: Readonly<Partial<Record<OuterLandmarkKey, CompassBearing>>>;
  readonly local: OuterLandmarkKey | null;
  readonly tree: CompassBearing;
}

export function compassBearing(from: PointXZ, to: PointXZ, yaw: number, arrival: number): CompassBearing {
  const x = to.x - from.x, z = to.z - from.z;
  if (x * x + z * z <= arrival * arrival) return null;
  // Player yaw is zero at -Z and rotates toward -X.
  const degrees = (Math.atan2(x, -z) + yaw) * 180 / Math.PI;
  return ((Math.round(degrees) % 360) + 360) % 360;
}

export function prescienceFrame(from: PointXZ, yaw: number, tree: PointXZ, plans: OuterLandmarks | undefined,
  region: OuterLandmarkKey | null): PrescienceFrame {
  const markers: Partial<Record<OuterLandmarkKey, CompassBearing>> = {};
  for (const key of OUTER_LANDMARK_KEYS) {
    const entrance = plans?.[key]?.entrance;
    if (entrance) markers[key] = compassBearing(from, { x: entrance.x + 0.5, z: entrance.z + 0.5 }, yaw, 2);
  }
  return { markers, local: region && markers[region] !== undefined ? region : null, tree: compassBearing(from, tree, yaw, 5) };
}
