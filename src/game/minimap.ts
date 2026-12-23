// The minimap's pure parts (docs/design/built/feel/HUD.md "The minimap", issue #302): where the player's arrow sits
// on the map, and which dug columns of a floor are drawn as tunnels. The HUD draws; this file decides.
//
// Scale: one map cell per room cell of the floor grid (14 × 9 px and a 2 px gap for a 15 × 9 block pitch), so one
// block is about one map pixel. Rooms stay one cell each (DECISIONS §10.2: the map tells how many rooms and how they
// join, never their size or shape); the tunnels are a second layer drawn only where the player has dug.

import type { PalToken } from '../content/palette';
import { BAND, cellOf, floorY, inRoomSpace, MARGIN, PITCH_X, PITCH_Z, type RoomInfo } from '../world/floor';

/** The map's cell, in canvas pixels. */
export const MAP_CELL = { w: 14, h: 9, gap: 2 } as const;

/**
 * The rock border drawn around the room grid, in canvas pixels per side (x, z): the floor's solid margin (MARGIN + 1
 * blocks around the grid) at the map's scale, so a tunnel dug there and the arrow of a body in it stay on the canvas
 * instead of being cut off at its edge (issue #305).
 */
export const MAP_PAD: readonly [number, number] = [
  Math.ceil((MARGIN + 1) * (MAP_CELL.w + MAP_CELL.gap) / PITCH_X),
  Math.ceil((MARGIN + 1) * (MAP_CELL.h + MAP_CELL.gap) / PITCH_Z),
];

/**
 * The map's canvas is drawn at a whole multiple of its logical size, so it stays sharp when the page shows it larger
 * (issue #872). The factor is the shown width in CSS pixels times the screen's pixel ratio, over the logical width,
 * rounded up (so the browser only ever shrinks the canvas a little), at least 1 and at most MAP_MAX_SCALE. A map not
 * shown (width 0) gets 1.
 */
export const MAP_MAX_SCALE = 4;
export function mapBackingScale(shownPx: number, logicalPx: number, dpr: number, max = MAP_MAX_SCALE): number {
  if (!(shownPx > 0) || !(logicalPx > 0)) return 1;
  const want = Math.ceil(shownPx * dpr / logicalPx - 1e-6);
  return Math.max(1, Math.min(max, want));
}

/** A dug hole is drawn on the map once it is more than 2 blocks tall (owner, issue #302). */
export const TUNNEL_MIN_HEIGHT = 3;

/** The map's background: the slate panel the canvas sits on (`--ui-panel`, index.html `.slate`). */
export const MAP_BG: PalToken = 'ink.panel';

/**
 * The dug tunnels (DECISIONS §10.2, issue #305): `bone.dim`, fully opaque, at least TUNNEL_MIN_PX on a side, so the
 * trail is clearly lighter than the map's background (the first trail, `bone.faded` at α 0.6 and one pixel wide, was
 * not seen in play).
 */
export const TUNNEL_TONE: PalToken = 'bone.dim';
export const TUNNEL_MIN_PX = 2;

/** The arrow's light border, drawn under its fill, so the marker reads on the dark map and on any cell (issue #305). */
export const ARROW_BORDER: PalToken = 'bone.paper';
export const ARROW_BORDER_PX = 2;

/**
 * The arrow's fill: `ink.void` on the current room's `bone.paper` cell (as built, owner 2026-10-27), the player's
 * `light.gold` anywhere else (rock, a doorway, a tunnel), where it sits on the dark background (issue #305).
 */
export function arrowFill(inRoom: boolean): PalToken {
  return inRoom ? 'ink.void' : 'light.gold';
}

/**
 * The surface (owner, 2026-11-28): the map is a window that travels with the player. The window is the grid's own size
 * (the rooms as they are), it moves only when the player comes within FOLLOW_MARGIN of its edge, so the player keeps
 * room ahead and the map holds still while he stands. The rooms left behind are cut off at the window's edge.
 */
export const FOLLOW_MARGIN = 0.25;
/** The compass strip round the window on the surface: N, S, E, W are drawn in it (`map.north`…, see i18n). */
export const COMPASS_PX = 10;
export const COMPASS_FONT_PX = 9;
export const COMPASS_TONE: PalToken = 'bone.dim';

/** The top-left corner of the window, in map pixels (the same space as `mapPx`). */
export interface MapView { x: number; y: number }

/** The size of a floor's grid in map pixels, without its rock border: the window the surface shows. */
export function gridPx(plan: { w: number; h: number }): [number, number] {
  const { w, h, gap } = MAP_CELL;
  return [plan.w * (w + gap) + gap, plan.h * (h + gap) + gap];
}

/**
 * Where the window sits after this frame. Its first placement centres the target. Inside the window the target keeps
 * FOLLOW_MARGIN × size clear of both edges, and the window moves only to keep that. A target outside the window (a
 * teleport, a fall, a lift) is centred again rather than dragged in from the edge.
 */
export function followView(view: MapView | null, target: readonly [number, number], size: readonly [number, number], margin = FOLLOW_MARGIN): MapView {
  const axis = (v: number | null, t: number, s: number): number => {
    if (v === null || t < v || t > v + s) return t - s / 2;
    const m = s * margin;
    if (t - v < m) return t - m;
    if (t - v > s - m) return t - (s - m);
    return v;
  };
  return { x: axis(view?.x ?? null, target[0], size[0]), y: axis(view?.y ?? null, target[1], size[1]) };
}

/**
 * The arrow's three corners in canvas pixels, the tip first. Yaw 0 looks at the top of the map (north, -z); a quarter
 * turn to the left (yaw π/2) looks at the left edge (west, -x), as Player.forward does.
 */
export function arrowPoints(cx: number, cy: number, yaw: number): [number, number][] {
  const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
  return [
    [cx + dx * 4.5, cy + dz * 4.5],
    [cx - dx * 2.5 + dz * 3, cy - dz * 2.5 - dx * 3],
    [cx - dx * 2.5 - dz * 3, cy - dz * 2.5 + dx * 3],
  ];
}

/** The canvas rectangle of a tunnel tile (world column x, z): its block's pixels, grown to TUNNEL_MIN_PX. */
export function tunnelRect(plan: { ox: number; oz: number }, x: number, z: number): [number, number, number, number] {
  const [ax, az] = mapPx(...gridPoint(plan, x, z)), [bx, bz] = mapPx(...gridPoint(plan, x + 1, z + 1));
  const x0 = Math.round(ax), z0 = Math.round(az);
  return [x0, z0, Math.max(TUNNEL_MIN_PX, Math.round(bx) - x0), Math.max(TUNNEL_MIN_PX, Math.round(bz) - z0)];
}

/** The floor as the minimap reads it. */
export interface MapFloor {
  plan: { w: number; h: number; ox: number; oz: number };
  space: ArrayLike<number>;
  rooms: readonly Pick<RoomInfo, 'id' | 'gx' | 'gz' | 'x0' | 'z0' | 'y0' | 'w' | 'd' | 'height' | 'open'>[];
}

/** Where the player is on the map: in a room (its id, the arrow on its cell) or between rooms (-1). */
export interface MapPlace {
  room: number;
  /** Map position in grid cells (0 is the west edge of cell 0); a room's cell centre is gx + 0.5. */
  u: number;
  v: number;
}

/** The grid position of a world point, continuous: the cell's west edge is a whole number. */
export function gridPoint(plan: { ox: number; oz: number }, x: number, z: number): [number, number] {
  return [(x - MARGIN - 1) / PITCH_X - plan.ox, (z - MARGIN - 1) / PITCH_Z - plan.oz];
}

/**
 * Where the arrow goes. Inside a room's open space it sits on the room's own cell, as it always has (a big room is
 * still one cell). Anywhere else on the floor (a wall, a doorway, rock, a dug tunnel) it follows the body, so the
 * player is always on the map.
 */
export function mapPlace(floor: MapFloor, x: number, y: number, z: number): MapPlace {
  const [gx, gz] = cellOf(floor.plan, x, z);
  if (gx >= 0 && gz >= 0 && gx < floor.plan.w && gz < floor.plan.h) {
    const i = floor.space[gx + gz * floor.plan.w];
    const r = i >= 0 ? floor.rooms[i] : undefined;
    // pools sink up to 2 blocks under the floor and still belong to the room
    if (r && inRoomSpace(r as RoomInfo, x, z) && y >= r.y0 - 3 && y < r.y0 + r.height) return { room: r.id, u: r.gx + 0.5, v: r.gz + 0.5 };
  }
  const [u, v] = gridPoint(floor.plan, x, z);
  return { room: -1, u, v };
}

/** Canvas pixel of a grid position: a cell's centre lands where the room's cell is drawn. */
export function mapPx(u: number, v: number): [number, number] {
  const { w, h, gap } = MAP_CELL;
  return [gap / 2 + u * (w + gap), gap / 2 + v * (h + gap)];
}

/** The lowest and highest block of floor k's band (bandOf gives k for every height in it). */
export function bandRange(k: number): [number, number] {
  const lo = floorY(k) - 2;
  return [lo, lo + BAND - 1];
}

const colKey = (x: number, z: number) => x * 4096 + z;

/**
 * Every block broken in the dungeon this run, by column. A column is a tunnel tile of a floor when it holds a run of
 * at least TUNNEL_MIN_HEIGHT dug blocks, one above the other and still open, that reaches into that floor's band.
 * `version` changes on every dig, so the HUD knows when to look again.
 */
export class TunnelLog {
  private cols = new Map<number, Set<number>>();
  version = 0;

  dig(x: number, y: number, z: number) {
    const k = colKey(x, z);
    let ys = this.cols.get(k);
    if (!ys) this.cols.set(k, ys = new Set());
    if (ys.has(y)) return;
    ys.add(y);
    this.version++;
  }

  clear() {
    this.cols.clear();
    this.version++;
  }

  /** The dug cells as a run save keeps them (RUN-SAVE §6.2): each column's key and its rows, in insertion order. */
  exportCols(): [number, number[]][] {
    return [...this.cols].map(([k, ys]) => [k, [...ys]]);
  }

  /** The dug cells back from a run save, replacing these. */
  importCols(cols: readonly (readonly [number, readonly number[]])[]) {
    this.cols = new Map(cols.map(([k, ys]) => [k, new Set(ys)]));
    this.version++;
  }

  /** The tunnel tiles of the band [y0, y1], as world (x, z) columns. `open` says whether a block is still air. */
  tiles(y0: number, y1: number, open: (x: number, y: number, z: number) => boolean, min = TUNNEL_MIN_HEIGHT): [number, number][] {
    const out: [number, number][] = [];
    for (const [k, ys] of this.cols) {
      if (ys.size < min) continue;
      const x = Math.floor(k / 4096), z = k % 4096;
      const sorted = [...ys].filter(y => open(x, y, z)).sort((a, b) => a - b);
      let start = 0;
      for (let i = 1; i <= sorted.length; i++) {
        if (i < sorted.length && sorted[i] === sorted[i - 1] + 1) continue;
        const lo = sorted[start], hi = sorted[i - 1];
        if (hi - lo + 1 >= min && hi >= y0 && lo <= y1) { out.push([x, z]); break; }
        start = i;
      }
    }
    return out;
  }
}

/** The floor as Prescience reads it: its rooms and where its practices lie. */
export interface PrescientFloor {
  rooms: readonly Pick<RoomInfo, 'id'>[];
  pedestals: readonly { room: number; item: string | null; boss: boolean }[];
  chests: readonly { room: number; item: string | null }[];
  practices?: readonly { room: number }[];
  altar?: { room: number } | null;
}

/**
 * The rooms the minimap draws (issue #354): the visited ones and their neighbours, or, with Prescience, every room of
 * the floor from the start, the vaults behind their hard walls included. `links(id)` gives a room's neighbours.
 */
export function knownRooms(floor: PrescientFloor, visited: ReadonlySet<number>, prescient: boolean, links: (id: number) => readonly number[]): Set<number> {
  const known = new Set<number>();
  for (const r of floor.rooms) {
    if (prescient) { known.add(r.id); continue; }
    if (!visited.has(r.id)) continue;
    known.add(r.id);
    for (const i of links(r.id)) known.add(i);
  }
  return known;
}

/** Kali reveals room outlines only. Special-room glyphs remain hidden until visited, unless Prescience is active. */
export function mapSpecialMarkVisible(prescient: boolean, kali: boolean, visited: boolean): boolean {
  return !kali || prescient || visited;
}

/** With Prescience, the rooms that hold a practice: on a pedestal (a boss's too), shut in a chest, or laid by the Roots. */
export function practiceRooms(floor: PrescientFloor): Set<number> {
  const out = new Set<number>();
  for (const p of floor.pedestals) if (p.item !== null || p.boss) out.add(p.room);
  for (const c of floor.chests) if (c.item !== null) out.add(c.room);
  for (const p of floor.practices ?? []) out.add(p.room);
  if (floor.altar) out.add(floor.altar.room);
  return out;
}

/** The practice mark: a 2 × 2 dot in the top right corner of the room's cell, in the practice's gold. */
export const PRACTICE_MARK: PalToken = 'light.gold';
