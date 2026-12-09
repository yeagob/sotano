import type { RunRandom } from '../core/rng';
import { createDesertCastle } from './desert-castle';
import { createPortVillage } from './port-village';
import { createIceTemple } from './ice-temple';
import { mountainTempleChests, mountainTempleEntrance, mountainTemplePractice, mountainTempleStructure } from './mountain-temple';
import type { OuterLandmarkFactory } from './outer-landmark';

export const OUTER_LANDMARK_GENERATION = 52;

/** Saved runs always use the pre-approved map for their own generation, never the default map. */
export function outerLandmarkFactoryForRun(run: RunRandom): OuterLandmarkFactory | undefined {
  if (run.genVersion !== OUTER_LANDMARK_GENERATION) return undefined;
  return ({ seed, cx, cz, village, temple: { x, z, floor } }) => ({
    port: createPortVillage(village.x, village.z),
    desert: createDesertCastle(seed, cx, cz),
    ice: createIceTemple(seed, cx, cz),
    mountain: {
      structure: mountainTempleStructure(x, z, floor),
      chests: mountainTempleChests(x, z, floor),
      entrance: mountainTempleEntrance(x, z, floor),
      reward: mountainTemplePractice(x, z, floor),
    },
  });
}
