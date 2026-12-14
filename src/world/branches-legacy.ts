// Snapshot of the pre-G62 tree branch geometry and gift locations. Keep deterministic for saved worlds.
import { MAT, AIR } from '../content/materials';
import type { Rng } from '../core/rng';
import type { BranchPlan, BranchMechanic, Cell, CoursePiece, PieceKind } from './branches';
import { BRANCH_MECHANICS } from './branches';

export interface LegacyBranchPlan {
  index: number;
  mechanic: BranchMechanic;
  dir: 1 | -1;
  zl: number;
  limb: number;
  /** The x where the limb starts, inside the trunk's wall, and the x of the course's origin (u 0). */
  xIn: number;
  x0: number;
  /** The centre of the tip platform (its top block) and of the ball of leaves (the practice floats at the ball's centre). */
  tip: Cell;
  ball: Cell;
  /** The pieces in the order a body crosses them: the first is the start ledge, the last the perch in the ball. */
  pieces: CoursePiece[];
}

/** The branch story's floor over the tree's base (TREE_STORIES: the story starts at 88, its floor two blocks over). */
const BRANCH_FLOOR = 88 + 2;
/** Where the limbs leave: three lines on each side of the trunk, eleven blocks apart (the world is wider east to west). */
const LINES = [-11, 0, 11] as const;
/** From the centre: the inside of the branch story's wall (r 20, wall 3, one in), the course's origin, the tip. */
const INNER = 16;
const ORIGIN = 23;
export const TIP_U = 27;
/** The ball's radius and its centre over the tip (as the limbs' balls always were: eight blocks over the tip). */
export const BALL_R = 5;
export const BALL_RISE = 8;
/** The course climbs from the start ledge, three over the limb, to the perch, seven over the limb. */
export const LEDGE_RISE = 3;
const PERCH_U = TIP_U - BALL_R;

/** A piece in the course's frame: u along the branch (0 at the origin, growing outward), v across (z), dy over the ledge. */
interface Spec { u: number; len: number; v0: number; v1: number; dy: number; p?: Partial<CoursePiece> & { kind?: PieceKind } }

const S = (u: number, len: number, v0: number, v1: number, dy: number, p?: Spec['p']): Spec => ({ u, len, v0, v1, dy, p });

/** The six layouts (BRANCHES.md has the table). Every hop is at most one block up; a hop up crosses one block of air (two
 *  late in a course), a level hop at most two; the difficulty rises along a course by the timing, never by the jump. */
const LAYOUTS: Record<BranchMechanic, Spec[]> = {
  // sideways movers, three wide so a block of travel in mid-jump still leaves ground under you
  slide: [
    S(5, 2, -1, 1, 0, { kind: 'slide', range: 1, period: 3.2, phase: 0 }),
    S(8, 2, -1, 1, 1, { kind: 'slide', range: 2, period: 4.8, phase: 0.5 }),
    S(11, 2, -1, 1, 1),
    S(14, 2, -1, 1, 2, { kind: 'slide', range: 2, period: 4.0, phase: 0.25 }),
    S(17, 2, -1, 1, 3, { kind: 'slide', range: 2, period: 3.2, phase: 0.75 }),
    S(20, 1, -1, 1, 3),
  ],
  // up-and-down movers: each one is boarded where it meets the step before, and carries you to the next
  lift: [
    S(5, 2, -1, 1, 0, { kind: 'lift', range: 2, period: 4.0, phase: 0 }),
    S(9, 2, -1, 1, 2),
    S(12, 2, -1, 1, 0, { kind: 'lift', range: 3, period: 4.8, phase: 0.3 }),
    S(16, 2, -1, 1, 3),
    S(19, 2, -1, 1, 1, { kind: 'lift', range: 3, period: 3.6, phase: 0.6 }),
  ],
  // dry leaves that give way: the delay shortens and the pieces narrow as you go
  crumble: [
    S(5, 2, -1, 1, 0, { kind: 'crumble', delay: 1.2, back: 3 }),
    S(8, 2, -1, 1, 1, { kind: 'crumble', delay: 1.2, back: 3 }),
    S(11, 2, 0, 1, 1, { kind: 'crumble', delay: 1.0, back: 3 }),
    S(14, 1, -1, 0, 2, { kind: 'crumble', delay: 0.9, back: 3 }),
    S(16, 2, -1, 1, 2, { kind: 'crumble', delay: 0.8, back: 3 }),
    S(19, 2, -1, 1, 3, { kind: 'crumble', delay: 0.7, back: 3 }),
  ],
  // alternating pairs, zig-zag: always jump to the other colour, never jump in place
  switch: [
    S(5, 2, -2, 0, 0, { kind: 'switch', group: 0 }),
    S(8, 2, 0, 2, 1, { kind: 'switch', group: 1 }),
    S(11, 2, -2, 0, 1, { kind: 'switch', group: 0 }),
    S(14, 2, 0, 2, 2, { kind: 'switch', group: 1 }),
    S(17, 2, -2, 0, 3, { kind: 'switch', group: 0 }),
    S(20, 1, -1, 1, 3, { kind: 'switch', group: 1 }),
  ],
  // a wave that runs out along the branch: each piece comes 0.8 s after the one before, and stays a little less
  pulse: [
    S(5, 2, -1, 1, 0, { kind: 'pulse', period: 3.2, on: 2.0, phase: 0 }),
    S(8, 2, -1, 1, 1, { kind: 'pulse', period: 3.2, on: 2.0, phase: 0.8 }),
    S(11, 2, -1, 1, 1, { kind: 'pulse', period: 3.2, on: 2.0, phase: 1.6 }),
    S(14, 2, -1, 1, 2, { kind: 'pulse', period: 3.2, on: 1.8, phase: 2.4 }),
    S(17, 2, -1, 1, 3, { kind: 'pulse', period: 3.2, on: 1.6, phase: 0 }),
    S(20, 1, -1, 1, 3, { kind: 'pulse', period: 3.2, on: 1.6, phase: 0.8 }),
  ],
  // precision: a beam one block wide, single cubes in the air, a second beam, and two cubes to the ball
  beams: [
    S(5, 5, 0, 0, 0),
    S(11, 1, 0, 0, 1),
    S(13, 1, -1, -1, 1),
    S(15, 3, -1, -1, 2),
    S(19, 1, 0, 0, 3),
    S(21, 1, 0, 0, 3),
  ],
};

/** The block each mechanic is built of (DECISIONS ┬º14.8): the moving ones of raft wood, the giving-way of dry leaves, the
 *  pairs pale and shade bough, the pulse of breath leaves, the beams of the branch's own bough. */
function matOf(kind: PieceKind, group?: 0 | 1): number {
  if (kind === 'slide' || kind === 'lift') return MAT.raftwood;
  if (kind === 'crumble') return MAT.dryleaf;
  if (kind === 'switch') return group === 1 ? MAT.shadebough : MAT.palebough;
  if (kind === 'pulse') return MAT.breathleaf;
  return MAT.bough;
}

/** The six branches of a tree centred on (cx, cz) whose base is `base` (the surface + 1). Fixed: no seed. */
export function legacyBranchPlans(cx: number, cz: number, base: number): LegacyBranchPlan[] {
  const limb = base + BRANCH_FLOOR - 1;
  return BRANCH_MECHANICS.map((mechanic, index) => {
    const dir: 1 | -1 = index < 3 ? 1 : -1, dz = LINES[index % 3], zl = cz + dz;
    const xIn = cx + dir * Math.floor(Math.sqrt(INNER * INNER - dz * dz)), x0 = cx + dir * ORIGIN;
    const at = (u: number) => x0 + dir * u;
    const ledge = limb + LEDGE_RISE;
    const box = (s: Spec): Cell[] => {
      const out: Cell[] = [];
      for (let k = 0; k < s.len; k++) for (let v = s.v0; v <= s.v1; v++) out.push([at(s.u + k), ledge + s.dy, zl + v]);
      return out;
    };
    const piece = (s: Spec): CoursePiece => {
      const kind = s.p?.kind ?? 'static';
      return { ...s.p, kind, mat: matOf(kind, s.p?.group), cells: box(s), ...(kind === 'slide' ? { lat: [0, 1] as [number, number] } : {}) };
    };
    const start = piece(S(2, 2, -1, 1, 0));
    const perch = piece(S(PERCH_U, BALL_R + 2, -1, 1, 4));
    const tip: Cell = [at(TIP_U), limb, zl];
    return {
      index, mechanic, dir, zl, limb, xIn, x0, tip, ball: [at(TIP_U), limb + BALL_RISE, zl],
      pieces: [start, ...LAYOUTS[mechanic].map(piece), perch],
    };
  });
}

export const LEGACY_BRANCH_PRACTICES: readonly string[] = ['fartlek', 'double-jump', 'flow', 'wall-jump', 'irimi', 'balasana'];

export function adaptLegacyBranch(b: LegacyBranchPlan, cx: number): BranchPlan {
  return {
    ...b, angle: b.dir === 1 ? 0 : 180, course: true, dir: [b.dir, 0], lat: [0, 1],
    root: [b.xIn, b.zl], stairR: ORIGIN, tipR: ORIGIN + TIP_U, tipU: TIP_U,
    at: (r, v) => [cx + b.dir * r, b.limb, b.zl + v],
    onCourse: (u, v) => [b.x0 + b.dir * u, b.limb, b.zl + v],
    courseCells: (u0, u1, v0, v1) => {
      const out: [number, number][] = [];
      for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) out.push([b.x0 + b.dir * u, b.zl + v]);
      return out;
    },
  };
}

type Put = (x: number, y: number, z: number, m: number) => void;

function legacyBlob(put: Put, genGet: (x: number, y: number, z: number) => number, x0: number, y0: number, z0: number, r: number) {
  for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy * 2 + dz * dz > r * r) continue;
    const x = x0 + dx, y = y0 + dy, z = z0 + dz;
    if (genGet(x, y, z) === AIR) put(x, y, z, MAT.leaves);
  }
}

export function carveLegacyBranches(plans: readonly LegacyBranchPlan[], cx: number, cz: number, r: number, put: Put, rng: Rng, nearStairs: (x: number, z: number) => boolean, genGet: (x: number, y: number, z: number) => number) {
  for (const b of plans) {
    const L = b.limb, at = (u: number) => b.x0 + b.dir * u;
    const u0 = (b.xIn - b.x0) * b.dir;
    for (let u = u0; u <= TIP_U; u++) for (let v = -2; v <= 2; v++) {
      const x = at(u), z = b.zl + v;
      if (nearStairs(x, z)) continue;
      if (v === 0 || (u >= -1 && u <= 4)) for (let y = L - (u < 10 ? 2 : 1); y <= L; y++) put(x, y, z, MAT.bough);
      if (Math.hypot(x - cx, z - cz) <= r + 1) for (let y = L + 1; y <= L + 4; y++) put(x, y, z, AIR);
    }
    const [tx, , tz] = b.tip;
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dz * dz <= 10) put(tx + dx, L, tz + dz, MAT.bough);
    // the stair from the limb to the start ledge (u 0 to 3), three wide
    for (let u = 0; u <= 3; u++) for (let v = -1; v <= 1; v++) for (let y = L + 1; y <= L + Math.min(3, u + 1); y++) put(at(u), y, b.zl + v, MAT.bough);
    // the course's still pieces and the perch (the first piece is the ledge, built above)
    for (const p of b.pieces.slice(1)) if (p.kind === 'static') for (const [x, y, z] of p.cells) put(x, y, z, p.mat);
    // the ball, as it always was, then its hollow, the hole the perch runs through, and the eye on top
    const [bx, by, bz] = b.ball;
    legacyBlob(put, genGet, bx, by, bz, BALL_R);
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dz * dz <= 6.25) {
      for (let y = by; y <= by + 2; y++) put(bx + dx, y, bz + dz, AIR);
      if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) put(bx + dx, by + 3, bz + dz, AIR);
    }
    for (let u = TIP_U - BALL_R - 1; u <= TIP_U; u++) for (let v = -1; v <= 1; v++) for (let y = by; y <= by + 2; y++) {
      if (genGet(at(u), y, b.zl + v) === MAT.leaves) put(at(u), y, b.zl + v, AIR);
    }
    if (b.mechanic === 'beams') for (let n = 0; n < 6; n++) {
      const c: Cell = [at(rng.int(6, 20)), L + 11 + rng.int(0, 2), b.zl + rng.int(-3, 3)];
      put(c[0], c[1], c[2], MAT.bough);
    }
  }
}
