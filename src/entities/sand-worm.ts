// The great worm of the deep desert (issue #354, docs/design/built/levels/worm-desert/WORM.md). One creature, not a
// projection: no intention hurts it; it is calmed by good ones, or killed only by three explosions in its mouth (a bomb,
// a missile or an explosive crate, whichever), counted across the run. Pure rules, no Game and no THREE, so the tests
// drive it.
//
// The worm is a chain of box segments that follow the head's trail (follow the leader). It swims through the sand
// as a drawn body: it never writes a block while it moves, so the mesher never sees it. The only blocks it touches are
// the crack line it breaks before it leaps (CRACK_CELLS cells, one at a time).
//
//   hidden ── the player calls through desert vibrations ──▶ telegraph (the ground cracks in a line toward the rising point)
//   telegraph ──▶ the opening (#648): the first surfacing of a run is always the cobra; each later one is chosen by
//     wormOpening() from the worm's seeded stream, the cobra or the leap
//   rear ──▶ aim ──▶ crush ──▶ recover (the cobra crush: the head rises out of the sand, rears and falls) ──▶ cruise
//   breach ──▶ cruise (the leap: the head leaps out of the sand toward the player, the body arching behind it)
//   cruise ──▶ dive (the bite window closes, or after the reward) ──▶ hidden, or gone once it has given its gift
//   any state out of the sand ──▶ dead (the third explosion in its mouth): its corpse lies in the sand until a replacement approaches
//
// Riding: while the body touches the back it is carried with it. Positive intentions that hit the head from above
// calm it by their force (their damage value); the worm shows its calm as a colour, cold to gold. Remember Breathing's
// beam counts only where it meets the head from above. At TAME_POWER it is tame and the rider steers it from the head,
// inside the desert; a press of jump lifts the head a step; jump held, or crouch, steps off. Negative intentions
// do nothing at all. The swallowed blasts are a count of their own: they never touch the calm.
// Stepping off a tame worm onto the ground is the dismount.

import { STAT_LIMITS } from '../core/stats';
import { JUMP_V, WALK } from '../physics/jump';
import { DUNE_PACE } from '../physics/sand-travel';
import { RUN_SPEED, STAND_H } from './stance';
import { wormReleaseImpulse, type WormImpulse } from './worm-escape';
import { bodySweepHits, boxHits, horizontalSweepHits } from '../physics/voxel-collide';
import { WORM_STEER_R } from '../world/worm-desert';
import { RIDE, clearHeight, dismountHeight, dismountSupported, easeRise, heldByStep, plateLocal, plateWorld, rampOver, spotFrom, spotHolds, type RideSpot } from './worm-ride';

export const WORM = {
  /** Half the body's width and height: a diameter of 16 blocks (owner: 15 to 20). */
  radius: 8,
  segments: 12,
  /** Blocks between two segment centres along the spine, and the plates' length: contiguous, so no joint to fall into. */
  segLen: 9,
  plate: 9,
  /** Blocks of back over the sand while it swims. */
  backRise: 3,
  /** The travelling wave of the plates: blocks of rise, radians between neighbours, radians a second. */
  waveAmp: 1.5, wavePhase: 0.9, waveRate: 1.4,
  /** A wild cruise rises and dips below the sand; dedicated attacks and a tame saddle keep their own paths. */
  cruiseArch: { rise: 4.8, rate: .66 },
  /** Swimming speed, untamed and tame (blocks a second), and the turn rate (radians a second). */
  speed: 6, tameSpeed: 8, turn: 0.12,
  /** A tame worm turns quickly (owner: full speed in any direction inside the desert), radians a second. */
  tameTurn: 1.5,
  /** Blocks inside the wall where a heading starts to lose its outward part: wide when wild, narrow when tame. */
  edgeBand: 30, tameEdgeBand: 6,
  /** The telegraph: seconds, cracked cells, blocks between two cracks, how far from the player the head rises. */
  telegraphS: 4.5, crackCells: 12, crackStep: 2, emergeDist: 24,
  /**
   * First-call budget (seeded seconds), faster during real footsteps. Later wild ambushes keep
   * their shorter budget, and a killed worm still uses its separate return clock.
   */
  firstWaitMin: 120, firstWaitMax: 180, walkRate: 1.5, maxWalkRate: 2, jumpCredit: 10, maxImpactCredit: 30,
  firstWaitS: 35, waitS: 30,
  /** The bite window (owner): after it surfaces the worm swims in bite mode for a seeded 25 to 45 s, then sinks. */
  biteWindowMin: 25, biteWindowMax: 45,
  /** The jaws: seconds between two bites at the start of the window, and at its end (it bites faster as it runs). */
  biteSlowS: 1.5, biteFastS: 1.0,
  /** Damage points of a bite that catches the player (one full heart) and the bite's push (horizontal, up). */
  bitePoints: 8,
  /** Ignore worm-only contact until both the ejection and a continuous clear interval have elapsed. */
  releaseHold: 1.6, releaseClear: .35,
  /** The leap (breach), one of the later openings (#648): seconds, blocks of travel, blocks of arch over the sand. */
  breachS: 2.6, breachLen: 44, breachPeak: 18,
  /** Damage points of the leap's strike, and its push (horizontal, up): unchanged since the leap was built. */
  strike: 2, strikePush: [12, 7],
  /**
   * The share of the later openings that are the cobra (owner, #648: random between the cobra and the leap); the first
   * surfacing of a run is always the cobra.
   */
  cobraShare: 0.5,
  /**
   * The cobra crush (owner, corrected: not easy to dodge), the first surfacing's opening (owner, #648) and one of the
   * later ones: the head rises out of the sand at the end of the crack line in RISE_S, HEIGHT blocks over
   * the sand, and tracks the player; a marker shows where the head will fall for AIM_S, then it locks and the head
   * strikes in STRIKE_S, which is just enough to leave a RADIUS-wide zone at a walk (6 / 4.6 = 1.3 s).
   * Non-lethal: it takes three hearts, never the last half heart.
   */
  cobra: { height: 22, hover: 10, riseS: 1.6, aimS: 0.9, strikeS: 1.4, recoverS: 1, radius: 6, points: 24 },
  /** Dive speed (blocks a second down). */
  diveRate: 3,
  /**
   * The calm (owner, #648): it starts at nothing and grows with the force (the damage value) of each positive intention
   * on the head from above; at TAME_POWER the worm is tame. A fixed total in the owner's range of 1000 to 4000, never
   * random. It never empties and is kept in the run save. The worm shows it as its colour, cold to gold (no bar).
   */
  tamePower: 2000,
  /** Seconds the worm keeps showing its calm colour after the last counted hit. */
  calmShowS: 4,
  /**
   * The rise of a tame head (owner, #648): each press of jump lifts the head STEP blocks over its swimming height, up to
   * CAP; it holds HOLD_S, then falls back at FALL_RATE blocks a second. The body follows as a small wave. Jump held for
   * DISMOUNT_HOLD_S steps off (the dismount), so a press never throws the rider off; crouch steps off at once.
   */
  raise: { step: 3, cap: 9, holdS: 0.35, fallRate: 4, ease: 4, dismountHoldS: 0.6 },
  /** Explosions in its mouth that kill it, counted across the run (owner: at least three; one or two do not). */
  mouthBlasts: 3,
  /** Burrowing (owner): the head breaks this many cells of sand under the surface of each column it crosses, and the sand
   *  above falls into the hole; blocks of travel between slices. A sub-voxel interval avoids uncut ribs across a moving trench. */
  burrowDepth: 6, burrowStep: 0.5, legacyBurrowStep: 1,
  /** Blocks between the dead head's face and the pedestal of the kill's practice. */
  pedestalGap: 3,
  /** The mouth: how far it reaches behind and in front of the head's front face (blocks), and its inset from the edge. */
  mouthDepth: 1.5, mouthInset: 1,
  /** How far a step may be from the back's top and still land on it (blocks), and the band over it that still counts. */
  land: 0.6, over: 0.05,
  /** A missed frame of ground contact does not lose the escape opportunity. The normal jump supplies all the lift. */
  shoveGrace: 0.18, shoveRepeat: 0.75, shoveSide: 10, shoveAhead: 7, shoveSkin: 0.10,
} as const;

/**
 * Riding is new verbs on existing controls (sotano-controls §2.1: a new meaning in context, never a new button), as a
 * Minecraft mount: climb on by landing on the back; walk and jump along it; cast good intentions (switch polarity if
 * needed) from the head; once it is tame, move steers it, a press of jump lifts its head, and jump held or crouch
 * steps off (#648). Every one is mapped on keyboard and mouse, gamepad and touch (tests/sand-worm.test.ts reads them in
 * BINDINGS).
 */
export const WORM_MAX_WALK_SPEED = WALK * STAT_LIMITS.moveSpeed[1] * RUN_SPEED * DUNE_PACE;

/** Real speed, not the desired input velocity. Slow footsteps build less vibration; the fastest sustained desert stride caps it. */
export function wormWalkRate(speed: number): number {
  if (speed <= 0 || !Number.isFinite(speed)) return 0;
  if (speed <= WALK) return WORM.walkRate * speed / WALK;
  const fraction = Math.min(1, (speed - WALK) / (WORM_MAX_WALK_SPEED - WALK));
  return WORM.walkRate + (WORM.maxWalkRate - WORM.walkRate) * fraction;
}

export const RIDE_CONTROLS = { climb: ['move', 'jump'], calm: ['cast', 'polarity'], steer: ['move', 'look'], rise: ['jump'], dismount: ['jump', 'crouch'] } as const;

/** What the jump and crouch controls did on a tame head this step: nothing, a rise of the head, or the step off. */
export type SeatJump = 'none' | 'rise' | 'stepOff';

export type WormState = 'hidden' | 'telegraph' | 'breach' | 'cruise' | 'rear' | 'aim' | 'crush' | 'recover' | 'dive' | 'gone' | 'dead';

/** How a surfacing opens (#648): the cobra crush or the leap. */
export type WormOpening = 'cobra' | 'breach';

/**
 * The worm's attack decision (owner, #648): the first surfacing of a run (appearance 1) is always the cobra, and draws
 * nothing; every later one is a seeded draw between the cobra (COBRA_SHARE) and the leap. `draw` is one draw in [0, 1)
 * from the worm's stream, asked for only when the choice is open.
 */
export function wormOpening(appearance: number, draw: () => number): WormOpening {
  if (appearance <= 1) return 'cobra';
  return draw() < WORM.cobraShare ? 'cobra' : 'breach';
}

/** The crush never kills (owner): it takes its points, but always leaves the last one. */
export function crushDamage(hp: number, points: number = WORM.cobra.points): number {
  return Math.max(0, Math.min(points, hp - 1));
}

/** A blow the worm dealt this step, for the game to apply: a bite, the cobra's crush or the leap's strike. */
export type WormHit =
  | { kind: 'bite'; points: number; x: number; z: number; impulse: WormImpulse }
  | { kind: 'crush' | 'strike'; points: number; x: number; z: number };

/** Where the cobra's head will fall: the ring on the ground, tracking until it locks. */
export interface CrushMarker { x: number; y: number; z: number; r: number; locked: boolean }

/** An explosive at a point: in its mouth and deadly (killed), on its body (it ends there, harmless), or elsewhere. */
export type ExplosiveHit = 'miss' | 'body' | 'swallowed' | 'killed';

/** A segment's spine point, heading (unit, toward the head) and the top of its plate. 0 is the head. */
export interface WormSegment { x: number; y: number; z: number; hx: number; hz: number; top: number }

/** The body the worm carries and holds up (the player's: feet at y). */
export interface WormBody { x: number; y: number; z: number; vx: number; vy: number; vz: number; hw: number; h: number; onGround: boolean }

/** What the worm needs of the world. */
export interface WormHost {
  /** The feet height on the ground at a column (the top of its highest block, +1). */
  ground(x: number, z: number): number;
  /** One draw in [0, 1) from the worm's own stream (the run's `worm` fork). */
  random(): number;
  /** The ground cracks at a column: the game breaks its top block if it is sand. */
  crack(x: number, z: number, index: number): void;
  /** The head breaks a terrain cell as it swims (optional): the game queues it on the falling sand's budget. */
  /** Omit for the original v50/v51 cruise/dive sand tunnels. */
  excavatesLandmarks?: boolean;
  footing?(x: number, y: number, z: number): "sand" | "diamond" | "other";
  returnDraw?(appearance: number): number;
  firstCallDraw?(): number;
  /** Where the head can swim without putting its body across the biome edge. */
  habitat?(x: number, z: number): boolean;
  guardianRipple?(x: number, y: number, z: number): void;
  isSand?(x: number, y: number, z: number): boolean;
  /** A worm separating from a non-rider may not sweep a standing body through terrain. */
  solidTerrain?(x: number, y: number, z: number): boolean;
  dismountHazard?(x: number, y: number, z: number): boolean;
  burrow?(x: number, y: number, z: number): void;
  /** The ambush begins: the ground trembles before the first crack (the game plays the tremor). */
  rumble?(): void;
}

/** What one step of the rider check found. */
export type RideEvent = 'none' | 'mounted' | 'dismounted';

type Rider = RideSpot;
interface Point { x: number; y: number; z: number; arch?: number }
interface ShoveContact { segment: number; byEnd: boolean; sign: number; until: number }

const TRAIL_STEP = 1;

/** A calm worm as a run save keeps it (SandWorm.saveState). */
export interface WormSave {
  sanctuary?: boolean; returnRemaining?: number; warmthVersion?: 1;
  state: string; warmth: number; tamed: boolean; rodeTame: boolean; rewarded: boolean; walked: number; appearances: number; windows: number[];
}

export class SandWorm {
  state: WormState = 'hidden';
  /** Seconds in the current state. */
  t = 0;
  clock = 0;
  /** The calm: the force of the positive intentions the head received from above (never emptied). */
  warmth = 0;
  /** How the current (or last) surfacing opened. */
  opening: WormOpening = 'cobra';
  /** The leap struck the player this surfacing (it strikes once). */
  private struck = false;
  /** The worm's clock at the last counted hit on the head (the calm colour shows from it). */
  calmAt = -Infinity;
  /** Blocks the tame head is lifted over its swimming height by the rider's jump (0 to RAISE.cap). */
  lift = 0;
  private liftHold = 0;
  /** Seconds jump has been held since a press on the tame head (-1: no press on the seat). */
  private seatHeld = -1;
  tamed = false;
  /** The tame worm has carried its rider: stepping off now is the dismount. */
  private rodeTame = false;
  /** The dismount was paid: the worm leaves for good this run. */
  rewarded = false;
  rider: Rider | null = null;
  /** Summoning credit toward the next wild appearance (reset outside call range and after each). */
  walked = 0;
  private sanctuary = false;
  private returnRemaining: number | undefined;
  private previousFeet: [number, number] | null = null;
  private rippleAt = 0;
  /** Appearances so far this run. */
  appearances = 0;
  /** The bite window of each surfacing, in order (seconds, seeded): the run's record of them. */
  readonly windows: number[] = [];
  /** The current bite window and the seconds it has run. */
  window = 0;
  upFor = 0;
  /** The jaws: 1 wide open, 0 shut; the cycle's phase, and the bites (snaps) so far. */
  jaw = 1;
  private jawT = 0;
  snaps = 0;
  /** The blows of the last step (bites, the crush). */
  hits: WormHit[] = [];
  /** The cobra's ground marker while it aims and strikes, else null. */
  marker: CrushMarker | null = null;
  private cobraFrom: Point = { x: 0, y: 0, z: 0 };
  private cobraTarget: [number, number] = [0, 0];
  /** The trail: the head first, then points TRAIL_STEP apart. */
  private trail: Point[] = [];
  private heading = 0;
  private target: [number, number] | null = null;
  private steerTo: number | null = null;
  /** The crack line: cells in breaking order (the last one is where the head rises), and its direction (toward the player). */
  crackLine: [number, number][] = [];
  cracked = 0;
  emerge: [number, number] = [0, 0];
  dir: [number, number] = [0, 1];
  private segs: WormSegment[] = [];
  /** Which way the body last met the edge of the basin: steering pressed outward against it (toasts, tests). */
  heldAtEdge = false;

  private readonly firstWait: number;

  constructor(private readonly host: WormHost, readonly cx: number, readonly cz: number) {
    // The game uses a separate seed fork, so neither the arrival clock nor loading a save advances attack RNG.
    this.firstWait = host.firstCallDraw
      ? WORM.firstWaitMin + (WORM.firstWaitMax - WORM.firstWaitMin) * host.firstCallDraw()
      : WORM.firstWaitS;
  }

  /** Whether the worm is quiet enough for a run save (RUN-SAVE §4): hidden under the sand, gone or dead, nobody riding. */
  get calm(): boolean {
    return (this.state === 'hidden' || this.state === 'gone' || this.state === 'dead') && this.rider === null;
  }

  /** The v52 checkpoint when a tame worm is cruising without a rider, safely away from the player. */
  checkpointAway(): boolean {
    return this.state === 'cruise' && this.tamed && this.rider === null;
  }

  /** What a run save keeps of a calm worm (RUN-SAVE §6.2): its state, its taming and its appearances so far. */
  saveState(checkpointAway = false): WormSave {
    return {
      state: checkpointAway && this.checkpointAway() ? 'hidden' : this.state, warmth: this.warmth, warmthVersion: 1, tamed: this.tamed, rodeTame: this.rodeTame, rewarded: this.rewarded,
      ...(this.sanctuary ? { sanctuary: true } : {}), ...(this.returnRemaining !== undefined ? { returnRemaining: this.returnRemaining } : {}),
      walked: this.walked, appearances: this.appearances, windows: [...this.windows],
    };
  }

  /** A calm worm back from a run save. A state that is not calm reads as hidden. */
  loadState(s: WormSave): void {
    this.state = s.state === 'gone' || s.state === 'dead' ? s.state : 'hidden';
    this.t = 0;
    this.shoveContact = null;
    this.shoveRecoverAt = 0;
    this.endPlayerRelease();
    this.warmth = Math.min(Math.max(0, s.warmth), s.tamed ? WORM.tamePower : WORM.tamePower - Number.EPSILON * WORM.tamePower); this.tamed = s.tamed; this.rodeTame = s.rodeTame; this.rewarded = s.rewarded;
    this.previousFeet = null;
    this.rider = this.aloft = this.drift = this.stood = null;
    this.rise = this.steadied = 0;
    this.sanctuary = s.sanctuary === true;
    this.appearances = s.appearances;
    this.returnRemaining = this.dead ? Math.max(0, Math.min(180, s.returnRemaining ?? this.returnDelay())) : undefined;
    this.walked = s.walked;
    this.windows.length = 0;
    this.windows.push(...s.windows);
  }

  get length(): number { return WORM.segments * WORM.segLen; }
  get visible(): boolean {
    const s = this.state;
    return s === 'breach' || s === 'cruise' || s === 'dive' || s === 'rear' || s === 'aim' || s === 'crush' || s === 'recover';
  }
  /** The seconds the next appearance waits for (the player in the desert). */
  get waitNeeded(): number { return this.appearances === 0 ? this.firstWait : WORM.waitS; }
  /** The seconds between two bites now: slow at the window's start, faster as it runs. */
  get bitePeriod(): number {
    const k = this.window > 0 ? Math.min(1, this.upFor / this.window) : 0;
    return WORM.biteSlowS + (WORM.biteFastS - WORM.biteSlowS) * k;
  }
  get seated(): boolean { return this.tamed && this.rider?.seg === 0; }
  get segments(): readonly WormSegment[] { return this.segs; }
  get head(): Point { return this.trail[0] ?? { x: this.cx, y: 0, z: this.cz }; }

  /** Distance of a column from the basin's centre. */
  private fromCentre(x: number, z: number) { return Math.hypot(x - this.cx, z - this.cz); }

  /** The spine height that puts the back BACK_RISE over the ground. */
  private swimY(x: number, z: number) { return this.host.ground(x, z) + WORM.backRise - WORM.radius; }
  /** The spine height with the whole body under the sand. */
  private underY(x: number, z: number) { return this.host.ground(x, z) - WORM.radius * 2 - 4; }

  /**
   * One step (`update`). `body` is the player's (null when the player is not in this world); `inDesert`: its feet stand
   * in the desert. The blows of the step are in `hits` (the game deals them).
   */
  /** Each plate's velocity on the ground (blocks a second), measured each step: what a body that jumps off it keeps. */
  private segVel: [number, number][] = [];
  /** The motion a body that jumped off the back keeps in the air (null once it lands). */
  private drift: [number, number] | null = null;
  private aloft: Rider | null = null;
  private rise = 0;
  private letGo = false;
  private stood: [number, number, number] | null = null;
  private steadied = 0;
  private archY = 0;
  private before: readonly WormSegment[] = [];
  private feetBefore = 0;
  private stepDt = 0;
  private shoveContact: ShoveContact | null = null;
  private shoveRecoverAt = 0;
  private releaseUntil = 0;
  private clearSince = -1;
  private rescue: WormImpulse | null = null;
  private firstBlockedAt = -Infinity;
  private lastBlockedAt = -Infinity;

  get releasingPlayer(): boolean { return this.releaseUntil > 0 && !this.tamed; }

  /** No rider capture or repeated bite while the player is still against the same worm. */
  releasePlayer(): void {
    if (this.releasingPlayer || this.tamed) return;
    this.releaseUntil = this.clock + WORM.releaseHold;
    this.clearSince = -1;
    this.shoveContact = null;
    this.drift = null;
    this.aloft = null;
    this.rider = null;
  }

  private endPlayerRelease(): void {
    this.releaseUntil = 0;
    this.clearSince = -1;
    this.rescue = null;
    this.firstBlockedAt = this.lastBlockedAt = -Infinity;
  }

  takeRescue(): WormImpulse | null {
    const push = this.rescue;
    this.rescue = null;
    return push;
  }

  private overlapsPlayer(b: WormBody, pad: number): boolean {
    return this.segs.some(s => {
      const [u, w] = plateLocal(s, b.x, b.z);
      return Math.abs(u) <= WORM.plate / 2 + b.hw + pad && Math.abs(w) <= WORM.radius + b.hw + pad &&
        b.y + b.h >= s.y - WORM.radius - pad && b.y <= s.top + pad;
    });
  }

  /** Let the player escape any undercut while the hostile plates are close enough to pin them. */
  protectsSandFootprint(b: WormBody): boolean {
    return this.releasingPlayer || (!this.tamed && this.state === 'cruise' && this.overlapsPlayer(b, 1));
  }

  private tickPlayerRelease(body: WormBody | null): void {
    if (!this.releaseUntil) return;
    if (!this.visible || this.tamed) { this.endPlayerRelease(); return; }
    if (body && this.overlapsPlayer(body, 1)) { this.clearSince = -1; return; }
    if (this.clearSince < 0) this.clearSince = this.clock;
    if (this.clock >= this.releaseUntil && this.clock - this.clearSince >= WORM.releaseClear) this.endPlayerRelease();
  }

  private rescueBlockedPlayer(b: WormBody, hx: number, hz: number, flank: number): void {
    if (this.state !== 'cruise' || this.releasingPlayer || this.tamed) return;
    if (this.clock - this.lastBlockedAt > .12) this.firstBlockedAt = this.clock;
    this.lastBlockedAt = this.clock;
    // A single toe snag gets normal collision; a continuing pin does not.
    if (this.clock - this.firstBlockedAt < .08) return;
    this.releaseWithImpulse(b, hx, hz, flank);
  }

  private releaseWithImpulse(b: WormBody, hx: number, hz: number, flank: number): void {
    this.releasePlayer();
    this.rescue = wormReleaseImpulse(b, hx, hz, flank, this.host.solidTerrain);
  }

  private returnDelay(): number { return 120 + 60 * (this.host.returnDraw?.(this.appearances) ?? this.host.random()); }

  update(dt: number, body: WormBody | null, inDesert: boolean, walkingInput = true, canCall = inDesert): void {
    this.clock += dt;
    this.t += dt;
    this.stepDt = dt;
    this.feetBefore = body?.y ?? 0;
    this.hits = [];
    const steady = (this.rider || this.aloft) && this.state === 'cruise' ? 1 : 0;
    this.steadied += Math.max(-dt / RIDE.steadyS, Math.min(dt / RIDE.steadyS, steady - this.steadied));
    this.tickPlayerRelease(body);
    if (this.state !== 'cruise') this.jaw = 1;
    const foot = inDesert && body?.onGround && !this.rider ?
      this.host.footing?.(Math.floor(body.x), Math.floor(body.y - .005), Math.floor(body.z)) : undefined;
    if (foot === 'diamond') this.sanctuary = true;
    if (foot === 'sand') this.sanctuary = false;
    const distance = this.previousFeet && body ? Math.hypot(body.x - this.previousFeet[0], body.z - this.previousFeet[1]) : 0;
    this.previousFeet = body ? [body.x, body.z] : null;
    const footstep = !!body?.onGround && walkingInput && distance > .0001;
    const wasWalking = footstep && distance < Math.max(1, dt * 30);
    const callingStep = footstep && distance <= Math.max(1, dt * WORM_MAX_WALK_SPEED * 1.1);
    switch (this.state) {
      case 'dead':
        if (this.returnRemaining !== undefined && canCall && foot === 'sand' && wasWalking) {
          this.returnRemaining = Math.max(0, this.returnRemaining - dt);
          if (!this.returnRemaining && body && !this.tamed) {
            this.returnRemaining = undefined; this.segs = []; this.trail = []; this.rider = null;
            this.drift = null; this.shoveContact = null; this.burrowedAt = null;
            this.mouthBlasts = this.warmth = 0;
            this.startTelegraph(body);
          }
        }
        break;
      case 'gone':
      case 'hidden':
        // Older tame checkpoints may restore as hidden before the dismount reward was recorded.
        // They are still guardians: keep the original reward flags and never breach again.
        if (this.tamed) {
          this.walked = 0;
          if (foot === 'sand' && body && this.clock >= this.rippleAt) {
            this.rippleAt = this.clock + 16;
            const a = this.clock * .61;
            this.host.guardianRipple?.(body.x + 2 * Math.cos(a), body.y, body.z + 2 * Math.sin(a));
          }
          break;
        }
        if (this.state === 'gone') break;
        if (this.sanctuary || !body || !canCall) this.walked = 0;
        else if (!this.host.firstCallDraw) this.walked += dt; // the original basin-only host
        else if (callingStep) this.walked = Math.min(this.waitNeeded, this.walked + dt * wormWalkRate(distance / dt));
        if (!this.sanctuary && !this.rewarded && body?.onGround && canCall && this.walked >= this.waitNeeded)
          this.startTelegraph(body);
        break;
      case 'telegraph': {
        const due = Math.min(this.crackLine.length, Math.floor(this.t / (WORM.telegraphS * 0.85) * this.crackLine.length));
        while (this.cracked < due) { const [x, z] = this.crackLine[this.cracked]; this.host.crack(x, z, this.cracked); this.cracked++; }
        if (this.t >= WORM.telegraphS) this.startEmerge(body);
        break;
      }
      case 'breach': {
        // the leap: the head leaps out at the end of the crack line toward the player and dives back to swimming level
        const k = Math.min(1, this.t / WORM.breachS);
        const x = this.emerge[0] + this.dir[0] * WORM.breachLen * k, z = this.emerge[1] + this.dir[1] * WORM.breachLen * k;
        const y = this.underY(x, z) + (this.swimY(x, z) - this.underY(x, z)) * k + WORM.breachPeak * Math.sin(Math.PI * k);
        this.moveHead(x, y, z);
        // it strikes once; a tame worm that rises again (an older checkpoint) never strikes its rider
        if (!this.sanctuary && body && !this.struck && !this.rider && !this.tamed) {
          const h = this.head, d = Math.hypot(body.x - h.x, body.y + body.h / 2 - h.y, body.z - h.z);
          if (d < WORM.radius + 1) { this.struck = true; this.hits.push({ kind: 'strike', points: WORM.strike, x: h.x, z: h.z }); }
        }
        if (k >= 1) this.enter('cruise');
        break;
      }
      case 'cruise': {
        this.swim(dt);
        this.upFor += dt;
        if (!this.tamed && !this.sanctuary) this.bite(dt, body);
        // the bite window closes: it sinks, rider or not, and the ambush starts again (a tame worm never sinks this way)
        if (this.rewarded || (!this.tamed && (this.upFor >= this.window))) this.sink();
        break;
      }
      case 'rear': case 'aim': case 'crush': case 'recover':
        // the opening: the bite window counts from when it swims
        this.cobra(dt, this.sanctuary ? null : body);
        break;
      case 'dive': {
        const h = this.head, speed = this.tamed ? WORM.tameSpeed : WORM.speed;
        const [x, z] = this.host.habitat ? this.habitatStep(h, speed * dt) :
          [h.x + Math.cos(this.heading) * speed * dt, h.z + Math.sin(this.heading) * speed * dt];
        this.moveHead(x, Math.max(this.underY(x, z) - this.length, h.y - WORM.diveRate * dt * 3), z);
        if (this.segs.length && this.segs.every(p => p.top < this.host.ground(p.x, p.z) - 2)) {
          this.rider = null;
          this.enter(this.rewarded ? 'gone' : 'hidden');
          this.walked = 0;
        }
        break;
      }
      default: break;
    }
    const before = this.before = this.segs;
    this.layout();
    if (this.visible && (this.host.excavatesLandmarks || this.state === 'cruise' || this.state === 'dive')) this.burrow();
    // each plate's own motion over the ground (a curving body moves each plate its own way)
    this.segVel = this.segs.map((s, k) => {
      const p = before[k];
      return p && dt > 0 && this.visible ? [(s.x - p.x) / dt, (s.z - p.z) / dt] as [number, number] : [0, 0] as [number, number];
    });
  }

  private enter(s: WormState) { this.state = s; this.t = 0; }

  /** Where the head last broke its slice of sand. */
  private burrowedAt: [number, number, number] | null = null;

  /**
   * The worm transforms the desert (owner): each block it swims, the head's face breaks a slice of sand across its whole
   * width, BURROW_DEPTH cells under the surface of each column (the sand on top falls into the hole and settles lower),
   * and any sand standing inside the body above the surface. Only requests: the game breaks them on the falling sand's
   * budget, so the writes a step never pass SAND_FALL_BUDGET.
   */
  private burrow() {
    const s = this.segs[0], host = this.host;
    if (!s || !host.burrow) return;
    const fx = s.x + s.hx * WORM.plate / 2, fz = s.z + s.hz * WORM.plate / 2;
    const step = host.excavatesLandmarks ? WORM.burrowStep : WORM.legacyBurrowStep;
    const vertical = this.burrowedAt && host.excavatesLandmarks ? s.top - this.burrowedAt[2] : 0;
    if (this.burrowedAt && Math.hypot(fx - this.burrowedAt[0], fz - this.burrowedAt[1], vertical) < step) return;
    this.burrowedAt = [fx, fz, s.top];
    const top = Math.floor(s.top), seen = new Set<string>();
    for (let w = -WORM.radius; w <= WORM.radius; w += 0.5) {
      const x = Math.floor(fx - s.hz * w), z = Math.floor(fz + s.hx * w), k = `${x},${z}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const surface = Math.floor(host.ground(x + 0.5, z + 0.5)) - 1;
      if (!host.excavatesLandmarks) {
        for (let y = surface - WORM.burrowDepth; y < surface; y++) host.burrow(x, y, z);
        for (let y = surface + 1; y <= top; y++) host.burrow(x, y, z);
        continue;
      }
      // Only carve where the head passes, not the ground far below an airborne breach.
      // A rounded belly leaves graded sides, not a six-block shear cliff across its entire width.
      const cutDepth = Math.min(WORM.burrowDepth, Math.max(1, Math.floor(WORM.radius - Math.abs(w))));
      const bottom = Math.max(top - 2 * WORM.radius + 1, surface - cutDepth);
      // A centre lane for the mounted rider: the wave trough must not wedge their head in the portcullis.
      const ceiling = this.seated && Math.abs(w - (this.rider?.w ?? 0)) <= 2.5 ? Math.ceil(s.top + 3) : top - WORM.mouthInset;
      for (let y = bottom; y <= ceiling; y++) {
        // Leave the sand skin: losing its support starts an actual fall.
        if (y > surface && Math.abs(w) > WORM.radius - WORM.mouthInset) continue;
        if (y === surface && host.isSand?.(x, y, z) !== false) continue;
        host.burrow(x, y, z);
      }
    }
  }

  /** The player's actual landing callback (once after all air jumps, with pre-collision downward speed). */
  landing(fallSpeed: number, foot: ReturnType<NonNullable<WormHost['footing']>>): void {
    if (!this.host.firstCallDraw || this.state !== 'hidden' || this.tamed || this.rewarded || this.rider ||
        !Number.isFinite(fallSpeed) || fallSpeed <= 2 || foot === 'diamond') return;
    if (foot === 'sand') this.sanctuary = false;
    if (this.sanctuary) return;
    const credit = Math.min(WORM.maxImpactCredit, Math.round(WORM.jumpCredit * fallSpeed / JUMP_V));
    this.walked = Math.min(this.waitNeeded, this.walked + credit);
  }

  private startTelegraph(body: WormBody) {
    let a = this.host.random() * Math.PI * 2;
    let dx = Math.cos(a), dz = Math.sin(a);
    // the rising point and the whole crack line stay in the basin: else the worm rises on the centre's side
    const ex = body.x - dx * WORM.emergeDist, ez = body.z - dz * WORM.emergeDist;
    const line = WORM.crackCells * WORM.crackStep;
    const far = (px: number, pz: number) => this.fromCentre(px, pz) > WORM_STEER_R;
    // the attack decision (#648): the first surfacing is the cobra, each later one a seeded draw
    this.opening = wormOpening(this.appearances + 1, () => this.host.random());
    // the leap also lands in the basin
    const leap = WORM.breachLen - WORM.emergeDist;
    if (!this.host.habitat && (far(ex, ez) || far(ex - dx * line, ez - dz * line) ||
        (this.opening === 'breach' && far(body.x + dx * leap, body.z + dz * leap)))) {
      const l = this.fromCentre(body.x, body.z) || 1;
      dx = (body.x - this.cx) / l; dz = (body.z - this.cz) / l;
      if (l < 1) { dx = 1; dz = 0; }
      a = Math.atan2(dz, dx);
    }
    this.dir = [dx, dz];
    this.heading = a;
    this.emerge = [body.x - dx * WORM.emergeDist, body.z - dz * WORM.emergeDist];
    // the cracks run toward the leap point: the first is the farthest behind it, the last is the point itself
    this.crackLine = [];
    for (let i = WORM.crackCells - 1; i >= 0; i--)
      this.crackLine.push([Math.floor(this.emerge[0] - dx * i * WORM.crackStep), Math.floor(this.emerge[1] - dz * i * WORM.crackStep)]);
    this.cracked = 0;
    this.target = null;
    this.appearances++;
    this.walked = 0;
    this.enter('telegraph');
    // the tremor comes first, with the first crack: the player hears it coming
    this.host.rumble?.();
  }

  /** The window closes (or the gift was given): the worm sinks into its tunnel, burrowing as it goes. */
  private sink() {
    this.marker = null;
    this.enter('dive');
  }

  /**
   * The bite (owner): in the window the jaws open wide and snap shut on a rhythm, one bite every BITE_SLOW_S at first
   * and every BITE_FAST_S by the window's end. The snap is the only moment the mouth hurts: a body inside the opening
   * then takes one full heart (the game's invulnerability gates the rest). The player is never swallowed.
   */
  private bite(dt: number, body: WormBody | null) {
    this.jawT += dt / this.bitePeriod;
    let snap = false;
    if (this.jawT >= 1) { this.jawT -= 1; this.snaps++; snap = true; }
    // open in the first sixth of the cycle, held wide, shut in its last fifth: the snap ends the cycle
    const p = this.jawT;
    this.jaw = snap ? 0 : p < 0.15 ? p / 0.15 : p < 0.8 ? 1 : 1 - (p - 0.8) / 0.2;
    const h = this.segs[0];
    if (snap && body && h && !this.releasingPlayer && this.mouthAt(body.x, body.y + body.h / 2, body.z)) {
      const [, side] = plateLocal(h, body.x, body.z);
      this.hits.push({ kind: 'bite', points: WORM.bitePoints, x: h.x, z: h.z,
        impulse: wormReleaseImpulse(body, h.hx, h.hz, side, this.host.solidTerrain) });
    }
  }

  /** Where the rearing head hovers to strike at a point: short of it, toward where it rose from, HEIGHT over the sand. */
  private hoverOver(tx: number, tz: number): Point {
    const c = WORM.cobra, f = this.cobraFrom;
    const dx = tx - f.x, dz = tz - f.z, l = Math.hypot(dx, dz) || 1, back = Math.min(c.hover, l);
    const x = tx - dx / l * back, z = tz - dz / l * back;
    return { x, y: this.host.ground(tx, tz) + c.height, z };
  }

  /**
   * The cobra crush: rear (the head rises out of the sand at the end of the crack line), aim (it tracks the player; the marker shows on the ground under the target),
   * crush (the marker locks and the head falls on it, slow at first and fast at the end), recover (it goes back to
   * swimming). The body follows the head through the air as it always does.
   */
  private cobra(dt: number, body: WormBody | null) {
    const c = WORM.cobra, h = this.head;
    const ease = (k: number) => k * k * (3 - 2 * k);
    const track = () => {
      if (body && (!this.host.habitat || (Math.hypot(body.x - this.emerge[0], body.z - this.emerge[1]) <= 70 &&
          this.host.habitat(body.x, body.z)))) this.cobraTarget = [body.x, body.z];
    };
    if (this.state === 'rear' || this.state === 'aim') track();
    const [tx, tz] = this.cobraTarget;
    if (this.state === 'rear') {
      const k = Math.min(1, this.t / c.riseS), hv = this.hoverOver(tx, tz), f = this.cobraFrom;
      this.moveHead(f.x + (hv.x - f.x) * ease(k), f.y + (hv.y - f.y) * ease(k), f.z + (hv.z - f.z) * ease(k));
      if (k >= 1) this.enter('aim');
    } else if (this.state === 'aim') {
      const hv = this.hoverOver(tx, tz), s = Math.min(1, dt * 6);
      this.moveHead(h.x + (hv.x - h.x) * s, h.y + (hv.y - h.y) * s, h.z + (hv.z - h.z) * s);
      this.marker = { x: tx, y: this.host.ground(tx, tz), z: tz, r: c.radius, locked: false };
      if (this.t >= c.aimS) {
        this.marker = { ...this.marker, locked: true };
        this.cobraFrom = { ...this.head };
        this.enter('crush');
      }
    } else if (this.state === 'crush') {
      const k = Math.min(1, this.t / c.strikeS), f = this.cobraFrom, g = this.host.ground(tx, tz);
      const land = { x: tx, y: g + WORM.radius - 3, z: tz };
      // slow at first, fast at the end: the head falls like a blow
      const e = k * k;
      this.moveHead(f.x + (land.x - f.x) * e, f.y + (land.y - f.y) * e, f.z + (land.z - f.z) * e);
      if (k >= 1) {
        this.heading = Math.atan2(tz - f.z, tx - f.x);
        // a tame worm that rises again (an older checkpoint) never strikes its rider
        if (body && !this.tamed && Math.hypot(body.x - tx, body.z - tz) <= c.radius && body.y < g + 4)
          this.hits.push({ kind: 'crush', points: c.points, x: tx, z: tz });
        // The old fixed crater is retained only for old runs. New worlds cut at the falling mouth.
        if (!this.host.excavatesLandmarks && this.host.burrow) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
          if (dx * dx + dz * dz > 9) continue;
          const x = Math.floor(tx) + dx, z = Math.floor(tz) + dz, top = Math.floor(this.host.ground(x + 0.5, z + 0.5)) - 1;
          for (let y = top - 2; y < top; y++) this.host.burrow(x, y, z);
        }
        this.marker = null;
        this.enter('recover');
      }
    } else {
      const k = Math.min(1, this.t / c.recoverS), y = this.swimY(h.x, h.z);
      const [x, z] = this.host.habitat ? this.habitatStep(h, WORM.speed * dt) :
        [h.x + Math.cos(this.heading) * WORM.speed * dt, h.z + Math.sin(this.heading) * WORM.speed * dt];
      this.moveHead(x, h.y + (y - h.y) * Math.min(1, k + dt * 2), z);
      if (k >= 1) this.enter('cruise');
    }
  }

  /**
   * The opening of a surfacing (owner, #648). The whole body waits under the sand behind the end of the crack line.
   * The cobra (always the first of a run): the head rises out of the sand there, rears over the player, aims and
   * crushes, then lowers its head and swims (cruise). The leap (a later one, by wormOpening): the head leaps out toward
   * the player, the body arching behind it, and swims on.
   */
  private startEmerge(body: WormBody | null) {
    const [ex, ez] = this.emerge, [dx, dz] = this.dir;
    this.trail = [];
    for (let s = 0; s <= this.length + WORM.segLen; s += TRAIL_STEP) {
      const x = ex - dx * s, z = ez - dz * s;
      this.trail.push({ x, y: this.underY(x, z), z });
    }
    this.heading = Math.atan2(dz, dx);
    // the bite window of this surfacing, from the worm's seeded stream (the same seed, the same windows)
    this.window = WORM.biteWindowMin + (WORM.biteWindowMax - WORM.biteWindowMin) * this.host.random();
    this.windows.push(this.window);
    this.upFor = 0;
    this.jawT = 0;
    this.marker = null;
    this.struck = false;
    if (this.opening === 'breach') { this.enter('breach'); return; }
    this.cobraFrom = { ...this.head };
    // the player it rose for, or straight ahead along the crack line when there is none
    this.cobraTarget = [ex + dx * WORM.emergeDist, ez + dz * WORM.emergeDist];
    if (body && (!this.host.habitat || (Math.hypot(body.x - ex, body.z - ez) <= 70 && this.host.habitat(body.x, body.z))))
      this.cobraTarget = [body.x, body.z];
    this.marker = null;
    this.enter('rear');
  }

  /** The rider's wish while seated on a tame worm: a world direction (x, z), or null to keep the heading. */
  steer(dx: number, dz: number) {
    this.steerTo = Math.hypot(dx, dz) > 0.2 ? Math.atan2(dz, dx) : null;
  }

  /** Step within the warped desert. When blocked, slide toward the nearest legal heading, not back to the basin. */
  private habitatStep(h: Point, length: number): [number, number] {
    const legal = this.host.habitat!;
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
      const heading = this.heading + turn * Math.PI / 6;
      const x = h.x + Math.cos(heading) * length, z = h.z + Math.sin(heading) * length;
      if (legal(x, z)) {
        this.heading = heading;
        this.heldAtEdge ||= turn !== 0;
        return [x, z];
      }
    }
    this.heldAtEdge = true;
    return [h.x, h.z];
  }

  private swim(dt: number) {
    const h = this.head;
    let want = this.heading;
    if (this.tamed && this.seated) {
      if (this.steerTo !== null) want = this.steerTo;
    } else {
      if (!this.target || Math.hypot(this.target[0] - h.x, this.target[1] - h.z) < 14) {
        const a = this.host.random() * Math.PI * 2, spread = Math.sqrt(this.host.random());
        if (this.host.habitat) {
          const r = 28 + spread * 58;
          const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
          // Fall back to the same direction of travel if the proposed goal is outside the biome.
          this.target = this.host.habitat(x, z) ? [x, z] : [h.x + 30 * Math.cos(this.heading), h.z + 30 * Math.sin(this.heading)];
        } else {
          const r = spread * WORM_STEER_R * 0.6;
          this.target = [this.cx + Math.cos(a) * r, this.cz + Math.sin(a) * r];
        }
      }
      want = Math.atan2(this.target[1] - h.z, this.target[0] - h.x);
    }
    if (!this.host.habitat) want = this.confine(h.x, h.z, want);
    else this.heldAtEdge = false;
    const diff = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
    const turn = this.tamed ? WORM.tameTurn : WORM.turn;
    this.heading += Math.max(-turn * dt, Math.min(turn * dt, diff));
    const speed = this.tamed ? WORM.tameSpeed : WORM.speed;
    let x = h.x + Math.cos(this.heading) * speed * dt, z = h.z + Math.sin(this.heading) * speed * dt;
    // Slide along the warped desert edge (or the circle used by the original isolated worm host).
    if (this.host.habitat) [x, z] = this.habitatStep(h, speed * dt);
    else {
      const r = this.fromCentre(x, z);
      if (r > WORM_STEER_R) { x = this.cx + (x - this.cx) * WORM_STEER_R / r; z = this.cz + (z - this.cz) * WORM_STEER_R / r; }
    }
    // the rider's rise (#648): held a moment at its height, then the head falls back to swimming
    const R = WORM.raise;
    if (!this.seated) this.lift = 0;
    else if (this.liftHold > 0) this.liftHold -= dt;
    else this.lift = Math.max(0, this.lift - R.fallRate * dt);
    const arch = this.host.habitat && !this.tamed ? WORM.cruiseArch.rise * Math.sin(this.upFor * WORM.cruiseArch.rate) : 0;
    const rest = this.swimY(x, z) + this.lift + arch;
    this.archY += (arch - this.archY) * Math.min(1, dt * 2);
    const y = h.y + (rest - h.y) * Math.min(1, dt * (this.lift > 0 && rest > h.y ? R.ease : 2));
    this.moveHead(x, y, z);
  }

  /**
   * The jump and crouch controls on a tame head (owner, #648). A press of jump lifts the head a step (RAISE.step, never
   * past RAISE.cap); jump held for RAISE.dismountHoldS since that press steps off; the crouch steps off at once (both
   * work). Off the head, or on a wild worm, it does nothing here (the jump and the crouch are the rider's own).
   */
  seatJump(dt: number, pressed: boolean, held: boolean, crouch = false): SeatJump {
    if (!this.seated || this.state !== 'cruise') { this.seatHeld = -1; return 'none'; }
    if (crouch) { this.seatHeld = -1; return 'stepOff'; }
    if (pressed) {
      this.seatHeld = 0;
      this.lift = Math.min(WORM.raise.cap, this.lift + WORM.raise.step);
      this.liftHold = WORM.raise.holdS;
      return 'rise';
    }
    if (!held || this.seatHeld < 0) { this.seatHeld = -1; return 'none'; }
    this.seatHeld += dt;
    if (this.seatHeld < WORM.raise.dismountHoldS) return 'none';
    this.seatHeld = -1;
    return 'stepOff';
  }

  /**
   * The steering limit (owner: only inside the desert). Near the edge a heading with an outward part loses it, and
   * past the edge it turns inward, so neither the rider nor the worm's own wandering ever takes it out.
   */
  confine(x: number, z: number, want: number): number {
    const r = this.fromCentre(x, z);
    this.heldAtEdge = false;
    const band = this.tamed ? WORM.tameEdgeBand : WORM.edgeBand;
    if (r < WORM_STEER_R - band || r === 0) return want;
    const ux = (x - this.cx) / r, uz = (z - this.cz) / r;
    let wx = Math.cos(want), wz = Math.sin(want);
    const out = wx * ux + wz * uz;
    if (out <= 0) return want;
    this.heldAtEdge = true;
    // drop the outward part (follow the rim), and lean inward the closer it is to the edge
    const lean = Math.max(0, Math.min(1, (r - (WORM_STEER_R - band)) / band));
    wx -= ux * out * (1 + lean); wz -= uz * out * (1 + lean);
    if (Math.hypot(wx, wz) < 1e-3) { wx = -uz; wz = ux; }
    return Math.atan2(wz, wx);
  }

  private moveHead(x: number, y: number, z: number) {
    if (!this.trail.length) this.trail.push({ x, y, z });
    const head = this.trail[0];
    head.x = x; head.y = y; head.z = z;
    if (this.state !== 'cruise' && this.state !== 'dive') this.archY = 0;
    const arch = head.arch = this.archY;
    // lay fixed points TRAIL_STEP apart behind the head as it moves on
    for (;;) {
      const p = this.trail[1];
      if (!p) { this.trail.push({ x, y, z, arch }); break; }
      const d = Math.hypot(x - p.x, y - p.y, z - p.z);
      if (!(d >= TRAIL_STEP * 2)) break;
      const k = TRAIL_STEP / d;
      this.trail.splice(1, 0, { x: p.x + (x - p.x) * k, y: p.y + (y - p.y) * k, z: p.z + (z - p.z) * k, arch: (p.arch ?? 0) + (arch - (p.arch ?? 0)) * k });
    }
    const keep = Math.ceil((this.length + WORM.segLen * 2) / TRAIL_STEP) + 2;
    if (this.trail.length > keep) this.trail.length = keep;
  }

  /** The point at arc length `s` behind the head along the trail. */
  private along(s: number): Point {
    let left = s;
    for (let i = 0; i + 1 < this.trail.length; i++) {
      const a = this.trail[i], b = this.trail[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (left <= d && d > 0) { const k = left / d; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, arch: (a.arch ?? 0) + ((b.arch ?? 0) - (a.arch ?? 0)) * k }; }
      left -= d;
    }
    return { ...(this.trail[this.trail.length - 1] ?? this.head) };
  }

  /** Places the segments on the trail (called after every step). */
  private layout() {
    // a dead worm's body lies where it fell: its segments are never laid again
    if (this.dead) return;
    this.segs = [];
    if (!this.visible || !this.trail.length) return;
    for (let k = 0; k < WORM.segments; k++) {
      const s = k * WORM.segLen, c = this.along(s), f = this.along(Math.max(0, s - 1)), b = this.along(s + 1);
      let hx = f.x - b.x, hz = f.z - b.z;
      const l = Math.hypot(hx, hz);
      if (l < 1e-6) { hx = Math.cos(this.heading); hz = Math.sin(this.heading); } else { hx /= l; hz /= l; }
      const wave = WORM.waveAmp * Math.sin(WORM.waveRate * this.clock - k * WORM.wavePhase);
      const y = c.y - this.steadied * RIDE.steadyShare * (c.arch ?? 0);
      this.segs.push({ x: c.x, y, z: c.z, hx, hz, top: y + WORM.radius + wave });
    }
  }

  /** The segment whose body holds the point, or -1 (the intentions' test). */
  segmentAt(x: number, y: number, z: number, r = 0): number {
    for (let k = 0; k < this.segs.length; k++) {
      const s = this.segs[k], [u, w] = plateLocal(s, x, z);
      if (Math.abs(u) <= WORM.plate / 2 + r && Math.abs(w) <= WORM.radius + r && y <= s.top + r && y >= s.y - WORM.radius - r) return k;
    }
    return -1;
  }

  carry(b: WormBody, dt = 0): boolean {
    const carried = this.carryBody(b, dt);
    if (carried) this.stood = [b.x, b.y, b.z];
    return carried;
  }

  private carryBody(b: WormBody, dt: number): boolean {
    if (this.stood && Math.hypot(b.x - this.stood[0], b.y - this.stood[1], b.z - this.stood[2]) > RIDE.strayed) {
      this.rider = null;
      this.aloft = null;
    }
    const r = this.rider, s = r ? this.segs[r.seg] : undefined;
    const solid = this.host.solidTerrain;
    if (!r || !s) return !b.onGround && this.carryAloft(b, dt);
    const [x, z] = plateWorld(s, r.u, r.w);
    const y = b.vy <= 0 ? s.top + this.rise : b.y;
    const clear = clearHeight(solid, b, x, y, z, this.skimLimit(b, y, s.top));
    if (clear !== null || this.seated) {
      b.x = x; b.y = clear ?? y; b.z = z;
      this.rise = Math.max(0, b.y - s.top);
      return true;
    }
    const held = spotFrom(this.segs, r.seg, b.x, b.z), top = this.segs[held.seg].top;
    const stay = spotHolds(this.segs, held, WORM.plate / 2, WORM.radius, b.hw)
      ? clearHeight(solid, b, b.x, top + this.rise, b.z, this.skimLimit(b, top + this.rise, top)) : null;
    if (stay !== null) {
      b.y = stay;
      this.rider = held;
      this.rise = Math.max(0, stay - top);
      return true;
    }
    this.rider = null;
    this.drift = null;
    if (this.state === 'cruise' && !this.tamed) this.releaseWithImpulse(b, s.hx, s.hz, r.w);
    return false;
  }

  private carryAloft(b: WormBody, dt: number): boolean {
    const a = this.aloft, s = a ? this.segs[a.seg] : undefined;
    if (!s && !this.drift) return false;
    const [x, z] = a && s ? plateWorld(s, a.u, a.w) : [b.x + this.drift![0] * dt, b.z + this.drift![1] * dt];
    const solid = this.host.solidTerrain;
    if (solid && bodySweepHits(solid, b, x, b.y, z)) {
      this.drift = null;
      this.aloft = null;
      return false;
    }
    b.x = x; b.z = z;
    return true;
  }

  /** A steered, already accepted ground jump can peel off a live plate that is continuously sweeping the player.
   * Never lifts the player itself or alters the mouth attacks. No input means no help, and holding jump cannot repeat it. */
  shoveEscape(b: WormBody, wx: number, wz: number): [number, number] | null {
    const c = this.shoveContact, s = c && this.segs[c.segment];
    if (!c || !s || this.state !== 'cruise' || this.tamed || this.rider ||
        this.clock > c.until || this.clock < this.shoveRecoverAt) return null;
    const [u, w] = plateLocal(s, b.x, b.z);
    if (b.y > s.top || Math.abs(u) > WORM.plate / 2 + b.hw + 0.8 || Math.abs(w) > WORM.radius + b.hw + 0.8) return null;
    const along = wx * s.hx + wz * s.hz, across = -wx * s.hz + wz * s.hx;
    const away = (c.byEnd ? along : across) * c.sign, slide = c.byEnd ? across : along;
    if (away < 0.25 && Math.abs(slide) < 0.25) return null; // still moving straight into the plate (or no input)
    const side = Math.sign(Math.abs(slide) >= 0.25 ? slide : (c.byEnd ? w : u) || 1);
    const vu = c.byEnd ? c.sign * WORM.shoveAhead : side * WORM.shoveSide;
    const vw = c.byEnd ? side * WORM.shoveSide : c.sign * WORM.shoveAhead;
    this.shoveContact = null;
    this.shoveRecoverAt = this.clock + WORM.shoveRepeat;
    return [s.hx * vu - s.hz * vw, s.hz * vu + s.hx * vw];
  }

  private separateBody(b: WormBody, x: number, z: number): boolean {
    const solid = this.host.solidTerrain;
    if (!solid || !horizontalSweepHits(solid, b, x, b.y, z)) { b.x = x; b.z = z; return true; }
    // At a cut lip the player can be a fraction below the floor they were just standing on. Reconcile onto
    // the adjacent floor only, with full headroom and support; this never steps up a block or gives lift.
    const floor = Math.ceil(b.y - 1e-4), lip = floor - b.y;
    if (b.vy > 0 || lip <= 0 || lip > WORM.shoveSkin ||
        horizontalSweepHits(solid, b, x, floor, z) || !boxHits(solid, x, floor - 0.02, z, b.hw, b.h)) return false;
    b.x = x; b.y = floor; b.z = z; b.vy = 0; b.onGround = true;
    return true;
  }

  /**
   * After the body moved: does it stand on the back? Lands it on the highest plate under its feet, stops it against
   * a plate that rises above its step (the jump from segment to segment), and keeps a seated rider in place unless it
   * steps off. `stepOff`: the seated rider held jump or crouched (seatJump said 'stepOff'). Returns what changed.
   */
  support(b: WormBody, stepOff: boolean): RideEvent {
    const event = this.supportBody(b, stepOff);
    this.stood = this.rider || this.aloft ? [b.x, b.y, b.z] : null;
    return event;
  }

  private landsFromAbove(b: WormBody): boolean {
    return b.vy <= 0 && this.solid && this.segs.some((s, k) => {
      const above = this.before[k], [u, w] = plateLocal(s, b.x, b.z);
      return !!above && Math.abs(u) <= WORM.plate / 2 + b.hw && Math.abs(w) <= WORM.radius &&
        this.feetBefore >= above.top - WORM.over && b.y <= s.top + WORM.over && s.top > this.host.ground(b.x, b.z);
    });
  }

  private supportBody(b: WormBody, stepOff: boolean): RideEvent {
    if (this.releasingPlayer) {
      if (!this.landsFromAbove(b)) return 'none';
      this.endPlayerRelease();
    }
    if (this.seated && stepOff) return this.dismountTo(b);
    if (!this.solid) {
      this.shoveContact = null;
      this.rider = null;
      this.aloft = null;
      return this.leftTame(b);
    }
    if (this.state !== 'dive') this.letGo = false;
    if (this.letGo) return this.leftTame(b);
    if (this.rider && this.segs[this.rider.seg]) return this.ride(b, this.rider);
    if (this.aloft && this.segs[this.aloft.seg]) {
      const event = this.hover(b, this.aloft);
      if (event) return event;
    }
    let best = -1, bestTop = -Infinity, pushed = false;
    for (let k = 0; k < this.segs.length; k++) {
      const s = this.segs[k], [u, w] = plateLocal(s, b.x, b.z);
      if (Math.abs(u) > WORM.plate / 2 + b.hw || Math.abs(w) > WORM.radius + b.hw) continue;
      // a plate sunk under the sand is neither a floor nor a wall: the sand is
      if (s.top < this.host.ground(b.x, b.z) + (this.state === 'dive' ? WORM.land : -RIDE.sunk)) continue;
      const gap = s.top - b.y;
      const above = this.before[k];
      const caught = b.vy <= 0 && !!above && this.feetBefore >= above.top - WORM.land;
      if (gap > WORM.land && !caught) {
        // a plate higher than a step: a wall at its end (the body is pushed back out along the spine)
        if (!pushed && b.y + b.h > s.y - WORM.radius && b.y < s.top) {
          pushed = true;
          // out by the shorter way: the plate's end (along the spine) or its flank (across it)
          const endIn = WORM.plate / 2 + b.hw - Math.abs(u), sideIn = WORM.radius + b.hw - Math.abs(w);
          // Only the nose and tail have exposed ends. Internal ends are seams, never a free exit.
          const outerEnd = (k === 0 && u > 0) || (k === this.segs.length - 1 && u < 0);
          const byEnd = endIn <= sideIn && (!this.host.excavatesLandmarks || outerEnd);
          const su = Math.sign(u || 1), sw = Math.sign(w || 1);
          const [x, z] = byEnd ? plateWorld(s, (WORM.plate / 2 + b.hw + 1e-3) * su, w) : plateWorld(s, u, (WORM.radius + b.hw + 1e-3) * sw);
          const ax = byEnd ? s.hx : -s.hz, az = byEnd ? s.hz : s.hx, sg = byEnd ? su : sw;
          const liveShove = (!!this.host.solidTerrain || this.host.excavatesLandmarks) && !this.tamed && this.visible;
          if (liveShove) {
            if (!this.separateBody(b, x, z)) {
              if (this.state === 'cruise') { this.rescueBlockedPlayer(b, s.hx, s.hz, sw); return 'none'; }
              continue;
            }
          } else { b.x = x; b.z = z; }
          if (liveShove && this.host.excavatesLandmarks && this.state === 'cruise') {
            const [vx, vz] = this.segVel[k] ?? [0, 0];
            // Walking into the trailing side of a plate is ordinary collision, not being swept in front of it.
            if ((vx * ax + vz * az) * sg > 0.4) this.shoveContact = { segment: k, byEnd, sign: sg, until: this.clock + WORM.shoveGrace };
          }
          const v = b.vx * ax + b.vz * az;
          if (v * sg < 0) { b.vx -= ax * v; b.vz -= az * v; }
        }
        continue;
      }
      if (gap >= -WORM.over - (b.vy <= 0 ? Math.max(0, -b.vy) * 0.05 : 0) && b.vy <= 0 && s.top > bestTop) { best = k; bestTop = s.top; }
    }
    if (!pushed && best < 0 && this.host.excavatesLandmarks) {
      for (let k = 1; k < this.segs.length; k++) {
        const a = this.segs[k - 1], e = this.segs[k], dx = e.x - a.x, dz = e.z - a.z, len2 = dx * dx + dz * dz;
        if (len2 < .001) continue;
        const t = ((b.x - a.x) * dx + (b.z - a.z) * dz) / len2;
        if (t <= 0 || t >= 1) continue;
        const len = Math.sqrt(len2), nx = -dz / len, nz = dx / len, mx = a.x + dx*t, mz = a.z + dz*t;
        const side = (b.x-mx)*nx + (b.z-mz)*nz, top = a.top + (e.top-a.top)*t;
        if (Math.abs(side) > WORM.radius+b.hw || top < this.host.ground(b.x,b.z)-.1 ||
            b.y+b.h < a.y+(e.y-a.y)*t-WORM.radius || b.y > top+WORM.over) continue;
        if (top - b.y > WORM.land) {
          const out = (Math.sign(side)||1) * (WORM.radius+b.hw+.001);
          if (!this.separateBody(b, mx+nx*out, mz+nz*out)) {
            this.rescueBlockedPlayer(b, a.hx, a.hz, side);
            if (this.releasingPlayer) return 'none';
          }
        } else if (b.vy <= 0) { best = t < .5 ? k-1 : k; bestTop = top; }
        break;
      }
    }
    if (best < 0) {
      if (b.onGround) this.drift = null;
      return this.leftTame(b);
    }
    const [u, w] = plateLocal(this.segs[best], b.x, b.z);
    if (!this.settle(b, { seg: best, u, w }, Math.max(0, b.y - this.segs[best].top))) return this.leftTame(b);
    return 'mounted';
  }

  private skimLimit(b: WormBody, y: number, top: number): number {
    return Math.max(y, Math.min(top + RIDE.skim, b.y + RIDE.stepUp));
  }

  private settle(b: WormBody, at: Rider, rise: number): boolean {
    const top = this.segs[at.seg].top;
    const y = clearHeight(this.host.solidTerrain, b, b.x, top + rise, b.z, this.skimLimit(b, top + rise, top));
    if (y === null && !(this.tamed && at.seg === 0)) {
      this.rider = null;
      this.aloft = null;
      return false;
    }
    this.drift = null;
    this.aloft = null;
    this.shoveContact = null;
    b.y = y ?? top + rise; b.vy = 0; b.onGround = true;
    this.rise = Math.max(0, b.y - top);
    this.rider = at;
    if (this.tamed) this.rodeTame = true;
    return true;
  }

  private ride(b: WormBody, was: Rider): RideEvent {
    if (b.vy > 0) {
      const top = this.segs[was.seg].top, before = this.before[was.seg]?.top ?? top;
      if (this.stepDt > 0) b.vy += Math.max(0, Math.min(RIDE.launch, (top - before) / this.stepDt));
      return this.leap(b, was);
    }
    if (this.seated) {
      const s = this.segs[0], [x, z] = plateWorld(s, was.u, was.w);
      if (Math.hypot(b.x - x, b.z - z) > RIDE.strayed) return this.leap(b, was);
      b.x = x; b.z = z;
      this.settle(b, was, easeRise(this.rise, rampOver(this.segs, was, WORM.plate / 2, b.hw), this.stepDt));
      return 'none';
    }
    const free = spotFrom(this.segs, was.seg, b.x, b.z);
    if (!spotHolds(this.segs, free, WORM.plate / 2, WORM.radius, b.hw)) return this.leap(b, was);
    const at = heldByStep(this.segs, free, WORM.plate / 2, b.hw), s = this.segs[at.seg];
    if (at !== free) {
      const ahead = Math.sign(at.u), v = (b.vx * s.hx + b.vz * s.hz) * ahead;
      if (v > 0) { b.vx -= s.hx * v * ahead; b.vz -= s.hz * v * ahead; }
      [b.x, b.z] = plateWorld(s, at.u, at.w);
    }
    if ((this.state === 'dive' || this.dead) && s.top < this.host.ground(b.x, b.z) - RIDE.sunk) {
      this.rider = null;
      this.letGo = true;
      return this.leftTame(b);
    }
    const stands = Math.max(0, this.segs[was.seg].top + this.rise - s.top);
    const rise = easeRise(stands, rampOver(this.segs, at, WORM.plate / 2, b.hw), this.stepDt);
    return this.settle(b, at, rise) ? 'none' : this.leftTame(b);
  }

  private leap(b: WormBody, from: Rider): RideEvent {
    this.rider = null;
    this.aloft = from;
    this.hover(b, from);
    return 'none';
  }

  private hover(b: WormBody, from: Rider): RideEvent | null {
    const free = spotFrom(this.segs, from.seg, b.x, b.z), top = this.segs[free.seg].top;
    const over = spotHolds(this.segs, free, WORM.plate / 2, WORM.radius, b.hw);
    if (b.onGround || !over || b.y > top + RIDE.aloft || top < this.host.ground(b.x, b.z) - RIDE.sunk) {
      this.aloft = null;
      const s = this.segs[from.seg], p = this.before[from.seg];
      if (b.onGround || !p || !(this.stepDt > 0)) return null;
      const [x, z] = plateWorld(s, from.u, from.w), [px, pz] = plateWorld(p, from.u, from.w);
      this.drift = [(x - px) / this.stepDt, (z - pz) / this.stepDt];
      return null;
    }
    const at = heldByStep(this.segs, free, WORM.plate / 2, b.hw), s = this.segs[at.seg];
    if (at !== free && b.y < s.top + RIDE.climb) [b.x, b.z] = plateWorld(s, at.u, at.w);
    this.aloft = at;
    const deck = s.top + rampOver(this.segs, at, WORM.plate / 2, b.hw);
    if (b.y > deck + WORM.over) return 'none';
    if (b.vy > 0) { b.y = Math.max(b.y, deck); return 'none'; }
    if (this.settle(b, at, deck - s.top)) return 'none';
    return null;
  }

  /** The body left the back: the dismount when the worm was tame and carried it, and the body stands on the ground. */
  private leftTame(b: WormBody): RideEvent {
    if (!this.rodeTame || this.rewarded || !b.onGround) return 'none';
    const solid = this.host.solidTerrain;
    if (solid && !dismountSupported(solid, this.dismountBlocked(solid), { ...b, h: Math.max(b.h, STAND_H) })) return 'none';
    return this.reward();
  }

  private reward(): RideEvent {
    this.rewarded = true;
    this.rodeTame = false;
    this.rider = null;
    this.aloft = null;
    if (this.state === 'cruise') this.enter('dive');
    return 'dismounted';
  }

  /** A seated rider jumps off: set down beside the head on the sand, like stepping off a mount. */
  private dismountTo(b: WormBody): RideEvent {
    const s = this.segs[0];
    const side = (this.rider?.w ?? 0) >= 0 ? 1 : -1;
    const target = this.dismountSpot(b, s, side);
    if (!target) return 'none';
    [b.x, b.y, b.z] = target;
    b.vx = b.vy = b.vz = 0; b.onGround = true;
    this.rider = null;
    return this.rodeTame ? this.reward() : 'none';
  }

  private dismountBlocked(solid: NonNullable<WormHost['solidTerrain']>): NonNullable<WormHost['solidTerrain']> {
    return (x, y, z) => solid(x, y, z) || !!this.host.dismountHazard?.(x, y, z);
  }

  private dismountSpot(b: WormBody, s: WormSegment, side: number): [number, number, number] | null {
    const solid = this.host.solidTerrain;
    const preferred = WORM.radius + 3;
    if (!solid) {
      const [x, z] = plateWorld(s, 0, side * preferred);
      return [x, this.host.ground(x, z), z];
    }
    const standing = { ...b, h: Math.max(b.h, STAND_H) }, blocked = this.dismountBlocked(solid);
    for (const distance of [preferred, WORM.radius + 1, WORM.radius + 5]) {
      for (const angle of [2, -2, 1, -1, 3, -3, 0, 4]) {
        const a = angle * Math.PI / 4;
        const [x, z] = plateWorld(s, Math.cos(a) * distance, Math.sin(a) * side * distance);
        const y = dismountHeight(solid, blocked, standing, x, z, 18);
        if (y === null) continue;
        if (this.segs.some(p => {
          const [u, w] = plateLocal(p, x, z);
          return Math.abs(u) <= WORM.plate / 2 + b.hw && Math.abs(w) <= WORM.radius + b.hw &&
            y < p.top && y + standing.h > p.y - WORM.radius;
        })) continue;
        return [x, y, z];
      }
    }
    return null;
  }

  /**
   * An intention touches the worm. Returns true when it met the body (it ends there). Only a positive one on the head,
   * from a rider standing on the head, counts; a negative one does nothing at all. Returns 'calm' for a counted hit and
   * 'tame' for the hit that tames it.
   */
  /** Whether the point is in the worm's mouth: just behind and in front of the head's front face, inside its rim. */
  mouthAt(x: number, y: number, z: number): boolean {
    const s = this.segs[0];
    if (!this.visible || !s) return false;
    const [u, w] = plateLocal(s, x, z), face = WORM.plate / 2, mid = s.top - WORM.radius, rim = WORM.radius - WORM.mouthInset;
    return u >= face - WORM.mouthDepth && u <= face + WORM.mouthDepth && Math.abs(w) <= rim && Math.abs(y - mid) <= rim;
  }

  /** Explosions that entered its mouth this run (MOUTH_BLASTS kill it). */
  mouthBlasts = 0;

  /**
   * An explosive at a point (the owner's rule, 2026-11-29: any explosion counts, a bomb, a missile or an explosive crate,
   * it does not matter which): an explosion in its mouth counts once, while the worm is out of the sand (the caller
   * checks `visible`); the count is kept for the run, and the MOUTH_BLASTS-th kills it. Anywhere else on the body an
   * explosive does nothing to it and is not counted. The caller spends the explosive on any answer but 'miss'.
   */
  explosive(x: number, y: number, z: number): ExplosiveHit {
    if (!this.solid) return 'miss';
    if (this.dead) return this.segmentAt(x, y, z, 0.3) >= 0 ? 'body' : 'miss';
    // one way per run: a worm that gave its dismount is leaving, and its mouth no longer counts
    if (!this.tamed && !this.rewarded && this.mouthAt(x, y, z)) {
      this.mouthBlasts++;
      if (this.mouthBlasts < WORM.mouthBlasts) return 'swallowed';
      this.kill();
      return 'killed';
    }
    return this.segmentAt(x, y, z, 0.3) >= 0 ? 'body' : 'miss';
  }

  get dead(): boolean { return this.state === 'dead'; }

  /** Whether a body is there to meet: the living worm out of the sand, or its corpse (owner: the corpse stays). */
  get solid(): boolean { return this.visible || this.dead; }

  /**
   * The worm dies: its huge body lies down in the sand where it fell and stays there until the next ambush, still, harmless and
   * solid (it can be stood on). Each segment settles to its swimming height with no wave, half sunk in the sand.
   */
  private kill() {
    this.rider = null;
    this.aloft = null;
    this.rodeTame = false;
    this.enter('dead');
    this.returnRemaining = this.returnDelay();
    this.segs = this.segs.map(s => {
      const y = this.swimY(s.x, s.z) - 1;
      return { ...s, y, top: y + WORM.radius };
    });
  }

  /**
   * Where the kill's practice lies (owner: on a pedestal near the worm's mouth): on the ground, PEDESTAL_GAP blocks in
   * front of the dead head's face, so it is clear of the body. Null while the worm lives.
   */
  pedestalSpot(): { x: number; y: number; z: number } | null {
    const s = this.segs[0];
    if (!this.dead || !s) return null;
    const d = WORM.plate / 2 + WORM.pedestalGap;
    const x = Math.floor(s.x + s.hx * d), z = Math.floor(s.z + s.hz * d);
    return { x, y: this.host.ground(x + 0.5, z + 0.5), z };
  }

  intention(x: number, y: number, z: number, positive: boolean, damage = 1): 'miss' | 'nothing' | 'calm' | 'tame' {
    if (!this.solid) return 'miss';
    if (this.dead) return this.segmentAt(x, y, z, 0.3) >= 0 ? 'nothing' : 'miss';
    const k = this.segmentAt(x, y, z, 0.3);
    if (k < 0) return 'miss';
    // "From above" (owner, #648): a shot counts only from a rider standing on the head, so it always leaves the
    // rider's eye above the head's top. The intentions' contact callback carries no direction, so a curving shot
    // (homing, a boomerang) that enters the head's flank still counts: it was cast from above. The beam, which has a
    // path, is checked for its direction in `breath`.
    if (!positive || k !== 0 || this.rider?.seg !== 0 || this.tamed) return 'nothing';
    this.warmth = Math.min(WORM.tamePower, this.warmth + (Number.isFinite(damage) ? Math.max(0, damage) : 0));
    this.calmAt = this.clock;
    if (this.warmth >= WORM.tamePower) { this.tamed = true; return 'tame'; }
    return 'calm';
  }

  /**
   * Remember Breathing's beam along its path (owner, #648): it reaches the worm, but counts only where it meets the
   * head from above, the breath leaving above the head's top and going down into it. Anywhere else it is spent on the
   * body like any intention (it does nothing). Walks the path to the first point inside the body and answers there
   * as `intention` does (the same rules: positive, on the head, from a rider on the head). Null when it misses.
   */
  breath(points: readonly { x: number; y: number; z: number }[], positive: boolean, damage: number):
    { answer: 'nothing' | 'calm' | 'tame'; x: number; y: number; z: number } | null {
    if (!this.solid || points.length < 2) return null;
    const head = this.segs[0], from = points[0];
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[i], b = points[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      const n = Math.max(1, Math.ceil(len / 0.25));
      for (let j = 0; j <= n; j++) {
        const x = a.x + (b.x - a.x) * j / n, y = a.y + (b.y - a.y) * j / n, z = a.z + (b.z - a.z) * j / n;
        const k = this.segmentAt(x, y, z, 0.3);
        if (k < 0) continue;
        const above = k === 0 && !!head && from.y >= head.top && b.y < a.y;
        const answer = above ? this.intention(x, y, z, positive, damage) : 'nothing';
        return { answer: answer === 'miss' ? 'nothing' : answer, x, y, z };
      }
    }
    return null;
  }
}
