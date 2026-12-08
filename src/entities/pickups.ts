// Things you collect by walking into them: keys (insights), bombs, hearts,
// and items on pedestals. They only know where they are and what they look like; the game
// decides what touching them does (through `pickupCollect` / the inventory).
// Floor pickups fall until they rest on something solid (a vertical settle, no physics engine).

import * as THREE from 'three';
import type { PickupKind } from '../game/events';
import type { ItemDef } from '../items/types';
import type { PartDef } from '../content/parts';
import { carriedDef, type Flask } from '../content/potions';
import { pal } from '../content/palette';
import { HEART_FX, HEART_PICKUP, type HeartKind } from '../content/heart-art';
import { glowTexture, iconTexture } from '../render/icons';
import { breatheSeed, buildSeed, disposeSeed, type SeedModel } from '../render/seed-model';

export type PickupType = PickupKind | 'item' | 'part' | 'flask';

export interface Pickup {
  type: PickupType;
  x: number; y: number; z: number;   // base position (bottom of the visual)
  vx: number; vy: number; vz: number;
  flying: boolean;
  room: number;
  /** Pedestal item (null = empty pedestal). */
  item: ItemDef | null;
  /** The part a projection left (type 'part') or the flask a laboratory brewed (type 'flask'). */
  carried: PartDef | Flask | null;
  heart: HeartKind;
  taken: boolean;
  /** Can't be collected yet (just dropped). */
  delay: number;
  /** Seconds since it appeared (drives the pop-in). */
  age: number;
  /** Carried by the Roots' call (game/roots-call.ts): it moves itself, so it neither falls nor drifts here. */
  homing?: boolean;
  /** Pushed by the player (`Pickups.push`): it slides on the floor and stops by friction, like a loose cube. */
  pushed?: boolean;
  /** Seconds until the player may push it again (a player who stays in reach does not push it every frame). */
  pushWait?: number;
  obj: THREE.Object3D;
}

type Solid = (x: number, y: number, z: number) => boolean;

/** Seconds a pickup takes to grow into view. */
const POP_IN = 0.45;

/**
 * The spot a pickup in cell (x, y, z) moves to when a block is placed there (see `Pickups.planClear`): the nearest
 * open cell at its height that rests on something solid; else the top of the new block, if the cell above is open;
 * else null. Cells already taken by another move of the same plan (`claimed`) are skipped.
 */
function clearSpot(p: Pickup, x: number, y: number, z: number, blocked: Solid, claimed: Set<string>): { x: number; y: number; z: number } | null {
  for (const [dx, dz] of CLEAR_OFFSETS) {
    const tx = x + dx, tz = z + dz;
    if (claimed.has(`${tx},${y},${tz}`) || blocked(tx, y, tz) || !blocked(tx, y - 1, tz)) continue;
    return { x: tx + 0.5, y, z: tz + 0.5 };
  }
  if (!blocked(x, y + 1, z) && !claimed.has(`${x},${y + 1},${z}`)) return { x: p.x, y: y + 1, z: p.z };
  return null;
}

/** Downward acceleration of falling pickups, blocks per second squared. */
export const PICKUP_GRAVITY = 22;
/** A push (a red heart at full health, issue #473): its speed when it leaves, blocks a second, and the friction that slows it on the floor, blocks a second squared. Stops about two blocks away. */
export const PUSH_SPEED = 3.2;
export const PUSH_FRICTION = 2.6;
/** Seconds after a push before the same pickup can be pushed again. */
export const PUSH_WAIT = 0.3;
/** How far (in blocks, Chebyshev distance) a pickup is moved out of a cell that a block is placed on (issue #615). */
export const CLEAR_RANGE = 2;

/** The cells a pickup can be moved to from the cell it is in, nearest ring first, cardinal before diagonal on a tie. */
const CLEAR_OFFSETS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let r = 1; r <= CLEAR_RANGE; r++)
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++)
      if (Math.max(Math.abs(dx), Math.abs(dz)) === r) out.push([dx, dz]);
  const ring = ([dx, dz]: [number, number]) => Math.max(Math.abs(dx), Math.abs(dz)) * 100 + dx * dx + dz * dz;
  return out.sort((a, b) => ring(a) - ring(b));
})();

/** A planned move of a pickup out of a cell that a block is about to be placed on (see `Pickups.planClear`). */
export interface PickupMove { pickup: Pickup; x: number; y: number; z: number }

function box(g: THREE.Group, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  g.add(b);
}

function keyMesh(): THREE.Object3D {
  const g = new THREE.Group();
  // a key with an eye (an insight): gold body, brass shade, a white-hot eye (docs/art/DECISIONS.md §10.2)
  const m = new THREE.MeshLambertMaterial({ color: pal('light.gold'), emissive: pal('brass.dark') });
  const eye = new THREE.MeshBasicMaterial({ color: pal('light.core') });
  box(g, m, 0.32, 0.08, 0.08, 0, 0.36); box(g, m, 0.32, 0.08, 0.08, 0, 0.12);
  box(g, m, 0.08, 0.32, 0.08, -0.12, 0.24); box(g, m, 0.08, 0.32, 0.08, 0.12, 0.24);
  box(g, eye, 0.1, 0.1, 0.1, 0, 0.24);
  box(g, m, 0.08, 0.5, 0.08, 0, -0.17);
  box(g, m, 0.14, 0.07, 0.08, 0.1, -0.3); box(g, m, 0.1, 0.07, 0.08, 0.08, -0.16);
  return g;
}

function bombMesh(): THREE.Object3D {
  const m = buildSeed();
  m.root.userData.seed = m;
  return m.root;
}

interface HeartAssets { geo: THREE.BoxGeometry; mats: Map<string, THREE.Material>; glow: THREE.SpriteMaterial | null }
const heartAssets = new Map<HeartKind, HeartAssets>();

/** One geometry and one material per colour of each heart kind, shared by every pickup of that kind. */
function heartAssetsOf(kind: HeartKind): HeartAssets {
  let a = heartAssets.get(kind);
  if (a) return a;
  const art = HEART_PICKUP[kind];
  const w = Math.max(...art.rows.map(r => r.length)), c = 0.4 / w;
  const mats = new Map<string, THREE.Material>();
  for (const k of new Set(art.rows.join('').replace(/\./g, ''))) {
    if (!art.palette[k]) continue;
    mats.set(k, art.lit.includes(k)
      ? new THREE.MeshBasicMaterial({ color: pal(art.palette[k]) })
      : new THREE.MeshLambertMaterial({ color: pal(art.palette[k]), emissive: pal(art.emissive) }));
  }
  const glow = kind === 'red' ? null : new THREE.SpriteMaterial({ map: glowTexture(), color: pal(HEART_FX[kind]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 });
  a = { geo: new THREE.BoxGeometry(c, c, 0.1), mats, glow };
  heartAssets.set(kind, a);
  return a;
}

function heartMesh(kind: HeartKind = 'red'): THREE.Object3D {
  const g = new THREE.Group();
  const art = HEART_PICKUP[kind];
  const { geo, mats, glow } = heartAssetsOf(kind);
  const w = Math.max(...art.rows.map(r => r.length)), c = 0.4 / w, top = 0.36;
  art.rows.forEach((r, j) => [...r].forEach((ch, i) => {
    const m = mats.get(ch);
    if (!m) return;
    const cube = new THREE.Mesh(geo, m);
    cube.position.set((i - (w - 1) / 2) * c, top - j * c, 0);
    g.add(cube);
  }));
  if (glow) {
    const s = new THREE.Sprite(glow);
    s.scale.set(0.9, 0.9, 1);
    s.position.y = top - (art.rows.length - 1) * c / 2;
    s.name = 'glow';
    g.add(s);
  }
  return g;
}

function partMesh(def: Pick<PartDef, 'id' | 'icon'>): THREE.Object3D {
  const g = new THREE.Group();
  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(def), transparent: true }));
  icon.scale.set(0.5, 0.5, 1);
  icon.name = 'icon';
  g.add(icon);
  return g;
}

function pedestalItem(def: ItemDef | null): THREE.Object3D {
  const g = new THREE.Group();
  if (!def) return g;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: def.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  glow.scale.set(1.3, 1.3, 1);
  glow.name = 'glow';
  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(def), transparent: true }));
  icon.scale.set(0.62, 0.62, 1);
  icon.name = 'icon';
  g.add(glow, icon);
  return g;
}

/** The mesh of a key, bomb (seed) or heart, as the game draws it (the gallery uses it too). */
export function pickupMesh(type: PickupKind, heart: HeartKind = 'red'): THREE.Object3D {
  return type === 'key' ? keyMesh() : type === 'bomb' ? bombMesh() : heartMesh(heart);
}

/** A practice floats over a 1-block pedestal: a body (feet at `by`) takes it standing next to it or on top. */
export function reachesItem(p: { x: number; y: number; z: number }, bx: number, by: number, bz: number): boolean {
  const dy = by - p.y;
  return Math.hypot(p.x - bx, p.z - bz) < 1.1 && dy > -1.3 && dy < 1.6;
}

export class Pickups {
  readonly list: Pickup[] = [];
  private group = new THREE.Group();
  private time = 0;
  heartKind: ((y: number) => HeartKind) | null = null;

  constructor(private scene: THREE.Object3D) { scene.add(this.group); }

  dispose() { this.scene.remove(this.group); }

  add(type: PickupType, x: number, y: number, z: number, room: number, item: ItemDef | null = null, delay = 0, carried: PartDef | Flask | null = null, heart?: HeartKind): Pickup {
    const kind: HeartKind = type === 'heart' ? heart ?? this.heartKind?.(y) ?? 'red' : 'red';
    const obj = type === 'key' ? keyMesh() : type === 'bomb' ? bombMesh() : type === 'heart' ? heartMesh(kind) : (type === 'part' || type === 'flask') && carried ? partMesh(carriedDef(carried)) : pedestalItem(item);
    obj.position.set(x, y, z);
    this.group.add(obj);
    const p: Pickup = { type, x, y, z, vx: 0, vy: type === 'item' ? 0 : 3, vz: 0, flying: false, room, item, carried, heart: kind, taken: false, delay, age: 0, obj };
    obj.scale.setScalar(0.001);
    this.list.push(p);
    return p;
  }

  /** Show a stationary practice at its normal resting pose without advancing pickup physics. */
  showStationaryItem(p: Pickup) {
    if (p.type !== 'item' || p.taken || p.flying) return;
    p.age = POP_IN;
    p.obj.scale.setScalar(1);
    this.pose(p);
  }

  launch(p: Pickup, vx: number, vy: number, vz: number) {
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.flying = true;
  }

  /**
   * Pushes a pickup along (dx, dz), normalised here: it slides at `PUSH_SPEED`, bounces off walls like any flying
   * pickup, falls off ledges and through open shafts, and stops by friction on the floor. False when it is still
   * waiting from its last push (or the direction is empty).
   */
  push(p: Pickup, dx: number, dz: number): boolean {
    const l = Math.hypot(dx, dz);
    if (p.taken || l < 1e-6 || (p.pushWait ?? 0) > 0) return false;
    p.vx = (dx / l) * PUSH_SPEED; p.vz = (dz / l) * PUSH_SPEED;
    p.flying = true; p.pushed = true; p.pushWait = PUSH_WAIT;
    return true;
  }

  take(p: Pickup) {
    p.taken = true;
    this.group.remove(p.obj);
    const seed = p.obj.userData.seed as SeedModel | undefined;
    if (seed) disposeSeed(seed);
  }

  /**
   * The moves that clear the cell (x, y, z) before a block is written there (issue #615): every pickup lying in the
   * cell goes to the nearest cell within `CLEAR_RANGE` that is open at its height and rests on something solid, or,
   * when there is none, on top of the new block if the cell above it is open. Null when a pickup has no such place:
   * the caller refuses the placement, so no pickup is ever left inside a block. `blocked` must count the new block
   * and every cell outside the world as blocked. Pure: nothing moves until `applyClear`.
   */
  planClear(x: number, y: number, z: number, blocked: Solid): PickupMove[] | null {
    const moves: PickupMove[] = [], claimed = new Set<string>();
    for (const p of this.list) {
      if (p.taken || Math.floor(p.x) !== x || Math.floor(p.z) !== z || Math.floor(p.y + 0.05) !== y) continue;
      const spot = clearSpot(p, x, y, z, blocked, claimed);
      if (!spot) return null;
      claimed.add(`${Math.floor(spot.x)},${spot.y},${Math.floor(spot.z)}`);
      moves.push({ pickup: p, ...spot });
    }
    return moves;
  }

  /**
   * Moves the pickups of a plan from `planClear` to their spots. Every spot rests on something solid, so a moved
   * pickup is set flying with no velocity and stops where it lands (the step settles it at once).
   */
  applyClear(moves: readonly PickupMove[]) {
    for (const m of moves) {
      const p = m.pickup;
      p.x = m.x; p.y = m.y; p.z = m.z;
      p.vx = 0; p.vy = 0; p.vz = 0;
      p.flying = true; p.pushed = false;
      this.pose(p);
    }
  }

  update(dt: number, solid: Solid) {
    this.time += dt;
    for (const p of this.list) this.step(p, dt, solid);
  }

  step(p: Pickup, dt: number, solid: Solid) {
    if (p.taken) return;
    p.delay = Math.max(0, p.delay - dt);
    if (p.pushWait) p.pushWait = Math.max(0, p.pushWait - dt);
    if (p.age < POP_IN) {
      p.age = Math.min(POP_IN, p.age + dt);
      const k = p.age / POP_IN - 1;
      p.obj.scale.setScalar(Math.max(0.001, 1 + 2.2 * k * k * k + 1.2 * k * k));
    }
    if (!p.homing && p.flying && (p.vx || p.vz)) {
      const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt, cy = Math.floor(p.y + 0.05);
      if (solid(Math.floor(nx), cy, Math.floor(p.z))) p.vx *= -0.3; else p.x = nx;
      if (solid(Math.floor(p.x), cy, Math.floor(nz))) p.vz *= -0.3; else p.z = nz;
    }
    if (!p.homing && (p.type !== 'item' || p.flying)) {
      const below = solid(Math.floor(p.x), Math.floor(p.y - 0.01), Math.floor(p.z));
      if (!below || p.vy > 0) {
        p.vy -= PICKUP_GRAVITY * dt;
        let ny = p.y + p.vy * dt;
        if (p.vy < 0 && solid(Math.floor(p.x), Math.floor(ny), Math.floor(p.z))) { ny = Math.floor(ny) + 1; p.vy = 0; }
        p.y = ny;
        if (p.y < -10) { this.take(p); return; }
      } else if (p.pushed) {
        // a pushed pickup on the floor slows by friction and is a plain pickup again once it stops
        const v = Math.hypot(p.vx, p.vz), left = v - PUSH_FRICTION * dt;
        if (left > 0) { p.vx *= left / v; p.vz *= left / v; }
        else { p.pushed = false; p.flying = false; p.vx = 0; p.vz = 0; }
      } else if (p.flying) { p.flying = false; p.vx = 0; p.vz = 0; }
    }
    this.pose(p);
  }

  private pose(p: Pickup) {
    const seed = p.obj.userData.seed as SeedModel | undefined;
    if (seed) breatheSeed(seed, this.time + p.x);
    p.obj.rotation.y = this.time * (p.type === 'heart' && p.heart === 'star' ? 3.2 : 1.6) + p.x;
    if (p.type === 'heart' && p.age >= POP_IN && (p.heart === 'blood' || p.heart === 'berserker')) {
      const hz = p.heart === 'blood' ? 0.7 : 1.4;
      const beat = Math.max(0, Math.sin(this.time * Math.PI * 2 * hz + p.x)) ** 6;
      p.obj.scale.setScalar(1 + beat * (p.heart === 'blood' ? 0.14 : 0.22));
    }
    const bob = Math.sin(this.time * 2.2 + p.x) * (p.type === 'item' ? 0.08 : 0.04);
    p.obj.position.set(p.x, p.y + (p.type === 'item' ? 0.55 : p.type === 'part' || p.type === 'flask' ? 0.3 : 0.12) + bob, p.z);
    if (p.type === 'item') {
      p.obj.rotation.y = 0;
      const glow = p.obj.getObjectByName('glow') as THREE.Sprite | undefined;
      if (glow) { const k = 1.25 + Math.sin(this.time * 3) * 0.1; glow.scale.set(k, k, 1); }
    }
  }
}
