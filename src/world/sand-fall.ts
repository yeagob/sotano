// Falling sand (issue #354, docs/design/built/levels/worm-desert/README.md): sand has no hold of its own, as in Minecraft.
// When the cell under a sand block turns to air, the block falls one cell a step until it rests on something, and the
// sand above it follows. The world tells this queue about every changed cell (`changed`); `step` moves a budget of
// blocks a tick, so a collapse never rewrites more than SAND_FALL_BUDGET blocks in one frame. Pure: no Game, no THREE.

import { AIR, MAT } from '../content/materials';
import type { TerrainEdit } from './mountains';

/** Blocks moved one cell down per step, at most (two cell writes each). */
export const SAND_FALL_BUDGET = 48;
/** Sand waiting to fall, at most: a bigger collapse finishes as the queue drains. */
export const SAND_FALL_CAP = 4096;
/** The v52 sand clock: at most one cell per grain on a 20 Hz support tick. */
export const SAND_FALL_INTERVAL = 1 / 20;
interface SandStep {
  readonly dt: number;
  /** A pursuing worm may undercut the player, but its sand cannot close across the escape volume. */
  readonly keepPlayerGap?: boolean;
  readonly excavated: (x: number, y: number, z: number, material: number) => void;
  readonly settled: (x: number, y: number, z: number) => void;
}

/** What the falling sand needs of the world. */
export interface SandSpace {
  get(x: number, y: number, z: number): number;
  set(x: number, y: number, z: number, m: number): void;
}

const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

export class SandFall {
  private queue: [number, number, number][] = [];
  private queued = new Set<string>();
  /** Terrain cells to break (the deep desert's worm burrowing, issue #354): they share the step's budget with the falls. */
  private removals: [number, number, number][] = [];
  private removing = new Set<string>();
  /** Blocks moved on the last step (tests, debug). */
  lastMoved = 0;
  private untilFall = SAND_FALL_INTERVAL;

  private restored: readonly TerrainEdit[] = [];
  private restoredAt = 0;
  get pending(): number { return this.queue.length + this.removals.length + this.restored.length - this.restoredAt; }

  /** Restart a support collapse interrupted by a save. The sparse terrain journal already stores
   * the missing supports; no new snapshot format, no scan of untouched sand, no work on the loading frame. */
  wakeRestored(edits: readonly TerrainEdit[]) { this.restored = edits; this.restoredAt = 0; }

  clear() { this.untilFall = SAND_FALL_INTERVAL; this.queue = []; this.queued.clear(); this.removals = []; this.removing.clear(); this.wakeRestored([]); }

  /** Breaks a terrain cell on a later step, within the budget (nothing is picked up: the sand above it falls in). */
  remove(x: number, y: number, z: number) {
    const k = key(x, y, z);
    if (this.removing.has(k) || this.removals.length >= SAND_FALL_CAP) return;
    this.removing.add(k);
    this.removals.push([x, y, z]);
  }

  /** A cell changed: if it is now air and sand sits on it, that sand will fall. */
  changed(w: SandSpace, x: number, y: number, z: number, placedFalls = false) {
    const material = w.get(x, y, z);
    if (material === AIR && w.get(x, y + 1, z) === MAT.sand) this.push(x, y + 1, z);
    if (placedFalls && material === MAT.sand && w.get(x, y - 1, z) === AIR) this.push(x, y, z);
  }

  private push(x: number, y: number, z: number) {
    const k = key(x, y, z);
    if (this.queued.has(k) || this.queue.length >= SAND_FALL_CAP) return;
    this.queued.add(k);
    this.queue.push([x, y, z]);
  }

  /**
   * Moves up to `budget` sand blocks one cell down. In legacy worlds they wait for a body to leave; new sand
   * can cross and settle through it. A move that the world refuses leaves the original grain in place.
   */
  step(w: SandSpace, budget = SAND_FALL_BUDGET, blocked?: (x: number, y: number, z: number) => boolean, excavatesLandmarks = true, modern?: SandStep): number {
    let moved = 0;
    if (modern) this.untilFall -= modern.dt;
    const falling = !modern || this.untilFall <= 1e-8;
    // Keep fractional time at uneven frame rates. Under a long frame skip old
    // beats rather than spending another mutation budget during this update.
    if (modern && falling) this.untilFall = SAND_FALL_INTERVAL - (Math.max(0, -this.untilFall) % SAND_FALL_INTERVAL);
    for (let n = 0; n < 8 && this.restoredAt < this.restored.length && this.queue.length < SAND_FALL_CAP; n++) {
      const { chunk: [cx, cy, cz], li, m } = this.restored[this.restoredAt++];
      if (m !== AIR && (!modern || m !== MAT.sand)) continue; // only the missing support, or v52 airborne sand
      const x = cx * 16 + (li & 15), y = cy * 16 + ((li >> 4) & 15), z = cz * 16 + (li >> 8);
      this.changed(w, x, y, z, !!modern);
    }
    if (this.restored.length && this.restoredAt === this.restored.length) this.wakeRestored([]);
    // the breaks first, oldest first: each one is a write of the step's budget
    let r = 0;
    const breakBudget = excavatesLandmarks && this.queue.length && budget > 1 ? Math.ceil(budget / 2) : budget;
    for (; r < this.removals.length && (!excavatesLandmarks || r < 2 * budget) && moved < breakBudget; r++) {
      const [x, y, z] = this.removals[r];
      this.removing.delete(key(x, y, z));
      const material = w.get(x, y, z);
      // Ignore mining hardness, but never destroy a reward. World.set enforces the lower world boundary.
      if ((excavatesLandmarks ? material === AIR || material === MAT.chest || material === MAT.chestopen : material !== MAT.sand) || blocked?.(x, y, z)) continue;
      w.set(x, y, z, AIR);
      if (w.get(x, y, z) !== AIR) continue;
      if (w.get(x, y + 1, z) === MAT.sand) this.push(x, y + 1, z);
      moved++;
      modern?.excavated(x, y, z, material);
    }
    this.removals = this.removals.slice(r);
    if (!falling) { this.lastMoved = moved; return moved; }
    const work = this.queue;
    this.queue = [];
    this.queued.clear();
    // A stale slot can be filled from above earlier in this same work list.
    // Such an arriving grain already has a slot in the next support tick.
    const arrivals = modern ? new Set<string>() : null;
    let i = 0;
    for (; i < work.length && (!excavatesLandmarks || i < 2 * budget) && moved < budget; i++) {
      const [x, y, z] = work[i];
      if (arrivals?.has(key(x, y, z)) || w.get(x, y, z) !== MAT.sand || w.get(x, y - 1, z) !== AIR) continue;
      const supported = w.get(x, y - 2, z) !== AIR;
      if ((!modern || modern.keepPlayerGap) && blocked?.(x, y - 1, z)) { this.push(x, y, z); continue; }
      w.set(x, y - 1, z, MAT.sand);
      if (w.get(x, y - 1, z) !== MAT.sand) continue;
      // the vacated cell wakes the sand above it through the world's change callback (or here, without one)
      w.set(x, y, z, AIR);
      arrivals?.add(key(x, y - 1, z));
      this.push(x, y - 1, z);
      if (w.get(x, y + 1, z) === MAT.sand) this.push(x, y + 1, z);
      moved++;
      if (supported) modern?.settled(x, y - 1, z);
    }
    for (; i < work.length; i++) this.push(...work[i]);
    this.lastMoved = moved;
    return moved;
  }
}
