import { gardenerHome } from './presence-homes';
import { AIR, MAT } from '../content/materials';
import { CELL_STACK, ROCK, ROOM_D, ROOM_H, ROOM_W, ceilingAt } from '../content/rooms';
import { CROWN_PALETTE, LEAVES_OCULUS, LEAVES_ROOM } from '../content/crown';
import { hash3, type Rng } from '../core/rng';
import { MARGIN, reach } from '../sky/totality/reach';
import { EL_WATER, SOURCE, elemByte } from '../content/elements';
import { BALL_R, BRANCH_INNER, branchPlans, type BranchPlan } from './branches';
import { walkwayAir } from './walkway';
import { heartMouthAir } from './heart-well';
import { GROUND } from './grid';
import type { VoxelWorld } from './world';

/** Generation choices local to the tree. Absence on a saved run means the
 * original shape, even for storeys that have not grown yet. */
export interface TreeLayout { readonly taperedTrunk?: boolean; readonly stagedStairs?: boolean; readonly nursery?: boolean; readonly peacefulStairs?: boolean; readonly parkourStairs?: boolean }
export const NEW_TREE_LAYOUT: TreeLayout = Object.freeze({ taperedTrunk: true, stagedStairs: true, nursery: true, peacefulStairs: true, parkourStairs: true });

export type TreeZone = 'trunk' | 'branches' | 'leaves' | 'heaven';

export interface TreeStory {
  key: 'roots' | 'rings' | 'galleries' | 'hollows' | 'branches' | 'canopy' | 'stars';
  zone: TreeZone;
  y0: number; h: number;
  r: number;
}

export const TREE_STORIES: readonly TreeStory[] = [
  { key: 'roots', zone: 'trunk', y0: 0, h: 22, r: 34 },
  { key: 'rings', zone: 'trunk', y0: 22, h: 22, r: 30 },
  { key: 'galleries', zone: 'trunk', y0: 44, h: 22, r: 26 },
  { key: 'hollows', zone: 'trunk', y0: 66, h: 22, r: 23 },
  { key: 'branches', zone: 'branches', y0: 88, h: 24, r: 20 },
  { key: 'canopy', zone: 'leaves', y0: 112, h: 34, r: 0 },
  { key: 'stars', zone: 'heaven', y0: 146, h: 114, r: 0 },
];

export const TREE_ZONES = { trunk: 0, branches: 88, leaves: 112, heaven: 146 } as const;

/** The bark of each trunk story (docs/design/built/levels/giant-tree/BARK.md): root bark at the foot,
 *  living wood in the middle, old bark high up; the stair stays living wood all the way; above the trunk, boughs. */
export const STORY_BARK: Readonly<Record<TreeStory['key'], string>> = {
  roots: 'rootbark', rings: 'log', galleries: 'log', hollows: 'oldbark', branches: 'oldbark', canopy: 'bough', stars: 'bough',
};
/** Rows at the foot of a story where its bark gives way, patch by patch, to the bark of the story below. */
export const BARK_BLEND = 4;
/** Share of the crown's leaf cells (4 × 4 × 4) that are young leaves; more of them towards the top. */
export const YOUNG_LEAF_SHARE = 0.3;

/** Stands for "this story's bark" in the builders; `put` resolves it cell by cell (`barkAt`). */
const BARK = -1;
const WALL = 3;
/** The trunk's wall, in blocks (the round map reads it: src/game/round-map.ts). */
export const TRUNK_WALL = WALL;
/** The crown from above: its ellipse of leaves reaches CROWN_RX east and west (and the world's half depth less two north
 *  and south), over a floor of bark CANOPY_FLOOR_R round; the stars' disc is STARS_DISC_R round the last stair. */
export const CROWN_RX = 54;
export const CANOPY_FLOOR_R = 30;
export const STARS_DISC_R = 9;

const DOOR_HEIGHT = 8;
const FOOT = TREE_STORIES[0].r + 0.5;
const NECK = TREE_STORIES.find(s => s.key === 'branches')!.r + 0.5;
const RIB_HEIGHT = 1.8;

/** A single height coordinate across independently streamed storeys. Keep the
 * doorway footprint and meet the branch hall exactly on its first row. */
export function trunkBoundary(h: number, rib = 0): number {
  const t = Math.min(1, Math.max(0, (h - DOOR_HEIGHT) / (TREE_ZONES.branches - DOOR_HEIGHT)));
  const radius = FOOT - t * (FOOT - NECK - 4 * (1 - t));
  const relief = Math.min(RIB_HEIGHT, Math.max(0, (h - DOOR_HEIGHT) / 6), (TREE_ZONES.branches - h) / 22);
  return Math.min(FOOT, radius + rib * Math.max(0, relief));
}

function wallDepth(h: number, rib: number): number {
  return WALL + Math.min(1, Math.max(0, (h - DOOR_HEIGHT) / 5)) * (0.75 + 0.25 * rib);
}

const STAIR_R = 6.5;
const STAIR_CORE = 2;
const STAIR_DA = 2 / 4.5;
const STAIR_HEAD = 3;
const STAIR_LINE = 4.6;
const PLUG_WAY = 4.5;
/** How far the galleries' walkway, ramps and strands keep from the stairs (past the waterfall), so no ledge of the hall
 *  reaches the stair over its washed-out steps: the walkway's edge is three blocks of air from the tread. */
const GALLERY_CLEAR = 4;

/** A missing step costs one placed block, or a jump with enough rise to reach
 * the next whole tread. Roots has only broken treads, never a missing step. */
type Gaps = Readonly<Partial<Record<TreeStory['key'], { from: number; len: number }>>>;
const ORIGINAL_GAPS: Gaps = {
  roots: { from: 13, len: 5 }, rings: { from: 13, len: 6 },
  galleries: { from: 13, len: 7 }, hollows: { from: 13, len: 8 },
};
export const STAIR_GAPS: Gaps = {
  rings: { from: 11, len: 1 },
  galleries: { from: 16, len: 2 },
  hollows: { from: 13, len: 2 },
};

/** The broken climb of the trunk (issue #328, TRUNK.md): the obstacles along each stair.
 *  - `treads`: steps `from` to `to` lose the first half of their tread: a hop of one block up over a block of air;
 *  - `leap`: steps `from` to `to` lose the first two thirds of their tread (LEAP): a longer hop of one block up;
 *  - `plug`: earth fills the headroom over steps `from` to `to`, three high: dig through it (it gives the blocks the gap
 *    above asks for);
 *  - `falls`: steps `from` to `to` are washed out, and a waterfall falls beside the step above them from the story's
 *    ceiling to its floor: swim up it, and step out onto the stair. */
export type StairWorkKind = 'treads' | 'leap' | 'plug' | 'falls' | 'stones';
export interface StairWork { kind: StairWorkKind; from: number; to: number; radii?: readonly number[] }
export type StairStyle = 'original' | 'staged' | 'parkour';
type Works = Readonly<Partial<Record<TreeStory['key'], readonly StairWork[]>>>;
const ORIGINAL_WORKS: Works = {
  roots: [{ kind: 'treads', from: 4, to: 4 }, { kind: 'treads', from: 6, to: 6 }, { kind: 'plug', from: 8, to: 9 }],
  rings: [{ kind: 'treads', from: 3, to: 3 }, { kind: 'leap', from: 5, to: 5 }, { kind: 'plug', from: 8, to: 9 }, { kind: 'treads', from: 11, to: 11 }],
  galleries: [{ kind: 'falls', from: 2, to: 8 }, { kind: 'leap', from: 10, to: 10 }],
  hollows: [{ kind: 'leap', from: 3, to: 3 }, { kind: 'plug', from: 6, to: 7 }, { kind: 'leap', from: 9, to: 9 }],
};
/** Leave whole steps between jumps for a running start. Galleries keeps the
 * water exit. Hollows asks you to dig, then use both blocks you can carry. */
export const STAIR_WORKS: Works = {
  roots: [4, 10, 17].map(from => ({ kind: 'treads', from, to: from })),
  rings: [{ kind: 'treads', from: 3, to: 3 }, { kind: 'leap', from: 7, to: 7 }, { kind: 'leap', from: 16, to: 16 }],
  galleries: [{ kind: 'falls', from: 2, to: 8 }, { kind: 'leap', from: 11, to: 11 }],
  hollows: [
    { kind: 'leap', from: 3, to: 3 }, { kind: 'plug', from: 6, to: 6 },
    { kind: 'leap', from: 9, to: 9 }, { kind: 'leap', from: 11, to: 11 }, { kind: 'leap', from: 18, to: 18 },
  ],
};
const stones = (from: number, ...radii: number[]): StairWork => ({ kind: 'stones', from, to: from + radii.length - 1, radii });
export const PARKOUR_WORKS: Works = {
  roots: [{ kind: 'treads', from: 4, to: 4 }, stones(7, 4.6, 4.6), { kind: 'treads', from: 11, to: 11 }, stones(14, 4.6, 5.2, 4.6), { kind: 'leap', from: 19, to: 19 }],
  rings: [{ kind: 'treads', from: 3, to: 3 }, stones(5, 5, 4.6, 5.2), { kind: 'leap', from: 10, to: 10 }, stones(12, 4.8, 5.2, 3.8, 5.4), { kind: 'leap', from: 18, to: 18 }],
  galleries: [{ kind: 'falls', from: 2, to: 8 }, { kind: 'leap', from: 11, to: 11 }, stones(13, 5.2, 3.8, 5, 3.8, 4.2), stones(19, 4.6)],
  hollows: [{ kind: 'leap', from: 3, to: 3 }, { kind: 'plug', from: 6, to: 6 }, stones(8, 5.4, 4.4, 5.2), { kind: 'leap', from: 12, to: 12 }, stones(14, 5.2, 4.4, 5.2, 4.4, 5.2, 4.6)],
};
/** The share of its step a leap takes away: about a block and a third of air on the line you walk (a ground jump carries
 *  two at a block's rise), less on the inner side of the stair, more on the outer. */
export const LEAP = 0.65;
/** The block the plugs are made of: earth fallen into the stair, soft to dig, and carried on to mend the gap above. */
export const PLUG = MAT.dirt;

/** The steps of stair `i` that are missing (STAIR_GAPS), or null when its stair is whole. */
export function stairGap(i: number, style: StairStyle = 'staged'): { from: number; to: number } | null {
  if (style === 'parkour') return null;
  const g = (style === 'staged' ? STAIR_GAPS : ORIGINAL_GAPS)[TREE_STORIES[i]?.key];
  return g ? { from: g.from, to: g.from + g.len - 1 } : null;
}

/** The works of stair `i` (STAIR_WORKS), none when it has none. */
export function stairWorks(i: number, style: StairStyle = 'staged'): readonly StairWork[] {
  return (style === 'parkour' ? PARKOUR_WORKS : style === 'staged' ? STAIR_WORKS : ORIGINAL_WORKS)[TREE_STORIES[i]?.key] ?? [];
}

/** Is the tread cell of step `j` at share `frac` of its step missing (a gap, a washed-out flight, a broken tread)? */
export function treadMissing(i: number, j: number, frac: number, style: StairStyle = 'staged'): boolean {
  const g = stairGap(i, style);
  if (g && j >= g.from && j <= g.to) return true;
  return stairWorks(i, style).some(w =>
    ((w.kind === 'falls' || w.kind === 'stones') && j >= w.from && j <= w.to)
    || (w.kind === 'treads' && j >= w.from && j <= w.to && frac < 0.5)
    || (w.kind === 'leap' && j >= w.from && j <= w.to && frac < LEAP));
}

/** How many steps stair `i` has (1 is the lowest), and the feet height over the base of its first step's floor. */
export function stairSteps(i: number): { steps: number; floor: number } {
  const s = TREE_STORIES[i], floor = s.y0 + (i === 0 ? 0 : 2);
  return { steps: TREE_STORIES[i + 1].y0 + 2 - floor, floor };
}

/** The waterfall's reach from the stair's centre, and its half-width across, in blocks. */
const FALLS_IN = 6.5, FALLS_OUT = 8.6, FALLS_HALF = 1.1;

/** A pad's cell: its centre cell, on the ground (x, z) at the height of its floor (y). */
export interface Spot { x: number; y: number; z: number }

/** A star pad. `up`: the last pad of the route; stepping on it leaves the built tree upward (SKY.md §2.4). The pads
 *  carry no teleport: the route is walked by the jumps (STARS.md). */
export interface StarPad extends Spot { up?: boolean }

/** Pads in each constellation (fixed: the positions do not change with the seed, only the pads' sizes do). */
const CONSTELLATION_PADS = 5;
/** A base pad is three blocks across; each pad's seeded draw adds one of these steps to that width (STARS.md). */
const PAD_WIDTH = 3;
/** The width steps: a loss of one to three blocks (a loss that leaves no block is one block), a gain of one or two. */
const PAD_SIZE_STEPS = [-3, -2, -1, 1, 2] as const;
/** Constellation pads whose hop from the one before is lengthened, as 'c.s' (constellation c, pad s). */
const LENGTHENED = new Set<string>(['0.2', '1.1', '1.3', '2.4']);
const LENGTHEN = 3;
/** The cloud layer above the route's top pad (STARS.md): its height over the pad's floor, and its reach across. The Triple
 *  Jump reaches 13.86 above the top pad's floor, so the layer is in reach from the top pad. The pad one block under the top
 *  reaches 12.86 above the top's floor, so a height above that keeps the sky from opening from the pads below: the layer sits
 *  at 13.3, between the two, with 0.45 blocks of margin on each side. */
export const CLOUD_RISE = 13.3;
/** The cloud's reach across, in blocks: five blocks before, times ten (the layer covers almost the whole sky). */
export const CLOUD_RADIUS = 5 * 10;

/** The cloud layer's spot: the body passes it (no solids) and its feet at `y`, within `r` blocks of (x, z), open the sky. */
export interface CloudSpot { x: number; y: number; z: number; r: number }

/** The cloud layer above a pad: centred on its centre cell, CLOUD_RISE blocks above its floor. */
export function cloudAbove(top: Spot): CloudSpot {
  return { x: top.x + 0.5, y: top.y + CLOUD_RISE, z: top.z + 0.5, r: CLOUD_RADIUS };
}

/** The most intermediate pads one hop may take (a guard: the base route's longest hop needs four). */
const MAX_BRIDGE = 10;
/** Sideways swings a bridge's pads may take, in blocks, from the straight line between the hop's ends (tried for up to
 *  three pads; a longer bridge is an equal split of the straight line). */
const SWINGS = [0, 2, -2, 4, -4, 6, -6, 8, -8];
const SWING_PADS = 3;
/** A pad is three blocks wide and a body 0.6 wide: a body must be this far (centre to centre) from a pad's centre to
 *  pass beside it without its head meeting the pad's underside (STARS.md, the way up). */
export const PAD_CLEARANCE = 1.8;
/** Horizontal room a rise needs before the pad above: the Triple Jump has climbed clear of the pad's underside after
 *  this many blocks per block of rise (the flight of physics/jump.ts, at base stats). */
export const CLIMB_TRAVEL = 0.45;

/** A hop between two pads fits the Triple Jump at base stats (STARS.md): its gap is at most MARGIN × reach of its rise,
 *  and at least what it takes to pass the pad above beside it. */
export function padHopFits(a: Spot, b: Spot): boolean {
  const r = reach(b.y - a.y), gap = Math.hypot(b.x - a.x, b.z - a.z);
  return r !== undefined && gap <= MARGIN * r && gap >= PAD_CLEARANCE + CLIMB_TRAVEL * Math.max(0, b.y - a.y);
}

/** Every list of `k` swings, the smallest total swing first (the order a bridge tries them in). */
function swingPlans(k: number): number[][] {
  let plans: number[][] = [[]];
  for (let n = 0; n < k; n++) plans = plans.flatMap(p => SWINGS.map(s => [...p, s]));
  return plans.sort((p, q) => p.reduce((t, v) => t + Math.abs(v), 0) - q.reduce((t, v) => t + Math.abs(v), 0));
}
const PLANS: number[][][] = Array.from({ length: MAX_BRIDGE + 1 }, (_, k) => (k <= SWING_PADS ? swingPlans(k) : [new Array<number>(k).fill(0)]));

/** The route the pads make: each hop the Triple Jump cannot make is split by the fewest intermediate pads that all fit
 *  once rounded to cells. Each intermediate pad lies on the straight line between the hop's ends, swung sideways by the
 *  smallest swing that lets every part fit, so a short hop that climbs is taken round the pad above. `clamp` keeps the
 *  pads in the world. Deterministic: it draws no randomness. */
export function bridgePads(spots: readonly Spot[], clamp: (x: number, z: number) => [number, number] = (x, z) => [x, z]): Spot[] {
  const out: Spot[] = spots.length ? [{ ...spots[0] }] : [];
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1], b = spots[i];
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
    const px = -dz / len, pz = dx / len;
    const path = (swing: number[]): Spot[] => {
      const k = swing.length, p: Spot[] = [a];
      for (let j = 1; j <= k; j++) {
        const t = j / (k + 1), side = swing[j - 1];
        const [x, z] = clamp(a.x + dx * t + px * side, a.z + dz * t + pz * side);
        p.push({ x: Math.round(x), y: Math.round(a.y + (b.y - a.y) * t), z: Math.round(z) });
      }
      p.push(b);
      return p;
    };
    let found: Spot[] | null = null;
    for (let k = 0; k <= MAX_BRIDGE && !found; k++) {
      for (const swing of PLANS[k]) {
        const p = path(swing);
        if (p.every((q, j) => j === 0 || padHopFits(p[j - 1], q))) { found = p; break; }
      }
    }
    out.push(...(found ?? path(new Array(MAX_BRIDGE).fill(0))).slice(1).map(p => ({ ...p })));
  }
  return out;
}

/** The star pad a body stands on (its feet's cell is the pad's centre, on the ground), or -1 (STARS.md). */
export function padUnder(pads: readonly StarPad[], x: number, y: number, z: number, onGround: boolean): number {
  if (!onGround) return -1;
  const fx = Math.floor(x), fy = Math.floor(y + 0.05), fz = Math.floor(z);
  return pads.findIndex(q => q.x === fx && q.y === fy && q.z === fz);
}

/** The centre of the spiral stair that climbs from story `i` into story `i + 1`, for a tree centred on (cx, cz). */
export function stairCentre(i: number, cx: number, cz: number): [number, number] {
  const s = TREE_STORIES[i];
  const a = i * 2.4 + Math.PI / 4, d = s.r > 0 ? Math.max(0, s.r - WALL - STAIR_R - 2) : 10;
  return [cx + Math.round(Math.cos(a) * d), cz + Math.round(Math.sin(a) * d)];
}

/** The steps of stair `i` that a cell (dx, dz) from the stair's centre carries, one per turn (1 is the lowest step). */
function stepsAt(i: number, dx: number, dz: number, steps: number): number[] {
  let t = Math.atan2(dz, dx) - i * 1.3;
  t = ((t % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const out: number[] = [];
  for (let m = 0; ; m++) {
    const j = Math.floor((t + m * Math.PI * 2) / STAIR_DA) + 1;
    if (j > steps) return out;
    out.push(j);
  }
}

/** The Leaves (owner decision D14, docs/design/built/levels/giant-tree/LEAVES.md): the room of the crown, by the
 *  stair from the canopy to the stars. `x0, y0, z0` is the interior's corner (y0 the first block of air over the
 *  floor, as a floor's rooms); the doorway is the west one, three wide, onto the step of the stair at that height. */
export interface LeavesRoom {
  x0: number; y0: number; z0: number;
  w: number; d: number; height: number;
  /** The doorway's cells between the stair and the room (x from x0 − 3 to x0 − 1, the template's west rows 2–4). */
  door: { x0: number; x1: number; z0: number; z1: number };
  /** The stair step the doorway opens onto (1 is the stair's lowest step). */
  step: number;
}

/** The canopy story's index, and the stair that climbs out of it to the stars, which the Leaves hang beside. */
const CANOPY = TREE_STORIES.findIndex(s => s.key === 'canopy');
/** The stars' index: its top pad holds the last alembic of the climb (issue #379). */
const STARS = TREE_STORIES.length - 1;
/** How far east of the stair's centre the room's interior begins: the stair's tread ends at 6.5, the doorway is
 *  three blocks (one over the gap, two through the shell of leaves). */
const LEAVES_OFFSET = 10;
/** The highest the Leaves may reach: the stair step it opens onto is the one nearest this height over the canopy's floor. */
const LEAVES_LIFT = 18;

/** Where the Leaves stand for a tree centred on (cx, cz) whose base is `base` (surface + 1): east of the canopy's
 *  stair, on the step of that stair whose tread points east, the highest that keeps the room inside its band. */
export function leavesRoomAt(cx: number, cz: number, base: number): LeavesRoom {
  const s = TREE_STORIES[CANOPY], next = TREE_STORIES[CANOPY + 1];
  const [sx, sz] = stairCentre(CANOPY, cx, cz);
  const fy = base + s.y0 + 2, steps = next.y0 + 2 - (s.y0 + 2);
  const height = LEAVES_ROOM.height ?? ROOM_H;
  // the step whose tread runs east of the stair's centre (the row dz = 0), standing at fy + j
  const fits = (j: number) => leavesBandOk(fy + j, height, base);
  const choices = stepsAt(CANOPY, 6, 0, steps).filter(fits);
  const step = choices.reduce((a, b) => (Math.abs(b - LEAVES_LIFT) < Math.abs(a - LEAVES_LIFT) ? b : a), choices[0] ?? 1);
  const x0 = sx + LEAVES_OFFSET, z0 = sz - 3, y0 = fy + step;
  return { x0, y0, z0, w: ROOM_W, d: ROOM_D, height, door: { x0: x0 - 3, x1: x0 - 1, z0: z0 + 2, z1: z0 + 4 }, step };
}

/** The Leaves' band (sotano-levels §3 for the tree): the canopy story's rows, with the room's floor and its two
 *  blocks of shell over the canopy's own floor, and at least `LEAVES_CLEAR` rows between its ceiling's shell and the
 *  story above (the stars), as a floor keeps three layers of rock between bands. */
export const LEAVES_CLEAR = 3;
export function leavesBandOk(y0: number, height: number, base: number): boolean {
  const s = TREE_STORIES[CANOPY];
  const bottom = base + s.y0, top = base + s.y0 + s.h - 1;
  return y0 - 2 > bottom + 1 && y0 + height + 1 <= top - LEAVES_CLEAR;
}

export class GiantTree {
  readonly cx: number; readonly cz: number;
  private readonly gx0: number; private readonly gz0: number; private readonly gx1: number; private readonly gz1: number;
  readonly base: number;
  readonly top: number;
  readonly pads: StarPad[] = [];
  /** The cloud layer above the top pad, once the stars are grown (null before). The sky opens where the body passes it. */
  cloud: CloudSpot | null = null;
  /** The room of the crown (D14): fixed by the tree's place, never by the seed, so it is known before it is grown. */
  readonly leaves: LeavesRoom;
  /** The eight branches, six with a course (BRANCHES.md, #329, #891): fixed by the tree's place, never by the seed, so they are known (and
   *  their practices laid) before the story grows. */
  readonly branchPlans: readonly BranchPlan[];
  /** The boxes that hold water the tree carved (the galleries' waterfall), for the game to wake once grown. */
  readonly waters: { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }[] = [];
  voxels = 0;
  private grown = new Set<number>();
  /** The run's salt for the bark and leaf patches: the same seed grows the same bark. */
  private readonly salt: number;

  /** `walkwayOn` says whether the corner staircase (and its walkway, walkway.ts) is carved in this run; when it is, the
   *  roots leave the walkway's air alone. `heartOn` says whether the heart well (issue #900) is carved; when it is, the
   *  roots leave the air over its mouth alone (heart-well.ts). Read when a story grows, so the run's flags decide it,
   *  never the tree's build. */
  constructor(
    private w: VoxelWorld, surfaceY: number, private fork: (story: number) => Rng,
    private readonly walkwayOn: () => boolean = () => false,
    private readonly heartOn: () => boolean = () => false, readonly layout: TreeLayout = NEW_TREE_LAYOUT,
  ) {
    this.cx = w.sx >> 1; this.cz = w.sz >> 1; this.base = surfaceY + 1;
    this.gx0 = this.cx - (GROUND.sx >> 1); this.gz0 = this.cz - (GROUND.sz >> 1);
    this.gx1 = this.gx0 + GROUND.sx - 1; this.gz1 = this.gz0 + GROUND.sz - 1;
    this.salt = fork(TREE_STORIES.length).u32() & 0x7fffffff;
    this.top = Math.min(w.sy - 1, this.base + TREE_STORIES[TREE_STORIES.length - 1].y0 + TREE_STORIES[TREE_STORIES.length - 1].h - 1);
    this.leaves = leavesRoomAt(this.cx, this.cz, this.base);
    this.branchPlans = branchPlans(this.cx, this.cz, this.base);
  }

  range(i: number): [number, number] {
    const s = TREE_STORIES[i];
    const y0 = i === 0 ? this.base - 2 : this.base + s.y0;
    const y1 = i === TREE_STORIES.length - 1 ? this.w.sy - 1 : this.base + s.y0 + s.h - 1;
    return [y0, y1];
  }

  storyAt(y: number): number {
    for (let i = TREE_STORIES.length - 1; i >= 0; i--) if (y >= this.range(i)[0]) return i;
    return -1;
  }

  isGrown(i: number) { return this.grown.has(i); }
  /** The stories grown, in the order they grew (RUN-SAVE §7: the resume grows them again in this order). */
  grownOrder(): number[] { return [...this.grown]; }

  /** The bark at a cell: its story's bark, with ragged patches of the bark below in the story's
   *  lowest rows, so a change of bark is a seam of patches and never a straight line. */
  barkAt(x: number, y: number, z: number): number {
    const i = Math.max(0, this.storyAt(y));
    const own = MAT[STORY_BARK[TREE_STORIES[i].key]];
    if (i === 0) return own;
    const h = y - this.range(i)[0];
    if (h >= BARK_BLEND) return own;
    const below = MAT[STORY_BARK[TREE_STORIES[i - 1].key]];
    return hash3(this.salt, (x - this.gx0) >> 1, y, (z - this.gz0) >> 1) < (BARK_BLEND - h) / (BARK_BLEND + 1) ? below : own;
  }

  /** The crown's leaves at a cell: patches of young leaves, more of them the higher the cell. */
  leafAt(x: number, y: number, z: number): number {
    const [y0, y1] = this.range(TREE_STORIES.findIndex(s => s.key === 'canopy'));
    const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
    return hash3(this.salt + 1, (x - this.gx0) >> 2, y >> 2, (z - this.gz0) >> 2) < YOUNG_LEAF_SHARE * (0.4 + 1.2 * t) ? MAT.youngleaf : MAT.leaves;
  }

  /** The first trunk hall, the Leaves room and the top pad of the stars each hold a two-cell alembic (no kitchen is ever
   *  placed in the tree). The top one is the last of the climb (issue #379). */
  laboratory(i: number): { x: number; y: number; z: number } | null {
    if (i === 0) return { x: this.cx - 12, y: this.base, z: this.cz - 8 };
    if (i === CANOPY) return { x: this.leaves.x0 + 2, y: this.leaves.y0, z: this.leaves.z0 + 1 };
    if (i === STARS) { const top = this.topPad(); return { x: top.x + 1, y: top.y, z: top.z + 1 }; }
    return null;
  }

  /** The top pad of the route: the last of the constellation pads, the one that leaves the tree upward. Its place is fixed
   *  by the tree (the same on every seed), so the alembic beside it is known before the stars grow. */
  topPad(): Spot {
    const spots = this.starSpots(this.base + TREE_STORIES[STARS].y0 + 2);
    return spots[spots.length - 1];
  }

  /** Grows story i (generation: never logged, even while the play log is on; the tree grows on approach). */
  grow(i: number) {
    this.w.generate(() => this.growStory(i));
  }

  private growStory(i: number) {
    // NaN fails every comparison, so only a whole number is a story (a NaN height must not index the table)
    if (!Number.isInteger(i) || i < 0 || i >= TREE_STORIES.length || this.grown.has(i)) return;
    this.grown.add(i);
    const s = TREE_STORIES[i], [cy0, cy1] = this.range(i);
    const rng = this.fork(i);
    // every story keeps to the tree's ground box, but the branches (issue #891) reach past it, over the outer zones: their
    // story keeps two blocks inside the world's box instead (BRANCH_REACH in branches.ts is chosen so nothing is cut)
    const wide = s.key === 'branches';
    const x0 = wide ? 2 : this.gx0 + 1, z0 = wide ? 2 : this.gz0 + 1;
    const x1 = wide ? this.w.sx - 3 : this.gx1 - 1, z1 = wide ? this.w.sz - 3 : this.gz1 - 1;
    const put = (x: number, y: number, z: number, m: number) => {
      if (x < x0 || z < z0 || x > x1 || z > z1 || y < cy0 || y > cy1) return;
      if (m !== AIR && this.walkwayOn() && walkwayAir(this.cx, this.cz, this.base - 1).has(`${x},${y},${z}`)) return;
      if (m !== AIR && this.heartOn() && heartMouthAir(this.cx, this.cz, this.base - 1).has(`${x},${y},${z}`)) return;
      if (m === BARK) m = this.barkAt(x, y, z);
      const k = this.w.idx(x, y, z), old = this.w.generatedAt(k);
      this.w.writeBlock(k, m); // a generation write: it forgets a logged index it overwrites, even an equal one
      if (old === m) return;
      if (m !== AIR && old === AIR) this.voxels++;
      this.w.elem[k] = 0;
    };
    const fy = this.base + s.y0 + (i === 0 ? 0 : 2), ceil = this.base + s.y0 + s.h - 1;
    if (s.r > 0) this.trunk(i, put, fy, ceil, rng);
    if (s.key === 'roots') this.roots(put, fy, ceil, rng);
    if (s.key === 'rings') {
      this.rings(i, put, fy, ceil, rng);
      if (this.layout.nursery) this.nursery(put);
    }
    if (s.key === 'galleries') this.galleries(i, put, fy, ceil, rng);
    if (s.key === 'hollows') this.hollows(i, put, fy, ceil, rng);
    if (s.key === 'branches') this.branches(i, put, fy, ceil, rng);
    if (s.key === 'canopy') this.canopy(i, put, fy, ceil, rng);
    if (s.key === 'stars') this.stars(put, fy, rng);
    if (i > 0) this.stair(i - 1, put);
    if (i < TREE_STORIES.length - 1) this.stair(i, put, true);
    const lab = this.laboratory(i);
    if (lab) {
      // A small clear work area and a stable floor, away from stairs, doors and the crown gift. On the top pad the floor is
      // the pad's own stone; the area starts one row past the pad's centre, so the cell that leaves the tree stays open.
      const floor = i === 0 ? MAT.grass : i === STARS ? MAT.starstone : MAT.bough;
      for (let dx = -1; dx <= 2; dx++) for (let dz = 0; dz <= 1; dz++) {
        put(lab.x + dx, lab.y - 1, lab.z + dz, floor);
        for (let dy = 0; dy < 3; dy++) put(lab.x + dx, lab.y + dy, lab.z + dz, AIR);
      }
      put(lab.x, lab.y, lab.z, MAT.alembic);
      put(lab.x + 1, lab.y, lab.z, MAT.alembic);
    }
  }

  stairAt(i: number): [number, number] {
    return stairCentre(i, this.cx, this.cz);
  }

  private inStair(i: number, x: number, z: number, margin = 1) {
    const [sx, sz] = this.stairAt(i);
    return Math.hypot(x - sx, z - sz) <= STAIR_R + margin;
  }

  private nearStairs(i: number, x: number, z: number, margin = 1) {
    return this.inStair(i, x, z, margin) || (i > 0 && this.inStair(i - 1, x, z, margin));
  }

  private trunk(i: number, put: Put, fy: number, ceil: number, rng: Rng) {
    const s = TREE_STORIES[i], r = s.r, { cx, cz } = this;
    const knots: number[] = [];
    for (let n = 3 + rng.int(0, 2); n > 0; n--) knots.push(rng.range(0, Math.PI * 2));
    // Keep the old knot draws so every subsequent feature keeps its seed
    // stream. Only the four trunk storeys replace the through-windows.
    if (s.zone === 'trunk' && this.layout.taperedTrunk) return this.taperedHall(s, put, fy, ceil);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dz);
      if (d > r + 0.5) continue;
      const x = cx + dx, z = cz + dz, a = Math.atan2(dz, dx);
      if (i > 0) { put(x, fy - 2, z, BARK); put(x, fy - 1, z, BARK); }
      if (d <= r - WALL + 0.5) continue;
      for (let y = fy; y <= ceil; y++) {
        const h = y - fy;
        const knot = h >= 3 && h <= 6 && knots.some(k => Math.abs(angleDiff(a, k)) * r < 2.2);
        put(x, y, z, knot ? AIR : BARK);
      }
    }
  }

  /** The round map describes the walking floor, not the narrower ceiling.
   * Average over the ribs without moving the stairs or any habitat anchor. */
  hallSection(i: number) {
    const s = TREE_STORIES[i];
    if (!this.layout.taperedTrunk || s.zone !== 'trunk') return { r: s.r, wall: WALL };
    const h = s.y0 + (i === 0 ? 0 : 2);
    const meanRib = 5 / 16; // representative rib (the mean of cos^6 before the phase warp)
    return { r: trunkBoundary(h, meanRib) - 0.5, wall: wallDepth(h, meanRib) };
  }

  private taperedHall(s: TreeStory, put: Put, fy: number, ceil: number) {
    const bottom = this.base + s.y0, reach = Math.ceil(trunkBoundary(s.y0, 1));
    const interior = trunkBoundary(ceil - this.base) - WALL - 1;
    for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
      const d = Math.hypot(dx, dz);
      if (d > reach) continue;
      const x = this.cx + dx, z = this.cz + dz;
      if (d <= interior) {
        for (let y = bottom; y < fy; y++) put(x, y, z, BARK);
        continue;
      }
      // Each rib follows the same bearing through all four growth passes.
      const a = Math.atan2(dz, dx);
      const phase = 11 * a + Math.sin(5 * a + this.salt % 31) + Math.sin(3 * a);
      const rib = (0.5 + 0.5 * Math.cos(phase)) ** 3;
      const grain = hash3(this.salt, dx >> 1, 0, dz >> 1);
      for (let y = bottom; y <= ceil; y++) {
        const h = y - this.base, outer = trunkBoundary(h, rib);
        if (d > outer) break;
        if (d <= outer - wallDepth(h, rib)) {
          if (y < fy) put(x, y, z, BARK);
          continue;
        }
        // Vertical bark fibres span both sides of a material change. Keep
        // the floor, carved features and stairs on their authored materials.
        const lower = h < TREE_STORIES[2].y0;
        const seam = TREE_STORIES[lower ? 1 : 3].y0;
        const fleck = hash3(this.salt + 2, dx, h >> 2, dz);
        const upper = (h - seam + 12) / 24 > 0.65 * grain + 0.35 * fleck;
        const bark = lower ? (upper ? MAT.log : MAT.rootbark) : (upper ? MAT.oldbark : MAT.log);
        put(x, y, z, bark);
      }
    }
  }

  /** The tread cells of stair `i`, each with its step (1 is the lowest) and its share along that step (0 to 1, in the
   *  direction you climb): [x, y, z, step, share], y the step's block. Missing cells (STAIR_GAPS, STAIR_WORKS) are listed
   *  too: they are the blocks to lay back to mend the stair. */
  stairCells(i: number): [number, number, number, number, number][] {
    const [sx, sz] = this.stairAt(i), { steps, floor } = stairSteps(i), fy = this.base + floor;
    const a0 = i * 1.3, R = Math.ceil(STAIR_R);
    const cells: [number, number, number, number, number][] = [];
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dz);
      if (d > STAIR_R || d < STAIR_CORE + 0.6) continue;
      let t = Math.atan2(dz, dx) - a0;
      t = ((t % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      for (let m = 0; ; m++) {
        const q = (t + m * Math.PI * 2) / STAIR_DA, j = Math.floor(q) + 1;
        if (j > steps) break;
        cells.push([sx + dx, fy + j - 1, sz + dz, j, q - (j - 1)]);
      }
    }
    return cells;
  }

  get stairStyle(): StairStyle {
    return this.layout.parkourStairs ? 'parkour' : this.layout.stagedStairs ? 'staged' : 'original';
  }

  footholds(i: number): [number, number, number][] {
    const gap = stairGap(i, this.stairStyle), runs: { from: number; to: number; radii?: readonly number[] }[] = gap ? [gap] : [];
    runs.push(...stairWorks(i, this.stairStyle).filter(w => w.kind === 'stones'));
    const [sx, sz] = this.stairAt(i), fy = this.base + stairSteps(i).floor, out: [number, number, number][] = [];
    for (const run of runs) for (let j = run.from; j <= run.to; j++) {
      const a = i * 1.3 + (j - 0.5) * STAIR_DA, r = run.radii?.[j - run.from] ?? STAIR_LINE;
      out.push([Math.floor(sx + 0.5 + Math.cos(a) * r), fy + j - 1, Math.floor(sz + 0.5 + Math.sin(a) * r)]);
    }
    return out;
  }

  private stair(i: number, put: Put, own = false) {
    const [sx, sz] = this.stairAt(i), { steps, floor } = stairSteps(i), fy = this.base + floor;
    const R = Math.ceil(STAIR_R);
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++)
      if (Math.hypot(dx, dz) <= STAIR_CORE) for (let y = fy; y < fy + steps; y++) put(sx + dx, y, sz + dz, MAT.log);
    const style = this.stairStyle;
    const cells = this.stairCells(i), works = stairWorks(i, style);
    const plugged = (j: number) => works.some(w => w.kind === 'plug' && j >= w.from && j <= w.to);
    const peaceful = this.layout.peacefulStairs === true;
    const open = (x: number, z: number) => peaceful && Math.hypot(x - sx, z - sz) > PLUG_WAY;
    for (const [x, y, z, j] of cells) for (let h = 1; h <= STAIR_HEAD; h++) put(x, y + h, z, plugged(j) && !open(x, z) ? PLUG : AIR);
    for (const [x, y, z, j, f] of cells) put(x, y, z, treadMissing(i, j, f, style) ? AIR : MAT.log);
    if (peaceful) for (const [x, y, z] of this.footholds(i)) put(x, y, z, MAT.log);
    // the waterfall is the story's own: written once, when the story it falls in grows
    if (own) for (const w of works) if (w.kind === 'falls') this.waterfall(i, w.to + 1);
  }

  /** The waterfall's columns beside step `j` of stair `i` (STAIR_WORKS `falls`): cells just outside the tread, at the
   *  step's middle, as (x, z). */
  fallsCells(i: number, j: number): [number, number][] {
    const [sx, sz] = this.stairAt(i), a = i * 1.3 + (j - 0.5) * STAIR_DA, R = Math.ceil(FALLS_OUT), out: [number, number][] = [];
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dz);
      if (d <= FALLS_IN || d > FALLS_OUT || Math.abs(angleDiff(Math.atan2(dz, dx), a)) * d > FALLS_HALF) continue;
      out.push([sx + dx, sz + dz]);
    }
    return out;
  }

  /** The galleries' waterfall (TRUNK.md): a source under the story's ceiling and a falling column down to the floor,
   *  written as the floors write their pools (still until something wakes it; the game wakes it once the story grows, and
   *  the water then spreads its few blocks over the floor at its foot, as fluids flow by rule). */
  private waterfall(i: number, j: number) {
    const s = TREE_STORIES[i], fy = this.base + stairSteps(i).floor, top = this.base + s.y0 + s.h - 1;
    const cols = this.fallsCells(i, j);
    for (const [x, z] of cols) for (let y = fy; y <= top; y++) {
      if (!this.w.inside(x, y, z)) continue;
      const k = this.w.idx(x, y, z);
      this.w.writeBlock(k, AIR); // a generation write: it forgets a logged index it overwrites
      this.w.elem[k] = y === top ? elemByte(EL_WATER, SOURCE) : elemByte(EL_WATER, SOURCE, true);
    }
    const xs = cols.map(c => c[0]), zs = cols.map(c => c[1]);
    this.waters.push({ x0: Math.min(...xs) - 1, y0: fy - 1, z0: Math.min(...zs) - 1, x1: Math.max(...xs) + 1, y1: top, z1: Math.max(...zs) + 1 });
  }

  /** Four broad shoulders on the long sides of the clearing. Each sweeps
   * down to the turf and reappears as a low winding ridge. The original roots,
   * ground plane, four approaches and all cells below the surface stay put. */
  private buttresses(put: Put, fy: number) {
    for (const [east, south, offset, length, curl] of [
      [1, 1, 15, 21, 1], [1, -1, 19, 20, -1], [-1, 1, 17, 21, -1], [-1, -1, 14, 23, 1],
    ]) {
      for (let j = 0; j <= length; j++) {
        const t = j / length;
        const spine = offset + t * 9 + curl * 1.8 * Math.sin(t * Math.PI * 2);
        const half = 1.45 + 4.4 * (1 - t) ** 1.6;
        const rise = 17 * Math.max(0, 1 - t / 0.70) ** 1.7
          + 1.75 * Math.max(0, 1 - ((t - 0.81) / 0.17) ** 2);
        for (let k = Math.ceil(spine - half); k <= spine + half; k++) {
          const dx = 28 + j, d = Math.hypot(dx, k);
          if (d < 32 || k < 9) continue;
          const height = Math.round(rise * (1 - ((k - spine) / half) ** 2));
          for (let y = 0; y < height; y++) put(this.cx + east * dx, fy + y, this.cz + south * k, MAT.rootbark);
        }
      }
    }
  }

  private roots(put: Put, fy: number, ceil: number, rng: Rng) {
    const { cx, cz } = this, r = TREE_STORIES[0].r;
    const doors = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    for (const a of doors) for (let s = r - WALL - 1; s <= r + 1; s++) for (let o = -3; o <= 3; o++) for (let y = fy; y < fy + DOOR_HEIGHT; y++) {
      if (y - fy >= 6 && Math.abs(o) === 3) continue;
      put(cx + Math.round(Math.cos(a) * s - Math.sin(a) * o), y, cz + Math.round(Math.sin(a) * s + Math.cos(a) * o), AIR);
    }
    if (this.layout.taperedTrunk) this.buttresses(put, fy);
    const n = 10 + rng.int(0, 2);
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) / n * Math.PI * 2 + rng.range(-0.12, 0.12);
      if (doors.some(d => Math.abs(angleDiff(a, d)) < 0.28)) continue;
      const bend = rng.range(-0.25, 0.25);
      for (let s = r - 2; s < 80; s++) {
        const t = (s - r + 2) / 40, aa = a + bend * t * t;
        const x = cx + Math.round(Math.cos(aa) * s), z = cz + Math.round(Math.sin(aa) * s);
        if (x < this.gx0 + 1 || z < this.gz0 + 1 || x > this.gx1 - 1 || z > this.gz1 - 1) break;
        const height = Math.round(10 * (1 - t) * (1 - t)), half = Math.max(0, Math.round(2 * (1 - t)));
        if (height <= 0) break;
        for (let o = -half; o <= half; o++) for (let y = 0; y < height - Math.abs(o); y++)
          put(x + Math.round(-Math.sin(aa) * o), fy + y, z + Math.round(Math.cos(aa) * o), BARK);
      }
    }
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + rng.range(-0.2, 0.2);
      for (let s = 6; s < r - WALL; s++) {
        const x = cx + Math.round(Math.cos(a) * s), z = cz + Math.round(Math.sin(a) * s);
        if (this.nearStairs(0, x, z) || (s % 9 === 4)) continue;
        put(x, fy, z, BARK);
        if (s > r - WALL - 9) put(x, fy + 1, z, BARK);
      }
    }
    for (let k = 0; k < 6; k++) {
      const a = (k + 0.5) / 6 * Math.PI * 2, d = r * 0.55;
      const px = cx + Math.round(Math.cos(a) * d), pz = cz + Math.round(Math.sin(a) * d);
      if (this.nearStairs(0, px, pz, 4)) continue;
      column(put, px, pz, fy, ceil, 2.2, BARK);
    }
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.hypot(dx, dz);
      if (d <= 4 && !this.nearStairs(0, cx + dx, cz + dz)) { put(cx + dx, fy, cz + dz, d < 2.5 ? MAT.dirt : MAT.grass); if (d < 2) put(cx + dx, fy + 1, cz + dz, MAT.grass); }
    }
  }

  private rings(i: number, put: Put, fy: number, ceil: number, rng: Rng) {
    const { cx, cz } = this, r = TREE_STORIES[i].r;
    for (let rr = 7; rr < r - WALL - 2; rr += 5) {
      const gaps: number[] = [];
      for (let n = 2 + rng.int(0, 2); n > 0; n--) gaps.push(rng.range(0, Math.PI * 2));
      for (let dz = -rr - 1; dz <= rr + 1; dz++) for (let dx = -rr - 1; dx <= rr + 1; dx++) {
        const d = Math.hypot(dx, dz);
        if (Math.abs(d - rr) > 0.5) continue;
        const x = cx + dx, z = cz + dz, a = Math.atan2(dz, dx);
        if (gaps.some(g => Math.abs(angleDiff(a, g)) * rr < 2) || this.nearStairs(i, x, z)) continue;
        put(x, fy, z, BARK);
        if (rr % 2 === 0) put(x, fy + 1, z, BARK);
      }
    }
    if (!this.nearStairs(i, cx, cz, 3)) column(put, cx, cz, fy, ceil, 1.6, BARK);
  }

  private nursery(put: Put) {
    for (const [k, m] of gardenerHome(this.cx, this.cz).cells) {
      const [x, d, z] = k.split(',').map(Number);
      put(x, this.base - 1 + d, z, m);
    }
  }

  private galleries(i: number, put: Put, fy: number, ceil: number, rng: Rng) {
    const { cx, cz } = this, r = TREE_STORIES[i].r, inner = r - WALL;
    const level = 8;
    for (let dz = -inner; dz <= inner; dz++) for (let dx = -inner; dx <= inner; dx++) {
      const d = Math.hypot(dx, dz);
      if (d > inner + 0.5 || d < inner - 4.5) continue;
      if (this.nearStairs(i, cx + dx, cz + dz, GALLERY_CLEAR)) continue;
      put(cx + dx, fy + level - 1, cz + dz, BARK);
      if (d < inner - 3.5 && hash3(7, cx + dx - this.gx0, i, cz + dz - this.gz0) > 0.3) put(cx + dx, fy + level, cz + dz, BARK);
    }
    for (let k = 0; k < 2; k++) {
      const a0 = rng.range(0, Math.PI * 2) + k * Math.PI, rr = inner - 2;
      for (let j = 1; j < level; j++) for (let t = 0; t < 2; t++) {
        const a = a0 + ((j - 1) * 2 + t) / rr;
        for (let o = -1; o <= 1; o++) {
          const x = cx + Math.round(Math.cos(a) * (rr + o)), z = cz + Math.round(Math.sin(a) * (rr + o));
          if (this.nearStairs(i, x, z, GALLERY_CLEAR)) continue;
          for (let y = fy; y < fy + j; y++) put(x, y, z, BARK);
          for (let y = fy + j; y < fy + level + 2; y++) put(x, y, z, AIR);
        }
      }
    }
    for (let n = 0; n < 14; n++) {
      const a = rng.range(0, Math.PI * 2), d = rng.range(4, inner - 6);
      const x = cx + Math.round(Math.cos(a) * d), z = cz + Math.round(Math.sin(a) * d);
      if (this.nearStairs(i, x, z, GALLERY_CLEAR)) continue;
      const len = 2 + rng.int(0, 4);
      for (let y = 0; y < len; y++) put(x, ceil - y, z, MAT.leaves);
    }
  }

  private hollows(i: number, put: Put, fy: number, ceil: number, rng: Rng) {
    const { cx, cz } = this, inner = TREE_STORIES[i].r - WALL;
    const posts: [number, number][] = [];
    for (let gz = -inner; gz <= inner; gz += 8) for (let gx = -inner; gx <= inner; gx += 8) {
      const x = cx + gx + rng.int(-1, 1), z = cz + gz + rng.int(-1, 1);
      if (Math.hypot(x - cx, z - cz) > inner - 3 || this.nearStairs(i, x, z, 3) || rng.chance(0.25)) continue;
      column(put, x, z, fy, ceil, 1.5, BARK);
      posts.push([x, z]);
    }
    const deck = fy + 9;
    for (const [ax, az] of posts) for (const [bx, bz] of posts) {
      if ((bx <= ax && bz <= az) || Math.hypot(bx - ax, bz - az) > 11 || hash3(11, ax + bx - 2 * this.gx0, i, az + bz - 2 * this.gz0) < 0.45) continue;
      const n = Math.max(Math.abs(bx - ax), Math.abs(bz - az));
      for (let t = 0; t <= n; t++) {
        const x = Math.round(ax + (bx - ax) * t / n), z = Math.round(az + (bz - az) * t / n);
        for (let ox = 0; ox <= 1; ox++) for (let oz = 0; oz <= 1; oz++) if (!this.nearStairs(i, x + ox, z + oz)) put(x + ox, deck, z + oz, BARK);
      }
    }
  }

  /** The branch story (BRANCHES.md, #329, #891): eight branches about 45 degrees apart. Two are bare limbs of bough from
   *  the hall's floor through a tunnel in the wall to a platform at their tip. The other six are only their platforming
   *  (owner review of #891): a short stub of bough from the tunnel to the course's stair, the stair to the start ledge,
   *  the course's still pieces (the moving ones are the run's, src/world/course.ts), and the ball of leaves at the end,
   *  with the perch that runs into it through a hole in its side, a hollow at its centre where its practice floats and an
   *  eye on top. No limb runs under a course: a fall from one is a fall to the ground. Fixed: nothing here is drawn from
   *  the seed. */
  private branches(i: number, put: Put, _fy: number, _ceil: number, _rng: Rng) {
    const { cx, cz } = this, r = TREE_STORIES[i].r;
    for (const b of this.branchPlans) {
      const L = b.limb;
      // the bough from inside the trunk's wall: one block wide, three deep by the trunk and two further out (as before,
      // 33 blocks from the centre), with the tunnel's air over it through the wall, five wide. An empty limb runs to its
      // tip; a course's stops at the junction with its stair, so nothing of it lies under the course
      const deep = (x: number, z: number) => L - (Math.hypot(x - cx, z - cz) < 33 ? 2 : 1);
      const bough = (x: number, z: number) => {
        if (this.nearStairs(i, x, z)) return;
        for (let y = deep(x, z); y <= L; y++) put(x, y, z, MAT.bough);
      };
      const [j0, j1, jv] = junction(b);
      const end = b.course ? Math.ceil(Math.hypot(b.onCourse(j0, 0)[0] - cx, b.onCourse(j0, 0)[2] - cz)) : b.tipR;
      for (let k = BRANCH_INNER; k <= b.tipR; k++) for (let v = -2; v <= 2; v++) {
        const [x, , z] = b.at(k, v);
        if (v === 0 && k <= end) bough(x, z);
        if (Math.hypot(x - cx, z - cz) <= r + 1 && !this.nearStairs(i, x, z)) for (let y = L + 1; y <= L + 4; y++) put(x, y, z, AIR);
      }
      // a diagonal limb steps corner to corner: a block in each corner makes its spine walkable
      for (let k = BRANCH_INNER + 1; k <= end; k++) {
        const [xa, , za] = b.at(k - 1, 0), [xb, , zb] = b.at(k, 0);
        if (xa !== xb && za !== zb) bough(xa, zb);
      }
      // an empty branch (issue #891) is a bare limb to its tip platform: nothing more
      if (!b.course) {
        const [tx, , tz] = b.tip;
        for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dz * dz <= 10) put(tx + dx, L, tz + dz, MAT.bough);
        continue;
      }
      // the junction with the stair, so the walk goes round the stair: on an axis from one block before its foot to four
      // past it, five lanes wide; on a diagonal one block more each way, seven lanes wide, because there one row of blocks
      // or one lane touches the next only at corners, and two make a band a body walks
      for (const [x, z] of b.courseCells(j0, j1, -jv, jv)) bough(x, z);
      // the stair from the stub to the start ledge (u 0 to 3), three wide; each step reaches the next one's foot, so a
      // diagonal stair has no gap between its rows
      for (let u = 0; u <= 3; u++) for (const [x, z] of b.courseCells(u, Math.min(u + 1, 3), -1, 1)) {
        for (let y = L + 1; y <= L + Math.min(3, u + 1); y++) put(x, y, z, MAT.bough);
      }
      // the course's still pieces with the ledge (bough) and the perch: every cell of their footprints
      for (const p of b.pieces) if (p.kind === 'static') for (const [x, y, z] of p.cells) put(x, y, z, p.mat);
      // the ball, as it always was, then its hollow, the hole the perch runs through, and the eye on top
      const [bx, by, bz] = b.ball;
      blob(this.w, put, bx, by, bz, BALL_R);
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dz * dz <= 6.25) {
        for (let y = by; y <= by + 2; y++) put(bx + dx, y, bz + dz, AIR);
        if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) put(bx + dx, by + 3, bz + dz, AIR);
      }
      for (const [x, z] of b.courseCells(b.tipU - BALL_R - 1, b.tipU, -1, 1)) for (let y = by; y <= by + 2; y++) {
        if (this.w.genGet(x, y, z) === MAT.leaves) put(x, y, z, AIR);
      }
    }
  }

  private canopy(i: number, put: Put, fy: number, ceil: number, rng: Rng) {
    const { cx, cz } = this, rx = CROWN_RX, rz = (GROUND.sz >> 1) - 2, ry = ceil - fy, F = CANOPY_FLOOR_R;
    for (let dz = -F; dz <= F; dz++) for (let dx = -F; dx <= F; dx++) {
      const d = Math.hypot(dx, dz);
      if (d > F || (d > 22 && hash3(13, cx + dx - this.gx0, i, cz + dz - this.gz0) < 0.35)) continue;
      put(cx + dx, fy - 2, cz + dz, BARK); put(cx + dx, fy - 1, cz + dz, BARK);
    }
    for (let y = fy - 2; y <= ceil; y++) for (let z = cz - rz; z <= cz + rz; z++) for (let x = cx - rx; x <= cx + rx; x++) {
      const e = ((x - cx) / rx) ** 2 + ((y - fy + 2) / (ry + 2)) ** 2 + ((z - cz) / rz) ** 2;
      if (e > 1 || e < 0.84) continue;
      if (hash3(17, (x - this.gx0) >> 3, y >> 3, (z - this.gz0) >> 3) < 0.18) continue;
      if (this.w.generatedAt(this.w.idx(x, y, z)) === AIR) put(x, y, z, this.leafAt(x, y, z));
    }
    for (let k = 0; k < 5; k++) {
      const a = rng.range(0, Math.PI * 2), len = 26 + rng.int(0, 10);
      for (let s = 0; s < len; s++) {
        const x = cx + Math.round(Math.cos(a) * s), z = cz + Math.round(Math.sin(a) * s), y = fy + Math.round(s * 0.55);
        if (this.nearStairs(i, x, z, 2)) continue;
        for (let ox = 0; ox <= 1; ox++) for (let oz = 0; oz <= 1; oz++) put(x + ox, y, z + oz, MAT.bough);
      }
    }
    this.carveLeaves(put, ceil);
  }

  /** The Leaves (D14): the crown's room carved from its template (src/content/crown.ts) as a floor carves its rooms,
   *  in the crown's palette: a shell of leaves two blocks thick, a floor of bough, the template's pieces, an open eye in
   *  the dome up to the top of the story, and the west doorway onto the stair's step. Carved last in the canopy, so a
   *  limb or the crown's shell that reaches into it gives way to the room. */
  private carveLeaves(put: Put, ceil: number) {
    const L = this.leaves, t = LEAVES_ROOM, h = L.height, W = L.w, D = L.d;
    const leaf = (x: number, y: number, z: number) => put(x, y, z, this.leafAt(x, y, z));
    const at = (c: number, r: number) => (c >= 0 && r >= 0 && c < W && r < D ? t.rows[r][c] : ROCK);
    const open = (c: number, r: number) => at(c, r) !== ROCK;
    const floor = MAT[CROWN_PALETTE.floor], trim = MAT[CROWN_PALETTE.trim], ring = MAT[CROWN_PALETTE.ring];
    for (let r = -2; r < D + 2; r++) for (let c = -2; c < W + 2; c++) {
      if (open(c, r)) continue;
      let near = false;
      for (let dz = -2; dz <= 2 && !near; dz++) for (let dx = -2; dx <= 2 && !near; dx++) near = open(c + dx, r + dz);
      if (near) for (let y = L.y0 - 2; y <= L.y0 + h + 1; y++) leaf(L.x0 + c, y, L.z0 + r);
    }
    for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) {
      const ch = at(c, r), x = L.x0 + c, z = L.z0 + r;
      const top = L.y0 + ROOM_H - 1 + ceilingAt(t.ceiling ?? 'flat', h - ROOM_H, c, r, W, D);
      put(x, L.y0 - 2, z, floor); put(x, L.y0 - 1, z, floor);
      for (let y = L.y0; y <= top; y++) put(x, y, z, AIR);
      const eye = Math.abs(c - 6) <= LEAVES_OCULUS && Math.abs(r - 3) <= LEAVES_OCULUS;
      for (let y = top + 1; y <= (eye ? ceil : L.y0 + h + 1); y++) put(x, y, z, eye ? AIR : this.leafAt(x, y, z));
      const s = CELL_STACK[ch];
      if (!s) continue;
      const m = ch === 'o' ? ring : ch === '#' ? this.leafAt(x, L.y0, z) : trim;
      const n = ch === '#' ? top - L.y0 + 1 : s.h;
      for (let k = 0; k < n; k++) put(x, L.y0 + k, z, m);
    }
    // the doorway: through the shell and over the gap to the stair's tread, a floor of bough and three blocks of air
    for (let z = L.door.z0; z <= L.door.z1; z++) for (let x = L.door.x0; x <= L.door.x1; x++) {
      put(x, L.y0 - 2, z, floor); put(x, L.y0 - 1, z, floor);
      for (let y = L.y0; y < L.y0 + 3; y++) put(x, y, z, AIR);
    }
  }

  /** The base pads' centre cells, in route order: the first one on the disc, then three constellations rising from the tree's
   *  centre (fy is the stars' floor). Every position is fixed (the same on every seed); only the sizes of the pads are seeded. */
  private starSpots(fy: number): Spot[] {
    const [sx, sz] = this.stairAt(STARS - 1);
    const spots: Spot[] = [];
    const a = Math.atan2(sz - this.cz, sx - this.cx);
    spots.push({ x: sx - Math.round(Math.cos(a) * 6), y: fy, z: sz - Math.round(Math.sin(a) * 6) });
    for (let c = 0; c < 3; c++) {
      const a0 = (c / 3) * Math.PI * 2;
      for (let s = 0; s < CONSTELLATION_PADS; s++) {
        const r = 12 + s * 8 + 2 + (LENGTHENED.has(`${c}.${s}`) ? LENGTHEN : 0), aa = a0 + s * 0.4;
        const x = Math.max(this.gx0 + 4, Math.min(this.gx1 - 4, this.cx + Math.round(Math.cos(aa) * r)));
        const z = Math.max(this.gz0 + 4, Math.min(this.gz1 - 4, this.cz + Math.round(Math.sin(aa) * r)));
        const y = Math.min(this.w.sy - 8, fy + 16 + c * 26 + s * 4 + 2);
        spots.push({ x, y, z });
      }
    }
    return spots;
  }

  private stars(put: Put, fy: number, rng: Rng) {
    const [sx, sz] = this.stairAt(STARS - 1);
    const R = STARS_DISC_R;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dz * dz <= R * R) {
      put(sx + dx, fy - 2, sz + dz, BARK); put(sx + dx, fy - 1, sz + dz, BARK);
    }
    const spots = this.starSpots(fy);
    // every hop of the route is one the Triple Jump makes (STARS.md): the bridges between the base pads are pads too
    const clamp = (x: number, z: number): [number, number] => [Math.max(this.gx0 + 4, Math.min(this.gx1 - 4, x)), Math.max(this.gz0 + 4, Math.min(this.gz1 - 4, z))];
    for (const { x, y, z } of bridgePads(spots, clamp)) {
      // the pad's size: one seeded draw. A loss of one to three blocks of width (never below one block across), or a gain of one or two (STARS.md)
      const width = Math.max(1, PAD_WIDTH + PAD_SIZE_STEPS[rng.int(0, PAD_SIZE_STEPS.length - 1)]);
      const lo = Math.floor((width - 1) / 2), hi = width - 1 - lo;
      for (let dz = -lo; dz <= hi; dz++) for (let dx = -lo; dx <= hi; dx++) put(x + dx, y - 1, z + dz, MAT.starstone);
      this.pads.push({ x, y, z });
    }
    this.pads[this.pads.length - 1].up = true;
    this.cloud = cloudAbove(this.pads[this.pads.length - 1]);
  }

}

type Put = (x: number, y: number, z: number, m: number) => void;

function angleDiff(a: number, b: number) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

function column(put: Put, x0: number, z0: number, y0: number, y1: number, r: number, m: number) {
  const R = Math.ceil(r);
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (Math.hypot(dx, dz) <= r)
    for (let y = y0; y <= y1; y++) put(x0 + dx, y, z0 + dz, m);
}

/** The junction of a course's limb with its stair (BRANCHES.md), in the course's frame: from u0 to u1 along, v lanes
 *  either side. On an axis u −1 to 4 and two lanes (the stair is u 0 to 3, one lane either side); on a diagonal, where
 *  branches.ts lays the course on the diagonal grid, u −2 to 5 and three lanes. */
export function junction(b: BranchPlan): [number, number, number] {
  return b.dir[0] !== 0 && b.dir[1] !== 0 ? [-2, 5, 3] : [-1, 4, 2];
}

function blob(w: VoxelWorld, put: Put, x0: number, y0: number, z0: number, r: number) {
  for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy * 2 + dz * dz > r * r) continue;
    const x = x0 + dx, y = y0 + dy, z = z0 + dz;
    if (w.inside(x, y, z) && w.generatedAt(w.idx(x, y, z)) === AIR) put(x, y, z, MAT.leaves);
  }
}
