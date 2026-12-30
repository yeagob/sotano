import type { RoomKey } from '../content/book';
import type { PalToken } from '../content/palette';
import type { WallSide } from './dressing-plan';
import { architecture, root } from './home-architecture';
import { NO_PIECES, type HomePieces, type Prop, type RoomKit } from './home-kit';
import {
  at, barrel, basin, bed, board, bookcase, books, bunting, candle, CLAY, cushion, drawing, DRAWINGS, fairyLights, FERN, hearth,
  HONEY, hungLantern, INDIGO, kite, lantern, larder, LINEN, loaf, mended, mushroomSeat, nightWindow, OAK, ovalRug, pack, paperStar, pegs, PLUM, potPlant, potRack, ROOT, roundDoor, rugTile, sack, shelf, starMap, stool, stove,
  stump, table, tinyBed, tinyHome, toolWall, toyBoat, washing, type Weave, type Wood,
} from './home-props';
import type { FloorMood } from './room-light';

export const HOME_MOOD: FloorMood = { ambient: 0.13, fire: 'light.gold', reach: 1.1, energy: 0.85 };

interface Look {
  readonly wood: Wood;
  readonly soft: Weave;
  readonly other: Weave;
  readonly leaf: Weave;
  readonly patch: readonly Weave[];
  readonly stone: readonly [PalToken, PalToken, PalToken];
  readonly metal: PalToken;
}

const L: Look = { wood: ROOT, soft: FERN, other: CLAY, leaf: FERN, patch: [FERN, LINEN, CLAY], stone: ['mat.oldbark.dark', 'mat.oldbark.base', 'mat.oldbark.hi'], metal: 'copper.base' };

export type HomeLevel = 'first' | 'full';

export interface HomeRoom { readonly key: RoomKey; readonly doors: Readonly<Partial<Record<'N' | 'S' | 'E' | 'W', number>>>; readonly level: HomeLevel; readonly kitchen?: boolean }

const DOOR_SIDES: readonly ['N' | 'S' | 'E' | 'W', WallSide, number][] = [['N', 'z-', 6.5], ['S', 'z+', 6.5], ['W', 'x-', 3.5], ['E', 'x+', 3.5]];

function rug(k: HomePieces, x0: number, z0: number, x1: number, z1: number, tone: (u: number, v: number) => PalToken | undefined) {
  for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) k.floor(x + 0.5, z + 0.5, 1, 1, rugTile(tone, x + 0.5 - 0.5, z + 0.5 - 0.5));
}

const sag = (x: number) => 0.1 + 0.55 * Math.abs(Math.sin(Math.PI * x / 3.25)) ** 1.5;

function canopy(k: RoomKit) {
  const bands = [INDIGO, PLUM, INDIGO, LINEN, INDIGO, PLUM, INDIGO];
  for (let c = 0; c < 13; c++) for (let r = 0; r < 7; r++) k.hang(c, r, p => {
    for (let i = 0; i < 4; i++) {
      const x = c + (i + 0.5) / 4, f = Math.abs(Math.sin(Math.PI * x / 3.25)), d = sag(x), top = Math.min(d, sag(x - 0.25), sag(x + 0.25));
      const b = bands[r]!, tok = r === 3 ? b.base : i % 2 ? b.base : b.hi;
      p(-0.5 + i / 4, -d - 0.04, -0.5, -0.25 + i / 4, -top, 0.5, tok);
      if (r % 2 && i === 1) p(-0.5 + i / 4 + 0.08, -d - 0.05, -0.06, -0.5 + i / 4 + 0.2, -d - 0.04, 0.06, b.thread);
      if (f < 0.13) p(-0.5 + i / 4, -0.1, -0.5, -0.25 + i / 4, 0, 0.5, HONEY.base);
    }
  });
  for (const side of ['x-', 'x+'] as const) k.wall(side, 3.5, 3.95, 6.6, 0.7, p => fairyLights(6.4, 0.24)(at(p, 0, 0.6, 0)));
  for (const [c, r, d] of [[3, 5, 0.75], [9, 1, 0.8]] as const) k.hang(c, r, paperStar(d, c % 2 ? 'bone.paper' : 'light.gold', c % 2 === 0), d + 0.4);
}

function shell(k: RoomKit, room: HomeRoom) {
  architecture(k, room.key);
  for (const [d, side, u] of DOOR_SIDES) if (room.doors[d] !== undefined) k.doorway(side, u, roundDoor(L.wood, L.metal));
  if (room.key === 'roots-crates') canopy(k);
  if (room.level === 'full') roots(k, room.key);
}

function roots(k: RoomKit, key: RoomKey) {
  switch (key) {
    case 'roots-hall':
      root(k, 11, [['x+', 6.75, 5, 0.5], ['x+', 6.6, 4.3, 0.42], ['x+', 0.9, 4.2, 0.24]], [['x+', 6.7, 4.4, 0.34], ['x+', 6.7, 1.7, 0.1]]);
      break;
    case 'roots-gift':
      root(k, 23, [['x-', 3.5, 6, 0.5], ['x-', 3.5, 5, 0.46], ['x-', 1.9, 3.7, 0.38], ['x-', 1.5, 2, 0.26], ['x-', 1.2, 0, 0.12]], [['x-', 3.5, 5, 0.46], ['x-', 5.1, 3.7, 0.38], ['x-', 5.5, 2, 0.26], ['x-', 5.8, 0, 0.12]]);
      break;
    case 'roots-door':
      root(k, 37, [['z-', 12.6, 7, 0.5], ['z-', 12.6, 2.6, 0.32], ['z-', 12.6, 0, 0.18]], [['x+', 0.2, 4.0, 0.34], ['x+', 2, 3.9, 0.12]]);
      break;
    case 'roots-pit':
      root(k, 53, [['z-', 12.65, 5, 0.5], ['z-', 12.65, 2.6, 0.32], ['z-', 12.65, 0, 0.2]]);
      break;
    case 'roots-seal':
      root(k, 71, [['x-', 6.75, 6, 0.5], ['x-', 6.6, 4, 0.38], ['x-', 0.8, 3.9, 0.22], ['x-', 0.6, 2.4, 0.1]], [['x-', 6.7, 4, 0.3], ['x-', 6.7, 1.2, 0.1]]);
      break;
  }
}

const bench: Prop = p => {
  board(p, -1.1, 0.36, 0.08, 1.1, 0.44, 0.46, OAK, 8);
  for (const x of [-0.95, 0.95]) p(x - 0.05, 0, 0.12, x + 0.05, 0.36, 0.42, OAK.dark);
  p(-1.0, 0.44, 0.1, -0.35, 0.52, 0.44, 'mat.leaf.base');
  books(p, 0.35, 0.95, 0.44, 0.14, 0.36, 8, 0.3);
};

export function dressHomeRoom(k: RoomKit, room: HomeRoom) {
  const w = L.wood, more: HomePieces = room.level === 'full' ? k : NO_PIECES;
  if (room.key === 'roots-hall' || room.key === 'roots-seal' || room.key === 'roots-bridge') more.wall('z-', 2, 0, 2.3, 0.88, tinyHome(ROOT, 1 + room.key.length));
  const round = (cx: number, cz: number, rx: number, rz: number) => ovalRug(cx, cz, rx, rz, [LINEN.base, L.soft.base, L.soft.base, L.other.base]);
  const seat = (c: Weave) => mushroomSeat(c === L.soft ? CLAY : FERN);
  const light = (c: number, r: number, drop: number, weight = 0.9) => { if (k.hang(c, r, hungLantern(drop, L.metal), drop + 0.4)) k.lamp(c, r, drop + 0.2, weight); };

  switch (room.key) {
    case 'roots-hall':
      rug(more, 3, 1, 10, 6, round(6.5, 3.5, 3, 2));
      k.wall('x+', 0.72, 0, 1.12, 1.16, stove);
      k.fire('x+', 0.8, 0.36, 0.66, 0.6, 0.9);
      k.floor(0.55, 0.85, 1, 1, seat(L.soft), 1);
      more.wall('x+', 6.24, 0, 1.4, 1.5, p => pegs(w, L.soft)(at(p, 0, 0, 0, 0.82)));
      more.wall('z-', 9.6, 0, 3, 1.2, p => { bookcase(2.9, 0.88, w, 31)(p); potPlant(L.leaf, 0.42)(at(p, 1.15, 0.88, 0.17)); });
      k.floor(4.4, 6.5, 0.6, 0.6, stump());
      light(2, 3, 0.55);
      light(10, 3, 0.55);
      break;
    case 'roots-gift':
      rug(more, 2, 1, 11, 6, round(6.5, 3.5, 3.6, 2.4));
      if (k.wall('x-', 3.5, 0, 2.3, 2.95, hearth(L.stone, w))) k.fire('x-', 3.5, 0.24, 0.24, 0.92, 1.5);
      k.wall('x-', 3.5, 2.95, 1.4, k.ceilingOf(0, 3) - 2.95, chimney(k.ceilingOf(0, 3) - 2.95));
      for (const [x, z] of [[4, 2], [8, 2], [4, 4], [8, 4]] as const) k.floor(x + 0.5, z + 0.5, 0.9, 0.9, cushion((x + z) % 4 ? L.soft : L.other), 0, 1);
      more.wall('z+', 6.4, 1, 2.4, 2.4, nightWindow(w, 0.95, 5, L.soft));
      more.wall('z-', 10.6, 0, 2.6, 1.3, p => { bookcase(2.4, 0.88, w, 44)(p); for (const [x, h] of [[-0.85, 0.24], [-0.62, 0.14], [0.8, 0.19]] as const) candle(h)(at(p, x, 0.88, 0.17)); });
      break;
    case 'roots-door':
      rug(more, 1, 0, 12, 2, round(6.5, 0.9, 2.4, 0.85));
      k.wall('x+', 3.5, 0.9, 2.9, 2.6, nightWindow(w, 1.12, 9, L.soft));
      more.wall('x+', 3.5, 0, 2.3, 0.88, bench);
      more.floor(0.5, 3.75, 0.9, 0.9, pack(L.soft), 1);
      more.wall('z+', 2.2, 0, 2.2, 1.3, table(2, w, p => { loaf(at(p, -0.45, 0, 0)); lantern(L.metal)(at(p, 0.72, 0, 0)); }, L.other));
      light(2, 3, 1.1);
      light(10, 3, 1.1);
      break;
    case 'roots-step':
      for (const u of [1.2, 3.5, 5.8]) k.wall('x+', u, 0, 2.2, 2.9, bookcase(2.1, 2.8, w, 50 + u * 10, 0.36));
      for (const [side, plane] of [['x+', 3], ['x-', 10]] as const) for (const u of [1, 3, 5]) more.wall(side, u, 0, 2, 1.95, bookcase(1.96, 1.94, w, plane * 7 + u, 0.2), plane);
      more.wall('z+', 6.5, 1.05, 2.2, 1.93, nightWindow(w, 0.8, 13, L.other));
      more.floor(5.0, 6.4, 0.98, 0.98, seat(L.soft), 2);
      rug(more, 4, 2, 9, 7, round(6.5, 4.8, 2.1, 1.9));
      light(6, 3, 0.5, 1.1);
      break;
    case 'roots-dig':
      if (!room.kitchen) {
        k.wall('x+', 4.5, 0, 1.2, 3.3, stove);
        k.fire('x+', 4.58, 0.36, 0.66, 0.6, 1.1);
      }
      if (room.kitchen) {
        k.wall('x+', 5.5, 1.55, 1, 0.62, shelf(0.9, w, p => { candle(0.22)(at(p, 0.15, 0, 0)); }));
        light(11, 5, 0.65);
      }
      more.wall('x+', 3.1, 1.3, 1.5, 0.7, potRack(1.4, w));
      more.wall('x-', 4.5, 0, 3.4, 2.4, larder(3.2, 2.4, w, 61));
      more.wall('z+', 2.6, 0, 2.6, 1.3, table(2.4, w, p => { loaf(at(p, -0.6, 0, 0)); candle(0.22)(at(p, 0.8, 0, 0.1)); }, L.other));
      more.floor(12.5, 0.5, 0.6, 0.6, sack);
      light(4, 4, 0.5);
      break;
    case 'roots-mend':
      for (const x of [5, 7]) more.floor(x + 0.5, 3.5, 0.8, 0.8, mended('copper.base', 'bone.dim', 1.25), 0, 1);
      if (k.wall('x+', 3.5, 0, 2.3, 2.95, hearth(L.stone, w))) k.fire('x+', 3.5, 0.24, 0.24, 0.85, 1.3);
      k.wall('x+', 3.5, 2.95, 1.4, k.ceilingOf(12, 3) - 2.95, chimney(k.ceilingOf(12, 3) - 2.95));
      k.wall('x-', 3.5, 0, 2.6, 1.3, table(2.4, w, p => { mended('mat.slate.base', 'mat.slate.hi')(at(p, -0.6, 0, 0)); p(-0.1, 0, -0.1, 0.2, 0.03, 0.12, 'bone.paper'); candle(0.24)(at(p, 0.7, 0, 0)); }));
      more.wall('x-', 3.5, 1.65, 1.8, 0.95, toolWall(w));
      more.wall('z+', 2.4, 1.3, 2.4, 0.9, shelf(2.2, w, p => { for (let i = 0; i < 4; i++) mended((['copper.base', 'mat.wetbrick.hi', 'bone.dim', 'mat.slate.base'] as const)[i]!, 'bone.paper', 0.85)(at(p, -0.8 + i * 0.52, 0, 0)); }));
      break;
    case 'roots-pit':
      for (const [x, z] of [[12.5, 0.6], [12.5, 1.5]] as const) k.floor(x, z, 0.75, 0.75, barrel(w));
      k.wall('x+', 4.2, 0, 3.2, 2.4, larder(3, 2.4, w, 81));
      more.floor(0.55, 6.4, 0.6, 0.6, sack);
      more.wall('z-', 6.4, 1.3, 1.2, 1.1, p => barrelFace(p, w));
      light(6, 3, 0.5, 1.2);
      break;
    case 'roots-bridge':
      k.wall('z-', 6.5, 1.05, 2.2, 1.93, nightWindow(w, 0.8, 21, L.soft));
      more.wall('z-', 10.4, 1.5, 1.2, 1, drawing(DRAWINGS.house.rows, DRAWINGS.house.map));
      more.wall('z+', 6.3, 1.4, 2.4, 0.9, shelf(2.2, w, p => { toyBoat('bone.paper')(at(p, -0.7, 0, 0)); toyBoat(L.soft.hi)(at(p, 0, 0, 0)); toyBoat(L.other.hi)(at(p, 0.7, 0, 0)); }));
      more.wall('z+', 2.2, 1.6, 1.2, 1.6, p => kite(L.other)(at(p, 0, 0.5, 0)));
      more.wall('z-', 6.5, 4.4, 12.6, 0.55, p => bunting(12.4, L.patch, 1)(at(p, 0, 0.5, 0.36)));
      light(6, 3, 0.7, 1.2);
      break;
    case 'roots-seal':
      k.wall('x-', 3.5, 0, 2, 0.98, bed(L.soft, w));
      k.wall('x-', 3.5, 1.05, 2.2, 1.93, nightWindow(w, 0.8, 33, L.other));
      more.floor(0.45, 5.15, 0.7, 0.7, stool(w, p => { lantern(L.metal)(at(p, 0, 0, 0, 0.8)); }, 0.5, 0.28));
      rug(more, 1, 2, 3, 6, round(2.1, 3.6, 0.95, 1.5));
      more.wall('z-', 11.5, 1.3, 2.4, 0.9, shelf(2.2, w, p => { for (let i = 0; i < 3; i++) tinyBed(L.patch[i % L.patch.length]!, w)(at(p, -0.7 + i * 0.68, 0, -0.13)); }));
      more.wall('z-', 6.5, 1.4, 2.2, 1.2, starMap(w));
      light(6, 3, 0.7);
      break;
    case 'roots-crates':
      k.wall('x-', 1.8, 0, 2.8, 2.4, larder(2.6, 2.4, w, 101));
      more.wall('x-', 5.2, 0, 2.8, 2.4, bookcase(2.6, 2.3, w, 103));
      for (const [x, z] of [[12.55, 5.4], [12.55, 6.4]] as const) k.floor(x, z, 0.7, 0.7, barrel(w));
      light(6, 3, 0.45, 1.1);
      break;
    case 'roots-spring':
      k.wall('x-', 3.5, 0, 1.1, 0.7, p => basin(w)(at(p, 0, 0, 0.42)));
      more.wall('x-', 3.5, 1.5, 1.8, 0.9, shelf(1.6, w, p => { for (let i = 0; i < 3; i++) p(-0.6 + i * 0.42, 0, -0.1, -0.26 + i * 0.42, 0.12 + 0.07 * i, 0.1, L.patch[i % L.patch.length]!.hi); candle(0.16)(at(p, 0.6, 0, 0)); }));
      k.wall('x+', 3.5, 1.25, 4.4, 1.7, p => washing(4.2, L.patch)(at(p, 0, 1.55, 0)));
      more.wall('x+', 4.5, 0, 0.8, 0.9, p => potPlant(L.leaf, 1)(at(p, 0, 0, 0.3)));
      more.wall('z+', 2.4, 1.05, 2.2, 1.93, nightWindow(w, 0.8, 41, L.other));
      light(2, 3, 1.4);
      light(10, 3, 1.4);
      break;
  }
  shell(k, room);
}

const chimney = (h: number): Prop => p => {
  const [dark, base, hi] = L.stone, n = Math.round(h / 0.28);
  for (let j = 0; j < n; j++) { const e = j % 2 ? 0.02 : 0; p(-0.56 + e, j * h / n, 0, 0.56 - e, (j + 1) * h / n, 0.3 - e, [base, dark, hi, base][j % 4]!); }
};

const barrelFace = (p: Parameters<Prop>[0], w: Wood) => {
  for (let i = 0; i < 6; i++) { const h = [0.36, 0.48, 0.54, 0.54, 0.48, 0.36][i]!; p(-0.48 + i * 0.16, 0.55 - h, 0, -0.33 + i * 0.16, 0.55 + h, 0.16, i % 2 ? w.base : w.hi); }
  p(-0.5, 0.3, 0.16, 0.5, 0.36, 0.18, 'iron.dark');
  p(-0.5, 0.74, 0.16, 0.5, 0.8, 0.18, 'iron.dark');
  p(-0.04, 0.08, 0.16, 0.04, 0.18, 0.34, 'brass.base');
};
