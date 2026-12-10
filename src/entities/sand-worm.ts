// The great worm of the deep desert (issue #354, docs/design/built/levels/worm-desert/WORM.md). One creature, not a
// projection: no intention hurts it; it is calmed by good ones, or killed only by three explosions in its mouth (a bomb,
// a missile or an explosive crate, whichever), counted across the run. Pure rules, no Game and no THREE, so the tests
// drive it.
//
// The worm is a chain of box segments that follow the head's trail (follow the leader). It swims through the sand
// as a drawn body: it never writes a block while it moves, so the mesher never sees it. The only blocks it touches are
// the crack line it breaks before it leaps (CRACK_CELLS cells, one at a time).
//
//   hidden ── the player stands in the basin ──▶ telegraph (the ground cracks in a line toward the leap point)
//   telegraph ──▶ breach (the head leaps out of the sand toward the player, the body arches behind it)
//   breach ──▶ cruise (the back swims over the sand: a platform the width of the body)
//   cruise ──▶ dive (no rider for CRUISE_S, or after the reward) ──▶ hidden, or gone once it has given its gift
//   breach, cruise or dive ──▶ dead (the third explosion in its mouth): its corpse lies in the sand until a replacement approaches
//
// Riding: while the body touches the back it is carried with it. Positive intentions that hit the head, fired while
// the rider stands on the head, calm it; at TAME_POWER it is tame and the rider steers it from the head, inside the
// basin only. Negative intentions do nothing at all. Stepping off a tame worm onto the ground is the dismount.

import { boxHits, horizontalSweepHits } from '../physics/voxel-collide';
import { WORM_STEER_R } from '../world/worm-desert';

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
  /** Swimming speed, untamed and tame (blocks a second), and the turn rate (radians a second). */
  speed: 6, tameSpeed: 8, turn: 0.12,
  /** A tame worm turns quickly (owner: full speed in any direction inside the desert), radians a second. */
  tameTurn: 1.5,
  /** Blocks inside the wall where a heading starts to lose its outward part: wide when wild, narrow when tame. */
  edgeBand: 30, tameEdgeBand: 6,
  /** The telegraph: seconds, cracked cells, blocks between two cracks, how far from the player the leap starts. */
  telegraphS: 4.5, crackCells: 12, crackStep: 2, emergeDist: 24,
  /** The leap: seconds, how far it carries the head, blocks of arch over the sand. */
  breachS: 2.6, breachLen: 44, breachPeak: 18,
  /**
   * The appearance (owner): seconds the player stays in the desert before the worm's ambush begins, counted while they
   * are in it and reset when they leave; the first appearance of a run waits a few seconds longer.
   */
  firstWaitS: 35, waitS: 30,
  /** The bite window (owner): after it surfaces the worm swims in bite mode for a seeded 25 to 45 s, then sinks. */
  biteWindowMin: 25, biteWindowMax: 45,
  /** The jaws: seconds between two bites at the start of the window, and at its end (it bites faster as it runs). */
  biteSlowS: 1.5, biteFastS: 1.0,
  /** Damage points of a bite that catches the player (one full heart) and the bite's push (horizontal, up). */
  bitePoints: 8, bitePush: [9, 5],
  /**
   * The cobra crush (owner, corrected: not easy to dodge): after COBRA_AT s up, once a surfacing, the worm rears its
   * head HEIGHT blocks over the sand and tracks the player; a marker shows where the head will fall for AIM_S, then it
   * locks and the head strikes in STRIKE_S, which is just enough to leave a RADIUS-wide zone at a walk (6 / 4.6 = 1.3 s).
   * Non-lethal: it takes three hearts, never the last half heart.
   */
  cobra: { at: 12, range: 36, height: 22, hover: 10, riseS: 1, aimS: 0.9, strikeS: 1.4, recoverS: 1, radius: 6, points: 24 },
  /** Dive speed (blocks a second down). */
  diveRate: 3,
  /** Effective positive intention power needed to calm it (owner: 1000). */
  tamePower: 1000,
  /** Explosions in its mouth that kill it, counted across the run (owner: at least three; one or two do not). */
  mouthBlasts: 3,
  /** Burrowing (owner): the head breaks this many cells of sand under the surface of each column it crosses, and the sand
   *  above falls into the hole; blocks of travel between slices. A sub-voxel interval avoids uncut ribs across a moving trench. */
  burrowDepth: 6, burrowStep: 0.5, legacyBurrowStep: 1,
  /** Blocks between the dead head's face and the pedestal of the kill's practice. */
  pedestalGap: 3,
  /** The mouth: how far it reaches behind and in front of the head's front face (blocks), and its inset from the edge. */
  mouthDepth: 1.5, mouthInset: 1,
  /** Half hearts the leaping head takes from a body it meets (a warning blow, never a kill from full health). */
  strike: 2,
  /** The push of the leap's strike (horizontal, up): unchanged since the leap was built. */
  strikePush: [12, 7],
  /** How far a step may be from the back's top and still land on it (blocks), and the band over it that still counts. */
  land: 0.6, over: 0.05,
  /** A missed frame of ground contact does not lose the escape opportunity. The normal jump supplies all the lift. */
  shoveGrace: 0.18, shoveRepeat: 0.75, shoveSide: 10, shoveAhead: 7, shoveSkin: 0.10,
} as const;

/**
 * Riding is new verbs on existing controls (sotano-controls §2.1: a new meaning in context, never a new button), as a
 * Minecraft mount: climb on by landing on the back; walk and jump along it; cast good intentions (switch polarity if
 * needed) from the head; once it is tame, move steers it and jump steps off. Every one is mapped on keyboard and mouse,
 * gamepad and touch (tests/sand-worm.test.ts reads them in BINDINGS).
 */
export const RIDE_CONTROLS = { climb: ['move', 'jump'], calm: ['cast', 'polarity'], steer: ['move', 'look'], dismount: ['jump'] } as const;

export type WormState = 'hidden' | 'telegraph' | 'breach' | 'cruise' | 'rear' | 'aim' | 'crush' | 'recover' | 'dive' | 'gone' | 'dead';

/** The crush never kills (owner): it takes its points, but always leaves the last one. */
export function crushDamage(hp: number, points: number = WORM.cobra.points): number {
  return Math.max(0, Math.min(points, hp - 1));
}

/** A blow the worm dealt this step, for the game to apply: the leap's strike is still `update`'s return value. */
export interface WormHit { kind: 'bite' | 'crush'; points: number; x: number; z: number }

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
  guardianRipple?(x: number, y: number, z: number): void;
  isSand?(x: number, y: number, z: number): boolean;
  /** A worm separating from a non-rider may not sweep a standing body through terrain. */
  solidTerrain?(x: number, y: number, z: number): boolean;
  burrow?(x: number, y: number, z: number): void;
  /** The ambush begins: the ground trembles before the first crack (the game plays the tremor). */
  rumble?(): void;
}

/** What one step of the rider check found. */
export type RideEvent = 'none' | 'mounted' | 'dismounted';

interface Rider { seg: number; u: number; w: number }
interface Point { x: number; y: number; z: number }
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
  /** Effective positive intention power received by the head from its rider. */
  warmth = 0;
  tamed = false;
  /** The tame worm has carried its rider: stepping off now is the dismount. */
  private rodeTame = false;
  /** The dismount was paid: the worm leaves for good this run. */
  rewarded = false;
  rider: Rider | null = null;
  /** Seconds the player has stayed in the desert toward the next appearance (reset when they leave, and after each). */
  walked = 0;
  private sanctuary = false;
  private returnRemaining: number | undefined;
  private previousFeet: [number, number] | null = null;
  private rippleAt = 0;
  /** Appearances so far this run: the first waits FIRST_WAIT_S, the later ones WAIT_S. */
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
  private cobraDone = false;
  private cobraFrom: Point = { x: 0, y: 0, z: 0 };
  private cobraTarget: [number, number] = [0, 0];
  /** The trail: the head first, then points TRAIL_STEP apart. */
  private trail: Point[] = [];
  private heading = 0;
  private target: [number, number] | null = null;
  private steerTo: number | null = null;
  /** The crack line: cells in breaking order (the last one is the leap point), and the leap's direction. */
  crackLine: [number, number][] = [];
  cracked = 0;
  emerge: [number, number] = [0, 0];
  dir: [number, number] = [0, 1];
  private struck = false;
  private segs: WormSegment[] = [];
  /** Which way the body last met the edge of the basin: steering pressed outward against it (toasts, tests). */
  heldAtEdge = false;

  constructor(private readonly host: WormHost, readonly cx: number, readonly cz: number) {}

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
    this.warmth = Math.min(Math.max(0, s.warmth), s.tamed ? WORM.tamePower : WORM.tamePower - Number.EPSILON * WORM.tamePower); this.tamed = s.tamed; this.rodeTame = s.rodeTame; this.rewarded = s.rewarded;
    this.previousFeet = null;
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
  get waitNeeded(): number { return this.appearances === 0 ? WORM.firstWaitS : WORM.waitS; }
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
   * One step. `body` is the player's (null when the player is not in this world); `inDesert`: its feet stand in the
   * basin. Returns whether the head met the body during the leap this step (the game deals the blow).
   */
  /** Each plate's velocity on the ground (blocks a second), measured each step: what a body that jumps off it keeps. */
  private segVel: [number, number][] = [];
  /** The motion a body that jumped off the back keeps in the air (null once it lands). */
  private drift: [number, number] | null = null;
  private shoveContact: ShoveContact | null = null;
  private shoveRecoverAt = 0;

  private returnDelay(): number { return 120 + 60 * (this.host.returnDraw?.(this.appearances) ?? this.host.random()); }

  update(dt: number, body: WormBody | null, inDesert: boolean, walkingInput = true): boolean {
    this.clock += dt;
    this.t += dt;
    this.hits = [];
    let hit = false;
    if (this.state !== 'cruise') this.jaw = 1;
    const foot = inDesert && body?.onGround && !this.rider ?
      this.host.footing?.(Math.floor(body.x), Math.floor(body.y - .005), Math.floor(body.z)) : undefined;
    if (foot === 'diamond') this.sanctuary = true;
    if (foot === 'sand') this.sanctuary = false;
    const distance = this.previousFeet && body ? Math.hypot(body.x - this.previousFeet[0], body.z - this.previousFeet[1]) : 0;
    this.previousFeet = body ? [body.x, body.z] : null;
    switch (this.state) {
      case 'dead':
        if (this.returnRemaining !== undefined && foot === 'sand' && walkingInput && distance > .0001 && distance < Math.max(1, dt * 30)) {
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
        // the appearance: the player's time in the desert, reset when they leave it
        if (!this.sanctuary && body && inDesert) this.walked += dt; else this.walked = 0;
        if (!this.sanctuary && !this.rewarded && body && inDesert && body.onGround && this.walked >= this.waitNeeded) this.startTelegraph(body);
        break;
      case 'telegraph': {
        const due = Math.min(this.crackLine.length, Math.floor(this.t / (WORM.telegraphS * 0.85) * this.crackLine.length));
        while (this.cracked < due) { const [x, z] = this.crackLine[this.cracked]; this.host.crack(x, z, this.cracked); this.cracked++; }
        if (this.t >= WORM.telegraphS) this.startBreach();
        break;
      }
      case 'breach': {
        const k = Math.min(1, this.t / WORM.breachS);
        const x = this.emerge[0] + this.dir[0] * WORM.breachLen * k, z = this.emerge[1] + this.dir[1] * WORM.breachLen * k;
        const y = this.underY(x, z) + (this.swimY(x, z) - this.underY(x, z)) * k + WORM.breachPeak * Math.sin(Math.PI * k);
        this.moveHead(x, y, z);
        // A v52 tame worm can re-emerge after Continue, but its old leap must not strike its rider again.
        if (!this.sanctuary && body && !this.struck && !this.rider && !(this.host.excavatesLandmarks && this.tamed)) {
          const h = this.head, d = Math.hypot(body.x - h.x, body.y + body.h / 2 - h.y, body.z - h.z);
          if (d < WORM.radius + 1) { this.struck = true; hit = true; }
        }
        if (k >= 1) this.enter('cruise');
        break;
      }
      case 'cruise': {
        this.swim(dt);
        this.upFor += dt;
        if (!this.tamed && !this.sanctuary) this.bite(dt, body);
        const c = WORM.cobra;
        if (!this.sanctuary && !this.tamed && !this.rider && !this.cobraDone && this.upFor >= c.at && this.upFor < this.window - 4 && body && inDesert && body.onGround
          && Math.hypot(body.x - this.head.x, body.z - this.head.z) <= c.range) this.startCobra(body);
        // the bite window closes: it sinks, rider or not, and the ambush starts again (a tame worm never sinks this way)
        else if (this.rewarded || (!this.tamed && (this.upFor >= this.window))) this.sink();
        break;
      }
      case 'rear': case 'aim': case 'crush': case 'recover':
        this.upFor += dt;
        this.cobra(dt, this.sanctuary ? null : body);
        break;
      case 'dive': {
        const h = this.head, speed = this.tamed ? WORM.tameSpeed : WORM.speed;
        const x = h.x + Math.cos(this.heading) * speed * dt, z = h.z + Math.sin(this.heading) * speed * dt;
        this.moveHead(x, Math.max(this.underY(x, z) - this.length, h.y - WORM.diveRate * dt * 3), z);
        const tail = this.segs[this.segs.length - 1];
        if (tail && tail.top < this.host.ground(tail.x, tail.z) - 2) {
          this.rider = null;
          this.enter(this.rewarded ? 'gone' : 'hidden');
          this.walked = 0;
        }
        break;
      }
      default: break;
    }
    const before = this.segs;
    this.layout();
    if (this.visible && (this.host.excavatesLandmarks || this.state === 'cruise' || this.state === 'dive')) this.burrow();
    // each plate's own motion over the ground (a curving body moves each plate its own way)
    this.segVel = this.segs.map((s, k) => {
      const p = before[k];
      return p && dt > 0 && this.visible ? [(s.x - p.x) / dt, (s.z - p.z) / dt] as [number, number] : [0, 0] as [number, number];
    });
    return hit;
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

  private startTelegraph(body: WormBody) {
    let a = this.host.random() * Math.PI * 2;
    let dx = Math.cos(a), dz = Math.sin(a);
    // the leap point and the whole leap stay in the basin: else the worm leaps from the centre's side
    const ex = body.x - dx * WORM.emergeDist, ez = body.z - dz * WORM.emergeDist;
    const line = WORM.crackCells * WORM.crackStep;
    const far = (px: number, pz: number) => this.fromCentre(px, pz) > WORM_STEER_R;
    if (far(ex, ez) || far(ex - dx * line, ez - dz * line) || far(body.x + dx * (WORM.breachLen - WORM.emergeDist), body.z + dz * (WORM.breachLen - WORM.emergeDist))) {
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
    this.struck = false;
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
    if (snap && body && this.mouthAt(body.x, body.y + body.h / 2, body.z)) {
      const h = this.segs[0];
      this.hits.push({ kind: 'bite', points: WORM.bitePoints, x: h?.x ?? body.x, z: h?.z ?? body.z });
    }
  }

  /** Where the rearing head hovers to strike at a point: short of it, toward where it rose from, HEIGHT over the sand. */
  private hoverOver(tx: number, tz: number): Point {
    const c = WORM.cobra, f = this.cobraFrom;
    const dx = tx - f.x, dz = tz - f.z, l = Math.hypot(dx, dz) || 1, back = Math.min(c.hover, l);
    const x = tx - dx / l * back, z = tz - dz / l * back;
    return { x, y: this.host.ground(tx, tz) + c.height, z };
  }

  private startCobra(body: WormBody) {
    this.cobraDone = true;
    this.cobraFrom = { ...this.head };
    this.cobraTarget = [body.x, body.z];
    this.marker = null;
    this.enter('rear');
  }

  /**
   * The cobra crush: rear (the head rises), aim (it tracks the player; the marker shows on the ground under the target),
   * crush (the marker locks and the head falls on it, slow at first and fast at the end), recover (it goes back to
   * swimming). The body follows the head through the air as it always does.
   */
  private cobra(dt: number, body: WormBody | null) {
    const c = WORM.cobra, h = this.head;
    const ease = (k: number) => k * k * (3 - 2 * k);
    const track = () => { if (body) this.cobraTarget = [body.x, body.z]; };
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
        if (body && Math.hypot(body.x - tx, body.z - tz) <= c.radius && body.y < g + 4)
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
      this.moveHead(h.x + Math.cos(this.heading) * WORM.speed * dt, h.y + (y - h.y) * Math.min(1, k + dt * 2), h.z + Math.sin(this.heading) * WORM.speed * dt);
      if (k >= 1) this.enter('cruise');
    }
  }

  private startBreach() {
    const [ex, ez] = this.emerge, [dx, dz] = this.dir;
    // the whole body waits under the sand behind the leap point, along the crack line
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
    this.cobraDone = false;
    this.enter('breach');
  }

  /** The rider's wish while seated on a tame worm: a world direction (x, z), or null to keep the heading. */
  steer(dx: number, dz: number) {
    this.steerTo = Math.hypot(dx, dz) > 0.2 ? Math.atan2(dz, dx) : null;
  }

  private swim(dt: number) {
    const h = this.head;
    let want = this.heading;
    if (this.tamed && this.seated) {
      if (this.steerTo !== null) want = this.steerTo;
    } else {
      if (!this.target || Math.hypot(this.target[0] - h.x, this.target[1] - h.z) < 14) {
        const a = this.host.random() * Math.PI * 2, r = Math.sqrt(this.host.random()) * WORM_STEER_R * 0.6;
        this.target = [this.cx + Math.cos(a) * r, this.cz + Math.sin(a) * r];
      }
      want = Math.atan2(this.target[1] - h.z, this.target[0] - h.x);
    }
    want = this.confine(h.x, h.z, want);
    const diff = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
    const turn = this.tamed ? WORM.tameTurn : WORM.turn;
    this.heading += Math.max(-turn * dt, Math.min(turn * dt, diff));
    const speed = this.tamed ? WORM.tameSpeed : WORM.speed;
    let x = h.x + Math.cos(this.heading) * speed * dt, z = h.z + Math.sin(this.heading) * speed * dt;
    // the desert's edge is a wall: the head is held on the steering circle, and slides along it
    const r = this.fromCentre(x, z);
    if (r > WORM_STEER_R) { x = this.cx + (x - this.cx) * WORM_STEER_R / r; z = this.cz + (z - this.cz) * WORM_STEER_R / r; }
    const y = h.y + (this.swimY(x, z) - h.y) * Math.min(1, dt * 2);
    this.moveHead(x, y, z);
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
    // lay fixed points TRAIL_STEP apart behind the head as it moves on
    for (;;) {
      const p = this.trail[1];
      if (!p) { this.trail.push({ x, y, z }); break; }
      const d = Math.hypot(x - p.x, y - p.y, z - p.z);
      if (!(d >= TRAIL_STEP * 2)) break;
      const k = TRAIL_STEP / d;
      this.trail.splice(1, 0, { x: p.x + (x - p.x) * k, y: p.y + (y - p.y) * k, z: p.z + (z - p.z) * k });
    }
    const keep = Math.ceil((this.length + WORM.segLen * 2) / TRAIL_STEP) + 2;
    if (this.trail.length > keep) this.trail.length = keep;
  }

  /** The point at arc length `s` behind the head along the trail. */
  private along(s: number): Point {
    let left = s;
    for (let i = 0; i + 1 < this.trail.length; i++) {
      const a = this.trail[i], b = this.trail[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (left <= d && d > 0) { const k = left / d; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; }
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
      this.segs.push({ x: c.x, y: c.y, z: c.z, hx, hz, top: c.y + WORM.radius + wave });
    }
  }

  /** A point in a segment's frame: along its heading (u) and across it (w). */
  private local(s: WormSegment, x: number, z: number): [number, number] {
    const dx = x - s.x, dz = z - s.z;
    return [dx * s.hx + dz * s.hz, -dx * s.hz + dz * s.hx];
  }

  private world(s: WormSegment, u: number, w: number): [number, number] {
    return [s.x + s.hx * u - s.hz * w, s.z + s.hz * u + s.hx * w];
  }

  /** The segment whose body holds the point, or -1 (the intentions' test). */
  segmentAt(x: number, y: number, z: number, r = 0): number {
    for (let k = 0; k < this.segs.length; k++) {
      const s = this.segs[k], [u, w] = this.local(s, x, z);
      if (Math.abs(u) <= WORM.plate / 2 + r && Math.abs(w) <= WORM.radius + r && y <= s.top + r && y >= s.y - WORM.radius - r) return k;
    }
    return -1;
  }

  /**
   * Before the body moves: a body that stood on the back is carried with it (its place on its plate moves with the
   * plate), and a seated rider is held on the head. Returns false when it carried nothing.
   */
  carry(b: WormBody, dt = 0): boolean {
    const r = this.rider, s = r ? this.segs[r.seg] : undefined;
    if (!r || !s) {
      // a body that jumped off the back keeps the worm's motion while it is in the air, as from a moving train, so a
      // jump from plate to plate lands on the worm, not behind it
      if (this.drift && !b.onGround) { b.x += this.drift[0] * dt; b.z += this.drift[1] * dt; return true; }
      return false;
    }
    const [x, z] = this.world(s, r.u, r.w);
    b.x = x; b.z = z;
    // a plate under the sand holds no one up: the rider stands on the sand instead
    if (b.vy <= 0) b.y = Math.max(s.top, this.host.ground(b.x, b.z));
    return true;
  }

  /** A steered, already accepted ground jump can peel off a live plate that is continuously sweeping the player.
   * Never lifts the player itself or alters the mouth attacks. No input means no help, and holding jump cannot repeat it. */
  shoveEscape(b: WormBody, wx: number, wz: number): [number, number] | null {
    const c = this.shoveContact, s = c && this.segs[c.segment];
    if (!c || !s || this.state !== 'cruise' || this.tamed || this.rider ||
        this.clock > c.until || this.clock < this.shoveRecoverAt) return null;
    const [u, w] = this.local(s, b.x, b.z);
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

  private separateBody(b: WormBody, x: number, z: number): void {
    const solid = this.host.solidTerrain;
    if (!solid || !horizontalSweepHits(solid, b, x, b.y, z)) { b.x = x; b.z = z; return; }
    // At a cut lip the player can be a fraction below the floor they were just standing on. Reconcile onto
    // the adjacent floor only, with full headroom and support; this never steps up a block or gives lift.
    const floor = Math.ceil(b.y - 1e-4), lip = floor - b.y;
    if (b.vy > 0 || lip <= 0 || lip > WORM.shoveSkin ||
        horizontalSweepHits(solid, b, x, floor, z) || !boxHits(solid, x, floor - 0.02, z, b.hw, b.h)) return;
    b.x = x; b.y = floor; b.z = z; b.vy = 0; b.onGround = true;
  }

  /**
   * After the body moved: does it stand on the back? Lands it on the highest plate under its feet, stops it against
   * a plate that rises above its step (the jump from segment to segment), and keeps a seated rider in place unless it
   * jumped. `jumped`: the rider pressed jump this frame. Returns what changed.
   */
  support(b: WormBody, jumped: boolean): RideEvent {
    const was = this.rider;
    if (was && this.seated && jumped) return this.dismountTo(b);
    if (!this.solid) {
      this.shoveContact = null;
      this.rider = null;
      return this.leftTame(b);
    }
    let best = -1, bestTop = -Infinity, pushed = false;
    for (let k = 0; k < this.segs.length; k++) {
      const s = this.segs[k], [u, w] = this.local(s, b.x, b.z);
      if (Math.abs(u) > WORM.plate / 2 + b.hw || Math.abs(w) > WORM.radius + b.hw) continue;
      // a plate sunk under the sand is neither a floor nor a wall: the sand is
      if (s.top < this.host.ground(b.x, b.z) - 0.1) continue;
      const gap = s.top - b.y;
      if (gap > WORM.land) {
        // a plate higher than a step: a wall at its end (the body is pushed back out along the spine)
        if (!pushed && b.y + b.h > s.y - WORM.radius && b.y < s.top) {
          pushed = true;
          // out by the shorter way: the plate's end (along the spine) or its flank (across it)
          const endIn = WORM.plate / 2 + b.hw - Math.abs(u), sideIn = WORM.radius + b.hw - Math.abs(w);
          // Only the nose and tail have exposed ends. Internal ends are seams, never a free exit.
          const outerEnd = (k === 0 && u > 0) || (k === this.segs.length - 1 && u < 0);
          const byEnd = endIn <= sideIn && (!this.host.excavatesLandmarks || !!was || outerEnd);
          const su = Math.sign(u || 1), sw = Math.sign(w || 1);
          const [x, z] = byEnd ? this.world(s, (WORM.plate / 2 + b.hw + 1e-3) * su, w) : this.world(s, u, (WORM.radius + b.hw + 1e-3) * sw);
          const ax = byEnd ? s.hx : -s.hz, az = byEnd ? s.hz : s.hx, sg = byEnd ? su : sw;
          const liveShove = this.host.excavatesLandmarks && !was && !this.tamed && this.visible;
          if (liveShove) this.separateBody(b, x, z);
          else { b.x = x; b.z = z; }
          if (liveShove && this.state === 'cruise') {
            const [vx, vz] = this.segVel[k] ?? [0, 0];
            // Walking into the trailing side of a plate is ordinary collision, not being swept in front of it.
            if ((vx * ax + vz * az) * sg > 0.4) this.shoveContact = { segment: k, byEnd, sign: sg, until: this.clock + WORM.shoveGrace };
          }
          const v = b.vx * ax + b.vz * az;
          if (v * sg < 0) { b.vx -= ax * v; b.vz -= az * v; }
        }
        continue;
      }
      if (gap >= -WORM.over - (b.vy <= 0 ? Math.max(0, -b.vy) * 0.05 : 0) && b.vy <= 0 && (s.top > bestTop || k === was?.seg) && best !== was?.seg) { best = k; bestTop = s.top; }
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
          this.separateBody(b, mx+nx*out, mz+nz*out);
        } else if (b.vy <= 0) { best = t < .5 ? k-1 : k; bestTop = top; }
        break;
      }
    }
    if (best < 0) {
      // leaving the back into the air keeps the worm's motion until the body lands somewhere (carry)
      if (was && !b.onGround) this.drift = [...(this.segVel[was.seg] ?? [0, 0])] as [number, number];
      else if (b.onGround) this.drift = null;
      this.rider = null;
      return this.leftTame(b);
    }
    this.drift = null;
    this.shoveContact = null;
    const s = this.segs[best], [u, w] = this.local(s, b.x, b.z);
    b.y = bestTop; b.vy = 0; b.onGround = true;
    this.rider = { seg: best, u, w };
    if (this.tamed) this.rodeTame = true;
    if (this.seated && was?.seg === 0) {
      // seated on a tame head: the body stays where it sat (move steers instead of walking)
      [b.x, b.z] = this.world(s, was.u, was.w);
      this.rider = { seg: 0, u: was.u, w: was.w };
    }
    return was ? 'none' : 'mounted';
  }

  /** The body left the back: the dismount when the worm was tame and carried it, and the body stands on the ground. */
  private leftTame(b: WormBody): RideEvent {
    if (this.rodeTame && !this.rewarded && b.onGround) return this.reward();
    return 'none';
  }

  private reward(): RideEvent {
    this.rewarded = true;
    this.rodeTame = false;
    this.rider = null;
    if (this.state === 'cruise') this.enter('dive');
    return 'dismounted';
  }

  /** A seated rider jumps off: set down beside the head on the sand, like stepping off a mount. */
  private dismountTo(b: WormBody): RideEvent {
    const s = this.segs[0];
    const side = (this.rider?.w ?? 0) >= 0 ? 1 : -1;
    const [x, z] = this.world(s, 0, side * (WORM.radius + 3));
    b.x = x; b.z = z; b.y = this.host.ground(x, z);
    b.vx = b.vy = b.vz = 0; b.onGround = true;
    this.rider = null;
    return this.rodeTame ? this.reward() : 'none';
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
    const [u, w] = this.local(s, x, z), face = WORM.plate / 2, mid = s.top - WORM.radius, rim = WORM.radius - WORM.mouthInset;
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
    if (!positive || k !== 0 || this.rider?.seg !== 0 || this.tamed) return 'nothing';
    this.warmth = Math.min(WORM.tamePower, this.warmth + (Number.isFinite(damage) ? Math.max(0, damage) : 0));
    if (this.warmth >= WORM.tamePower) { this.tamed = true; return 'tame'; }
    return 'calm';
  }
}
