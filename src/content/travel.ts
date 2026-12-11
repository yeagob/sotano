// The travel seam (issue #430; docs/design/not-built/practices/potions/NEW-POTIONS.md, "Travel potions"): a potion that takes
// the player to a named place. The place is data (a `TravelTarget`); Game moves the player there through the realm gate
// (`Game.travelTo`), and this file holds the one rule a travel is refused by. The Homeward Draught (the Roots) and the
// Surface Draught (the grass above the Roots, #784) are the users; the Skyward Draught (#379) adds its place here.
// This file imports no world module: the world imports the potions, so a world constant here would be a cycle.
// tests/surface-draught.test.ts pins the surface band to SURFACE in src/world/floor.ts.
import { FIRST_FLOOR } from './levels';

/** The band above floor 0 (`SURFACE` in src/world/floor.ts): the dirt, the grass and the open sky. */
export const SURFACE_BAND = -1;

/**
 * A named place a travel potion takes the player to. `floor` is the band the place stands in (`bandOf`): a floor's
 * number, or SURFACE_BAND. `arrival` says where the player is put: the spawn cell of that floor, or the surface's
 * arrival cell (src/world/staircase.ts, SURFACE_ARRIVAL), which the game reads itself.
 */
export interface TravelTarget {
  readonly id: string;
  readonly floor: number;
  readonly arrival: 'spawn' | 'surface';
}

/** The Roots: floor 0, where a run begins (the Homeward Draught's place). */
export const ROOTS: TravelTarget = { id: 'roots', floor: FIRST_FLOOR, arrival: 'spawn' };

/** The surface: the grass above the Roots, where the staircase walks out (the Surface Draught's place, #784). */
export const SURFACE: TravelTarget = { id: 'surface', floor: SURFACE_BAND, arrival: 'surface' };

/** Why a travel is refused: the potion keeps its flask and shows `potion.<id>.<reason>`. */
export type TravelRefusal = 'sandbox' | 'transition' | 'sealed' | 'here';

/** What the game knows when a travel is asked for. */
export interface TravelState {
  /** The sandbox is a single room built from a scenario: nothing travels out of it. */
  sandbox: boolean;
  /** A realm transition is running (the gate, a restart, a reveal) or the dimension page covers the run. */
  transition: boolean;
  /** A fight holds the player: a room sealed by its projections, a challenge in progress, a boss still standing. */
  sealed: boolean;
  /** The player already stands in the target's place (its floor's band): the travel would change nothing. */
  here: boolean;
}

/** The first refusal that holds, in the order the player is told about them; null when the travel can act. */
export function travelRefusal(s: TravelState): TravelRefusal | null {
  if (s.sandbox) return 'sandbox';
  if (s.transition) return 'transition';
  if (s.sealed) return 'sealed';
  if (s.here) return 'here';
  return null;
}
