// The eight main branches of the giant tree (issue #891, GEN 62; the six courses are issue #329,
// docs/design/built/levels/giant-tree/BRANCHES.md). Eight limbs leave the trunk about 45 degrees apart; six of them carry a
// platform course with its own mechanic, from the trunk to a ball of leaves that holds a mobility practice; two are empty.
// Pure data and geometry: no world, no randomness. Every layout and every jump distance is fixed, the same in every seed
// (the owner's worry is frustration: a course is learnt, not rolled). The tree builds the static parts
// (src/world/tree.ts); the moving, vanishing, switching and pulsing pieces are run by src/world/course.ts.

import { MAT } from '../content/materials';
import { WORLD_REACH } from './grid';

export type Cell = [number, number, number];

/** The six mechanics, one per course, in course order (#329, the owner's list; the sixth is the proposal of the issue). */
export const BRANCH_MECHANICS = ['slide', 'lift', 'crumble', 'switch', 'pulse', 'beams'] as const;
export type BranchMechanic = (typeof BRANCH_MECHANICS)[number];

/** What a piece of a course does:
 *  - `static`: stays (the start ledge, the perch in the ball, rests between moving pieces, beams and single cubes);
 *  - `slide`: moves sideways, a block at a time, back and forth `range` blocks either side of its home (its `lat` step);
 *  - `lift`: moves up and down, a block at a time, from its home up to `range` blocks and back;
 *  - `crumble`: vanishes `delay` seconds after a body first stands on it, and comes back `back` seconds later;
 *  - `switch`: one of two groups; landing on one brings the other group, and the one you leave goes;
 *  - `pulse`: solid for `on` seconds of every `period`, from `phase` on. */
export type PieceKind = 'static' | 'slide' | 'lift' | 'crumble' | 'switch' | 'pulse';

export interface CoursePiece {
  kind: PieceKind;
  mat: number;
  /** The piece's cells at home (its offset 0, or solid). */
  cells: Cell[];
  /** slide and lift: how far it travels; period: seconds of a whole cycle (there and back); phase: share of the cycle at t 0. */
  range?: number;
  period?: number;
  phase?: number;
  /** crumble: seconds from the first touch to vanishing, and from vanishing to coming back. */
  delay?: number;
  back?: number;
  /** switch: its group (0 is solid at the start). */
  group?: 0 | 1;
  /** pulse: seconds solid in each period. */
  on?: number;
  /** slide: the whole-block step sideways, in x and z, that one block of its travel moves it (the branch's sideways axis). */
  lat?: [number, number];
}

/** One branch of the tree, as planned. `angle` is in degrees from +x towards +z; `dir` is its unit direction, `lat` the
 *  integer step one block sideways. A course's pieces are in order: the first is the start ledge, the last the perch.
 *  An empty branch (`course` false) has no pieces, no ball and no gift: a bare limb to its tip. */
export interface BranchPlan {
  index: number;
  angle: number;
  course: boolean;
  mechanic: BranchMechanic | null;
  dir: [number, number];
  lat: [number, number];
  /** The y of the bough's top (the branch story's floor), and the x, z where the bough leaves the trunk's wall. */
  limb: number;
  root: [number, number];
  /** The centre of the tip platform (its top block) and of the ball of leaves (the practice floats at the ball's centre). */
  tip: Cell;
  ball: Cell;
  pieces: CoursePiece[];
  /** The radius (blocks from the trunk's centre) where the course's origin (u 0) stands: the stair's foot. */
  stairR: number;
  /** The cell `r` blocks from the trunk's centre along the branch, and `v` blocks sideways (v positive is the `lat` side). */
  at(r: number, v: number): Cell;
  /** The cell at course position `u` (0 is the stair's foot, the tip is TIP_U) and `v` sideways, at the limb's height. */
  onCourse(u: number, v: number): Cell;
}

/** The branch story's floor over the tree's base (TREE_STORIES: the story starts at 88, its floor two blocks over). */
const BRANCH_FLOOR = 88 + 2;
/** The branches leave the trunk's wall at this radius (inside the hollow), and reach WORLD_REACH blocks out at the tip. */
export const BRANCH_INNER = 16;
export const TIP_R = WORLD_REACH;
/** The course's own frame: u is along the branch, 0 at the course's origin, TIP_U at the tip. The course is the branch's outer
 *  end, so its origin sits TIP_U blocks short of the tip. */
export const TIP_U = 27;
/** The ball's radius and its centre over the tip (as the limbs' balls always were: eight blocks over the tip). */
export const BALL_R = 5;
export const BALL_RISE = 8;
/** The course climbs from the start ledge, three over the limb, to the perch, seven over the limb. */
export const LEDGE_RISE = 3;
const PERCH_U = TIP_U - BALL_R;

/** The eight branches, by slot round the trunk: angle in degrees, and the course (mechanic) that is laid on it. The two
 *  empty slots are 45 and 225 degrees; the hall's stair stands near 235 degrees, so the limbs keep clear of it. */
export const BRANCH_ANGLES: readonly number[] = [0, 90, 135, 180, 270, 315, 45, 225];

const H = Math.SQRT1_2;
const DIRECTIONS: Record<number, [number, number]> = {
  0: [1, 0], 45: [H, H], 90: [0, 1], 135: [-H, H], 180: [-1, 0], 225: [-H, -H], 270: [0, -1], 315: [H, -H],
};

/** A piece in the course's frame: u along the branch (0 at the origin, growing outward), v sideways, dy over the ledge. */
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

/** The block each mechanic is built of (DECISIONS §14.8): the moving ones of raft wood, the giving-way of dry leaves, the
 *  pairs pale and shade bough, the pulse of breath leaves, the beams of the branch's own bough. */
function matOf(kind: PieceKind, group?: 0 | 1): number {
  if (kind === 'slide' || kind === 'lift') return MAT.raftwood;
  if (kind === 'crumble') return MAT.dryleaf;
  if (kind === 'switch') return group === 1 ? MAT.shadebough : MAT.palebough;
  if (kind === 'pulse') return MAT.breathleaf;
  return MAT.bough;
}

/** The eight branches of a tree centred on (cx, cz) whose base is `base` (the surface + 1). Fixed: no seed. */
export function branchPlans(cx: number, cz: number, base: number): BranchPlan[] {
  const limb = base + BRANCH_FLOOR - 1;
  return BRANCH_ANGLES.map((angle, index) => {
    const [dx, dz] = DIRECTIONS[angle];
    const lat: [number, number] = [Math.round(-dz) + 0, Math.round(dx) + 0];
    // the cell r blocks out along the branch and v blocks sideways (v positive is the `lat` side), in x and z
    const xz = (r: number, v: number): [number, number] => [Math.round(cx + r * dx - v * dz) + 0, Math.round(cz + r * dz + v * dx) + 0];
    const at = (r: number, v: number): Cell => { const [x, z] = xz(r, v); return [x, limb, z]; };
    const mechanic = index < BRANCH_MECHANICS.length ? BRANCH_MECHANICS[index] : null;
    const isCourse = mechanic !== null;
    const ledge = limb + LEDGE_RISE;
    // a diagonal course is packed to the diagonal lattice: one block of its layout is 1/√2 of a block out, so a hop's gap
    // stays within the jump's reach (a gap of one cell is 2.8 blocks on a diagonal, 2 on an axis); anchored at the ball
    const f = dx !== 0 && dz !== 0 ? H : 1;
    const rOf = (u: number) => TIP_R - (TIP_U - u) * f;
    const stairR = rOf(0);
    // a piece's footprint: on an axis, its layout cells; on a diagonal, every block its band covers, sampled finely, so the
    // footprint has no notch a body could drop through between two corner-touching cells
    const box = (s: Spec): Cell[] => {
      const out: Cell[] = [];
      if (f === 1) {
        for (let k = 0; k < s.len; k++) for (let v = s.v0; v <= s.v1; v++) {
          const [x, z] = xz(rOf(s.u + k), v);
          out.push([x, ledge + s.dy, z]);
        }
        return out;
      }
      const seen = new Set<string>();
      for (let k = -0.5; k <= s.len - 0.5; k += 0.1) for (let v = s.v0 - 0.5; v <= s.v1 + 0.5; v += 0.1) {
        const [x, z] = xz(rOf(s.u + k), v);
        const key = `${x},${z}`;
        if (!seen.has(key)) { seen.add(key); out.push([x, ledge + s.dy, z]); }
      }
      return out;
    };
    const piece = (s: Spec): CoursePiece => {
      const kind = s.p?.kind ?? 'static';
      return { ...s.p, kind, mat: matOf(kind, s.p?.group), cells: box(s), ...(kind === 'slide' ? { lat } : {}) };
    };
    const tip = at(TIP_R, 0);
    const ball: Cell = [tip[0], limb + BALL_RISE, tip[2]];
    const pieces: CoursePiece[] = isCourse
      ? [piece(S(2, 2, -1, 1, 0)), ...LAYOUTS[mechanic!].map(piece), piece(S(PERCH_U, BALL_R + 2, -1, 1, 4))]
      : [];
    const [rx, rz] = xz(BRANCH_INNER, 0);
    const courseAt = (u: number, v: number): Cell => { const [x, z] = xz(rOf(u), v); return [x, limb, z]; };
    return { index, angle, course: isCourse, mechanic, dir: [dx, dz], lat, limb, root: [rx, rz], stairR, tip, ball: isCourse ? ball : tip, pieces, at, onCourse: courseAt };
  });
}


/** The centre of a piece's top at home, where a body stands on it (feet height). */
export function standOn(p: CoursePiece): { x: number; y: number; z: number } {
  const n = p.cells.length;
  const x = p.cells.reduce((a, c) => a + c[0], 0) / n, z = p.cells.reduce((a, c) => a + c[2], 0) / n;
  return { x: x + 0.5, y: Math.max(...p.cells.map(c => c[1])) + 1, z: z + 0.5 };
}

/** The practice of each course, in course order (#329, the owner's six of 2026-11-26), each where its course asks the most
 *  of what it gives: the sideways movers give the Shift sprint (Fartlek, #263); the lifts the double jump (#293); the dry
 *  leaves, where speed is all, the second faster movement (Flow: the one built practice whose effect is a faster walk and
 *  that carries the movement tag); the alternating pairs the wall jump (#294); the rhythm the dash (Irimi, #261); the
 *  beams, where an edge is the danger, the crouch that never falls off one (Child's Pose, #262). Two of them are built on other
 *  branches (`double-jump`, `wall-jump`): until they are merged, their balls hold nothing (the game asks ITEM_BY_ID). */
export const BRANCH_PRACTICES: readonly string[] = ['fartlek', 'double-jump', 'flow', 'wall-jump', 'irimi', 'balasana'];
