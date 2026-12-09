// The four secret zones of the Outer Void that the ?test bench can stand the player on (docs/testing/TEST-BENCH.md).
// A formula of the tree's axis and of the surface's own structures, so every run finds them in the same place.

import { BIOME } from './biomes';

/** The zones the bench offers, in the order of its buttons. */
export const OUTER_ZONES = ['desert', 'ice', 'mountains', 'port'] as const;
export type OuterZone = (typeof OUTER_ZONES)[number];
export const OUTER_ZONE_BIOME = { desert: BIOME.desert, ice: BIOME.ice, mountains: BIOME.mountains, port: BIOME.sea } as const;

/** Distance from the tree's axis to the desert's and the ice's centres: past the sectors' blend (BIOME_R + BIOME_BLEND), where the worm's basin lies. */
export const ZONE_RADIUS = 1600;

/** The surface terrain's fields a zone needs: the axis and the two structures of the biomes. */
export interface ZoneTerrain {
  readonly cx: number;
  readonly cz: number;
  readonly biomes: { readonly temple: { readonly x: number; readonly z: number }; readonly village: { readonly x: number; readonly z: number } };
}

/** The column (x, z) of a zone: the desert to the south, the ice to the north, the mountains' temple peak, the port's village. */
export function outerZoneColumn(zone: OuterZone, t: ZoneTerrain): [number, number] {
  switch (zone) {
    case 'desert': return [t.cx, t.cz + ZONE_RADIUS];
    case 'ice': return [t.cx, t.cz - ZONE_RADIUS];
    case 'mountains': return [t.biomes.temple.x, t.biomes.temple.z];
    case 'port': return [t.biomes.village.x, t.biomes.village.z];
  }
}

/** How far above the column's ground the stand search starts: over the temple's roof and the village's houses. */
export const STAND_REACH = 48;

/**
 * The feet height to stand on at a zone's column: the first cell, going down from `ground + STAND_REACH`, with a solid
 * block under it and two free cells for the body. `ground` is the column's top block (the surface plus its height);
 * `solid(y)` reads the world at that column. Falls back to the cell over the ground.
 */
export function zoneStandY(ground: number, solid: (y: number) => boolean): number {
  for (let y = ground + STAND_REACH; y > ground - STAND_REACH; y--)
    if (solid(y - 1) && !solid(y) && !solid(y + 1)) return y;
  return ground + 1;
}
