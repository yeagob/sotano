import { supportedAt } from '../entities/stance';
import { boxHits, horizontalSweepHits, type Body } from '../physics/voxel-collide';

/** The deepest a body may reach into the target cell and still be nudged out (blocks). */
export const PLACE_NUDGE_MAX = 0.25;

/** How far past the overlap the nudge goes, so the body ends just clear of the cell. */
export const PLACE_NUDGE_CLEAR = 0.01;

export interface BodyBox { x: number; y: number; z: number; hw: number; h: number }

export interface CellOverlap {
  /** How far the body reaches into the cell, horizontally (blocks). */
  depth: number;
  /** The horizontal axis to nudge along: 0 is x, 2 is z. */
  axis: 0 | 2;
  /** The direction that takes the body out of the cell: +1 or -1. */
  dir: 1 | -1;
}

/**
 * How far a body reaches into the cell at (cx, cy, cz), and along which horizontal axis it is
 * cheapest to get out. null when the body and the cell don't overlap.
 */
/**
 * Whether any living body of `others` (projections, allies, creatures, presences: never the player,
 * who is nudged instead) reaches into the cell. Like Minecraft, a block is never set on a creature:
 * set on a projection, it would bury it and its room could never clear (issue #301).
 */
export function cellTaken(others: Iterable<{ alive: boolean; body: BodyBox }>, cx: number, cy: number, cz: number): boolean {
  for (const a of others) if (a.alive && cellOverlap(a.body, cx, cy, cz)) return true;
  return false;
}

export function cellOverlap(b: BodyBox, cx: number, cy: number, cz: number): CellOverlap | null {
  const oy = Math.min(b.y + b.h, cy + 1) - Math.max(b.y, cy);
  const ox = Math.min(b.x + b.hw, cx + 1) - Math.max(b.x - b.hw, cx);
  const oz = Math.min(b.z + b.hw, cz + 1) - Math.max(b.z - b.hw, cz);
  if (oy <= 0 || ox <= 0 || oz <= 0) return null;
  if (ox <= oz) return { depth: ox, axis: 0, dir: b.x > cx + 0.5 ? 1 : -1 };
  return { depth: oz, axis: 2, dir: b.z > cz + 0.5 ? 1 : -1 };
}

export interface PlacementShift { x: number; y: number; z: number; eased: boolean }

export function placementShift(
  solid: (x: number, y: number, z: number) => boolean, safe: (x: number, y: number, z: number) => boolean,
  b: Body, cx: number, cy: number, cz: number, back: { x: number; z: number }, step = true,
): PlacementShift | null {
  const over = cellOverlap(b, cx, cy, cz);
  if (!over) return { x: 0, y: 0, z: 0, eased: false };
  if (over.depth <= PLACE_NUDGE_MAX) {
    const push = over.dir * (over.depth + PLACE_NUDGE_CLEAR);
    const x = over.axis === 0 ? push : 0, z = over.axis === 2 ? push : 0;
    if (!boxHits(solid, b.x + x, b.y, b.z + z, b.hw, b.h)) return { x, y: 0, z, eased: false };
  }
  if (!step) return null;
  const feet = Math.floor(b.y + 1e-4) === cy, rise = cy + 1 - b.y;
  if (feet && !boxHits(solid, b.x, b.y, b.z, b.hw, rise + b.h) && safe(b.x, cy + 1, b.z)) return { x: 0, y: rise, z: 0, eased: true };
  const out = b.hw + PLACE_NUDGE_CLEAR;
  const ways = [
    { x: cx - out - b.x, z: 0, dot: -back.x }, { x: cx + 1 + out - b.x, z: 0, dot: back.x },
    { x: 0, z: cz - out - b.z, dot: -back.z }, { x: 0, z: cz + 1 + out - b.z, dot: back.z },
  ].filter(w => w.dot > -1e-6).sort((p, q) => q.dot - p.dot);
  for (const w of ways) {
    const x = b.x + w.x, z = b.z + w.z;
    if (horizontalSweepHits(solid, b, x, b.y, z) || !safe(x, b.y, z)) continue;
    if (b.onGround && !supportedAt(solid, b, x, z)) continue;
    return { x: w.x, y: 0, z: w.z, eased: feet };
  }
  return null;
}
