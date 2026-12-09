import type { RunRandom } from '../core/rng';
import { WEST_SEA_GENERATION } from '../core/seed';
import { createDesertCastle } from './desert-castle';
import { createPortVillage } from './port-village';
import { createIceTemple } from './ice-temple';
import { mountainTempleChests, mountainTempleEntrance, mountainTemplePractice, mountainTempleStructure } from './mountain-temple';
import type { LandmarkPoint, OuterLandmarkFactory, OuterLandmarkPlan } from './outer-landmark';

export const OUTER_LANDMARK_GENERATION = 52;

/** Audited worlds that opt into modern exterior landmarks, gravity, FX and solid-air rules. */
export function supportsOuterLandmarks(version: number): boolean {
  return version === OUTER_LANDMARK_GENERATION || version === WEST_SEA_GENERATION;
}

/** Reflect voxel indices about the axis cell, not a floating body about its voxel edge. */
function reflectPlanX(plan: OuterLandmarkPlan, cx: number): OuterLandmarkPlan {
  const x = (n: number) => 2 * cx - n;
  const point = <T extends LandmarkPoint>(p: T): T => ({ ...p, x: x(p.x) });
  const s = plan.structure;
  return {
    structure: { ...s, x0: x(s.x1), x1: x(s.x0), at: (xx, d, z, ground) => s.at(x(xx), d, z, ground) },
    chests: plan.chests.map(point), entrance: point(plan.entrance),
    ...(plan.reward ? { reward: point(plan.reward) } : {}),
    ...(plan.gate ? { gate: point(plan.gate) } : {}),
  };
}

/** Saved runs always use the pre-approved map for their own generation, never the default map. */
export function outerLandmarkFactoryForRun(run: RunRandom): OuterLandmarkFactory | undefined {
  const westSea = run.genVersion === WEST_SEA_GENERATION;
  if (!supportsOuterLandmarks(run.genVersion)) return undefined;
  return ({ seed, cx, cz, village, temple }) => {
    const originalX = (worldX: number) => westSea ? 2 * cx - worldX : worldX;
    // Keep the gallery's hash inputs and IDs stable; reflect the finished lightweight plan.
    const orient = (plan: OuterLandmarkPlan) => westSea ? reflectPlanX(plan, cx) : plan;
    const { z, floor } = temple, x = originalX(temple.x);
    return {
      port: orient(createPortVillage(originalX(village.x), village.z, { westCoast: westSea })),
      desert: createDesertCastle(seed, cx, cz),
      ice: createIceTemple(seed, cx, cz),
      mountain: orient({
        structure: mountainTempleStructure(x, z, floor),
        chests: mountainTempleChests(x, z, floor),
        entrance: mountainTempleEntrance(x, z, floor),
        reward: mountainTemplePractice(x, z, floor),
      }),
    };
  };
}
