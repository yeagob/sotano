// The eight branches of the giant tree (issues #329 and #891, docs/design/built/levels/giant-tree/BRANCHES.md): eight
// limbs about 45 degrees apart, each as long as the world's box allows along its direction. Six carry a platform course
// with its own mechanic, from the stair at the course's foot to a ball of leaves that holds a mobility practice; two are
// bare limbs with nothing on them. Pure data and geometry: no world, no randomness. Every layout and every jump distance
// is fixed, the same in every seed (the owner's worry is frustration: a course is learnt, not rolled). The tree builds
// the static parts (src/world/tree.ts); the moving, vanishing, switching and pulsing pieces are run by
// src/world/course.ts.

import { MAT } from '../content/materials';

export type Cell = [number, number, number];

/** The six mechanics, one per branch, in branch order (#329, the owner's list; the sixth is the proposal of the issue). */
export const BRANCH_MECHANICS = ['slide', 'lift', 'crumble', 'switch', 'pulse', 'beams'] as const;
export type BranchMechanic = (typeof BRANCH_MECHANICS)[number];

/** What a piece of a course does:
 *  - `static`: stays (the start ledge, the perch in the ball, rests between moving pieces, beams and single cubes);
 *  - `slide`: moves sideways, a block at a time, back and forth `range` blocks either side of its home;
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
  /** slide: the whole-block step, in x and z, of one block of its travel (the branch's sideways step). */
  lat?: [number, number];
}

/** One branch, as planned. `angle` is in degrees from +x towards +z, `dir` its unit direction and `lat` the whole-block
 *  step one block sideways. A course branch has its pieces in the order a body crosses them (the first is the start
 *  ledge, the last the perch in the ball); an empty branch (`course` false, issue #891) has no piece, no ball and no
 *  gift: a bare limb to its tip platform. */
export interface BranchPlan {
  index: number;
  angle: number;
  course: boolean;
  mechanic: BranchMechanic | null;
  dir: [number, number];
  lat: [number, number];
  /** The top of the bough (the hall's floor), and the x, z where the bough starts, inside the trunk's wall. */
  limb: number;
  root: [number, number];
  /** The centre of the tip platform (its top block) and of the ball of leaves (the practice floats at the ball's centre).
   *  An empty branch has no ball: its `ball` is its tip. */
  tip: Cell;
  ball: Cell;
  pieces: CoursePiece[];
  /** Blocks from the trunk's centre to the course's origin (u 0, the stair's foot) and to the tip (BRANCH_REACH). */
  stairR: number;
  tipR: number;
  /** The cell `r` blocks from the trunk's centre along the branch and `v` sideways (v positive is the `lat` side), at
   *  the limb's height. */
  at(r: number, v: number): Cell;
  /** The course's length: u at the tip, under the ball (issue #891: the course runs from the trunk to the tip). */
  tipU: number;
  /** The cell at course position `u` (0 the stair's foot, `tipU` the tip) and `v` sideways, at the limb's height. */
  onCourse(u: number, v: number): Cell;
  /** The columns (x, z) of the course's band from `u0` to `u1` along and `v0` to `v1` sideways: the footprint a piece of
   *  that size has, on an axis or on a diagonal. */
  courseCells(u0: number, u1: number, v0: number, v1: number): [number, number][];
}

/** The branch story's floor over the tree's base (TREE_STORIES: the story starts at 88, its floor two blocks over). */
const BRANCH_FLOOR = 88 + 2;
/** The bough starts inside the branch story's wall (r 20, wall 3, one in). */
export const BRANCH_INNER = 16;
/** The branch story's trunk radius: the outer face of its wall, where a limb comes out into the air. */
const TRUNK_FACE = 20;
/** Before issue #891 every tip was 50 blocks from the trunk's line (the course's origin 23 out, the tip 27 further). */
export const OLD_TIP = 50;
/** How far each branch's tip is from the trunk's centre, by angle (issue #891). The world's box is NOT changed: 239 by 149
 *  blocks with the trunk at (119, 74) (WORLD_SIZE, src/world/floor.ts). Each tip is as far out as the box allows with
 *  everything built at it, the tip platform (radius 3) and, on a course, its ball (radius BALL_R), at least two blocks
 *  inside every edge: 112 east and west, 67 north and south, 95 on the course diagonals and 98 on the empty ones. Five
 *  times the old length would be far more than any direction allows, so the box is the limit everywhere. BRANCHES.md has
 *  the table; tests/tree-climb.test.ts checks every margin against the real world's box. */
export const BRANCH_REACH: Readonly<Record<number, number>> = {
  0: 112, 45: 98, 90: 67, 135: 95, 180: 112, 225: 98, 270: 67, 315: 95,
};
/** The visible length of a limb: from the outer face of the trunk's wall to the centre of its tip. */
export function limbLength(tipR: number): number { return tipR - TRUNK_FACE; }
/** The course's own frame: u along the branch, 0 at the course's origin (the stair's foot), `tipU` at the tip. Before
 *  issue #891 every course was TIP_U long. Now a course runs the whole limb: its stair's foot stands just outside the
 *  trunk, COURSE_START blocks from its centre (or a little further, to fit a whole piece), and its pieces run on to the
 *  ball at the tip (courseLayout). */
export const TIP_U = 27;
/** The least distance from the trunk's centre to a course's stair foot: three blocks outside the trunk's face (as the old
 *  course's origin, 23), so the junction with the stair stays out of the wall. */
export const COURSE_START = 23;
/** The ball's radius and its centre over the tip (as the limbs' balls always were: eight blocks over the tip). */
export const BALL_R = 5;
export const BALL_RISE = 8;
/** The course climbs from the start ledge, three over the limb, to the perch, seven over the limb. */
export const LEDGE_RISE = 3;

/** The eight branches by index: its angle. The first six carry the courses in BRANCH_MECHANICS order (the slide at 0, the
 *  lift at 90, the crumble at 135, the pairs at 180, the pulse at 315, the beams at 270); the last two, at 45 and 225, are
 *  empty (issue #891: "two of the branches empty"). Two courses must lie on diagonals. The pulse is one: its pieces are
 *  all three wide in one line, so turned 45 degrees its hops stay short. The crumble is the other (BRANCHES.md). */
export const BRANCH_ANGLES: readonly number[] = [0, 90, 135, 180, 315, 270, 45, 225];

const H = Math.SQRT1_2;
const DIRECTIONS: Readonly<Record<number, [number, number]>> = {
  0: [1, 0], 45: [H, H], 90: [0, 1], 135: [-H, H], 180: [-1, 0], 225: [-H, -H], 270: [0, -1], 315: [H, -H],
};

/** A piece in the course's frame: u along the branch (0 at the origin, growing outward), v sideways, dy over the ledge. */
export interface Spec { u: number; len: number; v0: number; v1: number; dy: number; p?: Partial<CoursePiece> & { kind?: PieceKind } }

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

/** What follows the last whole round of a course to fill the rest of its limb (issue #891), in turn: the mechanic's last
 *  pieces at three over the ledge, the hardest of its round (the fastest slide, the shortest crumble, the last lift with
 *  its still step, the pairs still alternating, the shortest pulse, single cubes). */
const FILLERS: Record<BranchMechanic, Spec[]> = {
  slide: [S(0, 2, -1, 1, 3, { kind: 'slide', range: 2, period: 3.2, phase: 0.75 })],
  lift: [S(0, 2, -1, 1, 3), S(0, 2, -1, 1, 1, { kind: 'lift', range: 3, period: 3.6, phase: 0.6 })],
  crumble: [S(0, 2, -1, 1, 3, { kind: 'crumble', delay: 0.7, back: 3 })],
  switch: [S(0, 2, -2, 0, 3, { kind: 'switch', group: 0 }), S(0, 2, 0, 2, 3, { kind: 'switch', group: 1 })],
  pulse: [S(0, 2, -1, 1, 3, { kind: 'pulse', period: 3.2, on: 1.6, phase: 0 })],
  beams: [S(0, 1, 0, 0, 3)],
};

/** A course as long as its limb (issue #891). The mechanic's layout (LAYOUTS, u 5 to 21, rising from the ledge's height to
 *  three over it) is one round. Whole rounds follow one another along the limb, each after a still rest piece three over
 *  the ledge, two long, so the next round starts with a drop of three blocks onto its first piece. What is left after
 *  the last whole round is filled with the mechanic's hardest pieces (FILLERS), and the perch into the ball ends it. The
 *  layout's numbers are kept in every round: the crumble's delays, the lifts' and slides' travel and timing, the pairs'
 *  alternation. Only the pulse's phases run on along the course, 0.8 s a piece, so its wave keeps going out along the
 *  branch. `maxTip` is the longest course that fits between COURSE_START and the tip. */
export function courseLayout(mechanic: BranchMechanic, maxTip: number): { specs: Spec[]; tipU: number } {
  const specs: Spec[] = [];
  let pulse = 0;
  const add = (sp: Spec, u: number) => {
    const p = sp.p?.kind === 'pulse' ? { ...sp.p, phase: Number(((pulse++ % 4) * 0.8).toFixed(1)) } : sp.p && { ...sp.p };
    specs.push({ ...sp, u, p });
  };
  const end = (sp: Spec) => sp.u + sp.len - 1;
  // the highest a piece's top reaches over the ledge (a lift carries its top up by its travel)
  const top = (sp: Spec) => sp.dy + (sp.p?.kind === 'lift' ? sp.p.range ?? 0 : 0);
  // the tip after a piece ending at u `e` with its top `d` over the ledge: still steps up to 3 if needed, then the perch
  const tipAfter = (e: number, d: number) => e + 2 + 3 * Math.max(0, 3 - d) + BALL_R;
  const round = (at: number) => LAYOUTS[mechanic].map(sp => ({ ...sp, u: sp.u - 5 + at }));
  const fits = (r: Spec[]) => { const l = r[r.length - 1]; return tipAfter(end(l), top(l)) <= maxTip; };
  let at = 5;
  for (const sp of round(at)) add(sp, sp.u);
  while (fits(round(at + 20))) {
    specs.push(S(at + 17, 2, -1, 1, 3));
    at += 20;
    for (const sp of round(at)) add(sp, sp.u);
  }
  const fill = FILLERS[mechanic];
  for (let k = 0; ; k++) {
    const sp = fill[k % fill.length], u = end(specs[specs.length - 1]) + 2;
    if (tipAfter(u + sp.len - 1, top(sp)) > maxTip) break;
    add(sp, u);
  }
  // the end: still steps up to three over the ledge if the last piece is lower, then the perch to the ball's centre
  const last = specs[specs.length - 1];
  let e = end(last);
  for (let d = top(last) + 1; d <= 3; d++) { specs.push(S(e + 2, 2, -1, 1, d)); e += 3; }
  const tipU = e + 2 + BALL_R;
  specs.push(S(tipU - BALL_R, BALL_R + 2, -1, 1, 4));
  return { specs, tipU };
}

/** The eight branches of a tree centred on (cx, cz) whose base is `base` (the surface + 1). Fixed: no seed. */
export function branchPlans(cx: number, cz: number, base: number): BranchPlan[] {
  const limb = base + BRANCH_FLOOR - 1;
  return BRANCH_ANGLES.map((angle, index) => {
    const [dx, dz] = DIRECTIONS[angle];
    const lat: [number, number] = [Math.round(-dz) + 0, Math.round(dx) + 0];
    // the column r blocks out along the branch and v sideways (`+ 0` turns −0 into 0, so plans compare as data)
    const xz = (r: number, v: number): [number, number] => [Math.round(cx + r * dx - v * dz) + 0, Math.round(cz + r * dz + v * dx) + 0];
    const at = (r: number, v: number): Cell => { const [x, z] = xz(r, v); return [x, limb, z]; };
    const mechanic = index < BRANCH_MECHANICS.length ? BRANCH_MECHANICS[index] : null;
    const tipR = BRANCH_REACH[angle], tip = at(tipR, 0);
    const diag = dx !== 0 && dz !== 0, sx = Math.sign(dx), sz = Math.sign(dz);
    // a block of the course along the branch: one block on an axis, one and a half half-diagonals (1.06) on a diagonal
    const unit = diag ? 1.5 * H : 1, tipDist = Math.hypot(tip[0] - cx, tip[2] - cz);
    const course = mechanic ? courseLayout(mechanic, Math.floor((tipDist - COURSE_START) / unit + 1e-9)) : null;
    const tipU = course?.tipU ?? TIP_U;
    // The course's frame, anchored at the tip (under the ball). On an axis a block of the layout is a block of the world.
    // On a diagonal the grid has no whole-block step of one block's length, so the layout is laid on the diagonal grid:
    // A is a column's place along the branch and B sideways, in half-diagonals from the tip (a column at A, B is the tip
    // plus (A·sx − B·sz, A·sz + B·sx) / 2, so A and B have the same parity). A block of the layout along the branch is one
    // and a half half-diagonals (about 1.06 blocks), so a block of air between two pieces is a block of air in the world
    // (two rows between them: their nearest blocks are a knight's move apart) and the courses keep their pace and their
    // rhythm; a block sideways is a whole diagonal step (1.41 blocks), so a lane is a staircase of blocks a body walks
    // and never a chain of corners. A piece fills every column of its rows and of its lanes, one half-step wider on each
    // side.
    const rowOf = (u: number) => Math.floor(1.5 * (u - tipU));
    const column = (A: number, B: number): [number, number] => [tip[0] + (A * sx - B * sz) / 2 + 0, tip[2] + (A * sz + B * sx) / 2 + 0];
    const courseCells = (u0: number, u1: number, v0: number, v1: number): [number, number][] => {
      const out: [number, number][] = [];
      if (!diag) {
        for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) out.push(xz(tipR - (tipU - u), v));
        return out;
      }
      for (let A = rowOf(u0); A <= rowOf(u1); A++) for (let B = 2 * v0 - 1; B <= 2 * v1 + 1; B++)
        if ((A - B) % 2 === 0) out.push(column(A, B));
      return out;
    };
    const onCourse = (u: number, v: number): Cell => {
      // (on an odd row, the column on the side of the limb's corner blocks, so v 0 is always over the limb: tree.ts)
      const A = rowOf(u), B = 2 * v + (((A % 2) + 2) % 2) * sx * sz;
      const [x, z] = diag ? column(A, B) : xz(tipR - (tipU - u), v);
      return [x, limb, z];
    };
    const ledge = limb + LEDGE_RISE;
    const box = (s: Spec): Cell[] => courseCells(s.u, s.u + s.len - 1, s.v0, s.v1).map(([x, z]): Cell => [x, ledge + s.dy, z]);
    const piece = (s: Spec): CoursePiece => {
      const kind = s.p?.kind ?? 'static';
      return { ...s.p, kind, mat: matOf(kind, s.p?.group), cells: box(s), ...(kind === 'slide' ? { lat } : {}) };
    };
    const pieces = course ? [piece(S(2, 2, -1, 1, 0)), ...course.specs.map(piece)] : [];
    return {
      index, angle, course: mechanic !== null, mechanic, dir: [dx, dz], lat, limb, root: xz(BRANCH_INNER, 0),
      tip, ball: mechanic ? [tip[0], limb + BALL_RISE, tip[2]] : tip, pieces, tipR, tipU, at, onCourse, courseCells,
      stairR: Math.hypot(onCourse(0, 0)[0] - cx, onCourse(0, 0)[2] - cz),
    };
  });
}

/** The centre of a piece's top at home, where a body stands on it (feet height). */
export function standOn(p: CoursePiece): { x: number; y: number; z: number } {
  const n = p.cells.length;
  const x = p.cells.reduce((a, c) => a + c[0], 0) / n, z = p.cells.reduce((a, c) => a + c[2], 0) / n;
  return { x: x + 0.5, y: Math.max(...p.cells.map(c => c[1])) + 1, z: z + 0.5 };
}

/** The practice of each branch, in branch order: one fixed body practice per course, at the end of its branch (owner's
 *  decision on #891, replacing the six of 2026-11-26). Each sits where its course asks the most of what it gives: the
 *  sideways movers give the hook that reaches across a moving gap (Tender la mano, Lend a Hand, #1076; it took Fartlek's
 *  place, and Fartlek stays in the treasure pool); the lifts the double jump (#293); the dry leaves, which give way
 *  under you, the cling that holds you on a wall (Yielding to the Wall); the alternating pairs the wall jump (#294); the
 *  rhythm the dash (Irimi, #261); the beams, where an edge is the danger, the catch of an edge (Ledge Grab). A practice not
 *  in this build leaves its ball empty (the game asks ITEM_BY_ID). */
export const BRANCH_PRACTICES: readonly string[] = ['lend-a-hand', 'double-jump', 'wall-slide', 'wall-jump', 'irimi', 'ledge-grab'];
