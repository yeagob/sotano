import { SPECTRAL_INTENT } from './spectral';
// Intentions (the player's projectiles): fly straight for `flight` seconds, then fall under
// gravity (see docs/design/built/intentions/FLIGHT.md).

import * as THREE from 'three';
import { pal } from '../content/palette';
import { BASE_STATS, type Stats } from '../core/stats';
import type { IntentBounce, Formation, IntentSpec } from '../game/events';
import { raycastVoxels, type VoxelHit } from '../physics/raycast';
import type { Polarity } from './polarity';
import { fadeNearCamera } from './near-fade';
import { RESONANCE_COLOR, ResonanceView } from './resonance-view';
import {
  LIFE_HELIX_CONTACT_RADIUS, LIFE_HELIX_CONTACT_STEP,
  lifeHelixAimDepth, lifeHelixBasis, lifeHelixObstruction, lifeHelixPoint, LifeHelixCooldown,
} from './life-helix';

export const BASE_RADIUS = 0.12;

export function distanceFactor(flown: number, max: number): number {
  if (!(max > 0) || !Number.isFinite(flown)) return 1;
  const u = Math.min(1, Math.max(0, flown / max));
  return u <= 0.5 ? 0.5 + u : 2 * u;
}

export const flightReach = (spec: IntentSpec): number => spec.speed * spec.flight;

export function flightDamage(spec: IntentSpec, flown: number): number {
  return spec.damage * distanceFactor(flown, flightReach(spec)) * (spec.radius / BASE_RADIUS);
}

export function impactDamage(spec: IntentSpec, flown: number, others: number): number {
  return (spec.flightDamage ? flightDamage(spec, flown) : spec.damage) * (1 + (spec.resonance ?? 0) * Math.max(0, others));
}

function atImpact(spec: IntentSpec, flown: number, others: number): IntentSpec {
  return spec.flightDamage || spec.resonance ? { ...spec, damage: impactDamage(spec, flown, others) } : spec;
}

export const FLIGHT_GROWTH_START = 0.5;
export const FLIGHT_GROWTH_END = 3;

const RESONANCE_SIZE = 0.1;
export const RESONANCE_FULL = 6;
export function resonanceScale(spec: IntentSpec, others: number): number {
  return spec.resonance ? 1 + RESONANCE_SIZE * Math.min(RESONANCE_FULL, Math.max(0, others)) : 1;
}

/**
 * How much an intention is drawn bigger or smaller than its normal size at this distance (Self-Distancing, owner #472):
 * a straight line from FLIGHT_GROWTH_START at launch to FLIGHT_GROWTH_END at the end of its straight flight, held beyond.
 * Only the drawn size: the collision radius (`spec.radius`) and the damage formula (`distanceFactor`) do not read it.
 * An intention without the practice is 1.
 */
export function visualScale(spec: IntentSpec, flown: number): number {
  if (!spec.flightDamage) return 1;
  const reach = flightReach(spec);
  if (!(reach > 0) || !Number.isFinite(flown)) return 1;
  const u = Math.min(1, Math.max(0, flown / reach));
  return FLIGHT_GROWTH_START + (FLIGHT_GROWTH_END - FLIGHT_GROWTH_START) * u;
}

/** How hard an intention pushes a loose cube it touches (the shot's knock). The cuts and the beam push with it too. */
export const INTENT_KNOCK = 0.46;

export function intentFromStats(s: Stats, polarity: Polarity): IntentSpec {
  const triad = s.triad >= 1, spiral = s.spiral >= 1;
  return {
    ...(triad || spiral ? { formation: { triad, spiral } } : {}),
    ...(s.flightDamage >= 1 ? { flightDamage: true } : {}),
    damage: s.damage,
    polarity,
    mining: s.mining,
    knock: INTENT_KNOCK,
    speed: 16 * s.shotSpeed,
    flight: 0.5 * s.range,
    gravity: 22 * s.gravity,
    radius: BASE_RADIUS * s.size,
    pierce: 0,
    pierceTier: 0,
    phase: 0,
    volley: 1,
    bounces: 0,
    homing: 0,
    homingTarget: 'block',
    // the shell; items may tint it. A negative intention is your light charred: an ash shell (never
    // cold, which is the projections'); its core and halo dim in draw() (docs/art/DECISIONS.md §7.1)
    color: polarity === 'negative' ? pal('ink.ash') : pal('light.gold'),
    tags: new Set(),
  };
}

/** Blocks: how far an intention that phases moves into a block it has just hit. */
const PHASE_NUDGE = 1e-3;
const AIM_EVERY = 0.15;
const AIM_RANGE = 6;
/** Homing toward a projection reaches further than toward a block (Eye Contact). */
const AIM_RANGE_PROJECTION = 8;
const BOUNCE_KEEP = 0.75;
export const VOLLEY_SHARE = 0.6;
export const volleyShare = (spec: Pick<IntentSpec, 'leadVolleyShare'>, k: number): number =>
  k === 0 ? spec.leadVolleyShare ?? 1 : VOLLEY_SHARE;
export const VOLLEY_SPREAD = 0.12;
/** Seconds before an aura (the Transcendent state) touches the same projection again. */
const AURA_CALM = 0.5;
const UP = new THREE.Vector3(0, 1, 0);
const NO_NORMAL = new THREE.Vector3();

const MIRROR_CALM = 0.25;

/** Strands (Rule of Three, Spiral Growth). Each keeps a share of the intention's damage and mining. */
export const TRIAD_SHARE = 0.7;
export const HELIX_SHARE = 0.4;
/** The triangle widens from TRIAD_R0 to TRIAD_R1 blocks over the straight part of the flight. */
const TRIAD_R0 = 0.15, TRIAD_R1 = 0.9;
/** A helix (without the triangle) is HELIX_R blocks around the flight, reached over HELIX_EASE seconds, so a
 *  strand never starts inside a wall. */
const HELIX_R = 0.3, HELIX_EASE = 0.08;
/** A spiral turns five times a second. */
const SPIRAL_SPIN = 10 * Math.PI;
const THIRD = (2 * Math.PI) / 3;
/** A strand dies after this many seconds. Three strands per direction would overflow the cap of 200
 *  intentions at the rates the practices allow, so strands are shorter-lived than a shot (6 s). */
const STRAND_LIFE = 3;
const SHOT_LIFE = 6;

/** The light a positive intention gives (DECISIONS §15.1): radius in blocks, energy, and the seconds it takes to fade in
 *  at launch and to fade out before its life ends. A negative intention gives none (owner, 2026-12-06). */
const LIGHT_RADIUS = 3.5;
const LIGHT_ENERGY = 0.9;
const LIGHT_FADE_IN = 0.4;
const LIGHT_FADE_OUT = 1;

/** Anything that takes a light (the game's candidates for the dynamic lights). */
export interface IntentLightSink { add(x: number, y: number, z: number, radius: number, colour: number, energy: number): boolean }

/** A strand's offset from the line of its intention: a point on a circle of radius r(age) around the flight,
 *  at angle phase + spin × age. The circle lies across the flight: `u` is level, `v` points up. */
export interface Orbit { phase: number; spin: number; r0: number; r1: number; rT: number; last: THREE.Vector3 }
export type OrbitShape = Omit<Orbit, 'last'>;
type HelixStop = { depth: number; phase: number; point: THREE.Vector3 };
type HelixStrand = { head?: Intent; stop?: HelixStop; checkedDepth: number; visibleTip: boolean; wallHit: boolean };
type HelixRibbon = {
  origin: THREE.Vector3; direction: THREE.Vector3; basis: ReturnType<typeof lifeHelixBasis>;
  spec: IntentSpec; born: number; width: number; reach: number; strands: [HelixStrand, HelixStrand];
};
const HELIX_WIDTH = 2.85;
const HELIX_MAX_SEGMENTS = 2800;
// Reserve enough visible segments for BOTH strands' entire finite wakes, even when clipped.
const HELIX_MAX_RIBBONS = Math.floor(HELIX_MAX_SEGMENTS / (2 * (Math.ceil(HELIX_WIDTH / LIFE_HELIX_CONTACT_STEP) + 1)));

const _u = new THREE.Vector3(), _v = new THREE.Vector3(), _d = new THREE.Vector3(), _off = new THREE.Vector3();
/** Writes the offset of a strand at `age` into `out`. */
export function orbitOffset(o: OrbitShape, vel: THREE.Vector3, age: number, out: THREE.Vector3) {
  _u.crossVectors(vel, UP);
  if (_u.lengthSq() < 1e-10) _u.set(1, 0, 0); // a vertical shot has no level side: any will do
  _u.normalize();
  _d.copy(vel).normalize();
  _v.crossVectors(_u, _d).normalize();
  const r = o.r0 + (o.r1 - o.r0) * Math.min(1, age / o.rT);
  const th = o.phase + o.spin * age;
  out.copy(_u).multiplyScalar(r * Math.cos(th)).addScaledVector(_v, r * Math.sin(th));
}

/** The shape of strand `k` (0..2) of an intention with this formation. */
export function strandOrbit(f: Formation, flight: number, k: number): OrbitShape {
  if (f.triad) {
    // the triangle points up; a spiral makes it turn
    return { phase: Math.PI / 2 + k * THIRD, spin: f.spiral ? SPIRAL_SPIN : 0, r0: TRIAD_R0, r1: TRIAD_R1, rT: Math.max(1e-3, flight) };
  }
  return { phase: k * THIRD, spin: SPIRAL_SPIN, r0: 0, r1: HELIX_R, rT: HELIX_EASE };
}

interface Intent { spec: IntentSpec; pos: THREE.Vector3; vel: THREE.Vector3; age: number; phased: [number, number, number] | null; aim: THREE.Vector3 | null; aimT: number; calm: [number, number] | null;
  /** Rebounds this intention has made so far (the `bounce` number of `intentBounce`). */
  rebounds: number;
  /** Set on a strand: where it rides around its intention's line. */
  orbit?: Orbit;
  lifeHelix?: { ribbon: HelixRibbon; strand: number };
  /** The look, cached for `lookOf` (the spec it was built from, so a spent pierce, phase or bounce rebuilds it). */
  look: IntentLook; lookSpec: IntentSpec;
  /** Projections an aura touched, and the age until it may touch each again. */
  aura?: Map<number, number>;
  /** The element of the cell it was in last frame (`entered` fires when it changes). */
  inEl: 'water' | 'lava' | 'fire' | null;
  flown: number }

/** Polarity (docs/design/built/intentions/POLARITY.md): both stay round, warm and yours; the negative one is darker, never cold. */
const CORE_POSITIVE = new THREE.Color(pal('light.core'));
const CORE_NEGATIVE = new THREE.Color(pal('light.ember'));
/** The negative halo's strength relative to the positive one (additive, so colour × strength). */
const HALO_NEGATIVE = 0.6;
/** The untinted shell, and the trail an untinted intention leaves (DECISIONS §7.1: no path, trail ember). */
const DEFAULT_SHELL = pal('light.gold');
const DEFAULT_SHELL_NEGATIVE = pal('ink.ash');
const TRAIL_POSITIVE = pal('light.ember');
const TRAIL_NEGATIVE = pal('ink.ash');

/** How an intention's power shows (issue #111, docs/art/DECISIONS.md §7.1.1). Size, halo and trail
 *  grow with damage and with the effects it carries, so power reads without colour. */
export interface IntentLook {
  /** Damage steps above base: log2(damage / base damage), clamped to [POWER_MIN, POWER_MAX]. */
  power: number;
  /** Effects the intention carries: pierce, phase, bounce, homing, volley and item tags (capped). */
  effects: number;
  /** Shell radius in metres. */
  radius: number;
  /** Halo radius as a multiple of the shell radius. */
  halo: number;
  /** Halo strength (additive colour scale; the negative one is HALO_NEGATIVE of it). */
  glow: number;
  /** Trail ghosts drawn behind the intention. */
  ghosts: number;
}

export const POWER_MIN = -1;
export const POWER_MAX = 4;
export const EFFECTS_MAX = 4;
export const GHOSTS_MAX = 8;
/** Seconds of flight between two trail ghosts. */
const GHOST_DT = 0.014;
/** The largest an intention may draw, whatever its damage and size (a bead, never a ball). */
const RADIUS_MAX = 0.42;
/** The largest an intention draws while Self-Distancing grows it: twice the bead cap, so a grown shot is never clamped
 *  to the bead (owner, #472). Normal intentions still stop at RADIUS_MAX. */
export const GROWN_RADIUS_MAX = 0.84;

export function intentLook(spec: IntentSpec, baseDamage = BASE_STATS.damage): IntentLook {
  const ratio = Math.max(1e-3, spec.damage) / baseDamage;
  const power = Math.min(POWER_MAX, Math.max(POWER_MIN, Math.log2(ratio)));
  const effects = Math.min(EFFECTS_MAX,
    (spec.pierce > 0 ? 1 : 0) + (spec.phase > 0 ? 1 : 0) + (spec.bounces > 0 ? 1 : 0)
    + (spec.homing > 0 ? 1 : 0) + (spec.volley > 1 ? 1 : 0) + (spec.absorb ? 1 : 0) + spec.tags.size);
  return {
    power,
    effects,
    // every doubling of damage is a visible step in size (+18 %), halo (+0.5 radii, +30 % glow)
    // and trail (+1 ghost); each effect widens the halo and lengthens the trail by one more
    radius: Math.min(RADIUS_MAX, spec.radius * (1 + 0.18 * power)),
    halo: 2.4 + 0.5 * power + 0.25 * effects,
    glow: Math.max(0.5, 1 + 0.3 * power + 0.1 * effects),
    ghosts: Math.min(GHOSTS_MAX, Math.max(1, Math.round(2 + power + effects))),
  };
}

/** The fire button's power (0..1) for the loaded intention: the same damage steps as the look. */
export function intentPowerLevel(damage: number, baseDamage = BASE_STATS.damage): number {
  const p = Math.log2(Math.max(1e-3, damage) / baseDamage);
  return Math.min(1, Math.max(0, p / POWER_MAX));
}

export interface IntentHooks {
  spectralPass?(x: number, y: number, z: number): boolean;
  spectralBoundary?(x: number, y: number, z: number): boolean;
  solid(x: number, y: number, z: number): boolean;
  /** A projected book panel intercepts the hit before the wall can be damaged. */
  hitPanel?(position: THREE.Vector3, normal: THREE.Vector3, intent: IntentSpec): boolean;
  /** Returns true if the block broke. */
  hitBlock(hit: VoxelHit, intent: IntentSpec, projectile: object): boolean;
  /** Tier of the block (pierce only works up to `pierceTier`). */
  tier(x: number, y: number, z: number): number;
  /** Positive aura (IntentSpec.absorb): removes every destructible block with a cell within `r` of (x, y, z) and returns
   *  the sum of their armor. Optional: without it an aura takes nothing. */
  absorbAt?(x: number, y: number, z: number, r: number): number;
  /** Index of a loose cube touching this sphere, or -1. */
  debrisAt(x: number, y: number, z: number, r: number): number;
  /** Something hit a loose cube with this velocity. The intent's polarity decides what happens: a negative one breaks
   *  the cube, a positive one pushes it or places it back (the game's rule, not this module's). */
  hitDebris(i: number, vel: THREE.Vector3, intent: IntentSpec): void;
  /** Actor id of an enemy this intention meets at this sphere, or -1 (allies let positive ones pass when healthy). */
  enemyAt(x: number, y: number, z: number, r: number, polarity: Polarity): number;
  hitEnemy(id: number, vel: THREE.Vector3, intent: IntentSpec, at?: THREE.Vector3): void;
  shieldAt?(x: number, y: number, z: number, r: number, polarity: Polarity): number;
  enemyCenter?(id: number, out: THREE.Vector3): THREE.Vector3 | undefined;
  helixAimAt?(x: number,y: number,z: number, polarity: Polarity): boolean;
  /** The axis a mirror reflects along, or null for anything that is not a mirror. */
  mirrorAxis?(id: number): 'x' | 'z' | null;
  /** An intention is at this point: presences hear it (silence on negative, lift on positive). True when something
   *  took it there (the deep desert's worm, a body that is not an actor): the intention ends with a splash. `flight` is
   *  the intention itself, so a positive impact starts one interaction per flight (issue #1082). */
  touched?(x: number, y: number, z: number, polarity: Polarity, mining: number, damage: number, flight?: object): boolean | void;
  /** An intention reaches a shootable light (a tutorial projector's lamp, a torch or a wall lamp; issue #1086). True when
   *  the light took the hit: the intention ends there. Any polarity may hit; what the light does is the game's rule. */
  shootLight?(x: number, y: number, z: number, r: number, polarity: Polarity): boolean;
  splash(p: THREE.Vector3, color: number, big: boolean, force?: number): void;
  /** The element at a point ('water' slows an intention, 'lava' puts it out), or null. */
  elementAt?(x: number, y: number, z: number): 'water' | 'lava' | 'fire' | null;
  /** An intention went out in lava (effects only). */
  quenched?(p: THREE.Vector3): void;
  /** An intention entered a water or lava cell (once per entry). Hooks may change the cell; the element is read again after. */
  entered?(spec: IntentSpec, x: number, y: number, z: number, element: 'water' | 'lava'): void;
  hit(kind: 'actor' | 'cube' | 'block', target: number, p: THREE.Vector3, n: THREE.Vector3, v: THREE.Vector3, spec: IntentSpec, block?: VoxelHit): void;
  nearestBlock(p: THREE.Vector3, r: number): THREE.Vector3 | null;
  /** The nearest projection this polarity meets within `r` (a negative intention: hostile ones only), or null. */
  nearestEnemy(p: THREE.Vector3, r: number, polarity: Polarity): THREE.Vector3 | null;
  /** An intention rebounded off a block. Hooks may change `vx, vy, vz` and the spec; `launch` adds intentions. */
  bounced?(b: IntentBounce): void;
}

export class Intents {
  private list: Intent[] = [];
  /** Intentions launched while `list` is being walked (from a hook): they join after the walk, never inside it. */
  private launching: { spec: IntentSpec; pos: THREE.Vector3; vel: THREE.Vector3; rebounds: number; orbit?: Orbit }[] = [];
  private walking = false;
  private mesh: THREE.InstancedMesh;
  /** A bead of light (docs/art/DECISIONS.md §7.1): white-hot core, gold shell, an ember halo. */
  private core: THREE.InstancedMesh;
  private halo: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private c = new THREE.Color();
  private g = new THREE.Vector3();
  private meshes: THREE.InstancedMesh[];
  private lifeHelixClock = 0;

  private lifeHelixCooldown = new LifeHelixCooldown();
  private lifeHelixRibbons: HelixRibbon[] = [];
  private lifeHelixWake: THREE.InstancedMesh | null = null;
  private lifeHelixTips: THREE.InstancedMesh | null = null;
  private resonance: ResonanceView | null = null;

  constructor(private scene: THREE.Scene, private hooks: IntentHooks, private max = 200) {
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const inst = (mat: THREE.Material, cap = max) => {
      const m = new THREE.InstancedMesh(geo, fadeNearCamera(mat), cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
      return m;
    };
    // core and halo take a per-instance colour so polarity costs no extra draw call
    this.core = inst(new THREE.MeshBasicMaterial());
    this.core.renderOrder = -1;
    this.core.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    // the shell mesh also draws the trail ghosts (one draw call, DECISIONS §7.1)
    this.mesh = inst(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false }), max * (1 + GHOSTS_MAX));
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * (1 + GHOSTS_MAX) * 3), 3);
    this.halo = inst(new THREE.MeshBasicMaterial({ color: pal('light.ember'), transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.halo.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.meshes = [this.mesh, this.core, this.halo];
  }

  get count() { return this.list.length; }
  get flights(): readonly object[] { return this.list; }

  each(visit: (key: object, pos: THREE.Vector3, vel: THREE.Vector3, spec: IntentSpec, age: number) => void) {
    for (const t of this.list) visit(t, t.pos, t.vel, t.spec, t.age);
  }

  sweep(inside: (x: number, y: number, z: number) => boolean) {
    this.list = this.list.filter(t => t.lifeHelix || !inside(t.pos.x, t.pos.y, t.pos.z));
  }

  /** Release a dedicated realm's projectile meshes and their shared geometry. */
  dispose() {
    this.clear();
    if(this.lifeHelixWake) { this.lifeHelixWake.removeFromParent(); this.lifeHelixWake.geometry.dispose(); (this.lifeHelixWake.material as THREE.Material).dispose(); }
    if(this.lifeHelixTips) { this.lifeHelixTips.removeFromParent(); this.lifeHelixTips.geometry.dispose(); (this.lifeHelixTips.material as THREE.Material).dispose(); }
    this.resonance?.dispose();
    this.resonance = null;
    const geometry = new Set(this.meshes.map(m=>m.geometry));
    for (const mesh of this.meshes) {
      mesh.removeFromParent();
      (mesh.material as THREE.Material).dispose();
    }
    for (const geo of geometry) geo.dispose();
  }

  /** Drops every intention in flight and hides its meshes (a passage between worlds). */
  clear() {
    this.list = [];
    this.launching = [];
    this.lifeHelixRibbons.length = 0;
    this.lifeHelixCooldown.clear();

    if(this.lifeHelixWake) this.lifeHelixWake.count=0;
    if(this.lifeHelixTips) this.lifeHelixTips.count=0;
    this.draw();
  }

  /** Each cast launches the real two opposite beads; their finite curved wakes share a tick gate. */
  fireLifeHelix(spec: IntentSpec, from: THREE.Vector3, direction: THREE.Vector3, inherit: THREE.Vector3, _pulseInterval: number, eye = from) {
    const born = this.lifeHelixClock;
    const aim = direction.clone().normalize();
    const depth = lifeHelixAimDepth(eye, aim, flightReach(spec), this.hooks.solid,
      this.hooks.helixAimAt ? (x,y,z) => this.hooks.helixAimAt!(x,y,z,spec.polarity) : undefined);
    const target = eye.clone().addScaledVector(aim,depth);
    const axis = target.sub(from);
    const reach = axis.length();
    if (!(reach > .01) || axis.dot(aim)<=0 || this.max<2) return;
    axis.divideScalar(reach);
    const speed = axis.clone().multiplyScalar(spec.speed).addScaledVector(inherit,.5).length();
    if (!(speed > 0)) return;
    const basis = lifeHelixBasis(axis);
    const shot = { ...spec, volley: 1, formation: undefined, tags: new Set(spec.tags) };
    const ribbon: HelixRibbon = {
      origin: from.clone(), direction: axis, basis, spec: {...shot, speed}, born, reach, width: HELIX_WIDTH,
      strands: [{checkedDepth:0,visibleTip:false,wallHit:false}, {checkedDepth:0,visibleTip:false,wallHit:false}],
    };
    if (this.lifeHelixRibbons.length >= HELIX_MAX_RIBBONS) this.dropHelixRibbon(this.lifeHelixRibbons[0]);
    this.reserveHelixSlots();
    this.lifeHelixRibbons.push(ribbon);
    for(let strand=0;strand<2;strand++) {
      const head=this.launch(shot, from.clone(), axis.clone().multiplyScalar(speed), 0);
      head.lifeHelix={ribbon,strand};
      ribbon.strands[strand].head=head;
    }
  }

  private removeHelixHead(state: HelixStrand) {
    if (!state.head) return;
    const i=this.list.indexOf(state.head);
    if(i>=0)this.list.splice(i,1);
    state.head=undefined;
  }

  private dropHelixRibbon(ribbon: HelixRibbon) {
    for(const state of ribbon.strands)this.removeHelixHead(state);
    const i=this.lifeHelixRibbons.indexOf(ribbon);
    if(i>=0)this.lifeHelixRibbons.splice(i,1);
  }

  private reserveIntentSlots() {
    let plain=0;
    for(const t of this.list)if(!t.lifeHelix)plain++;
    for(;plain>0 && plain+1>this.max;plain--)this.list.splice(this.list.findIndex(t=>!t.lifeHelix),1);
  }

  private reserveHelixSlots() {
    while(this.lifeHelixRibbons.length && this.list.reduce((n,t)=>n+(t.lifeHelix?1:0),2)>this.max)
      this.dropHelixRibbon(this.lifeHelixRibbons[0]);
  }

  private stopHelix(state: HelixStrand, depth: number, phase: number, p: THREE.Vector3) {
    // Once cut, the existing visible curve retracts without rotating back through the obstacle.
    if(!state.stop || depth<state.stop.depth)state.stop={depth,phase,point:p.clone()};
    this.removeHelixHead(state);
  }

  private helixTarget(id: number, at: THREE.Vector3, delta: THREE.Vector3, center: THREE.Vector3) {
    const target = this.hooks.enemyCenter?.(id, center);
    return !target || !lifeHelixObstruction(at, target, this.hooks.solid, delta);
  }

  /** Trace, render, and contact the very same finite curve. The generic Intent held in the list
   * only supplies the head's position, lifetime and existing light/room queries, never collisions. */
  private drawLifeHelix() {
    this.lifeHelixCooldown.prune(this.lifeHelixClock);
    if (!this.lifeHelixRibbons.length) {
      if(this.lifeHelixWake) this.lifeHelixWake.count=0;
      if(this.lifeHelixTips) this.lifeHelixTips.count=0;
      return;
    }
    if (!this.lifeHelixWake) {
      this.lifeHelixWake=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6,1,false),fadeNearCamera(new THREE.MeshBasicMaterial({depthWrite:true})),HELIX_MAX_SEGMENTS);
      this.lifeHelixWake.frustumCulled=false;
      this.lifeHelixWake.renderOrder=-1;
      this.lifeHelixWake.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(this.lifeHelixWake);
    }
    if (!this.lifeHelixTips) {
      this.lifeHelixTips=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),fadeNearCamera(new THREE.MeshBasicMaterial({depthWrite:false})),HELIX_MAX_RIBBONS*2);
      this.lifeHelixTips.frustumCulled=false;
      this.lifeHelixTips.renderOrder=2;
      this.scene.add(this.lifeHelixTips);
    }
    const tips=this.lifeHelixTips, tipColor=new THREE.Color();
    const wake=this.lifeHelixWake;
    const wakeMatrix=new THREE.Matrix4(), midpoint=new THREE.Vector3();
    const wakeQ=new THREE.Quaternion(), wakeScale=new THREE.Vector3(), wakeDir=new THREE.Vector3(), wakeUp=new THREE.Vector3(0,1,0);
    const a=new THREE.Vector3(), b=new THREE.Vector3(), delta=new THREE.Vector3(), center=new THREE.Vector3();
    const point=new THREE.Vector3(), endPoint=new THREE.Vector3(), color=new THREE.Color();
    const h=this.hooks;
    let n=0,tipN=0;
    for (const r of [...this.lifeHelixRibbons]) {
      const front=(this.lifeHelixClock-r.born)*r.spec.speed;
      // Size scales the emitted bead and the finite wake together, without widening the helix orbit.
      const sizeScale = r.spec.radius / BASE_RADIUS;
      const contactRadius = LIFE_HELIX_CONTACT_RADIUS * sizeScale;
      const contactStep = Math.min(LIFE_HELIX_CONTACT_RADIUS, contactRadius);
      const start=Math.max(0,front-r.width);
      for (let strand=0;strand<2;strand++) {
        const state=r.strands[strand];
        state.visibleTip=false;
        const phase=state.stop?.phase ?? this.lifeHelixClock;
        const end=Math.min(front,r.reach,state.stop?.depth ?? Infinity);
        const velocity=r.direction.clone().multiplyScalar(r.spec.speed);
        if(end<=start) {
          if(front>=r.reach || state.stop)this.removeHelixHead(state);
          continue;
        }
        color.setHex(r.spec.polarity==='positive' ? (strand?pal('helix.positive.second'):pal('helix.positive.first')) : (strand?pal('helix.negative.second'):pal('helix.negative.first')));
        a.copy(r.origin);
        // Trace the prefix even while it isn't drawn. A past part cannot put a live strand behind a wall.
        for(let z=0;z<end && n<HELIX_MAX_SEGMENTS;) {
          let next=Math.min(z<start?start:end,z+LIFE_HELIX_CONTACT_STEP);
          lifeHelixPoint(r.origin,r.direction,r.basis,phase,next,strand,b,r.reach);
          if(state.stop && Math.abs(next-state.stop.depth)<1e-8)b.copy(state.stop.point);
          const obstruction=lifeHelixObstruction(a,b,h.solid,delta);
          const activeHead=state.head;
          const wasActive=!!activeHead;
          let terminal=!!obstruction;
          const originalLength=a.distanceTo(b);
          if(obstruction) {
            const cut=Math.max(0,obstruction.t-1e-4);
            next=z+(next-z)*Math.min(1,cut/Math.max(1e-10,originalLength));
            b.copy(a).addScaledVector(delta.normalize(),cut);
          }
          // The approved V6 taper is unchanged. Contact radius follows the actual visible wake.
          const along=THREE.MathUtils.clamp((z-start)/Math.max(.001,end-start),0,1);
          const radius=(.025+.075*along)*(.18+.82*THREE.MathUtils.smoothstep(z,0,1.35))*sizeScale;
          if(z>=start && a.distanceToSquared(b)>1e-10 && wasActive) {
            endPoint.copy(b);
            const samples=Math.max(1,Math.ceil(a.distanceTo(b)/contactStep));
            // Non-actor contacts use only the real curved, visible wake; no chord from the old generic head.
            for(let j=1;j<=samples;j++) {
              point.copy(a).lerp(endPoint,j/samples);
              const at=z+(next-z)*j/samples;
              const head=state.head!;
              let el=h.elementAt?.(point.x,point.y,point.z) ?? null;
              const advancing=at>state.checkedDepth+1e-8;
              // Element-entry effects are tied to the newly advanced visible part, not replayed for every tail sample.
              if(advancing && el!==head.inEl) {
                if((el==='water'||el==='lava') && h.entered) {
                  h.entered(r.spec,point.x,point.y,point.z,el);
                  el=h.elementAt?.(point.x,point.y,point.z) ?? null;
                }
                head.inEl=el;
              }
              const spec=atImpact(r.spec,at,this.othersThan(head));
              const damage=spec.damage;
              let blocked=false;
              if(el==='lava' && advancing) {
                h.quenched?.(point);
                blocked=true;
              } else if(advancing) {
                // Debris and other special objects intercept a real advancing head only, not a repeatedly sampled past wake.
                if(h.touched?.(point.x,point.y,point.z,spec.polarity,spec.mining,damage,head)) { h.splash(point,spec.color,true); blocked=true; }
                else if((h.shieldAt?.(point.x,point.y,point.z,radius,spec.polarity) ?? -1)>=0) { h.splash(point,spec.color,true); blocked=true; }
                else if(h.shootLight?.(point.x,point.y,point.z,radius,spec.polarity)) { h.splash(point,spec.color,false); blocked=true; }
                else {
                  const debris=h.debrisAt(point.x,point.y,point.z,radius);
                  if(debris>=0) {
                    h.hitDebris(debris,velocity,spec);
                    h.splash(point,spec.color,false);
                    h.hit('cube',debris,point,NO_NORMAL,velocity,spec);
                    blocked=true;
                  }
                }
              }
              if(blocked) {
                next=at;
                b.copy(point);
                this.stopHelix(state,next,phase,b);
                terminal=true;
                break;
              }
            }
          }
          if(obstruction && !state.stop) {
            // The guided, rotating energy wake is clipped each frame. A floor/side-wall
            // intersection is occlusion, not a ballistic head death: the approved V6
            // shape can become visible elsewhere as it rotates. It never deals damage
            // past the first solid face in the current frame. The central aim range
            // remains fixed at cast time, including any direct wall on the aim ray.
            // One real visible advancing contact can affect the wall, not a hidden chord.
            if(wasActive && !state.wallHit && next>=state.checkedDepth-1e-8 && z>=start && a.distanceToSquared(b)>1e-10) {
              state.wallHit=true;
              const headSpec=atImpact(r.spec,next,this.othersThan(activeHead));
              const normal=new THREE.Vector3(obstruction.nx,obstruction.ny,obstruction.nz);
              if(h.hitPanel?.(b,normal,headSpec))h.splash(b,headSpec.color,false);
              else {
                const broke=h.hitBlock(obstruction,headSpec,activeHead ?? state);
                h.splash(b,headSpec.color,broke);
                h.hit('block',-1,b,normal,velocity,headSpec,obstruction);
              }
            }
          } else if(obstruction && state.stop && next<state.stop.depth) {
            this.stopHelix(state,next,phase,b); // a newly placed wall can only shorten an already cut wake
          }
          if(z>=start && a.distanceToSquared(b)>1e-10) {
            midpoint.copy(a).lerp(b,.5);
            wakeDir.copy(b).sub(a);
            const len=wakeDir.length();
            wakeQ.setFromUnitVectors(wakeUp,wakeDir.divideScalar(len));
            wakeMatrix.compose(midpoint,wakeQ,wakeScale.set(radius,len+radius*.8,radius));
            wake.setMatrixAt(n,wakeMatrix);
            wake.setColorAt(n,color);
            n++;
            // Actor contacts are sampled ONLY on geometry added to the wake buffer this frame.
            const contact=(p: THREE.Vector3,contactRadius: number,d: number)=>{
              const id=h.enemyAt(p.x,p.y,p.z,contactRadius,r.spec.polarity);
              if(id<0 || !this.helixTarget(id,p,delta,center) || !this.lifeHelixCooldown.accept(id,this.lifeHelixClock))return;
              const spec=atImpact(r.spec,d,this.othersThan(state.head));
              h.hitEnemy(id,velocity,spec,p);
              h.hit('actor',id,p,NO_NORMAL,velocity,spec);
            };
            const samples=Math.max(1,Math.ceil(len/contactStep));
            for(let j=0;j<=samples;j++) {
              point.copy(a).lerp(b,j/samples);
              contact(point,contactRadius,z+(next-z)*j/samples);
            }
            if(!terminal && !state.stop && next>=end-1e-6 && front<=r.reach && tipN<HELIX_MAX_RIBBONS*2) {
              const tr=(.035+.075*THREE.MathUtils.smoothstep(next,0,1.35))*sizeScale;
              wakeMatrix.makeScale(tr,tr,tr).setPosition(b);
              tips.setMatrixAt(tipN,wakeMatrix);
              tips.setColorAt(tipN,tipColor.setHex(r.spec.polarity==='positive'?pal('helix.positive.tip'):pal('helix.negative.tip')));
              tipN++;
              state.visibleTip=true;
            }
          }
          if(terminal)break;
          z=next;
          a.copy(b);
        }
        if(state.head) {
          // The list head is bookkeeping only, located at the very same visible tip.
          const head=state.head;
          lifeHelixPoint(r.origin,r.direction,r.basis,phase,end,strand,head.pos,r.reach);
          head.flown=end;
          state.checkedDepth=Math.max(state.checkedDepth,end);
          if(front>=r.reach)this.removeHelixHead(state);
        }
      }
      if(r.strands.every(state=>start>=Math.min(r.reach,state.stop?.depth??Infinity)))this.dropHelixRibbon(r);
    }
    tips.count=tipN;tips.instanceMatrix.needsUpdate=true;if(tips.instanceColor)tips.instanceColor.needsUpdate=true;
    wake.count=n;
    wake.instanceMatrix.needsUpdate=true;
    if(wake.instanceColor)wake.instanceColor.needsUpdate=true;
  }

  fire(spec: IntentSpec, from: THREE.Vector3, dir: THREE.Vector3, inherit: THREE.Vector3) {
    const n = Math.max(1, Math.round(spec.volley));
    for (let k = 0; k < n; k++) {
      const multiplier = volleyShare(spec, k);
      if (k === 0 && multiplier === 1) { this.shoot(spec, from, dir, inherit); continue; }
      const turn = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * VOLLEY_SPREAD;
      const share = { ...spec, damage: spec.damage * multiplier, mining: spec.mining * multiplier, tags: new Set(spec.tags) };
      this.shoot(share, from, dir.clone().applyAxisAngle(UP, turn), inherit);
    }
  }

  /** One direction of a volley: one intention, or its three strands when it has a formation. */
  private shoot(spec: IntentSpec, from: THREE.Vector3, dir: THREE.Vector3, inherit: THREE.Vector3) {
    const f = spec.formation;
    if (!f) { this.push(spec, from, dir, inherit); return; }
    for (let k = 0; k < 3; k++) {
      // the triangle's strands share its damage; a helix keeps full damage on strand 0 only
      const share = (f.triad ? TRIAD_SHARE : 1) * (f.spiral && k > 0 ? HELIX_SHARE : 1);
      const strand = { ...spec, damage: spec.damage * share, mining: spec.mining * share, tags: new Set(spec.tags) };
      this.push(strand, from, dir, inherit, strandOrbit(f, spec.flight, k));
    }
  }

  private push(spec: IntentSpec, from: THREE.Vector3, dir: THREE.Vector3, inherit: THREE.Vector3, shape?: OrbitShape) {
    const vel = dir.clone().normalize().multiplyScalar(spec.speed).addScaledVector(inherit, 0.5);
    const pos = from.clone();
    let orbit: Orbit | undefined;
    if (shape) {
      // a strand starts on its circle, so the first frame moves it no further than a frame would
      orbit = { ...shape, last: new THREE.Vector3() };
      orbitOffset(orbit, vel, 0, orbit.last);
      pos.add(orbit.last);
    }
    this.enqueue(spec, pos, vel, 0, orbit);
  }

  /** Adds an intention now, or after the walk when a hook launches it during the walk (the list must not change under it). */
  private enqueue(spec: IntentSpec, pos: THREE.Vector3, vel: THREE.Vector3, rebounds: number, orbit?: Orbit) {
    if (this.walking) this.launching.push({ spec, pos, vel, rebounds, orbit });
    else this.add(spec, pos, vel, rebounds, orbit);
  }

  private add(spec: IntentSpec, pos: THREE.Vector3, vel: THREE.Vector3, rebounds: number, orbit?: Orbit) {
    this.reserveIntentSlots();
    if(this.max<1)return;
    this.launch(spec, pos, vel, rebounds, orbit);
  }

  private launch(spec: IntentSpec, pos: THREE.Vector3, vel: THREE.Vector3, rebounds: number, orbit?: Orbit): Intent {
    const t: Intent = { spec, pos, vel, age: 0, phased: null, aim: null, aimT: 0, calm: null, rebounds, look: intentLook(spec), lookSpec: spec, inEl: null, orbit, flown: 0 };
    this.list.push(t);
    return t;
  }

  /** The rebound of an intention: the hooks see it, then its velocity is what they left. */
  private rebound(t: Intent, p: THREE.Vector3, normal: THREE.Vector3): IntentBounce {
    const b: IntentBounce = {
      intent: t.spec, x: p.x, y: p.y, z: p.z, vx: t.vel.x, vy: t.vel.y, vz: t.vel.z,
      nx: normal.x, ny: normal.y, nz: normal.z, bounce: t.rebounds, launch: [],
    };
    this.hooks.bounced?.(b);
    return b;
  }

  private visible(t: Intent): boolean {
    return !t.lifeHelix || t.lifeHelix.ribbon.strands[t.lifeHelix.strand].visibleTip;
  }

  private othersThan(t: Intent | undefined): number {
    return this.within(() => true) - (t && this.visible(t) ? 1 : 0);
  }

  within(test: (p: THREE.Vector3) => boolean): number {
    let n = 0;
    for (const t of this.list) if (this.visible(t) && test(t.pos)) n++;
    return n;
  }

  /**
   * Feeds every intention in flight to a light sink (render/dynamic-lights.ts): its place, its shell colour (a negative
   * one lights in ember, as its core does), and an energy that fades in at launch and out before its life ends, so a
   * shot never flashes (DECISIONS §15.1). A strand of a formation is a light of its own.
   */
  lightsInto(sink: IntentLightSink) {
    for (const t of this.list) {
      if(t.lifeHelix && !t.lifeHelix.ribbon.strands[t.lifeHelix.strand].visibleTip)continue;
      const life = t.orbit ? STRAND_LIFE : SHOT_LIFE;
      const fade = Math.min(1, t.age / LIGHT_FADE_IN) * Math.min(1, Math.max(0, (life - t.age) / LIGHT_FADE_OUT));
      if (!(fade > 0)) continue;
      // a negative intention is not a light (owner, 2026-12-06): only the positive ones give it
      if (t.spec.polarity === 'negative') continue;
      sink.add(t.pos.x, t.pos.y, t.pos.z, LIGHT_RADIUS, t.spec.color, LIGHT_ENERGY * fade);
    }
  }

  private steer(t: Intent, dt: number) {
    t.aimT -= dt;
    if (t.aimT <= 0) {
      t.aimT = AIM_EVERY;
      t.aim = t.spec.homingTarget === 'projection'
        ? this.hooks.nearestEnemy(t.pos, t.spec.unboundedProjectionHoming ? Infinity : AIM_RANGE_PROJECTION, t.spec.polarity)
        : this.hooks.nearestBlock(t.pos, AIM_RANGE);
    }
    if (!t.aim) return;
    const want = t.aim.clone().sub(t.pos);
    if (want.lengthSq() < 1e-6) return;
    const speed = t.vel.length();
    want.normalize().multiplyScalar(speed);
    t.vel.lerp(want, 1 - Math.exp(-t.spec.homing * dt));
  }

  update(dt: number) {
    const h = this.hooks;
    this.lifeHelixClock += dt;
    this.walking = true;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const t = this.list[i];
      t.age += dt;
      // A helix head's sole collision route is the visible curved trace in drawLifeHelix.
      if(t.lifeHelix)continue;
      if (t.age > t.spec.flight) t.vel.y -= t.spec.gravity * dt;
      if (t.spec.homing > 0) this.steer(t, dt);
      // an entry into water or lava: a practice may change the cell at once, and the element is read again
      let el = h.elementAt?.(t.pos.x, t.pos.y, t.pos.z) ?? null;
      if (el !== t.inEl) {
        if ((el === 'water' || el === 'lava') && h.entered) {
          h.entered(t.spec, t.pos.x, t.pos.y, t.pos.z, el);
          el = h.elementAt?.(t.pos.x, t.pos.y, t.pos.z) ?? null;
        }
        t.inEl = el;
      }
      // water drags an intention (it keeps going, slower); lava puts it out
      if (el === 'water') t.vel.multiplyScalar(Math.exp(-2.5 * dt));
      else if (el === 'lava') { h.quenched?.(t.pos); this.list.splice(i, 1); continue; }
      const step = t.vel.clone().multiplyScalar(dt);
      if (t.orbit) {
        // a strand moves with its intention and turns about it: the step also carries the change of its offset
        orbitOffset(t.orbit, t.vel, t.age, _off);
        step.add(_off).sub(t.orbit.last);
        t.orbit.last.copy(_off);
      }
      const dist = step.length();
      const flown = t.flown;
      t.flown += dist;
      let dead = false;

      // against loose cubes: push them
      // against projections: damage and knock them back
      if (h.touched?.(t.pos.x, t.pos.y, t.pos.z, t.spec.polarity, t.spec.mining, impactDamage(t.spec, flown, this.othersThan(t)), t)) { h.splash(t.pos, t.spec.color, true); this.list.splice(i, 1); continue; }
      if (h.shootLight?.(t.pos.x, t.pos.y, t.pos.z, t.spec.radius, t.spec.polarity)) { h.splash(t.pos, t.spec.color, false); this.list.splice(i, 1); continue; }
      const seen = h.enemyAt(t.pos.x, t.pos.y, t.pos.z, t.spec.radius, t.spec.polarity);
      const foe = seen >= 0 && t.calm && t.calm[0] === seen && t.age < t.calm[1] ? -1 : seen;
      if (foe >= 0) {
        const axis = h.mirrorAxis?.(foe) ?? null;
        const spec = atImpact(t.spec, flown, this.othersThan(t));
        h.hitEnemy(foe, t.vel, spec, t.pos);
        h.splash(t.pos, t.spec.color, true, spec.damage / t.spec.damage);
        h.hit('actor', foe, t.pos, NO_NORMAL, t.vel, spec);
        if (axis) {
          if (axis === 'x') t.vel.x = -t.vel.x; else t.vel.z = -t.vel.z;
          t.calm = [foe, t.age + MIRROR_CALM];
          continue;
        }
        this.list.splice(i, 1);
        continue;
      }
      // the Transcendent aura: a positive intention that did not hit a projection takes what is around it
      if (t.spec.absorb && t.spec.polarity === 'positive') this.absorb(t);
      const cube = h.debrisAt(t.pos.x, t.pos.y, t.pos.z, t.spec.radius);
      if (cube >= 0) {
        h.hitDebris(cube, t.vel, t.spec);
        h.splash(t.pos, t.spec.color, false);
        h.hit('cube', cube, t.pos, NO_NORMAL, t.vel, t.spec);
        dead = true;
      }

      // against the world: piercing through soft blocks, or phasing through any block
      if (!dead) {
        const ph = t.phased;
        if (ph && (Math.floor(t.pos.x) !== ph[0] || Math.floor(t.pos.y) !== ph[1] || Math.floor(t.pos.z) !== ph[2])) t.phased = null;
        const origin = t.pos.clone();
        const spectralCast = t.spec.tags.has(SPECTRAL_INTENT);
        let left = dist;
        while (!dead) {
          const skip = t.phased;
          const hit = raycastVoxels(
            (x, y, z) => !(skip && skip[0] === x && skip[1] === y && skip[2] === z) && (h.solid(x, y, z) || (spectralCast && !!h.spectralBoundary?.(x, y, z))),
            origin.x, origin.y, origin.z, step.x, step.y, step.z, left,
          );
          if (!hit) { t.pos.copy(origin).addScaledVector(step, dist ? left / dist : 0); break; }
          const hitPos = origin.clone().addScaledVector(step, dist ? hit.t / dist : 0);
          const normal = new THREE.Vector3(hit.nx, hit.ny, hit.nz);
          if ((spectralCast && h.spectralBoundary?.(hit.x, hit.y, hit.z)) || h.hitPanel?.(hitPos, normal, t.spec)) {
            h.splash(hitPos, t.spec.color, false);
            dead = true;
            break;
          }
          const pierceable = h.tier(hit.x, hit.y, hit.z) <= t.spec.pierceTier;
          const spectral = spectralCast && !!h.spectralPass?.(hit.x, hit.y, hit.z);
          const phase = !spectralCast && t.spec.phase > 0;
          const broke = h.hitBlock(hit, t.spec, t);
          h.splash(hitPos, t.spec.color, broke);
          h.hit('block', -1, hitPos, normal, t.vel, t.spec, hit);
          if (spectral || phase) {
            if (phase) t.spec = { ...t.spec, phase: t.spec.phase - 1 };
            t.phased = [hit.x, hit.y, hit.z];
            // step just inside the block, so the cell it left is never found again on its face
            origin.copy(hitPos).addScaledVector(step, dist ? PHASE_NUDGE / dist : 0);
            left -= hit.t + PHASE_NUDGE;
            t.pos.copy(origin);
            if (left <= 0) break;
          } else if (!spectralCast && broke && pierceable && t.spec.pierce > 0) {
            t.spec = { ...t.spec, pierce: t.spec.pierce - 1 };
            t.pos.copy(hitPos);
            break;
          } else if (!broke && t.spec.bounces > 0) {
            const along = t.vel.dot(normal);
            t.vel.addScaledVector(normal, -2 * along).multiplyScalar(BOUNCE_KEEP);
            t.spec = { ...t.spec, bounces: t.spec.bounces - 1 };
            t.rebounds += 1;
            t.pos.copy(hitPos).addScaledVector(normal, PHASE_NUDGE);
            const b = this.rebound(t, hitPos, normal);
            t.vel.set(b.vx, b.vy, b.vz);
            for (const l of b.launch) {
              const at = hitPos.clone().addScaledVector(normal, PHASE_NUDGE);
              this.enqueue(l.spec, at, new THREE.Vector3(l.vx, l.vy, l.vz), l.bounce);
            }
            break;
          } else dead = true;
        }
      }
      if (dead || t.age > (t.orbit ? STRAND_LIFE : SHOT_LIFE)) this.list.splice(i, 1);
    }
    this.drawLifeHelix();
    this.walking = false;
    for (const l of this.launching) this.add(l.spec, l.pos, l.vel, l.rebounds);
    this.launching = [];
    this.draw();
  }

  /** The aura of a positive intention (IntentSpec.absorb): it takes the destructible blocks in its sphere, and their
   *  armor adds to its damage; it also warms the nearest projection in the sphere, once per AURA_CALM. */
  private absorb(t: Intent) {
    const h = this.hooks;
    const r = t.spec.radius * (t.spec.absorb ?? 0);
    const armor = h.absorbAt?.(t.pos.x, t.pos.y, t.pos.z, r) ?? 0;
    if (armor > 0) t.spec = { ...t.spec, damage: t.spec.damage + armor };
    const foe = h.enemyAt(t.pos.x, t.pos.y, t.pos.z, r, 'positive');
    if (foe < 0) return;
    t.aura ??= new Map();
    if ((t.aura.get(foe) ?? -Infinity) > t.age) return;
    t.aura.set(foe, t.age + AURA_CALM);
    h.hitEnemy(foe, t.vel, atImpact(t.spec, t.flown, this.othersThan(t)), t.pos);
  }

  /** The look of every intention in flight, in the order drawn (for tests and the gallery). */
  looks(): IntentLook[] { return this.list.map(t => this.lookOf(t)); }

  /** The intention's look, rebuilt only when its spec is replaced (a spent pierce, phase or bounce). */
  private lookOf(t: Intent): IntentLook {
    if (t.lookSpec !== t.spec) { t.look = intentLook(t.spec); t.lookSpec = t.spec; }
    return t.look;
  }

  private draw() {
    let n = 0, s = 0;
    const flying = this.within(() => true);
    this.resonance?.begin();
    for (const t of this.list) {
      const others = flying - 1;
      if (t.spec.resonance && others > 0 && this.visible(t)) {
        this.resonance ??= new ResonanceView(this.scene, this.max);
        const size = t.lifeHelix ? t.spec.radius : Math.min(GROWN_RADIUS_MAX, this.lookOf(t).radius * visualScale(t.spec, t.flown) * resonanceScale(t.spec, others));
        this.resonance.add(t.pos, t.vel, size, t.age, others);
      }
      if(t.lifeHelix) continue;
      const look = t.spec.flightDamage || t.spec.resonance
        ? { ...intentLook(atImpact(t.spec, t.flown, others)), radius: this.lookOf(t).radius }
        : this.lookOf(t);
      // the shell, core, halo and trail follow the drawn size; the collision radius (spec.radius) stays as it was
      const r = Math.min(GROWN_RADIUS_MAX, look.radius * visualScale(t.spec, t.flown) * resonanceScale(t.spec, others));
      const neg = t.spec.polarity === 'negative';
      this.m.makeScale(r, r, r).setPosition(t.pos);
      this.mesh.setMatrixAt(s, this.m);
      this.mesh.setColorAt(s++, this.c.setHex(t.spec.color));
      // the trail: ghosts back along the flight, shrinking 0.8 → 0.2; never further back than it has flown.
      // An untinted intention trails ember (positive) or ash (negative); a tinted one trails its tint.
      const trail = t.spec.resonance && others > 0 ? RESONANCE_COLOR : t.spec.color === DEFAULT_SHELL || t.spec.color === DEFAULT_SHELL_NEGATIVE ? (neg ? TRAIL_NEGATIVE : TRAIL_POSITIVE) : t.spec.color;
      for (let k = 1; k <= look.ghosts; k++) {
        const back = Math.min(k * GHOST_DT, t.age);
        if (back <= 0) break;
        const f = 0.8 - 0.6 * (k - 1) / Math.max(1, look.ghosts - 1);
        this.g.copy(t.pos).addScaledVector(t.vel, -back);
        this.m.makeScale(r * f, r * f, r * f).setPosition(this.g);
        this.mesh.setMatrixAt(s, this.m);
        this.mesh.setColorAt(s++, this.c.setHex(trail));
      }
      // polarity is carried by the core and the halo, so an item that tints the shell never hides it:
      // positive is white-hot in a full ember halo; negative is a banked ember in a dimmer one
      this.m.makeScale(r * 0.55, r * 0.55, r * 0.55).setPosition(t.pos);
      this.core.setMatrixAt(n, this.m);
      this.core.setColorAt(n, neg ? CORE_NEGATIVE : CORE_POSITIVE);
      const grown = Math.max(1, visualScale(t.spec, t.flown));
      const h = Math.max(r * 1.25, r * look.halo / Math.sqrt(grown));
      this.m.makeScale(h, h, h).setPosition(t.pos);
      this.halo.setMatrixAt(n, this.m);
      this.halo.setColorAt(n, this.c.setScalar(look.glow * (neg ? HALO_NEGATIVE : 1)));
      n++;
    }
    this.resonance?.end();
    this.mesh.count = s;
    this.core.count = n;
    this.halo.count = n;
    for (const m of this.meshes) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
