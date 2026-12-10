import { AIR, MAT } from '../content/materials';
import type { OuterLandmarkPlan } from './outer-landmark';
import { SEA } from './void';

export const HARBOUR_APPROACH_GENERATION = 56;
export const SKIFF_POST = -44;
const DECK = SEA + 2;

/** Coordinates on the port plan are canonical: negative u always points inland.
 * Walk the actual seed's shoreline once, never a fixed bridge that can stop short in open water. */
export function harbourApproach(plan: OuterLandmarkPlan, ground: (u: number) => number): OuterLandmarkPlan {
  const { structure: old, entrance: { x, z } } = plan;
  let end = -48;
  while (end > -720 && !(ground(end) >= SEA && ground(end - 1) >= SEA && ground(end - 2) >= SEA)) end--;
  const landing = Math.max(SEA, Math.min(DECK, ground(end)));
  return { ...plan, structure: { ...old, x0: x + end,
    at(xx, d, zz, g) {
      const u = xx - x, w = zz - z;
      if (u >= -38) return old.at(xx,d,zz,g);
      if (u < end || Math.abs(w) > 2) return -1;
      const level = Math.min(DECK, landing + Math.floor((u - end) / 2));
      if (d === level) return Math.abs(w) === 2 ? MAT.log : MAT.raftwood;
      if (d < level && d > g && Math.abs(w) === 2 && u % 6 === 0) return MAT.log;
      if (d === level + 1 && w === 2 && u === SKIFF_POST) return MAT.log;
      if (d > level && d <= level + 3) return AIR;
      return -1;
    },
  } };
}
