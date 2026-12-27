import type { RoomKey } from '../content/book';
import type { PalToken } from '../content/palette';
import type { WallSide } from './dressing-plan';
import { unit } from './dressing-plan';
import type { Prop, RoomKit } from './home-kit';
import {
  armchair, at, barrel, basin, bed, board, bookcase, books, bunting, candle, CLAY, clock, cushion, drawing, DRAWINGS, fairyLights, FERN, hearth,
  HONEY, hungLantern, INDIGO, jars, kite, lantern, larder, leafRug, LINEN, loaf, mended, mushroom, mushroomSeat, nightWindow, OAK, ovalRug, pack, paperMoon,
  paperStar, patchRug, pegs, PLUM, portrait, potPlant, potRack, quilt, ROOT, rootVine, roundDoor, rugTile, sack, shelf, starMap, stool, stove,
  stump, table, TEAL, teaSet, tinyBed, tinyHome, toolWall, toyBoat, wainscot, washing, type Weave, type Wood,
} from './home-props';
import type { FloorMood } from './room-light';

export const HOME_STYLES = ['burrow', 'blanket', 'living'] as const;
export type HomeStyle = (typeof HOME_STYLES)[number];

export function homeStyleOf(value: string | null | undefined): HomeStyle | undefined {
  return HOME_STYLES.find(s => s === value);
}

export const HOME_MOODS: Readonly<Record<HomeStyle, FloorMood>> = {
  burrow: { ambient: 0.15, fire: 'light.ember', reach: 1.1, energy: 0.95 },
  blanket: { ambient: 0.18, fire: 'light.hot', reach: 1.1, energy: 0.75 },
  living: { ambient: 0.13, fire: 'light.gold', reach: 1.1, energy: 0.85 },
};

interface Look {
  readonly wood: Wood;
  readonly soft: Weave;
  readonly other: Weave;
  readonly leaf: Weave;
  readonly patch: readonly Weave[];
  readonly stone: readonly [PalToken, PalToken, PalToken];
  readonly metal: PalToken;
}

const LOOKS: Readonly<Record<HomeStyle, Look>> = {
  burrow: { wood: OAK, soft: FERN, other: CLAY, leaf: FERN, patch: [CLAY, FERN, LINEN], stone: ['limestone.dark', 'limestone.base', 'limestone.hi'], metal: 'brass.base' },
  blanket: { wood: HONEY, soft: INDIGO, other: PLUM, leaf: TEAL, patch: [INDIGO, PLUM, CLAY, TEAL, LINEN], stone: ['mat.slate.dark', 'mat.slate.base', 'mat.slate.hi'], metal: 'brass.hi' },
  living: { wood: ROOT, soft: FERN, other: CLAY, leaf: FERN, patch: [FERN, LINEN, CLAY], stone: ['mat.oldbark.dark', 'mat.oldbark.base', 'mat.oldbark.hi'], metal: 'copper.base' },
};

export interface HomeRoom { readonly key: RoomKey; readonly doors: Readonly<Partial<Record<'N' | 'S' | 'E' | 'W', number>>> }

const DOOR_SIDES: readonly ['N' | 'S' | 'E' | 'W', WallSide, number][] = [['N', 'z-', 6.5], ['S', 'z+', 6.5], ['W', 'x-', 3.5], ['E', 'x+', 3.5]];
const WALLS: readonly [WallSide, number][] = [['z-', 13], ['z+', 13], ['x-', 7], ['x+', 7]];

function rug(k: RoomKit, x0: number, z0: number, x1: number, z1: number, tone: (u: number, v: number) => PalToken | undefined) {
  for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) k.floor(x + 0.5, z + 0.5, 1, 1, rugTile(tone, x + 0.5 - 0.5, z + 0.5 - 0.5));
}

function rib(k: RoomKit, col: number, wood: Wood, organic: boolean) {
  for (let r = 0; r < 7; r++) {
    const here = k.ceilingOf(col, r), next = r < 6 ? k.ceilingOf(col, r + 1) : here, before = r > 0 ? k.ceilingOf(col, r - 1) : here;
    k.hang(col, r, p => {
      const w = organic ? 0.1 + 0.1 * unit(col, r) : 0.15, o = organic ? (unit(col, r, 4) - 0.5) * 0.4 : 0;
      if (organic) {
        p(o - w, -0.2, -0.5, o + w, 0, 0.5, 'mat.rootbark.base');
        p(o - w * 0.4, -0.27, -0.5, o + w * 0.5, -0.2, 0.5, 'mat.rootbark.hi');
        for (let i = 0; i < 3; i++) if (unit(col, r, i) > 0.45) {
          const x = o + (unit(col, r, i, 1) - 0.5) * 0.8, z = (unit(col, r, i, 2) - 0.5) * 0.8, d = 0.2 + 0.5 * unit(col, r, i, 3);
          p(x - 0.025, -d, z - 0.025, x + 0.025, 0, z + 0.025, 'mat.rootbark.hi');
          p(x - 0.08, -d - 0.05, z - 0.08, x + 0.08, -d + 0.05, z + 0.08, i % 2 ? 'mat.leaf.base' : 'mat.youngleaf.base');
        }
      } else {
        board(p, -w, -0.26, -0.5, w, 0, 0.5, wood, col);
        p(-w - 0.01, -0.28, -0.03, w + 0.01, -0.2, 0.03, wood.line);
      }
      if (next > here) board(p, o - w, 0, 0.5, o + w, next - here, 0.66, organic ? ROOT : wood, col + r);
      if (before > here) board(p, o - w, 0, -0.66, o + w, before - here, -0.5, organic ? ROOT : wood, col + r);
    });
  }
}

const sag = (x: number) => 0.1 + 0.55 * Math.abs(Math.sin(Math.PI * x / 3.25)) ** 1.5;

function canopy(k: RoomKit, look: Look) {
  if (k.room.height > 6) return;
  const bands = [look.soft, look.other, look.soft, LINEN, look.soft, look.other, look.soft];
  for (let c = 0; c < 13; c++) for (let r = 0; r < 7; r++) k.hang(c, r, p => {
    for (let i = 0; i < 4; i++) {
      const x = c + (i + 0.5) / 4, f = Math.abs(Math.sin(Math.PI * x / 3.25)), d = sag(x), top = Math.min(d, sag(x - 0.25), sag(x + 0.25));
      const b = bands[r]!, tok = r === 3 ? b.base : i % 2 ? b.base : b.hi;
      p(-0.5 + i / 4, -d - 0.04, -0.5, -0.25 + i / 4, -top, 0.5, tok);
      if (r % 2 && i === 1) p(-0.5 + i / 4 + 0.08, -d - 0.05, -0.06, -0.5 + i / 4 + 0.2, -d - 0.04, 0.06, b.thread);
      if (f < 0.13) p(-0.5 + i / 4, -0.1, -0.5, -0.25 + i / 4, 0, 0.5, look.wood.base);
    }
  });
}

const pleats = (w: Weave, seed: number): Prop => p => {
  for (let i = 0; i < 8; i++) {
    const x = -0.5 + i / 8;
    p(x, 0.06, 0, x + 1 / 8, 0.84, i % 2 ? 0.09 : 0.05, i % 2 ? w.hi : w.base);
  }
  p(-0.5, 0, 0, 0.5, 0.07, 0.07, w.dark);
  p(-0.5, 0.8, 0, 0.5, 0.88, 0.1, 'bone.dim');
  if (seed % 2) p(-0.06, 0.36, 0.09, 0.06, 0.48, 0.1, w.thread);
};

function shell(k: RoomKit, room: HomeRoom, style: HomeStyle, look: Look) {
  for (const [d, side, u] of DOOR_SIDES) if (room.doors[d] !== undefined) k.doorway(side, u, roundDoor(look.wood, look.metal, style === 'living' ? FERN : undefined));
  for (const [side, n] of WALLS) for (let i = 0; i < n; i++) {
    const seed = Math.round(unit(k.room.id, i, side.charCodeAt(0), side.charCodeAt(1)) * 997);
    if (style === 'burrow') k.wall(side, i + 0.5, 0, 1, 0.88, wainscot(look.wood, seed));
    else if (style === 'blanket') k.wall(side, i + 0.5, 0, 1, 0.88, pleats((i >> 1) % 2 ? look.other : look.soft, i));
    else {
      if (seed % 5 < 2 && k.spare(side, i, i + 1, 0, 4)) k.wall(side, i + 0.5, 0, 1, 4, rootVine(4, seed, FERN));
      else if (seed % 5 < 4 && k.grounded(side, i) && k.spare(side, i, i + 1, 0, 0.5)) k.wall(side, i + 0.5, 0, 0.9, 0.5, p => {
        mushroom(1, 'copper.base', 'bone.paper')(at(p, -0.15, 0, 0.24));
        mushroom(0.6, 'copper.hi', 'bone.paper')(at(p, 0.2, 0, 0.18));
      });
    }
  }
  if (style === 'burrow') {
    for (const c of [2, 6, 10]) rib(k, c, look.wood, false);
    for (const [side, u] of [['x-', 0.25], ['x-', 6.75], ['x+', 0.25], ['x+', 6.75]] as const) k.wall(side, u, 0, 0.48, 4, p => board(p, -0.16, 0, 0, 0.16, 4, 0.2, look.wood, 4));
  } else if (style === 'blanket') {
    canopy(k, look);
    if (room.key !== 'roots-dig') for (const side of ['x-', 'x+'] as const) k.wall(side, 3.5, 3.95, 6.6, 0.7, p => fairyLights(6.4, 0.24)(at(p, 0, 0.6, 0)));
    for (const [c, r, d] of [[2, 1, 0.9], [4, 5, 0.75], [9, 1, 0.8], [11, 5, 0.95]] as const) k.hang(c, r, paperStar(d, c % 2 ? 'bone.paper' : 'light.gold', c % 2 === 0), d + 0.4);
  } else {
    for (const c of [1, 4, 8, 11]) rib(k, c, look.wood, true);
    const leaves = leafRug(k.room.id, 0.2);
    rug(k, 0, 0, 13, 7, (u, v) => Math.min(u, 13 - u, v, 7 - v) < 0.35 + 0.8 * unit(k.room.id, Math.floor(u), Math.floor(v)) ? leaves(u, v) : undefined);
  }
}

const under = (style: HomeStyle, seed: number): Prop => style === 'living' ? tinyHome(ROOT, seed) : p => {
  const w = style === 'burrow' ? OAK : HONEY;
  board(p, -1.1, 0.36, 0.08, 1.1, 0.44, 0.46, w, seed);
  for (const x of [-0.95, 0.95]) p(x - 0.05, 0, 0.12, x + 0.05, 0.36, 0.42, w.dark);
  p(-1.0, 0.44, 0.1, -0.35, 0.52, 0.44, style === 'burrow' ? 'mat.leaf.base' : 'cloth.base');
  books(p, 0.35, 0.95, 0.44, 0.14, 0.36, seed, 0.3);
};

export function dressHomeRoom(k: RoomKit, room: HomeRoom, style: HomeStyle) {
  const L = LOOKS[style], w = L.wood, patchwork = style === 'blanket';
  const benches = room.key === 'roots-hall' || room.key === 'roots-gift' || room.key === 'roots-mend' || room.key === 'roots-dig';
  if (benches || style === 'living') {
    k.wall('z-', 2, 0, 2.3, 0.88, under(style, 1 + room.key.length));
    k.wall('z+', 11, 0, 2.3, 0.88, under(style, 2 + room.key.length));
  }
  const round = (cx: number, cz: number, rx: number, rz: number) => patchwork
    ? patchRug(cx - rx, cz - rz, cx + rx, cz + rz, L.patch)
    : ovalRug(cx, cz, rx, rz, [L.other.hi, L.soft.base, L.other.base, L.soft.hi, L.other.dark, L.soft.dark, L.other.base]);
  const seat = (c: Weave) => style === 'living' ? mushroomSeat(c === L.soft ? CLAY : FERN) : armchair(c, w);
  const light = (c: number, r: number, drop: number, weight = 0.9) => { if (k.hang(c, r, hungLantern(drop, L.metal), drop + 0.4)) k.lamp(c, r, drop + 0.2, weight); };
  const load: Prop = p => { teaSet(at(p, -0.2, 0, 0)); candle(0.2)(at(p, 0.32, 0, 0)); };

  switch (room.key) {
    case 'roots-hall':
      rug(k, 3, 1, 10, 6, round(6.5, 3.5, 3, 2));
      k.wall('x+', 0.72, 0, 1.12, 1.16, stove);
      k.fire('x+', 0.8, 0.36, 0.66, 0.6, 0.9);
      k.floor(0.55, 0.85, 1, 1, seat(L.soft), 1);
      k.floor(0.55, 6.15, 1, 1, seat(L.other), 1);
      k.floor(1.45, 6.5, 0.7, 0.7, stool(w, teaSet, 0.46, 0.27));
      k.wall('x+', 6.24, 0, 1.4, 1.5, p => pegs(w, L.soft)(at(p, 0, 0, 0, 0.82)));
      k.wall('z-', 9.6, 0, 3, 1.2, p => { bookcase(2.9, 0.88, w, 31)(p); potPlant(L.leaf, 0.42)(at(p, 1.15, 0.88, 0.17)); teaSet(at(p, -1.0, 0.88, 0.17)); });
      k.floor(4.4, 6.5, 0.6, 0.6, stump());
      light(3, 3, 0.55);
      light(9, 3, 0.55);
      break;
    case 'roots-gift':
      rug(k, 2, 1, 11, 6, round(6.5, 3.5, 3.6, 2.4));
      if (k.wall('x-', 3.5, 0, 2.3, 2.95, hearth(L.stone, w))) k.fire('x-', 3.5, 0.24, 0.24, 0.92, 1.5);
      for (const [x, z] of [[4, 2], [8, 2], [4, 4], [8, 4]] as const) k.floor(x + 0.5, z + 0.5, 0.9, 0.9, cushion((x + z) % 4 ? L.soft : L.other), 0, 1);
      k.floor(1.0, 1.35, 0.9, 0.9, cushion(L.other));
      k.floor(1.0, 5.65, 0.9, 0.9, cushion(L.soft));
      k.wall('z+', 6.4, 1.15, 2.4, 2.4, nightWindow(w, 0.95, 5, L.soft));
      k.wall('z+', 2.6, 1.5, 2.2, 1, patchwork ? quilt(1.9, 0.95, L.patch, 4) : p => { portrait('wonder', w)(at(p, -0.6, 0, 0)); portrait('mossling', w)(at(p, 0.6, 0, 0)); });
      k.wall('z-', 10.6, 1.35, 2.4, 0.9, shelf(2.2, w, p => { for (let i = 0; i < 5; i++) candle(0.14 + 0.05 * ((i * 3) % 4))(at(p, -0.8 + i * 0.4, 0, 0)); }));
      k.wall('z-', 10.6, 0, 2.6, 0.9, bookcase(2.4, 0.88, w, 44));
      break;
    case 'roots-door':
      rug(k, 1, 0, 12, 2, round(6.5, 0.9, 2.4, 0.85));
      k.wall('x+', 3.5, 1.05, 2.9, 2.6, nightWindow(w, 1.12, 9, L.soft));
      k.wall('x+', 3.5, 0, 2.3, 0.88, under(style === 'living' ? 'burrow' : style, 8));
      k.wall('x-', 2.2, 0, 1.8, 1.78, pegs(w, L.other));
      k.floor(0.5, 3.75, 0.9, 0.9, pack(L.soft), 1);
      k.floor(0.45, 4.7, 0.9, 0.9, at2(pack(L.other), 0.62), 1);
      k.wall('x-', 5.4, 1.2, 1, 0.9, drawing(DRAWINGS.friends.rows, DRAWINGS.friends.map));
      k.wall('z+', 2.2, 0, 2.2, 1.3, table(2, w, p => { loaf(at(p, -0.45, 0, 0)); teaSet(at(p, 0.15, 0, 0)); lantern(L.metal)(at(p, 0.72, 0, 0)); }, L.other));
      k.wall('z+', 2.2, 1.7, 2, 0.9, p => { portrait('rootling', w)(at(p, -0.5, 0, 0)); portrait('self', w)(at(p, 0.5, 0, 0)); });
      k.wall('z-', 10.8, 0.9, 1.2, 1.2, clock(w));
      light(2, 3, 1.1);
      light(10, 3, 1.1);
      break;
    case 'roots-step':
      for (const u of [1.2, 3.5, 5.8]) k.wall('x+', u, 0, 2.2, 2.9, bookcase(2.1, 2.8, w, 50 + u * 10, 0.36));
      for (const [side, plane] of [['x+', 3], ['x-', 4], ['x+', 9], ['x-', 10]] as const) for (const u of [1, 3, 5]) k.wall(side, u, 0, 2, 1.95, bookcase(1.96, 1.94, w, plane * 7 + u, 0.2), plane);
      k.wall('z+', 6.5, 1.05, 2.2, 1.93, nightWindow(w, 0.8, 13, L.other));
      k.floor(5.0, 6.4, 0.98, 0.98, seat(L.soft), 2);
      k.floor(8.1, 6.45, 0.7, 0.7, stool(w, load, 0.5, 0.3));
      rug(k, 4, 2, 9, 7, round(6.5, 4.8, 2.1, 1.9));
      light(6, 3, 0.5, 1.1);
      break;
    case 'roots-dig':
      k.wall('x+', 4.5, 0, 1.2, 3.3, stove);
      k.fire('x+', 4.58, 0.36, 0.66, 0.6, 1.1);
      k.wall('x+', 3.1, 1.3, 1.5, 0.7, potRack(1.4, w));
      k.wall('x+', 6.0, 1.3, 1.5, 0.7, potRack(1.4, w));
      k.wall('x-', 4.5, 0, 3.4, 2.4, larder(3.2, 2.4, w, 61));
      k.wall('z+', 2.6, 0, 2.6, 1.3, table(2.4, w, p => { loaf(at(p, -0.6, 0, 0)); mended('mat.wetbrick.base', 'bone.dim', 0.8)(at(p, 0.1, 0, 0)); candle(0.22)(at(p, 0.8, 0, 0.1)); }, L.other));
      k.wall('z+', 2.6, 1.6, 1.4, 0.9, drawing(DRAWINGS.sun.rows, DRAWINGS.sun.map));
      for (const [x, z] of [[1.2, 0.5], [11.8, 0.5], [12.5, 0.5]] as const) k.floor(x, z, 0.6, 0.6, sack);
      rug(k, 4, 4, 9, 7, round(6.5, 5.4, 2.1, 1.2));
      light(4, 4, 0.5);
      break;
    case 'roots-mend':
      for (const [x, z] of [[1, 1], [11, 1], [1, 5], [11, 5], [5, 3], [7, 3]] as const) k.floor(x + 0.5, z + 0.5, 0.8, 0.8, mended(x % 2 && z !== 3 ? 'mat.wetbrick.base' : 'copper.base', 'bone.dim', 1.25), 0, 1);
      if (k.wall('x+', 3.5, 0, 2.3, 2.95, hearth(L.stone, w))) k.fire('x+', 3.5, 0.24, 0.24, 0.85, 1.3);
      k.wall('x-', 3.5, 0, 2.6, 1.3, table(2.4, w, p => { mended('mat.slate.base', 'mat.slate.hi')(at(p, -0.6, 0, 0)); p(-0.1, 0, -0.1, 0.2, 0.03, 0.12, 'bone.paper'); candle(0.24)(at(p, 0.7, 0, 0)); }));
      k.wall('x-', 3.5, 1.65, 1.8, 0.95, toolWall(w));
      k.wall('z+', 2.4, 1.3, 2.4, 0.9, shelf(2.2, w, p => { for (let i = 0; i < 4; i++) mended((['copper.base', 'mat.wetbrick.hi', 'bone.dim', 'mat.slate.base'] as const)[i]!, 'bone.paper', 0.85)(at(p, -0.8 + i * 0.52, 0, 0)); }));
      k.wall('z-', 10.4, 1.3, 2.4, 1, patchwork ? quilt(2, 0.95, L.patch, 8) : shelf(2.2, w, p => jars(p, -1, 1, 0, 0, 71)));
      rug(k, 4, 2, 9, 5, round(6.5, 3.5, 2.2, 1.4));
      break;
    case 'roots-pit':
      for (const [x, z] of [[12.5, 0.6], [12.5, 1.5], [11.6, 0.55]] as const) k.floor(x, z, 0.75, 0.75, barrel(w));
      k.wall('x+', 4.2, 0, 3.2, 2.4, larder(3, 2.4, w, 81));
      k.wall('z-', 9.8, 1.4, 2.6, 0.9, shelf(2.4, w, p => jars(p, -1.1, 1.1, 0, 0, 83)));
      k.wall('z+', 2.4, 1.2, 2.4, 1.7, larder(2.2, 1.5, w, 85));
      for (const [x, z] of [[0.55, 6.4], [1.3, 6.5]] as const) k.floor(x, z, 0.6, 0.6, sack);
      k.wall('z-', 6.4, 1.3, 1.2, 1.1, p => barrelFace(p, w));
      light(6, 3, 0.5, 1.2);
      break;
    case 'roots-bridge':
      k.wall('z-', 6.5, 1.05, 2.2, 1.93, nightWindow(w, 0.8, 21, L.soft));
      k.wall('z-', 10.4, 1.5, 3, 1, p => { drawing(DRAWINGS.house.rows, DRAWINGS.house.map)(at(p, -1, 0, 0)); drawing(DRAWINGS.tree.rows, DRAWINGS.tree.map)(at(p, 0, 0.12, 0)); drawing(DRAWINGS.sun.rows, DRAWINGS.sun.map)(at(p, 1, 0, 0)); });
      k.wall('z+', 6.3, 1.4, 2.4, 0.9, shelf(2.2, w, p => { toyBoat('bone.paper')(at(p, -0.7, 0, 0)); toyBoat(L.soft.hi)(at(p, 0, 0, 0)); toyBoat(L.other.hi)(at(p, 0.7, 0, 0)); }));
      k.wall('z+', 2.2, 1.6, 1.2, 1.6, p => kite(L.other)(at(p, 0, 0.5, 0)));
      k.wall('z-', 6.5, 4.4, 12.6, 0.55, p => bunting(12.4, L.patch, 1)(at(p, 0, 0.5, 0)));
      k.wall('z+', 6.5, 4.4, 12.6, 0.55, p => bunting(12.4, L.patch, 2)(at(p, 0, 0.5, 0)));
      for (const [x, z] of [[5.5, 0.6], [7.4, 6.4]] as const) k.floor(x, z, 0.6, 0.6, toyBoat('bone.paper'));
      light(6, 3, 0.7, 1.2);
      break;
    case 'roots-seal':
      k.wall('x-', 3.5, 0, 2, 0.98, bed(L.soft, w, patchwork ? L.patch : undefined));
      k.wall('x-', 3.5, 1.05, 2.2, 1.93, nightWindow(w, 0.8, 33, L.other));
      k.floor(0.45, 5.15, 0.7, 0.7, stool(w, p => { lantern(L.metal)(at(p, 0, 0, 0, 0.8)); }, 0.5, 0.28));
      k.floor(0.45, 1.75, 0.7, 0.7, stool(w, p => books(p, -0.2, 0.2, 0, -0.1, 0.1, 91, 0.26), 0.4, 0.28));
      rug(k, 1, 2, 3, 6, round(2.1, 3.6, 0.95, 1.5));
      k.wall('z-', 11.5, 1.3, 2.4, 0.9, shelf(2.2, w, p => { for (let i = 0; i < 3; i++) tinyBed(L.patch[i % L.patch.length]!, w)(at(p, -0.7 + i * 0.68, 0, -0.13)); }));
      k.wall('z-', 6.5, 1.4, 2.2, 1.2, starMap(w));
      k.wall('z+', 1.5, 1.4, 1.2, 0.95, portrait('self', w));
      k.wall('z+', 1.5, 0, 1.6, 0.9, bookcase(1.4, 0.88, w, 95));
      light(6, 3, 0.7);
      if (patchwork) k.hang(1, 5, paperMoon(0.5), 1.4);
      break;
    case 'roots-crates':
      k.wall('x-', 1.8, 0, 2.8, 2.4, larder(2.6, 2.4, w, 101));
      k.wall('x-', 5.2, 0, 2.8, 2.4, bookcase(2.6, 2.3, w, 103));
      k.wall('x+', 5.2, 1.4, 2.6, 0.9, shelf(2.4, w, p => jars(p, -1.1, 1.1, 0, 0, 105)));
      k.wall('x+', 1.9, 0.9, 2, 1.8, p => pegs(w, L.other)(at(p, 0, -0.1, 0)));
      for (const [x, z] of [[12.55, 5.4], [12.55, 6.4]] as const) k.floor(x, z, 0.7, 0.7, barrel(w));
      k.wall('z+', 2.4, 1.3, 1.2, 1, portrait('mossling', w));
      k.wall('z-', 10.6, 1.4, 1.2, 0.9, drawing(DRAWINGS.house.rows, DRAWINGS.house.map));
      light(6, 3, 0.45, 1.1);
      break;
    case 'roots-spring':
      k.wall('x-', 3.5, 0, 1.1, 0.7, p => basin(w)(at(p, 0, 0, 0.42)));
      k.wall('x-', 3.5, 1.5, 1.8, 0.9, shelf(1.6, w, p => { for (let i = 0; i < 3; i++) p(-0.6 + i * 0.42, 0, -0.1, -0.26 + i * 0.42, 0.12 + 0.07 * i, 0.1, L.patch[i % L.patch.length]!.hi); candle(0.16)(at(p, 0.6, 0, 0)); }));
      k.wall('x+', 3.5, 1.25, 4.4, 1.7, p => washing(4.2, L.patch)(at(p, 0, 1.55, 0)));
      for (const u of [2.5, 4.5]) k.wall('x+', u, 0, 0.8, 0.9, p => potPlant(L.leaf, 1)(at(p, 0, 0, 0.3)));
      k.wall('z+', 2.4, 1.05, 2.2, 1.93, nightWindow(w, 0.8, 41, L.other));
      k.wall('z-', 10.5, 1.4, 2.4, 0.9, shelf(2.2, w, p => { for (let i = 0; i < 4; i++) potPlant(L.leaf, 0.6)(at(p, -0.8 + i * 0.52, 0, 0)); }));
      light(3, 3, 1.4);
      light(9, 3, 1.4);
      if (patchwork) k.hang(6, 1, paperMoon(0.8), 1.8);
      break;
  }
  shell(k, room, style, L);
}

const at2 = (prop: Prop, s: number): Prop => p => prop(at(p, 0, 0, 0, s));

const barrelFace = (p: Parameters<Prop>[0], w: Wood) => {
  for (let i = 0; i < 6; i++) { const h = [0.36, 0.48, 0.54, 0.54, 0.48, 0.36][i]!; p(-0.48 + i * 0.16, 0.55 - h, 0, -0.33 + i * 0.16, 0.55 + h, 0.16, i % 2 ? w.base : w.hi); }
  p(-0.5, 0.3, 0.16, 0.5, 0.36, 0.18, 'iron.dark');
  p(-0.5, 0.74, 0.16, 0.5, 0.8, 0.18, 'iron.dark');
  p(-0.04, 0.08, 0.16, 0.04, 0.18, 0.34, 'brass.base');
};
