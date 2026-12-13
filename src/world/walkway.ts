// The walkway: the covered tunnel that the staircase's climb leads into, from the well's top to the centre of the
// giant tree (issue #522). It runs on the grass, above the rock: from the well's top it goes east along the north edge
// of the plain, turns south along the tree's east side, turns west to the tree's east door and walks in to the centre
// of the roots hall. Two wide, three high, with walls and a roof of stone, so it reads as a tunnel and not as a path
// on the grass. Its first leg cuts the surface row (the grass at 167) to air; the rock at 166 is its floor, and
// nothing is cut below 167.
//
// Heights. The stand is the row the feet stand on; the floor is the row below it; the air is stand..stand + 2 and the
// roof is stand + 3. The walk starts one block below the surface's grass (stand SURFACE_Y, the floor is the rock at
// SURFACE_Y − 1), which is the lowest row clear of floor 0's band (rows 150 to 165). It rises one block where the first
// leg passes RISE_X (stand SURFACE_Y + 1), which is the hall's floor, so the centre is reached on its open floor.
//
// Pure and seed-free: the same cells for every seed, so it adds no randomness. It is carved only with the staircase
// (game.ts, `startInputs.staircase`), so a run without the staircase is unchanged. The giant tree's roots do not grow
// into its air (`walkwayAir`, a reservation the tree honours when the staircase is on).

import { AIR, MAT } from '../content/materials';
import { MARGIN_X, MARGIN_Z } from './grid';

/** One column of the walkway's centre line: its feet stand at `stand`. */
export interface WalkCell { x: number; z: number; stand: number }

/** The walkway's shape. Columns are relative to the tree's centre (cx, cz), except RISE_X, which is absolute, so the
 *  rise falls at the same place for every seed. */
export const WALKWAY = {
  /** The first column of air. The well's top is the grass at the well's east column, so the walk leaves it here. */
  FIRST_X: MARGIN_X,
  /** The rows of the first leg (the two north rows of the north strip, right against the rooms' margin). */
  LEG_Z: [MARGIN_Z - 2, MARGIN_Z - 1] as const,
  /** The east leg's two columns, from the centre: cx + 58 and cx + 59 (x 186 and 187 in this world). The walk goes down
   *  the west one. Far enough east that the whole walk is about 300 blocks with two turns. */
  EAST: [58, 59] as const,
  /** The column of the tree's east door's outer edge, from the centre (the door opens from cx + 30 to cx + 35). The
   *  last leg runs from the east leg back to this column, then in through the door. */
  DOOR_X: 35,
  /** The column where the walk rises one block, from stand SURFACE_Y to SURFACE_Y + 1. */
  /** (x 89 in this world, the old 80 moved with the tree's centre: cx − 39.) */
  RISE_X: 89,
} as const;

const STONE = MAT.stone;

/** Columns no wall is built on: the tree's east door, from the centre, cx + 30 to cx + 34, and cz − 3 to cz + 3. */
function inDoorZone(x: number, z: number, cx: number, cz: number): boolean {
  return x >= cx + 30 && x <= cx + 34 && z >= cz - 3 && z <= cz + 3;
}

/** The centre line of the walkway, in walking order: the first leg, the east leg and the last leg to the door. */
export function walkwayCells(cx: number, cz: number, surfaceY: number): WalkCell[] {
  const low = surfaceY, high = surfaceY + 1;
  const cells = new Map<string, WalkCell>();
  const put = (x: number, z: number, stand: number) => { cells.set(`${x},${z}`, { x, z, stand }); };
  const eastW = cx + WALKWAY.EAST[0], eastE = cx + WALKWAY.EAST[1];
  for (const z of WALKWAY.LEG_Z) for (let x = WALKWAY.FIRST_X; x <= eastE; x++) put(x, z, x < WALKWAY.RISE_X ? low : high);
  for (const x of [eastW, eastE]) for (let z = WALKWAY.LEG_Z[0]; z <= cz; z++) put(x, z, high);
  for (const z of [cz - 1, cz]) for (let x = cx + WALKWAY.DOOR_X; x <= eastE; x++) put(x, z, high);
  return [...cells.values()];
}

/**
 * The walkway's blocks, in carving order: [x, y, z, material], with AIR for the tunnel and STONE for its walls and roof.
 * The walls stand on the two sides of each column (never on the well's column, never across the door), up to the roof.
 */
export function walkwayOps(cx: number, cz: number, surfaceY: number): [number, number, number, number][] {
  const cells = walkwayCells(cx, cz, surfaceY);
  const at = new Map<string, number>();
  for (const c of cells) at.set(`${c.x},${c.z}`, c.stand);
  const out: [number, number, number, number][] = [];
  for (const c of cells) {
    for (let dy = 0; dy < 3; dy++) out.push([c.x, c.stand + dy, c.z, AIR]);
    out.push([c.x, c.stand + 3, c.z, STONE]);
  }
  const top = new Map<string, number>();
  for (const c of cells) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const x = c.x + dx, z = c.z + dz, k = `${x},${z}`;
    if (at.has(k) || x < WALKWAY.FIRST_X || inDoorZone(x, z, cx, cz)) continue;
    top.set(k, Math.max(top.get(k) ?? 0, c.stand + 3));
  }
  for (const [k, roof] of top) {
    const [x, z] = k.split(',').map(Number);
    for (let y = surfaceY + 1; y <= roof; y++) out.push([x, y, z, STONE]);
  }
  return out;
}

const reserved = new Map<string, Set<string>>();

/** The air cells of the walkway (`x,y,z` keys), which the giant tree's roots must not fill when the staircase is on. */
export function walkwayAir(cx: number, cz: number, surfaceY: number): Set<string> {
  const id = `${cx},${cz},${surfaceY}`;
  let set = reserved.get(id);
  if (!set) {
    set = new Set();
    for (const c of walkwayCells(cx, cz, surfaceY)) for (let dy = 0; dy < 3; dy++) set.add(`${c.x},${c.stand + dy},${c.z}`);
    // the walk through the hall, from the door's inner column to the centre: open air that the roots' mound and ridges
    // must leave alone too, so the centre stays a stand
    for (let x = cx; x < cx + WALKWAY.DOOR_X; x++) for (const z of [cz - 1, cz]) for (let dy = 1; dy <= 3; dy++) set.add(`${x},${surfaceY + dy},${z}`);
    reserved.set(id, set);
  }
  return set;
}
