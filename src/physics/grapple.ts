// Tender la mano (Lend a Hand, issue #1076, docs/design/not-built/practices/LEND-A-HAND.md): the grappling hook's rope.
// Pure logic, no three.js and no DOM, so the tests drive it with plain bodies and plain grids:
//   - `castHook`: the hook flies in a straight line along the aim and stops at the first solid block in range;
//   - `Grapple`: the button's state machine (press fires or reels, release swings, a short tap cuts);
//   - `ropeStep`: one frame of the rope on a body's velocity (reel in, swing as a pendulum), before the voxel move, so
//     the body is only ever moved through the collision (it never ends inside a block, whatever the rope does); a block
//     between the hand and the anchor snaps the rope (`ropeClear`);
//   - `ropeHolds`: the anchor is still there (a broken or changed block cuts the rope).
// The player owns one Grapple (src/entities/player.ts); the game decides when the right button is the hook
// (`rightButtonVerb`, src/input/context-button.ts) and draws the rope (src/render/grapple-rope.ts, provisional art).

import { raycastVoxels } from './raycast';
import type { Body } from './voxel-collide';

type Solid = (x: number, y: number, z: number) => boolean;

/** How far the hook flies, in blocks, from the eye along the aim. A miss only has a visual preview. */
export const HOOK_RANGE = 14;
export const HOOK_OUT_S = .28;
export const HOOK_RETURN_S = .2;
export const HOOK_TIP_S = .06;
type Point = { x: number; y: number; z: number };
/** A missed cast is presentation only, never a Rope. */
export interface HookMiss { start: Point; end: Point; t: number }

/** Preview an unobstructed miss; a clipped eye is never a cast through solid terrain. */
export function hookMiss(solid: Solid, origin: Point, dir: Point, t: number): HookMiss | null {
  const d = Math.hypot(dir.x, dir.y, dir.z);
  if (!d || raycastVoxels(solid, origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, HOOK_RANGE)) return null;
  const k = HOOK_RANGE / d;
  return { start: { ...origin }, end: { x: origin.x + dir.x*k, y: origin.y + dir.y*k, z: origin.z + dir.z*k }, t };
}

/** The hook follows the cast ray outward, then returns to the current hand. */
export function missPoint(m: HookMiss, t: number, hand: Point): Point | null {
  const elapsed = Math.max(0, t - m.t);
  if (elapsed >= HOOK_OUT_S + HOOK_TIP_S + HOOK_RETURN_S) return null;
  if (elapsed >= HOOK_OUT_S && elapsed < HOOK_OUT_S+HOOK_TIP_S) return { ...m.end };
  const returning = elapsed >= HOOK_OUT_S+HOOK_TIP_S;
  const a = returning ? m.end : m.start, b = returning ? hand : m.end;
  const k = returning ? (elapsed-HOOK_OUT_S-HOOK_TIP_S)/HOOK_RETURN_S : elapsed/HOOK_OUT_S;
  return { x: a.x+(b.x-a.x)*k, y: a.y+(b.y-a.y)*k, z: a.z+(b.z-a.z)*k };
}
/** How fast a held button reels the rope in, blocks/s: the body is pulled toward the anchor at this steady speed. */
export const REEL_SPEED = 9;
/** The rope never reels shorter than this, in blocks (the body hangs a little under the anchor, never on it). */
export const ROPE_MIN = 1.5;
/** A press shorter than this, in seconds, with a rope already out, is a tap: it cuts the rope. */
export const TAP_S = 0.2;
/** Where the rope is tied on the body, above the feet: the right hand at chest height. */
export const TIE_Y = 1.3;
/** The body's own push while it hangs in the air, blocks/s² (a small steer of the swing, never a brake). */
export const SWING_PUSH = 6;
/** The body never moves faster than this on the rope, blocks/s (a safety cap; a full reel is REEL_SPEED). */
export const ROPE_MAX_SPEED = 30;
/** A rope longer than this between the hand and the anchor is cut (a teleport, a carry, a realm swap). */
export const ROPE_SNAP = HOOK_RANGE + 4;
/** The anchor point sits this far off the face it bit, so a ray from it starts in the air. */
const FACE_OFF = 0.02;

/** Where the hook bit: the block (and its material, to notice a change) and the point on its face. */
export interface Rope {
  /** The anchor block. */
  cx: number; cy: number; cz: number;
  /** The anchor block's material when it was bitten: another material there cuts the rope. */
  mat: number;
  /** The point the rope hangs from, just off the bitten face. */
  ax: number; ay: number; az: number;
  /** The free length of rope, blocks: the body is never further than this from the anchor. */
  length: number;
}

/**
 * Fires the hook from `(ox, oy, oz)` along `(dx, dy, dz)`: the first solid block within HOOK_RANGE, or null. The DDA walk
 * visits every cell the line crosses, so the hook never passes through a block to bite one behind it. `mat` reads the
 * material at a cell (kept on the rope to notice a change). `from` is where the rope is tied (the hand): the rope's
 * starting length is the distance from it to the anchor.
 */
export function castHook(solid: Solid, mat: (x: number, y: number, z: number) => number,
  ox: number, oy: number, oz: number, dx: number, dy: number, dz: number,
  from: { x: number; y: number; z: number }, range = HOOK_RANGE): Rope | null {
  const hit = raycastVoxels(solid, ox, oy, oz, dx, dy, dz, range);
  // a hit at t 0 is the eye inside a block (a wall clipped into): nothing to throw from
  if (!hit || hit.t <= 0 || (hit.nx === 0 && hit.ny === 0 && hit.nz === 0)) return null;
  const l = Math.hypot(dx, dy, dz);
  const ax = ox + dx / l * hit.t + hit.nx * FACE_OFF, ay = oy + dy / l * hit.t + hit.ny * FACE_OFF, az = oz + dz / l * hit.t + hit.nz * FACE_OFF;
  const length = Math.max(ROPE_MIN, Math.hypot(from.x - ax, from.y - ay, from.z - az));
  return { cx: hit.x, cy: hit.y, cz: hit.z, mat: mat(hit.x, hit.y, hit.z), ax, ay, az, length };
}

/** The anchor still holds: its block is solid and is the same material the hook bit. */
export function ropeHolds(rope: Rope, solid: Solid, mat: (x: number, y: number, z: number) => number): boolean {
  return solid(rope.cx, rope.cy, rope.cz) && mat(rope.cx, rope.cy, rope.cz) === rope.mat;
}

/** What the rope is doing: no rope, reeling in (the button held), or swinging (the button up, the rope still on). */
export type GrappleMode = 'free' | 'reel' | 'swing';

/** What a press did: fired a hook that bit, fired one that missed, or took hold of the rope already out (reel). */
export type GrapplePress = 'fired' | 'missed' | 'held';
/** What a release did: cut the rope (a tap), let it swing, or nothing (no rope). */
export type GrappleRelease = 'cut' | 'swing' | 'none';

/**
 * The button's state machine (owner's decisions, 2026-12-19):
 *   - press with no rope: fire (`fire` casts the hook); keep holding to reel in at once;
 *   - press with a rope out: hold reels in; release swings;
 *   - a tap (press and release within TAP_S) with a rope out: cut. The press that fired never counts as a tap, so a quick
 *     click fires a hook and leaves it on.
 * Times are seconds on any clock that only goes forward.
 */
export class Grapple {
  rope: Rope | null = null;
  miss: HookMiss | null = null;
  private down = false;
  private downAt = 0;
  private fired = false;

  get mode(): GrappleMode { return this.rope ? (this.down ? 'reel' : 'swing') : 'free'; }
  /** The button is held for the hook now. */
  get held(): boolean { return this.down; }

  press(t: number, fire: () => Rope | null): GrapplePress {
    this.down = true;
    this.downAt = t;
    if (this.rope) { this.fired = false; return 'held'; }
    this.miss = null;
    this.rope = fire();
    this.fired = true;
    return this.rope ? 'fired' : 'missed';
  }

  release(t: number): GrappleRelease {
    if (!this.down) return 'none';
    this.down = false;
    if (!this.rope) return 'none';
    if (this.fired) { this.fired = false; return 'swing'; }
    if (t - this.downAt < TAP_S) { this.rope = null; return 'cut'; }
    return 'swing';
  }

  /** The rope ends (its anchor went, a death, a respawn, a floor or world change); a held button lets go too. */
  cut() { this.miss = null; this.rope = null; this.down = false; this.fired = false; }
}

/**
 * One frame of the rope on `b`'s velocity, after gravity and before the voxel move (Player.walk). Returns false when the
 * rope must be cut: a block has come between the hand and the anchor (the rope never passes through a block; it snaps,
 * provisional: no wrap round edges), or the anchor is further than ROPE_SNAP (a teleport). Otherwise:
 *   1. the hand takes in slack: the free length never exceeds the distance to the anchor (never under ROPE_MIN);
 *   2. reeling shortens it by REEL_SPEED · dt;
 *   3. the body's next position is kept inside the rope's sphere: its velocity is set to reach the projected point, so
 *      the outward part is taken away (the pendulum) and a short rope pulls the body in (the reel).
 * The body itself is moved by the caller through the collision (moveBody), so the rope can never put it in a block.
 * `push` is the body's own small steer while it hangs in the air (SWING_PUSH, along the wished direction).
 */
export function ropeStep(rope: Rope, b: Body, dt: number, reeling: boolean, solid: Solid,
  push: { x: number; z: number } = { x: 0, z: 0 }): boolean {
  const tx = b.x, ty = b.y + TIE_Y, tz = b.z;
  if (!ropeClear(rope, tx, ty, tz, solid)) return false;
  let rx = tx - rope.ax, ry = ty - rope.ay, rz = tz - rope.az;
  const d = Math.hypot(rx, ry, rz);
  if (d > ROPE_SNAP) return false;
  if (dt <= 0) return true;
  rope.length = Math.max(ROPE_MIN, Math.min(rope.length, d));
  if (reeling) rope.length = Math.max(ROPE_MIN, rope.length - REEL_SPEED * dt);
  if (!b.onGround) { b.vx += push.x * SWING_PUSH * dt; b.vz += push.z * SWING_PUSH * dt; }
  // where the body would be, pulled back onto the rope's sphere when it would leave it
  rx += b.vx * dt; ry += b.vy * dt; rz += b.vz * dt;
  const n = Math.hypot(rx, ry, rz);
  if (n > rope.length && n > 0) {
    const k = rope.length / n;
    b.vx = (rope.ax + rx * k - tx) / dt;
    b.vy = (rope.ay + ry * k - ty) / dt;
    b.vz = (rope.az + rz * k - tz) / dt;
  }
  const s = Math.hypot(b.vx, b.vy, b.vz);
  if (s > ROPE_MAX_SPEED) { const k = ROPE_MAX_SPEED / s; b.vx *= k; b.vy *= k; b.vz *= k; }
  return true;
}

/** The rope's straight line from the anchor point to the hand crosses no solid block (the DDA walk visits every cell on
 *  the line, so a thin wall or a corner cannot slip between two samples). */
export function ropeClear(rope: Rope, tx: number, ty: number, tz: number, solid: Solid): boolean {
  const dx = tx - rope.ax, dy = ty - rope.ay, dz = tz - rope.az;
  const d = Math.hypot(dx, dy, dz);
  if (d < 1e-6) return true;
  return raycastVoxels(solid, rope.ax, rope.ay, rope.az, dx, dy, dz, d) === null;
}

/** The small-swing period of a pendulum of length `l` under gravity `g`, seconds (2π √(l / g)). */
export function pendulumPeriod(l: number, g: number): number {
  return 2 * Math.PI * Math.sqrt(l / g);
}
