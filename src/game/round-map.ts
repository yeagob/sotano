// The round map (docs/design/built/feel/HUD.md "The round map", the look in docs/art/DECISIONS.md §10.2): the HUD's
// map above the ground. A story of the giant tree (inside the trunk, or anywhere above its foot) and a floor of the sky
// tree (the deck and the five halls) is round, so its map is round: one disc per level, seen from above, north up, with
// what the level is built of, the way up and the way down, the practices it still holds and the player. Totality's
// platforms have no map; under the ground the floors keep their grid of rooms (minimap.ts).
//
// Pure: a model built from plain shapes (the tree's stories, the sky's plans) and its pixels as palette tokens, so it is
// tested without a page. The HUD paints the pixels and draws the player's arrow over them. It draws no word.

import type { PalToken } from '../content/palette';

/** The canvas: a square disc of DISC pixels, and a column of level pips to its right (DECISIONS §10.2). */
export const ROUND_MAP = { disc: 96, pips: 6 } as const;
/** The disc's radius in canvas pixels, and the margin kept inside it for the marks. */
const RIM = ROUND_MAP.disc / 2 - 1;
const INSIDE = RIM - 3;

/** A floor you walk on: a disc of blocks (the trunk's hall, a deck, the stars' disc). */
export interface RoundDisc { x: number; z: number; r: number }
/** A wall or a solid trunk: the blocks from r0 to r1 round (x, z). */
export interface RoundRing { x: number; z: number; r0: number; r1: number }
/** A limb seen from above: a line of bough two blocks wide. */
export interface RoundLimb { ax: number; az: number; bx: number; bz: number }
/** A box of blocks from above (a room, a platform of the sky). */
export interface RoundBox { x0: number; z0: number; x1: number; z1: number }

/** The marks, glyphs before colour (never a ✗, never colour alone):
 *  - `up`: the way up from this level (a stair, an open way through the slab): a ring with a point above it;
 *  - `closed`: the way up still closed (a sky floor whose guardian is not won): a ring of brass, no point;
 *  - `down`: the way you came up (the stair below, the well or the opening): a dim ring;
 *  - `gift`: a practice still waiting there (a branch's ball, the Leaves): the minimap's hollow ◇ of the treasure room;
 *  - `ball`: a ball of leaves at a branch's tip;
 *  - `leaves`: the Leaves' ring of starstone;
 *  - `pad`, `padUp`: a star pad, and the last one, the way into the sky. */
export type RoundMarkKind = 'up' | 'closed' | 'down' | 'gift' | 'ball' | 'leaves' | 'pad' | 'padUp';
export interface RoundMark { kind: RoundMarkKind; x: number; z: number }

/** One level's map, from above. */
export interface RoundMap {
  /** What it maps and in which state: the HUD redraws the base only when it changes. */
  id: string;
  /** The level's centre and how many blocks the disc reaches from it. */
  cx: number; cz: number; reach: number;
  floors: RoundDisc[];
  walls: RoundRing[];
  limbs: RoundLimb[];
  /** Boxes drawn faint: the sky's places, its platforms and branches. */
  places: RoundBox[];
  /** The Leaves' room: a box of leaves framed in young leaves. */
  rooms: RoundBox[];
  /** The crown's outline from above (radii x, z), dotted leaves. */
  crown: [number, number] | null;
  marks: RoundMark[];
  /** Which level of how many (bottom 0): the pips beside the disc. */
  level: { at: number; of: number };
}

// ───────────────────────── the giant tree ─────────────────────────

/** A story of the giant tree as the map reads it (src/world/tree.ts TREE_STORIES). */
export interface TreeStoryShape { key: string; r: number }

/** The giant tree as the map reads it: the parts of GiantTree it needs, so a test can hand it a plain object. */
export interface TreeShape {
  cx: number; cz: number;
  stories: readonly TreeStoryShape[];
  /** The trunk's wall, in blocks (tree.ts). */
  wall: number;
  stairAt(i: number): [number, number];
  /** The eight limbs (issue #891): where each leaves the trunk, its tip, its ball, and whether it carries a course (an
   *  empty limb has no ball). */
  branches: readonly { root: readonly number[]; tip: readonly number[]; ball: readonly number[]; course: boolean }[];
  /** The radius of a ball of leaves. */
  ballR: number;
  leaves: { x0: number; z0: number; w: number; d: number };
  /** The crown's ellipse of leaves (radii x, z) and the radius of the canopy's floor of bark (tree.ts canopy). */
  crown: [number, number];
  canopyFloor: number;
  /** The stars' disc round the last stair (tree.ts stars). */
  starsDisc: number;
  pads: readonly { x: number; z: number; up?: boolean }[];
}

/** The map of story `i` of the tree. `gifts` are the practices still lying in it (their x, z). */
export function treeRoundMap(t: TreeShape, i: number, gifts: readonly (readonly [number, number])[] = []): RoundMap {
  const s = t.stories[i], last = t.stories.length - 1;
  const m: RoundMap = {
    id: `tree:${i}:${t.pads.length}:${gifts.map(g => g.join(',')).join(';')}`,
    cx: t.cx, cz: t.cz, reach: s.r + 2, floors: [], walls: [], limbs: [], places: [], rooms: [], crown: null, marks: [],
    level: { at: i, of: t.stories.length },
  };
  if (s.r > 0) {
    m.floors.push({ x: t.cx, z: t.cz, r: s.r - t.wall });
    m.walls.push({ x: t.cx, z: t.cz, r0: s.r - t.wall, r1: s.r });
  }
  if (s.key === 'branches') {
    for (const b of t.branches) {
      // an empty limb is a line of bough to its tip platform (three blocks round the tip). A course has no limb under it
      // (owner review of #891): the map draws no line for it either, only its ball, BALL_R round its centre
      if (!b.course) {
        m.limbs.push({ ax: b.root[0], az: b.root[1], bx: b.tip[0], bz: b.tip[2] });
        m.reach = Math.max(m.reach, Math.hypot(b.tip[0] - t.cx, b.tip[2] - t.cz) + 4);
        continue;
      }
      m.marks.push({ kind: 'ball', x: b.ball[0], z: b.ball[2] });
      m.reach = Math.max(m.reach, Math.hypot(b.ball[0] - t.cx, b.ball[2] - t.cz) + t.ballR + 1);
    }
  }
  if (s.key === 'canopy') {
    m.floors.push({ x: t.cx, z: t.cz, r: t.canopyFloor });
    m.crown = t.crown;
    m.rooms.push({ x0: t.leaves.x0, z0: t.leaves.z0, x1: t.leaves.x0 + t.leaves.w - 1, z1: t.leaves.z0 + t.leaves.d - 1 });
    m.marks.push({ kind: 'leaves', x: t.leaves.x0 + (t.leaves.w >> 1), z: t.leaves.z0 + (t.leaves.d >> 1) });
    m.reach = Math.max(t.crown[0], t.crown[1]) + 1;
  }
  if (s.key === 'stars') {
    const [sx, sz] = t.stairAt(i - 1);
    m.floors.push({ x: sx, z: sz, r: t.starsDisc });
    m.reach = Math.hypot(sx - t.cx, sz - t.cz) + t.starsDisc + 2;
    for (const p of t.pads) {
      m.marks.push({ kind: p.up ? 'padUp' : 'pad', x: p.x, z: p.z });
      m.reach = Math.max(m.reach, Math.hypot(p.x - t.cx, p.z - t.cz) + 3);
    }
  }
  if (i > 0) { const [x, z] = t.stairAt(i - 1); m.marks.push({ kind: 'down', x, z }); }
  if (i < last) { const [x, z] = t.stairAt(i); m.marks.push({ kind: 'up', x, z }); }
  for (const [x, z] of gifts) m.marks.push({ kind: 'gift', x, z });
  return m;
}

// ───────────────────────── the sky ─────────────────────────

/** The sky's plans as the map reads them (src/sky/types.ts SkyPlans): the halls, the gates, the floors' places. */
export interface SkyShape {
  clouds?: boolean;
  cx: number; cz: number;
  /** Deck first (floor 0), then the five halls: their air radius. */
  halls: readonly { floor: number; y0: number; radius: number }[];
  /** The trunk's outer radius at a height. */
  trunkRadius(y: number): number;
  /** The deck's way into the trunk (the foot well). */
  door: { x: number; z: number };
  /** The way up over each floor (index n − 1). */
  gates: readonly { x: number; z: number }[];
  /** Each guardian floor's walkable places (index n − 1). */
  places: readonly (readonly { x: number; z: number; w: number; d: number }[])[];
}

/** The map of sky floor `n` (0 the deck, 1–5 the halls). `open[n − 1]` says whether floor n's way up is open. */
export function skyRoundMap(s: SkyShape, n: number, open: readonly boolean[]): RoundMap {
  const hall = s.halls.find(h => h.floor === n) ?? s.halls[0];
  const outer = s.clouds ? hall.radius : s.trunkRadius(s.halls[Math.max(1, Math.min(n, s.halls.length - 1))].y0);
  const m: RoundMap = {
    id: `sky:${n}:${open.map(o => (o ? 1 : 0)).join('')}`,
    cx: s.cx, cz: s.cz, reach: (n === 0 ? hall.radius : outer) + 2, floors: [], walls: [], limbs: [], places: [], rooms: [], crown: null, marks: [],
    level: { at: n, of: s.halls.length },
  };
  if (n === 0 && !s.clouds) {
    // the deck: a disc of cloud round the foot of the trunk, which stands on it solid; its way in is the foot well
    m.floors.push({ x: s.cx, z: s.cz, r: hall.radius });
    m.walls.push({ x: s.cx, z: s.cz, r0: 0, r1: outer });
    m.marks.push({ kind: 'up', x: s.door.x, z: s.door.z });
    return m;
  }
  m.floors.push({ x: s.cx, z: s.cz, r: hall.radius });
  if (!s.clouds) m.walls.push({ x: s.cx, z: s.cz, r0: hall.radius, r1: outer });
  for (const p of s.places[n - 1] ?? []) {
    const x0 = Math.round(p.x - (p.w - 1) / 2), z0 = Math.round(p.z - (p.d - 1) / 2);
    m.places.push({ x0, z0, x1: x0 + p.w - 1, z1: z0 + p.d - 1 });
  }
  const below = n === 1 ? s.door : s.gates[n - 2];
  if (below) m.marks.push({ kind: 'down', x: below.x, z: below.z });
  const up = s.gates[n - 1];
  if (up && (!s.clouds || open[n - 1])) m.marks.push({ kind: open[n - 1] ? 'up' : 'closed', x: up.x, z: up.z });
  return m;
}

// ───────────────────────── pixels ─────────────────────────

/** One map pixel: where, which token, how opaque. */
export interface RoundPixel { x: number; y: number; tok: PalToken; a: number }

/** The glyphs, 5 × 5 or smaller, read from rows ('.' is empty), as the star map's (DECISIONS §14.3). */
export const ROUND_GLYPHS = {
  up: ['..u..', '.....', '.uuu.', 'u...u', 'u...u', 'u...u', '.uuu.'],
  closed: ['.bbb.', 'b...b', 'b...b', 'b...b', '.bbb.'],
  down: ['.uuu.', 'u...u', 'u...u', 'u...u', '.uuu.'],
  gift: ['..g..', '.g.g.', 'g...g', '.g.g.', '..g..'],
  ball: ['.lll.', 'lllll', 'lllll', 'lllll', '.lll.'],
  leaves: ['ppp', 'p.p', 'ppp'],
  pad: ['.p.', 'ppp', '.p.'],
  padUp: ['.p.', '...', '.p.', 'ppp', '.p.'],
} as const;

const INKS: Record<string, PalToken> = {
  u: 'mat.bough.hi', b: 'brass.base', g: 'light.gold', l: 'mat.leaf.hi', p: 'bone.paper',
};
/** The down ring is the way you came: the same ring as the way up, half as strong and with no point. */
const DIM: Partial<Record<RoundMarkKind, number>> = { down: 0.5 };
/** The row of a glyph that sits on its place: the ring or the cross, under the way up's point. */
const CENTRE_ROW: Partial<Record<RoundMarkKind, number>> = { up: 4, padUp: 3 };

/** Canvas pixel of a world point on this map (north up, as the grid map). */
export function roundPx(m: RoundMap, x: number, z: number): [number, number] {
  const k = INSIDE / m.reach, c = ROUND_MAP.disc / 2;
  return [c + (x - m.cx) * k, c + (z - m.cz) * k];
}

/** Where the player's arrow goes: the body's place, held inside the disc when it stands beyond the map's reach. */
/** Whether (x, z) lies within the blocks the map reaches: outside it the body is not in the mapped level (issue #893). */
export function roundMapCovers(m: RoundMap, x: number, z: number): boolean {
  return Math.hypot(x - m.cx, z - m.cz) <= m.reach;
}

export function roundHere(m: RoundMap, x: number, z: number): [number, number] {
  const c = ROUND_MAP.disc / 2;
  const [px, py] = roundPx(m, x, z);
  const d = Math.hypot(px - c, py - c);
  return d <= INSIDE ? [px, py] : [c + (px - c) * INSIDE / d, c + (py - c) * INSIDE / d];
}

/** The map's base (everything but the player's arrow) as pixels, painted in order (later pixels over earlier). */
export function roundMapPixels(m: RoundMap): RoundPixel[] {
  const out: RoundPixel[] = [];
  const D = ROUND_MAP.disc, c = D / 2, k = INSIDE / m.reach;
  const dot = (x: number, y: number, tok: PalToken, a = 1) => { out.push({ x: Math.round(x), y: Math.round(y), tok, a }); };
  // the disc itself: the dark of the map inside a faint rim, so the map reads round on the square slate
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
    if (d <= RIM - 1) dot(x, y, 'ink.void');
    else if (d <= RIM) dot(x, y, 'bone.faded', 0.6);
  }
  // world distance of a canvas pixel's centre from a world point
  const world = (x: number, y: number): [number, number] => [m.cx + (x + 0.5 - c) / k, m.cz + (y + 0.5 - c) / k];
  const each = (f: (x: number, y: number, wx: number, wz: number) => void) => {
    for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
      if (Math.hypot(x + 0.5 - c, y + 0.5 - c) > RIM - 1) continue;
      const [wx, wz] = world(x, y);
      f(x, y, wx, wz);
    }
  };
  // the floors you walk on: the minimap's visited room tone
  each((x, y, wx, wz) => { if (m.floors.some(f => Math.hypot(wx - f.x, wz - f.z) <= f.r)) dot(x, y, 'ink.ash'); });
  // the walls: bough, at least one pixel thick whatever the scale
  const half = 0.5 / k;
  each((x, y, wx, wz) => {
    if (m.walls.some(w => { const d = Math.hypot(wx - w.x, wz - w.z); return d >= w.r0 - half && d <= Math.max(w.r1, w.r0 + 2 * half); }))
      dot(x, y, 'mat.bough.base');
  });
  // the sky's places, faint; the limbs, bough two pixels wide
  for (const b of m.places) {
    const [ax, ay] = roundPx(m, b.x0, b.z0), [bx, by] = roundPx(m, b.x1 + 1, b.z1 + 1);
    for (let y = Math.floor(ay); y < Math.max(Math.floor(ay) + 1, Math.round(by)); y++)
      for (let x = Math.floor(ax); x < Math.max(Math.floor(ax) + 1, Math.round(bx)); x++) dot(x, y, 'bone.faded', 0.5);
  }
  for (const l of m.limbs) {
    const [ax, ay] = roundPx(m, l.ax, l.az), [bx, by] = roundPx(m, l.bx, l.bz);
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; dot(x, y, 'mat.bough.base'); dot(x, y + 1, 'mat.bough.base'); }
  }
  // the crown's outline: dotted leaves, as on the star map
  if (m.crown) {
    for (let deg = 0; deg < 360; deg += 3) {
      const a = deg * Math.PI / 180;
      const [x, y] = roundPx(m, m.cx + Math.cos(a) * m.crown[0], m.cz + Math.sin(a) * m.crown[1]);
      if (Math.hypot(x - c, y - c) <= RIM - 1) dot(x, y, 'mat.leaf.hi', 0.7);
    }
  }
  // the Leaves: a box of leaves framed in young leaves
  for (const r of m.rooms) {
    const [ax, ay] = roundPx(m, r.x0, r.z0), [bx, by] = roundPx(m, r.x1 + 1, r.z1 + 1);
    const x0 = Math.round(ax), y0 = Math.round(ay), x1 = Math.max(x0 + 2, Math.round(bx)), y1 = Math.max(y0 + 2, Math.round(by));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
      dot(x, y, x === x0 || x === x1 || y === y0 || y === y1 ? 'mat.youngleaf.hi' : 'mat.leaf.dark');
  }
  for (const mk of m.marks) {
    const [x, y] = roundPx(m, mk.x + 0.5, mk.z + 0.5);
    const rows = ROUND_GLYPHS[mk.kind];
    // a glyph is centred on its ring (the way up's point stands above it)
    const oy = Math.round(y) - (CENTRE_ROW[mk.kind] ?? rows.length >> 1), ox = Math.round(x) - (rows[0].length >> 1);
    rows.forEach((row, r) => [...row].forEach((ch, col) => { if (INKS[ch]) dot(ox + col, oy + r, INKS[ch], DIM[mk.kind] ?? 1); }));
  }
  // the pips: one per level, bottom up, the player's level in gold (the player's place, as on the star map)
  const { of, at } = m.level;
  for (let j = 0; j < of; j++) {
    const y = D - 4 - j * 4, x = D + 2;
    const here = j === at;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) dot(x + dx, y + dy, here ? 'light.gold' : 'bone.faded', here ? 1 : 0.6);
  }
  return out;
}
