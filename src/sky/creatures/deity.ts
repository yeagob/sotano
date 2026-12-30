// The deity framework: the machine, stages, positive hits, levitation, teleport, won (docs/architecture/SKY.md §5.3).
// A deity is data (its DeityDef) run by this one machine. Attacks never take health: they go through
// ctx.hinder, and a negative touch only puffs. Nothing here sets a deity's alive flag (law 3.7).

import type { Polarity } from '../../combat/polarity';
import type { DamageKind } from '../../core/damage';
import { Freeze, FREEZE_CADENCE } from '../../core/freeze';
import type { Rng } from '../../core/rng';
import { HINDRANCES } from '../hindrances';
import { waterPace, worldOf } from '../laws/water';
import { FRONT_WAIT, FRONT_WAIT_WALKER } from './front';
import { SIGN_EVERY, signOf } from './signs';
import { wardPoint } from './ward';
import { allianceForce, REFERENCE_ALLIANCE_FORCE } from './alliance-force';
import { Chaser, type ChaseView } from './chase';
import {
  MIN_TELEGRAPH, type AttackDef, type CreatureDeps, type CustomState, type DeityApi, type DeityCtx, type DeityDef,
  type HindranceId, type HindranceParams, type Place, type PositiveHit, type SkyActor, type SkyFloorPlan, type SkyHost,
  type Stage, type TelegraphSpec, type Vec3,
} from '../types';

export { TELEGRAPH, MIN_TELEGRAPH } from '../types';
/** Seconds of the Hurt overlay after a counted hit. */
export const HURT = 0.3;
/** Seconds of Rallying at a stage change. */
export const RALLY = 2;
/** Teleport far never lands within this distance of the player. */
export const TELEPORT_MIN = 12;
/** Levitation: the bob of 0.15 at 0.5 Hz (SKY.md §5.3). The drift round the home is provisional. */
export const BOB = 0.15;
export const BOB_HZ = 0.5;
export const DRIFT_RADIUS = 1;
/** Radians a second. */
export const DRIFT_RATE = 0.1;
/** Watching ends when the player is this many sights away (hysteresis, so it does not flicker at the edge). */
const LOSE = 1.5;
/** Horizontal speed below which the player counts as standing still. */
const STILL_SPEED = 0.05;
/** Two states beyond the six of CoreState: Teleporting (provisional, koala and horse) and Won (the player's ally). */
export const TELEPORTING = 'Teleporting';
export const WON = 'Won';
export const FREEZE = 2;
export const FREEZE_GAP = FREEZE_CADENCE;
export const SHOT_FOR = 4;
export const SETTLE_SPEED = 3;
export const SMILE = 1.2;
export const BLOCK = 0.9;
export const STRIKE = 0.5;
export const WARD_SPARK_GAP = 0.12;
export const TURN_RATE = 2.4;
export const DIVE_WARNING = 'dive';
export const FADE_WARNING = 'fade';

/** stage = min(2, ⌊3·hits / target⌋). */
export const stageOf = (hits: number, target: number): Stage => Math.min(2, Math.floor(3 * hits / target)) as Stage;

/** The first rule that names an aim, or null (the elephant's Memory). Attacks call it. */
export function aimOf(ctx: DeityCtx): Vec3 | null {
  for (const r of ctx.def.rules ?? []) {
    const p = r.aim?.(ctx);
    if (p) return p;
  }
  return null;
}

/** The product of the rules' reach factors for one attack (facing the lion's roar: 0.5). */
export function reachOf(ctx: DeityCtx, attack: AttackDef): number {
  let f = 1;
  for (const r of ctx.def.rules ?? []) f *= r.scale?.(ctx, attack) ?? 1;
  return f;
}

/** Every deity machine by its actor, so an animal's file can drive the body while `anchored` is false (SKY.md §5.3). */
const BY_ACTOR = new WeakMap<SkyActor, Deity>();
/** The machine of a deity actor, or null (the lion's pacing and glides, B4). */
export const deityOf = (a: SkyActor): Deity | null => BY_ACTOR.get(a) ?? null;

/** One state's behaviour, the same shape for the core states and the custom ones. */
interface Rec {
  enter?(): void;
  tick?(dt: number): void;
  exit?(): void;
  next(): string | null;
}

export class Deity implements DeityApi {
  /** The telegraph being shown now (the animal's files read it to pose the body). */
  telegraphing: TelegraphSpec | null = null;
  /** False while the animal's files move the body themselves (the horse's leap, the tower knock). */
  anchored = true;
  onWon: ((d: SkyActor) => void) | null = null;

  smile = 0;
  block = 0;
  readonly blockFrom: Vec3 = { x: 0, y: 0, z: 1 };
  readonly blockPoint: Vec3 = { x: 0, y: 0, z: 0 };
  warning: string | null = null;
  warn = 0;
  strike = 0;
  yaw = 0;
  private sparkAt = -Infinity;
  private signLeft = 0;
  private signStep = 0;
  private warnAt = 0;
  private warnFor = 1;
  private warnRuns: number[] = [];

  private victoryAnchor: Vec3 | null = null;
  private level: Stage = 0;
  private wonFlag = false;
  /** The underlying state. actor.state shows Hurt while the overlay is up. */
  private core = 'Idle';
  /** Seconds in the underlying state. */
  private t = 0;
  private hurtLeft = 0;
  private clock = 0;
  private stillFor = 0;
  private restLeft = 0;
  private pendingRally = false;
  private attack: AttackDef | null = null;
  private lastAttack: string | null = null;
  private acted = false;
  private readonly home: Vec3;
  private used = new Set<string>();
  private customs = new Map<string, CustomState>();
  private replacing = new Map<string, CustomState>();
  private ctx: DeityCtx;
  private coreRecs: Record<string, Rec>;
  /** This attack run has drained already: a run drains once (guardians §6.6). Reset when a run begins. */
  private runDrained = false;
  readonly chaser: Chaser | null;
  private readonly ice = new Freeze();
  private paceNow = 1;
  private moveClock = 0;
  private shotClock = -Infinity;
  readonly freezes: number[] = [];

  constructor(
    readonly actor: SkyActor,
    readonly def: DeityDef,
    private plan: SkyFloorPlan,
    private deps: CreatureDeps,
    private host: SkyHost,
    rng: Rng,
    giftAtSeat = true,
  ) {
    for (const s of def.states ?? []) {
      this.customs.set(s.name, s);
      if (s.replaces) this.replacing.set(s.replaces, s);
    }
    this.home = { x: plan.seat.x + 0.5, y: plan.seat.y, z: plan.seat.z + 0.5 };
    this.chaser = def.chase && def.hover !== null ? new Chaser(actor, def, plan, deps, host, this.home) : null;
    BY_ACTOR.set(actor, this);
    const self = this;
    this.ctx = {
      host,
      deity: actor,
      def,
      plan,
      rng,
      get stage() { return self.level; },
      get minions() { return self.minionsOfFloor(); },
      hinder: <K extends HindranceId>(id: K, p: HindranceParams[K], source?: number) => {
        const run = deps.runner.start(HINDRANCES[id], p, MIN_TELEGRAPH, source ?? actor.id);
        if (self.warning && self.strike === 0) self.warnRuns.push(run);
        return run;
      },
      go: name => self.go(name),
      still: () => self.stillFor,
      distance: () => self.distanceToPlayer(),
      far: min => self.farPlace(min),
      drain: n => self.drain(n),
      get attack() { return self.attack; },
      pace: () => self.paceNow,
      signals: self,
    };
    this.coreRecs = {
      Idle: { next: () => (this.inSight() ? 'Watching' : null) },
      Watching: {
        enter: () => {
          this.restLeft = def.rest[this.level] + this.delays();
          if (this.pendingCounter !== null) { this.restLeft = Math.min(this.restLeft, this.pendingCounter); this.pendingCounter = null; }
        },
        tick: dt => { this.restLeft -= dt; },
        next: () => {
          if (this.distanceToPlayer() > def.sight * LOSE) return 'Idle';
          if (this.restLeft > 0 || !this.inSight() || this.chaser?.busy) return null;
          if (this.seeking()) return null;
          this.attack = this.choose();
          return this.attack ? 'Attacking' : null;
        },
      },
      Attacking: {
        enter: () => {
          const a = this.attack;
          if (!a) return;
          this.acted = false;
          this.runDrained = false;
          this.lastAttack = a.id;
          this.telegraphing = a.telegraph;
          this.signLeft = 0;
          this.signStep = 0;
          this.beginWarn(a.id, this.telegraphLength() + (a.tail ?? 0));
          const b = actor.body;
          host.cue(a.telegraph.cue, b.x, b.y + b.h, b.z);
        },
        tick: dt => {
          this.sign(dt);
          if (!this.acted && this.attack && this.t >= this.telegraphLength()) {
            this.acted = true;
            this.attack.act(this.ctx);
          }
        },
        next: () => (!this.attack ? 'Watching' : this.acted ? 'Recovering' : null),
        exit: () => { this.telegraphing = null; this.attack = null; },
      },
      Recovering: {
        next: () => {
          if (this.t < def.recover) return null;
          if (this.pendingRally) { this.pendingRally = false; return 'Rallying'; }
          return 'Watching';
        },
      },
      Rallying: { next: () => (this.t >= RALLY ? 'Watching' : null) },
      [TELEPORTING]: {
        enter: () => {
          const b = actor.body;
          this.telegraphing = { tell: 'body', pose: 'fade', cue: 'core.shimmer' };
          this.beginWarn(FADE_WARNING, this.telegraphLength());
          host.fx('shimmer', b.x, b.y + b.h / 2, b.z);
          host.cue('core.shimmer', b.x, b.y + b.h / 2, b.z);
        },
        next: () => {
          if (this.t < this.telegraphLength()) return null;
          const to = this.farPlace(TELEPORT_MIN, def.sight - DRIFT_RADIUS) ??this.farPlace(TELEPORT_MIN);
          if (to) this.placeAt(to);
          this.chaser?.end();
          return 'Watching';
        },
        exit: () => { this.telegraphing = null; },
      },
      [WON]: {
        enter: () => {
          this.chaser?.end();
          this.ice.end();
          def.won.play(this.ctx);
          if (!def.won.words && def.won.toast) host.toast(def.won.toast);
          if (giftAtSeat && def.won.gift) host.gift(def.won.gift, plan.seat.x + 0.5, plan.seat.y, plan.seat.z + 0.5);
          // Cloud realms place the gift after opening their stair in the onWon callback.
          this.onWon?.(actor);
          if (def.won.words) {
            if (host.victory) host.victory(actor, def.won.words.name, def.won.words.lines);
            else host.card(def.won.words.name, def.won.words.lines);
          }
        },
        next: () => null,
      },
    };
    this.placeBody(0);
    this.enterState(this.resolve('Idle'));
    this.sync();
  }

  /** Hydration is not a win: no drops, sounds, callbacks, achievements or combat ticks. */
  restoreWon() {
    this.wonFlag=true; this.actor.side='ally';this.actor.faction='self';this.actor.hits=this.def.hits;
    this.level=2;this.core=WON;this.t=0;this.sync();
  }
  get stage(): Stage { return this.level; }
  get won(): boolean { return this.wonFlag; }

  get time(): number { return this.clock; }

  get frozen(): number { return this.ice.left; }
  get freezeReady(): boolean { return !this.wonFlag && this.ice.open; }

  get pace(): number { return this.paceNow; }

  get targeted(): boolean { return !this.wonFlag && this.clock - this.shotClock <= SHOT_FOR; }

  get homePoint(): Vec3 { return this.home; }
  get floorPlan(): SkyFloorPlan { return this.plan; }

  markShot() {
    if (!this.wonFlag) this.shotClock = this.clock;
  }

  freeze(seconds = FREEZE): boolean {
    if (this.wonFlag || !this.ice.start(seconds)) return false;
    this.freezes.push(this.clock);
    const b = this.actor.body;
    this.host.fx('motes', b.x, b.y + b.h / 2, b.z, 10);
    this.host.cue('core.shimmer', b.x, b.y + b.h / 2, b.z);
    return true;
  }

  private chaseView(): ChaseView {
    return {
      core: this.core,
      restLeft: this.core === 'Watching' ? this.restLeft : 0,
      warned: this.warning !== null && this.strike === 0,
      cutRest: s => { if (this.core === 'Watching') this.restLeft = Math.min(this.restLeft, s); else this.pendingCounter = s; },
    };
  }

  private pendingCounter: number | null = null;

  private chaseFree(): boolean {
    const c = this.core;
    if (c === 'Idle' || c === 'Attacking' || c === TELEPORTING || c === WON) return false;
    if (this.def.chase?.still?.includes(c)) return false;
    return !this.telegraphing;
  }

  private seeking(): boolean {
    if (this.chaser) return this.restLeft > -FRONT_WAIT && !this.chaser.settled;
    const at = this.def.settled?.(this.ctx) ?? true;
    return at === 'airborne' || (this.restLeft > -FRONT_WAIT_WALKER && !at);
  }

  private sign(dt: number) {
    if (!this.attack || this.acted) return;
    this.signLeft -= dt;
    if (this.signLeft > 0) return;
    this.signLeft += SIGN_EVERY;
    const sign = signOf(this.def.animal, this.attack.id);
    if (!sign) return;
    for (const p of sign(this.ctx, this.signStep++)) this.host.fx('motes', p.x, p.y, p.z, 1);
  }

  private beginWarn(id: string, seconds: number) {
    this.warning = id;
    this.warn = 0;
    this.strike = 0;
    this.warnAt = this.clock;
    this.warnFor = seconds;
    this.warnRuns = [];
  }

  private endWarn() {
    this.warning = null;
    this.warn = 0;
    this.strike = 0;
    this.warnRuns = [];
  }

  private fadeSignals(dt: number) {
    this.smile = Math.max(0, this.smile - dt / SMILE);
    this.block = Math.max(0, this.block - dt / BLOCK);
  }

  private stepWarn(dt: number) {
    if (this.wonFlag) { this.endWarn(); return; }
    const dive = this.chaser?.diving ? this.chaser.warning : null;
    if (dive !== null) {
      if (this.warning !== DIVE_WARNING || this.strike > 0) this.beginWarn(DIVE_WARNING, 1);
      this.warn = dive;
      return;
    }
    if (this.warning === null) return;
    if (this.strike > 0) {
      this.strike = Math.max(0, this.strike - dt / STRIKE);
      if (this.strike === 0) this.endWarn();
      return;
    }
    if (this.warning === DIVE_WARNING) { this.warn = 1; this.strike = 1; return; }
    this.warn = Math.min(1, Math.max(0, (this.clock - this.warnAt) / this.warnFor));
    if (this.warn < 1 - 1e-6 || this.core === 'Attacking' || this.core === TELEPORTING) return;
    if (this.deps.runner.active().some(r => r.phase === 'telegraph' && this.warnRuns.includes(r.run))) return;
    this.warn = 1;
    this.strike = 1;
  }

  private stepYaw(dt: number) {
    const p = this.host.player().body, b = this.actor.body;
    const dx = p.x - b.x, dz = p.z - b.z;
    if (Math.hypot(dx, dz) < 0.05) return;
    const want = Math.atan2(dx, dz) - this.yaw;
    const diff = Math.atan2(Math.sin(want), Math.cos(want));
    const step = Math.min(Math.abs(diff), Math.min(TURN_RATE, Math.abs(diff) * 5 + 0.1) * dt);
    this.yaw = Math.atan2(Math.sin(this.yaw + Math.sign(diff) * step), Math.cos(this.yaw + Math.sign(diff) * step));
  }

  update(dt: number) {
    this.fadeSignals(dt);
    if (this.ice.frozen) {
      this.clock += dt;
      this.moveClock += dt;
      this.ice.tick(dt);
      this.sync();
      return;
    }
    this.ice.tick(dt);
    this.paceNow = waterPace(worldOf(this.host), this.actor.body);
    const move = dt * this.paceNow;
    this.moveClock += move;
    const p = this.host.player().body;
    const moving = Math.hypot(p.vx, p.vz) > STILL_SPEED || !p.onGround;
    this.stillFor = moving ? 0 : this.stillFor + dt;
    this.clock += dt;
    this.t += dt;
    if (this.hurtLeft > 0) this.hurtLeft = Math.max(0, this.hurtLeft - dt);
    for (const r of this.def.rules ?? []) r.tick?.(this.ctx, dt);
    // A tick may already have moved the machine (an attack's act that goes to Teleporting): then its next is not asked.
    const from = this.core;
    this.recOf(from).tick?.(dt);
    if (this.core === from) {
      const next = this.recOf(from).next();
      if (next !== null) this.go(next);
    }
    if (this.chaser) this.chaser.tick(move, this.chaseView(), this.chaseFree());
    if (this.wonFlag && !this.victoryAnchor) this.settle(move);
    this.stepWarn(dt);
    this.stepYaw(dt);
    this.placeBody(dt);
    this.sync();
  }

  private blockAt(p: Vec3) {
    const b = this.actor.body, cy = b.y + b.h / 2;
    const from = Math.hypot(p.x - b.x, p.y - cy, p.z - b.z) > 0.3 ? p : this.host.player().eye;
    const at = wardPoint(b, from);
    const dx = at.x - b.x, dy = at.y - cy, dz = at.z - b.z, d = Math.hypot(dx, dy, dz) || 1;
    this.blockFrom.x = dx / d; this.blockFrom.y = dy / d; this.blockFrom.z = dz / d;
    this.blockPoint.x = at.x; this.blockPoint.y = at.y; this.blockPoint.z = at.z;
    this.block = 1;
    this.deps.puff.teach();
    if (this.clock - this.sparkAt < WARD_SPARK_GAP) return;
    this.sparkAt = this.clock;
    this.host.fx('ward', at.x, at.y, at.z, 9);
    this.host.cue('core.ward', at.x, at.y, at.z);
  }

  /** A warm positive touch adds hits. A beam's cold repeat ticks add nothing. A negative touch only puffs (law 3.3). */
  touch(polarity: Polarity, warm: boolean, p: Vec3, kind: DamageKind, force = REFERENCE_ALLIANCE_FORCE) {
    if (polarity === 'negative') { this.blockAt(p); return; }
    if (this.wonFlag && warm) this.smile = 1;
    if (this.wonFlag || !warm) return;
    const baseForce = allianceForce(kind, force);
    if (baseForce <= 0) return;
    if (this.warded() || this.def.guard?.(this.actor, this.ctx)) { this.deps.puff.at(p, false); return; }
    // The touch carries no weapon id here; R2 may pass one later (only a rule's worth reads it).
    const hit: PositiveHit = { x: p.x, y: p.y, z: p.z, cell: -1, actor: this.actor.id, weapon: 'intent', warm };
    const alliance = this.worth(hit) * baseForce;
    this.actor.hits = Math.min(this.def.hits, this.actor.hits + alliance);
    this.host.fx('gold', p.x, p.y, p.z, 3);
    this.host.cue('core.gold', p.x, p.y, p.z);
    this.hurtLeft = HURT;
    this.smile = 1;
    if (this.actor.hits >= this.def.hits) {
      this.win();
    } else {
      this.chaser?.hit(this.chaseView());
      const s = stageOf(this.actor.hits, this.def.hits);
      if (s > this.level) {
        this.level = s;
        // A telegraph on show is never cancelled: the rally waits for its recovery.
        if (this.core === 'Attacking' || this.core === TELEPORTING) this.pendingRally = true;
        else this.go('Rallying');
      }
    }
    this.sync();
  }

  /** Won: the deity becomes the player's ally, its outcome plays, and onWon fires once (the floor's way up opens). */
  private win() {
    this.wonFlag = true;
    this.pendingRally = false;
    this.hurtLeft = 0;
    this.actor.side = 'ally';
    this.actor.faction = 'self';
    this.go(WON);
  }

  warded(): boolean {
    const c = this.def.chase;
    if (!c) return false;
    const winding = (this.core === 'Attacking' && !this.acted) || !!c.ward?.includes(this.core);
    return winding && this.distanceToPlayer() > c.answer;
  }

  pinVictory(at: Vec3) {
    this.victoryAnchor = {...at};
    const b = this.actor.body;
    Object.assign(b, at, {vx:0,vy:0,vz:0});
    const p = this.host.player().eye;
    this.yaw = Math.atan2(p.x-b.x,p.z-b.z);
  }

  private settle(dt: number) {
    const s = this.plan.seat, h = this.home;
    const dx = s.x + 0.5 - h.x, dy = s.y - h.y, dz = s.z + 0.5 - h.z, d = Math.hypot(dx, dy, dz);
    const k = d > 1e-9 ? Math.min(1, (SETTLE_SPEED * dt) / d) : 1;
    h.x += dx * k; h.y += dy * k; h.z += dz * k;
  }

  private worth(hit: PositiveHit): number {
    for (const r of this.def.rules ?? []) {
      const w = r.worth?.(this.ctx, hit);
      if (w !== undefined) return w;
    }
    return 1;
  }

  private delays(): number {
    let s = 0;
    for (const r of this.def.rules ?? []) s += r.delay?.(this.ctx) ?? 0;
    return s;
  }

  private telegraphLength(): number {
    return Math.max(MIN_TELEGRAPH, this.def.telegraph);
  }

  private inSight(): boolean {
    return this.distanceToPlayer() <= this.def.sight;
  }

  private distanceToPlayer(): number {
    const p = this.host.player().body;
    return Math.hypot(p.x - this.actor.body.x, p.z - this.actor.body.z);
  }

  /** An attack of the current stage, never the last one again while another is available. */
  private choose(): AttackDef | null {
    // a drain attack starts its telegraph only where its drain could land (SpiritLaw.canDrain)
    const ok = this.def.attacks.filter(a => a.stage <= this.level && (a.spirit === undefined || this.deps.spirit.canDrain()));
    if (ok.length === 0) return null;
    const fresh = ok.filter(a => a.id !== this.lastAttack);
    const pool = fresh.length > 0 ? fresh : ok;
    return pool[this.ctx.rng.int(0, pool.length - 1)];
  }

  /** The attack's drain: through the spirit gate, once per run; a refused drain leaves the run open. */
  private drain(n: number) {
    if (this.runDrained) return;
    if (this.deps.spirit.drain(n)) this.runDrained = true;
  }

  /** A drain outside an attack run (the lion's Stare-down, a rule): through the spirit gate; true when it landed. */
  drainNow(n: number): boolean {
    return this.deps.spirit.drain(n);
  }

  /**
   * The plan's place farthest from the player, when it is at least `min` away; otherwise null. With `max`, only the
   * places within `max` count: a teleport lands far but still in sight, so the deity keeps engaging the player.
   */
  private farPlace(min: number, max = Infinity): Place | null {
    const p = this.host.player().body;
    let best: Place | null = null;
    let bestD = -1;
    for (const place of this.plan.graph.places) {
      const d = Math.hypot(place.x + 0.5 - p.x, place.z + 0.5 - p.z);
      if (d <= max && d > bestD) { bestD = d; best = place; }
    }
    return best && bestD >= min ? best : null;
  }

  private placeAt(to: Place) {
    this.home.x = to.x + 0.5; this.home.y = to.y; this.home.z = to.z + 0.5;
    const b = this.actor.body;
    b.x = this.home.x;
    b.z = this.home.z;
    b.y = to.y + (this.def.hover ?? 0);
    this.host.fx('shimmer', b.x, b.y + b.h / 2, b.z);
  }

  /** Levitation: a bob and a slow drift round the home. A walking deity (hover null) stays where its files put it. */
  private placeBody(_dt: number) {
    if (this.wonFlag && this.victoryAnchor) {
      Object.assign(this.actor.body, this.victoryAnchor, {vx:0,vy:0,vz:0});
      return;
    }
    if (!this.anchored || this.def.hover === null) return;
    const a = this.moveClock * DRIFT_RATE;
    const b = this.actor.body;
    b.x = this.home.x + DRIFT_RADIUS * Math.cos(a);
    b.z = this.home.z + DRIFT_RADIUS * Math.sin(a);
    b.y = this.home.y + this.def.hover + BOB * Math.sin(2 * Math.PI * BOB_HZ * this.moveClock);
    b.vx = 0; b.vy = 0; b.vz = 0;
  }

  /** The minions of this deity's floor: the sky actors of its animal with the minion role. */
  private minionsOfFloor(): SkyActor[] {
    const out: SkyActor[] = [];
    for (const a of this.deps.actors?.all() ?? []) {
      if (a.kind !== 'sky') continue;
      const s = a as SkyActor;
      if (s.role === 'minion' && s.animal === this.def.animal) out.push(s);
    }
    return out;
  }

  /** The custom state that replaces a core name now, if any (a `once` one only the first time). */
  private resolve(name: string): string {
    const c = this.replacing.get(name);
    if (c && !(c.once && this.used.has(c.name))) return c.name;
    return name;
  }

  private recOf(name: string): Rec {
    const c = this.customs.get(name);
    if (c) {
      const ctx = this.ctx;
      return {
        enter: c.enter ? () => c.enter?.(ctx) : undefined,
        tick: c.tick ? dt => c.tick?.(ctx, dt) : undefined,
        exit: c.exit ? () => c.exit?.(ctx) : undefined,
        next: () => c.next(ctx),
      };
    }
    return this.coreRecs[name] ?? { next: () => null };
  }

  private go(name: string) {
    if (name === TELEPORTING && !this.def.teleport) return;
    this.recOf(this.core).exit?.();
    this.enterState(this.resolve(name));
    this.sync();
  }

  private enterState(name: string) {
    if (this.customs.has(name)) this.used.add(name);
    this.core = name;
    this.t = 0;
    this.recOf(name).enter?.();
  }

  private sync() {
    this.actor.state = this.hurtLeft > 0 && !this.wonFlag ? 'Hurt' : this.core;
    this.actor.t = this.t;
  }
}
