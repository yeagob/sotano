// Where a room's visual dressing goes: a wall fire lamp, dirt along its wall-floor joins and cave moss in the corners of
// damp rooms (docs/art/DECISIONS.md §15, issue #502). Pure: no three.js, no randomness from the run's streams. Every
// choice is a hash of the room's id and its tile, read from the world as it was carved, so the same seed always dresses
// the same room the same way and nothing here changes what the world is (no blocks, no collision, no pins).

import type { Mount } from './panel-layout';
import { EL_NONE, EL_WATER, elemKind } from '../content/elements';

/** The room's wall the lamp or a strip stands against. `x-`: the wall is west of the tile, and so on. */
export type WallSide = 'x-' | 'x+' | 'z-' | 'z+';

/** The room fields the planner reads (a `Room` of world/floor.ts has them all). */
export interface DressingRoom {
  readonly id: number;
  readonly x0: number; readonly y0: number; readonly z0: number;
  readonly w: number; readonly d: number; readonly height: number;
  readonly open: Uint8Array;
}

/** What the planner asks of the world: solid blocks and element bytes, by world coordinates. */
export interface DressingWorld {
  solid(x: number, y: number, z: number): boolean;
  elemAt(x: number, y: number, z: number): number;
}

/** A lamp on a wall: its inward tile (x, z), the floor row `y0` of that tile, and the wall it is mounted on. */
export interface LampPlace { readonly x: number; readonly y: number; readonly z: number; readonly side: WallSide }

/** The entire projecting fixture, including soot and a clear border of reading space beside a wall panel. */
export function clearsWallPanels(lamp: LampPlace, panels: readonly Mount[]): boolean {
  const x = lamp.x + (lamp.side === 'x-' ? 0.25 : lamp.side === 'x+' ? 0.75 : 0.5);
  const z = lamp.z + (lamp.side === 'z-' ? 0.25 : lamp.side === 'z+' ? 0.75 : 0.5);
  return panels.every(panel => {
    const dx = x - panel.x, dz = z - panel.z;
    const across = dx * Math.cos(panel.rotY) - dz * Math.sin(panel.rotY);
    const depth = dx * Math.sin(panel.rotY) + dz * Math.cos(panel.rotY);
    return Math.abs(depth) > 0.8 || Math.abs(across) > panel.w / 2 + 0.6 ||
      lamp.y + 1.5 < panel.y - panel.h / 2 || lamp.y - 0.55 > panel.y + panel.h / 2;
  });
}

/** A floor tile with the walls it stands against (sides), dressed with dirt along those joins or moss in a corner. */
export interface TilePlace { readonly x: number; readonly y: number; readonly z: number; readonly sides: readonly WallSide[] }

export interface RoomDressingPlan {
  readonly room: number;
  /** A damp room holds water somewhere in it: it gets moss in its corners and no lamp. */
  readonly damp: boolean;
  readonly lamp?: LampPlace;
  readonly dirt: readonly TilePlace[];
  readonly moss: readonly TilePlace[];
}

/** Interior row (above the floor row) where the lamp's bracket sits: above a standing head, under the ceiling. */
export const LAMP_ROW = 3;
/** Top of the soot above the lamp, in blocks above the lamp's row: stays inside that row, never into the next one. */
export const SOOT_TOP = 0.875;
/** Share of dry rooms that carry a lamp at all (the rest keep only their dirt, so neighbours do not match). */
export const LAMP_CHANCE = 0.7;
/** Share of wall-floor join tiles that take a dirt strip. */
export const DIRT_CHANCE = 0.4;

/** A deterministic [0, 1) from integers (a 32-bit mix). Never the run's RNG: dressing must not move any stream. */
export function unit(...parts: number[]): number {
  let h = 0x9e3779b1;
  for (const p of parts) { h = Math.imul(h ^ (p | 0), 0x85ebca6b); h ^= h >>> 13; }
  h = Math.imul(h ^ (h >>> 16), 0xc2b2ae35);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** The flame's wobble, in [-1, 1]: three sines of 0.5 Hz and under, so nothing flickers faster than 3 Hz (the 3 Hz rule). */
export function flicker(t: number): number {
  const v = 0.55 * Math.sin(2 * Math.PI * t / 1.9) + 0.3 * Math.sin(2 * Math.PI * t / 1.13 + 1.3) + 0.15 * Math.sin(2 * Math.PI * t / 0.71 + 0.4);
  return Math.max(-1, Math.min(1, v));
}

/**
 * The wall sides a tile at (c, r) of a room stands against. A side counts only where the wall is solid at the floor row
 * and both of its neighbours along the wall are solid too: a doorway's opening (air in the wall) and the tiles beside it
 * get no dirt or moss, so nothing lies in a doorway's way or at its frame.
 */
function wallSides(room: DressingRoom, w: DressingWorld, c: number, r: number): WallSide[] {
  const { x0, y0, z0 } = room;
  const x = x0 + c, z = z0 + r, out: WallSide[] = [];
  const solidRun = (x: number, z: number, along: 'x' | 'z') =>
    along === 'x' ? w.solid(x, y0, z) && w.solid(x, y0, z - 1) && w.solid(x, y0, z + 1)
      : w.solid(x, y0, z) && w.solid(x - 1, y0, z) && w.solid(x + 1, y0, z);
  if (solidRun(x - 1, z, 'x')) out.push('x-');
  if (solidRun(x + 1, z, 'x')) out.push('x+');
  if (solidRun(x, z - 1, 'z')) out.push('z-');
  if (solidRun(x, z + 1, 'z')) out.push('z+');
  return out;
}

/**
 * Whether a tile at the floor row is plain air the dressing may sit on: no block, no water or lava, and ground under it
 * (a pit's edge or a hole is not a floor to lie on).
 */
function plainFloor(w: DressingWorld, x: number, y: number, z: number): boolean {
  if (w.solid(x, y, z) || !w.solid(x, y - 1, z)) return false;
  return elemKind(w.elemAt(x, y, z)) === EL_NONE;
}

/**
 * The wall the lamp can hang on: a middle tile of a wall, open in front, with solid wall behind it on the bracket's row and
 * the two rows below (a doorway is air there, so no lamp sits over one or beside one).
 */
function lampSpots(room: DressingRoom, w: DressingWorld): LampPlace[] {
  const { x0, y0, z0, w: W, d: D } = room;
  const out: LampPlace[] = [];
  const row = y0 + LAMP_ROW;
  const wallBehind = (x: number, z: number) => {
    for (let h = 1; h <= LAMP_ROW; h++) if (!w.solid(x, y0 + h, z)) return false;
    return true;
  };
  const open = (c: number, r: number) => room.open[c + r * W] === 1;
  // west and east walls: tiles down the room's rows, middle third only
  for (let r = 2; r <= D - 3; r++) {
    if (open(0, r) && wallBehind(x0 - 1, z0 + r) && !w.solid(x0, row, z0 + r) && [r - 1, r, r + 1].every(j => wallBehind(x0 - 1, z0 + j)))
      out.push({ x: x0, y: row, z: z0 + r, side: 'x-' });
    if (open(W - 1, r) && wallBehind(x0 + W, z0 + r) && !w.solid(x0 + W - 1, row, z0 + r) && [r - 1, r, r + 1].every(j => wallBehind(x0 + W, z0 + j)))
      out.push({ x: x0 + W - 1, y: row, z: z0 + r, side: 'x+' });
  }
  // north and south walls: tiles along the columns, middle part only
  for (let c = 2; c <= W - 3; c++) {
    if (open(c, 0) && wallBehind(x0 + c, z0 - 1) && !w.solid(x0 + c, row, z0) && [c - 1, c, c + 1].every(j => wallBehind(x0 + j, z0 - 1)))
      out.push({ x: x0 + c, y: row, z: z0, side: 'z-' });
    if (open(c, D - 1) && wallBehind(x0 + c, z0 + D) && !w.solid(x0 + c, row, z0 + D - 1) && [c - 1, c, c + 1].every(j => wallBehind(x0 + j, z0 + D)))
      out.push({ x: x0 + c, y: row, z: z0 + D - 1, side: 'z+' });
  }
  return out;
}

/** The room's dressing: damp or dry, its lamp (dry rooms only), dirt on joins and moss in corners (damp rooms only). */
export function planRoomDressing(room: DressingRoom, w: DressingWorld, panels: readonly Mount[] = []): RoomDressingPlan {
  const { id, x0, y0, z0, w: W, d: D, height } = room;
  // water in the room, in its pits too (a pit lies two rows under the floor at most: DECISIONS, MAX_PIT)
  let damp = false;
  for (let r = 0; r < D && !damp; r++) for (let c = 0; c < W && !damp; c++) for (let h = -2; h < height && !damp; h++) {
    if (room.open[c + r * W] !== 1) continue;
    if (elemKind(w.elemAt(x0 + c, y0 + h, z0 + r)) === EL_WATER) damp = true;
  }

  let lamp: LampPlace | undefined;
  // the lamp's row is not the top row, so its soot stays under the ceiling's row
  if (!damp && height >= LAMP_ROW + 2 && unit(id, 1) < LAMP_CHANCE) {
    const spots = lampSpots(room, w).filter(lamp => clearsWallPanels(lamp, panels));
    if (spots.length) lamp = spots[Math.floor(unit(id, 2) * spots.length)];
  }

  const dirt: TilePlace[] = [];
  const moss: TilePlace[] = [];
  for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) {
    if (room.open[c + r * W] !== 1) continue;
    const x = x0 + c, z = z0 + r;
    if (!plainFloor(w, x, y0, z)) continue;
    const sides = wallSides(room, w, c, r);
    if (!sides.length) continue;
    const corner = (c === 0 || c === W - 1) && (r === 0 || r === D - 1);
    if (damp && corner) {
      moss.push({ x, y: y0, z, sides });
    } else if (unit(id, x, z, 5) < DIRT_CHANCE) {
      dirt.push({ x, y: y0, z, sides });
    }
  }
  return { room: id, damp, lamp, dirt, moss };
}

/** The tile's inward offset for a side: where a strip against that wall begins and ends inside its tile. */
export function sideSpan(side: WallSide, depth: number): { x0: number; x1: number; z0: number; z1: number } {
  switch (side) {
    case 'x-': return { x0: 0, x1: depth, z0: 0, z1: 1 };
    case 'x+': return { x0: 1 - depth, x1: 1, z0: 0, z1: 1 };
    case 'z-': return { x0: 0, x1: 1, z0: 0, z1: depth };
    case 'z+': return { x0: 0, x1: 1, z0: 1 - depth, z1: 1 };
  }
}
