import { MAT } from '../content/materials';
import type { PalToken } from '../content/palette';
import { unit, type WallSide } from './dressing-plan';
import { root } from './home-architecture';
import type { Pen, Prop, RoomKit } from './home-kit';
import {
  at, barrel, board, basin, bed, bookcase, books, candle, CLAY, cushion, drawing, DRAWINGS, FERN, hearth, hungLantern, INDIGO, kite, lantern, larder,
  LINEN, loaf, mended, mushroomSeat, nightWindow, ovalRug, pack, pegs, PLUM, potPlant, potRack, ROOT, roundDoor, rugTile, sack, shelf, starMap, stool, table,
  toolWall, toyBoat, washing, type Weave,
} from './home-props';
import type { FloorMood } from './room-light';

const STONE = ['mat.oldbark.dark', 'mat.oldbark.base', 'mat.oldbark.hi'] as const;
const METAL = 'copper.base';
const PATCH = [FERN, LINEN, CLAY];
export const ALLY_MOOD: FloorMood = { ambient: 0.15, fire: 'light.gold', reach: 1.3, energy: 0.95 };
const LANTERN_HEIGHT = 3.6;
const BARE: ReadonlySet<number> = new Set([
  MAT.crate, MAT.ore, MAT.copperore, MAT.tinore, MAT.quicksilverore, MAT.leadore, MAT.pedestal,
  MAT.chest, MAT.chestopen, MAT.alembic, MAT.kitchen, MAT.root, MAT.cavemoss,
]);

const plaster = (p: Pen, y0: number, y1: number, tok: PalToken) => p(-0.5, y0, 0, 0.5, y1, 0.012, tok);

const floorboards = (seed: number, c: number, r: number): Prop => p => {
  p(-0.5, 0, -0.5, 0.5, 0.004, 0.5, 'mat.crate.outline');
  for (let b = 0; b < 2; b++) {
    const row = r * 2 + b, along = c + 5 + (row + 2) * 3 % 5, run = Math.floor(along / 5), start = along % 5 === 0;
    p(-0.5 + (start ? 0.03 : 0), 0.004, -0.5 + b * 0.5, 0.5, 0.015, -0.03 + b * 0.5, unit(seed, row, run) < 0.5 ? 'mat.bough.dark' : 'mat.loam.dark');
  }
};

const chimney = (h: number): Prop => p => {
  const [dark, base, hi] = STONE, n = Math.max(1, Math.round(h / 0.28));
  for (let j = 0; j < n; j++) { const e = j % 2 ? 0.02 : 0; p(-0.56 + e, j * h / n, 0, 0.56 - e, (j + 1) * h / n, 0.3 - e, [base, dark, hi, base][j % 4]!); }
};

export const homely = (material: number): boolean => !BARE.has(material);

type SceneId = 'hearth' | 'bed' | 'table' | 'larder' | 'books' | 'wash' | 'workshop' | 'cushions' | 'play' | 'threshold';

export interface AllyTheme { readonly scenes: readonly SceneId[]; readonly soft: Weave; readonly other: Weave }

export const ALLY_THEMES: Readonly<Record<string, AllyTheme>> = {
  inertia: { scenes: ['bed', 'books', 'cushions'], soft: INDIGO, other: LINEN },
  insatiable: { scenes: ['table', 'larder', 'cushions'], soft: CLAY, other: FERN },
  hoard: { scenes: ['larder', 'workshop', 'table'], soft: FERN, other: CLAY },
  verdict: { scenes: ['books', 'cushions', 'table'], soft: INDIGO, other: CLAY },
  'old-rule': { scenes: ['books', 'play', 'table'], soft: PLUM, other: LINEN },
  downpour: { scenes: ['wash', 'cushions', 'bed'], soft: INDIGO, other: LINEN },
  overwhelm: { scenes: ['wash', 'bed', 'books'], soft: FERN, other: INDIGO },
  furnace: { scenes: ['workshop', 'table', 'cushions'], soft: CLAY, other: LINEN },
  resistance: { scenes: ['workshop', 'cushions', 'larder'], soft: CLAY, other: FERN },
  grudge: { scenes: ['cushions', 'table', 'books'], soft: PLUM, other: FERN },
  'many-faces': { scenes: ['play', 'cushions', 'bed'], soft: FERN, other: CLAY },
  impostor: { scenes: ['play', 'bed', 'table'], soft: INDIGO, other: CLAY },
  'threshold-guardian': { scenes: ['threshold', 'table', 'cushions'], soft: FERN, other: INDIGO },
  shadow: { scenes: ['bed', 'books', 'play', 'table'], soft: INDIGO, other: PLUM },
};
const DEFAULT_THEME: AllyTheme = { scenes: ['table', 'books', 'cushions'], soft: FERN, other: CLAY };

export interface AllyRoom {
  readonly boss: string;
  readonly hx: number;
  readonly hz: number;
  readonly doors: Readonly<Partial<Record<'N' | 'S' | 'E' | 'W', number>>>;
  readonly keep: (x: number, z: number) => boolean;
}

const SIDES: readonly WallSide[] = ['z-', 'z+', 'x-', 'x+'];
const TURN: Readonly<Record<WallSide, number>> = { 'z-': 0, 'x-': 1, 'z+': 2, 'x+': 3 };
const RAIL = 4.25;
const HALL = 500;
const alongX = (side: WallSide) => side === 'z-' || side === 'z+';

class Stand {
  constructor(readonly k: RoomKit, readonly side: WallSide, readonly u: number, private readonly room: AllyRoom) {}

  point(along: number, out: number): readonly [number, number] {
    const { w, d } = this.k.room, a = this.u + along;
    switch (this.side) {
      case 'z-': return [a, out];
      case 'z+': return [a, d - out];
      case 'x-': return [out, a];
      case 'x+': return [w - out, a];
    }
  }

  wall(along: number, v: number, w: number, h: number, prop: Prop) { return this.k.wall(this.side, this.u + along, v, w, h, prop); }

  floor(along: number, out: number, size: number, prop: Prop, turn = 0, lift = 0) {
    const [x, z] = this.point(along, out);
    if (!this.room.keep(this.k.room.x0 + x, this.k.room.z0 + z)) this.k.floor(x, z, size, size, at0(prop, lift), (TURN[this.side] + turn) % 4);
  }

  rug(out: number, half: number, deep: number, soft: Weave, other: Weave) {
    const { x0, y0, z0 } = this.k.room, [cx, cz] = this.point(0, out), across = alongX(this.side);
    const rx = across ? half : deep, rz = across ? deep : half;
    const cells: [number, number][] = [];
    for (let x = Math.floor(cx - rx + 0.01); x < cx + rx - 0.01; x++) for (let z = Math.floor(cz - rz + 0.01); z < cz + rz - 0.01; z++) cells.push([x, z]);
    if (!cells.every(([x, z]) => this.k.supported({ x: x0 + x, y: y0 - 1, z: z0 + z }) && !this.k.supported({ x: x0 + x, y: y0, z: z0 + z }) && !this.room.keep(x0 + x + 0.5, z0 + z + 0.5))) return;
    const tone = ovalRug(cx, cz, rx, rz, [LINEN.base, soft.base, soft.base, other.base]);
    for (const [x, z] of cells) this.k.floor(x + 0.5, z + 0.5, 1, 1, rugTile(tone, x, z));
  }

  lamp(out: number, weight: number) {
    const [x, z] = this.point(0, out), c = Math.floor(x), r = Math.floor(z), drop = Math.max(0.5, this.k.ceilingOf(c, r) - LANTERN_HEIGHT);
    if (this.k.fires.length < 4 && this.k.hang(c, r, hungLantern(drop, METAL), drop + 0.4)) this.k.lamp(c, r, drop + 0.2, weight);
  }
}

const at0 = (prop: Prop, lift: number): Prop => lift ? p => prop(at(p, 0, lift, 0)) : prop;

interface Scene { readonly w: number; readonly build: (s: Stand, t: AllyTheme) => void }

const SCENES: Readonly<Record<SceneId, Scene>> = {
  hearth: {
    w: 5, build: (s, t) => {
      const { k, side, u } = s;
      if (s.wall(0, 0, 2.3, 2.95, hearth(STONE, ROOT))) {
        k.fire(side, u, 0.24, 0.24, 0.92, 1.5);
        const { w, d } = k.room, c = Math.floor(alongX(side) ? u : side === 'x-' ? 0 : w - 1), r = Math.floor(alongX(side) ? side === 'z-' ? 0 : d - 1 : u), h = k.ceilingOf(c, r) - 2.95;
        if (h > 0.3) s.wall(0, 2.95, 1.4, h, chimney(h));
      }
      s.rug(2.5, 2, 1, t.soft, t.other);
      s.floor(-1.6, 1.5, 0.9, mushroomSeat(t.other), 1);
      s.floor(1.6, 1.5, 0.9, mushroomSeat(t.soft), 3);
      s.wall(2, 0, 0.8, 0.9, p => potPlant(FERN, 1)(at(p, 0, 0, 0.3)));
    },
  },
  bed: {
    w: 5, build: (s, t) => {
      s.wall(0, 0, 2, 0.98, bed(t.soft, ROOT, PATCH));
      s.wall(0, 1.05, 2.2, 1.93, nightWindow(ROOT, 0.8, 33, t.other));
      s.floor(1.5, 0.5, 0.7, stool(ROOT, p => lantern(METAL)(at(p, 0, 0, 0, 0.8)), 0.5, 0.28));
      s.rug(2, 1.5, 1, t.soft, t.other);
      s.lamp(2.5, 1.2);
    },
  },
  table: {
    w: 5, build: (s, t) => {
      s.wall(0, 0, 2.6, 1.3, table(2.4, ROOT, p => { loaf(at(p, -0.6, 0, 0)); candle(0.22)(at(p, 0.1, 0, 0.1)); mended('copper.base', 'bone.dim', 0.6)(at(p, 0.8, 0, 0)); }, t.other));
      s.wall(0, 1.6, 1.6, 0.7, potRack(1.4, ROOT));
      s.floor(-0.7, 1.4, 0.7, stool(ROOT));
      s.floor(0.7, 1.4, 0.7, stool(ROOT));
      s.lamp(1.5, 1.2);
    },
  },
  larder: {
    w: 5, build: s => {
      s.wall(-0.6, 0, 2.8, 2.4, larder(2.6, 2.4, ROOT, 61));
      s.floor(1.5, 0.5, 0.75, barrel(ROOT));
      s.floor(2.3, 0.5, 0.6, sack);
      s.lamp(1.5, 1.1);
    },
  },
  books: {
    w: 6, build: (s, t) => {
      for (const o of [-1.7, 1.7]) s.wall(o, 0, 2, 2.4, bookcase(1.9, 2.3, ROOT, 50 + o * 10, 0.34));
      s.wall(0, 1.3, 1.2, 1, drawing(DRAWINGS.tree.rows, DRAWINGS.tree.map));
      s.floor(0, 0.6, 0.9, mushroomSeat(t.soft));
      s.rug(2, 2, 1, t.soft, t.other);
      s.lamp(1.5, 1.3);
    },
  },
  wash: {
    w: 5, build: (s, t) => {
      s.wall(-1, 0, 1.1, 0.7, p => basin(ROOT)(at(p, 0, 0, 0.42)));
      s.wall(0, 1.25, 4.4, 1.7, p => washing(4.2, [t.soft, LINEN, t.other])(at(p, 0, 1.55, 0)));
      s.wall(1.5, 0, 0.8, 0.9, p => potPlant(FERN, 1)(at(p, 0, 0, 0.3)));
      s.lamp(1.5, 1.2);
    },
  },
  workshop: {
    w: 5, build: s => {
      s.wall(0, 0, 2.6, 1.3, table(2.4, ROOT, p => { mended('mat.slate.base', 'mat.slate.hi')(at(p, -0.6, 0, 0)); candle(0.24)(at(p, 0.7, 0, 0)); }));
      s.wall(0, 1.65, 1.8, 0.95, toolWall(ROOT));
      s.floor(1.8, 0.5, 0.75, barrel(ROOT));
      s.floor(-1.8, 0.5, 0.8, mended('copper.base', 'bone.dim', 1.25));
      s.lamp(1.5, 1.2);
    },
  },
  cushions: {
    w: 5, build: (s, t) => {
      s.wall(0, 1.05, 2.2, 1.93, nightWindow(ROOT, 0.8, 21, t.soft));
      s.rug(1, 2, 1, t.soft, t.other);
      for (const o of [-1, 0, 1]) s.floor(o, 0.6, 0.9, cushion(o ? t.other : t.soft), 0, 0.03);
      s.lamp(1.5, 1.2);
    },
  },
  play: {
    w: 6, build: (s, t) => {
      s.wall(0, 1.1, 2.4, 0.9, shelf(2.2, ROOT, p => { toyBoat('bone.paper')(at(p, -0.7, 0, 0)); toyBoat(t.soft.hi)(at(p, 0, 0, 0)); toyBoat(t.other.hi)(at(p, 0.7, 0, 0)); }));
      s.wall(-2, 1.4, 1.2, 1, drawing(DRAWINGS.friends.rows, DRAWINGS.friends.map));
      s.wall(2, 1.1, 1.2, 1.6, p => kite(t.other)(at(p, 0, 0.7, 0)));
      s.rug(1, 2, 1, t.soft, t.other);
      s.lamp(1.5, 1.2);
    },
  },
  threshold: {
    w: 5, build: (s, t) => {
      s.wall(-1, 0, 1.6, 1.8, pegs(ROOT, t.soft));
      s.wall(1.2, 1.4, 1.8, 1.2, starMap(ROOT));
      s.floor(0.8, 0.5, 0.9, pack(t.soft));
      s.floor(1.8, 0.5, 0.7, stool(ROOT, p => books(p, -0.2, 0.2, 0, -0.1, 0.1, 8, 0.25), 0.5, 0.28));
      s.lamp(1.5, 1.2);
    },
  },
};

function place(k: RoomKit, room: AllyRoom, w: number, taken: readonly (readonly [number, number])[], flues: boolean): Stand | undefined {
  const { x0, y0, z0, w: W, d: D } = k.room;
  let best: Stand | undefined, score = 3.5;
  for (const side of SIDES) {
    const span = alongX(side) ? W : D, back = side === 'x-' || side === 'z-' ? -1 : alongX(side) ? D : W, front = back < 0 ? 0 : back - 1, inward = back < 0 ? 1 : -1;
    const cell = (i: number, n: number, j: number) => alongX(side) ? { x: x0 + i, y: y0 + j, z: z0 + n } : { x: x0 + n, y: y0 + j, z: z0 + i };
    const free = (i: number) => {
      for (let j = 0; j < 3; j++) if (!k.supported(cell(i, back, j)) || k.supported(cell(i, front, j)) || (j < 2 && k.supported(cell(i, front + inward, j)))) return false;
      for (const n of [front, front + inward]) { const c = cell(i, n, -1); if (!k.supported(c) || room.keep(c.x + 0.5, c.z + 0.5)) return false; }
      return true;
    };
    for (let u = w / 2; u <= span - w / 2; u++) {
      const from = Math.floor(u - w / 2), to = Math.ceil(u + w / 2);
      let fits = true;
      for (let i = from; i < to && fits; i++) fits = free(i);
      if (!fits) continue;
      const stand = new Stand(k, side, u, room), [x, z] = stand.point(0, 1.5);
      const near = Math.min(...taken.map(([a, b]) => Math.hypot(x - a, z - b)), 12) + (flues && !alongX(side) ? 2 : 0);
      if (near > score) { score = near; best = stand; }
    }
  }
  return best;
}

export function* dressAllyHome(k: RoomKit, room: AllyRoom): Generator<void, void> {
  const { w: W, d: D, x0, y0, z0, height } = k.room, theme = ALLY_THEMES[room.boss] ?? DEFAULT_THEME;
  const wide = W * D > HALL;
  for (let j = 0; j < height; j++) {
    const cut = RAIL - j;
    k.outline(j, p => {
      if (cut > 0) plaster(p, 0, Math.min(1, cut), 'mat.loam.base');
      if (cut < 1) plaster(p, Math.max(0, cut), 1, 'mat.loam.dark');
    });
    yield;
  }
  for (let j = 0; j < 3; j++) k.pillars(j, p => {
    board(p, -0.512, 0, 0, 0.512, 1, 0.012, ROOT, 9);
  });
  yield;
  for (const [door, side, u, flush] of [
    ['N', 'z-', room.hx - x0 + 6.5, room.hz === z0], ['S', 'z+', room.hx - x0 + 6.5, room.hz + 7 === z0 + D],
    ['W', 'x-', room.hz - z0 + 3.5, room.hx === x0], ['E', 'x+', room.hz - z0 + 3.5, room.hx + 13 === x0 + W],
  ] as const) if (flush && room.doors[door] !== undefined) k.doorway(side, u, roundDoor(ROOT, METAL));
  yield;
  for (const side of SIDES) {
    for (let i = 0; i < (alongX(side) ? W : D); i++) {
      if (k.grounded(side, i)) k.clad(side, i + 0.5, 0, 1, 0.22, 0.06, p => {
        p(-0.5, 0, 0, 0.5, 0.19, 0.06, 'mat.crate.dark');
        p(-0.5, 0.19, 0, 0.5, 0.22, 0.045, 'mat.crate.base');
      }, true);
      k.clad(side, i + 0.5, RAIL, 1, 0.15, 0.1, p => {
        p(-0.5, 0, 0, 0.5, 0.11, 0.1, 'mat.rootbark.base');
        p(-0.5, 0.11, 0, 0.5, 0.15, 0.12, 'mat.rootbark.hi');
      }, true);
    }
    yield;
  }
  const across = W >= D;
  for (let c = 0; c < W; c++) {
    for (let r = 0; r < D; r++) {
      if (k.room.open[c + r * W] !== 1) continue;
      if (!room.keep(x0 + c + 0.5, z0 + r + 0.5)) {
        let lift = 0;
        while (lift < 3 && k.supported({ x: x0 + c, y: y0 + lift, z: z0 + r })) lift++;
        k.tile(c, r, floorboards(k.room.id, c, r), lift);
      }
      if (wide) continue;
      k.beam(c, r, p => p(-0.5, -0.012, -0.5, 0.5, 0, 0.5, 'mat.loam.dark'), true);
      if ((across ? c : r) % 4 !== 2) continue;
      const here = k.ceilingOf(c, r), next = across ? r + 1 < D ? k.ceilingOf(c, r + 1) : here : c + 1 < W ? k.ceilingOf(c + 1, r) : here, before = across ? r > 0 ? k.ceilingOf(c, r - 1) : here : c > 0 ? k.ceilingOf(c - 1, r) : here;
      k.beam(c, r, q => {
        const p: typeof q = across ? q : (a, b, e, f, g, h, tok) => q(e, b, a, h, g, f, tok);
        p(-0.18, -0.25, -0.5, 0.18, 0, 0.5, 'mat.rootbark.base');
        if (next > here) p(-0.18, -0.25, 0.5, 0.18, next - here, 0.72, 'mat.rootbark.base');
        if (before > here) p(-0.18, -0.25, -0.72, 0.18, before - here, -0.5, 'mat.rootbark.base');
      });
    }
    if (c % 4 === 3) yield;
  }
  if (!wide) { k.steps(p => plaster(p, 0, 1, 'mat.loam.dark')); yield; }

  const count = Math.max(1, Math.min(theme.scenes.length, Math.round(W * D / 65))), taken: (readonly [number, number])[] = [];
  for (const id of ['hearth' as const, ...theme.scenes.slice(0, count)]) {
    const scene = SCENES[id], stand = place(k, room, scene.w, taken, id === 'hearth');
    if (!stand) continue;
    scene.build(stand, theme);
    taken.push(stand.point(0, 1.5));
    yield;
  }
  const top = Math.min(height, k.ceilingOf(0, 0)), foot = Math.min(height, k.ceilingOf(W - 1, D - 1));
  if (k.spare('z-', 0, 0.9, 0, top)) root(k, 23, [['z-', 0.4, top, 0.5], ['z-', 0.4, 2.6, 0.32], ['z-', 0.4, 0, 0.18]]);
  if (k.spare('z+', W - 0.9, W, 0, foot)) root(k, 37, [['z+', W - 0.4, foot, 0.5], ['z+', W - 0.4, 2.6, 0.32], ['z+', W - 0.4, 0, 0.18]]);
}
