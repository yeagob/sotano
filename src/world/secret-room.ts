// The Cartographer's secret room (issue #414; docs/design/built/levels/secret-rooms/CARTOGRAPHER-ROOM.md). It exists
// in every run whose Cartographer waits on a floor: a sealed chamber in one empty cell of that floor's grid, drawn from
// its own fork, found by digging. Its walls are ordinary blocks; inside, a stone frame stands open (the portal).
//
// The seed rule (owner, 2026-11-28): every other block of every floor stays as it was. The room is carved last, inside
// its cell's interior only (13 × 7 at the cell's origin, the band's rows), where no room, shell, door or lava ever reaches:
// an empty cell is rock, shells stay in the two-block gap between cells, and the lava under a floor lies five and four
// rows below it. It draws from `fork('floor', k, 'cartographer-room')`, which no other decision reads.

import { AIR, MAT } from '../content/materials';
import { level } from '../content/levels';
import { ROOM_D, ROOM_W } from '../content/rooms';
import type { RunRandom } from '../core/rng';
import type { FloorPlan } from './floorplan';
import type { VoxelWorld } from './world';

/** The chamber's interior: one block of wall inside the cell's 13 × 7 on every side, six blocks high. */
export const SECRET_W = ROOM_W - 2;
export const SECRET_D = ROOM_D - 2;
export const SECRET_H = 6;
/** The stone frame: four wide and five high, its opening two by three, standing across the chamber's middle (along x). */
export const PORTAL_W = 4;
export const PORTAL_H = 5;

export interface SecretRoom {
  floor: number;
  /** Its grid cell: an empty cell of the floor's plan, not allotted to any room. */
  gx: number; gz: number;
  /** Interior corner (inclusive) and size, in world blocks. */
  x0: number; y0: number; z0: number;
  w: number; d: number; h: number;
  /** The frame's opening: its lower west corner (two wide in x, three high), on the row z. */
  portal: { x: number; y: number; z: number };
}

/** The cells a secret room may take on a floor: empty in the plan and given to no room (`space` is -1). */
export function secretCells(plan: FloorPlan, space: Int16Array): [number, number][] {
  const out: [number, number][] = [];
  for (let gz = 0; gz < plan.h; gz++) for (let gx = 0; gx < plan.w; gx++) {
    const i = gx + gz * plan.w;
    if (plan.grid[i] === -1 && space[i] === -1) out.push([gx, gz]);
  }
  return out;
}

/** Which empty cell holds the room on floor k, from its own fork; null when the floor has no empty cell. */
export function pickSecretCell(rr: RunRandom, k: number, plan: FloorPlan, space: Int16Array): [number, number] | null {
  const cells = secretCells(plan, space);
  if (!cells.length) return null;
  return rr.fork('floor', k, 'cartographer-room').pick(cells);
}

/**
 * Carves the chamber into the cell whose interior starts at (hx, hz) on the floor whose first air row is y0: walls of the
 * floor's wall, a floor of its floor, air inside, and the stone frame in the middle. Writes only inside the cell's
 * interior columns, from y0 − 1 to y0 + SECRET_H.
 */
export function carveSecretRoom(w: VoxelWorld, k: number, gx: number, gz: number, hx: number, hz: number, y0: number): SecretRoom {
  const pal = level(k).palette;
  const wall = MAT[pal.wall], floor = MAT[pal.floor], frame = MAT[pal.trim];
  const x0 = hx + 1, z0 = hz + 1;
  for (let z = hz; z < hz + ROOM_D; z++) for (let x = hx; x < hx + ROOM_W; x++) for (let y = y0 - 1; y <= y0 + SECRET_H; y++) {
    const inside = x >= x0 && x < x0 + SECRET_W && z >= z0 && z < z0 + SECRET_D && y >= y0 && y < y0 + SECRET_H;
    const i = w.idx(x, y, z);
    w.data[i] = inside ? AIR : y === y0 - 1 ? floor : wall;
    w.elem[i] = 0;
  }
  // the frame: across the middle of the chamber, its opening two wide and three high
  const px = x0 + ((SECRET_W - PORTAL_W) >> 1), pz = z0 + (SECRET_D >> 1);
  for (let dx = 0; dx < PORTAL_W; dx++) for (let dy = 0; dy < PORTAL_H; dy++) {
    const edge = dx === 0 || dx === PORTAL_W - 1 || dy === 0 || dy === PORTAL_H - 1;
    if (edge) w.data[w.idx(px + dx, y0 + dy, pz)] = frame;
  }
  for (let x = hx; x < hx + ROOM_W; x += 8) for (let z = hz; z < hz + ROOM_D; z += 4) for (let y = y0 - 1; y <= y0 + SECRET_H; y += 4) {
    w.markDirty(x, y, z);
    w.markElemDirty(x, y, z);
  }
  w.markDirty(hx + ROOM_W - 1, y0 + SECRET_H, hz + ROOM_D - 1);
  return { floor: k, gx, gz, x0, y0, z0, w: SECRET_W, d: SECRET_D, h: SECRET_H, portal: { x: px + 1, y: y0 + 1, z: pz } };
}

/** Is (x, y, z) inside the chamber's air? */
export function inSecretRoom(s: SecretRoom, x: number, y: number, z: number): boolean {
  return x >= s.x0 && x < s.x0 + s.w && z >= s.z0 && z < s.z0 + s.d && y >= s.y0 && y < s.y0 + s.h;
}

/** The parts the Cartographer takes for its secret (issue #414): a thread, and a shell. */
export const CARTOGRAPHER_THREADS: ReadonlySet<string> = new Set(['resentment.flesh', 'paralysis.heart']);
export const CARTOGRAPHER_SHELLS: ReadonlySet<string> = new Set(['panic.flesh', 'avoidance.flesh', 'alarm.flesh', 'dread.flesh', 'avoidance.essence']);
export type SecretPiece = 'thread' | 'shell';

/** Which piece a part is for the Cartographer, if any. */
export function secretPieceOf(partId: string): SecretPiece | null {
  return CARTOGRAPHER_THREADS.has(partId) ? 'thread' : CARTOGRAPHER_SHELLS.has(partId) ? 'shell' : null;
}

/** Is a body standing at (x, y, z) (its feet) inside the frame's opening, the portal itself? */
export function inSecretPortal(s: SecretRoom, x: number, y: number, z: number): boolean {
  const p = s.portal;
  return x >= p.x && x < p.x + 2 && z >= p.z - 0.3 && z < p.z + 1.3 && y >= p.y - 0.5 && y < p.y + 3;
}
