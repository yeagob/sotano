import type { GardenGround } from '../content/presences/gardener-spot';
import { AIR, MAT } from '../content/materials';
import type { VoxelWorld } from './world';
import { biomeTerrainOf, zoneAt } from './habitats';

/** The forest the Gardener's spot asks of the far zones (GARDENER.md, owner's ruling 2026-12-02): the forest zone of the
 *  Outer Void's mountains, the label the flocks already use (`zoneAt` returns 'forest' on the mountains' foothills, at
 *  or beyond BIOME_LIFE_FROM from the tree's axis; the far zones are desert, ice, mountains and port, outer-zones.ts).
 *  A column qualifies when it is in that forest, not in the worm's basin or by the village and the temple (`kept`), its
 *  top is grass, and the cells over it are air with no trunk or leaf within two cells. Null when the world has no surface. */
export function gardenGroundOf(w: VoxelWorld): GardenGround | null {
  const t = w.terrain;
  if (!t) return null;
  const zones = biomeTerrainOf(t);
  const inForest = (x: number, z: number) => zoneAt(zones, x, z) === 'forest' && !zones.kept(x, z);
  const tree = (m: number) => m === MAT.log || m === MAT.leaves;
  return {
    cx: t.cx,
    cz: t.cz,
    standY: (x, z) => {
      if (!inForest(x, z) || t.topAt(x, z) !== MAT.grass) return null;
      return t.surfaceY + t.height(x, z) + 1;
    },
    clear: (x, y, z) => {
      if (t.block(x, y, z) !== AIR || t.block(x, y + 1, z) !== AIR) return false;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) for (let dy = 0; dy <= 3; dy++) {
        if (tree(t.block(x + dx, y + dy, z + dz))) return false;
      }
      return true;
    },
  };
}
