// The travel seam (issue #430; docs/design/not-built/practices/potions/NEW-POTIONS.md, "Travel potions"): a potion that takes
// the player to a named place. The place is data (a `TravelTarget`); Game moves the player there through the realm gate
// (`Game.travelTo`), and this file holds the one rule a travel is refused by. The Homeward Draught is the first user; the
// Daylight and Skyward draughts (#784, #379) add their places here.
import { FIRST_FLOOR } from './levels';

/** A named place a travel potion takes the player to: the spawn cell of a floor of the dungeon (floor 0 is the Roots). */
export interface TravelTarget {
  readonly id: string;
  readonly floor: number;
}

/** The Roots: floor 0, where a run begins (the Homeward Draught's place). */
export const ROOTS: TravelTarget = { id: 'roots', floor: FIRST_FLOOR };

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
