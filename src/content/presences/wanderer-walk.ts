import type { RoomTemplate } from '../rooms';

// The Wanderer's walk and its lap (docs/design/built/presences/WANDERER.md). Pure rules: the behaviour
// (enemies/behaviours.ts walkCircuit) and the game (game/game.ts updateWanderers) read them.

/** The Wanderer's steady pace, in blocks per second: its body keeps it on its circuit (a stroll the player can follow). */
export const WANDERER_PACE = 1.4;

/** How near, in blocks, the Wanderer must come to a cell's centre before it turns to the next cell. Under half a block, so
 *  the turn at a corner still stays on the corner cell. */
export const WANDERER_ARRIVE = 0.25;

/** The reach of a follower, in blocks (horizontal), and the most height apart (blocks) the two may be: a player who falls
 *  behind this far loses the lap. */
export const FOLLOW_REACH = 3;
export const FOLLOW_HEIGHT = 2;

/** The room's circuit in world cells (x, z), in order, from the template's loop and the room's place and flips (the same
 *  mapping as cellAt). Undefined for a template with no circuit. */
export function circuitCells(t: RoomTemplate, room: { x0: number; z0: number; flipX: boolean; flipZ: boolean }): [number, number][] | undefined {
  if (!t.circuit) return undefined;
  const cols = t.rows[0].length, rows = t.rows.length;
  return t.circuit.map(([c, r]) => [room.x0 + (room.flipX ? cols - 1 - c : c), room.z0 + (room.flipZ ? rows - 1 - r : r)]);
}

/** One follower's lap (WANDERER.md). The lap starts on the cell the Wanderer walks to when the player first comes within
 *  reach; each cell it arrives at counts one step; the lap is complete when it has walked the whole circuit once, so its cell
 *  index is back where the lap began. Leaving the reach resets the lap. `observe` is called once a frame. */
export class WanderLap {
  private active = false;
  private last = 0;
  private steps = 0;

  /** True on the frame the lap is complete. */
  observe(inReach: boolean, index: number, length: number): boolean {
    if (!inReach) { this.active = false; this.steps = 0; return false; }
    if (!this.active) { this.active = true; this.last = index; this.steps = 0; return false; }
    if (index !== this.last) {
      this.steps += (((index - this.last) % length) + length) % length;
      this.last = index;
    }
    return this.steps >= length;
  }

  /** The cells walked so far in this lap. */
  get walked(): number { return this.steps; }

  /** The lap as a run save keeps it (RUN-SAVE §6.2): whether it is under way, the last cell and the cells walked. */
  state(): [boolean, number, number] { return [this.active, this.last, this.steps]; }

  /** A lap back from a run save. */
  static from(s: readonly [boolean, number, number]): WanderLap {
    const lap = new WanderLap();
    lap.active = s[0]; lap.last = s[1]; lap.steps = s[2];
    return lap;
  }
}
