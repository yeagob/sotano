import type { RunRandom } from '../core/rng';
import { OUTER_STATIONS_GENERATION, PORT_DEEP_DIVE_GENERATION, TREE_LABS_GENERATION, usesWestSea } from '../core/seed';
import { createDesertCastle } from './desert-castle';
import { harbourApproach, HARBOUR_APPROACH_GENERATION } from './harbour-approach';
import { createPortVillage } from './port-village';
import { createIceTemple } from './ice-temple';
import { mountainTempleChests, mountainTempleEntrance, mountainTemplePractice, mountainTempleStations, mountainTempleStructure } from './mountain-temple';
import { stationWidth, type LandmarkPoint, type OuterLandmarkFactory, type OuterLandmarkPlan } from './outer-landmark';

export const OUTER_LANDMARK_GENERATION = 52;

/** Audited worlds that opt into modern exterior landmarks, gravity, FX and solid-air rules. */
export function supportsOuterLandmarks(version: number): boolean {
  return version === OUTER_LANDMARK_GENERATION || usesWestSea(version);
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
    ...(plan.stations ? { stations: plan.stations.map(a => ({ ...a, x: x(a.x + stationWidth(a.kind) - 1) })) } : {}),
  };
}

/** Saved runs always use the pre-approved map for their own generation, never the default map. */
export function outerLandmarkFactoryForRun(run: RunRandom): OuterLandmarkFactory | undefined {
  const westSea = usesWestSea(run.genVersion);
  const stations = run.genVersion === OUTER_STATIONS_GENERATION || run.genVersion === TREE_LABS_GENERATION || run.genVersion === PORT_DEEP_DIVE_GENERATION;
  if (!supportsOuterLandmarks(run.genVersion)) return undefined;
  return ({ seed, cx, cz, village, temple, ground }) => {
    const originalX = (worldX: number) => westSea ? 2 * cx - worldX : worldX;
    // Keep the gallery's hash inputs and IDs stable; reflect the finished lightweight plan.
    const orient = (plan: OuterLandmarkPlan) => westSea ? reflectPlanX(plan, cx) : plan;
    const { z, floor } = temple, x = originalX(temple.x);
    const port = createPortVillage(originalX(village.x), village.z, stations, run.genVersion === PORT_DEEP_DIVE_GENERATION);
    return {
      port: orient(run.genVersion === HARBOUR_APPROACH_GENERATION ? harbourApproach(port, u => ground(village.x + (westSea ? -u : u), village.z)) : port),
      desert: createDesertCastle(seed, cx, cz, stations),
      ice: createIceTemple(seed, cx, cz, stations),
      mountain: orient({
        structure: mountainTempleStructure(x, z, floor),
        chests: mountainTempleChests(x, z, floor),
        entrance: mountainTempleEntrance(x, z, floor),
        reward: mountainTemplePractice(x, z, floor),
        ...(stations ? { stations: mountainTempleStations(x, z, floor) } : {}),
      }),
    };
  };
}
