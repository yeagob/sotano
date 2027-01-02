import { SPECTRAL_INTENT } from './spectral';
// Weapons that replace the intention, Isaac-style (docs/architecture/WEAPONS.md): the blade of
// Cut Ties with Toxic Relationships, the charged breath of Remember Breathing, and the great cut of both together. They only act
// through the host (the game), so every block and actor they touch goes through the shared
// damage pipeline and its events. No randomness: particles go through the host (core/fx).

import * as THREE from 'three';
import { pal } from '../content/palette';
import { COPIED } from '../content/items/affirmation';
import type { Stats } from '../core/stats';
import type { Formation, IntentBounce, IntentSpec, WeaponId } from '../game/events';
import { raycastVoxels, type VoxelHit } from '../physics/raycast';
import { castOrigin } from '../entities/stance';
import { fadeNearCamera } from './near-fade';
import { BASE_RADIUS, orbitOffset, strandOrbit, volleyShare, VOLLEY_SPREAD, HELIX_SHARE, TRIAD_SHARE, INTENT_KNOCK, flightDamage } from './intents';
import type { Polarity } from './polarity';

export interface WeaponTarget { id: number; x: number; y: number; z: number; hw: number; h: number }

export interface WeaponHost {
  hostile?: boolean;
  spectralPass?(x: number, y: number, z: number): boolean;
  spectralBoundary?(x: number, y: number, z: number): boolean;
  stats(): Stats;
  beamStats?(): Stats;
  /** The camera: eye position and the (unit) direction you look at. */
  eye(): THREE.Vector3;
  forward(): THREE.Vector3;
  /** Left button held, and nothing else (an item being held up) blocks casting. */
  casting(): boolean;
  /** The shot a beam is cast with: emits `fire` (intentFromStats) and returns its spec; null if a hook cancelled it. */
  shot(): IntentSpec | null;
  /** Consume Patience after a successful beam release, before the ray shape freezes. */
  patienceBeam?(): boolean;
  /** Emits `strike`; null if a hook cancelled it. `intent` is the shot the stroke carries (its tags, volley and shape). */
  /** The stroke's polarity travels with it: a cut or a breath reads it to decide what its loose cubes do. */
  strike(weapon: WeaponId, damage: number, mining: number, reach: number, intent?: IntentSpec): { damage: number; mining: number; reach: number; tags: Set<string>; polarity: Polarity } | null;
  /** The nearest solid block within `range` of the point (its centre), or null. */
  nearestBlock(x: number, y: number, z: number, range: number): { x: number; y: number; z: number } | null;
  solid(x: number, y: number, z: number): boolean;
  /** A world block that weapons can break (not air, not unbreakable). */
  breakable(x: number, y: number, z: number): boolean;
  tier?(x: number, y: number, z: number): number;
  /** Positive intention aura consumes destructible blocks and returns their armor. */
  absorbAt?(x: number, y: number, z: number, radius: number): number;
  /** Cut a block clean (full HP, kind 'cut'). */
  cut(x: number, y: number, z: number, source: string): void;
  /** Damage a block (kind 'beam'); true if it broke. */
  burn(x: number, y: number, z: number, amount: number, source: string, face?: { x: number; y: number; z: number }): boolean;
  /** A solid block the stroke cannot break still answers it: the beam and the great cut call this
   *  where they reach one (the alembic brews at it, as it does for a shot). Most blocks ignore it. */
  answer(x: number, y: number, z: number): void;
  /** Projections hostile to the player, alive and materialised. */
  targets(): WeaponTarget[];
  /** Optional placement on a beam contact; returning true ends this activation's copy budget. */
  affirmBeam?(hit: VoxelHit): boolean;
  shield?(from: THREE.Vector3, to: THREE.Vector3): { id: number; at: THREE.Vector3 } | null;
  hit(id: number, damage: number, kx: number, kz: number, source: string, intent?: IntentSpec, at?: THREE.Vector3): void;
  /** Transform a reflected beam with the same rebound hooks as a projectile. */
  bounced?(event: IntentBounce): void;
  /** Notify the first contact with a block during this cast. */
  beamBlockHit?(hit: VoxelHit, point: THREE.Vector3, dir: THREE.Vector3, intent: IntentSpec): void;
  /** Optional: the beam's path this tick and its damage, for a body that is not a voxel or a target (the worm, #648). */
  sweep?(points: readonly THREE.Vector3[], damage: number): void;
  clearProjectiles(inside: (x: number, y: number, z: number) => boolean): void;
  /** Destroys the loose cubes for which `inside` is true (bombs in reach go off): a strike never
   *  leaves the rubble it made standing in the way. */
  clearCubes(inside: (x: number, y: number, z: number) => boolean, chargedThisBreath?: Set<number>): void;
  /** Like `clearCubes`, but each cube is shown cut in two along the stroke (`along` runs down the
   *  blade's path, `across` is the normal of the cut plane). */
  sliceCubes(inside: (x: number, y: number, z: number) => boolean, along: THREE.Vector3, across: THREE.Vector3): void;
  /** A positive stroke's loose cubes (issue #641): each cube `reach` returns a push direction for gets the rule a
   *  positive intention gives it (placed back into a solid neighbour's cell, else pushed with `knock`). `index` is the
   *  cube's slot, so a caller can count a cube once. Nothing is destroyed here, bombs included: they are only pushed. */
  touchCubes(reach: (x: number, y: number, z: number, index: number) => THREE.Vector3 | null, knock: number, chargedThisBreath?: Set<number>): void;
  particles(x: number, y: number, z: number, color: number, n: number, speed: number, size: number): void;
  shake(seconds: number): void;
  /** Hands: a casting push, and the glow of a charge (0 → 1). */
  swingHands(): void;
  chargeHands(k: number): void;
  sound(name: 'swish' | 'charged' | 'beam' | 'greatcut'): void;
}

export interface Weapon {
  readonly id: WeaponId;
  update(dt: number): void;
  dispose(): void;
}

const UP = new THREE.Vector3(0, 1, 0);

/** Seconds to charge the beam and the great cut: fire-rate items charge faster, like Brimstone. */
export const chargeTime = (s: Stats) => Math.min(2, Math.max(0.35, 2.7 / s.fireRate));

/** Distance from point p to the segment a→b. */
function segDist(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1)));
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}

function glowMaterial(color: number, opacity: number) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
}

// ───────────────────────── Cut Ties with Toxic Relationships: the blade ─────────────────────────

/** Half-angle of the blade's cone. */
const BLADE_HALF_ANGLE = (55 * Math.PI) / 180;
const BLADE_SHOW = 0.18;
const SLASH_TILT = 0.45;
/** Reach caps, so `size` items grow the weapons without making a single strike unbounded. */
export const BLADE_MAX_REACH = 6;
export const GREATCUT_MAX_REACH = 18;

const shade = (host: WeaponHost, key: Parameters<typeof pal>[0]) => pal(host.hostile ? (key === 'light.core' ? 'attack.red.base' : 'attack.red.dim') : key);

export class Blade implements Weapon {
  readonly id = 'blade' as const;
  private cooldown = 0;
  private shown = 0;
  private arc: THREE.Mesh;
  private side = 1;

  constructor(private scene: THREE.Scene, private host: WeaponHost) {
    // a crescent of light lying in the plane of the swing
    const geo = new THREE.RingGeometry(0.55, 1, 28, 1, Math.PI / 2 - BLADE_HALF_ANGLE, BLADE_HALF_ANGLE * 2);
    geo.rotateX(-Math.PI / 2);
    this.arc = new THREE.Mesh(geo, glowMaterial(shade(this.host, 'light.hot'), 0.8));
    this.arc.visible = false;
    scene.add(this.arc);
  }

  update(dt: number) {
    this.cooldown -= dt;
    if (this.shown > 0) {
      this.shown = Math.max(0, this.shown - dt);
      const k = this.shown / BLADE_SHOW;
      (this.arc.material as THREE.MeshBasicMaterial).opacity = 0.8 * k;
      this.arc.rotateY(this.side * dt * 5);
      this.arc.visible = this.shown > 0;
    }
    if (this.cooldown <= 0 && this.host.casting()) this.swing();
  }

  private swing() {
    const s = this.host.stats();
    const ev = this.host.strike('blade', s.damage * 3, s.mining, Math.min(BLADE_MAX_REACH, 2.5 * s.size));
    this.cooldown = 1 / (s.fireRate * 0.8);
    if (!ev) return;
    const eye = this.host.eye(), f = this.host.forward(), r = ev.reach, cos = Math.cos(BLADE_HALF_ANGLE);
    const inCone = (x: number, y: number, z: number, pad: number) => {
      const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.hypot(dx, dy, dz);
      if (d > r + pad) return false;
      return d < 0.6 + pad || (dx * f.x + dy * f.y + dz * f.z) / d >= cos;
    };
    // every breakable block in the cone is cut loose
    const ri = Math.ceil(r);
    for (let z = Math.floor(eye.z) - ri; z <= Math.floor(eye.z) + ri; z++)
      for (let y = Math.floor(eye.y) - ri; y <= Math.floor(eye.y) + ri; y++)
        for (let x = Math.floor(eye.x) - ri; x <= Math.floor(eye.x) + ri; x++)
          if (inCone(x + 0.5, y + 0.5, z + 0.5, 0) && this.host.breakable(x, y, z)) this.host.cut(x, y, z, 'blade');
    for (const t of this.host.targets()) {
      if (!inCone(t.x, t.y + t.h / 2, t.z, t.hw)) continue;
      const l = Math.hypot(t.x - eye.x, t.z - eye.z) || 1;
      this.host.hit(t.id, ev.damage, (t.x - eye.x) / l, (t.z - eye.z) / l, 'blade');
    }
    this.host.clearProjectiles((x, y, z) => inCone(x, y, z, 0.2));
    // the stroke runs across the aim, tilted like a diagonal slash; the cut halves leave perpendicular to it
    const right = new THREE.Vector3().crossVectors(f, UP).normalize();
    const along = right.clone().multiplyScalar(Math.cos(SLASH_TILT)).addScaledVector(UP, -this.side * Math.sin(SLASH_TILT)).normalize();
    if (ev.polarity === 'positive') {
      // a positive stroke mends or pushes the rubble in its cone, once per cube (the host visits each cube once) (issue #641)
      this.host.touchCubes((x, y, z) => (inCone(x, y, z, 0.2) ? f : null), INTENT_KNOCK);
    } else this.host.sliceCubes((x, y, z) => inCone(x, y, z, 0.2), along, new THREE.Vector3().crossVectors(f, along).normalize());
    // the visual: a crescent from one side to the other, alternating
    this.side = -this.side;
    this.arc.position.copy(eye).addScaledVector(UP, -0.25);
    this.arc.lookAt(eye.clone().add(f));
    this.arc.rotateY(Math.PI);
    this.arc.rotateZ(this.side * 0.25);
    this.arc.scale.setScalar(r);
    this.arc.visible = true;
    this.shown = BLADE_SHOW;
    this.host.swingHands();
    this.host.sound('swish');
  }

  dispose() { this.scene.remove(this.arc); this.arc.geometry.dispose(); }
}

// ───────────────────────── charge (shared by the beam and the great cut) ─────────────────────────

class Charge {
  k = 0;
  private full = false;
  /** `glow` shows the charge (0 → 1): the hands by default; the breath gathers it at the mouth instead. */
  constructor(private host: WeaponHost, private slower = 1, private glow: (k: number) => void = k => host.chargeHands(k),
    private readStats: () => Stats = () => host.stats()) {}

  /** A cancelled strike gives the charge back. */
  refund() { this.k = 1; this.full = true; }

  /** Returns true on the frame the button is released with a full charge. */
  update(dt: number, busy: boolean): boolean {
    if (!busy && this.host.casting()) {
      this.k = Math.min(1, this.k + dt / (chargeTime(this.readStats()) * this.slower));
      if (this.k >= 1 && !this.full) { this.full = true; this.host.sound('charged'); }
      this.glow(this.k);
      return false;
    }
    const release = this.k >= 1;
    this.k = 0; this.full = false;
    this.glow(0);
    return release;
  }
}

// ───────────────────────── Remember Breathing: the breath ─────────────────────────

const BEAM_TIME = 1;
const BEAM_TICK = 0.1;
/** One tick per tenth second, with the original 1s at base straight flight and an upper bound. */
export const beamDuration = (flight: number) => Math.min(6, Math.max(BEAM_TICK, BEAM_TIME * flight / 0.5));
export const BEAM_MAX_BASE = 3;
const BEAM_REACH = 24;
/** Most rays of one cast: a fan of beams, each three strands when it has a formation. */
export const BEAM_MAX_RAYS = 24;
/** Homing: a projection within this many blocks of a ray, inside a cone of BEAM_CONE; a block within BEAM_BLOCK_RANGE. */
const BEAM_PROJECTION_RANGE = 8;
const BEAM_CONE = (25 * Math.PI) / 180;
const BEAM_BLOCK_RANGE = 6;
/** The breath leaves the mouth: the middle of the body, BEAM_MOUTH_DROP below the eye. Never a hand. */
export const BEAM_MOUTH_DROP = 0.12;
export const BEAM_WIDTH = 0.09;
/** Strands (Rule of Three, Spiral Growth) are thinner than the beam; the halo is wider than the body, the core narrower. */
const STRAND_WIDTH = 0.6;
export const HALO_WIDTH = 1.9;
export const CORE_WIDTH = 0.42;
/** A ray hits a projection whose body lies within its half-width plus this many blocks. */
const BEAM_PAD = 0.35;
/** A spiral strand (Spiral Growth alone) circles its beam at this radius, one turn per block. */
export const BEAM_HELIX_R = 0.15;
export const BEAM_HELIX_EASE = 3;
const BEAM_STEP = 0.5;
const BEAM_AIM_EVERY = 0.15;
const BEAM_BEND = (2 * Math.PI) / 180;
const BEAM_SPEED = 16;

/** The breath's look (the visual layer only; the ticks never read it). Rings along each drawn tube, sides of each ring. */
const BREATH_RINGS = 40;
const BREATH_SIDES = 8;
/** The breath leaves the mouth thin and opens to its full width over this many blocks: long enough in first person that
 *  the part nearest the eye stays a thread and does not fill the screen. */
const BREATH_FLARE = 3;
const BREATH_THIN = 0.12;
/** The drawn tube trails the aim: point i follows at 60 / (1 + i × BREATH_LAG) per second, so the far end lags and the breath bends as you turn. */
const BREATH_FOLLOW = 60;
const BREATH_LAG = 0.22;
/** A shimmer of the tube's middle, in blocks; positional only, so it never flashes. */
const BREATH_SHIMMER = 0.012;
/** Swell at release and fade at the end, in seconds: the width eases, the brightness never flashes. */
const BREATH_IN = 0.08;
const BREATH_OUT = 0.3;
/** The light gathered at the mouth: drawn this far ahead of it, at most this wide, breathing at 2 Hz when full (under the 3 Hz rule). */
const ORB_AHEAD = 0.32;
const ORB_SIZE = 0.07;
const ORB_FULL_HZ = 2;
const IMPACT_SIZE = 0.7;
const BREATH_SLOTS = BEAM_MAX_RAYS + Math.ceil(BEAM_MAX_RAYS / 3);

/** One cast ray: where it starts, where it points (before homing), and the share of the shot it carries. */
export interface BeamRay { origin: THREE.Vector3; dir: THREE.Vector3; share: number }
/** What a beam takes from its shot at release (frozen): the fan, the strands and the homing. */
export interface BeamShape {
  readonly patience?: boolean;
  readonly volley: number;
  readonly leadVolleyShare?: number;
  readonly twoHands?: boolean;
  readonly formation?: Formation;
  readonly homing: number;
  readonly homingTarget: 'block' | 'projection';
  readonly unboundedProjectionHoming?: boolean;
  readonly speed?: number;
}

/** The mouth: the middle of the body, a little below the eye. Every ray of the breath starts here (strands on their orbits round it). */
export function beamMouth(eye: THREE.Vector3): THREE.Vector3 {
  return eye.clone().addScaledVector(UP, -BEAM_MOUTH_DROP);
}

/**
 * The rays of one cast `elapsed` seconds after release. They leave the mouth (beamMouth) and aim at `end`, where the
 * eye's own ray ends (the crosshair). Fan: beam k > 0 turns around up by ±ceil(k/2) × VOLLEY_SPREAD at VOLLEY_SHARE.
 * Formation: each beam becomes three strands on their orbits (age = elapsed). Pure: the same inputs give the same rays.
 */
export function beamRays(shape: BeamShape, eye: THREE.Vector3, _forward: THREE.Vector3, end: THREE.Vector3, elapsed: number): BeamRay[] {
  const mouth = beamMouth(eye);
  if (shape.patience) {
    const aim = end.clone().sub(mouth).normalize();
    return Array.from({ length: 7 }, (_, k) => ({ origin: mouth.clone(), dir: aim.clone().applyAxisAngle(UP, (k - 3) * .065), share: 1 / 7 }));
  }
  const right = _forward.clone().cross(UP).normalize();
  const f = shape.formation, per = f ? 3 : 1;
  const beams = Math.min(Math.max(1, Math.round(shape.volley)), BEAM_MAX_BASE, Math.floor(BEAM_MAX_RAYS / per));
  const out: BeamRay[] = [];
  for (let k = 0; k < beams; k++) {
    const origin = shape.twoHands && k < 2 ? castOrigin(eye, right, k === 0 ? -1 : 1, _forward) : mouth;
    const aim = end.clone().sub(origin).normalize();
    const turn = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * VOLLEY_SPREAD;
    const dir = k === 0 ? aim : aim.clone().applyAxisAngle(UP, turn);
    const beam = volleyShare(shape, k);
    if (!f) { out.push({ origin: origin.clone(), dir, share: beam }); continue; }
    for (let j = 0; j < 3; j++) {
      const strand = (f.triad ? TRIAD_SHARE : 1) * (f.spiral && j > 0 ? HELIX_SHARE : 1);
      const off = new THREE.Vector3();
      orbitOffset(strandOrbit(f, BEAM_TIME, j), dir, elapsed, off);
      out.push({ origin: origin.clone().add(off), dir: dir.clone(), share: beam * strand });
    }
  }
  return out;
}

export interface BeamPath { points: THREE.Vector3[]; hit: VoxelHit | null }

export function clipAtShield(path: BeamPath, shield: (a: THREE.Vector3, b: THREE.Vector3) => { id: number; at: THREE.Vector3 } | null): { id: number; at: THREE.Vector3 } | null {
  const pts = path.points;
  for (let k = 0; k + 1 < pts.length; k++) {
    const met = shield(pts[k], pts[k + 1]);
    if (!met) continue;
    pts.length = k + 1;
    const last = pts[k];
    pts.push(met.at.distanceToSquared(last) > 1e-6 ? met.at.clone() : last.clone().add(new THREE.Vector3(0, 0, 1e-3)));
    path.hit = null;
    return met;
  }
  return null;
}

export function beamPath(
  origin: THREE.Vector3, dir: THREE.Vector3, reach: number, homing: number, speed: number,
  solid: (x: number, y: number, z: number) => boolean,
  aimAt: (p: THREE.Vector3, d: THREE.Vector3) => THREE.Vector3 | null,
): BeamPath {
  const d = dir.clone().normalize();
  if (!(homing > 0)) {
    const hit = raycastVoxels(solid, origin.x, origin.y, origin.z, d.x, d.y, d.z, reach);
    return { points: [origin.clone(), origin.clone().addScaledVector(d, hit ? hit.t : reach)], hit };
  }
  const v = Math.max(1e-3, speed);
  const turn = 1 - Math.exp((-homing * BEAM_STEP) / v);
  const every = BEAM_AIM_EVERY * v;
  const p = origin.clone(), points = [origin.clone()], bent = d.clone();
  let travelled = 0, sinceAim = every, want: THREE.Vector3 | null = null;
  while (travelled < reach - 1e-9) {
    if (travelled > 0) {
      if (sinceAim >= every - 1e-9) { sinceAim = 0; want = aimAt(p, d); }
      if (want) {
        const to = want.clone().sub(p);
        if (to.lengthSq() > 1e-6) {
          const nd = d.clone().lerp(to.normalize(), turn);
          if (nd.lengthSq() > 1e-9) d.copy(nd.normalize());
        }
      }
      if (d.angleTo(bent) > BEAM_BEND) { points.push(p.clone()); bent.copy(d); }
    }
    const step = Math.min(BEAM_STEP, reach - travelled);
    const hit = raycastVoxels(solid, p.x, p.y, p.z, d.x, d.y, d.z, step);
    if (hit) {
      p.addScaledVector(d, hit.t);
      points.push(p.clone());
      return { points, hit };
    }
    p.addScaledVector(d, step);
    travelled += step;
    sinceAim += step;
  }
  points.push(p.clone());
  return { points, hit: null };
}

function pathDistance(q: THREE.Vector3, points: THREE.Vector3[]): { dist: number; piece: number } {
  let dist = Infinity, piece = 0;
  for (let s = 0; s + 1 < points.length; s++) {
    const dd = segDist(q, points[s], points[s + 1]);
    if (dd < dist) { dist = dd; piece = s; }
  }
  return { dist, piece };
}

interface Seg { points: THREE.Vector3[]; strand: boolean; hit: boolean; helix: { phase: number; spin: number } | null }
interface HelixSlot { core: THREE.Mesh; halo: THREE.Mesh; coreHelix: THREE.BufferGeometry; haloHelix: THREE.BufferGeometry }
type BreathLayer = 'halo' | 'body' | 'core';
/** One drawn tube of the breath: three layers on one path (halo, body, core), the points it shows (they trail the aim) and its impact glow. */
interface BreathSlot { layers: [BreathLayer, THREE.Mesh][]; shown: THREE.Vector3[] | null; impact: THREE.Sprite }

export function helixRadiusAt(z: number): number {
  const k = Math.min(1, Math.max(0, z / BEAM_HELIX_EASE));
  return BEAM_HELIX_R * k * k * (3 - 2 * k);
}

class Helix extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  getPoint(t: number, out: THREE.Vector3 = new THREE.Vector3()) {
    const z = t * BEAM_REACH, a = z * Math.PI * 2, r = helixRadiusAt(z);
    return out.set(r * Math.cos(a), r * Math.sin(a), z);
  }
}

function helixGeometry(radius: number): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new Helix(), BEAM_REACH * 16, radius, 6, false);
}

/** A geometry with the buffers of `src` (shared, not copied) and a draw range of its own. */
function sharedView(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(src.attributes)) g.setAttribute(name, src.getAttribute(name) as THREE.BufferAttribute);
  g.setIndex(src.getIndex());
  return g;
}

const smoothstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How wide the breath is `s` blocks from the mouth, as a share of its full width: thin at the lips, open after BREATH_FLARE. */
export function breathTaper(s: number): number {
  return BREATH_THIN + (1 - BREATH_THIN) * smoothstep(0, BREATH_FLARE, s);
}

/** `n` points evenly spaced along a smooth curve through `points` (a straight pair stays straight). */
export function breathCurve(points: THREE.Vector3[], n: number): THREE.Vector3[] {
  if (points.length < 3) {
    const a = points[0], b = points[points.length - 1];
    return Array.from({ length: n }, (_, i) => a.clone().lerp(b, i / (n - 1)));
  }
  return new THREE.CatmullRomCurve3(points, false, 'centripetal').getSpacedPoints(n - 1);
}

/** An open tube of BREATH_RINGS rings, its positions written every frame (writeTube). */
function tubeGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const ring = BREATH_SIDES + 1;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BREATH_RINGS * ring * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const index: number[] = [];
  for (let i = 0; i + 1 < BREATH_RINGS; i++) for (let j = 0; j < BREATH_SIDES; j++) {
    const a = i * ring + j, b = a + ring;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  g.setIndex(index);
  return g;
}

/** Writes a tube of radius `radius(i)` round the points (one ring per point), with frames carried along the curve so it never twists. */
function writeTube(g: THREE.BufferGeometry, pts: THREE.Vector3[], radius: (i: number) => number) {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
    t.copy(c).sub(a);
    if (t.lengthSq() < 1e-12) t.set(0, 0, 1);
    t.normalize();
    if (i === 0) {
      n.copy(Math.abs(t.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).cross(t).normalize();
    } else {
      n.addScaledVector(t, -n.dot(t));
      if (n.lengthSq() < 1e-12) n.copy(Math.abs(t.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).cross(t);
      n.normalize();
    }
    b.crossVectors(t, n);
    const r = radius(i);
    for (let j = 0; j <= BREATH_SIDES; j++) {
      const a2 = (j / BREATH_SIDES) * Math.PI * 2;
      v.copy(pts[i]).addScaledVector(n, Math.cos(a2) * r).addScaledVector(b, Math.sin(a2) * r);
      pos.setXYZ(i * (BREATH_SIDES + 1) + j, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true;
  g.computeBoundingSphere();
}

/** A soft round glow as a texture of its own (no canvas, so it builds headless too): white in the middle, gone at the edge. */
function glowTexture(): THREE.DataTexture {
  const size = 32, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
    const a = Math.max(0, 1 - d);
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(255 * a * a);
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.needsUpdate = true;
  return tex;
}

function glowSprite(tex: THREE.Texture, color: number): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.visible = false;
  s.frustumCulled = false;
  return s;
}

const HELIX_SLOTS = BEAM_MAX_RAYS;

export class Beam implements Weapon {
  readonly id = 'beam' as const;
  private charge: Charge;
  private firing = 0;
  private tick = 0;
  private ticksLeft = 0;
  private tickCount = 0;
  private duration = BEAM_TIME;
  private shotSpec: IntentSpec | null = null;
  private touchedBlocks = new Set<string>();
  private chargedCubes = new Set<number>(); // shared by all rays and ticks of one breath
  private auraBonus = new Map<number, number>();
  private auraWarm = new Map<string, number>();
  private spec = { damage: 0, mining: 0, reach: BEAM_REACH };
  private affirmed = false;
  private positive = false;
  /** The shot's knock: how hard a positive breath pushes a loose cube (issue #641). */
  private knock = 0;
  private shape: BeamShape = { volley: 1, homing: 0, homingTarget: 'block' };
  /** What the last tick cast, from the mouth or the hands when both are used. */
  private segs: Seg[] = [];
  private helixSlots: HelixSlot[] = [];
  private breathSlots: BreathSlot[] = [];
  private helixSrc: THREE.TubeGeometry[];
  private helixSizeScale = 1;
  private mats: Record<BreathLayer, THREE.MeshBasicMaterial>;
  private helixMats: { core: THREE.MeshBasicMaterial; halo: THREE.MeshBasicMaterial };
  private glow: THREE.DataTexture;
  /** The light that gathers at the mouth while you charge and pours out while the breath runs. */
  private orb: THREE.Sprite;
  private chargeK = 0;
  private clock = 0;
  private tmp = new THREE.Vector3();

  constructor(private scene: THREE.Scene, private host: WeaponHost) {
    this.charge = new Charge(host, 1, k => { this.chargeK = k; }, () => host.beamStats?.() ?? host.stats());
    // the halo is additive and wide, the body a solid colour that reads on any wall, the core the light itself (the Brimstone's three layers)
    this.mats = {
      halo: fadeNearCamera(glowMaterial(shade(this.host, 'path.will.glow'), 0.35)),
      body: fadeNearCamera(new THREE.MeshBasicMaterial({ color: shade(this.host, 'path.will.base'), transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, fog: false })),
      core: fadeNearCamera(glowMaterial(shade(this.host, 'light.core'), 0.95)),
    };
    this.helixMats = { core: fadeNearCamera(glowMaterial(shade(this.host, 'light.core'), 0.95)), halo: fadeNearCamera(glowMaterial(shade(this.host, 'path.will.glow'), 0.35)) };
    const strandR = BEAM_WIDTH * STRAND_WIDTH;
    this.helixSrc = [helixGeometry(strandR), helixGeometry(strandR * HALO_WIDTH)];
    this.glow = glowTexture();
    this.orb = glowSprite(this.glow, shade(this.host, 'light.hot'));
    scene.add(this.orb);
  }

  /** Refresh strand thickness at cast time; the orbital radius must remain unchanged. */
  private prepareHelixSize(scale: number) {
    if (scale === this.helixSizeScale) return;
    for (const s of this.helixSlots) {
      this.scene.remove(s.core, s.halo);
      s.coreHelix.dispose();
      s.haloHelix.dispose();
    }
    this.helixSlots = [];
    for (const g of this.helixSrc) g.dispose();
    const r = BEAM_WIDTH * STRAND_WIDTH * scale;
    this.helixSrc = [helixGeometry(r), helixGeometry(r * HALO_WIDTH)];
    this.helixSizeScale = scale;
  }

  private helixSlot(n: number): HelixSlot | null {
    if (n < this.helixSlots.length) return this.helixSlots[n];
    if (n >= HELIX_SLOTS) return null;
    const coreHelix = sharedView(this.helixSrc[0]), haloHelix = sharedView(this.helixSrc[1]);
    const core = new THREE.Mesh(coreHelix, this.helixMats.core), halo = new THREE.Mesh(haloHelix, this.helixMats.halo);
    core.frustumCulled = halo.frustumCulled = false;
    core.visible = halo.visible = false;
    this.scene.add(core, halo);
    const s = { core, halo, coreHelix, haloHelix };
    this.helixSlots.push(s);
    return s;
  }

  private breathSlot(n: number): BreathSlot | null {
    if (n < this.breathSlots.length) return this.breathSlots[n];
    if (n >= BREATH_SLOTS) return null;
    const order: Record<BreathLayer, number> = { halo: 1, body: 2, core: 3 };
    const layers = (['halo', 'body', 'core'] as const).map(l => {
      const m = new THREE.Mesh(tubeGeometry(), this.mats[l]);
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = order[l];
      m.userData.breath = l;
      this.scene.add(m);
      return [l, m] as [BreathLayer, THREE.Mesh];
    });
    const impact = glowSprite(this.glow, shade(this.host, 'light.hot'));
    this.scene.add(impact);
    const s: BreathSlot = { layers, shown: null, impact };
    this.breathSlots.push(s);
    return s;
  }

  update(dt: number) {
    this.clock += dt;
    if (this.charge.update(dt, this.firing > 0)) this.release();
    if (this.firing <= 0) { this.drawOrb(); return; }
    this.firing -= dt;
    this.tick -= dt;
    // a fixed accumulator: exactly BEAM_TICKS ticks per beam, whatever the frame rate
    while (this.tick <= 0 && this.ticksLeft > 0) {
      this.tick += BEAM_TICK;
      const i = this.tickCount - this.ticksLeft;
      this.ticksLeft--;
      this.doTick(i);
    }
    if (this.ticksLeft <= 0 && this.firing < 0) this.firing = 0;
    if (this.firing <= 0) this.hideAll(); else this.draw(dt);
    this.drawOrb();
  }

  /** The shot becomes a breath: `fire` first (a cancelled shot gives the charge back), then `strike`. */
  private release() {
    const shot = this.host.shot();
    if (!shot) { this.charge.refund(); return; }
    const ev = this.host.strike('beam', shot.damage, shot.mining * 2, BEAM_REACH, shot);
    if (!ev) { this.charge.refund(); return; }
    this.spec = { damage: ev.damage, mining: ev.mining, reach: ev.reach };
    this.shotSpec = { ...shot, damage: ev.damage, mining: ev.mining, tags: new Set([...shot.tags, ...ev.tags]) };
    if (shot.formation?.spiral) this.prepareHelixSize(shot.radius / BASE_RADIUS);
    this.touchedBlocks.clear();
    this.chargedCubes.clear();
    this.auraBonus.clear();
    this.auraWarm.clear();
    this.affirmed = false;
    this.positive = shot.polarity === 'positive';
    this.knock = shot.knock;
    this.shape = Object.freeze({ patience: this.host.patienceBeam?.(), volley: Math.max(shot.volley, this.host.stats().twinCast >= 1 ? 2 : 1), twoHands: this.host.stats().twinCast >= 1, formation: shot.formation, homing: shot.homing, homingTarget: shot.homingTarget, leadVolleyShare: shot.leadVolleyShare, unboundedProjectionHoming: shot.unboundedProjectionHoming, speed: shot.speed });
    this.duration = beamDuration(shot.flight);
    this.firing = this.duration;
    this.tick = 0;
    this.tickCount = Math.ceil(this.duration / BEAM_TICK);
    this.ticksLeft = this.tickCount;
    this.segs = [];
    for (const s of this.breathSlots) s.shown = null;
    this.host.sound('beam');
  }

  private doTick(i: number) {
    const eye = this.host.eye(), f = this.host.forward();
    const elapsed = i * BEAM_TICK;
    const solid = (x: number, y: number, z: number) => this.host.solid(x, y, z);
    const crosshair = raycastVoxels(solid, eye.x, eye.y, eye.z, f.x, f.y, f.z, BEAM_REACH);
    const aim = eye.clone().addScaledVector(f, crosshair ? crosshair.t : BEAM_REACH);
    const targets = this.host.targets();
    const rays = beamRays(this.shape, eye, f, aim, elapsed);
    const trace = (origin: THREE.Vector3, dir: THREE.Vector3) => beamPath(
      origin, dir, this.spec.reach, this.shape.homing, this.shape.speed ?? BEAM_SPEED, solid, (p, d) => this.aimAt(p, d, targets),
    );
    const paths: BeamPath[] = [];
    const segs: Seg[] = [];
    const formation = this.shape.formation;
    // Each queue entry is a physical segment. Branches from rebound hooks have a hard ceiling;
    // no projectile is spawned per tick and no reflected path is simulated but left undrawn.
    type Pending = { rayId: number; origin: THREE.Vector3; dir: THREE.Vector3; reach: number; flown: number; ignore: Set<string>; spec: IntentSpec; bounce: number; seen: Set<number> };
    const pending: Pending[] = rays.map((ray, rayId) => ({
      rayId,
      origin: ray.origin, dir: ray.dir, reach: this.spec.reach, flown: 0, ignore: new Set<string>(),
      spec: { ...this.shotSpec!, damage: this.spec.damage * ray.share + (this.auraBonus.get(rayId) ?? 0), mining: this.spec.mining * ray.share,
        tags: new Set(this.shotSpec!.tags) },
      bounce: 0, seen: new Set<number>(),
    }));
    const blockContacts: { hit: VoxelHit; point: THREE.Vector3; dir: THREE.Vector3; intent: IntentSpec }[] = [];
    const spectralCast = this.shotSpec!.tags.has(SPECTRAL_INTENT);
    const spectralPaths = new Map<number, Seg>();
    const segmentLimit = spectralCast ? Math.min(16384, BEAM_MAX_RAYS * (2 + Math.ceil(this.spec.reach * 3))) : BEAM_MAX_RAYS * 2;
    let segments = 0, auraSamples = 0;
    while (pending.length && segments++ < segmentLimit) {
      const current = pending.shift()!;
      if (current.reach <= 1e-5 || current.dir.lengthSq() < 1e-10) continue;
      // A bounce consumes the remaining geometric path, rather than inventing more reach.
      const actual = beamPath(
        current.origin, current.dir, current.reach, this.shape.homing, current.spec.speed,
        (x, y, z) => !current.ignore.has(`${x},${y},${z}`) && (solid(x, y, z) ||
          (current.spec.tags.has(SPECTRAL_INTENT) && !!this.host.spectralBoundary?.(x, y, z))),
        (p, d) => this.aimAt(p, d, targets));
      const ward = this.positive ? null : clipAtShield(actual, (a, b) => this.host.shield?.(a, b) ?? null);
      const pts = actual.points, hit = actual.hit;
      // Match intention pierce: classify the struck material before burn or aura mutates it.
      const pierceable = hit && current.spec.pierce > 0 &&
        (this.host.tier?.(hit.x, hit.y, hit.z) ?? Infinity) <= current.spec.pierceTier;
      paths.push(actual);
      const previous = spectralPaths.get(current.rayId);
      if (previous && current.bounce === 0) {
        previous.points.push(...pts.slice(1));
        previous.hit = !!hit;
      } else {
        const rendered = { points: spectralCast ? pts.slice() : pts, strand: !!formation, hit: !!hit, helix: null };
        if (spectralCast && current.bounce === 0) spectralPaths.set(current.rayId, rendered);
        segs.push(rendered);
      }
      const distance = pts.slice(1).reduce((sum, p, k) => sum + p.distanceTo(pts[k]), 0);
      const tangent = pts[pts.length - 1].clone().sub(pts[pts.length - 2]).normalize();
      const sizeScale = current.spec.radius / BASE_RADIUS;
      const pad = BEAM_PAD * sizeScale;
      const aura = this.positive ? current.spec.radius * (current.spec.absorb ?? 0) : 0;
      if (aura > 0 && this.host.absorbAt) {
        // Bound each tick's work even when several beams split and bounce.
        for (let k = 0; k + 1 < pts.length && auraSamples < 96; k++) {
          const span = pts[k + 1].clone().sub(pts[k]);
          const length = span.length(), count = Math.max(1, Math.ceil(length / Math.max(0.5, 2 * aura)));
          for (let j = 0; j <= count && auraSamples < 96; j++, auraSamples++) {
            const point = pts[k].clone().addScaledVector(span, j / count);
            const armor = this.host.absorbAt(point.x, point.y, point.z, aura);
            if (armor > 0) {
              current.spec.damage += armor;
              this.auraBonus.set(current.rayId, (this.auraBonus.get(current.rayId) ?? 0) + armor);
            }
          }
        }
      }
      if (ward && !current.seen.has(ward.id)) {
        current.seen.add(ward.id);
        const impact = current.spec.flightDamage ? { ...current.spec, damage: flightDamage(current.spec, current.flown + distance) } : current.spec;
        this.host.hit(ward.id, impact.damage, tangent.x, tangent.z, 'beam', impact, ward.at);
      }
      for (const t of targets) {
        if (current.seen.has(t.id)) continue;
        const near = pathDistance(new THREE.Vector3(t.x, t.y + t.h / 2, t.z), pts);
        if (near.dist > t.hw + Math.max(pad, aura)) continue;
        const auraOnly = near.dist > t.hw + pad;
        if (auraOnly) {
          const warmKey = `${current.rayId}:${t.id}`;
          if ((this.auraWarm.get(warmKey) ?? -Infinity) > elapsed + 1e-9) continue;
          this.auraWarm.set(warmKey, elapsed + 0.5);
        }
        current.seen.add(t.id);
        const along = pts[near.piece + 1].clone().sub(pts[near.piece]);
        const dir = along.lengthSq() > 1e-12 ? along.normalize() : current.dir;
        let flown = current.flown;
        for (let k = 0; k < near.piece; k++) flown += pts[k].distanceTo(pts[k + 1]);
        const piece = pts[near.piece + 1].clone().sub(pts[near.piece]);
        const at = new THREE.Vector3(t.x, t.y + t.h / 2, t.z).sub(pts[near.piece]);
        flown += Math.max(0, Math.min(piece.length(), at.dot(piece.normalize())));
        const impact = current.spec.flightDamage ? { ...current.spec, damage: flightDamage(current.spec, flown) } : current.spec;
        this.host.hit(t.id, impact.damage, dir.x, dir.z, 'beam', impact);
      }
      this.host.sweep?.(pts, current.spec.damage);
      this.host.clearProjectiles((x, y, z) => pathDistance(new THREE.Vector3(x, y, z), pts).dist < 0.5 * sizeScale);
      if (this.positive) {
        this.host.touchCubes((x, y, z) => {
          const near = pathDistance(new THREE.Vector3(x, y, z), pts);
          if (near.dist >= 0.6 * sizeScale) return null;
          const along = pts[near.piece + 1].clone().sub(pts[near.piece]);
          return along.lengthSq() > 1e-12 ? along.normalize() : current.dir;
        }, this.knock, this.chargedCubes);
      } else this.host.clearCubes((x, y, z) => pathDistance(new THREE.Vector3(x, y, z), pts).dist < 0.6 * sizeScale, this.chargedCubes);
      if (!hit || (spectralCast && this.host.spectralBoundary?.(hit.x, hit.y, hit.z))) continue;
      const key = `${hit.x},${hit.y},${hit.z}`;
      if (!this.touchedBlocks.has(key)) {
        this.touchedBlocks.add(key);
        // Defer hooks until all paths are traced: a copied block must not obstruct
        // a later ray of the same tick.
        blockContacts.push({ hit, point: pts[pts.length - 1].clone(), dir: tangent.clone(), intent: current.spec });
      }
      const spectral = spectralCast && !!this.host.spectralPass?.(hit.x, hit.y, hit.z);
      const phase = !spectralCast && current.spec.phase > 0;
      let broke = false;
      if (this.host.breakable(hit.x, hit.y, hit.z)) broke = this.host.burn(hit.x, hit.y, hit.z, current.spec.mining, 'beam', { x: hit.nx, y: hit.ny, z: hit.nz });
      else this.host.answer(hit.x, hit.y, hit.z);
      if (this.positive && current.spec.absorb && !solid(hit.x, hit.y, hit.z)) {
        pending.push({ ...current, origin: pts.at(-1)!.clone().addScaledVector(tangent, 0.001), dir: tangent,
          reach: Math.max(0, current.reach - distance - 0.001), flown: current.flown + distance + 0.001 });
        continue;
      }
      if (spectral || phase || (!spectralCast && broke && pierceable)) {
        const phased = spectral || phase;
        const skip = new Set(current.ignore);
        if (phased) skip.add(key);
        const nextSpec = { ...current.spec, phase: current.spec.phase - (phase ? 1 : 0), pierce: current.spec.pierce - (phased ? 0 : 1) };
        pending.push({ ...current, origin: pts.at(-1)!.clone().addScaledVector(tangent, 0.001), dir: tangent,
          reach: Math.max(0, current.reach - distance - 0.001), flown: current.flown + distance + 0.001, ignore: skip, spec: nextSpec });
        continue;
      }
      if (broke || current.spec.bounces <= 0 || !this.host.bounced) continue;
      const normal = new THREE.Vector3(hit.nx, hit.ny, hit.nz);
      if (normal.lengthSq() < 0.5) continue;
      const reflected = tangent.clone().reflect(normal).multiplyScalar(current.spec.speed * 0.75);
      const event: IntentBounce = {
        intent: { ...current.spec, bounces: current.spec.bounces - 1, tags: new Set(current.spec.tags) },
        x: pts.at(-1)!.x, y: pts.at(-1)!.y, z: pts.at(-1)!.z,
        vx: reflected.x, vy: reflected.y, vz: reflected.z, nx: hit.nx, ny: hit.ny, nz: hit.nz,
        bounce: current.bounce + 1, launch: [],
      };
      this.host.bounced(event);
      const next = new THREE.Vector3(event.vx, event.vy, event.vz);
      event.intent.speed = next.length();
      const at = pts.at(-1)!.clone().addScaledVector(normal, 0.001);
      const remaining = Math.max(0, current.reach - distance - 0.001);
      if (next.lengthSq() > 1e-10) pending.push({ rayId: current.rayId, origin: at, dir: next.normalize(), reach: remaining, flown: current.flown + distance, ignore: new Set(current.ignore), spec: event.intent, bounce: event.bounce, seen: current.seen });
      for (const branch of event.launch) {
        if (pending.length + segments >= BEAM_MAX_RAYS * 2) break;
        const dir = new THREE.Vector3(branch.vx, branch.vy, branch.vz);
        if (dir.lengthSq() > 1e-10) pending.push({ rayId: current.rayId, origin: at.clone(), dir: dir.normalize(), reach: remaining, flown: current.flown + distance, ignore: new Set(current.ignore), spec: branch.spec, bounce: branch.bounce, seen: new Set(current.seen) });
      }
    }
    for (const contact of blockContacts) {
      if (this.affirmed) contact.intent.tags.add(COPIED);
      this.host.beamBlockHit?.(contact.hit, contact.point, contact.dir, contact.intent);
      if (contact.intent.tags.has(COPIED)) this.affirmed = true;
    }
    const affirm = this.host.affirmBeam;
    if (this.positive && !this.affirmed && affirm) {
      this.affirmed = paths.some(({ hit }) => hit !== null && affirm(hit));
    }
    // Preserve the established spiral-core rendering when no path can reflect.
    // Reflected spirals use the actual strands so collision and display remain aligned.
    if (!spectralCast && !this.shotSpec!.bounces && !this.shotSpec!.phase && !this.shotSpec!.pierce && this.shape.formation?.spiral && !this.shape.formation.triad) {
      segs.length = 0;
    const spiral = !!formation && formation.spiral && !formation.triad;
    for (let r = 0; r < rays.length; r++) {
      if (!spiral) { segs.push({ points: paths[r].points, strand: !!formation, hit: !!paths[r].hit, helix: null }); continue; }
      if (r % 3) continue;
      const off = new THREE.Vector3();
      orbitOffset(strandOrbit(formation, BEAM_TIME, 0), rays[r].dir, elapsed, off);
      const core = trace(rays[r].origin.clone().sub(off), rays[r].dir);
      segs.push({ points: core.points, strand: false, hit: !!core.hit, helix: null });
      for (let j = 0; j < 3; j++) {
        if (core.points.length > 2) { segs.push({ points: paths[r + j].points, strand: true, hit: !!paths[r + j].hit, helix: null }); continue; }
        const o = strandOrbit(formation, BEAM_TIME, j);
        segs.push({ points: core.points, strand: true, hit: false, helix: { phase: o.phase, spin: o.spin } });
      }
    }
    }
    this.segs = segs;
    const tip = paths.length ? paths[0].points[paths[0].points.length - 1] : null;
    if (tip) this.host.particles(tip.x, tip.y, tip.z, shade(this.host, 'light.hot'), 5, 3, 0.08);
    this.host.shake(0.06);
  }

  private aimAt(p: THREE.Vector3, d: THREE.Vector3, targets: WeaponTarget[]): THREE.Vector3 | null {
    if (this.shape.homingTarget === 'projection') {
      let want: THREE.Vector3 | null = null, bd = Infinity, bid = Infinity;
      const cos = Math.cos(BEAM_CONE);
      for (const t of targets) {
        const q = new THREE.Vector3(t.x, t.y + t.h / 2, t.z), v = q.clone().sub(p), dist = v.length();
        if (dist < 1e-6 || (!this.shape.unboundedProjectionHoming && dist > BEAM_PROJECTION_RANGE) || v.dot(d) / dist < cos) continue;
        if (dist < bd || (dist === bd && t.id < bid)) { bd = dist; bid = t.id; want = q; }
      }
      return want;
    }
    const b = this.host.nearestBlock(p.x, p.y, p.z, BEAM_BLOCK_RANGE);
    return b ? new THREE.Vector3(b.x, b.y, b.z) : null;
  }

  /** The swell at release and the fade at the end, as a share of the width (the brightness stays constant). */
  private envelope(): number {
    const t = this.duration - this.firing;
    return Math.min(1, t / BREATH_IN) * Math.min(1, Math.max(0, this.firing) / BREATH_OUT);
  }

  /** Draws the breath at constant brightness: only the width breathes, swells and fades. */
  private draw(dt: number) {
    const t = this.duration - this.firing;
    const sizeScale = (this.shotSpec?.radius ?? BASE_RADIUS) / BASE_RADIUS;
    const w = (BEAM_WIDTH + Math.sin(t * 9) * 0.015) * Math.max(0.05, this.envelope()) * sizeScale;
    let nb = 0, nh = 0;
    for (const seg of this.segs) {
      const width = this.shape.patience ? w * .46 : seg.strand ? w * STRAND_WIDTH : w;
      if (seg.helix) {
        const slot = this.helixSlot(nh);
        if (slot) { this.placeHelix(slot, seg, t); nh++; }
        continue;
      }
      const slot = this.breathSlot(nb);
      if (!slot) continue;
      if (this.placeBreath(slot, seg, width, dt)) nb++;
    }
    for (; nb < this.breathSlots.length; nb++) this.hideBreath(this.breathSlots[nb]);
    for (; nh < this.helixSlots.length; nh++) this.hideHelix(this.helixSlots[nh]);
  }

  /** One tube of the breath along `seg`: the shown points trail the path (the far end lags), shimmer a little, and the tube opens from the mouth. */
  private placeBreath(slot: BreathSlot, seg: Seg, width: number, dt: number): boolean {
    const from = seg.points[0], to = seg.points[seg.points.length - 1];
    if (from.distanceTo(to) < 1e-6) { this.hideBreath(slot); return false; }
    const want = breathCurve(seg.points, BREATH_RINGS);
    if (!slot.shown) slot.shown = want.map(p => p.clone());
    const shown = slot.shown;
    for (let i = 0; i < BREATH_RINGS; i++) {
      if (i === 0) { shown[0].copy(want[0]); continue; }
      shown[i].lerp(want[i], 1 - Math.exp(-dt * (BREATH_FOLLOW / (1 + i * BREATH_LAG))));
    }
    const drawn = shown.map((p, i) => {
      if (i === 0 || i === BREATH_RINGS - 1) return p.clone();
      const c = this.clock;
      return p.clone().add(this.tmp.set(Math.sin(c * 17 + i), Math.cos(c * 19 + i * 1.3), Math.sin(c * 13 + i * 0.7)).multiplyScalar(BREATH_SHIMMER));
    });
    const along: number[] = [0];
    for (let i = 1; i < drawn.length; i++) along.push(along[i - 1] + drawn[i].distanceTo(drawn[i - 1]));
    const scale: Record<BreathLayer, number> = { halo: HALO_WIDTH, body: 1, core: CORE_WIDTH };
    for (const [layer, m] of slot.layers) {
      writeTube(m.geometry, drawn, i => width * scale[layer] * breathTaper(along[i]));
      m.visible = true;
      m.userData.start = drawn[0].clone();
      m.userData.dir = drawn[1].clone().sub(drawn[0]).normalize();
      m.userData.width = width * scale[layer];
      m.userData.end = drawn[drawn.length - 1].clone();
    }
    slot.impact.visible = seg.hit && !seg.strand;
    if (slot.impact.visible) {
      slot.impact.position.copy(drawn[drawn.length - 1]);
      slot.impact.scale.setScalar(IMPACT_SIZE * (width / BEAM_WIDTH));
    }
    return true;
  }

  /** The light at the mouth: it gathers while you charge (breathing at 2 Hz once full) and pours out with the breath. */
  private drawOrb() {
    const k = this.firing > 0 ? this.envelope() : this.chargeK;
    if (k <= 0) { this.orb.visible = false; return; }
    const eye = this.host.eye(), f = this.host.forward();
    this.orb.position.copy(beamMouth(eye)).addScaledVector(f, ORB_AHEAD);
    const full = this.firing <= 0 && k >= 1 ? 1 + 0.12 * Math.sin(this.clock * Math.PI * 2 * ORB_FULL_HZ) : 1;
    this.orb.scale.setScalar(ORB_SIZE * (0.3 + 0.7 * k) * full);
    this.orb.visible = true;
  }

  private placeHelix(slot: HelixSlot, seg: Seg, elapsed: number) {
    const from = seg.points[0], to = seg.points[seg.points.length - 1];
    const len = from.distanceTo(to);
    const ahead = len > 1e-6 ? this.tmp.copy(to) : this.tmp.copy(from).add(UP);
    const meshes: [THREE.Mesh, THREE.BufferGeometry][] = [[slot.core, slot.coreHelix], [slot.halo, slot.haloHelix]];
    for (const [m, view] of meshes) {
      m.geometry = view;
      m.position.copy(from);
      m.lookAt(ahead);
      m.scale.set(1, 1, 1);
      m.rotateZ(seg.helix!.phase - seg.helix!.spin * elapsed);
      const count = view.index ? view.index.count : 0;
      const used = Math.floor((count * Math.min(1, len / BEAM_REACH)) / 3) * 3;
      view.setDrawRange(0, used);
      m.visible = true;
    }
  }

  private hideBreath(slot: BreathSlot) {
    for (const [, m] of slot.layers) m.visible = false;
    slot.impact.visible = false;
    slot.shown = null;
  }

  private hideHelix(slot: HelixSlot) { slot.core.visible = slot.halo.visible = false; }

  private hideAll() {
    for (const s of this.breathSlots) this.hideBreath(s);
    for (const s of this.helixSlots) this.hideHelix(s);
  }

  dispose() {
    for (const s of this.helixSlots) {
      this.scene.remove(s.core, s.halo);
      s.coreHelix.dispose();
      s.haloHelix.dispose();
    }
    for (const s of this.breathSlots) {
      for (const [, m] of s.layers) { this.scene.remove(m); m.geometry.dispose(); }
      this.scene.remove(s.impact);
      s.impact.material.dispose();
    }
    this.scene.remove(this.orb);
    this.orb.material.dispose();
    this.glow.dispose();
    for (const g of this.helixSrc) g.dispose();
    for (const m of Object.values(this.mats)) m.dispose();
    this.helixMats.core.dispose();
    this.helixMats.halo.dispose();
    this.helixSlots = [];
    this.breathSlots = [];
  }
}

// ───────────────────────── One Clear Cut: the giant blade ─────────────────────────

const SWEEP_TIME = 0.45;
const SWEEP_ARC = (140 * Math.PI) / 180;
/** Block cuts per frame; the rest of the arc waits for the next frames. */
const CUTS_PER_FRAME = 60;

export class GreatCut implements Weapon {
  readonly id = 'greatcut' as const;
  private charge: Charge;
  private t = -1;
  private angle = 0;
  private spec: { damage: number; mining: number; reach: number; polarity: Polarity } = { damage: 0, mining: 0, reach: 9, polarity: 'positive' };
  private hitIds = new Set<number>();
  /** The loose cubes a positive sweep has already mended or pushed this swing (issue #641). */
  private touched = new Set<number>();
  private queue: [number, number, number][] = [];
  private queued = new Set<string>();
  private blade: THREE.Mesh;
  private halo: THREE.Mesh;
  private yaw0 = 0;
  private pitch0 = 0;

  constructor(private scene: THREE.Scene, private host: WeaponHost) {
    this.charge = new Charge(host, 1.2);
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, -0.5);
    this.blade = new THREE.Mesh(geo, glowMaterial(shade(this.host, 'light.core'), 0.95));
    this.halo = new THREE.Mesh(geo, glowMaterial(shade(this.host, 'path.mind.glow'), 0.4));
    this.blade.visible = this.halo.visible = false;
    scene.add(this.blade, this.halo);
  }

  update(dt: number) {
    if (this.charge.update(dt, this.t >= 0)) this.release();
    this.cutQueued();
    if (this.t < 0) return;
    const a0 = this.angle;
    this.t += dt;
    const k = Math.min(1, this.t / SWEEP_TIME);
    // ease-in-out across the arc, right to left
    this.angle = SWEEP_ARC / 2 - SWEEP_ARC * (k * k * (3 - 2 * k));
    for (let a = a0; a >= this.angle; a -= 0.04) this.sweepAt(a);
    this.sweepAt(this.angle);
    this.draw();
    if (k >= 1) { this.t = -1; this.blade.visible = this.halo.visible = false; }
  }

  private dir(a: number) {
    const cp = Math.cos(this.pitch0);
    const yaw = this.yaw0 + a;
    return new THREE.Vector3(-Math.sin(yaw) * cp, Math.sin(this.pitch0), -Math.cos(yaw) * cp);
  }

  private release() {
    const s = this.host.stats();
    const ev = this.host.strike('greatcut', s.damage * 4, s.mining, Math.min(GREATCUT_MAX_REACH, 9 * s.size));
    if (!ev) { this.charge.refund(); return; }
    this.spec = ev;
    const f = this.host.forward();
    this.yaw0 = Math.atan2(-f.x, -f.z);
    this.pitch0 = Math.asin(Math.max(-1, Math.min(1, f.y)));
    this.t = 0;
    this.angle = SWEEP_ARC / 2;
    this.hitIds.clear();
    this.touched.clear();
    this.host.swingHands();
    this.host.shake(0.4);
    this.host.sound('greatcut');
  }

  /** Everything the blade crosses at angle `a`: blocks (three layers thick), projections, projectiles. */
  private sweepAt(a: number) {
    const eye = this.host.eye(), d = this.dir(a);
    const side = new THREE.Vector3().crossVectors(d, UP).normalize();
    const up = new THREE.Vector3().crossVectors(side, d).normalize();
    for (let r = 0.8; r <= this.spec.reach; r += 0.5) for (const v of [-0.6, 0, 0.6]) {
      const p = eye.clone().addScaledVector(d, r).addScaledVector(up, v);
      const x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z), key = `${x},${y},${z}`;
      if (this.queued.has(key)) continue;
      if (this.host.breakable(x, y, z)) { this.queued.add(key); this.queue.push([x, y, z]); }
      else if (this.host.solid(x, y, z)) { this.queued.add(key); this.host.answer(x, y, z); }
    }
    const tip = eye.clone().addScaledVector(d, this.spec.reach);
    for (const t of this.host.targets()) {
      if (this.hitIds.has(t.id) || segDist(new THREE.Vector3(t.x, t.y + t.h / 2, t.z), eye, tip) > t.hw + 0.6) continue;
      this.hitIds.add(t.id);
      this.host.hit(t.id, this.spec.damage, d.x, d.z, 'greatcut');
    }
    this.host.clearProjectiles((x, y, z) => segDist(new THREE.Vector3(x, y, z), eye, tip) < 0.8);
    const inside = (x: number, y: number, z: number) => segDist(new THREE.Vector3(x, y, z), eye, tip) < 0.9;
    if (this.spec.polarity === 'positive') {
      // the sweep runs many steps a frame: a cube is mended or pushed once per swing, never once per step (issue #641)
      this.host.touchCubes((x, y, z, i) => {
        if (this.touched.has(i) || !inside(x, y, z)) return null;
        this.touched.add(i);
        return d;
      }, INTENT_KNOCK);
    } else this.host.clearCubes(inside);
  }

  private cutQueued() {
    for (let n = 0; n < CUTS_PER_FRAME && this.queue.length; n++) {
      const [x, y, z] = this.queue.shift()!;
      if (this.host.breakable(x, y, z)) this.host.cut(x, y, z, 'greatcut');
    }
    if (!this.queue.length && this.t < 0) this.queued.clear();
  }

  private draw() {
    const eye = this.host.eye(), d = this.dir(this.angle);
    const from = eye.clone().addScaledVector(UP, -0.45);
    const w = 0.2 * Math.max(1, this.spec.reach / 9);
    const met = this.spec.polarity === 'positive' ? null : this.host.shield?.(eye, eye.clone().addScaledVector(d, this.spec.reach)) ?? null;
    const long = met ? Math.max(0.6, eye.distanceTo(met.at)) : this.spec.reach;
    for (const [m, k] of [[this.blade, 1], [this.halo, 1.8]] as const) {
      m.position.copy(from);
      m.lookAt(from.clone().add(d));
      m.rotateY(Math.PI);
      // a long edge seen from just above: narrow across, a little thicker up and down
      m.scale.set(w * k, w * 0.5 * k, long);
      m.visible = true;
    }
  }

  dispose() {
    this.host.chargeHands(0);
    this.scene.remove(this.blade, this.halo);
    this.blade.geometry.dispose();
  }
}

export function createWeapon(id: WeaponId, scene: THREE.Scene, host: WeaponHost): Weapon | null {
  if (id === 'blade') return new Blade(scene, host);
  if (id === 'beam') return new Beam(scene, host);
  if (id === 'greatcut') return new GreatCut(scene, host);
  return null; // 'intent': the game's own shot
}
