import type { OuterLandmarks } from './outer-landmark';

/** Half-open rectangle; precisely 1000 complete cells beyond each landmark's outermost cell. */
export interface WorldEdge { minX: number; maxX: number; minZ: number; maxZ: number }
export const WORLD_EDGE_MARGIN = 1000;
export function landmarkWorldEdge(plans: OuterLandmarks | undefined): WorldEdge | undefined {
  const ice = plans?.ice?.structure, desert = plans?.desert?.structure, mountain = plans?.mountain?.structure, port = plans?.port?.structure;
  if (!ice || !desert || !mountain || !port) return undefined;
  // The western sea had no end; the seaward end of the harbour is its authored landmark.
  return { minX: port.x0 - WORLD_EDGE_MARGIN, maxX: mountain.x1 + 1 + WORLD_EDGE_MARGIN,
    minZ: ice.z0 - WORLD_EDGE_MARGIN, maxZ: desert.z1 + 1 + WORLD_EDGE_MARGIN };
}
export function outsideWorldEdge(edge: WorldEdge | undefined, x: number, z: number): boolean {
  return !!edge && (x < edge.minX || x >= edge.maxX || z < edge.minZ || z >= edge.maxZ);
}
export function intersectsWorldEdge(edge: WorldEdge | undefined, x0: number, z0: number, x1: number, z1: number): boolean {
  return !edge || (x1 >= edge.minX && x0 < edge.maxX && z1 >= edge.minZ && z0 < edge.maxZ);
}
