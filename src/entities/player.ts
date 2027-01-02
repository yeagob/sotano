import { RAPPORT_HAND_CHARGE_VERSION, type CubeCharge } from '../physics/rapport-charge';
import { clingSide, moveAlongWall, wallWish, wallAt } from '../physics/wall-slide';
import { WU_WEI_ASCENT, WU_WEI_BREACH_HEIGHT, WU_WEI_SWIM } from '../physics/wu-wei';
// First-person player: a 0.6 × 1.8 box against the grid, like Minecraft.
// Movement reads stats every frame; jumping and landing go through the game's events
// (via `PlayerHooks`) so items can change them.

import * as THREE from 'three';
import type { BodyInput } from '../input/input';
import { eyeLedge, findLedge, ledgeOpen, type Ledge } from '../physics/ledge';
import { Grapple, ropeClear, ropeStep, TIE_Y } from '../physics/grapple';
import { boxHits, moveBody, type Body } from '../physics/voxel-collide';
import { DUNE_CREST_SPEED, DuneStride, type DuneFooting } from '../physics/sand-travel';
import { WALK, GRAVITY, JUMP_V, AIR_CONTROL, COYOTE, JUMP_BUFFER, LADDER, STEER_RUNG } from '../physics/jump';
import type { AirForces, AirQuery, AirVec } from '../physics/air-forces';
import { Freeze } from '../core/freeze';
import type { Stats } from '../core/stats';
import type { ElementDef } from '../content/elements';
import type { PartDef } from '../content/parts';
import type { Flask } from '../content/potions';
import type { Actor, ActorId, Faction } from './actors';
import type { BloodCharge, HeartLayer } from './hearts';
import { dashDirectionHeld, type DashDir } from '../input/gestures';
import { dashCells, irimiDash, DASH_DIST, DASH_SAMPLE, DASH_TIME } from './dash';
import { CROUCH_H, CROUCH_SPEED, EYE_CROUCH, EYE_STAND, runSpeedMultiplier, roomToStand, STAND_H, supportedAt } from './stance';

export const EYE = EYE_STAND;
/** The hand that casts: +1 is the right, -1 the left (Little Dance and Spiral Growth take turns). */
export type CastSide = 1 | -1;
/** The hand that casts after `side` has cast (the turns of `twinCast`). */
export const nextCastSide = (side: CastSide): CastSide => (side === 1 ? -1 : 1);
const SLOW_FACTOR = 0.5;
/** Swimming (head under a fluid): gravity × SWIM_G, sinking capped, Space swims up. Wading: jump × WADE_JUMP. */
const ICE_GRIP = 0.12;
const SWIM_G = 0.2, SINK = 1.5, SWIM_UP = 3.4, SWIM_OUT = 5.2, WADE_JUMP = 0.7, SWIM_CONTROL = 0.5;
/** An air jump is refused when ground lies this close below the feet: the press waits in the buffer
 *  and becomes a ground jump on landing (SKY.md §9). */
export const AIR_JUMP_CLEARANCE = 0.6;
/** How far outside its sides the body probes for a wall, in blocks: a block this close counts as touching (Wall Jump). */
const WALL_TOUCH = 0.05;
/** How fast an external push fades, per second: on the ground, on ice, and in the air or water. */
const PUSH_DRAG = 8, PUSH_DRAG_ICE = 1, PUSH_DRAG_AIR = 2;
const FLY_SPEED = 9;
const AUTO_JUMP = { wish: 0.5, facing: 0.7, touch: 0.05, over: 0.3, height: 1.05 };
const VIEW_SETTLE = 16;

/** What the hand holds: a block (its material), a part a projection left (docs/design/built/projections/PARTS.md), or a flask brewed in a laboratory. */
export type Carried = number | PartDef | Flask;

/** What the player's body is in this frame (docs/design/built/player/SWIMMING.md: wade with your feet in, swim with your head under). */
export interface PlayerMedium { feet: ElementDef | null; head: ElementDef | null; slippery?: boolean; wuWei?: boolean; waterSurface?: number }

/** Options of one `Player.update` call. */
export interface PlayerUpdateOptions {
  /** The effective `jump` stat is never below this (the sky passes 1: practices only make it easier, SKY.md §2.5). */
  minJump?: number;
  /** The forces of the air (the wind above the crown): asked only while the body is airborne, walking, not swimming. */
  air?: AirForces;
  /** Lucid Dream: the body flies (no gravity, steered as in flight) while the phase lasts. */
  phased?: boolean;
  /** Journey is offered only for dry desert sand or permanent Sky cloud footing, never on a mount. */
  dune?: DuneFooting;
}

/** How fast the walk pulls the body toward the wished velocity, per second, at control `k` (1 on the ground). */
const STEER_RATE = 14;

/** The player's own air movement force, blocks/s²: the pull the walk gives a body at rest in the air holding a
 *  direction, `STEER_RATE × control × speed` (at base stats 14 × 0.35 × 4.6 = 22.54). The wind is 1.1 times it. */
export function airControlForce(control: number, speed: number): number {
  return STEER_RATE * control * speed;
}

/** A point the body is carried to (`Player.carry`). */
export interface PlayerPoint { x: number; y: number; z: number }

export interface PlayerHooks {
  /** Asked before jumping with the stat-based velocity; return the velocity to use, or null to cancel.
   *  `air` is the jump's step in the air: 0 on the ground (or within the coyote time), 1 for the first
   *  air jump, 2 for the second (SKY.md §9). */
  jump(velocity: number, air: number, source?: 'rope'): number | null;
  /** Touched the ground after falling at `fallSpeed` blocks/s. */
  land(fallSpeed: number, x: number, y: number, z: number): void;
  /** The head hit a ceiling while rising at `speed` blocks/s; returns the upward speed to keep. */
  bump(speed: number): number;
  ledgeCatch?(): void;
  dashBreak?(x: number, y: number, z: number): boolean;
  autoStep?(x: number, y: number, z: number): boolean;
}

/** The player: an actor like any projection (docs/architecture/ACTORS.md), plus input, a hand and counters. */
export class Player implements Actor {
  constructor(private readonly groundPushScale = () => 1) {}

  /** Set by the game at the start of each run (the first actor registered). */
  id: ActorId = 0;
  readonly kind = 'player' as const;
  readonly def = 'player';
  faction: Faction = 'self';
  tags = new Set<string>();
  room = -1;
  readonly spawning = 0;
  get alive() { return !this.dead; }
  set alive(v: boolean) { this.dead = !v; }
  body: Body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  yaw = 0; pitch = 0;
  autoJump = false;
  readonly viewShift = new THREE.Vector3();
  /** What your hand holds, bottom to top. The active one is placed, thrown, drunk or fed first. */
  private carriedItems: Carried[] = [];
  private handCharges: CubeCharge[] = [];
  get hand(): Carried[] { return this.carriedItems; }
  set hand(items: Carried[]) { this.carriedItems = items; this.handCharges = []; }
  chargeAt(i: number): CubeCharge { return typeof this.hand[i] === 'number' ? (this.handCharges[i] ?? 0) : 0; }
  storeHandCharges(): { handCharges?: CubeCharge[]; handChargeVersion?: typeof RAPPORT_HAND_CHARGE_VERSION } {
    const charges = this.hand.map((_, i) => this.chargeAt(i));
    return charges.some(Boolean) ? { handCharges: charges, handChargeVersion: RAPPORT_HAND_CHARGE_VERSION } : {};
  }
  restoreHandCharges(charges: readonly CubeCharge[] | undefined) {
    this.handCharges = this.hand.map((item, i) => typeof item === 'number' ? charges?.[i] ?? 0 : 0);
  }
  /** The slot the player chose in the hand; -1 means the top (the newest carry). Choosing never moves an item. */
  activeSlot = -1;
  keys = 0;
  bombs = 1;
  /** Health in damage points (max = HEART × the maxHearts stat; the HUD draws quarter hearts). */
  hp = 24;
  layers: HeartLayer[] = [];
  starT = 0;
  /** The blood heart's provisional container while it charges (#498); null when none is charging. */
  blood: BloodCharge | null = null;
  /** Seconds of invulnerability left after a hit. */
  invulnT = 0;
  /** Child's Pose (RUN-AND-CROUCH.md): the body is crouched (a block shorter, eye lowered, slower, never off a ledge). */
  crouching = false;
  /** Irimi (DASH.md): seconds left in the dash under way, its velocity, the cooldown left, and whether the air dash is spent. */
  dashT = 0;
  dashCool = 0;
  dashAirUsed = false;
  /** Set on the frame a dash starts (the game plays its whoosh and trail). */
  dashStarted = false;
  /** The direction of the dash under way (for the game's feedback). */
  dashDir: DashDir | null = null;
  dashHits = new Set<ActorId>();
  private dashFloor = 0;
  private dashFollowsGravity = false;
  private dashCruiseScale = 1;
  /** Dry airborne Irimi continues travelling after its short combat dash, until supported again. */
  private dashAirTravel = false;
  private dashHoldLost = false;
  private dashTouchId: number | null = null;
  get airTravelActive() { return this.dashAirTravel && !this.body.onGround; }
  private dashV = { x: 0, y: 0, z: 0 };
  /** How far through the dash the body is, 0 to 1 (0 when it is not dashing). */
  get dashProgress() { return this.dashT > 0 ? 1 - this.dashT / DASH_TIME : 0; }
  dashAge = Infinity;
  /** The way the dash under way runs, in blocks per second (zero on an axis a wall stopped). */
  get dashVelocity(): Readonly<{ x: number; y: number; z: number }> { return this.dashV; }
  slowT = 0;
  muteT = 0;
  dead = false;
  fireCooldown = 0;
  /** Distance walked on the ground (drives camera and hand bobbing). */
  walkPhase = 0;
  /** Seconds of breath left (refills at the surface; the game drains it under water). */
  breath = 8;
  /** Falling from heaven: gravity is gentle until the first landing, which never hurts. */
  float = false;
  flying = false;
  ghost = false;
  /** Swimming this frame (head under a fluid you can swim in). */
  swimming = false;
  /** A supported sand glide was actually travelled this frame, for the foot-level trail. */
  sandGliding = false;
  private readonly duneStride = new DuneStride();
  /** Direction the player is trying to move this frame (unit or zero), for contact checks. */
  wishX = 0; wishZ = 0;
  /** Seconds the body is held in place (SKY.md §6): move and jump input are ignored; looking and shooting are not. */
  holdT = 0;
  get heldT(): number { return Math.max(this.holdT, this.ice.left); }
  readonly ice = new Freeze();
  airShield = false;
  /** Air jumps made since the last landing: the `airJumps` stat minus this is what is left, and the next
   *  one climbs to step `airStep + 1` of the ladder. Landing sets it back to 0. */
  airStep = 0;
  private jumpWallContact = false;
  /** The hand the next shot leaves from (game.ts reads it only while the `twinCast` stat is on). */
  castSide: CastSide = 1;
  /** The air's force on the body this frame, blocks/s² (0 on the ground): the sum of `PlayerUpdateOptions.air`. */
  readonly airForce: AirVec = { x: 0, z: 0 };
  /** The body's own air control force this frame, blocks/s² (`airControlForce`; 0 while it is not walking in the air). */
  airControl = 0;
  private airQuery: AirQuery = { x: 0, y: 0, z: 0, control: 0 };
  private jumpBuffer = 0;
  /** A fresh press in water can launch once; an already-held jump cannot arm on re-entry. */
  private waterLeapRequested = false;
  private waterLeapUsed = false;
  private waterLeapWasWet = false;
  private coyote = 0;
  /** An external push, blocks/s, laid over the walk and fading on its own (a vertical push goes straight to `vy`). */
  private pushX = 0; private pushZ = 0;
  /** The current carry: the body eases from `from` to `to` over `s` seconds. */
  private carrying: { from: PlayerPoint; to: PlayerPoint; s: number; t: number } | null = null;

  /** The slot of the active carried item, or -1 when the hand is empty. */
  get activeIndex(): number {
    const n = this.hand.length;
    if (n === 0) return -1;
    return this.activeSlot >= 0 && this.activeSlot < n ? this.activeSlot : n - 1;
  }

  /** The carried item the next use targets (place, throw, drink, the alembic, the kitchen). */
  get active(): Carried | undefined { const i = this.activeIndex; return i < 0 ? undefined : this.hand[i]; }

  /** The material of the active block: 0 when the hand is empty or its active item is a part. */
  get top() { const c = this.active; return typeof c === 'number' ? c : 0; }

  select(slot: number) {
    if (slot >= 0 && slot < this.hand.length) this.reorder(slot, this.hand.length - 1);
  }

  cycle(step: 1 | -1) {
    const top = this.hand.length - 1;
    if (top < 0) return;
    if (step === 1) this.reorder(0, top);
    else this.reorder(top, 0);
  }

  private reorder(from: number, to: number) {
    const charges = this.hand.map((_, i) => this.chargeAt(i));
    this.hand.splice(to, 0, ...this.hand.splice(from, 1));
    charges.splice(to, 0, ...charges.splice(from, 1));
    this.handCharges = charges;
    this.activeSlot = -1;
  }

  /** A new carry goes on top and becomes the choice again. */
  gain(c: Carried, charge: CubeCharge = 0) {
    this.handCharges[this.hand.length] = typeof c === 'number' ? charge : 0;
    this.hand.push(c);
    this.activeSlot = -1;
  }

  removeAt(i: number): Carried | undefined {
    if (i < 0 || i >= this.hand.length) return undefined;
    const active = this.activeIndex;
    const [c] = this.hand.splice(i, 1);
    this.handCharges.splice(i, 1);
    if (i === active) this.activeSlot = -1;
    else if (i < active) this.activeSlot = active - 1;
    return c;
  }

  releaseOverflow(capacity: number, drop: (item: Carried, charge: CubeCharge) => boolean): number {
    const limit = Math.max(1, Math.floor(capacity));
    let released = 0;
    while (this.hand.length > limit) {
      if (!drop(this.hand[0], this.chargeAt(0))) break;
      this.removeAt(0);
      released++;
    }
    return released;
  }

  replaceActive(c: Carried) {
    const i = this.activeIndex;
    if (i >= 0) this.hand[i] = c;
  }

  /** Takes the active carried item out of the hand; the choice goes back to the top. */
  takeActive(): Carried | undefined {
    const i = this.activeIndex;
    return i < 0 ? undefined : this.removeAt(i);
  }

  private ledge: Ledge | null = null;
  private droppedLedge: Ledge | null = null;
  private ledgeDropArmed = true;
  private mantledGround = false;
  /** Yielding to the Wall (WALL-SLIDE.md): the wall the body clings to (the step toward it), or null. */
  private cling: [number, number] | null = null;
  /** A cling let go by a jump with no air jump to make: the body drops straight down until it lands or catches a ledge. */
  private clingDrop = false;

  /** The body is stuck to a wall (Yielding to the Wall): it holds there, free to shoot, until it jumps. */
  get clinging(): boolean { return this.cling !== null; }

  /** Tender la mano (Lend a Hand, #1076, LEND-A-HAND.md): the hook's rope and its button state. The game presses and
   *  releases it (the right button's rule, context-button.ts) and checks the anchor; the walk reels and swings on it.
   *  Never saved: a load, a respawn, a floor or world change start with no rope (`spawnAt` cuts it). */
  readonly grapple = new Grapple();
  /** The rope snapped this frame (a block came between the hand and the anchor): the game plays the cut. */
  ropeSnapped = false;
  /** An intentional jump/dash cut the rope this update; the hook cannot relatch on the same input frame. */
  ropeReleasedByMove = false;

  /**
   * Puts the body at a point, still, and drops every motion in progress: a carry, a push, a hold, the
   * jump buffer, the coyote time and the air jumps spent. The Player lives across travel and runs, so
   * whatever moved it before must not move it after (a carry would drag it, a hold would keep it).
   * `float` stays: travel to heaven sets it just before. Timed states (slow, mute) belong to the run:
   * `clearStates` drops them when a run begins.
   */
  spawnAt(x: number, y: number, z: number) {
    this.sandGliding = false; this.duneStride.stop();
    this.viewShift.set(0, 0, 0);
    this.ledge = this.droppedLedge = null;
    this.mantledGround = false;
    this.cling = null; this.clingDrop = false;
    this.grapple.cut();
    Object.assign(this.body, { x, y, z, vx: 0, vy: 0, vz: 0 });
    this.carrying = null;
    this.pushX = this.pushZ = 0;
    this.holdT = 0;
    this.ice.reset();
    this.waterLeapRequested = this.waterLeapUsed = this.waterLeapWasWet = false;
    this.endAirTravel();
    this.airStep = 0;
    this.jumpWallContact = false;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.wishX = this.wishZ = 0;
  }

  shift(dx: number, dy: number, dz: number, eased: boolean) {
    const b = this.body;
    b.x += dx; b.y += dy; b.z += dz;
    this.ledge = this.cling = null;
    this.clingDrop = false;
    if (eased) { this.viewShift.x -= dx; this.viewShift.y -= dy; this.viewShift.z -= dz; }
  }

  /** A new run: no slow, no mute, no fall from heaven carried over from the last one. */
  clearStates() {
    this.slowT = 0;
    this.muteT = 0;
    this.float = false;
    this.dashT = 0; this.dashCool = 0; this.dashAirUsed = false; this.dashAge = Infinity;
    this.dashAirTravel = false; this.dashHoldLost = false; this.dashTouchId = null; this.dashFollowsGravity = false; this.dashCruiseScale = 1;
  }

  /**
   * Ends the dash's feel (the camera's push) at once, as a new run does: a pause, a death or a screen stops
   * the world mid-dash. The dash itself, its way and its invulnerability, are untouched (issue #306).
   */
  endDashFeel(input?: BodyInput) {
    this.dashAge = Infinity;
    if (input) this.observeAirHold(input);
  }

  private observeAirHold(input: BodyInput) {
    if (!this.airTravelActive || !this.dashDir) return;
    const { x, y } = input.move;
    if ((this.dashTouchId !== null && input.touchDashHeld?.id !== this.dashTouchId) || !dashDirectionHeld(this.dashDir, x, y, input.touchDashHeld)) this.dashHoldLost = true;
  }

  /**
   * Starts a dash in a camera direction (DASH.md). Refused, with no effect, without the `dash` stat, during
   * the cooldown, a dash under way, a carry or a hold, and a second dash in the air before landing. It is
   * invulnerable for its length (a hit cannot land while it lasts), and a dash in water covers half the way.
   */
  startDash(dir: DashDir, dashStat: number, medium: PlayerMedium, allowAirTravel = true, touchId: number | null = null): boolean {
    if (!(dashStat >= 1) || this.dashCool > 0 || this.dashT > 0 || this.dead || this.carrying || this.heldT > 0) return false;
    const b = this.body;
    if (!b.onGround) {
      if (this.dashAirUsed) return false;
      this.dashAirUsed = true;
    }
    const wet = !!(medium.feet?.fluid || medium.head?.swim);
    const { displacement: d, cooldown, airTravel, followsGravity } = irimiDash(dir, this.yaw, this.pitch, wet, dashStat,
      allowAirTravel && !b.onGround && !this.flying && !this.ghost);
    this.dashAirTravel = airTravel;
    this.dashHoldLost = false;
    this.dashTouchId = touchId;
    this.dashFollowsGravity = followsGravity;
    const horizontalDistance = Math.hypot(d.x, d.z);
    this.dashCruiseScale = airTravel && !followsGravity && horizontalDistance > 1e-6 ? DASH_DIST / horizontalDistance : 1;
    this.dashV = { x: d.x / DASH_TIME, y: d.y / DASH_TIME, z: d.z / DASH_TIME };
    this.dashT = DASH_TIME;
    this.dashCool = cooldown;
    this.dashDir = dir;
    this.dashStarted = true;
    this.dashAge = 0;
    this.dashHits.clear();
    this.dashFloor = Math.floor(b.y + 1e-3);
    this.invulnT = Math.max(this.invulnT, DASH_TIME);
    this.pushX = this.pushZ = 0;
    this.jumpBuffer = 0;
    this.releaseRopeForMove();
    return true;
  }

  /** Finishes sustained travel, without changing ordinary grounded, aimed or wet dashes. */
  private endAirTravel(stopVelocity = false) {
    if (!this.dashAirTravel) return;
    this.dashAirTravel = false;
    this.dashHoldLost = false;
    this.dashTouchId = null;
    this.dashFollowsGravity = false;
    this.dashCruiseScale = 1;
    this.dashT = 0;
    this.dashV = { x: 0, y: 0, z: 0 };
    if (stopVelocity) this.body.vx = this.body.vz = 0;
  }

  private releaseAirTravel() {
    this.endAirTravel(true);
    this.body.vx = this.pushX;
    this.body.vz = this.pushZ;
    this.endDashFeel();
    this.dashDir = null;
  }

  /** One frame of a dash: a straight line at dash speed, through the voxel collision, sliding along walls and stopping at ceilings. */
  private dashStep(dt: number, solid: (x: number, y: number, z: number) => boolean, hooks: PlayerHooks) {
    const step = Math.min(dt, this.dashT);
    this.dashT -= step;
    const b = this.body, v = this.dashV;
    if (this.dashFollowsGravity) {
      // Airborne horizontal travel uses normal gravity and bounded collision/mining steps.
      b.vy = Math.max(this.float ? -6 : -40, b.vy - GRAVITY * (this.float ? 0.15 : 1) * dt);
      const rise = b.vy, beganGrounded = b.onGround;
      const n = Math.max(1, Math.ceil(Math.hypot(v.x, b.vy, v.z) * step / DASH_SAMPLE));
      for (let i = 0; i < n; i++) {
        const velocity = { x: v.x, y: b.vy, z: v.z };
        if (hooks.dashBreak) this.dashClear(step / n, solid, hooks.dashBreak, velocity);
        b.vx = v.x; b.vz = v.z;
        const wasGround = b.onGround;
        moveBody(solid, b, step / n);
        if (wasGround && b.vy === 0) b.onGround = true;
        if (b.vx === 0) v.x = 0;
        if (b.vz === 0) v.z = 0;
        if (b.onGround && !beganGrounded) break;
      }
      if (dt > step && b.vy !== 0 && !b.onGround) {
        b.vx = v.x; b.vz = v.z;
        moveBody(solid, b, dt - step);
      }
      if (b.onGround && this.float) this.float = false;
      else if (b.onGround && !beganGrounded && rise < -2) hooks.land(-rise, b.x, b.y, b.z);
      if (rise > 0 && b.vy === 0 && !b.onGround) b.vy = hooks.bump(rise);
    } else {
      if (hooks.dashBreak) this.dashClear(step, solid, hooks.dashBreak);
      b.vx = v.x; b.vy = v.y; b.vz = v.z;
      moveBody(solid, b, step);
      // a blocked axis stops the dash on that axis only: the rest slides along the wall
      if (b.vx === 0) v.x = 0;
      if (b.vy === 0) v.y = 0;
      if (b.vz === 0) v.z = 0;
    }
    if (this.dashT <= 0) {
      this.dashT = 0;
      // no fall build-up after a dash: the vertical speed restarts at 0
      if (!this.dashAirTravel) b.vx = b.vz = 0;
      else if (!this.dashFollowsGravity) {
        v.x *= this.dashCruiseScale; v.z *= this.dashCruiseScale;
        b.vx = v.x; b.vz = v.z;
      }
      if (!this.dashFollowsGravity) b.vy = 0;
      v.y = 0;
    }
  }

  private dashClear(step: number, solid: (x: number, y: number, z: number) => boolean, breaks: (x: number, y: number, z: number) => boolean, v = this.dashV) {
    const b = this.body;
    const n = Math.max(1, Math.ceil(Math.hypot(v.x, v.y, v.z) * step / DASH_SAMPLE));
    for (let i = 1; i <= n; i++) {
      const k = step * i / n;
      const box = { x: b.x + v.x * k, y: b.y + v.y * k, z: b.z + v.z * k, hw: b.hw, h: b.h };
      let held = false;
      for (const [x, y, z] of dashCells(box, this.dashFloor)) {
        if (solid(x, y, z) && !breaks(x, y, z)) held = true;
      }
      if (held) return;
    }
  }

  /**
   * An external push (a hindrance: knockback, a gust). `vx`, `vz` add to a velocity of their own that is
   * laid over the walk after its blend and fades (fast on the ground, slowly in the air, stopped by a wall);
   * `vy` adds to the vertical speed, which gravity takes back. A steady force calls it every frame with
   * `acceleration · dt`.
   */
  get shielded(): boolean { return this.airShield && !this.body.onGround && !this.dead; }

  push(vx: number, vy: number, vz: number, source: 'external' | 'self' = 'external') {
    if (!Number.isFinite(vx + vy + vz) || this.carrying || this.shielded) return;
    const scale = source === 'external' && this.body.onGround ? this.groundPushScale() : 1;
    this.pushX += vx * scale; this.pushZ += vz * scale;
    this.body.vx += vx * scale; this.body.vz += vz * scale;
    this.body.vy += vy * scale;
  }

  /** Hold the body for `s` seconds (paralysis): no walking or jumping; looking and shooting stay. The longer hold wins. */
  hold(s: number) {
    if (s > 0 && !this.shielded) this.holdT = Math.max(this.holdT, s);
  }

  slow(s: number) {
    if (s > 0 && !this.shielded) this.slowT = Math.max(this.slowT, s);
  }

  freeze(s: number): boolean {
    if (this.shielded || !this.ice.start(s)) return false;
    return true;
  }

  /** Carry the body to `to` over `s` seconds (a trunk, a lifting gust): input is held while it moves, gravity waits. */
  carry(to: PlayerPoint, s: number) {
    const b = this.body;
    this.carrying = { from: { x: b.x, y: b.y, z: b.z }, to: { x: to.x, y: to.y, z: to.z }, s: Math.max(1e-3, s), t: 0 };
    this.pushX = this.pushZ = 0;
  }

  /** Being carried this frame. */
  get carried() { return this.carrying !== null; }

  /** The eye's height above the feet: lower while crouched. */
  get eyeHeight() { return this.crouching ? EYE_CROUCH : EYE_STAND; }

  get eye() { return new THREE.Vector3(this.body.x, this.body.y + this.eyeHeight, this.body.z); }

  get forward() {
    const cp = Math.cos(this.pitch);
    return new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
  }

  /** The view alone: the mouse or the stick turns the head, the body does not move (also while time is stopped, Kairos). */
  look(input: BodyInput) {
    this.yaw -= input.lookDX * input.sensitivity;
    this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - input.lookDY * input.sensitivity));
  }

  update(dt: number, input: BodyInput, stats: Stats, solid: (x: number, y: number, z: number) => boolean, hooks: PlayerHooks,
    medium: PlayerMedium = { feet: null, head: null }, opts: PlayerUpdateOptions = {}) {
    this.look(input);
    this.viewShift.multiplyScalar(Math.exp(-VIEW_SETTLE * dt));
    this.slowT = Math.max(0, this.slowT - dt);
    this.muteT = Math.max(0, this.muteT - dt);
    this.holdT = Math.max(0, this.holdT - dt);
    this.ice.tick(dt);
    const b = this.body;
    this.dashStarted = false;
    this.ropeReleasedByMove = false;
    this.dashCool = Math.max(0, this.dashCool - dt);
    if (b.onGround) this.dashAirUsed = false;
    if (b.onGround || medium.feet?.fluid || medium.head?.swim || this.flying || opts.phased || this.carrying || this.ghost || this.dead || this.heldT > 0 || stats.dash < 1 || this.grapple.rope)
      this.endAirTravel(b.onGround || !!medium.feet?.fluid || !!medium.head?.swim);
    // crouching is a stance, not a move: it changes the body's height before anything moves it (a dash keeps it)
    // A crouch press lowers the camera immediately; keep the lip visible just before that press for this tick.
    const eyeBeforeStance = b.y + this.eyeHeight;
    this.setStance(stats.crouch >= 1 && input.held('crouch'), solid);
    this.observeAirHold(input);
    if (this.airTravelActive && this.dashHoldLost && this.dashT === 0) this.releaseAirTravel();
    if (input.hit('dash') && input.dashDir) {
      this.refreshJumpsAtWall(stats, solid);
      this.startDash(input.dashDir, stats.dash, medium, !opts.phased, input.touchDashHeld?.id ?? null);
    }
    this.airForce.x = this.airForce.z = 0; this.airControl = 0;
    this.sandGliding = false;
    if (!opts.dune || !b.onGround || this.carrying || this.dashT > 0 || this.flying || opts.phased) this.duneStride.stop();
    if (this.carrying || this.dashT > 0 || this.flying || opts.phased) { this.ledge = null; this.cling = null; }
    this.ropeSnapped = false;
    // a carry, flight, a phase or a ghost body is not held by a rope: it ends (#1076)
    if (this.grapple.rope && (this.carrying || this.flying || opts.phased || this.ghost || this.dead)) this.grapple.cut();
    if (this.carrying) this.carryStep(dt, solid);
    else if (this.dashT > 0) {
      this.dashStep(dt, solid, hooks);
      this.refreshJumpsAtWall(stats, solid);
    }
    else if (this.flying || opts.phased) this.flyStep(dt, input, solid);
    else this.walk(dt, input, stats, Math.max(stats.jump, opts.minJump ?? -Infinity), solid, hooks, medium, eyeBeforeStance, opts.air, opts.dune);
    if (this.dashAirTravel) {
      if (b.onGround || this.ledge || this.cling) this.endAirTravel(true);
      else if (this.dashT === 0 && this.dashHoldLost) this.releaseAirTravel();
      else if (this.dashT === 0) {
        // A blocked axis stops rather than restarting into the same obstruction.
        if (Math.abs(b.vx) < 1e-6) this.dashV.x = 0;
        if (Math.abs(b.vz) < 1e-6) this.dashV.z = 0;
      }
    }
    this.dashAge += dt;
    if (Number.isFinite(this.dashAge) && this.airTravelActive && Math.hypot(this.dashV.x, this.dashV.z) > 1e-6) {
      this.dashAge = Math.min(this.dashAge, DASH_TIME);
    }
    if (b.onGround && !this.sandGliding) this.walkPhase += Math.hypot(b.vx, b.vz) * dt;
    this.fireCooldown -= dt;
    this.invulnT = Math.max(0, this.invulnT - dt);
  }

  /**
   * Crouches at once; stands only when the head has room (a ceiling keeps the body crouched). The feet stay
   * where they are: the body shrinks from the top, and grows back into free space only.
   */
  private setStance(wantCrouch: boolean, solid: (x: number, y: number, z: number) => boolean) {
    const b = this.body;
    if (wantCrouch) {
      if (!this.crouching) { this.crouching = true; b.h = CROUCH_H; }
    } else if (this.crouching && roomToStand(solid, b)) {
      this.crouching = false;
      b.h = STAND_H;
    }
  }

  /** One frame of a carry: the body eases toward the point (smoothstep) and stops against blocks. */
  private carryStep(dt: number, solid: (x: number, y: number, z: number) => boolean) {
    const c = this.carrying!, b = this.body;
    this.wishX = this.wishZ = 0;
    this.jumpBuffer = 0;
    c.t = Math.min(c.s, c.t + dt);
    const u = c.t / c.s, e = u * u * (3 - 2 * u);
    if (dt > 0) {
      b.vx = (c.from.x + (c.to.x - c.from.x) * e - b.x) / dt;
      b.vy = (c.from.y + (c.to.y - c.from.y) * e - b.y) / dt;
      b.vz = (c.from.z + (c.to.z - c.from.z) * e - b.z) / dt;
      moveBody(solid, b, dt);
    }
    if (c.t >= c.s) {
      this.carrying = null;
      b.vx = b.vy = b.vz = 0;
    }
  }

  private flyStep(dt: number, input: BodyInput, solid: (x: number, y: number, z: number) => boolean) {
    const b = this.body, held = this.heldT > 0;
    const { x: s, y: f } = held ? { x: 0, y: 0 } : input.move;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const up = held ? 0 : (input.held('jump') ? 1 : 0) - (input.held('crouch') ? 1 : 0);
    let vx = -sin * cp * f + cos * s, vy = sp * f + up, vz = -cos * cp * f - sin * s;
    const l = Math.hypot(vx, vy, vz);
    if (l > 1) { vx /= l; vy /= l; vz /= l; }
    this.wishX = vx; this.wishZ = vz;
    this.jumpBuffer = 0;
    b.vx = vx * FLY_SPEED; b.vy = vy * FLY_SPEED; b.vz = vz * FLY_SPEED;
    this.moveFree(solid, b, dt);
  }

  private moveFree(solid: (x: number, y: number, z: number) => boolean, b: Body, dt: number) {
    if (!this.ghost) { moveBody(solid, b, dt); return; }
    if (this.flying) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.onGround = false;
      return;
    }
    const vx = b.vx, vz = b.vz;
    b.vx = 0; b.vz = 0;
    moveBody(solid, b, dt);
    b.x += vx * dt; b.z += vz * dt;
    b.vx = vx; b.vz = vz;
  }

  private walk(dt: number, input: BodyInput, stats: Stats, jumpStat: number, solid: (x: number, y: number, z: number) => boolean,
    hooks: PlayerHooks, medium: PlayerMedium, eyeBeforeStance: number, airForces?: AirForces, dune?: DuneFooting) {
    const held = this.heldT > 0;
    const jumpPressed = !held && input.hit('jump');
    const ropeJump = jumpPressed && !!this.grapple.rope;
    const { x: s, y: f } = held ? { x: 0, y: 0 } : input.move;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    let wx = -sin * f + cos * s, wz = -cos * f - sin * s;
    const l = Math.hypot(wx, wz);
    if (l > 1) { wx /= l; wz /= l; }
    this.wishX = wx; this.wishZ = wz;
    const fluid = medium.feet?.fluid ? medium.feet : null;
    const swim = !!medium.head?.swim;
    const wuWei = medium.wuWei === true && medium.head?.key === 'water';
    this.swimming = swim;
    // running is refused while crouched: the crouch is slower (Child's Pose), and the run needs the stick or the key held
    const crouch = this.crouching;
    const running = !crouch && stats.run >= 1 && input.held('run');
    const pace = crouch ? CROUCH_SPEED : running ? runSpeedMultiplier(stats.run) : 1;
    const speed = WALK * stats.moveSpeed * pace * (fluid ? fluid.wade : 1) * (this.slowT > 0 ? SLOW_FACTOR : 1)
      * (wuWei ? WU_WEI_SWIM : 1);
    const b = this.body;
    // a cling let go without an air jump drops straight down: no steering until the body lands or hangs from a ledge
    if (ropeJump) { this.ledge = null; this.cling = null; this.clingDrop = false; }
    if (this.clingDrop && (b.onGround || swim || !!fluid || this.ledge)) this.clingDrop = false;
    if (this.clingDrop) { wx = wz = 0; this.wishX = this.wishZ = 0; }
    // reeling in pulls the body off a wall or a ledge, and nothing catches it while the rope pulls (#1076)
    const reeling = this.grapple.mode === 'reel';
    this.refreshJumpsAtWall(stats, solid);
    const grab = stats.ledgeGrab >= 1 && !held && !swim && !fluid && !this.ghost && !reeling && !ropeJump;
    const clingOk = stats.wallSlide >= 1 && !held && !swim && !fluid && !this.float && !this.ghost && !reeling && !ropeJump;
    if (this.ledge) {
      const l = this.ledge, toward = wx * l.dx + wz * l.dz;
      if (toward >= -0.3) this.ledgeDropArmed = true;
      if (!grab || (this.ledgeDropArmed && toward < -0.3) || !ledgeOpen(solid, b, l)) {
        this.droppedLedge = l;
        this.ledge = null;
      } else {
        this.jumpBuffer = this.coyote = this.pushX = this.pushZ = 0;
        if (toward > 0.3) {
          this.mantle(l);
        }
        return;
      }
    }
    if (this.cling) {
      if (!clingOk || b.onGround || !wallAt(b, solid, this.cling)) this.cling = null;
      else if (jumpPressed) {
        // only a jump lets go. The Double Jump or the Wall Jump jumps from the cling (the air jump below); without one
        // the body drops straight down
        this.cling = null;
        if (!this.float && this.airJumpReady(stats, solid)) { this.coyote = 0; }
        else {
          this.clingDrop = true;
          b.vx = b.vy = b.vz = 0;
          this.jumpBuffer = this.coyote = this.pushX = this.pushZ = 0;
          return;
        }
      } else {
        // The movement stick becomes wall-relative: project the same camera-relative input all devices use onto the supporting face.
        // No gravity or momentum while supported. Only Ledge Grab lets continued movement leave a true
        // vertical edge; a physical obstacle is never a handoff, and lateral edges remain stops.
        const side = this.cling;
        const dir = wallWish(side, f, s, this.yaw, this.pitch);
        const edge = moveAlongWall(b, solid, side, dir.vertical, dir.tangent, dt);
        if (grab && edge?.direction === 'upper') {
          const ledge = findLedge(solid, b, edge.head, side);
          if (ledge) {
            this.cling = null;
            this.mantle(ledge);
            hooks.ledgeCatch?.();
          }
        } else if (grab && edge?.direction === 'lower') {
          this.cling = null;
          this.clingDrop = true;
        }
        this.jumpBuffer = this.coyote = this.pushX = this.pushZ = 0;
        return;
      }
    }
    if (b.onGround) {
      if (!this.mantledGround) this.airStep = 0;
      this.droppedLedge = null;
    }
    // the third jump of the ladder steers fully in the air, and adds no forward speed (SKY.md §9)
    const air = this.airStep >= STEER_RUNG ? 1 : AIR_CONTROL;
    // on ice you keep sliding: far less grip to start, turn or stop
    const k = swim ? SWIM_CONTROL : b.onGround ? (medium.slippery ? ICE_GRIP : 1) : air;
    const blend = 1 - Math.exp(-STEER_RATE * k * dt);
    // the walk blends its own velocity; an external push is laid over it afterwards and fades on its own
    const ownX = b.vx - this.pushX, ownZ = b.vz - this.pushZ;
    if (this.pushX !== 0 || this.pushZ !== 0) {
      const fade = Math.exp(-(b.onGround && !swim ? (medium.slippery ? PUSH_DRAG_ICE : PUSH_DRAG) : PUSH_DRAG_AIR) * dt);
      this.pushX = Math.abs(this.pushX * fade) < 1e-3 ? 0 : this.pushX * fade;
      this.pushZ = Math.abs(this.pushZ * fade) < 1e-3 ? 0 : this.pushZ * fade;
    }
    // hanging from the rope in the air, the swing keeps its way: the walk's pull would brake it, so the body's own steer
    // is the rope's small push instead (ropeStep, SWING_PUSH)
    const swinging = ropeJump || (!!this.grapple.rope && !b.onGround && !swim);
    if (!swinging) {
      b.vx = ownX + (wx * speed - ownX) * blend + this.pushX;
      b.vz = ownZ + (wz * speed - ownZ) * blend + this.pushZ;
      // The sustained part is travel, not another strike. Keep the chosen direction independently of keys and jump count.
      if (this.airTravelActive && Math.hypot(this.dashV.x, this.dashV.z) > 1e-6) {
        b.vx = this.dashV.x + this.pushX;
        b.vz = this.dashV.z + this.pushZ;
      }
    }
    // the air's forces act only on a body off the ground (the collision's own ground test) and out of the water. Each is
    // integrated as part of the walk's own pull: it moves the velocity the walk settles at by force / rate, so pushing
    // straight against a force 1.1 times the body's own leaves a drift of 0.1 × the walk speed with it
    if (airForces && !b.onGround && !swim && !this.shielded) {
      const rate = STEER_RATE * k, q = this.airQuery;
      q.x = b.x; q.y = b.y; q.z = b.z; q.control = this.airControl = airControlForce(k, speed);
      const f = airForces.total(q, this.airForce);
      if (f.x !== 0 || f.z !== 0) { b.vx += (f.x / rate) * blend; b.vz += (f.z / rate) * blend; }
    }
    // a crouched body never walks off a ledge (Minecraft's sneak): an axis whose next step leaves no ground stops
    if (crouch && b.onGround && !swim) {
      if (!supportedAt(solid, b, b.x + b.vx * dt, b.z)) b.vx = 0;
      if (!supportedAt(solid, b, b.x, b.z + b.vz * dt)) b.vz = 0;
    }

    // jump with a little leeway (coyote time and input buffer)
    if (held) this.jumpBuffer = 0;
    if (jumpPressed && !ropeJump) this.jumpBuffer = JUMP_BUFFER;
    else if (this.autoJump && !held && !crouch && !swim && !fluid && !this.float && !this.ghost && !this.grapple.rope
      && this.stepAhead(wx, wz, jumpStat, solid, hooks)) this.jumpBuffer = JUMP_BUFFER + dt;
    this.jumpBuffer -= dt;
    this.coyote = b.onGround ? COYOTE : this.coyote - dt;
    const wet = medium.wuWei === true && (fluid?.key === 'water' || wuWei)
      && fluid?.key !== 'lava' && medium.head?.key !== 'lava';
    const jumpHeld = !held && input.held('jump');
    if (!wet || !jumpHeld) this.waterLeapRequested = false;
    // A real descent back into water (or full submersion under a low ceiling) re-arms, but still needs a new press.
    if (!wet || (b.vy <= 0 && (!this.waterLeapWasWet || wuWei))) this.waterLeapUsed = false;
    this.waterLeapWasWet = wet;
    if (wet && jumpPressed && !ropeJump && !this.waterLeapUsed) this.waterLeapRequested = true;
    const surface = medium.waterSurface;
    if (!ropeJump && this.waterLeapRequested && !swim && surface !== undefined && surface - b.y <= 0.35
        && (b.vy >= 0 || jumpPressed) && !this.ghost) {
      // The target is from the free surface, not the underwater starting point. Compensate for discrete gravity.
      b.vy = Math.sqrt(2 * GRAVITY * (WU_WEI_BREACH_HEIGHT + Math.max(0, surface - b.y))) - GRAVITY * dt / 2;
      this.waterLeapRequested = false;
      this.waterLeapUsed = true;
      this.jumpBuffer = this.coyote = 0;
    } else if (!ropeJump && swim) {
      // you lose your footing: you sink slowly, and holding Space swims up (and out at the edge)
      this.jumpBuffer = 0;
      b.vy = Math.max(b.vy - GRAVITY * SWIM_G * dt, -SINK);
      if (!held && input.held('jump')) b.vy += (SWIM_UP * (wuWei ? WU_WEI_ASCENT : 1) * Math.sqrt(jumpStat) - b.vy) * (1 - Math.exp(-6 * dt));
    } else if (!ropeJump && fluid?.swim && !b.onGround && !held && input.held('jump')) {
      // treading at the surface: Space lifts you out over the edge, like climbing onto a jetty
      b.vy = Math.max(b.vy - GRAVITY * dt, SWIM_OUT * Math.sqrt(jumpStat));
    } else {
      if (ropeJump) {
        // This is a normal launch from the current position, not an air-jump spend
        // or refill. The momentum on the rope is preserved by the steering path above.
        this.releaseRopeForMove();
        this.waterLeapRequested = false;
        this.jumpBuffer = this.coyote = 0;
        const v = hooks.jump(JUMP_V * Math.sqrt(jumpStat), 0, 'rope');
        if (v !== null) {
          b.vy = v;
        }
      } else if (this.jumpBuffer > 0 && this.coyote > 0) {
        const v = hooks.jump(JUMP_V * Math.sqrt(jumpStat) * (fluid ? Math.sqrt(WADE_JUMP) : 1), 0);
        if (v !== null) {
          b.vy = v;
          if (b.onGround) { this.airStep = 0; this.mantledGround = false; }
        }
        this.jumpBuffer = 0; this.coyote = 0;
      } else if (this.jumpBuffer > 0 && !this.float && this.airJumpReady(stats, solid)) {
        // an air jump: the next step on the ladder (2×, then 8× the height of a ground jump)
        const step = Math.min(this.airStep + 1, LADDER.length - 1);
        this.airStep++;
        const v = hooks.jump(JUMP_V * Math.sqrt(jumpStat * LADDER[step]), this.airStep);
        if (v !== null) {
          b.vy = v;
        }
        this.jumpBuffer = 0;
        this.clingDrop = false;
      }
      b.vy = Math.max(b.vy - GRAVITY * (this.float ? 0.15 : 1) * dt, this.float ? -6 : fluid ? -SINK * 4 : -40);
    }
    // the rope (#1076): reel in or swing, on the velocity, so the move below goes through the collision as always
    const rope = this.grapple.rope;
    if (rope && !ropeStep(rope, b, dt, reeling, solid, { x: wx, z: wz })) { this.grapple.cut(); this.ropeSnapped = true; }
    const oldHead = b.y + b.h;
    const grounding = dune && b.onGround && b.vy <= 0 && !this.ghost && !this.float && !held && !crouch &&
      !fluid && !swim && !medium.slippery && Math.abs(wx) + Math.abs(wz) > 0.02 && this.pushX === 0 && this.pushZ === 0;
    if (!grounding) this.duneStride.stop();
    const surf = grounding ? this.duneStride.move(b, b.vx * dt, b.vz * dt, dt, dune) : null;
    if (surf?.kind === 'crest') b.vy = DUNE_CREST_SPEED - GRAVITY * dt; // a terrain pop, not a second intentional jump
    const wasGround = b.onGround, fall = -b.vy, rise = b.vy, pvx = b.vx, pvz = b.vz;
    if (surf && surf.kind !== 'crest') {
      b.x = surf.x; b.y = surf.y; b.z = surf.z; b.vy = 0;
      this.sandGliding = true;
    } else this.moveFree(solid, b, dt);
    // after the move too: a rope whose line now crosses a block snaps at once, so it never lies through one (#1076)
    const moved = this.grapple.rope;
    if (moved && !ropeClear(moved, b.x, b.y + TIE_Y, b.z, solid)) { this.grapple.cut(); this.ropeSnapped = true; }
    this.refreshJumpsAtWall(stats, solid);
    if (grab && !b.onGround) {
      const visible = eyeLedge(solid, b, eyeBeforeStance, b.y + this.eyeHeight, wx, wz);
      const l = visible ?? (fall >= 0 ? findLedge(solid, b, oldHead) : null), drop = this.droppedLedge;
      if (l && !(drop && Math.floor(drop.x) === Math.floor(l.x) && drop.y === l.y && Math.floor(drop.z) === Math.floor(l.z))) {
        if (visible) this.mantle(l);
        else {
          this.ledge = l;
          // Walking off a ledge must catch even while the old movement away is still held.
          this.ledgeDropArmed = wx * l.dx + wz * l.dz >= -0.3;
          Object.assign(b, { x: l.hangX, y: l.hangY, z: l.hangZ, vx: 0, vy: 0, vz: 0 });
          this.refreshJumpsAtWall(stats, solid);
        }
        hooks.ledgeCatch?.();
        this.jumpBuffer = this.coyote = this.pushX = this.pushZ = 0;
        return;
      }
      if (drop && b.y + b.h < drop.y - 0.24) this.droppedLedge = null;
    }
    // Yielding to the Wall: a falling body that leans into a wall sticks to it (a ledge within reach is caught first)
    if (clingOk && !this.clingDrop && !b.onGround) {
      const side = clingSide(b, solid, wx, wz);
      if (side) {
        this.cling = side;
        b.vx = b.vy = b.vz = 0;
        this.jumpBuffer = this.coyote = this.pushX = this.pushZ = 0;
      }
    }
    // a wall stops the push too
    if (pvx !== 0 && b.vx === 0) this.pushX = 0;
    if (pvz !== 0 && b.vz === 0) this.pushZ = 0;
    if (b.onGround && !wasGround) this.mantledGround = false;
    if (b.onGround && this.float) this.float = false;
    else if (b.onGround && !wasGround && fall > 2) hooks.land(fall, b.x, b.y, b.z);
    if (rise > 0 && b.vy === 0 && !b.onGround) b.vy = hooks.bump(rise);
  }

  private stepAhead(wx: number, wz: number, jumpStat: number, solid: (x: number, y: number, z: number) => boolean, hooks: PlayerHooks): boolean {
    const b = this.body, wish = Math.hypot(wx, wz), e = 1e-4;
    if (!b.onGround || wish < AUTO_JUMP.wish || JUMP_V * JUMP_V * jumpStat / (2 * GRAVITY) < AUTO_JUMP.height) return false;
    const y = Math.floor(b.y + e), rise = y + 1 - b.y;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if ((wx * dx + wz * dz) / wish < AUTO_JUMP.facing) continue;
      const fx = b.x + dx * AUTO_JUMP.touch, fz = b.z + dz * AUTO_JUMP.touch;
      if (!boxHits(solid, fx, b.y, fz, b.hw, rise)) continue;
      if (boxHits(solid, b.x, b.y, b.z, b.hw, rise + b.h)) continue;
      if (boxHits(solid, b.x + dx * AUTO_JUMP.over, y + 1, b.z + dz * AUTO_JUMP.over, b.hw, b.h)) continue;
      let allowed = true;
      for (let z = Math.floor(fz - b.hw + e); z <= Math.floor(fz + b.hw - e); z++)
        for (let x = Math.floor(fx - b.hw + e); x <= Math.floor(fx + b.hw - e); x++)
          if (solid(x, y, z) && hooks.autoStep?.(x, y, z) === false) allowed = false;
      if (allowed) return true;
    }
    return false;
  }

  private mantle(ledge: Ledge) {
    Object.assign(this.body, { x: ledge.x, y: ledge.y, z: ledge.z, vx: 0, vy: 0, vz: 0, onGround: true });
    this.ledge = null;
    this.mantledGround = true;
  }

  private releaseRopeForMove() {
    if (!this.grapple.rope) return;
    this.grapple.cut();
    this.ropeReleasedByMove = true;
  }

  /** A new lateral contact restores the entire jump ladder, not every frame spent against a wall. */
  private refreshJumpsAtWall(stats: Stats, solid: (x: number, y: number, z: number) => boolean): void {
    const touching = !this.ghost && stats.wallJumps >= 1 && this.touchesWall(solid);
    if (touching && !this.jumpWallContact) {
      this.airStep = 0;
      if (!this.body.onGround && stats.dash >= 1 && !supportedAt(solid, this.body, this.body.x, this.body.z)) {
        this.dashAirUsed = false;
        this.dashCool = 0;
      }
    }
    this.jumpWallContact = touching;
  }

  /** Wall-only jumps can fill the first two air rungs; the third air rung requires
   *  three ordinary air jumps. Every air jump still needs clearance below the feet. */
  private airJumpReady(stats: Stats, solid: (x: number, y: number, z: number) => boolean): boolean {
    const air = Math.floor(stats.airJumps), wall = Math.floor(stats.wallJumps);
    if (this.groundNear(solid)) return false;
    if (this.airStep < air) return true;
    return this.airStep < Math.min(air + wall, LADDER.length - 2) && this.touchesWall(solid);
  }

  /** A solid block against one of the body's sides, at feet level and above (the Wall Jump's test). */
  private touchesWall(solid: (x: number, y: number, z: number) => boolean): boolean {
    const b = this.body, d = WALL_TOUCH;
    return boxHits(solid, b.x + d, b.y, b.z, b.hw, b.h) || boxHits(solid, b.x - d, b.y, b.z, b.hw, b.h)
      || boxHits(solid, b.x, b.y, b.z + d, b.hw, b.h) || boxHits(solid, b.x, b.y, b.z - d, b.hw, b.h);
  }

  /** Solid ground within `AIR_JUMP_CLEARANCE` below the feet (any cell under the body's footprint). */
  private groundNear(solid: (x: number, y: number, z: number) => boolean): boolean {
    const b = this.body, e = 1e-4;
    const x0 = Math.floor(b.x - b.hw + e), x1 = Math.floor(b.x + b.hw - e);
    const z0 = Math.floor(b.z - b.hw + e), z1 = Math.floor(b.z + b.hw - e);
    const y0 = Math.floor(b.y - AIR_JUMP_CLEARANCE), y1 = Math.floor(b.y - e);
    for (let y = y1; y >= y0; y--) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++)
      if (solid(x, y, z)) return true;
    return false;
  }
}
