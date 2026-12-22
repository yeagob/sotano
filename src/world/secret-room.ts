// The secret room (issue #414; docs/design/built/levels/SECRET-ROOM.md). It exists
// in every run whose Cartographer waits on a floor: a sealed chamber in one empty cell of that floor's grid, drawn from
// its own fork, found by digging. Its walls are ordinary blocks; inside, a stone frame stands open (the portal).
//
// The seed rule (owner, 2026-11-28): every other block of every floor stays as it was. The room is carved last, inside
// its cell's interior only (13 × 7 at the cell's origin, the band's rows), where no room, shell, door or lava ever reaches:
// an empty cell is rock, shells stay in the two-block gap between cells, and the lava under a floor lies five and four
// rows below it. It draws from `fork('floor', k, 'secret-room')`, which no other decision reads.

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
  return rr.fork('floor', k, 'secret-room').pick(cells);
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
    w.writeBlock(i, inside ? AIR : y === y0 - 1 ? floor : wall);
    w.elem[i] = 0;
  }
  // the frame: across the middle of the chamber, its opening two wide and three high
  const px = x0 + ((SECRET_W - PORTAL_W) >> 1), pz = z0 + (SECRET_D >> 1);
  for (let dx = 0; dx < PORTAL_W; dx++) for (let dy = 0; dy < PORTAL_H; dy++) {
    const edge = dx === 0 || dx === PORTAL_W - 1 || dy === 0 || dy === PORTAL_H - 1;
    if (edge) w.writeBlock(w.idx(px + dx, y0 + dy, pz), frame);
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

/** The parts the Cartographer takes for its secret (issue #414): one silk, and one shell (owner rulings, 2026-11-30 and
 *  2026-12-02). The silk is the long thread the tall Lectern leaves, its mind part (its icon is a quill trailing a long,
 *  winding line); it keeps its kind, mind, so it adds no drop roll and the Listener's heart rule never reads it. The
 *  Lectern walks every floor, so the silk can be found wherever the Cartographer waits. The shells are the six parts whose
 *  description says shell (in Spanish their names say "Caparazón"): Avoidance's (floors 1-2), Alarm's (3-6),
 *  Perfectionism's plate (3-6), Dread's hard ring (6-9) and Panic's cracked husk, which walks every floor, so every floor
 *  has a shell. Resentment's thread and Paralysis' thread were the first silk sources, and Panic's husk and Dread's ring
 *  the first shells; the second ruling (2026-11-30) kept only the three parts named "shell", which left floors 7-9 with
 *  none, so the third (2026-12-02) took back the husk and the ring and added the plate. Perfectionism's core (a figure
 *  under the shell) and the ring-only parts are not shells. The silk is never the Mender's Thread, which is an item. */
export const CARTOGRAPHER_SILKS: ReadonlySet<string> = new Set(['critic.mind']);
export const CARTOGRAPHER_SHELLS: ReadonlySet<string> = new Set([
  'avoidance.flesh', 'alarm.flesh', 'avoidance.essence', 'panic.flesh', 'dread.flesh', 'perfectionism.flesh',
]);
export type SecretPiece = 'silk' | 'shell';

/** Which piece a part is for the Cartographer, if any. */
export function secretPieceOf(partId: string): SecretPiece | null {
  return CARTOGRAPHER_SILKS.has(partId) ? 'silk' : CARTOGRAPHER_SHELLS.has(partId) ? 'shell' : null;
}

/** Where the chamber's practice lies (issue #595): on the floor, in front of the frame's opening, in the block the row in
 *  front of the portal's row. Nothing stands in the opening, and a body that steps back from it finds it at once. */
export function secretGiftSpot(s: SecretRoom): { x: number; y: number; z: number } {
  return { x: s.portal.x + 0.5, y: s.y0 + 0.45, z: s.portal.z - 0.5 };
}

/** Is a body standing at (x, y, z) (its feet) inside the frame's opening, the portal itself? */
export function inSecretPortal(s: SecretRoom, x: number, y: number, z: number): boolean {
  const p = s.portal;
  return x >= p.x && x < p.x + 2 && z >= p.z - 0.3 && z < p.z + 1.3 && y >= p.y - 0.5 && y < p.y + 3;
}
