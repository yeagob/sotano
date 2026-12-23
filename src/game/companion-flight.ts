// The Friendship or Teachers companion in flight (FRIENDSHIP.md, TEACHERS.md; issue #994): a light that flies beside the
// player in the world, not a sprite pinned to the screen. It follows a loose spot on one side of the view, drifts a little,
// and when walls or a ceiling take that spot it picks another clear one nearby, or follows the player's own trail to catch up.

import type { FriendshipFrame } from './friendship-frame';

export type SolidAt = (x: number, y: number, z: number) => boolean;

/** Half the side of the box the companion keeps clear of every solid cell, in blocks. */
export const COMPANION_RADIUS = 0.2;

/**
 * Spots round the player, in the frame of where they face on the ground (right, up, ahead), most wanted first. The first
 * sits left of the view and a little above the eye line, about 28° off centre: seen, but never over the crosshair. The
 * next ones fit doorways and low ceilings, then the other side, then behind the shoulder, which is out of view on purpose
 * (single file through a door). When none is clear the companion rides with the player and is not drawn.
 */
export const COMPANION_SPOTS: readonly (readonly [number, number, number])[] = [
  [-0.85, 0.2, 1.5],
  [-0.55, -0.1, 1.2],
  [0.85, 0.2, 1.5],
  [0.55, -0.1, 1.2],
  [-0.25, 0.15, -0.7],
  [0, 0.1, -0.8],
];

/** Spring of the follow: stiffness (1/s²) and damping just under critical, so it trails the target and settles softly. */
const STIFF = 16, DAMP = 2 * Math.sqrt(STIFF) * 0.85;
/** Share of the player's own velocity the companion is given, so it keeps pace beside them instead of trailing a step
 *  behind; the rest of the gap is the spring's lag, which reads as a light that follows rather than a fixed mount. */
const PACE = 0.8;
/** Top speed in blocks a second: well above the player's sprint, so it always catches up. */
const MAX_SPEED = 16;
/** Longest move in one sub-step, so a fast frame cannot carry the box through a one-block wall. */
const MAX_STEP = 0.15;
/** How often the spot and the route are chosen again, in seconds (cheap, and steadier than every frame). */
const CHOOSE_EVERY = 0.1;
/** The drift: blocks of sway on each axis, and the slow rates (rad/s) that move it, well under 3 Hz. */
const DRIFT_X = 0.1, DRIFT_Y = 0.08, DRIFT_Z = 0.1;
const DRIFT_RX = 0.7, DRIFT_RY = 1.1, DRIFT_RZ = 0.5;
/** The player's trail: one crumb per this many blocks walked, this many kept. */
const CRUMB_SPACING = 0.6, CRUMBS = 16;
/** Too far behind, or held back for too long, the companion gathers again at its spot (a new floor, a respawn, a jam). */
const LOST_DISTANCE = 10, BEHIND_DISTANCE = 3, BEHIND_TIME = 1.5;
/** Points tested per block along a line of sight. */
const LINE_STEPS_PER_BLOCK = 4;

export class CompanionFlight {
  x = 0; y = 0; z = 0;
  private vx = 0; private vy = 0; private vz = 0;
  /** The chosen spot (index into COMPANION_SPOTS), or -1 when it rides with the player. */
  spot = -1;
  /** True while it steers along the player's trail because its own line to the spot is blocked. */
  routing = false;
  private placed = false;
  private frame?: FriendshipFrame;
  private obscured = false;
  private stalled = 0;
  private exposure = 1;
  private waitingForEdge = false;
  opacity = 1;
  private clock = 0;
  private chooseIn = 0;
  private behind = 0;
  /** Where it heads this frame (the spot plus drift, or a crumb of the trail). */
  private tx = 0; private ty = 0; private tz = 0;
  private readonly crumbs = new Float64Array(CRUMBS * 3);
  private crumbCount = 0;
  private crumbHead = 0;
  /** The crumb it steers to while routing, or -1. */
  private waypoint = -1;
  /** The eye last frame and its velocity, for the pace. */
  private lx = 0; private ly = 0; private lz = 0;
  private pvx = 0; private pvy = 0; private pvz = 0;

  /** True once it has a place in the world (the echo leaves from there). */
  get ready() { return this.placed; }

  /** Forget the place: the next update sets it at its spot (a new companion, a new run, a new realm). */
  reset() { this.waitingForEdge = false; this.exposure = this.opacity = 1; this.stalled = 0; this.placed = false; this.pvx = this.pvy = this.pvz = 0; this.crumbCount = 0; this.crumbHead = 0; this.waypoint = -1; this.routing = false; }

  /**
   * One frame. `ex, ey, ez` is the eye; `fx, fz` where the player faces on the ground (need not be unit length).
   * The companion never blocks the player: it is not a body, only a light that keeps out of solid cells.
   */
  update(dt: number, ex: number, ey: number, ez: number, fx: number, fz: number, solid: SolidAt, frame?: FriendshipFrame) {
    this.frame = frame;
    if (!frame) this.waitingForEdge = false;
    const fl = Math.hypot(fx, fz);
    const ux = fl > 1e-6 ? fx / fl : 0, uz = fl > 1e-6 ? fz / fl : -1;
    this.clock += dt;
    this.pace(dt, ex, ey, ez);
    this.dropCrumb(ex, ey, ez);
    this.chooseIn -= dt;
    const chooseNow = !this.placed || this.chooseIn <= 0;
    const wasSheltered = this.spot < 0 || this.spot >= 4;
    if (chooseNow) { this.chooseIn = CHOOSE_EVERY; this.choose(ex, ey, ez, ux, uz, solid); }
    if (frame && this.placed && this.waitingForEdge && !chooseNow) {
      this.x = ex; this.y = ey; this.z = ez; return;
    }
    if (frame && (!this.placed || this.waitingForEdge || (wasSheltered && this.spot >= 0 && this.spot < 3))) { this.enter(ex, ey, ez, ux, uz, solid); this.placed = true; return; }
    if (!this.placed) { this.aim(ex, ey, ez, ux, uz, false); this.snap(); this.placed = true; return; }
    this.aim(ex, ey, ez, ux, uz);
    const dx = this.tx - this.x, dy = this.ty - this.y, dz = this.tz - this.z;
    // measured from the eye, not the target: a waypoint of the trail can be near while the player is far
    const far = Math.hypot(ex - this.x, ey - this.y, ez - this.z);
    const behindLimit = frame ? Math.max(BEHIND_DISTANCE, Math.hypot(this.tx - ex, this.ty - ey, this.tz - ez) + 1) : BEHIND_DISTANCE;
    this.behind = far > behindLimit ? this.behind + dt : 0;
    const lost = far > Math.max(LOST_DISTANCE, behindLimit + 3) || this.behind > BEHIND_TIME;
    if (frame) {
      const current = this.clearance(ex, ey, ez, ux, uz);
      this.stalled = this.obscured || current === 0 || this.routing ? this.stalled + dt : 0;
      // Do not jump between two visible points. Recover only once out of sight, or very briefly
      // fade at the periphery if stuck in plain view. Keep normal turns and walking spring-driven.
      const recover = lost || (this.spot >= 0 && this.spot < 3 && this.stalled > .24);
      this.exposure = Math.max(0, Math.min(1, this.exposure + (recover ? -8 : 5) * dt));
      if (recover && (current === 0 || this.exposure === 0 || (this.obscured && !CompanionFlight.lineClear(ex, ey, ez, this.x, this.y, this.z, solid)))) {
        this.enter(ex, ey, ez, ux, uz, solid);
        return;
      }
    } else {
      this.exposure = this.opacity = 1;
      if (lost) { this.regather(ex, ey, ez, ux, uz); return; }
    }
    // a crumb of the trail stands still: no pace towards it
    const k = this.routing ? 0 : PACE;
    this.vx += (STIFF * dx - DAMP * (this.vx - k * this.pvx)) * dt;
    this.vy += (STIFF * dy - DAMP * (this.vy - k * this.pvy)) * dt;
    this.vz += (STIFF * dz - DAMP * (this.vz - k * this.pvz)) * dt;
    const speed = Math.hypot(this.vx, this.vy, this.vz);
    if (speed > MAX_SPEED) { const k = MAX_SPEED / speed; this.vx *= k; this.vy *= k; this.vz *= k; }
    this.move(dt, solid);
    if (frame) this.opacity = this.exposure * this.clearance(ex, ey, ez, ux, uz);
  }

  /** Is a box of COMPANION_RADIUS round (x, y, z) clear of every solid cell? */
  static boxClear(x: number, y: number, z: number, solid: SolidAt) {
    const r = COMPANION_RADIUS;
    const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
    const z0 = Math.floor(z - r), z1 = Math.floor(z + r);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) if (solid(i, j, k)) return false;
    return true;
  }

  /** Can the companion's whole box travel straight from a to b (sampled along the line)? Narrower than a sight line: a
   *  door the centre fits through but the box does not is no way through. */
  static pathClear(ax: number, ay: number, az: number, bx: number, by: number, bz: number, solid: SolidAt) {
    const d = Math.hypot(bx - ax, by - ay, bz - az);
    const n = Math.max(1, Math.ceil(d * LINE_STEPS_PER_BLOCK));
    for (let s = 1; s <= n; s++) {
      const t = s / n;
      if (!CompanionFlight.boxClear(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, solid)) return false;
    }
    return true;
  }

  /** Is the straight line from a to b free of solid cells (sampled, ends excluded from the start cell)? */
  static lineClear(ax: number, ay: number, az: number, bx: number, by: number, bz: number, solid: SolidAt) {
    const d = Math.hypot(bx - ax, by - ay, bz - az);
    const n = Math.max(1, Math.ceil(d * LINE_STEPS_PER_BLOCK));
    for (let s = 1; s <= n; s++) {
      const t = s / n;
      if (solid(Math.floor(ax + (bx - ax) * t), Math.floor(ay + (by - ay) * t), Math.floor(az + (bz - az) * t))) return false;
    }
    return true;
  }

  private spotAt(i: number, ex: number, ey: number, ez: number, ux: number, uz: number, out: Float64Array) {
    if (this.frame && i < 3) this.frame.offset(i, out);
    const [r, u, f] = this.frame && i < 3 ? out : COMPANION_SPOTS[i];
    // right of the facing on the ground is (-uz, 0, ux)
    out[0] = ex - uz * r + ux * f; out[1] = ey + u; out[2] = ez + ux * r + uz * f;
  }

  private readonly at = new Float64Array(3);

  /** Picks the first clear spot that the eye can see, then whether the companion can reach it straight or must follow the trail. */
  private choose(ex: number, ey: number, ez: number, ux: number, uz: number, solid: SolidAt) {
    this.spot = -1;
    for (let i = 0; i < COMPANION_SPOTS.length; i++) {
      if (this.frame && i === 3) continue;
      this.spotAt(i, ex, ey, ez, ux, uz, this.at);
      const [sx, sy, sz] = this.at;
      if (CompanionFlight.boxClear(sx, sy, sz, solid) && CompanionFlight.lineClear(ex, ey, ez, sx, sy, sz, solid)) { this.spot = i; break; }
    }
    this.routing = false; this.waypoint = -1;
    if (!this.placed) return;
    this.obscured = !!this.frame && !CompanionFlight.lineClear(ex, ey, ez, this.x, this.y, this.z, solid);
    this.aim(ex, ey, ez, ux, uz);
    this.routing = !CompanionFlight.pathClear(this.x, this.y, this.z, this.tx, this.ty, this.tz, solid);
    if (!this.routing) return;
    // the newest crumb it can fly to straight: the player walked on from there, so the way on to the player is open
    for (let k = 0; k < this.crumbCount; k++) {
      const c = ((this.crumbHead - 1 - k + CRUMBS) % CRUMBS) * 3;
      if (CompanionFlight.pathClear(this.x, this.y, this.z, this.crumbs[c], this.crumbs[c + 1], this.crumbs[c + 2], solid)) { this.waypoint = c; return; }
    }
  }

  /** Sets the target: the waypoint while routing, else the spot (or the eye) plus a slow drift. */
  private aim(ex: number, ey: number, ez: number, ux: number, uz: number, drift = true) {
    if (this.routing && this.waypoint >= 0) {
      this.tx = this.crumbs[this.waypoint]; this.ty = this.crumbs[this.waypoint + 1]; this.tz = this.crumbs[this.waypoint + 2];
      return;
    }
    if (this.spot < 0) { this.tx = ex; this.ty = ey; this.tz = ez; return; }
    this.spotAt(this.spot, ex, ey, ez, ux, uz, this.at);
    const t = this.clock, k = drift ? 1 : 0;
    this.tx = this.at[0] + Math.sin(t * DRIFT_RX) * DRIFT_X * k;
    this.ty = this.at[1] + Math.sin(t * DRIFT_RY + 1) * DRIFT_Y * k;
    this.tz = this.at[2] + Math.cos(t * DRIFT_RZ) * DRIFT_Z * k;
  }

  /** The eye's velocity, smoothed; a jump too fast for a body (a respawn, a new floor) counts as standing still. */
  private pace(dt: number, ex: number, ey: number, ez: number) {
    let vx = 0, vy = 0, vz = 0;
    if (this.placed && dt > 0) { vx = (ex - this.lx) / dt; vy = (ey - this.ly) / dt; vz = (ez - this.lz) / dt; }
    if (Math.hypot(vx, vy, vz) > MAX_SPEED) vx = vy = vz = 0;
    const a = Math.min(1, dt * 10);
    this.pvx += (vx - this.pvx) * a; this.pvy += (vy - this.pvy) * a; this.pvz += (vz - this.pvz) * a;
    this.lx = ex; this.ly = ey; this.lz = ez;
  }

  private dropCrumb(ex: number, ey: number, ez: number) {
    if (this.crumbCount > 0) {
      const c = ((this.crumbHead - 1 + CRUMBS) % CRUMBS) * 3;
      if (Math.hypot(ex - this.crumbs[c], ey - this.crumbs[c + 1], ez - this.crumbs[c + 2]) < CRUMB_SPACING) return;
    }
    const c = this.crumbHead * 3;
    this.crumbs[c] = ex; this.crumbs[c + 1] = ey; this.crumbs[c + 2] = ez;
    this.crumbHead = (this.crumbHead + 1) % CRUMBS;
    this.crumbCount = Math.min(CRUMBS, this.crumbCount + 1);
  }

  /** Moves one axis at a time and stops on the axis that would enter a solid cell, so it slides along walls and ceilings. */
  private move(dt: number, solid: SolidAt) {
    const dist = Math.hypot(this.vx, this.vy, this.vz) * dt;
    const n = Math.min(8, Math.max(1, Math.ceil(dist / MAX_STEP)));
    const h = dt / n;
    for (let s = 0; s < n; s++) {
      // already inside a block (one was placed on it, or the player phases): fly free until it is out
      if (!CompanionFlight.boxClear(this.x, this.y, this.z, solid)) { this.x += this.vx * h; this.y += this.vy * h; this.z += this.vz * h; continue; }
      const nx = this.x + this.vx * h;
      if (CompanionFlight.boxClear(nx, this.y, this.z, solid)) this.x = nx; else this.vx = 0;
      const ny = this.y + this.vy * h;
      if (CompanionFlight.boxClear(this.x, ny, this.z, solid)) this.y = ny; else this.vy = 0;
      const nz = this.z + this.vz * h;
      if (CompanionFlight.boxClear(this.x, this.y, nz, solid)) this.z = nz; else this.vz = 0;
    }
  }

  private clearance(ex: number, ey: number, ez: number, ux: number, uz: number) {
    const x = this.x - ex, z = this.z - ez;
    return this.frame!.visibility(-uz * x + ux * z, this.y - ey, ux * x + uz * z);
  }

  private enter(ex: number, ey: number, ez: number, ux: number, uz: number, solid: SolidAt) {
    this.routing = false; this.waypoint = -1; this.stalled = 0; this.obscured = false;
    this.exposure = this.opacity = 0; this.waitingForEdge = false;
    this.aim(ex, ey, ez, ux, uz, false);
    if (this.spot >= 0 && this.spot < 3) {
      for (let edge = 0; edge < 2; edge++) {
        this.frame!.entry(this.spot, edge, this.at);
        const [r, u, f] = this.at;
        const x = ex - uz * r + ux * f, y = ey + u, z = ez + ux * r + uz * f;
        if (!CompanionFlight.boxClear(x, y, z, solid) || !CompanionFlight.lineClear(ex, ey, ez, x, y, z, solid)
            || !CompanionFlight.pathClear(x, y, z, this.tx, this.ty, this.tz, solid)) continue;
        this.tx = x; this.ty = y; this.tz = z; this.snap(); return;
      }
      // Both edge entrances are blocked. Remain with the eye, unseen; never pop through scenery.
      this.waitingForEdge = true;
      this.tx = ex; this.ty = ey; this.tz = ez;
    }
    this.snap();
  }

  private regather(ex: number, ey: number, ez: number, ux: number, uz: number) {
    this.routing = false; this.waypoint = -1;
    // the spot itself, without the drift: it was tested clear, the drifted point was not
    this.aim(ex, ey, ez, ux, uz, false);
    this.snap();
  }

  private snap() { this.x = this.tx; this.y = this.ty; this.z = this.tz; this.vx = this.vy = this.vz = 0; this.behind = 0; }
}
