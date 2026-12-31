// Hand-made room templates. The floor generator picks one per room by type and may mirror it.
// Format and rules: docs/ROOMS.md.
//
// 13×7 interior (x × z), top-down, first row = north (-Z). Doors sit in the middle of each wall,
// so the three tiles in front of every door must stay walkable (the validator checks it).
//
//   .  empty                  P  player spawn (start rooms)
//   r  stone, 1 high          R  stone, 2 high
//   c  crate, 1 high          C  crates, 2 high
//   o  obsidian, 1 high       d  dirt, 1 high
//   i  iron ore, 1 high       #  brick up to the ceiling
//   T  item pedestal          K  key spot (where the floor's key may appear)
//   H  where the hole to the next floor opens (boss rooms; their T is the boss's practice,
//      revealed when the boss is overcome)
//   ?  decor slot: maybe a crate         ~  decor slot: maybe dirt, stone or ore
//   !  decor slot: ore or obsidian       (slots are rolled per room, biased by its mood:
//                                         src/content/tables/rooms.ts)
//   b  brick, 1 high                     1–6  a built terrace (brick) of that height
//   w  water, 1 deep (dug into the floor: you wade)     W  water, 2 deep (you swim)
//   l  lava, 1 deep                      L  lava, 2 deep
//   f  an eternal flame on the floor     _  a dip, 1 deep
//   X  an obsidian wall up to two blocks under the ceiling (climb over it with blocks you place)
//   =  a dry pit, 2 deep (too deep to climb out of without a block)
//  ' ' (space) not room: the rock stays (irregular halls in templates bigger than one cell)
//
// Height (docs/design/built/levels/rooms/HEIGHT-AND-CEILINGS.md, the sotano-levels skill): `height` raises the interior up to
// MAX_ROOM_H, `ceiling` shapes the extra height into a vault or a dome, and `layers` add grids of
// blocks above the floor (bridges, balconies, galleries). A room never reaches the floor above or
// below: the validator caps height and depth so rock always remains between bands.

import { TUTORIAL_LAYOUT, type RoomType } from '../world/floorplan';
import { hash3 } from '../core/rng';
import { MAT } from './materials';
import { LAYOUTS_115 } from './room-layouts';
import { FLOOR_ROOMS } from './floors';

export const ROOM_W = 13;
export const ROOM_D = 7;
export const ROOM_H = 5;
/** Tallest interior a template may ask for, and the deepest a pool or pit digs below the floor.
 *  With 16-block bands and 2-block brick shells this leaves 1 layer of rock between floors. */
export const MAX_ROOM_H = 9;
export const MAX_PIT = 3;

/** `pointed-*` a gothic barrel, `cross` two barrels crossing (a groin vault), `stepped` a dome of
 *  terraces upside down, `cave` an uneven roof of rock (a fixed hash of the tile, nothing drawn). */
export type CeilingShape = 'flat' | 'vault-x' | 'vault-z' | 'dome' | 'pointed-x' | 'pointed-z' | 'cross' | 'stepped' | 'cave';

/** Extra blocks a grid at height `y` above the floor (1 = right on top of the floor blocks). */
export interface TemplateLayer { y: number; rows: string[] }

export interface RoomTemplate {
  id: string;
  types: RoomType[];
  /** Relative chance among templates of the same type (default 1). */
  weight?: number;
  /** May the generator mirror it on X and/or Z? (default true) */
  mirror?: boolean;
  rows: string[];
  /** The floors it may appear on, [first, last] (default: every floor). Hazards stay off the
   *  tutorial floor (0); lava begins on the third circle (docs/design/built/levels/floors/README.md). */
  floors?: [number, number];
  /** Interior height in blocks, ROOM_H (default) to MAX_ROOM_H. */
  height?: number;
  /** How the height above ROOM_H is shaped (default 'flat'): a barrel vault running along X or Z, or a dome. */
  ceiling?: CeilingShape;
  /** Grids of single blocks above the floor: bridges, balconies, galleries. */
  layers?: TemplateLayer[];
  /** Space in grid cells [east, south], 1–2 each (default [1, 1]): 13 or 28 blocks wide, 7 or 16
   *  deep. The room is one cell on the map wherever its space reaches (docs/architecture/LEVELS.md §10). */
  size?: [number, number];
  /** The cell of `size` that is the room on the map (default [0, 0]): its doors, its centre, `P` and `H`. */
  home?: [number, number];
  /** Boss rooms: where the boss rises. Default: a seeded open tile away from the doors and the player (`pickSpawnCell`).
   *  `'far'`: the open floor tile farthest from the player, so the fight starts across the whole room (the Shadow's arena). */
  bossStart?: 'far';
  /** A loop the Wanderer walks (WANDERER.md): its cells in order, clockwise, from the first cell (its start), as [col, row]
   *  on the ground grid. The loop is closed: the last cell is next to the first, and each cell is next to the one before
   *  and the one after. Every cell is a walkable tile ('.' or a marker), no cell twice, and each door's approach lies on
   *  the loop, so every door opens onto it. Only for a room with no projections (`types: []`): nothing is placed on it. */
  circuit?: [number, number][];
  ambiences?: readonly string[];
  nooks?: readonly [col: number, row: number, h: number][];
  variants?: readonly RoomVariant[];
  family?: string;
}

export type RoomVariant = Partial<Pick<RoomTemplate, 'rows' | 'layers' | 'height' | 'ceiling' | 'ambiences' | 'nooks'>>;

export const familyOf = (t: RoomTemplate) => t.family ?? t.id;

/** The id of the Wanderer's room (WANDERER.md). */
export const WANDERER_ROOM = 'wanderer-circuit';

/** The template of the Wanderer's room: a room it walks, never drawn at random (its types are empty). Carved on the
 *  Wanderer's floors by `wandererRoomIn` (src/world/floor.ts), so it is listed in ROOM_TEMPLATES for the record only. */
export const WANDERER_TEMPLATE: RoomTemplate = {
  // A two-block ring of floor round a sunken centre (a dip one block down). The loop runs along the outer strip, past
  // every door, from its north-west corner clockwise; the ring is the rim the Wanderer walks. No projections spawn here
  // and nothing (chest, key, station, practice) is placed on the loop.
  id: WANDERER_ROOM, types: [], floors: [1, 9], mirror: false, rows: [
    '.............',
    '.............',
    '.._________..',
    '.._________..',
    '.._________..',
    '.............',
    '.............',
  ],
  circuit: [
    [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [12, 0],
    [12, 1], [12, 2], [12, 3], [12, 4], [12, 5], [12, 6],
    [11, 6], [10, 6], [9, 6], [8, 6], [7, 6], [6, 6], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    [0, 5], [0, 4], [0, 3], [0, 2], [0, 1],
  ],
};

/** A template's size in blocks (columns, rows). */
export const templateDims = (t: RoomTemplate): [number, number] => {
  const [sx, sz] = t.size ?? [1, 1];
  return [ROOM_W * sx + 2 * (sx - 1), ROOM_D * sz + 2 * (sz - 1)];
};

/** Template tile of the home cell's interior corner, after flips. */
export function homeAt(t: RoomTemplate, flipX = false, flipZ = false): [number, number] {
  const [sx, sz] = t.size ?? [1, 1], [hx, hz] = t.home ?? [0, 0];
  return [(flipX ? sx - 1 - hx : hx) * (ROOM_W + 2), (flipZ ? sz - 1 - hz : hz) * (ROOM_D + 2)];
}

/** The door approaches a template can have: those of its home cell on the sides where it is the edge
 *  of the space (a side with more space beyond it borders an empty cell, which never holds a door). */
export function doorApproach(t: RoomTemplate): Partial<Record<'N' | 'S' | 'E' | 'W', [number, number][]>> {
  const [sx, sz] = t.size ?? [1, 1], [hx, hz] = t.home ?? [0, 0], [oc, or] = homeAt(t);
  const out: Partial<Record<'N' | 'S' | 'E' | 'W', [number, number][]>> = {};
  if (t.id === 'central-temple') return { S: DOOR_APPROACH.S.map(([c, r]) => [c + oc, r + 2 * or]) };
  const edge = { N: hz === 0, S: hz === sz - 1, W: hx === 0, E: hx === sx - 1 };
  for (const side of ['N', 'S', 'W', 'E'] as const) if (edge[side]) out[side] = DOOR_APPROACH[side].map(([c, r]) => [c + oc, r + or]);
  return out;
}

/** The centre tile of the home cell, where projections materialise and the shafts open. */
export function centreOf(t: RoomTemplate): [number, number] {
  const [oc, or] = homeAt(t);
  return [oc + 6, or + 3];
}

export const ROOM_TEMPLATES: RoomTemplate[] = [
  // ── start ──
  {
    id: 'entrance', types: ['start'], rows: [
      'c...........c',
      '.............',
      '.............',
      '......P......',
      '.............',
      '.............',
      'c...........c',
    ],
  },
  {
    id: 'hall', types: ['start'], rows: [
      '?...........?',
      '.............',
      '.~.........~.',
      '......P......',
      '.~.........~.',
      '.............',
      '?...........?',
    ],
  },
  // ── normal ──
  {
    id: 'pillars', types: ['normal'], floors: [1, 4], rows: [
      '.............',
      '.....R.R.....',
      '.............',
      '..R..r.r..R..',
      '.............',
      '.....R.R.....',
      '.............',
    ],
  },
  {
    id: 'crates', types: ['normal'], floors: [1, 4], rows: [
      '...cc...cc...',
      '...c.....c...',
      '......d......',
      '....d.K.d....',
      '......d......',
      '...c.....c...',
      '...cc...cc...',
    ],
  },
  {
    id: 'quarry', types: ['normal'], floors: [1, 4], rows: [
      '...ii...oo...',
      '...i.....o...',
      '.....r.r.....',
      '..R...K...R..',
      '.....r.r.....',
      '...d.....d...',
      '...dd...dd...',
    ],
  },
  {
    // brick walls from wall to wall shut the north and south doors off: dig through
    id: 'split', types: ['normal'], floors: [1, 5], weight: 3, rows: [
      '.............',
      '#####DDD#####',
      '.............',
      '.............',
      '.............',
      '#####DDD#####',
      '.............',
    ],
  },
  {
    id: 'storeroom', types: ['normal'], floors: [1, 4], rows: [
      '.............',
      '...c.c.c.c...',
      '.............',
      '.C....K....C.',
      '.............',
      '...c.c.c.c...',
      '.............',
    ],
  },
  {
    id: 'garden', types: ['normal'], floors: [1, 4], rows: [
      '.............',
      '...~?...?~...',
      '.....!.!.....',
      '.~....K....~.',
      '.....!.!.....',
      '...~?...?~...',
      '.............',
    ],
  },
  {
    id: 'rubble', types: ['normal'], floors: [1, 4], rows: [
      '.............',
      '...?~...~?...',
      '.~...r.r...~.',
      '...?.....?...',
      '.~...r.r...~.',
      '...?~...~?...',
      '.............',
    ],
  },
  {
    id: 'veins', types: ['normal'], floors: [1, 4], rows: [
      '.............',
      '...!.....!...',
      '....!...!....',
      '.~.........~.',
      '....!...!....',
      '...!.....!...',
      '.............',
    ],
  },
  {
    id: 'checker', types: ['normal'], floors: [1, 4], rows: [
      '.............',
      '...?.?.?.?...',
      '.............',
      '...?.?K?.?...',
      '.............',
      '...?.?.?.?...',
      '.............',
    ],
  },
  {
    id: 'ring', types: ['normal'], floors: [1, 4], rows: [
      '.............',
      '...~~~.~~~...',
      '..~.......~..',
      '..~..r.r..~..',
      '..~.......~..',
      '...~~~.~~~...',
      '.............',
    ],
  },
  {
    id: 'colonnade', types: ['normal'], floors: [1, 4], rows: [
      '...?.....?...',
      '.............',
      '.............',
      '..#.#.K.#.#..',
      '.............',
      '.............',
      '...?.....?...',
    ],
  },
  // ── treasure ──
  {
    id: 'shrine', types: ['treasure'], rows: [
      '.............',
      '.............',
      '....o...o....',
      '......T......',
      '....o...o....',
      '.............',
      '.............',
    ],
  },
  {
    id: 'altar', types: ['treasure'], rows: [
      'R...........R',
      '1...........1',
      '.....r.r.....',
      '......T......',
      '.....r.r.....',
      '1...........1',
      'R...........R',
    ],
  },
  {
    id: 'nook', types: ['treasure'], rows: [
      '.............',
      '..!.......!..',
      '....~...~....',
      '......T......',
      '....~...~....',
      '..!.......!..',
      '.............',
    ],
  },
  // ── boss ──
  {
    id: 'arena', types: ['boss'], rows: [
      '.............',
      '...r..T..r...',
      '.............',
      '..R...H...R..',
      '.............',
      '...r.....r...',
      '.............',
    ],
  },
  {
    id: 'pit', types: ['boss'], rows: [
      '.............',
      '.__...T...__.',
      '.__1......__.',
      '...R..H..R...',
      '.__......1__.',
      '.__.......__.',
      '.............',
    ],
  },
  // ── vault ──
  {
    id: 'cache', types: ['vault'], rows: [
      'C...........C',
      '1...........1',
      '..c.......c..',
      '......T......',
      '..c.......c..',
      '1...........1',
      'C...........C',
    ],
  },
  // ── element rooms: water, fire and lava as the protagonists (docs/design/built/levels/rooms/ELEMENT-ROOMS.md) ──
  {
    // a flooded hall under a barrel vault: deep water on both sides of a causeway, a gallery on
    // each side over the water, reached by brick steps in the corners
    id: 'cistern', floors: [1, 6], types: ['normal'], height: 8, ceiling: 'vault-x', rows: [
      '12.........21',
      '.WWWW...WWWW.',
      '.WWWW...WWWW.',
      '.WWWW.K.WWWW.',
      '.WWWW...WWWW.',
      '.WWWW...WWWW.',
      '12.........21',
    ],
    layers: [{
      y: 2, rows: [
        '..bbb...bbb..',
        '..bbb...bbb..',
        '.............',
        '.............',
        '.............',
        '..bbb...bbb..',
        '..bbb...bbb..',
      ],
    }],
  },
  {
    // a hall of eternal flames in rows: the way through is between them; crates wait along the
    // north and south walls, close enough to kick into the fire
    id: 'hearth', floors: [2, 9], types: ['normal'], height: 6, ceiling: 'vault-z', rows: [
      '...C.....C...',
      '..f.f...f.f..',
      '.............',
      '..f..r.r..f..',
      '.............',
      '..f.f...f.f..',
      '...C.....C...',
    ],
  },
  {
    // an island ringed by a lava moat, four ways across, under a dome
    id: 'moat', floors: [3, 9], types: ['normal'], height: 7, ceiling: 'dome', rows: [
      '.............',
      '.LLLLL.LLLLL.',
      '.L.........L.',
      '...o..K..o...',
      '.L.........L.',
      '.LLLLL.LLLLL.',
      '.............',
    ],
  },
  {
    // water and lava kept apart by a single wall of obsidian: break it (or flood it) and
    // emotion meets old pain
    id: 'steam', floors: [3, 9], types: ['normal'], height: 6, rows: [
      '.............',
      '.wwww.o.LLLL.',
      '.wwww.o.LLLL.',
      '.............',
      '.wwww.o.LLLL.',
      '.wwww.o.LLLL.',
      '.............',
    ],
  },
  {
    // an amphitheatre: brick tiers climb into the four corners around a ring of shallow water;
    // flames burn on the top tier
    id: 'terraces', floors: [1, 5], types: ['normal'], height: 8, rows: [
      '4321.....1234',
      '321.......123',
      '.1...www...1.',
      '....ww.ww....',
      '.1...www...1.',
      '321.......123',
      '4321.....1234',
    ],
    layers: [{
      y: 4, rows: [
        'f...........f',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        'f...........f',
      ],
    }],
  },
  {
    // a cross of shallow water under a dome, braziers burning on four low plinths
    id: 'font', floors: [1, 5], types: ['normal'], height: 8, ceiling: 'dome', rows: [
      '.............',
      '..1...w...1..',
      '......w......',
      '.wwww...wwww.',
      '......w......',
      '..1...w...1..',
      '.............',
    ],
    layers: [{
      y: 1, rows: [
        '.............',
        '..f.......f..',
        '.............',
        '.............',
        '.............',
        '..f.......f..',
        '.............',
      ],
    }],
  },
  {
    // a bridge over a flooded floor: deep water from wall to wall, a brick bridge one step up
    // with stairs at both ends, and a dry centre where the projections gather
    id: 'crossing', floors: [1, 5], types: ['normal'], height: 7, ceiling: 'vault-z', rows: [
      '.............',
      '.WWWWW.WWWWW.',
      '.WWWW...WWWW.',
      '..1WW.K.WW1..',
      '.WWWW...WWWW.',
      '.WWWWW.WWWWW.',
      '.............',
    ],
    layers: [{
      y: 1, rows: [
        '.............',
        '.............',
        '.............',
        '...bb...bb...',
        '.............',
        '.............',
        '.............',
      ],
    }],
  },
  {
    id: 'sluice', floors: [1, 4], types: ['normal'], height: 6, rows: [
      '..===........',
      '..===....?...',
      '.c===........',
      '.c===........',
      '.c===........',
      '..===....?...',
      '..===........',
    ],
  },
  {
    id: 'balcony', floors: [2, 5], types: ['normal'], weight: 2, height: 6, ceiling: 'vault-z', rows: [
      '3...........3',
      '.............',
      '.............',
      '.............',
      '.............',
      '.............',
      '3...........3',
    ],
    layers: [{
      y: 3, rows: [
        'bbbbbbbbbbbbb',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        'bbbbbbbbbbbbb',
      ],
    }],
  },
  {
    id: 'lava-bridge', floors: [3, 5], types: ['normal'], height: 7, ceiling: 'cave', rows: [
      '...ll........',
      '...ll..c.....',
      '...ll........',
      '...ll........',
      '...llc.......',
      '...ll........',
      '...ll....?...',
    ],
    layers: [{
      y: 1, rows: [
        '.............',
        '.............',
        '.............',
        '..bbbb.......',
        '.............',
        '.............',
        '.............',
      ],
    }],
  },
  {
    id: 'sunken-court', floors: [1, 4], types: ['normal'], height: 6, rows: [
      '=====...=====',
      '=_===..._====',
      '..c.....==_..',
      '........===..',
      '..c.....===..',
      '===_=...=====',
      '=====...=====',
    ],
  },
  {
    id: 'warren', floors: [2, 5], types: ['normal'], height: 7, ceiling: 'cave', rows: [
      '.............',
      '.....X.X.....',
      '.............',
      '.i.X..K..X.i.',
      '.............',
      '.....X.X.....',
      '.............',
    ],
  },
  {
    id: 'cave-lake', floors: [3, 5], types: ['normal'], height: 8, ceiling: 'cave', rows: [
      '.............',
      '.WWWWW.WWWWW.',
      '.WWWWW.WWWWW.',
      '..r.......r..',
      '.WWWWW.WWWWW.',
      '.WWWWW.WWWWW.',
      '.............',
    ],
  },
  {
    id: 'crate-stacks', floors: [1, 3], types: ['normal'], weight: 2, height: 6, ceiling: 'stepped', rows: [
      '....C...C....',
      '.............',
      '..cc.....cc..',
      '.............',
      '..cc.....cc..',
      '.............',
      '....C...C....',
    ],
  },
  {
    id: 'roofed-garden', floors: [2, 5], types: ['normal'], height: 6, ceiling: 'vault-z', rows: [
      '3...........3',
      '...dd...dd...',
      '.............',
      '.............',
      '.............',
      '...dd...dd...',
      '3...........3',
    ],
    layers: [{
      y: 3, rows: [
        'dddddd.dddddd',
        'dddddd.dddddd',
        'dddddd.dddddd',
        'dddddd.dddddd',
        'dddddd.dddddd',
        'dddddd.dddddd',
        'dddddd.dddddd',
      ],
    }],
  },
  {
    id: 'dig-field', floors: [1, 4], types: ['normal'], height: 6, rows: [
      '.............',
      '._._._._._._.',
      '.............',
      '._d.d...d.d_.',
      '.............',
      '._._._._._._.',
      '.............',
    ],
  },
  {
    id: 'ore-vein', floors: [1, 5], types: ['normal'], height: 6, rows: [
      '.............',
      '...i.....i...',
      '....i...i....',
      '..i.......i..',
      '....i...i....',
      '...i.....i...',
      '.............',
    ],
  },
  {
    id: 'obsidian-maze', floors: [4, 5], types: ['normal'], height: 8, ceiling: 'pointed-x', rows: [
      '.............',
      '...oo...oo...',
      '.............',
      '..XXX.K.XXX..',
      '.............',
      '...oo...oo...',
      '.............',
    ],
  },
  // ── element treasure, vault, boss and start rooms ──
  {
    // the practice waits on an island of dry stone inside a ring of shallow water
    id: 'spring', types: ['treasure'], height: 7, ceiling: 'dome', rows: [
      '.............',
      '...wwwwwww...',
      '..ww.....ww..',
      '..w...T...w..',
      '..ww.....ww..',
      '...wwwwwww...',
      '.............',
    ],
  },
  {
    // a kept room: braziers on four pillars, lava in the corners, the practice in the middle
    id: 'reliquary', floors: [3, 9], types: ['vault'], height: 7, ceiling: 'vault-x', rows: [
      'll.........ll',
      'l..2.....2..l',
      '.............',
      '......T......',
      '.............',
      'l..2.....2..l',
      'll.........ll',
    ],
    layers: [{
      y: 2, rows: [
        '.............',
        '...f.....f...',
        '.............',
        '.............',
        '.............',
        '...f.....f...',
        '.............',
      ],
    }],
  },
  {
    // the boss's room as a caldera: lava pools around the arena, braziers on pillars
    id: 'caldera', floors: [3, 9], types: ['boss'], height: 8, ceiling: 'dome', rows: [
      'LLL.......LLL',
      'LL.2..T..2.LL',
      '.............',
      '......H......',
      '.............',
      'LL.2.....2.LL',
      'LLL.......LLL',
    ],
    layers: [{
      y: 2, rows: [
        '.............',
        '...f.....f...',
        '.............',
        '.............',
        '.............',
        '...f.....f...',
        '.............',
      ],
    }],
  },
  {
    // a gentle start: shallow pools to learn wading, under a high vault
    id: 'well', types: ['start'], height: 7, ceiling: 'vault-x', rows: [
      'ww.........ww',
      'w...........w',
      '.............',
      '......P......',
      '.............',
      'w...........w',
      'ww.........ww',
    ],
  },
  // ── the roots (floor 0): the teaching layout, one room per cell, in the order they are reached (the book's panels hang on them) ──
  // Door approaches: rows 0/6 columns 5–7 (north, south) and columns 0/12 rows 2–4 (west, east).
  // A room "needs building" when walking alone can't join them (walkParts): trenches three wide
  // between columns, walls between rows.
  {
    id: 'roots-hall', types: ['start'], floors: [0, 0], rows: [
      'd...........d',
      '.~.........~.',
      '.............',
      '......P......',
      '.............',
      '.~.........~.',
      'd...........d',
    ],
  },
  {
    // a wall of brick between you and the south door: break through it
    id: 'roots-dig', types: ['normal'], floors: [0, 0], weight: 3, rows: [
      '.............',
      '.............',
      '.....d.d.....',
      '......K......',
      '.............',
      '#####DDD#####',
      '.............',
    ],
  },
  {
    // a step two blocks high on each side: break a block, pick it up, place it, climb
    id: 'roots-step', types: ['normal'], floors: [0, 0], weight: 3, rows: [
      '.d.2.....2.d.',
      '...2.....2...',
      '...2.....2...',
      '...2..K..2...',
      '...2.....2...',
      '...2.....2...',
      '.d.2.....2.d.',
    ],
  },
  {
    // a trench too wide to jump and too deep to climb: drop in and build your way out
    id: 'roots-pit', types: ['normal'], floors: [0, 0], weight: 3, rows: [
      'd.===...===.d',
      '..===...===..',
      '..===...===..',
      '..===.K.===..',
      '..===...===..',
      '..===...===..',
      'd.===...===.d',
    ],
  },
  {
    // a wide trench: bridge it, one block at a time, placed against the edge in front of you
    id: 'roots-bridge', types: ['normal'], floors: [0, 0], weight: 3, height: 6, rows: [
      '.====...====.',
      '.====.d.====.',
      '.====...====.',
      '.====.K.====.',
      '.====...====.',
      '.====.d.====.',
      '.====...====.',
    ],
  },
  {
    // crates in the way: kick them aside or shoot them
    id: 'roots-crates', types: ['normal'], floors: [0, 0], rows: [
      '..c.c...c.c..',
      '.c.c.c.c.c.c.',
      '..c.c...c.c..',
      '......K......',
      '..c.c...c.c..',
      '.c.c.c.c.c.c.',
      '..c.c...c.c..',
    ],
  },
  {
    // walls of obsidian: too hard to dig with intentions; a bomb opens them (or climb them)
    id: 'roots-seal', types: ['normal'], floors: [0, 0], weight: 3, height: 6, rows: [
      '...X.....X...',
      '.d.X.....X.d.',
      '...E.....E...',
      '...E..K..E...',
      '...E.....E...',
      '.d.X.....X.d.',
      '...X.....X...',
    ],
  },
  {
    id: 'roots-mend', types: ['normal'], floors: [0, 0], rows: [
      '.............',
      '.d.........d.',
      '.............',
      '.....d.d.....',
      '.............',
      '.d.........d.',
      '.............',
    ],
  },
  {
    // shallow pools to wade through, and soil to build with
    id: 'roots-spring', types: ['normal'], floors: [0, 0], height: 7, ceiling: 'dome', rows: [
      'dww.......wwd',
      'ww.........ww',
      '.....www.....',
      '....w...w....',
      '.....www.....',
      'ww.........ww',
      'dww.......wwd',
    ],
  },
  {
    id: 'roots-gift', types: ['treasure'], floors: [0, 0], height: 6, ceiling: 'vault-x', rows: [
      '.............',
      '..d.......d..',
      '....1...1....',
      '......T......',
      '....1...1....',
      '..d.......d..',
      '.............',
    ],
  },
  {
    id: 'roots-door', types: ['boss'], floors: [0, 0], height: 7, ceiling: 'dome', rows: [
      '.............',
      '..d...T...d..',
      '.............',
      '......H......',
      '.............',
      '..d.......d..',
      '.............',
    ],
  },
  // ── the easy layout of the Roots (from page 2 on, docs/design/built/levels/roots/EASY-LAYOUT.md §2):
  //    the six rooms that change. Each is carved in its cell's place (rootsRoomKey names it by its teaching twin). No weight: floor 0 is a fixed plan,
  //    and the half-need-building rule counts these as they are carved (ROOMS.md). Only cells a, b, d, e, f, g
  //    name them (TUTORIAL_CELLS.easy); the other five rooms are the same in both layouts. ──
  {
    id: 'roots-step-easy', types: ['normal'], floors: [0, 0], rows: [
      '.d.........d.',
      '...2.....2...',
      '..121...121..',
      '..121.K.121..',
      '..121...121..',
      '...2.....2...',
      '.d.........d.',
    ],
  },
  {
    id: 'roots-dig-easy', types: ['normal'], floors: [0, 0], rows: [
      '.............',
      '.............',
      '.....d.d.....',
      '......K......',
      '.............',
      'bbbbb...bbbbb',
      '.............',
    ],
  },
  {
    id: 'roots-pit-easy', types: ['normal'], floors: [0, 0], rows: [
      'd.___...___.d',
      '.._._..._._..',
      '..___...___..',
      '......K......',
      '..___...___..',
      '.._._..._._..',
      'd.___...___.d',
    ],
  },
  {
    id: 'roots-bridge-easy', types: ['normal'], floors: [0, 0], height: 6, rows: [
      '._==_..._==_.',
      '._==_.d._==_.',
      '.b..b...b..b.',
      '......K......',
      '.b..b...b..b.',
      '._==_.d._==_.',
      '._==_..._==_.',
    ],
  },
  {
    id: 'roots-crates-easy', types: ['normal'], floors: [0, 0], rows: [
      '.............',
      '.cc.c...c.cc.',
      '.cc.c...c.cc.',
      '.cc...K...cc.',
      '.cc.c...c.cc.',
      '.cc.c...c.cc.',
      '.............',
    ],
  },
  {
    id: 'roots-seal-easy', types: ['normal'], floors: [0, 0], height: 6, rows: [
      '.............',
      '.d.d.....d.d.',
      '...__...__...',
      '..___.K.___..',
      '...__...__...',
      '.d.d.....d.d.',
      '.............',
    ],
  },
  // ── paths of the Tree (floors 1–5): corridors between emanations, most of them built across ──
  {
    // two dry trenches cut the path: east and west are islands until you bridge them
    id: 'path-trench', types: ['path', 'normal'], floors: [1, 9], weight: 3, rows: [
      '..===...===..',
      '..===...===..',
      '.d===...===d.',
      '..===.K.===..',
      '.d===...===d.',
      '..===...===..',
      '..===...===..',
    ],
  },
  {
    // obsidian walls shut the north and south doors off: over them, or through them with a bomb
    id: 'path-wall', types: ['path', 'normal'], floors: [1, 9], weight: 3, height: 7, rows: [
      '.............',
      'XXXXXEEEXXXXX',
      '.............',
      '...d..K..d...',
      '.............',
      'XXXXXEEEXXXXX',
      '.............',
    ],
  },
  {
    // a brick bridge over lava, broken in the middle: finish it
    id: 'path-span', types: ['path', 'normal'], floors: [3, 9], weight: 3, height: 7, ceiling: 'vault-z', rows: [
      '.LLLL...LLLL.',
      '.LLLL...LLLL.',
      '.LLLL...LLLL.',
      '.1LL1.K.1LL1.',
      '.LLLL...LLLL.',
      '.LLLL...LLLL.',
      '.LLLL...LLLL.',
    ],
    layers: [{ y: 1, rows: ['.............', '.............', '.............', '..bb.....bb..', '.............', '.............', '.............'] }],
  },
  {
    // a ford of deep water: swim it, or build stepping stones
    id: 'path-ford', types: ['path'], floors: [1, 9], height: 6, rows: [
      '.............',
      '.WWW.WWW.WWW.',
      '.WWW.WWW.WWW.',
      '.WWW..K..WWW.',
      '.WWW.WWW.WWW.',
      '.WWW.WWW.WWW.',
      '.............',
    ],
  },
  {
    // stepping stones over embers: a lava crossing to the east and the west
    id: 'path-coals', types: ['path', 'normal'], floors: [3, 9], weight: 3, rows: [
      '.LLL.....LLL.',
      '.LLL.r.r.LLL.',
      '.LLL.....L.L.',
      '.LLL..K..LLL.',
      '.LLL.....LLL.',
      '.L.L.r.r.LLL.',
      '.LLL.....LLL.',
    ],
  },
  {
    // brick bulwarks three high at either side: build a step to get over, or dig through
    id: 'bulwarks', types: ['normal'], floors: [1, 4], weight: 3, height: 6, rows: [
      '...3.....3...',
      '...3.....3...',
      '...3.....3...',
      '.dd3..K..3dd.',
      '...3.....3...',
      '...3.....3...',
      '...3.....3...',
    ],
  },
  {
    // a sunken nave: the middle lies two blocks down; the north and south doors stand on ledges
    // you reach only by building back up
    id: 'nave', types: ['normal', 'path'], floors: [1, 5], weight: 3, height: 7, ceiling: 'vault-z', rows: [
      '...r.....r...',
      '#===========#',
      '.===========.',
      '......K......',
      '.===========.',
      '#===========#',
      '...r.....r...',
    ],
  },
  {
    // the gates of the walled city: obsidian walls shut the north and south away, a trench the east;
    // only the west is open, so every other way out is built
    id: 'gates', types: ['normal'], floors: [4, 9], weight: 3, height: 7, ceiling: 'vault-x', rows: [
      '.............',
      'XXXXXaaaXXXXX',
      '.2r....._==..',
      '......K.===..',
      '..r.....===..',
      'XXXXXaaaXXXXX',
      '.............',
    ],
    layers: [
      {
        y: 2, rows: [
          '.............',
          '.............',
          '..b..........',
          '.............',
          '.............',
          '.............',
          '.............',
        ],
      },
      {
        y: 3, rows: [
          '.............',
          '.............',
          '...b.........',
          '.............',
          '...b.........',
          '.............',
          '.............',
        ],
      },
    ],
  },
  // ── big rooms (L3): footprints of two cells; their doors are those of their first cell ──
  {
    // the great pit (floor 5): the crown spreads east into a hall of still water and braziers; its
    // middle opens a 4×4 shaft into the next layer of the world
    id: 'abyss', types: ['boss'], floors: [5, 5], size: [2, 1], mirror: false, height: 8, ceiling: 'vault-x', rows: [
      '...............WW.........WW',
      '...r.......r...W....2.2....W',
      '............................',
      '......H.............T.......',
      '............................',
      '...r.......r...W....2.2....W',
      '...............WW.........WW',
    ],
    layers: [{ y: 2, rows: [
      '............................',
      '....................f.f.....',
      '............................',
      '............................',
      '............................',
      '....................f.f.....',
      '............................',
    ] }],
  },
  {
    // Nine cells make one continuous arena. Its only doorway is on the outer south wall.
    id: 'central-temple', types: ['boss'], floors: [5, 5], size: [3, 3], home: [1, 1],
    mirror: false, height: 8, ceiling: 'cross', bossStart: 'far',
    rows: Array.from({ length: 25 }, (_, z) => z === 12 ? '.'.repeat(21) + 'H' + '.'.repeat(21)
      : z === 3 ? '.'.repeat(21) + 'T' + '.'.repeat(21) : '.'.repeat(43)),
  },
  {
    // an antechamber split by a river of lava: the doors are walled off north and south, and the
    // key may wait across the river
    id: 'antechamber', types: ['normal'], floors: [6, 9], size: [2, 1], mirror: false, weight: 3, height: 7, nooks: [[21, 3, 0]], rows: [
      '.............LLL..d.....d...',
      'XXXXXXXXXXXXXLLL............',
      '.............LLL....rr......',
      '......K......LLL.....K......',
      '.............LLL....rr......',
      'XXXXXXXXXXXXXLLL............',
      '.............LLL..d.....d...',
    ],
  },
  {
    // the giants' well: trenches cut the west and east doors off, and below an obsidian wall a ring
    // of pits guards whatever lies at the bottom
    id: 'giants-well', types: ['normal'], floors: [7, 9], size: [1, 2], mirror: false, weight: 3, height: 8, ceiling: 'dome', nooks: [[6, 11, 0]], rows: [
      '..===...===..',
      '..===...===..',
      '.d==_...===d.',
      '..===.K.===..',
      '.d===...===d.',
      '.2===...=_=2.',
      '.............',
      'XXXXXaaaXXXXX',
      '.............',
      '.d.====_===..',
      '...=......=..',
      '...=..K...=..',
      '...=......=..',
      '...========..',
      '...r.....r...',
      '.............',
    ],
    layers: [
      {
        y: 2, rows: [
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.b.........b.',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
        ],
      },
      {
        y: 3, rows: [
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '..b.......b..',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
        ],
      },
      {
        y: 4, rows: [
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '...b.....b...',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
        ],
      },
    ],
  },
  // ── L7: rooms bigger than their cell, new ceilings, deep holes (docs/architecture/LEVELS.md §10) ──
  {
    // a long gallery under a pointed vault: its far half is a plateau three high, riddled with holes five
    // deep; pillars to jump across, and the key at the bottom of a well (jump down, build your way out)
    id: 'long-gallery', types: ['normal', 'path'], floors: [1, 3], size: [2, 1], weight: 2, height: 8, ceiling: 'pointed-x', nooks: [[25, 3, 0]], rows: [
      '...............1233333333333',
      '...............123=3=3=3====',
      '.d..........d..123==========',
      '...#.....#.....1233=3=3==K==',
      '.d..........d..123==========',
      '...............123=3=3=3====',
      '...............1233333333333',
    ],
  },
  {
    // limbo's cloister: a walk around a sunken garth two blocks down, under crossing vaults; the doors
    // open onto the walk, the garth is a trap you build out of
    id: 'cloister', types: ['normal', 'path'], floors: [1, 2], weight: 2, height: 7, ceiling: 'cross', rows: [
      '....d...d....',
      '..=========..',
      '..=========..',
      '.............',
      '..=========..',
      '..=========..',
      '....d...d....',
    ],
  },
  {
    // the winds: a hall two cells long cut by three obsidian walls, each with a plug where a door would be.
    // A stair of terraces climbs the player's side of the last wall to a brick block that stands on its top:
    // from there the walk runs over the obsidian and drops down on the far side (a one-way drop, as the ramparts)
    id: 'wind-hall', types: ['normal', 'path'], floors: [2, 3], size: [2, 1], weight: 2, height: 8, ceiling: 'cross', nooks: [[21, 2, 0]], rows: [
      '...d.......dX.....X...44X...',
      '............X.....X....4X...',
      '............a.....a..K.3X...',
      '............a.....a....2X...',
      '............a.43..a....12d..',
      '............X.....X.....X...',
      '...d.......dX..d..X.....X...',
    ],
    layers: [
      {
        y: 4, rows: [
          '....................b.bb....',
          '............................',
          '.........................b..',
          '............................',
          '.............b..............',
          '............................',
          '............................',
        ],
      },
    ],
  },
  {
    // a stepped well: the room drops south into a second cell where terraces climb in a spiral around a
    // pit five deep; the key waits on the floor of the pit
    id: 'stepped-well', types: ['normal', 'path'], floors: [2, 4], size: [1, 2], weight: 2, height: 8, ceiling: 'stepped', nooks: [[6, 12, 0]], rows: [
      '...d.....d...',
      '.............',
      '.............',
      '.............',
      '.............',
      '...#.....#...',
      '.............',
      '.............',
      '.............',
      '1.33333333321',
      '2_==========2',
      '3=3=======3=3',
      '3=====K=====3',
      '3=3=======3=3',
      '3===========3',
      '3333333333333',
    ],
  },
  {
    // the rain: the room opens east into a drowned nave, deep water from wall to wall with a line of
    // stepping stones; galleries along the walls, the key on an island at the far end
    id: 'drowned-nave', types: ['normal', 'path'], floors: [3, 4], size: [2, 1], weight: 2, height: 8, ceiling: 'vault-x', nooks: [[26, 3, 0]], rows: [
      '...c.......c...2WWWWWWWWWWW2',
      '...............WWWWWWWWWWWWW',
      '...w.....w.....W.WWrWWrWWWWW',
      '.................WWWWWWWW.K.',
      '...w.....w.....W.WWrWWrWWWWW',
      '...............WWWWWWWWWWWWW',
      '...c.......c...2WWWWWWWWWWW2',
    ],
    layers: [
      { y: 2, rows: [
        '............................',
        '................bbbbbbbbbbb.',
        '............................',
        '............................',
        '............................',
        '................bbbbbbbbbbb.',
        '............................',
      ] },
    ],
  },
  {
    // the weights: a strongroom that runs on into a second cell packed solid with great blocks two high;
    // the key waits in a chamber at their heart: break or climb your way in
    id: 'strongroom', types: ['normal', 'path'], floors: [4, 5], size: [2, 1], weight: 2, height: 7, ceiling: 'stepped', nooks: [[25, 3, 0]], rows: [
      '....R...R......XXXXXXXXXXXXX',
      '................22222222222X',
      '................22222222...X',
      '...R.....R......22222222.K.X',
      '................22222222...X',
      '................22222222222X',
      '....R...R......XXXXXXXXXXXXX',
    ],
  },
  {
    // the marsh: the room breaks into a low cavern of rock, irregular, under an uneven roof: still water
    // and dips of mud, and the key on a hummock across the deep channel
    id: 'styx-cavern', types: ['normal', 'path'], floors: [5, 6], size: [2, 1], weight: 2, height: 7, ceiling: 'cave', nooks: [[21, 3, 0]], rows: [
      '.............      ..dd..   ',
      '.__.......__...  ..__WW__.. ',
      '............... .._WWWWW_.. ',
      '.................._WWKWW_...',
      '............... .._WWWWW_.. ',
      '.__.......__...  ..__WW__.. ',
      '.............      ..dd..   ',
    ],
  },
  {
    // a crown that spreads into the cell beside it: a long dome, the way down at its heart, the boss's
    // practice on a dais at the far end
    id: 'crown-hall', types: ['boss'], floors: [1, 4], size: [2, 1], weight: 2, height: 8, ceiling: 'dome', rows: [
      '............................',
      '...r.....r........2.........',
      '..................1...1.....',
      '......H..............1T..2..',
      '......................1..1..',
      '...r.....r........2.........',
      '..................1.........',
    ],
  },
  {
    // the deep circles' boss hall (floors 6–8; floor 9 is the Shadow's `mirror-hall`): the caldera spread over two cells, open ground round
    // the way down and the boss's practice at the far end between lava pools and braziers on pillars
    id: 'caldera-hall', types: ['boss'], floors: [6, 8], size: [2, 1], height: 8, ceiling: 'dome', rows: [
      '...............LLL.......LLL',
      '...r......r....LL.2.....2.LL',
      '............................',
      '......H...............T.....',
      '............................',
      '...r......r....LL.2.....2.LL',
      '...............LLL.......LLL',
    ],
    layers: [{ y: 2, rows: [
      '............................',
      '..................f.....f...',
      '............................',
      '............................',
      '............................',
      '..................f.....f...',
      '............................',
    ] }],
  },
  {
    // a chasm: the room's second cell is a plateau of trim broken by holes five deep, joined by a bridge
    // of single blocks with gaps you jump; the key at the bottom of the deepest hole
    id: 'chasm', types: ['normal', 'path'], floors: [6, 9], size: [1, 2], weight: 3, height: 8, ceiling: 'cave', nooks: [[6, 14, 0]], rows: [
      '...d.....d...',
      '.............',
      '.............',
      '......K......',
      '.............',
      '.............',
      '.d.........d.',
      '.............',
      '.............',
      '12333333333.1',
      '3==========_3',
      '3=3=3=3=3=3=3',
      '3===========3',
      '3===========3',
      '3=====K=====3',
      '3===========3',
    ],
  },
  {
    // the walls of Dis: a hall in two cells, a ditch of lava between them and graves of flame beyond;
    // the key lies among the graves
    id: 'dis-hall', types: ['normal', 'path'], floors: [6, 7], size: [2, 1], weight: 2, height: 7, ceiling: 'pointed-x', nooks: [[23, 3, 0]], rows: [
      '...r.....r...LLL.f.f.f.f.f..',
      '.............LLL............',
      '.............LLL.f.f.f.f.f..',
      '.............LLL.......K....',
      '.............LLL.f.f.f.f.f..',
      '.............LLL............',
      '...r.....r...L.L.f.f.f.f.f..',
    ],
  },
  {
    // bastions: towers of trim three high in the four corners, each ringed by holes five deep, under a
    // pointed vault; a vantage over the fight for whoever climbs the stair
    id: 'bastions', types: ['normal', 'path'], floors: [1, 5], height: 8, ceiling: 'pointed-z', rows: [
      '33=2.....2=33',
      '3==1.....1==3',
      '.............',
      '......K......',
      '.............',
      '3==1.....1==3',
      '33=2.....2=33',
    ],
  },
  // ── challenge rooms: three waves every time you enter (any hostile floor) ──
  {
    // an open ring with four low walls to hide behind
    id: 'gauntlet', types: ['challenge'], floors: [1, 9], height: 6, ceiling: 'dome', rows: [
      '.............',
      '...rr...rr...',
      '.............',
      '....R.K.R....',
      '.............',
      '...rr...rr...',
      '.............',
    ],
  },
  {
    // a pit in the middle: projections that fall in come back out; you can too, with a block
    id: 'colosseum', types: ['challenge'], floors: [1, 9], height: 7, ceiling: 'vault-x', rows: [
      '...r.....r...',
      '....=====....',
      '...==...==...',
      '...=..K..=...',
      '...==...==...',
      '....==_==....',
      '...r.....r...',
    ],
  },
  // ── the circles (floors 1–9): themed rooms that ask to be built across ──
  {
    // limbo: grey ledges over dry trenches, nothing to hurt you, nowhere to stand still
    id: 'limbo', types: ['normal'], floors: [1, 2], weight: 3, height: 6, rows: [
      '..==_...===..',
      '..===.r.===..',
      '.r===...==_..',
      '.._==.K.===..',
      '..===..._==r.',
      '..===.r.===..',
      '..===...===..',
    ],
  },
  {
    // the winds: walls tall as the room, a gallery high above; the way across is up there
    id: 'gale', types: ['normal'], floors: [2, 3], weight: 3, height: 8, ceiling: 'vault-x', rows: [
      '...#.....#...',
      '...#.....#...',
      '...a.....a...',
      '..da..K..ad..',
      '..2a..5..a...',
      '...4.....#...',
      '...#.....#...',
    ],
    layers: [
      {
        y: 2, rows: [
          '.............',
          '..........b..',
          '.............',
          '.............',
          '.............',
          '..b..........',
          '.............',
        ],
      },
      {
        y: 3, rows: [
          '..........b..',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '..b..........',
        ],
      },
      {
        y: 4, rows: [
          '.............',
          '.............',
          '.............',
          '.............',
          '....b...b....',
          '.............',
          '.............',
        ],
      },
    ],
  },
  {
    // the rain: shallow water everywhere, walls of crates to burn or break
    id: 'downpour', types: ['normal'], floors: [3, 4], weight: 3, rows: [
      'w.w.w...w.w.w',
      'CC1CCCCCCCCCC',
      '.w.w.w.w.w.w.',
      '..w...K...w..',
      '.w.w.w.w1w.w.',
      'CCCCCCCCCC1CC',
      'w.w.w...w.w.w',
    ],
  },
  {
    // the weights: heavy walls quarter the room; every way out goes over them
    id: 'weights', types: ['normal'], floors: [4, 5], weight: 3, height: 7, rows: [
      '.............',
      'XXXXXaaaXXXXX',
      '..X.......X..',
      '..a.2dKd2.a..',
      '..X.......X..',
      'XXXXXaaaXXXXX',
      '.............',
    ],
    layers: [
      {
        y: 2, rows: [
          '.............',
          '.............',
          '....b........',
          '.............',
          '........b....',
          '.............',
          '.............',
        ],
      },
      {
        y: 3, rows: [
          '.............',
          '.............',
          '...b.........',
          '.............',
          '.........b...',
          '.............',
          '.............',
        ],
      },
    ],
  },
  {
    // the marsh: deep water and lava side by side, kept apart by obsidian; break it and emotion
    // turns the lava's edge to stone
    id: 'marsh', types: ['normal'], floors: [5, 6], height: 7, ceiling: 'dome', rows: [
      '.............',
      '.WWWW.o.LLLL.',
      '.WWWW.o.LLLL.',
      '.WWWW.K.LLLL.',
      '.WWWW.o.LLLL.',
      '.WWWW.o.LLLL.',
      '.............',
    ],
  },
  {
    // the tombs: rows of open graves of flame, and tomb walls between you and the north and south doors
    id: 'tombs', types: ['normal'], floors: [6, 7], weight: 3, height: 6, ceiling: 'vault-z', rows: [
      '.............',
      '#XXXXaaaXXXX#',
      '.f2f.f.f.f.f.',
      '..r...K...r..',
      '.f.f.f.f.f.f.',
      '#XXXXaaaXXXX#',
      '.............',
    ],
    layers: [
      {
        y: 2, rows: [
          '.............',
          '.............',
          '.b...........',
          '.............',
          '.b...........',
          '.............',
          '.............',
        ],
      },
    ],
  },
  {
    // the river: two bands of lava from wall to wall; bridge them
    id: 'river', types: ['normal'], floors: [7, 8], weight: 3, height: 7, rows: [
      '..LLL...LLL..',
      '..LLL...LLL..',
      '.rLLL...LLL..',
      '..LLL.K.LLL..',
      '..LLL...LLLr.',
      '..LLL...LLL..',
      '..LLL...LLL..',
    ],
  },
  {
    // the ditches: trench after trench; one-block ledges between them
    id: 'ditches', types: ['normal'], floors: [8, 9], weight: 3, height: 6, rows: [
      '.===r....===.',
      '.===.===.===.',
      '.===.=_=.==_.',
      '._==..K..===.',
      '.===._==._==.',
      '.==_.===.===.',
      '.===.....===.',
    ],
  },
  {
    // the cold bottom: deep, still water walled in by obsidian (ice comes later)
    id: 'cocytus', types: ['normal'], floors: [9, 9], weight: 3, height: 8, ceiling: 'dome', rows: [
      'WW.........WW',
      '##XXXaaaXXX##',
      '.WWWW3..WWWW.',
      '.WWW12K..WWW.',
      '.WWWW...WWWW.',
      '##XXXaaaXXX##',
      'WW.........WW',
    ],
    layers: [
      {
        y: 3, rows: [
          '.............',
          '.............',
          '.b..b........',
          '.............',
          '.b...........',
          '.............',
          '.............',
        ],
      },
    ],
  },
  {
    // a practice on an island in lava: the bridge to it is yours
    id: 'islet', types: ['treasure'], floors: [3, 9], height: 7, ceiling: 'dome', rows: [
      '.............',
      '.LLLLLLLLLLL.',
      '.LLL.....LLL.',
      '.LLL..T..LLL.',
      '.LLL.....LLL.',
      '.LLLLLLLLLLL.',
      '.............',
    ],
  },
  // ── the Wanderer's room (WANDERER.md, WANDERER_TEMPLATE) ──
  WANDERER_TEMPLATE,
  // ── the layouts of issue #115 (src/content/room-layouts.ts) ──
  ...LAYOUTS_115,
  ...FLOOR_ROOMS,
];

/** The Roots' plan cells: the teaching template of each, and (for the six rooms that change from page 2) the
 *  easy template the easy layout carves instead (EASY-LAYOUT §2, §7). */
export const TUTORIAL_CELLS: Record<string, { template: string; flipZ?: boolean; maxQuality?: number; easy?: string }> = {
  S: { template: 'roots-hall' },
  B: { template: 'roots-door', maxQuality: 4 },
  T: { template: 'roots-gift', maxQuality: 3 },
  a: { template: 'roots-step', easy: 'roots-step-easy' },
  b: { template: 'roots-dig', flipZ: true, easy: 'roots-dig-easy' },
  c: { template: 'roots-mend' },
  d: { template: 'roots-pit', easy: 'roots-pit-easy' },
  e: { template: 'roots-bridge', easy: 'roots-bridge-easy' },
  f: { template: 'roots-seal', easy: 'roots-seal-easy' },
  g: { template: 'roots-crates', easy: 'roots-crates-easy' },
  h: { template: 'roots-spring' },
};

/**
 * The key a Roots room is known by: the teaching template id of its plan cell, in both layouts (EASY-LAYOUT §7).
 * The book, the sight sets and the page stone name rooms by it; `RoomInfo.template` is the easy id in the easy layout.
 */
export function rootsRoomKey(gx: number, gz: number): string {
  const cell = TUTORIAL_CELLS[TUTORIAL_LAYOUT[gz]?.[gx] ?? '.'];
  if (!cell) throw new Error(`rootsRoomKey: cell ${gx},${gz} is not a Roots room`);
  return cell.template;
}

/** Solid stacks per character: material and height in blocks. */
export const CELL_STACK: Record<string, { m: number; h: number }> = {
  r: { m: MAT.stone, h: 1 }, R: { m: MAT.stone, h: 2 },
  c: { m: MAT.crate, h: 1 }, C: { m: MAT.crate, h: 2 },
  o: { m: MAT.obsidian, h: 1 }, d: { m: MAT.dirt, h: 1 },
  i: { m: MAT.ore, h: 1 }, '#': { m: MAT.brick, h: ROOM_H },
  b: { m: MAT.brick, h: 1 }, t: { m: MAT.rootbark, h: 1 },
  // X: obsidian up to two blocks under the ceiling; its real height is set when the room is carved
  X: { m: MAT.obsidian, h: ROOM_H - 2 },
  // D and E: a door-shaped plug of dirt (three blocks) set in a '#' or an 'X' wall, so a wall that
  // seals the room still shows where a door would be and gives way to the softest material
  D: { m: MAT.dirt, h: 3 }, E: { m: MAT.dirt, h: 3 },
  1: { m: MAT.brick, h: 1 }, 2: { m: MAT.brick, h: 2 }, 3: { m: MAT.brick, h: 3 }, 4: { m: MAT.brick, h: 4 }, 5: { m: MAT.brick, h: 5 }, 6: { m: MAT.brick, h: 6 },
};

/** What stands above a plug's dirt: its wall's material, and how many blocks it stops under the ceiling. */
export const CELL_PLUG: Record<string, { m: number; under: number }> = {
  D: { m: MAT.brick, under: 0 }, E: { m: MAT.obsidian, under: 2 },
};

export const CELL_ARCH: Record<string, { m: number; under: number }> = { A: CELL_PLUG.D, a: CELL_PLUG.E };
export const ARCH_H = 3;

/** Element cells (docs/architecture/ELEMENTS.md §9): `depth` blocks dug below the floor and filled
 *  with a source, or an eternal flame standing on the floor (depth 0). `_` digs a dry dip. */
export const CELL_ELEMENT: Record<string, { el: 'water' | 'lava' | 'fire' | null; depth: number; ice?: boolean }> = {
  w: { el: 'water', depth: 1 }, W: { el: 'water', depth: 2 }, '=': { el: null, depth: 2 },
  l: { el: 'lava', depth: 1 }, L: { el: 'lava', depth: 2 },
  f: { el: 'fire', depth: 0 }, _: { el: null, depth: 1 },
  v: { el: null, depth: 3 }, V: { el: 'water', depth: 3 },
  z: { el: null, depth: 0, ice: true }, Z: { el: 'water', depth: 2, ice: true },
};

/** Characters a layer may use: single blocks, a flame, or nothing. */
export const LAYER_CHARS = new Set(['.', 'r', 'c', 'o', 'd', 'i', 'b', 't', 'f', 'w']);

/** Not room: the rock stays (a template's irregular outline). */
export const ROCK = ' ';

/** Characters that mark something but leave the tile walkable. */
export const MARKERS = new Set(['.', 'P', 'K', 'T', 'H']);

/** Decor slots, rolled per room (src/content/tables/rooms.ts). Treated as solid by every rule. */
export const DECOR_CHARS = new Set(['?', '~', '!']);

/** Tiles in front of each door, as [col, row]. They must stay walkable. */
export const DOOR_APPROACH: Record<'N' | 'S' | 'E' | 'W', [number, number][]> = {
  N: [[5, 0], [6, 0], [7, 0]],
  S: [[5, 6], [6, 6], [7, 6]],
  W: [[0, 2], [0, 3], [0, 4]],
  E: [[12, 2], [12, 3], [12, 4]],
};

const BOSS_CLEAR = new Set(['.', 'H', 'T', 'K']);

const REQUIRED: Partial<Record<RoomType, string[]>> = { start: ['P'], treasure: ['T'], vault: ['T'], boss: ['H', 'T'] };

export function validateTemplate(t: RoomTemplate): string[] {
  const errs: string[] = [];
  const [TW, TD] = templateDims(t);
  const [SX, SZ] = t.size ?? [1, 1], [HX, HZ] = t.home ?? [0, 0];
  const templeFootprint = t.id === 'central-temple' && SX === 3 && SZ === 3;
  if (!templeFootprint && ![SX, SZ].every(n => Number.isInteger(n) && n >= 1 && n <= 2)) errs.push(`${t.id}: size must be 1–2 cells each way`);
  // a vault's shell turns to obsidian box by box: it keeps to one cell
  if (t.types.includes('vault') && SX * SZ > 1) errs.push(`${t.id}: a vault keeps to one cell`);
  if (!(HX >= 0 && HX < SX && HZ >= 0 && HZ < SZ)) errs.push(`${t.id}: home ${HX},${HZ} is outside its size`);
  const [CC, CR] = centreOf(t);
  if (t.rows.length !== TD) errs.push(`${t.id}: ${t.rows.length} rows (expected ${TD})`);
  t.rows.forEach((r, i) => {
    if (r.length !== TW) errs.push(`${t.id}: row ${i} is ${r.length} wide (expected ${TW})`);
    for (const ch of r) if (!MARKERS.has(ch) && !CELL_STACK[ch] && !DECOR_CHARS.has(ch) && !CELL_ELEMENT[ch] && !CELL_ARCH[ch] && ch !== ROCK) errs.push(`${t.id}: unknown character "${ch}"`);
  });
  for (const [side, tiles] of Object.entries(doorApproach(t))) {
    for (const [c, r] of tiles) {
      const ch = t.rows[r]?.[c];
      if (ch !== undefined && !MARKERS.has(ch)) errs.push(`${t.id}: tile ${c},${r} in front of the ${side} door is blocked ("${ch}")`);
    }
  }
  if (t.types.includes('boss')) {
    t.rows.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch !== 'H') return;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        const near = t.rows[r + dr]?.[c + dc];
        if (near !== undefined && !BOSS_CLEAR.has(near)) errs.push(`${t.id}: the boss's floor is blocked ("${near}") within two blocks of its hole`);
      }
    }));
  }
  const all = t.rows.join('');
  for (const type of t.types) {
    for (const need of REQUIRED[type] ?? []) if (!all.includes(need)) errs.push(`${t.id}: ${type} rooms need a "${need}"`);
  }
  for (const mark of ['P', 'T', 'H']) if (all.split(mark).length > 2) errs.push(`${t.id}: at most one "${mark}"`);
  if (all.includes('P') && (all.includes('T') || all.includes('H'))) errs.push(`${t.id}: a start room can't hold a pedestal or the hole`);
  const walk = (c: number, r: number) => MARKERS.has(t.rows[r]?.[c] ?? '#');
  // the pedestal must be reachable from at least one side (the item is taken by walking up to it)
  t.rows.forEach((r, ri) => {
    const c = r.indexOf('T');
    if (c >= 0 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => walk(c + dc, ri + dr)))
      errs.push(`${t.id}: the pedestal can't be reached from any side`);
  });
  // projections materialise on the centre tile of normal rooms
  if ((t.types.includes('normal') || t.types.includes('path') || t.types.includes('challenge')) && !walk(CC, CR)) errs.push(`${t.id}: the centre tile (${CC},${CR}) must be walkable (projections spawn there)`);
  // the home cell is the room on the map: rock never fills it
  for (let r = 0; r < ROOM_D; r++) for (let c = 0; c < ROOM_W; c++) if (t.rows[CR - 3 + r]?.[CC - 6 + c] === ROCK) { errs.push(`${t.id}: rock (" ") inside the home cell at ${CC - 6 + c},${CR - 3 + r}`); r = ROOM_D; break; }
  // the 2×2 shaft: from the H tile in boss rooms, onto the P tile in start rooms. It is carved at
  // +1 on each world axis, so a mirrored template reaches the other way in template space.
  const flips = t.mirror === false ? [[1, 1]] : [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  const shaft = (c: number, r: number) => flips.flatMap(([sx, sz]) => [[0, 0], [sx, 0], [0, sz], [sx, sz]].map(([dc, dr]) => [c + dc, r + dr]));
  const shaftTiles: number[][] = [];
  for (const mark of ['H', 'P']) t.rows.forEach((r, ri) => {
    const c = r.indexOf(mark);
    if (c < 0) return;
    // start rooms are never mirrored
    const tiles = mark === 'P' ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dc, dr]) => [c + dc, ri + dr]) : shaft(c, ri);
    shaftTiles.push(...tiles);
    if (!tiles.every(([x, z]) => walk(x, z))) errs.push(`${t.id}: the 2×2 shaft tiles at "${mark}" must be clear`);
    // the boss's pedestal never stands on the shaft (it would hang over the hole)
    if (mark === 'H' && tiles.some(([x, z]) => t.rows[z]?.[x] === 'T')) errs.push(`${t.id}: the pedestal can't stand on the 2×2 shaft`);
  });
  errs.push(...validateVolume(t, shaftTiles));
  if (t.circuit) errs.push(...validateCircuit(t));
  errs.push(...validateNooks(t));
  // the shaft lands on P and opens at H: both at the centre, which every flip keeps in place
  for (const mark of ['P', 'H']) t.rows.forEach((row, r) => { const c = row.indexOf(mark); if (c >= 0 && (c !== CC || r !== CR)) errs.push(`${t.id}: "${mark}" must be at the centre (${CC},${CR})`); });
  // building puzzles never trap: you land in a start room you can walk out of, and the projections
  // materialise where they can reach at least one door
  if (t.rows.length === TD && t.rows.every(r => r.length === TW)) {
    const parts = walkParts(t);
    // a puzzle you solve by building carries its own material: soft blocks you can break and carry
    // (the room's brick walls work too, but a puzzle shouldn't send you digging into them)
    if (needsBuilding(t) && !/[dDEcCrRbt1-6?~#i]/.test(t.rows.join('') + (t.layers ?? []).map(l => l.rows.join('')).join('')))
      errs.push(`${t.id}: it needs building but holds nothing to build with`);
    if (t.types.includes('start') && new Set(parts.values()).size > 1) errs.push(`${t.id}: a start room must never need building`);
    // the great pit opens 4×4 around a wide crown's H: keep that clear too
    if (t.types.includes('boss') && t.size) for (let r = CR - 1; r <= CR + 2; r++) for (let c = CC - 1; c <= CC + 2; c++)
      if (!MARKERS.has(t.rows[r]?.[c] ?? '#') || t.rows[r][c] === 'T') errs.push(`${t.id}: the great pit's 4×4 shaft (columns ${CC - 1}–${CC + 2}, rows ${CR - 1}–${CR + 2}) must be clear`);
    // the great pit's 4×4 shaft lands on the centre of a start room: keep it clear
    if (t.types.includes('start')) for (let r = CR - 1; r <= CR + 2; r++) for (let c = CC - 1; c <= CC + 2; c++)
      if (!MARKERS.has(t.rows[r]?.[c] ?? '#')) errs.push(`${t.id}: the start room's 4×4 centre (columns ${CC - 1}–${CC + 2}, rows ${CR - 1}–${CR + 2}) must be clear for the great pit`);
    const centre = parts.get('centre');
    if (centre !== undefined && !['N', 'S', 'E', 'W'].some(d => parts.get(d) === centre)) errs.push(`${t.id}: the centre must reach at least one door on foot (projections spawn there)`);
  }
  return errs;
}

function validateNooks(t: RoomTemplate): string[] {
  const errs: string[] = [];
  for (const [c, r, h] of t.nooks ?? []) {
    const ch = t.rows[r]?.[c];
    if (ch === undefined || ch === ROCK) errs.push(`${t.id}: the nook ${c},${r} is outside the room`);
    else if ('PTH'.includes(ch) || DECOR_CHARS.has(ch) || CELL_ELEMENT[ch]?.el) errs.push(`${t.id}: the nook ${c},${r} lies on "${ch}"`);
    else if (!standLevels(t, c, r).includes(h)) errs.push(`${t.id}: nothing can stand at height ${h} of the nook ${c},${r}`);
    if (Object.values(doorApproach(t)).some(tiles => tiles!.some(([dc, dr]) => dc === c && dr === r))) errs.push(`${t.id}: the nook ${c},${r} is in front of a door`);
  }
  return errs;
}

/** The rules for a `circuit` (the Wanderer's loop, RoomTemplate.circuit): closed, walkable, no cell twice, every door on it. */
function validateCircuit(t: RoomTemplate): string[] {
  const errs: string[] = [];
  const loop = t.circuit ?? [];
  if (t.types.length) errs.push(`${t.id}: a circuit room holds no projections, so its types stay empty`);
  if (loop.length < 4) errs.push(`${t.id}: a circuit needs at least four cells`);
  if (new Set(loop.map(([c, r]) => `${c},${r}`)).size !== loop.length) errs.push(`${t.id}: a circuit visits a cell twice`);
  loop.forEach(([c, r], i) => {
    const ch = t.rows[r]?.[c];
    if (ch === undefined || !MARKERS.has(ch)) errs.push(`${t.id}: circuit cell ${c},${r} is not walkable ("${ch ?? 'outside'}")`);
    const [nc, nr] = loop[(i + 1) % loop.length];
    if (Math.abs(nc - c) + Math.abs(nr - r) !== 1) errs.push(`${t.id}: circuit cell ${c},${r} is not next to the cell after it (${nc},${nr})`);
  });
  for (const tiles of Object.values(doorApproach(t))) for (const [c, r] of tiles ?? []) {
    if (!loop.some(([lc, lr]) => lc === c && lr === r)) errs.push(`${t.id}: the door approach ${c},${r} is not on the circuit`);
  }
  return errs;
}

/**
 * The rules for height and elements (docs/design/built/levels/rooms/HEIGHT-AND-CEILINGS.md, docs/design/built/levels/rooms/ELEMENT-ROOMS.md): rooms stay inside their band, layers
 * never block a doorway, the spawn column, the pedestal or the shaft, and nothing reacts on load
 * (water next to lava, a flame next to something that burns).
 */
function validateVolume(t: RoomTemplate, shaftTiles: number[][]): string[] {
  const errs: string[] = [];
  const h = t.height ?? ROOM_H;
  if (t.floors && !(t.floors[0] <= t.floors[1] && t.floors[0] >= 0)) errs.push(`${t.id}: floors ${t.floors.join('–')} is not a range`);
  // the tutorial floor is a friend: no fire, no lava, no deep water there
  if (!t.floors || t.floors[0] === 0) for (const ch of 'lLfW') if (t.rows.join('').includes(ch) || (t.layers ?? []).some(l => l.rows.join('').includes(ch)))
    errs.push(`${t.id}: "${ch}" can hurt: keep it off the tutorial floor (floors from 1)`);
  if (!Number.isInteger(h) || h < ROOM_H || h > MAX_ROOM_H) errs.push(`${t.id}: height ${h} (must be ${ROOM_H}–${MAX_ROOM_H}: rooms never reach the floor above)`);
  if (t.ceiling && t.ceiling !== 'flat' && h === ROOM_H) errs.push(`${t.id}: a ${t.ceiling} ceiling needs a height above ${ROOM_H}`);
  for (const ch of t.rows.join('')) if (CELL_ELEMENT[ch] && CELL_ELEMENT[ch].depth > MAX_PIT) errs.push(`${t.id}: "${ch}" digs deeper than ${MAX_PIT}`);
  // what reacts the moment the room is carved
  const at = (rows: string[], c: number, r: number) => rows[r]?.[c] ?? '#';
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const burns = new Set(['c', 'C', 't', '?']);
  const check = (rows: string[], where: string) => rows.forEach((row, r) => [...row].forEach((ch, c) => {
    const el = CELL_ELEMENT[ch]?.el;
    for (const [dc, dr] of N4) {
      const n = at(rows, c + dc, r + dr), nel = CELL_ELEMENT[n]?.el;
      if (el === 'water' && nel === 'lava') errs.push(`${t.id}: water next to lava at ${c},${r}${where} (they would react on load)`);
      if (el === 'fire' && burns.has(n)) errs.push(`${t.id}: a flame next to something that burns at ${c},${r}${where}`);
    }
  }));
  check(t.rows, '');
  // two blocks of headroom over anything you stand on, under the vault or dome at that tile
  const [VW, VD] = templateDims(t);
  const roof = (c: number, r: number) => h - (ROOM_H < h ? (h - ROOM_H) - ceilingAt(t.ceiling ?? 'flat', h - ROOM_H, c, r, VW, VD) : 0);
  t.rows.forEach((row, r) => [...row].forEach((ch, c) => {
    const s = CELL_STACK[ch];
    if (s && !'#XDE'.includes(ch) && s.h + 2 > roof(c, r)) errs.push(`${t.id}: "${ch}" at ${c},${r} leaves less than two blocks under the ceiling`);
  }));
  const seen = new Set<number>();
  for (const [li, layer] of (t.layers ?? []).entries()) {
    const where = ` (layer ${li})`;
    if (!Number.isInteger(layer.y) || layer.y < 1 || layer.y > h - 3) errs.push(`${t.id}: layer ${li} at y ${layer.y} (must be 1–${h - 3}: two blocks of headroom above it)`);
    if (seen.has(layer.y)) errs.push(`${t.id}: two layers at y ${layer.y}`);
    seen.add(layer.y);
    const [LW, LD] = templateDims(t);
    if (layer.rows.length !== LD || layer.rows.some(r => r.length !== LW)) errs.push(`${t.id}: layer ${li} must be ${LD} rows of ${LW}`);
    for (const ch of layer.rows.join('')) if (!LAYER_CHARS.has(ch)) errs.push(`${t.id}: layer ${li} can't use "${ch}"`);
    check(layer.rows, where);
    const clear = (c: number, r: number) => at(layer.rows, c, r) === '.';
    // doorways are 3 high: layers under that height keep the approach tiles free
    if (layer.y < DOOR_HEIGHT) for (const [side, tiles] of Object.entries(doorApproach(t))) for (const [c, r] of tiles!)
      if (!clear(c, r)) errs.push(`${t.id}: layer ${li} blocks the ${side} door at ${c},${r}`);
    // the spawn column, the pedestal (its practice floats above it) and the shaft stay open all the way up
    if ((t.types.includes('normal') || t.types.includes('path')) && layer.y < DOOR_HEIGHT && !clear(...centreOf(t))) errs.push(`${t.id}: layer ${li} covers the centre tile (projections spawn there)`);
    t.rows.forEach((row, r) => { const c = row.indexOf('T'); if (c >= 0 && layer.y <= 3 && !clear(c, r)) errs.push(`${t.id}: layer ${li} covers the pedestal`); });
    for (const [c, r] of shaftTiles) if (!clear(c, r)) errs.push(`${t.id}: layer ${li} blocks the 2×2 shaft at ${c},${r}`);
    // a layer block must stand on something or span between supports: no floating single blocks
    layer.rows.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch !== '.' && t.rows[r]?.[c] === ROCK) errs.push(`${t.id}: layer ${li} puts a block in the rock at ${c},${r}`);
      if (ch === 'w') { if (!heldWater(t, c, r, layer.y)) errs.push(`${t.id}: layer ${li} water at ${c},${r} would spill: it needs a block or water right under it and a block, a wall or water on its four sides`); return; }
      if (ch === '.' || ch === 'f') return;
      const below = layer.y === 1 ? t.rows[r][c] : '.';
      const held = CELL_STACK[below] || N4.some(([dc, dr]) => solidAt({ ...t, layers: [] }, c + dc, r + dr, layer.y)) || N4.some(([dc, dr]) => at(layer.rows, c + dc, r + dr) !== '.' && at(layer.rows, c + dc, r + dr) !== '#');
      if (!held) errs.push(`${t.id}: layer ${li} has a lone floating block at ${c},${r}`);
    }));
    // a flame on a layer burns on top of a terrace that reaches it (a brazier on a pillar)
    layer.rows.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === 'f' && CELL_STACK[t.rows[r][c]]?.h !== layer.y) errs.push(`${t.id}: layer ${li} flame at ${c},${r} needs a terrace ${layer.y} high under it`);
    }));
  }
  return errs;
}

/** Extra blocks of air above ROOM_H at a tile, for a ceiling of `rise` extra blocks. */
export function ceilingAt(shape: CeilingShape, rise: number, col: number, row: number, w = ROOM_W, d = ROOM_D): number {
  if (rise <= 0) return 0;
  const u = (col + 0.5 - w / 2) / (w / 2), v = (row + 0.5 - d / 2) / (d / 2);
  const arc = (a: number) => Math.sqrt(Math.max(0, 1 - a * a));
  // a pointed arch: two arcs meeting at a ridge, steeper than a round barrel
  const point = (a: number) => Math.max(0, 1 - Math.abs(a)) ** 0.6;
  const p = shape === 'flat' ? 1
    : shape === 'vault-x' ? arc(v)
    : shape === 'vault-z' ? arc(u)
    : shape === 'pointed-x' ? point(v)
    : shape === 'pointed-z' ? point(u)
    : shape === 'cross' ? Math.max(arc(u), arc(v))
    : shape === 'stepped' ? Math.floor((1 - Math.max(Math.abs(u), Math.abs(v))) * (rise + 1)) / rise
    // an uneven roof, full height over the middle
    : shape === 'cave' ? Math.max(0, Math.min(1, arc(Math.min(1, Math.hypot(u, v))) * 1.3 - 0.3 * hash3(0x5ca7e, col >> 1, 0, row >> 1)))
    : arc(Math.min(1, Math.hypot(u, v)));
  return Math.max(0, Math.min(rise, Math.round(rise * p)));
}

/** Doorways are this many blocks high (src/world/floor.ts DOOR_H). */
const DOOR_HEIGHT = 3;

/** Template cell after optional mirroring. */
export function cellAt(t: RoomTemplate, col: number, row: number, flipX: boolean, flipZ: boolean): string {
  const c = flipX ? t.rows[0].length - 1 - col : col;
  const r = flipZ ? t.rows.length - 1 - row : row;
  return t.rows[r][c];
}

// ───────────────────────── reachability: does a room need building? ─────────────────────────

function solidAt(t: RoomTemplate, c: number, r: number, y: number): boolean {
  const ch = t.rows[r]?.[c];
  if (ch === undefined || ch === ROCK || '#DE'.includes(ch)) return true;
  if (ch === 'X') return y < (t.height ?? ROOM_H) - 2;
  if (CELL_ARCH[ch]) return y >= ARCH_H && y < (t.height ?? ROOM_H) - CELL_ARCH[ch].under;
  if ((CELL_STACK[ch]?.h ?? 0) > y) return true;
  return !!CELL_STACK[layerAt(t, c, r, y)];
}

function layerAt(t: RoomTemplate, c: number, r: number, y: number): string {
  return t.layers?.find(l => l.y === y)?.rows[r]?.[c] ?? '.';
}

function heldWater(t: RoomTemplate, c: number, r: number, y: number): boolean {
  if ((CELL_STACK[t.rows[r]?.[c]]?.h ?? 0) > y || t.rows[r]?.[c] === ROCK) return false;
  if (!solidAt(t, c, r, y - 1) && layerAt(t, c, r, y - 1) !== 'w') return false;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dc, dr]) => solidAt(t, c + dc, r + dr, y) || layerAt(t, c + dc, r + dr, y) === 'w');
}

/** Standing levels (blocks above the floor) on one tile, walking only; empty = you can't stand there. */
function standLevels(t: RoomTemplate, col: number, row: number): number[] {
  const h = t.height ?? ROOM_H;
  const ch = t.rows[row][col];
  let ground: number | null;
  const el = CELL_ELEMENT[ch];
  if (ch === '#' || ch === ROCK) ground = null;
  else if (ch === 'X') ground = h - 2;
  // shallow water: you wade on its bottom; deep water: you swim at the surface and can climb out
  else if (el?.ice) ground = 0;
  else if (el) ground = el.el === 'lava' || el.el === 'fire' ? null : el.el === 'water' ? (el.depth === 1 ? -1 : 0) : -el.depth;
  else if (CELL_STACK[ch]) ground = CELL_STACK[ch].h;
  else if (DECOR_CHARS.has(ch) || ch === 'T') ground = 1;
  else ground = 0;
  const out: number[] = [];
  if (CELL_ARCH[ch]) return ch === 'a' && h - 2 > ARCH_H ? [0, h - 2] : [0];
  const pool = (t.layers ?? []).filter(l => l.rows[row]?.[col] === 'w').map(l => l.y);
  if (pool.length) {
    const under = Math.min(...(t.layers ?? []).filter(l => !'.f'.includes(l.rows[row]?.[col] ?? '.')).map(l => l.y));
    if (ground !== null && under - ground >= 2) out.push(ground);
    ground = pool.length > 1 ? Math.max(...pool) + 1 : pool[0];
  }
  const tops = (t.layers ?? []).filter(l => l.rows[row]?.[col] && !'.fw'.includes(l.rows[row][col]) && l.y >= (pool.length ? Math.max(...pool) : 0)).map(l => l.y + 1);
  // the ground counts if there is headroom under the lowest layer block above it
  if (ground !== null && (tops.length === 0 || Math.min(...tops) - 1 - ground >= 2)) out.push(ground);
  for (const y of tops) if (y <= h - 2) out.push(y);
  return out;
}

/**
 * The walk rules (LEVELS §5.2) from one standing state: the states one step or jump away on foot. A step
 * goes up one block at most and down any height; a jump clears one tile (or two, the second as a step)
 * to the same level or lower, over nothing taller than a step. Ordered: the first move of each direction first.
 */
function walkEdges(t: RoomTemplate): { levels: number[][][]; next: (c: number, r: number, i: number) => [number, number, number][] } {
  const [W, D] = [t.rows[0].length, t.rows.length];
  const levels: number[][][] = [];
  for (let r = 0; r < D; r++) { levels.push([]); for (let c = 0; c < W; c++) levels[r].push(standLevels(t, c, r)); }
  const maxAt = (c: number, r: number) => (levels[r]?.[c]?.length ? Math.max(...levels[r][c]) : (t.rows[r]?.[c] === '#' || t.rows[r]?.[c] === ROCK ? Infinity : -Infinity));
  const next = (c: number, r: number, i: number) => {
    const out: [number, number, number][] = [];
    const a = levels[r][c][i];
    // jumps clear a gap of one tile; two is too marginal to count on (review L2 point 4)
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let dist = 1; dist <= 2; dist++) {
      const nc = c + dc * dist, nr = r + dr * dist;
      if (nc < 0 || nr < 0 || nc >= W || nr >= D) break;
      // a jump (dist 2–3) needs nothing in the way taller than a step
      if (dist > 1) {
        let clear = true;
        for (let k = 1; k < dist; k++) if (maxAt(c + dc * k, r + dr * k) > a + 1) clear = false;
        if (!clear) break;
      }
      levels[nr][nc].forEach((b, j) => { if (dist === 1 ? b - a <= 1 : b <= a) out.push([nc, nr, j]); });
    }
    return out;
  };
  return { levels, next };
}

/**
 * Which parts of a room can reach each other on foot (docs/architecture/LEVELS.md §5.2): steps of up
 * to one block, any drop, and jumps over gaps of up to two tiles to the same height or lower. Fire
 * and lava block; water is swum. Returns the part id of every key tile (door approaches, the
 * centre, markers); a room **needs building** when they are not all in one part.
 */
export function walkParts(t: RoomTemplate): Map<string, number> {
  const [W, D] = [t.rows[0].length, t.rows.length];
  const { levels, next } = walkEdges(t);
  const id = (c: number, r: number, i: number) => `${c},${r},${i}`;
  const part = new Map<string, number>();
  let nextPart = 0;
  for (let r0 = 0; r0 < D; r0++) for (let c0 = 0; c0 < W; c0++) levels[r0][c0].forEach((_, i0) => {
    if (part.has(id(c0, r0, i0))) return;
    const p = nextPart++;
    const q: [number, number, number][] = [[c0, r0, i0]];
    part.set(id(c0, r0, i0), p);
    while (q.length) {
      const [c, r, i] = q.pop()!;
      for (const [nc, nr, j] of next(c, r, i)) {
        if (part.has(id(nc, nr, j))) continue;
        part.set(id(nc, nr, j), p);
        q.push([nc, nr, j]);
      }
    }
  });
  // key tiles: the middle of each door approach, the centre, and the markers
  const keys = new Map<string, number>();
  const at = (name: string, c: number, r: number) => {
    const ls = levels[r][c];
    if (!ls.length) return;
    keys.set(name, part.get(id(c, r, ls.indexOf(Math.min(...ls))))!);
  };
  for (const [side, tiles] of Object.entries(doorApproach(t))) tiles!.forEach(([c, r], i) => at(i === 1 ? side : `${side}${i}`, c, r));
  if (t.types.includes('normal') || t.types.includes('path')) at('centre', ...centreOf(t));
  t.rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'P' || ch === 'H' || ch === 'K') at(ch, c, r); }));
  // the pedestal is taken from a tile beside it: the best-placed side counts
  t.rows.forEach((row, r) => { const c = row.indexOf('T'); if (c >= 0) for (const [dc, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (levels[r + dr]?.[c + dc]?.length) { at('T', c + dc, r + dr); break; } });
  return keys;
}

/**
 * The tiles a player reaches on foot from a tile of the template as carved with these flips, following the walk
 * forward (the steps and jumps of `walkEdges` from each standing state of `from`). Returns the `col,row` keys reached.
 */
export function walkReach(t: RoomTemplate, flipX: boolean, flipZ: boolean, from: [number, number]): Set<string> {
  const { levels, next } = walkEdges(flipped(t, flipX, flipZ));
  const [c0, r0] = from;
  const seen = new Set<string>();
  const queue: [number, number, number][] = (levels[r0]?.[c0] ?? []).map((_, i) => [c0, r0, i] as [number, number, number]);
  const states = new Set(queue.map(s => s.join()));
  while (queue.length) {
    const [c, r, i] = queue.pop()!;
    seen.add(`${c},${r}`);
    for (const [nc, nr, j] of next(c, r, i)) {
      const key = `${nc},${nr},${j}`;
      if (!states.has(key)) { states.add(key); queue.push([nc, nr, j]); }
    }
  }
  return seen;
}

const edgeMemo = new WeakMap<RoomTemplate, ReturnType<typeof walkEdges>>();
const wayMemo = new Map<string, [number, number, number][] | null>();

const MIRROR_X: Record<string, string> = { E: 'W', W: 'E' }, MIRROR_Z: Record<string, string> = { N: 'S', S: 'N' };

export function wayAcross(t: RoomTemplate, flipX: boolean, flipZ: boolean, from: string, to: string): [number, number, number][] | null {
  const drawn = (end: string) => (flipX && MIRROR_X[end]) || (flipZ && MIRROR_Z[end]) || end;
  const way = wayAsDrawn(t, drawn(from), drawn(to)), W = t.rows[0].length, D = t.rows.length;
  return way && way.map(([c, r, h]) => [flipX ? W - 1 - c : c, flipZ ? D - 1 - r : r, h]);
}

function wayAsDrawn(t: RoomTemplate, from: string, to: string): [number, number, number][] | null {
  const key = `${t.id}|${from}|${to}`;
  const known = wayMemo.get(key);
  if (known !== undefined) return known;
  let walk = edgeMemo.get(t);
  if (!walk) edgeMemo.set(t, walk = walkEdges(t));
  const { levels, next } = walk;
  const state = (end: string) => {
    const r = t.rows.findIndex(row => row.includes(end));
    const at = doorApproach(t)[end as 'N']?.[1] ?? (r < 0 ? undefined : [t.rows[r].indexOf(end), r]);
    const all = at ? levels[at[1]][at[0]] : [];
    return all.length ? `${at![0]},${at![1]},${all.indexOf(Math.min(...all))}` : '';
  };
  const start = state(from), goal = state(to), came = new Map(start ? [[start, '']] : []);
  for (const s of came.keys()) {
    if (s === goal) break;
    const [c, r, i] = s.split(',').map(Number);
    for (const step of next(c, r, i)) if (!came.has(step.join())) came.set(step.join(), s);
  }
  let way: [number, number, number][] | null = null;
  if (goal && came.has(goal)) {
    way = [];
    for (let s = goal; s; s = came.get(s)!) {
      const [c, r, i] = s.split(',').map(Number), last = way[0];
      if (last && Math.abs(last[0] - c) + Math.abs(last[1] - r) === 2) way.unshift([(last[0] + c) / 2, (last[1] + r) / 2, levels[r][c][i]]);
      way.unshift([c, r, levels[r][c][i]]);
    }
  }
  wayMemo.set(key, way);
  return way;
}

/** True when walking alone can't join every key tile of the room: you have to break and place. */
export function needsBuilding(t: RoomTemplate): boolean {
  return new Set(walkParts(t).values()).size > 1;
}

// ───────────────────────── open corners: where projections spawn (issue #115) ─────────────────────────

/** Tiles from a cell's side walls (columns) and from its north and south walls (rows) that make a corner zone. */
export const CORNER_COLS = 3;
export const CORNER_ROWS = 2;
/** How far into a tall block a line of sight must pass to be hidden (a graze shows most of the body). */
const GRAZE = 0.2;
/** Loose blocks and decor slots: never in a corner zone. Terraces, walls, elements, pits and rock may fill one. */
const CORNER_CLUTTER = /[rRcCdiot?~!]/;

/** Room types where projections spawn on the floor: their corners must stay open (docs/design/built/levels/rooms/LAYOUT-RULES.md). */
const SPAWN_TYPES: readonly RoomType[] = ['normal', 'path', 'challenge', 'boss'];

/**
 * Where a template hides projections or snags the player (LAYOUT-RULES §2). Projections spawn on any open floor tile
 * of the room away from its doors and the player (`pickSpawnCell`), which in practice means its corners. Three rules:
 *
 * 1. **No notch**: no open floor tile is closed on three or four sides by blocks, decor slots, the pedestal, rock or
 *    walls, at least one of them a block, slot or pedestal (a dead-end pocket a projection spawns into and a player
 *    snags on). Walls alone make the end of a corridor, which is in plain sight along it.
 * 2. **Corners in sight**: every open floor tile in a corner zone of a cell (CORNER_COLS × CORNER_ROWS at each of its
 *    corners) that can be walked to from that cell's centre is in line of sight of the centre over anything lower
 *    than two blocks. Tiles behind a wall you must build through (a compartment) only answer to rule 1.
 *
 * Returns one message per broken tile; empty when the room is clean. Floor 0 (the Roots) holds no projections.
 */
export function spawnPockets(t: RoomTemplate): string[] {
  if (!t.types.some(ty => SPAWN_TYPES.includes(ty))) return [];
  const errs: string[] = [];
  const [W, D] = templateDims(t);
  const at = (c: number, r: number) => t.rows[r]?.[c];
  const open = (ch: string | undefined) => ch !== undefined && MARKERS.has(ch) && ch !== 'T';
  const solid = (ch: string | undefined) => ch === undefined || ch === ROCK || ch === 'T' || !!CELL_STACK[ch] || DECOR_CHARS.has(ch);
  // the doorway itself is open: a door approach tile is not closed on its door side
  const doorSide = new Map<string, string>();
  for (const [side, tiles] of Object.entries(doorApproach(t))) for (const [c, r] of tiles!) doorSide.set(`${c},${r}`, side);
  const OUT: Record<string, [number, number]> = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
  for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) {
    if (!open(at(c, r))) continue;
    const ds = doorSide.get(`${c},${r}`);
    const sides = Object.entries(OUT).filter(([s]) => s !== ds).map(([, [dc, dr]]) => at(c + dc, r + dr));
    const closed = sides.filter(ch => ch !== '1' && solid(ch)).length;
    // walls alone (the room's, a '#' or 'X' wall, rock) make a corridor's end, not a pocket: a block makes the notch
    if (closed >= 3 && sides.some(ch => solid(ch) && ch !== undefined && ch !== ROCK && !'#XDE'.includes(ch))) errs.push(`${t.id}: a notch at ${c},${r} (closed on ${closed} sides): projections spawn hidden there`);
  }
  // tall enough to hide a projection from the middle of the room
  const hides = (ch: string | undefined) => ch === undefined || ch === ROCK || '#XDE'.includes(ch) || (CELL_STACK[ch]?.h ?? 0) >= 2;
  const sees = (ax: number, az: number, bc: number, br: number) => {
    const bx = bc + 0.5, bz = br + 0.5, n = Math.ceil(Math.hypot(bx - ax, bz - az) * 6);
    for (let i = 1; i < n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, c = Math.floor(x), r = Math.floor(z);
      if ((c === bc && r === br) || !hides(at(c, r))) continue;
      // a line that only grazes a block's edge still shows most of a projection's body
      if (Math.min(x - c, c + 1 - x, z - r, r + 1 - z) < GRAZE) continue;
      return false;
    }
    return true;
  };
  const { levels, next } = walkEdges(t);
  const walled = (c: number, r: number) => !!CELL_ARCH[at(c, r)!] || hides(at(c, r));
  // the four corners of the room's space, each seen from the centre of the cell it lies in
  for (const [right, bottom] of [[false, false], [true, false], [false, true], [true, true]]) {
    const cols = [...Array(CORNER_COLS).keys()].map(i => (right ? W - 1 - i : i));
    const rows = [...Array(CORNER_ROWS).keys()].map(i => (bottom ? D - 1 - i : i));
    const cc = (right ? W - ROOM_W : 0) + 6, cr = (bottom ? D - ROOM_D : 0) + 3;
    for (const r of rows) for (const c of cols) {
      const ch = at(c, r)!;
      // a run of blocks from wall to wall is a wall (the crate walls of the rain), not clutter
      const wall = [...t.rows[r]].every(x => x === ROCK || solid(x)) || t.rows.every(row => row[c] === ROCK || solid(row[c]));
      if (CORNER_CLUTTER.test(ch) && !wall) errs.push(`${t.id}: "${ch}" at ${c},${r} clutters a corner (loose blocks and decor slots stay out of the corners)`);
    }
    if (!levels[cr]?.[cc]?.length) continue;
    // the floor tiles walked to from the cell's centre and back (steps, drops and short jumps): a ledge you can only
    // drop onto is a place of its own, like a compartment behind a wall
    const flood = (from: [number, number, number]) => {
      const seen = new Set<string>([from.join()]);
      const q = [from];
      while (q.length) {
        const [x, y, k] = q.pop()!;
        for (const st of next(x, y, k)) if (!seen.has(st.join()) && levels[st[1]][st[0]][st[2]] < 2 && !walled(st[0], st[1]) && !walled((x + st[0]) >> 1, (y + st[1]) >> 1)) { seen.add(st.join()); q.push(st); }
      }
      return seen;
    };
    const home: [number, number, number] = [cc, cr, levels[cr][cc].indexOf(Math.min(...levels[cr][cc]))];
    const out = flood(home);
    const roundTrip = (c: number, r: number) => {
      const k = levels[r]?.[c]?.indexOf(0) ?? -1;
      return k >= 0 && out.has(`${c},${r},${k}`) && flood([c, r, k]).has(home.join());
    };
    for (const r of rows) for (const c of cols) {
      if (!open(at(c, r)) || !roundTrip(c, r)) continue;
      if (!sees(cc + 0.5, cr + 0.5, c, r)) errs.push(`${t.id}: corner tile ${c},${r} is hidden from the centre ${cc},${cr} by something two blocks high`);
    }
  }
  return [...new Set(errs)];
}

/** A template as carved with these flips (rows and layers mirrored), for checks on real rooms. */
export function flipped(t: RoomTemplate, flipX: boolean, flipZ: boolean): RoomTemplate {
  if (!flipX && !flipZ) return t;
  const flipRows = (rows: string[]) => rows.map((_, r) => [...rows[0]].map((__, c) => cellAt({ ...t, rows }, c, r, flipX, flipZ)).join(''));
  const [sx, sz] = t.size ?? [1, 1], [hx, hz] = t.home ?? [0, 0];
  const home: [number, number] = [flipX ? sx - 1 - hx : hx, flipZ ? sz - 1 - hz : hz];
  return { ...t, home, rows: flipRows(t.rows), layers: t.layers?.map(l => ({ ...l, rows: flipRows(l.rows) })) };
}

const partsMemo = new Map<string, Map<string, number>>();

/**
 * Does this carved room need building between the doors it really has (and its centre)? The walk
 * check of the template as carved (its flips), restricted to the sides that got a door
 * (docs/architecture/LEVELS.md §7.3). Memoized per template and flips.
 */
export function needsBuildingIn(t: RoomTemplate, flipX: boolean, flipZ: boolean, sides: readonly string[]): boolean {
  const key = `${t.id}|${+flipX}|${+flipZ}`;
  let parts = partsMemo.get(key);
  if (!parts) partsMemo.set(key, parts = walkParts(flipped(t, flipX, flipZ)));
  const ids = new Set<number>();
  for (const [name, part] of parts) {
    const side = name.replace(/[0-9]$/, '');
    if ((side === 'N' || side === 'S' || side === 'E' || side === 'W') && !sides.includes(side)) continue;
    ids.add(part);
  }
  return ids.size > 1;
}

/**
 * The standing tiles of a room, as carved with these flips, from which a door approach cannot be reached on
 * foot (EASY-LAYOUT §9.1). Unlike `needsBuilding`, which joins parts both ways, this follows the walk one way:
 * from each tile, the states reachable by the steps and jumps of `walkEdges`, so a pit with no way out is
 * stranded even though it touches the room above. `sides` limits the doors checked (default: every side the
 * template has). Returns the [col, row] of each stranded tile once; an empty list means every tile walks to
 * every door.
 */
export function strandedTiles(t: RoomTemplate, flipX = false, flipZ = false, sides?: readonly string[]): [number, number][] {
  const ft = flipped(t, flipX, flipZ);
  const { levels, next } = walkEdges(ft);
  const targets: { side: string; states: string }[] = [];
  for (const [side, tiles] of Object.entries(doorApproach(ft))) {
    if (sides && !sides.includes(side)) continue;
    const states: string[] = [];
    for (const [c, r] of tiles!) levels[r]?.[c]?.forEach((_, i) => states.push(`${c},${r},${i}`));
    targets.push({ side, states: states.join(';') });
  }
  const out = new Map<string, [number, number]>();
  levels.forEach((row, r) => row.forEach((ls, c) => ls.forEach((_, i) => {
    // every standing state of this tile, followed one way until no new state is reached
    const seen = new Set<string>([`${c},${r},${i}`]);
    const queue: [number, number, number][] = [[c, r, i]];
    while (queue.length) {
      const [x, y, k] = queue.pop()!;
      for (const [nc, nr, j] of next(x, y, k)) {
        const key = `${nc},${nr},${j}`;
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push([nc, nr, j]);
      }
    }
    const stranded = targets.some(g => !g.states.split(';').some(s => seen.has(s)));
    if (stranded) out.set(`${c},${r}`, [c, r]);
  })));
  return [...out.values()];
}
