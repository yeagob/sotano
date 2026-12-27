import type { RunRandom } from '../core/rng';
import { GEN_VERSION, usesHomes } from '../core/seed';
import { furnishHomes } from './presence-homes';
import { createDesertCastle } from './desert-castle';
import { harbourApproach } from './harbour-approach';
import { createPortVillage } from './port-village';
import { createIceTemple } from './ice-temple';
import { mountainTempleChests, mountainTempleEntrance, mountainTemplePractice, mountainTempleStations, mountainTempleStructure } from './mountain-temple';
import { OUTER_LANDMARK_KEYS, stationWidth, type LandmarkPoint, type OuterLandmarkFactory, type OuterLandmarkPlan } from './outer-landmark';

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

/** The outer landmarks of the one current generator (issue #944): the west sea, the harbour approach and every
 *  landmark's stations. The port and the mountain temple are built on the east side and reflected onto the west. */
export function outerLandmarkFactoryForRun(run?: RunRandom): OuterLandmarkFactory {
  return ({ seed, cx, cz, village, temple, ground }) => {
    const originalX = (worldX: number) => 2 * cx - worldX;
    // Keep the gallery's hash inputs and IDs stable; reflect the finished lightweight plan.
    const orient = (plan: OuterLandmarkPlan) => reflectPlanX(plan, cx);
    const { z, floor } = temple, x = originalX(temple.x);
    const port = createPortVillage(originalX(village.x), village.z, true, true);
    const plans = {
      port: orient(harbourApproach(port, u => ground(village.x - u, village.z))),
      desert: createDesertCastle(seed, cx, cz, true),
      ice: createIceTemple(seed, cx, cz, true),
      mountain: orient({
        structure: mountainTempleStructure(x, z, floor),
        chests: mountainTempleChests(x, z, floor),
        entrance: mountainTempleEntrance(x, z, floor),
        reward: mountainTemplePractice(x, z, floor),
        stations: mountainTempleStations(x, z, floor),
      }),
    };
    if (!usesHomes(run?.genVersion ?? GEN_VERSION)) return plans;
    const way = run?.fork('presence', 'home', 'way').pick(OUTER_LANDMARK_KEYS) ?? 'port';
    const { plans: furnished, homes, camp } = furnishHomes(plans, { cx, cz, village, temple, way, ground });
    return { ...furnished, presences: { homes, ...(camp ? { camp } : {}) } };
  };
}
