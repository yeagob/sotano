import { EGO_SUMMON_TAG } from '../ego/summon-band';
import { EgoProjectionBatch } from '../render/ego-projection-batch';
import { isMarine } from '../game/marine-habitats';
// could care about goes back to the game through `EnemyHost`, which emits the events.

import { jointed, MoteBudget, MOTE_REACH, MOTION_REACH, Rig } from '../render/rig';
import { Face, isEye, type EyeSeat } from '../render/face';
import type { MoteSpec } from '../render/particles';
import { fx } from '../core/fx';
import { FREEZE_CADENCE } from '../core/freeze';
import { tickFearRest } from '../core/fear';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { batchRigidProjectionParts } from '../render/projection-static';
import { pal } from '../content/palette';
import { ROOM_D, ROOM_W } from '../content/rooms';
import { FlowField, reachOf, type RoomArea } from '../enemies/flowfield';
import { Hazards, shapePoint, type FieldEffect, type HazardHost, type Shape, type Strike } from '../enemies/attacks';
import { type ModelPart, birthHp, type Enemy, type EnemyCtx, type CloneDriver, type EnemyDef, type TargetView } from '../enemies/types';
import type { Pickup, PickupType } from './pickups';
import { shellHit, shellStart, type ShellState } from '../enemies/shell';
import { hostile, type Actor } from './actors';
import { bodyScale, grownScale, imaginationHpAfterHit, isImaginationBeing, setScale, shrunkScale, stepOf as growthStep, transcendProgress } from './growth';
import { ASCENT_RISE, HOLD_SECONDS, BLOOM_SECONDS, Transcendence, TRANSCEND_SECONDS } from '../render/transcendence';
import { stepDash } from '../enemies/vault';
import { boxHits, freeBody, moveBody } from '../physics/voxel-collide';
import {
  ALLY_PUSH, CLIMB_JUMP, DOOR_REACH, DOOR_WALK_TIME, FOLLOW_FAR, FOLLOW_NEAR, PATH_RANGE, PLAYER_PUSH, SHOT_RANGE, SOFT_COST, TELEPORT_RADIUS, YIELD_RADIUS, LANE_GAP,
  across, approaching, entrySpot, holdLedge, isAlly, keepClear, laneSide, nudgePlayer, overlaps, spacing, stepOf, yieldStep, type Escortee,
} from '../enemies/escort';
import { retinue } from '../enemies/retinue';
import { allyColor, climbOf, FALTER_ENABLED, falterTargets, FALTER_SECONDS, tierModel, tierMultipliers, type Tier } from '../enemies/tiers';
import { barLove, barShare, barTop } from '../combat/polarity';
import { prismaDesign } from '../content/prisma';
import { PrismaConversion, prismaTarget } from '../render/prisma-conversion';
import type { CosmeticParticles } from '../render/cosmetic-particles';
import { addEyeGlow, hasEyeGlow } from '../render/eye-glow';
import { attachBeingFacetLight } from '../render/being-facet-light';
import { FRIENDLY_GLOW, FRIENDLY_LIGHT_TOKEN, friendlyBreath, givesFriendlyLight } from '../render/friendly-light';
import { RESIDENT } from '../content/presences/homes';
import { FROST_GLOW, frostColour, isFrosted, takesFrost } from '../render/frost-tint';

const GRAVITY = 26;
export const SPAWN_TIME = 0.9;
const LOB_GRAVITY = 14;
/** Seconds between target choices, and how much closer (blocks) a new target must be to switch. */
const RETARGET = 0.25;
const RETARGET_MARGIN = 1.5;
/** Blocks past a room's own diagonal at which a projection disengages from its target (issue #471). The farthest two
 *  points of a room are one diagonal apart, so a player of the room is never out of reach inside it. */
export const DISENGAGE_MARGIN = 2;
/** How far a projection of this room still reaches its target, in blocks: the room's diagonal plus DISENGAGE_MARGIN. */
export const disengageRange = (rm: RoomArea) => Math.hypot(rm.w ?? ROOM_W, rm.d ?? ROOM_D) + DISENGAGE_MARGIN;
const FLY_GAIN = 3;
const FLY_MAX = 4;
/** Cells a hovering flyer scans up or down to find the surface under it, and the turns (radians, signed by its id) it tries when a wall is ahead. */
const FLY_SCAN = 10;
/** The tallest rise ahead, in blocks, a flyer climbs over rather than turns away from. */
const FLY_STEP = 2;
const FLY_TURNS = [0, 0.6, 1.2, 1.9, 2.6, Math.PI];
const NO_SOLID = () => false;
/** Hostile projectiles alive at once (a boss volley is up to a few dozen). */
const MAX_PROJECTILES = 128;
/** A stone dropped from the ceiling falls under the debris gravity (physics/debris.ts). */
const DROP_GRAVITY = 26;
/** The hop that takes a walker up one block; a taller step takes √(blocks) times as much. */
const STEP_HOP = 7.6;
/** A projection whose body stays inside solid blocks takes SUFFOCATION_TICK points every SUFFOCATION_INTERVAL seconds (issue #480). */
export const SUFFOCATION_TICK = 2;
export const SUFFOCATION_INTERVAL = 1;

type Solid = (x: number, y: number, z: number) => boolean;

type Prize = { kind: Exclude<PickupType, 'item'>; x: number; y: number; z: number; pickup?: Pickup; take(): void };

export interface EnemyHost {
  projectileFired?(shot: Readonly<Projectile>): void;
  /** Floor 10 opts in to instanced voxel bodies and bars, without altering simulation. */
  caveBatch?: boolean;
  solid: Solid;
  worldVersion(): number;
  /** Open streamed realms can supply bounded steering rather than rebuilding a room-wide flow field. */
  steer?(e: Enemy, target: {x:number;y:number;z:number}): [number,number] | null;
  /** Every actor (the player and projections, any side). */
  actors(): Iterable<Actor>;
  actor(id: number): Actor | undefined;
  away?(e: Enemy): boolean;
  room(id: number): RoomArea;
  /** The loop of a room, in world cells in order (EnemyCtx.circuit), or undefined for a room without one. */
  circuit?(room: number): readonly (readonly [number, number])[] | undefined;
  drawLoot?(room: number, x: number, y: number, z: number, radius: number, dt: number): void;
  takeVoxel?(e: Enemy, x: number, y: number, z: number): number | undefined;
  pickupsIn(room: number): Prize[];
  lava?: Solid;
  /** Elements version (flow fields rebuild when a hazard appears or goes). */
  elemVersion(): number;
  /** How `e` treats the element standing at this cell (feet), or null if there is none. */
  hazard(e: Enemy, x: number, y: number, z: number): 'avoid' | 'cross' | 'dwell' | null;
  /** This enemy touches an actor it is hostile to (the game emits `contact`, rate-limited). */
  contact(e: Enemy, target: Actor): void;
  /** The ids of the practices the player holds now, in the order gained (EnemyCtx.practices). */
  practices(): readonly string[];
  /** The player's health now in points, hearts and layers (EnemyCtx.health). */
  health(): number;
  /** The bombs the player carries now (EnemyCtx.bombs). */
  bombs(): number;
  clone?(e: Enemy): CloneDriver | null;
  /** A uniform draw in [0, 1) on the run's enemy decisions stream (EnemyCtx.draw). */
  draw(): number;
  /** A projection drops the player's bomb (EnemyCtx.placeBomb). */
  placeBomb(e: Enemy, blast: { radius: number; blocks: number; damage: number }): void;
  /** A projectile reached an actor hostile to its thrower (`thrower` is the thrower's actor id). */
  projectileHit(target: Actor, damage: number, thrower: number, from?: { x: number; z: number }, positive?: boolean): void;
  positiveAllyShot?(thrower: number): boolean;
  reflects?(target: Actor, x: number, y: number, z: number): boolean;
  /** A projectile hit a block: return true if it broke it (soft blocks only). */
  projectileBlock(x: number, y: number, z: number): boolean;
  smash(e: Enemy, x: number, y: number, z: number, tier: number, damage: number): boolean;
  burst(e: Enemy, radius: number): void;
  died(e: Enemy): void;
  particles(x: number, y: number, z: number, color: number, n: number, speed: number, size: number): void;
  mote?(m: MoteSpec): void;
  cosmeticMote?(owner: number, m: MoteSpec): void;
  cosmeticParticles?: CosmeticParticles;
  hurtActor(target: Actor, amount: number, cause: string, owner: number, from?: { x: number; z: number }): void;
  affectActor(target: Actor, effect: FieldEffect, seconds: number): void;
  arena(e: Enemy, what: string): void;
  summon(e: Enemy, defIds: string[]): void;
  /** EnemyCtx.allies, summonNear and summoned (the Shadow's summons, issue #372). A host without them has no friends. */
  allies?(): readonly string[];
  summonNear?(e: Enemy, defId: string): boolean;
  summoned?(e: Enemy): number;
  /** A placed sound; `who` is the being's def id, so a boss speaks its windup and strike in its own voice (audio/cues.ts). */
  cue(kind: string, x: number, y: number, z: number, who?: string): void;
  /** A heavy impact: the screen shakes by distance to the player, the floor at the point spits chips. */
  quake(x: number, y: number, z: number, power: number): void;
  /** A stone of the room falls loose from (x, y, z) (a boss's rockfall): a loose cube. */
  drop(e: Enemy, x: number, y: number, z: number): void;
  /** A suffocation tick on a projection (issue #480): the game runs it through `actorDamage`, then `Enemies.suffocate`. */
  suffocate(e: Enemy, amount: number): void;
}

/** The player as the allies of this set see it (issue #327). Only the dungeon's set has one: the sky's allies are
 *  out of scope, and a set without it moves every being exactly as before. */
export interface EscortHost {
  player(): Escortee | null;
  /** The floor of this room is settled (its boss overcome, or the floor opened): its allies stop following and stand still, facing the player. */
  settled?(room: number): boolean;
  floor?(room: number): number;
  /** A cell the player must never be shoved into, nor an ally set down on (an element). */
  unsafe?(x: number, y: number, z: number): boolean;
}

/** A shot in the air. `room` is its thrower's room (issue #471): it hits only that room and is dropped once the player is in another. */
interface Projectile { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; damage: number; thrower: number; faction: Actor['faction']; gravity: number; r?: number; room?: number; positive?: boolean }

/** How close a bolt must pass to hit, in blocks, unless it says otherwise. */
const BOLT_RADIUS = 0.12;
const BOLT_HARM = new THREE.Color(pal('attack.red.base'));
const BOLT_LOVE = new THREE.Color(pal('light.gold'));

export interface View {
  hoard?: THREE.InstancedMesh;
  facetFinish?: { value: number };
  group: THREE.Group; parts: Map<string, THREE.Object3D[]>; mats: THREE.MeshLambertMaterial[];
  /** Glowing parts named 'tell' or 'core', and their idle colours. */
  tells: THREE.MeshBasicMaterial[]; tellBase: THREE.Color[];
  /** Every part's material and its hostile colour, in model order: an ally draws each one inverted
   *  (`allyColor`, DECISIONS §14.6). `allied` is what the view shows now. */
  paints: { mat: THREE.MeshLambertMaterial | THREE.MeshBasicMaterial; hostile: THREE.Color; frosts: boolean }[]; allied: boolean;
  /** The frost coat is on (render/frost-tint.ts, issue #674): every paint with `frosts` is mixed toward frost white. */
  frost: boolean;
  /** The lit body materials that take the frost coat, for its emissive lift. */
  coat: Set<THREE.Material>;
  /** The family eyes' halos (eye-glow.ts): shown only while the projection is hostile, never for an ally or a friend. */
  halos: THREE.Sprite[];
  /** Vertex-coloured rigid detail, recoloured with the same ally and frost rules as separate boxes. */
  rigidPaint?: (allied: boolean, frost: boolean) => void;
  rig?: Rig;
  transcendence?: Transcendence;
  prisma?: PrismaConversion;
  prismaSeen?: boolean;
  prismaAllyPeak?: number;
}

const TELL_HOT = new THREE.Color(pal('cold.white'));
const HURT_FLASH = new THREE.Color(pal('cold.dim')).multiplyScalar(0.5);
/** A projection whose bar love has filled past the middle: your light held captive inside it (DECISIONS §2),
 *  so the dim captive ramp, never gold: gold on a living projection would read as an ally. It grows with
 *  the upper half of the bar (`barLove`), and it is gone the moment the being turns. */
const WARM_GLOW = new THREE.Color(pal('captive.ember')).multiplyScalar(0.35);
/** A friend's own glow, the colour of its light (render/friendly-light.ts); its strength is FRIENDLY_GLOW × its breath. */
const FRIEND_GLOW = new THREE.Color(pal(FRIENDLY_LIGHT_TOKEN));

/** The bar over a hostile projection (DECISIONS §14.10), in texels: 12 wide, 2 tall, its centre mark 1 × 4, set
 *  BAR_LIFT blocks over the head. One geometry and four materials serve every bar. */
const BAR_W = 12 * (1 / 16), BAR_H = 2 * (1 / 16);
export const BAR_LIFT = 0.3;
/** Seconds an impacted projection keeps its overhead bar visible. */
export const BAR_REVEAL_SECONDS = 4;
/** A released being shrinks in place. Its game actor is already gone. */
export const CREATURE_FADE_SECONDS = 0.6;
export const PRESENCE_FAREWELL_SECONDS = 1.4;
export const PRESENCE_SHRINK_SECONDS = 0.35;
const BAR_BOX = new THREE.BoxGeometry(1, 1, 1);
const BAR_MATS = {
  track: new THREE.MeshBasicMaterial({ color: pal('ink.void') }),
  harm: new THREE.MeshBasicMaterial({ color: pal('cold.body') }),
  love: new THREE.MeshBasicMaterial({ color: pal('captive.ember') }),
  mark: new THREE.MeshBasicMaterial({ color: pal('cold.white') }),
};
export interface BarView { group: THREE.Group; harm: THREE.Mesh; love: THREE.Mesh; mark: THREE.Mesh }

/** A bar's meshes, its front (+z) toward whoever reads it: a 1-texel `ink.void` frame round the track, the
 *  two fills, and the `cold.white` centre mark that stands for the start. */
export function buildBar(): BarView {
  const group = new THREE.Group();
  const part = (mat: THREE.MeshBasicMaterial, w: number, h: number, z: number) => {
    const m = new THREE.Mesh(BAR_BOX, mat);
    m.scale.set(w, h, 1 / 64);
    m.position.z = z;
    group.add(m);
    return m;
  };
  part(BAR_MATS.track, BAR_W + 2 / 16, BAR_H + 2 / 16, 0);
  const harm = part(BAR_MATS.harm, 1, BAR_H, 1 / 64);
  const love = part(BAR_MATS.love, 1, BAR_H, 1 / 64);
  const mark = part(BAR_MATS.mark, 1 / 16, BAR_H + 2 / 16, 2 / 64);
  return { group, harm, love, mark };
}

/** Sets a bar's fills to a being's health on its bar. */
export function setBar(bar: BarView, hp: number, maxHp: number) {
  const f = barFills(hp, maxHp);
  bar.harm.visible = f.harm > 1e-4;
  bar.harm.scale.x = Math.max(1e-4, f.harm);
  bar.harm.position.x = -BAR_W / 2 + f.harm / 2;
  bar.love.visible = f.love > 1e-4;
  bar.love.scale.x = Math.max(1e-4, f.love);
  bar.love.position.x = f.love / 2;
}

/** Projections, including bosses and allies, reveal the bar briefly after an impact. Marine wildlife keeps
 *  its existing separate health-bar behavior. Other creatures and hidden/forming actors never show it. */
export const showsBar = (e: Pick<Enemy, 'faction' | 'spec' | 'spawning' | 'hidden'>, recentlyHit = false) =>
  e.spawning <= 0 && !e.hidden && (
    recentlyHit && (e.faction === 'projection' || e.faction === 'self') &&
      ((e.spec.kind ?? 'projection') === 'projection' || e.spec.kind === 'boss') ||
    e.faction === 'neutral' && isMarine(e.spec.id)
  );

/** Hostile hp already uses both halves. Allied hp is ordinary health: place it on the right half so zero
 *  approaches the middle (relapse), and full health reaches the right edge. */
export const projectionBarHp = (e: Pick<Enemy, 'faction' | 'hp' | 'maxHp'>) =>
  e.faction === 'self' ? e.maxHp + Math.max(0, Math.min(e.maxHp, e.hp)) : e.hp;

/** The two fills of a bar at this health, in blocks along the bar from its left end: the cold part runs from
 *  the left end up to the middle at most, the captive part from the middle on. */
export function barFills(hp: number, maxHp: number) {
  const at = barShare(hp, maxHp) * BAR_W;
  return { harm: Math.min(at, BAR_W / 2), love: Math.max(0, at - BAR_W / 2) };
}

/** Builds a model's view. `halo` adds the family eyes' halos (only a projection's view asks for them: a friend's cold
 *  eye would read as a projection's light, eye-glow.ts). */
export function buildModel(def: EnemyDef, tier: Tier = 'black', halo = false, batchRigid = false, seed = 0, joyEyes = false): View {
  const group = new THREE.Group();
  const parts = new Map<string, THREE.Object3D[]>();
  const mats: THREE.MeshLambertMaterial[] = [];
  const tells: THREE.MeshBasicMaterial[] = [];
  const paints: View['paints'] = [];
  const halos: THREE.Sprite[] = [];
  const coat = new Set<THREE.Material>();
  const model = tierModel(def, tier);
  // A body without attachments and unnamed solid detail share one rigid mesh; never merge
  // an animated limb, light, inlay, shell plate or any part used as a parent.
  const hasBodyAttachments = model.some(p => p.parent === 'body');
  const pivots = new Map<string, THREE.Object3D>();
  for (const [name, at] of Object.entries(def.joints ?? {})) {
    const pivot = new THREE.Object3D();
    pivot.position.set(...at);
    group.add(pivot);
    pivots.set(name, pivot);
  }
  const rigid = batchRigid ? model.filter(p => !p.joint && (!p.name || (p.name === 'body' && !hasBodyAttachments))
    && !p.parent && !p.glow && !p.inlay) : [];
  const light = def.surface === '01L';
  const packed = rigid.length > 1 ? batchRigidProjectionParts(rigid, light) : undefined;
  if (packed) {
    group.add(packed.mesh);
    mats.push(packed.mesh.material);
    coat.add(packed.mesh.material);
  }
  const packs = packed ? [packed] : [];
  const folded = new Set<ModelPart>();
  if (batchRigid && light) for (const [name, pivot] of pivots) {
    const at = def.joints![name]!;
    const list = jointed(model, name);
    if (!list.length) continue;
    const pack = batchRigidProjectionParts(list.map(p => ({ ...p, pos: [p.pos[0] - at[0], p.pos[1] - at[1], p.pos[2] - at[2]] as [number, number, number] })), true);
    list.forEach(p => folded.add(p));
    pivot.add(pack.mesh);
    mats.push(pack.mesh.material);
    coat.add(pack.mesh.material);
    packs.push(pack);
  }
  // Paired, fixed tells share one draw. Keep separate anchors for the two stock halos.
  // Independent joints, differently coloured lights and raw cave boxes stay separate.
  const eyes = packed && light ? model.filter(p => p.name === 'tell' && p.glow && hasEyeGlow(p)
    && !p.parent && !p.joint && !p.rot && !p.tilt) : [];
  const seats: EyeSeat[] = [];
  const paired = eyes.length === 2 && eyes[0].color === eyes[1].color;
  if (paired) {
    const mat = new THREE.MeshBasicMaterial({ color: eyes[0].color });
    const boxes = eyes.map(p => {
      const acrossZ = p.size[0] < p.size[2] - 1e-6;
      return new THREE.BoxGeometry(...p.size, joyEyes && !acrossZ ? 2 : 1, 1, joyEyes && acrossZ ? 2 : 1).translate(...p.pos);
    });
    const eyeCounts = boxes.map(box => box.getAttribute('position').count);
    const pair = mergeGeometries(boxes);
    group.add(new THREE.Mesh(pair, mat));
    boxes.forEach(box => box.dispose());
    paints.push({ mat, hostile: mat.color.clone(), frosts: false });
    tells.push(mat);
    parts.set('tell', eyes.map((p, i) => {
      const anchor = new THREE.Object3D();
      anchor.position.set(...p.pos);
      group.add(anchor);
      const glow = halo ? addEyeGlow(anchor, p.color, light) : undefined;
      if (glow) halos.push(glow);
      if (isEye(p)) seats.push({ part: p, spot: pair.getAttribute('position') as THREE.BufferAttribute, from: i === 0 ? 0 : eyeCounts[0]!, count: eyeCounts[i]!, at: p.pos, halo: glow });
      return anchor;
    }));
  }
  for (const p of model) {
    if ((packed && rigid.includes(p)) || (paired && eyes.includes(p)) || folded.has(p)) continue;
    const mat = p.glow ? new THREE.MeshBasicMaterial({ color: p.color }) : new THREE.MeshLambertMaterial({ color: p.color });
    // an inlay shares a face with its host: pull its depth toward the camera so the two never fight
    if (p.inlay && !light) { mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -4; }
    const frosts = takesFrost(p);
    if (frosts) coat.add(mat);
    paints.push({ mat, hostile: new THREE.Color(p.color), frosts });
    if (!p.glow) mats.push(mat as THREE.MeshLambertMaterial);
    else if (p.name === 'tell' || p.name === 'core') tells.push(mat as THREE.MeshBasicMaterial);
    // Only the peaceful 01L eyes need a midpoint to form a smiling arch. No new mesh or material.
    const curved = light && (def.kind === 'creature' || joyEyes) && isEye(p);
    const acrossZ = p.size[0] < p.size[2] - 1e-6;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...p.size, curved && !acrossZ ? 2 : 1, 1, curved && acrossZ ? 2 : 1), mat);
    mesh.position.set(...p.pos);
    if (p.rot) mesh.rotation.set(...p.rot);
    else if (p.tilt) mesh.rotation.x = p.tilt;
    const pivot = p.joint && !p.parent ? pivots.get(p.joint) : undefined;
    if (pivot) mesh.position.sub(pivot.position);
    const parent = p.parent ? parts.get(p.parent)?.[0] : pivot;
    (parent ?? group).add(mesh);
    if (p.name) parts.set(p.name, [...(parts.get(p.name) ?? []), mesh]);
    const glow = halo && hasEyeGlow(p) ? addEyeGlow(mesh, p.color, light) : undefined;
    if (glow) halos.push(glow);
    if (batchRigid && light && isEye(p)) seats.push({ part: p, spot: mesh.geometry.getAttribute('position') as THREE.BufferAttribute, from: 0, at: [0, 0, 0], halo: glow, mesh });
  }
  const face = seats.length ? new Face(seats, model, def.face, seed) : undefined;
  return { group, parts, mats, tells, tellBase: tells.map(m => m.color.clone()), paints, allied: false, frost: false, coat, halos,
    rigidPaint: packs.length ? (allied, frost) => { for (const pack of packs) pack.paint(allied, frost); } : undefined,
    rig: def.motion || face ? new Rig(group, pivots, seed, def.kind === 'boss', face) : undefined };
}

/** Draws a view as an ally (every part in `allyColor`) or back as its hostile self, under the frost coat while
 *  `frost` (render/frost-tint.ts; it keeps the view's current coat when omitted). The only place a view's colours are set. */
export function paintAllied(v: View, allied: boolean, frost = v.frost) {
  v.allied = allied;
  v.frost = frost;
  if (v.facetFinish) v.facetFinish.value = allied || frost ? 0 : 1;
  v.rigidPaint?.(allied, frost);
  for (const { mat, hostile, frosts } of v.paints) {
    mat.color.setHex(allied ? allyColor(hostile.getHex()) : hostile.getHex());
    if (frost && frosts) frostColour(mat.color, mat.color);
  }
}

export class Enemies {
  readonly list: Enemy[] = [];
  private views = new Map<number, View>();
  /** The bars over hostile projections, built on first show (`drawBar`). */
  private bars = new Map<number, BarView>();
  private barUntil = new Map<number, number>();

  /** A real damage or positive-intention impact refreshes the projection's visibility window. */
  revealBar(e: Enemy) { this.barUntil.set(e.id, this.time + BAR_REVEAL_SECONDS); }
  barRecentlyHit(e: Enemy) { return (this.barUntil.get(e.id) ?? 0) > this.time; }

  /** A healthy ally lets a positive shot pass, but its bar still reveals at the point of contact. */
  revealHealthyAlliesAt(x: number, y: number, z: number, r: number) {
    for (const e of this.list) {
      if (!e.alive || e.spawning > 0 || e.hidden || e.faction !== 'self' || e.hp < e.maxHp ||
          ((e.spec.kind ?? 'projection') !== 'projection' && e.spec.kind !== 'boss')) continue;
      const b = e.body;
      if (Math.abs(x - b.x) < b.hw + r && Math.abs(z - b.z) < b.hw + r && y > b.y - r && y < b.y + b.h + r) this.revealBar(e);
    }
  }
  /** Where the bars face: the player's eye, read once per update. */
  private eye: { x: number; z: number } | null = null;
  private flows = new Map<string, FlowField>();
  private lastDt = 0;
  private projectiles: Projectile[] = [];
  private projMesh: THREE.InstancedMesh;
  private group = new THREE.Group();
  private caveBatch?:EgoProjectionBatch;
  private hazards: Hazards;
  private m = new THREE.Matrix4();
  private euler = new THREE.Euler();
  private boltScale = new THREE.Vector3();
  private time = 0;
  /** Stones on their way down from the ceiling: each becomes a loose cube `t` seconds before it lands. */
  private drops: { owner: number; x: number; y: number; z: number; t: number }[] = [];
  private boltCued = -1;
  private motes = new MoteBudget();

  private fadingCreatures = new Map<number, { view: View; enemy: Enemy; startScale: THREE.Vector3; left: number; farewell?: boolean; ascent?: { t: number; motes: number; y: number } }>();
  private carrying = new Map<number, { prizes: Prize[]; left: number }>();
  private shells = new Map<number, ShellState>();
  /** Allies walking to the door the player went through (issue #327): the door's spot in their room and the seconds left. */
  private doorWalk = new Map<number, { room: number; x: number; y: number; z: number; t: number }>();
  /** The door the player came through last, inside the room it entered, and the way into that room. */
  private entry: { room: number; x: number; y: number; z: number; ix: number; iz: number } | null = null;
  /** Allies standing still on a settled floor this frame (they face the player). */
  private still = new Set<number>();
  private followers = new Set<Enemy>();
  /** Last grounded support for each escort: a hop may begin while already airborne, but cannot carry an ally over a deep ledge. */
  private allyFooting = new WeakMap<Enemy, { x: number; y: number; z: number }>();
  constructor(private scene: THREE.Object3D, private host: EnemyHost, private escortHost?: EscortHost) {
    if(host.caveBatch) this.caveBatch=new EgoProjectionBatch(scene);
    else scene.add(this.group);
    this.projMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.22),
      new THREE.MeshBasicMaterial(), MAX_PROJECTILES);
    this.projMesh.frustumCulled = false;
    this.projMesh.count = 0;
    scene.add(this.projMesh);
    const hazardHost: HazardHost = {
      solid: host.solid,
      actors: () => host.actors(),
      hurt: (t, dmg, cause, owner, from) => host.hurtActor(t, dmg, cause, owner, from),
      affect: (t, effect, seconds) => host.affectActor(t, effect, seconds),
      drawLoot: host.drawLoot,
      push: (t, vx, vz) => { t.body.vx += vx; t.body.vz += vz; },
      live: (shape: Shape) => { const [x, y, z] = shapePoint(shape); host.cue(shape.kind, x, y, z); },
      particles: (x, y, z, c, n, s, size) => host.particles(x, y, z, c, n, s, size),
    };
    this.hazards = new Hazards(scene, hazardHost);
  }

  dispose() {
    for (const v of this.views.values()) { v.hoard?.dispose(); v.transcendence?.dispose(); v.prisma?.dispose(); }
    this.caveBatch?.dispose();
    this.scene.remove(this.group);
    this.scene.remove(this.projMesh);
    this.hazards.dispose();
    // the bars share one geometry and four materials with every other set: take them out before freeing the rest
    for (const bar of this.bars.values()) this.group.remove(bar.group);
    this.bars.clear();
    this.barUntil.clear();
    for (const { view } of this.fadingCreatures.values()) view.transcendence?.dispose();
    this.fadingCreatures.clear();
    this.group.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  }

  /** The hazards of this set's projections (the sky's set has its own; SkyHost.hazards reads it). */
  get hazardField(): Hazards { return this.hazards; }

  rehome(room: number) {
    for (const e of this.list) e.room = room;
    for (const p of this.projectiles) p.room = room;
    this.hazards.rehome(room);
  }

  /** Drops the hazards of every actor of the active realm (a passage between worlds). */
  clearHazards() {
    for (const a of this.host.actors()) this.hazards.clear(a.id);
  }

  /** `hp`, `speed` and `contactDamage` already carry the tier (tierStats); the tier adds its climb, the
   *  power of its strikes and shots, and its look. */
  spawn(def: EnemyDef, id: number, room: number, x: number, y: number, z: number, hp: number, speed: number, contactDamage: number, tags: Set<string>, tier: Tier = 'black') {
    const m = tierMultipliers(def, tier);
    const e: Enemy = {
      id, kind: 'projection', def: def.id, spec: def, faction: 'projection', room, hp, maxHp: hp, scale: 1, speed, contactDamage, tags,
      body: { x, y, z, vx: 0, vy: 0, vz: 0, hw: def.size[0], h: def.size[1], onGround: false },
      spawning: SPAWN_TIME, targetId: -1, retarget: 0, state: 'move', armed: true, timer: 1 + (id % 3) * 0.4, wishX: 0, wishZ: 0, flash: 0, pulse: 0, alive: true,
      tier, climb: m.climb, power: m.damage,
      elemSpeed: 1, inElement: null, elemT: 0,
      hidden: false, stage: 0, hold: 0, frozen: 0, thaw: 0, fear: 0, fearRest: 0, aimX: 0, aimZ: 0, flyY: -1, hover: -1, ghost: false, choke: 0, seq: 0, clock: 0, volley: 2, move: -1, act: 0,
    };
    this.list.push(e);
    this.views.set(id, this.buildView(def, tier, id));
    return e;
  }

  get(id: number) { return this.list.find(e => e.id === id && e.alive); }

  viewOf(id: number): View | undefined { return this.views.get(id) ?? this.fadingCreatures.get(id)?.view; }

  /** A being of imagination's face follows the actual intention. This state is presentation-only. */
  creatureIntention(e: Enemy, positive: boolean, maximum = false) {
    if (!isImaginationBeing(e)) return;
    this.views.get(e.id)?.rig?.reactToIntention(positive);
    if (positive && maximum) {
      const b = e.body;
      this.host.cue('creatureJoy', b.x, b.y + b.h * 0.6, b.z);
    }
  }

  grow(e: Enemy) { setScale(e, grownScale(e.scale, growthStep(e))); }

  shrink(e: Enemy) { setScale(e, shrunkScale(e.scale, growthStep(e))); }

  /** Attacks on the field and hostile projectiles in the air (the sandbox duel measures them). */
  pressure() { return { hazards: this.hazards.size, projectiles: this.projectiles.length }; }

  /** Projections of a room that keep its doors shut: alive and still hostile (allies don't count). */
  blockingIn(room: number) { return this.blockers(room).length; }

  /** The projections `blockingIn` counts. */
  blockers(room: number) { return this.list.filter(e => e.alive && e.room === room && e.faction === 'projection'); }

  /** Id of a hittable enemy touching the sphere (and passing `filter`), or -1. */
  at(x: number, y: number, z: number, r: number, filter?: (e: Enemy) => boolean): number {
    for (const e of this.list) {
      if (!e.alive || e.spawning > 0 || e.hidden || e.tags.has('shut') || (filter && !filter(e))) continue;
      const b = e.body;
      if (Math.abs(x - b.x) < b.hw + r && Math.abs(z - b.z) < b.hw + r && y > b.y - r && y < b.y + b.h + r) return e.id;
    }
    return -1;
  }

  private flee(e: Enemy, ctx: EnemyCtx) {
    const from = ctx.near(e);
    if (!from) { e.wishX = 0; e.wishZ = 0; return; }
    const dx = e.body.x - from.x, dz = e.body.z - from.z, l = Math.hypot(dx, dz) || 1;
    e.wishX = dx / l; e.wishZ = dz / l;
  }

  hurt(e: Enemy, amount: number, kx: number, kz: number, playerCaused = false) {
    if (!e.alive || amount <= 0) return false;
    this.revealBar(e);
    e.flashWarm = false;
    const shell = e.spec.shell;
    if (shell) {
      const next = shellHit(this.shells.get(e.id) ?? shellStart(shell), amount, shell);
      this.shells.set(e.id, next.state);
      if (next.shielded) { e.clock = 0; e.flash = 0.15; e.body.vx += kx; e.body.vz += kz; return false; }
    }
    const gentleRelease = playerCaused && isImaginationBeing(e);
    e.hp = gentleRelease ? imaginationHpAfterHit(e.hp, e.maxHp) : e.hp - amount * (1 - (e.spec.armor ?? 0));
    e.clock = 0;
    e.flash = 0.15;
    e.body.vx += kx; e.body.vz += kz;
    if (e.hp > 0) return false;
    if (e.spec.kind === 'creature' && !playerCaused) { e.hp = 1; this.hide(e, true); return false; }
    this.kill(e, gentleRelease);
    return true;
  }

  /** Love reaches a hostile projection: its bar fills by `amount`, never past the top (combat/polarity.ts). A
   *  shell or armor guards against harm only, so love passes them; it still flashes, resets the clock and pushes. */
  mend(e: Enemy, amount: number, kx: number, kz: number) {
    this.revealBar(e);
    e.flashWarm = false;
    e.hp = Math.min(barTop(e.maxHp), e.hp + amount);
    e.clock = 0;
    e.flash = 0.15;
    e.body.vx += kx; e.body.vz += kz;
  }

  takeCarried(id: number): Prize[] {
    const prizes = this.carrying.get(id)?.prizes ?? [];
    this.carrying.delete(id);
    for (const p of prizes) p.pickup?.obj.removeFromParent();
    return prizes;
  }

  /** A snapshot must never silently erase unconsumed loot. Restore it loose at the thief's feet. */
  carriedPickups(e: Enemy): Pickup[] {
    return this.carrying.get(e.id)?.prizes.flatMap(({ pickup }) => pickup ?
      [{ ...pickup, x: e.body.x, y: e.body.y, z: e.body.z, room: e.room, taken: false }] : []) ?? [];
  }

  private tickTheft(e: Enemy, dt: number) {
    const stash = this.carrying.get(e.id);
    if (!stash || e.faction !== 'projection') return;
    stash.left -= dt;
    while (stash.left <= 1e-8 && stash.prizes.length) {
      stash.left += 3;
      stash.prizes.shift()!.pickup?.obj.removeFromParent();
      this.host.particles(e.body.x, e.body.y + 0.5, e.body.z, pal('cold.white'), 6, 1.5, 0.06);
      if (!stash.prizes.length) this.carrying.delete(e.id);
    }
    // Show the next few actual prizes in a bounded train, not a second set of collectible copies.
    const count = Math.min(4, stash.prizes.length);
    for (let i = 0; i < count; i++) {
      const obj = stash.prizes[i].pickup?.obj;
      if (!obj) continue;
      if (obj.parent !== this.group) this.group.add(obj);
      const a = i * Math.PI / 2 + this.time;
      obj.position.set(e.body.x + 0.36 * Math.cos(a), e.body.y + 0.64 + i * 0.09, e.body.z + 0.36 * Math.sin(a));
      obj.scale.setScalar(i === 0 ? Math.min(0.7, stash.left * 2) : 0.52);
    }
  }

  hideRoom(room: number, hidden: boolean) {
    for (const e of this.list) {
      if (!e.alive || e.room !== room || e.spec.kind !== 'creature') continue;
      if (!hidden) e.hp = e.maxHp;
      this.hide(e, hidden);
    }
  }

  /**
   * A Red projection was released: when the optional falter is on (FALTER_ENABLED, off by default), the
   * hostile projections left in its room hold still for FALTER_SECONDS (DEEPER-BEHAVIOUR), each shedding
   * a few pale motes, with one falling sound. Returns how many.
   */
  falter(released: Enemy, enabled = FALTER_ENABLED): number {
    const who = falterTargets(this.list, released, enabled);
    for (const o of who) {
      o.hold = Math.max(o.hold, FALTER_SECONDS);
      o.pulse = 0;
      this.host.particles(o.body.x, o.body.y + o.body.h + 0.2, o.body.z, pal('cold.body'), 5, 0.6, 0.06);
    }
    if (who.length) this.host.cue('falter', released.body.x, released.body.y, released.body.z);
    return who.length;
  }

  kill(e: Enemy, shrinkAway = false) {
    if (!e.alive) return;
    e.alive = false;
    const b = e.body;
    if (shrinkAway) {
      this.dissolve(e, true);
      this.host.died(e);
      return;
    }
    // release (docs/art/DECISIONS.md §8.6): host chips fall, light rises; no gore, no flash
    for (const p of e.spec.model.slice(0, 8)) if (!p.glow) this.host.particles(b.x + p.pos[0], b.y + p.pos[1], b.z + p.pos[2], p.color, 3, 3, 0.12);
    this.host.particles(b.x, b.y + b.h * 0.6, b.z, pal('light.gold'), 12, 1.6, 0.05);
    this.dissolve(e);
    this.host.died(e);
  }

  private disposeView(v: View) {
    v.hoard?.dispose();
    v.transcendence?.dispose();
    v.prisma?.dispose();
    this.group.remove(v.group);
    v.group.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  }

  private updateCreatureFades(dt: number) {
    for (const [id, fade] of this.fadingCreatures) {
      const { view, enemy: e, startScale } = fade;
      if (fade.ascent) {
        this.playAscent(view, e, fade.ascent, dt);
        if (fade.ascent.t >= TRANSCEND_SECONDS) { this.disposeView(view); this.fadingCreatures.delete(id); }
        continue;
      }
      view.transcendence?.update(dt, transcendProgress(e), true);
      fade.left = Math.max(0, fade.left - dt);
      const factor = Math.min(1, fade.left / (fade.farewell ? PRESENCE_SHRINK_SECONDS : CREATURE_FADE_SECONDS));
      if (factor <= 0) { this.disposeView(view); this.fadingCreatures.delete(id); continue; }
      // Ease smoothly to zero from the exact scale on the last rendered frame; no collider or reward remains.
      view.group.scale.copy(startScale).multiplyScalar(factor * factor * (3 - 2 * factor));
      if (fade.farewell) {
        view.rig?.play(e.spec.motion, { dt, state: e.state, stage: e.stage, move: -1, act: 0, pulse: 0, speed: 0,
          health: barShare(e.hp, e.maxHp), flash: 0, allied: false, kin: 'peace', imagination: true,
          signs: { ...e.signs, silent: 0, met: 1, leaving: 1 - fade.left / PRESENCE_FAREWELL_SECONDS } }, this.moteOutlet(e, false));
        continue;
      }
      view.rig?.play(e.spec.motion, { dt, state: 'move', stage: e.stage, move: -1, act: 0, pulse: 0, speed: 0,
        health: 0, flash: 0, allied: false, kin: 'peace', imagination: true }, null);
    }
  }

  ascend(e: Enemy) {
    const view = this.views.get(e.id);
    const plays = !!view && view.group.visible;
    if (plays) this.transcendenceOf(e, view);
    this.dissolve(e, plays);
    const fade = this.fadingCreatures.get(e.id);
    if (fade) fade.ascent = { t: 0, motes: 0, y: view!.group.position.y };
  }

  private transcendenceOf(e: Enemy, v: View): Transcendence {
    return v.transcendence ??= new Transcendence(v.group, e.def,
      Math.max(...e.spec.model.map(p => p.pos[1] + p.size[1] / 2)), undefined,
      { view: v, def: e.spec, pool: this.host.cosmeticParticles });
  }

  private playAscent(view: View, e: Enemy, ascent: { t: number; motes: number; y: number }, dt: number) {
    ascent.t = Math.min(TRANSCEND_SECONDS, ascent.t + dt);
    const gone = Math.max(0, ascent.t - BLOOM_SECONDS - HOLD_SECONDS) / (TRANSCEND_SECONDS - BLOOM_SECONDS - HOLD_SECONDS);
    view.group.position.y = ascent.y + ASCENT_RISE * gone * gone;
    if (this.eye) {
      const turn = Math.atan2(this.eye.x - e.body.x, this.eye.z - e.body.z) - view.group.rotation.y;
      view.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 4));
    }
    for (const m of view.mats) m.emissive.setRGB(0, 0, 0);
    view.rig?.play(e.spec.motion, { dt, state: 'move', stage: e.stage, move: -1, act: 0, pulse: 0, speed: 0,
      health: barShare(e.hp, e.maxHp), flash: 0, allied: false, kin: 'peace', imagination: true }, null);
    view.transcendence!.leave(ascent.t);
    const away = this.eye ? Math.hypot(this.eye.x - e.body.x, this.eye.z - e.body.z) : 0;
    if (!this.host.mote || away > MOTE_REACH || ascent.t < BLOOM_SECONDS) return;
    ascent.motes += dt * (gone > 0 ? 26 : 5);
    const wide = e.spec.size[0] * 1.2, tall = e.spec.size[1];
    while (ascent.motes >= 1) {
      ascent.motes--;
      const streak = gone > 0 && fx.random() < 0.3;
      const mote: MoteSpec = {
        x: e.body.x + (fx.random() - 0.5) * 2 * wide, z: e.body.z + (fx.random() - 0.5) * 2 * wide,
        y: view.group.position.y + tall * (gone > 0 ? Math.min(1, gone + fx.random() * 0.2) : fx.random()),
        vx: (fx.random() - 0.5) * 0.25, vy: gone > 0 ? 1.4 + fx.random() * 1.8 : 0.4, vz: (fx.random() - 0.5) * 0.25,
        color: pal(fx.random() < 0.5 ? 'light.gold' : 'light.hot'), size: streak ? 0.018 : 0.025 + fx.random() * 0.03,
        life: gone > 0 ? 1.3 + fx.random() * 0.9 : 0.8, calm: true,
        ...(streak ? { len: 0.3, dir: { x: 0, y: 1, z: 0 } } : {}),
      };
      if (gone > 0 && !streak && this.host.cosmeticMote) this.host.cosmeticMote(e.id, mote);
      else this.host.mote(mote);
    }
  }

  farewell(e: Enemy): boolean {
    const view = this.views.get(e.id);
    const plays = !!e.spec.presence && e.spec.surface === '01L' && !!view?.rig && view.group.visible;
    this.dissolve(e, plays);
    const fade = this.fadingCreatures.get(e.id);
    if (plays && fade) { fade.farewell = true; fade.left = PRESENCE_FAREWELL_SECONDS; }
    return plays;
  }

  presenceIntention(e: Enemy, positive: boolean) {
    if (e.spec.presence) this.views.get(e.id)?.rig?.reactToIntention(positive);
  }

  private waitsForFarewell(e: Enemy): boolean {
    if (!e.spec.presence) return false;
    for (const { farewell, enemy } of this.fadingCreatures.values()) {
      if (farewell && Math.hypot(enemy.body.x - e.body.x, enemy.body.z - e.body.z) < 1 && Math.abs(enemy.body.y - e.body.y) < 2) return true;
    }
    return false;
  }

  dissolve(e: Enemy, fade = false) {
    e.alive = false;
    for (const p of this.carrying.get(e.id)?.prizes ?? []) p.pickup?.obj.removeFromParent();
    this.hazards.clear(e.id);
    this.drops = this.drops.filter(d => d.owner !== e.id);
    this.doorWalk.delete(e.id);
    this.still.delete(e.id);
    const v = this.views.get(e.id);
    if (v) {
      if (fade && v.group.visible) {
        v.transcendence?.endLife();
        this.fadingCreatures.set(e.id, { view: v, enemy: e, startScale: v.group.scale.clone(), left: CREATURE_FADE_SECONDS });
      } else this.disposeView(v);
      this.views.delete(e.id);
    }
    const bar = this.bars.get(e.id);
    if (bar) { this.group.remove(bar.group); this.bars.delete(e.id); }
    this.barUntil.delete(e.id);
  }

  hide(e: Enemy, hidden: boolean) {
    if (e.hidden === hidden) return;
    e.hidden = hidden;
    const v = this.views.get(e.id);
    if (v) v.group.visible = !hidden;
    if (hidden) v?.transcendence?.hideStars();
    if (hidden) this.host.particles(e.body.x, e.body.y + 0.4, e.body.z, pal('mat.dirt.base'), 6, 1.5, 0.06);
  }

  update(dt: number) {
    this.time += dt;
    this.lastDt = dt;
    this.motes.refill(dt);
    const host = this.host;
    const actors = [...host.actors()];
    const you = actors.find(a => a.kind === 'player');
    this.eye = you ? { x: you.body.x, z: you.body.z } : null;
    const ctx: EnemyCtx = {
      dt,
      draw: () => host.draw(),
      target: e => this.target(e, actors),
      near: e => {
        let best: Actor | null = null, bd = Infinity;
        for (const a of actors) if (a !== e && a.alive && a.faction === 'self') { const d = Math.hypot(a.body.x - e.body.x, a.body.z - e.body.z); if (d < bd) { bd = d; best = a; } }
        return best ? { id: best.id, x: best.body.x, y: best.body.y, z: best.body.z, vx: best.body.vx, vz: best.body.vz } : null;
      },
      dist: (e, t) => Math.hypot(t.x - e.body.x, t.z - e.body.z),
      toward: (e, t) => this.toward(e, t),
      circuit: e => host.circuit?.(e.room) ?? null,
      shootAt: (e, x, y, z) => this.shoot(e, x, y, z),
      burst: (e, r) => host.burst(e, r),
      kill: e => this.kill(e),
      strike: (e, s: Strike) => this.hazards.add(e.id, e.faction, `enemy:${e.def}`, (e.power ?? 1) === 1 ? s : { ...s, damage: s.damage * e.power! }, e.room),
      bolt: (e, dx, dy, dz, speed, damage, radius) => this.bolt(e, dx, dy, dz, speed, damage, radius),
      practices: () => host.practices(),
      health: () => host.health(),
      bombs: () => host.bombs(),
      placeBomb: (e, blast) => host.placeBomb(e, blast),
      solid: host.solid,
      clone: e => host.clone?.(e) ?? null,
      safe: (e, x, y, z) => this.safeCell(e, x, y, z),
      centre: e => { const rm = host.room(e.room); return [(rm.hx ?? rm.x0) + ROOM_W / 2, (rm.hz ?? rm.z0) + ROOM_D / 2]; },
      quiet: e => this.blockingIn(e.room) === 0,
      gather: e => this.gather(e),
      patients: e => this.list.filter(o => o !== e && o.alive && !o.hidden && o.spawning <= 0 &&
        o.room === e.room && o.faction === 'projection' && (o.spec.kind ?? 'projection') === 'projection' && o.hp < o.maxHp),
      others: (e, radius, ids) => this.list.filter(o => o !== e && o.alive && o.room === e.room && ids.includes(o.def)
        && Math.hypot(o.body.x - e.body.x, o.body.z - e.body.z) < radius),
      bounds: e => { const rm = host.room(e.room); return [rm.x0, rm.z0, rm.x0 + (rm.w ?? ROOM_W) - 1, rm.z0 + (rm.d ?? ROOM_D) - 1]; },
      cue: (e, kind) => host.cue(kind, e.body.x, e.body.y, e.body.z, e.def),
      prize: e => {
        let best: { x: number; y: number; z: number } | null = null, bd = Infinity;
        for (const p of host.pickupsIn(e.room)) { const d = Math.hypot(p.x - e.body.x, p.z - e.body.z); if (d < bd) { bd = d; best = p; } }
        return best ? { id: -1, x: best.x, y: best.y, z: best.z } : null;
      },
      steal: e => {
        const near = host.pickupsIn(e.room).filter(p => Math.hypot(p.x - e.body.x, p.y - e.body.y, p.z - e.body.z) < 1.2);
        if (!near.length) return false;
        const stash = this.carrying.get(e.id) ?? { prizes: [], left: 3 };
        for (const p of near) { p.take(); stash.prizes.push(p); }
        this.carrying.set(e.id, stash);
        return true;
      },
      carried: e => this.carrying.get(e.id)?.prizes.length ?? 0,
      hide: (e, hidden) => this.hide(e, hidden),
      arena: (e, what) => host.arena(e, what),
      summon: (e, ids) => host.summon(e, ids),
      allies: () => host.allies?.() ?? [],
      summonNear: (e, id) => host.summonNear?.(e, id) ?? false,
      summoned: e => host.summoned?.(e) ?? 0,
      quake: (_e, x, y, z, power) => host.quake(x, y, z, power),
      crash: (e, dx, dz) => this.crash(e, dx, dz),
      rain: (e, x, y, z, damage) => this.rain(e, x, y, z, damage),
      rockfall: (e, x, y, z, lead, damage) => this.rockfall(e, x, y, z, lead, damage),
      fx: (x, y, z, c, n, s, size) => host.particles(x, y, z, c, n, s, size),
    };
    this.caveBatch?.begin();
    this.updateDrops(dt);
    this.still.clear();
    this.gatherRetinue();
    for (const e of this.list) {
      if (!e.alive) continue;
      if (host.away?.(e)) { this.suspend(e); continue; }
      const b = e.body;
      if (e.spawning > 0) {
        // materialising: cubes converge on the spot, harmless and unhittable
        e.spawning -= dt;
        if (fx.random() < 0.6) {
          const a = fx.random() * Math.PI * 2, r = 1.2 + fx.random();
          host.particles(b.x + Math.cos(a) * r, b.y + 0.2 + fx.random() * 1.4, b.z + Math.sin(a) * r, e.spec.model[0].color, 1, 0.6, 0.08);
        }
        if (e.spawning <= 0) {
          // step off the spawn spot so a queue of spawns doesn't stack
          const a = (e.id * 2.39996) % (Math.PI * 2);
          b.vx = Math.cos(a) * 2.5; b.vz = Math.sin(a) * 2.5;
        }
        this.draw(e);
        continue;
      }
      // a presence with no room (the Gardener, room -1, game.ts spawnGardener) has no room to walk in, no leash and no
      // flow field: it stands where it was placed. Without this the room lookups below throw every frame and the
      // rest of the frame (debris, cracks) never runs.
      if (!host.room(e.room)) { if (!e.tags.has(RESIDENT)) { b.vx = 0; b.vz = 0; } this.draw(e); continue; }
      // a creature hidden by a hit waits for its room to clear; a projection that hides on its own
      // (Avoidance shut, Pretence) keeps thinking, or it would never come out and its room would
      // stay sealed with nothing left to shoot (issue #301)
      if (e.hidden) {
        if (e.spec.kind !== 'creature') {
          this.smother(e, dt);
          if (!e.alive) continue;
          this.unbury(e); e.spec.behaviour.update(e, ctx);
        }
        b.vx = 0; b.vz = 0; this.draw(e); continue;
      }
      if (e.frozen <= 0 && e.thaw > 0) e.thaw = Math.max(0, e.thaw - dt);
      tickFearRest(e, dt);
      if (e.frozen > 0) {
        e.frozen -= dt; e.wishX = 0; e.wishZ = 0;
        if (e.frozen <= 0) { e.frozen = 0; e.thaw = FREEZE_CADENCE; }
      }
      else if (e.fear > 0) { e.fear -= dt; this.flee(e, ctx); }
      else if (e.hold > 0) { e.hold -= dt; e.wishX = 0; e.wishZ = 0; }
      else if (this.escortHost && e.faction === 'self' && (this.escortHost.settled?.(e.room) || this.staysBehind(e)) && !this.doorWalk.has(e.id) && !this.foeInRoom(e, actors)) {
        e.wishX = 0; e.wishZ = 0;
        this.still.add(e.id);
      }
      else {
        e.spec.behaviour.update(e, ctx);
        if (this.escortHost && isAlly(e)) this.escort(e, actors, dt);
      }
      if (e.driven) {
        this.smother(e, dt);
        if (!e.alive) continue;
        if (b.y < -10) { this.kill(e); continue; }
        this.unbury(e);
        e.flash = Math.max(0, e.flash - dt);
        this.draw(e);
        continue;
      }
      // A Mossling offering rest remains beside the player without changing its physical size.
      if (e.def === 'mossling' && e.mossRestActive) { e.wishX = 0; e.wishZ = 0; }
      // leash: an enemy that wandered out of its room heads back to the centre of its home cell (a
      // room's space may be any shape, its home cell is always open)
      const rm = host.room(e.room);
      const rw = rm.w ?? ROOM_W, rd = rm.d ?? ROOM_D;
      const inside = b.x > rm.x0 - 0.5 && b.x < rm.x0 + rw + 0.5 && b.z > rm.z0 - 0.5 && b.z < rm.z0 + rd + 0.5;
      if (!inside) {
        const dx = (rm.hx ?? rm.x0) + ROOM_W / 2 - b.x, dz = (rm.hz ?? rm.z0) + ROOM_D / 2 - b.z, l = Math.hypot(dx, dz) || 1;
        e.wishX = dx / l; e.wishZ = dz / l;
      }
      if (e.hover >= 0 && !e.ghost) this.steerFlier(e);
      if (e.def === 'scarcity') this.tickTheft(e, dt);
      const blend = 1 - Math.exp(-(b.onGround || e.flyY >= 0 ? 10 : 2) * dt);
      b.vx += (e.wishX * e.speed * e.elemSpeed - b.vx) * blend;
      b.vz += (e.wishZ * e.speed * e.elemSpeed - b.vz) * blend;
      if (e.flyY >= 0) b.vy += Math.max(-FLY_MAX, Math.min(FLY_MAX, (e.flyY - b.y) * FLY_GAIN)) - b.vy;
      else b.vy = Math.max(b.vy - GRAVITY * dt, -30);
      this.smother(e, dt);
      if (!e.alive) continue;
      this.unbury(e);
      const wantX = b.vx, wantZ = b.vz, wasGround = b.onGround;
      const dashing = !!e.dash;
      const walls = dashing || e.ghost || e.flyY >= 0 ? undefined : this.avoidWalls(e);
      const from = { x: b.x, y: b.y, z: b.z };
      if (dashing) stepDash(e, host, dt);
      else moveBody(e.ghost ? NO_SOLID : host.solid, b, dt, walls);
      // An ally never goes over a ledge deeper than its step (issue #327), even if its hop began on a prior
      // airborne frame. Hostile projections still can; habitat creatures keep their grounded-only rule.
      const escort = !!this.escortHost && isAlly(e);
      if (escort && wasGround) this.allyFooting.set(e, from);
      const footing = escort ? this.allyFooting.get(e) : wasGround && e.tags.has('habitat') ? from : undefined;
      if (footing && !e.ghost && e.flyY < 0) holdLedge(host.solid, b, footing, this.climbStep(e));
      if (!dashing && e.spec.breaks && b.onGround && !wasGround) this.crackBelow(e);
      const blockedX = Math.abs(wantX) > 0.05 && b.vx === 0, blockedZ = Math.abs(wantZ) > 0.05 && b.vz === 0;
      if (!dashing && b.onGround && (blockedX || blockedZ)) {
        const fx = b.x + Math.sign(wantX) * (b.hw + 0.2), fz = b.z + Math.sign(wantZ) * (b.hw + 0.2);
        if (boxHits(host.solid, fx, b.y, fz, b.hw, b.h)) {
          // the lowest step it can take, up to its tier's climb
          const climb = climbOf(e.climb ?? 0);
          let hopped = false;
          for (let k = 1; k <= climb; k++) if (!boxHits(host.solid, fx, b.y + k + 0.05, fz, b.hw, b.h)) { b.vy = STEP_HOP * Math.sqrt(k); hopped = true; break; }
          // an ally of a climber kind steps up two (issue #327); a hostile never does
          if (!hopped && this.escortHost && isAlly(e) && stepOf(e) > 1 && !boxHits(host.solid, fx, b.y + 2.05, fz, b.hw, b.h)
            && !boxHits(host.solid, b.x, b.y + 1.05, b.z, b.hw, b.h)) b.vy = CLIMB_JUMP;
        }
      }
      if (!dashing && e.spec.breaks && (blockedX || blockedZ)) this.smashAhead(e, Math.sign(wantX) * +blockedX, Math.sign(wantZ) * +blockedZ, dt);
      if (e.spec.kind === 'boss' && e.spec.breaks && rm && b.onGround) this.smashSides(e, rm, dt);
      if (b.y < -10) { this.kill(e); continue; }
      // touching actors it is hostile to (the game rate-limits each pair)
      for (const a of actors) {
        if (!e.armed || e.frozen > 0) break;
        if (a === e || !a.alive || a.spawning > 0 || !hostile(e.faction, a.faction) || a.room !== e.room) continue;
        const o = a.body;
        if (Math.abs(o.x - b.x) < o.hw + b.hw && Math.abs(o.z - b.z) < o.hw + b.hw && o.y < b.y + b.h && o.y + o.h > b.y) host.contact(e, a);
      }
      e.flash = Math.max(0, e.flash - dt);
      this.draw(e);
    }
    this.caveBatch?.end();
    this.updateCreatureFades(dt);
    // what an enemy left behind in another room cannot follow the player into this one (issue #471)
    this.hazards.update(dt, you?.room);
    this.updateProjectiles(dt, actors, you?.room);
    // forget the dead
    for (let i = this.list.length - 1; i >= 0; i--) if (!this.list[i].alive) this.list.splice(i, 1);
  }

  /**
   * Suffocation (issue #480): a projection whose body is inside solid blocks at the start of its frame, before `unbury`
   * tries to free it, takes a tick every SUFFOCATION_INTERVAL seconds it stays there. A body that unbury frees in that
   * same frame never ticks. Ghosts pass through walls by design; creatures and bosses take no ticks (not projections).
   * One box test per projection per frame.
   */
  private smother(e: Enemy, dt: number) {
    const b = e.body;
    if (e.ghost || (e.spec.kind ?? 'projection') !== 'projection' || !boxHits(this.host.solid, b.x, b.y, b.z, b.hw, b.h)) { e.choke = 0; return; }
    e.choke += dt;
    while (e.choke >= SUFFOCATION_INTERVAL && e.alive) {
      e.choke -= SUFFOCATION_INTERVAL;
      this.host.suffocate(e, SUFFOCATION_TICK);
    }
  }

  /**
   * A suffocation tick, as plain harm: armour and a shell do not turn it aside, it is not a hit, so nothing splits on it.
   * At zero the projection is released (hostile) or dies (ally), as a hit would. The game calls this after `actorDamage`.
   */
  suffocate(e: Enemy, amount: number) {
    if (!e.alive) return;
    this.revealBar(e);
    e.hp -= amount;
    e.flash = 0.15;
    const b = e.body;
    this.host.particles(b.x, b.y + b.h * 0.5, b.z, pal('mat.dirt.base'), 4, 1.2, 0.06);
    if (e.hp <= 0) this.kill(e);
  }

  /**
   * Caught inside blocks (a stone landed on it, its spawn spot was filled while it formed), a body
   * could never move again: it goes out to the nearest open spot of its room, never through a wall;
   * one already out of its room may land anywhere (issue #301). A ghost passes through walls by
   * design and is left alone. Costs one box test while the body is free.
   */
  private unbury(e: Enemy) {
    if (e.ghost) return;
    const b = e.body, rm = this.host.room(e.room);
    const x0 = rm.x0, z0 = rm.z0, x1 = rm.x0 + (rm.w ?? ROOM_W), z1 = rm.z0 + (rm.d ?? ROOM_D);
    const out = b.x < x0 - 0.5 || b.x > x1 + 0.5 || b.z < z0 - 0.5 || b.z > z1 + 0.5;
    freeBody(this.host.solid, b, (x, z) => out || x - b.hw >= x0 && x + b.hw <= x1 && z - b.hw >= z0 && z + b.hw <= z1);
  }

  /**
   * The nearest live actor hostile to `e` in its own room, within disengageRange of it (issue #471). Chosen at 4 Hz,
   * and only switched for one at least RETARGET_MARGIN blocks closer, so equidistant targets don't jitter. A target
   * that leaves the room, or goes past the range, is dropped at once: the enemy idles until one comes back.
   */
  private target(e: Enemy, actors: Actor[]): TargetView | null {
    const rm = this.host.room(e.room);
    const reach = rm ? disengageRange(rm) : Infinity;
    const dist = (a: Actor) => Math.hypot(a.body.x - e.body.x, a.body.z - e.body.z);
    const valid = (a: Actor | undefined) => !!a && a.alive && a.spawning <= 0 && hostile(e.faction, a.faction) && a.room === e.room && dist(a) <= reach;
    let cur = e.targetId >= 0 ? this.host.actor(e.targetId) : undefined;
    if (!valid(cur)) { cur = undefined; e.targetId = -1; e.retarget = 0; }
    e.retarget -= this.lastDt;
    if (e.retarget <= 0) {
      e.retarget = RETARGET;
      let best: Actor | undefined, bestCost = Infinity;
      for (const a of actors) {
        if (a === e || !valid(a)) continue;
        const c = dist(a);
        if (c < bestCost) { best = a; bestCost = c; }
      }
      if (best && (!cur || bestCost < dist(cur) - RETARGET_MARGIN)) { cur = best; e.targetId = best.id; }
    }
    return cur ? { id: cur.id, x: cur.body.x, y: cur.body.y, z: cur.body.z, vx: cur.body.vx, vz: cur.body.vz } : null;
  }

  private suspend(e: Enemy) {
    this.doorWalk.delete(e.id);
    e.targetId = -1;
    e.retarget = 0;
    const bar = this.bars.get(e.id);
    if (bar) bar.group.visible = false;
  }

  private gatherRetinue() {
    if (!this.escortHost) return;
    for (const e of this.list) if (e.faction !== 'self') e.joined = undefined;
    const floorOf = (room: number) => this.escortHost!.floor?.(room) ?? 0;
    const floors = new Map<number, Enemy[]>();
    for (const e of this.list) {
      if (!e.alive || e.faction !== 'self' || e.spec.kind === 'boss' || !this.host.room(e.room)) continue;
      const k = floorOf(e.room), mates = floors.get(k);
      if (mates) mates.push(e); else floors.set(k, [e]);
    }
    this.followers.clear();
    for (const mates of floors.values()) for (const e of retinue(mates)) this.followers.add(e);
    const p = this.escortHost.player();
    for (const e of this.list) {
      if (this.staysBehind(e)) { this.doorWalk.delete(e.id); continue; }
      if (!this.followers.has(e) || !p || this.entry?.room !== p.room || e.room === p.room || floorOf(e.room) !== floorOf(p.room) || e.spawning > 0 || e.hidden || this.doorWalk.has(e.id)) continue;
      this.doorWalk.set(e.id, { room: e.room, x: e.body.x, y: e.body.y, z: e.body.z, t: DOOR_WALK_TIME });
    }
  }

  private staysBehind(e: Enemy): boolean {
    return e.faction === 'self' && e.spec.kind !== 'boss' && !this.followers.has(e);
  }

  private foeInRoom(e: Enemy, actors: Actor[]): boolean {
    return actors.some(a => a.alive && a.spawning <= 0 && a.room === e.room && hostile(e.faction, a.faction));
  }

  /**
   * An ally's way around the player (issue #327, MOVEMENT.md): with nothing hostile in its room a projection
   * on your side follows you at FOLLOW_NEAR to FOLLOW_FAR blocks; one left behind at a door walks to it and
   * comes through; any ally keeps ALLY_SPACING from the others, leaves a doorway or corridor you walk toward,
   * steps out of the line of your shots and of the path you walk, and keeps PERSONAL_GAP between its box and
   * yours. It only reshapes the wish the behaviour set (and shoves, a little, what it walks into).
   */
  private escort(e: Enemy, actors: Actor[], dt: number) {
    if (this.walkToDoor(e, dt)) return;
    const p = this.escortHost!.player();
    if (!p || p.room !== e.room) return;
    const b = e.body, pb = p.body, solid = this.host.solid;
    const d = Math.hypot(pb.x - b.x, pb.z - b.z);
    if (e.faction === 'self' && !this.foeInRoom(e, actors)) {
      if (d > FOLLOW_FAR) [e.wishX, e.wishZ] = this.toward(e, { id: p.id, x: pb.x, y: pb.y, z: pb.z });
      else if (d < FOLLOW_NEAR) { const l = d || 1; e.wishX = (b.x - pb.x) / l; e.wishZ = (b.z - pb.z) / l; }
      else { e.wishX = 0; e.wishZ = 0; }
    }
    const allies = this.list.filter(o => o.alive && o.spawning <= 0 && !o.hidden && o.room === e.room && isAlly(o));
    const [sx, sz] = spacing(b, allies.map(o => o.body));
    let wish: [number, number] = [e.wishX + sx, e.wishZ + sz];
    this.shove(e, allies, pb, dt);
    const rm = this.host.room(e.room);
    const bounds: [number, number, number, number] = [rm.x0 - 1, rm.z0 - 1, rm.x0 + (rm.w ?? ROOM_W), rm.z0 + (rm.d ?? ROOM_D)];
    const out = d <= YIELD_RADIUS && approaching(b, pb) ? yieldStep(solid, b, pb, bounds) : null;
    if (out) wish = out;
    else {
      const speed = Math.hypot(pb.vx, pb.vz);
      const walk: [number, number, number] = speed > 1e-3 ? [pb.vx / speed, 0, pb.vz / speed] : [0, 0, 0];
      let dir = p.aim, side = laneSide(b, pb.x, pb.y + p.eye, pb.z, p.aim, SHOT_RANGE);
      if (!side && approaching(b, pb)) { dir = walk; side = laneSide(b, pb.x, pb.y + pb.h / 2, pb.z, walk, PATH_RANGE, pb.hw + LANE_GAP); }
      if (side) wish = this.sidestep(e, dir, side, wish);
    }
    [e.wishX, e.wishZ] = keepClear(b, pb, wish);
  }

  /** Pushing, to be tried (owner, #327): an ally walking into another ally passes ALLY_PUSH of that walk on to it, and
   *  walking into you moves you PLAYER_PUSH of it, only where you stay on the ground and out of the elements. */
  private shove(e: Enemy, allies: Enemy[], pb: Escortee['body'], dt: number) {
    const b = e.body;
    const into = (o: { x: number; z: number }): [number, number, number] => {
      const dx = o.x - b.x, dz = o.z - b.z, l = Math.hypot(dx, dz);
      if (l < 1e-3) return [0, 0, 0];
      return [dx / l, dz / l, Math.max(0, (b.vx * dx + b.vz * dz) / l)];
    };
    if (ALLY_PUSH > 0) for (const o of allies) {
      if (o === e || !overlaps(b, o.body)) continue;
      const [ux, uz, v] = into(o.body);
      o.body.vx += ux * v * ALLY_PUSH; o.body.vz += uz * v * ALLY_PUSH;
    }
    if (PLAYER_PUSH > 0 && overlaps(b, pb)) {
      const [ux, uz, v] = into(pb);
      if (v > 0) nudgePlayer(this.host.solid, this.unsafe, pb, ux * v * PLAYER_PUSH * dt, uz * v * PLAYER_PUSH * dt);
    }
  }

  private unsafe = (x: number, y: number, z: number) => !!this.escortHost?.unsafe?.(x, y, z);

  /**
   * The player crossed from room `from` into room `to` of the same floor (issue #327, MOVEMENT.md "Through
   * doors"): allies of `from` within TELEPORT_RADIUS are set down inside the door, in the new room, at once;
   * the others walk to the door and come through when they reach it or when DOOR_WALK_TIME runs out.
   */
  crossDoor(from: number, to: number) {
    const p = this.escortHost?.player();
    if (!p || from === to) return;
    this.gatherRetinue();
    const settled = this.escortHost?.settled?.(from);
    const pb = p.body, a = this.host.room(from), c = this.host.room(to);
    const speed = Math.hypot(pb.vx, pb.vz);
    let ix = 0, iz = 0;
    if (speed > 1) { ix = pb.vx / speed; iz = pb.vz / speed; }
    else {
      ix = c.x0 + (c.w ?? ROOM_W) / 2 - (a.x0 + (a.w ?? ROOM_W) / 2);
      iz = c.z0 + (c.d ?? ROOM_D) / 2 - (a.z0 + (a.d ?? ROOM_D) / 2);
    }
    // a door is crossed along one axis: snap the heading to it
    if (Math.abs(ix) >= Math.abs(iz)) { ix = Math.sign(ix) || 1; iz = 0; } else { iz = Math.sign(iz); ix = 0; }
    this.entry = { room: to, x: pb.x, y: pb.y, z: pb.z, ix, iz };
    const allies = this.list.filter(e => e.alive && e.spawning <= 0 && !e.hidden && e.faction === 'self' && e.room === from && !this.staysBehind(e) && !(settled && e.spec.kind === 'boss'))
      .map(e => ({ e, d: Math.hypot(e.body.x - pb.x, e.body.z - pb.z) })).sort((u, v) => u.d - v.d);
    for (const { e, d } of allies) {
      if (d <= TELEPORT_RADIUS && this.enter(e)) continue;
      this.doorWalk.set(e.id, { room: from, x: pb.x - ix * 0.6, y: pb.y, z: pb.z - iz * 0.6, t: DOOR_WALK_TIME });
    }
  }

  /** Sets an ally down inside the door the player came through last. False when there is no room for it there. */
  private enter(e: Enemy, crowded = false): boolean {
    const at = this.entry, p = this.escortHost?.player();
    if (!at || !p) return false;
    const rm = this.host.room(at.room);
    const taken = [p.body, ...this.list.filter(o => !crowded && o !== e && o.alive && o.room === at.room).map(o => o.body)];
    const bounds: [number, number, number, number] = [rm.x0, rm.z0, rm.x0 + (rm.w ?? ROOM_W), rm.z0 + (rm.d ?? ROOM_D)];
    const spot = entrySpot(this.host.solid, this.unsafe, at, [at.ix, at.iz], e.body.hw, e.body.h, taken, bounds);
    if (!spot) return false;
    const b = e.body;
    this.host.particles(b.x, b.y + b.h * 0.6, b.z, pal('light.ember'), 6, 1, 0.05);
    b.x = spot.x; b.y = spot.y; b.z = spot.z; b.vx = 0; b.vy = 0; b.vz = 0;
    e.room = at.room; e.targetId = -1; e.retarget = 0;
    this.doorWalk.delete(e.id);
    this.host.particles(b.x, b.y + b.h * 0.6, b.z, pal('light.ember'), 6, 1, 0.05);
    return true;
  }

  /** An ally left behind walks to the door; true while it does (its wish is the walk). */
  private walkToDoor(e: Enemy, dt: number): boolean {
    const w = this.doorWalk.get(e.id);
    if (!w) return false;
    if (w.room !== e.room) { this.doorWalk.delete(e.id); return false; }
    w.t -= dt;
    const near = Math.hypot(e.body.x - w.x, e.body.z - w.z) <= DOOR_REACH;
    if ((near || w.t <= 0) && this.enter(e, w.t <= 0)) return true;
    if (w.t <= 0) { this.doorWalk.delete(e.id); return false; }
    [e.wishX, e.wishZ] = near ? [0, 0] : this.toward(e, { id: -2, x: w.x, y: w.y, z: w.z });
    return true;
  }

  /** Out of a line, to the open side (the one it already leans to first), keeping the wish's part along the line. */
  private sidestep(e: Enemy, dir: [number, number, number], side: number, wish: [number, number]): [number, number] {
    const b = e.body, l = Math.hypot(dir[0], dir[2]);
    if (l < 1e-3) return wish;
    const ux = dir[0] / l, uz = dir[2] / l, along = Math.max(0, wish[0] * ux + wish[1] * uz);
    for (const s of [side, -side]) {
      const step = across(dir, s)!;
      const x = Math.floor(b.x + step[0] * (b.hw + 0.5)), z = Math.floor(b.z + step[1] * (b.hw + 0.5)), y = Math.floor(b.y + 0.05);
      if (this.host.solid(x, y, z) || this.host.solid(x, y + 1, z)) continue;
      return [ux * along + step[0], uz * along + step[1]];
    }
    return wish;
  }

  /**
   */
  /** One extra draw per active hoard. Leave the movement hull narrow enough for a doorway. */
  private gather(e: Enemy) {
    const v = this.views.get(e.id), b = e.body, limit = 16;
    if (!v || !this.host.takeVoxel || (v.hoard?.count ?? 0) >= limit) return;
    const floor = this.host.room(e.room).y0;
    for (let r = 1; r <= 3; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const x = Math.floor(b.x) + i, z = Math.floor(b.z) + j;
      for (let y = floor + 1; y >= floor; y--) {
        if (!this.host.solid(x, y, z) || this.host.solid(x, y + 1, z)) continue;
        const tint = this.host.takeVoxel(e, x, y, z);
        if (tint === undefined) continue;
        if (!v.hoard) {
          v.hoard = new THREE.InstancedMesh(new THREE.BoxGeometry(0.37, 0.37, 0.37), new THREE.MeshLambertMaterial(), limit);
          v.hoard.count = 0; v.group.add(v.hoard);
        }
        const pile = v.hoard, n = pile.count++, angle = n * 2.4;
        const radius = 0.54 + n * 0.023;
        pile.setMatrixAt(n, new THREE.Matrix4().makeTranslation(Math.cos(angle) * radius, 0.32 + (n % 4) * 0.37, Math.sin(angle) * radius));
        pile.setColorAt(n, new THREE.Color(tint));
        pile.instanceMatrix.needsUpdate = true; pile.instanceColor!.needsUpdate = true;
        pile.computeBoundingSphere();
        this.host.particles(x + 0.5, y + 0.5, z + 0.5, tint, 6, 1, 0.09);
        return;
      }
    }
  }

  private avoidWalls(e: Enemy): Solid | undefined {
    const b = e.body;
    const { hazard, lava, solid } = this.host;
    const escape = hazard(e, Math.floor(b.x), Math.floor(b.y), Math.floor(b.z)) === 'avoid';
    // Horizontal collision used to test only the current altitude. A pool below a lip
    // could therefore be invisible until the body had already stepped into thin air.
    // Probe down to the room's deepest pool, stopping at real footing (bridges).
    // Only genuine committed leaps and vaults can cross; ordinary step hops cannot.
    const guard = lava && (e.spec.kind ?? 'projection') === 'projection' && e.state !== 'air';
    if (!guard) return escape ? undefined : (x, y, z) => hazard(e, x, y, z) === 'avoid';
    const bottom = this.host.room(e.room).y0 - 2;
    const startX = Math.floor(b.x), startZ = Math.floor(b.z);
    return (x, y, z) => {
      if (!escape && hazard(e, x, y, z) === 'avoid') return true;
      if (y !== Math.floor(b.y + 0.0001) || (x === startX && z === startZ)) return false;
      for (let j = y; j >= bottom && !solid(x, j, z); j--) if (lava(x, j, z)) return true;
      return false;
    };
  }

  private safeCell(e: Enemy, x: number, y: number, z: number): boolean {
    const cx = Math.floor(x), cy = Math.floor(y), cz = Math.floor(z);
    return this.host.solid(cx, cy - 1, cz) && !this.host.solid(cx, cy, cz) && !this.host.solid(cx, cy + 1, cz)
      && this.host.hazard(e, cx, cy, cz) !== 'avoid';
  }

  private crackBelow(e: Enemy) {
    const b = e.body, tier = e.spec.breaks!.tier, damage = e.spec.breaks!.power;
    const x0 = Math.floor(b.x - b.hw + 0.05), x1 = Math.floor(b.x + b.hw - 0.05), z0 = Math.floor(b.z - b.hw + 0.05), z1 = Math.floor(b.z + b.hw - 0.05);
    const y = Math.floor(b.y) - 1;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (this.host.solid(x, y, z)) this.host.smash(e, x, y, z, tier, damage);
    }
  }

  private smashSides(e: Enemy, rm: RoomArea, dt: number) {
    const b = e.body, tier = e.spec.breaks!.tier, damage = e.spec.breaks!.power * dt;
    const w = rm.w ?? ROOM_W, d = rm.d ?? ROOM_D;
    const x0 = Math.max(Math.floor(b.x - b.hw - 1), rm.x0), x1 = Math.min(Math.floor(b.x + b.hw + 1), rm.x0 + w - 1);
    const z0 = Math.max(Math.floor(b.z - b.hw - 1), rm.z0), z1 = Math.min(Math.floor(b.z + b.hw + 1), rm.z0 + d - 1);
    const y0 = Math.floor(b.y + 1), y1 = Math.floor(b.y + b.h - 0.1);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (x >= b.x - b.hw && x + 1 <= b.x + b.hw && z >= b.z - b.hw && z + 1 <= b.z + b.hw) continue;
      for (let y = y0; y <= y1; y++) if (this.host.solid(x, y, z)) this.host.smash(e, x, y, z, tier, damage);
    }
  }

  private smashAhead(e: Enemy, sx: number, sz: number, dt: number) {
    const b = e.body, tier = e.spec.breaks!.tier, damage = e.spec.breaks!.power * dt;
    const x = Math.floor(b.x + sx * (b.hw + 0.1)), z = Math.floor(b.z + sz * (b.hw + 0.1));
    for (let y = Math.floor(b.y + 0.1); y <= Math.floor(b.y + b.h - 0.1); y++) {
      if (this.host.solid(x, y, z) && this.host.smash(e, x, y, z, tier, damage)) return;
    }
  }

  /** The height of the surface under (x, z), looking from `y0` (a column that is solid there is climbed, an open one is descended). */
  private surfaceAt(x: number, y0: number, z: number): number {
    const cx = Math.floor(x), cz = Math.floor(z), solid = this.host.solid;
    let y = Math.floor(y0), n = 0;
    if (solid(cx, y, cz)) {
      while (solid(cx, y, cz) && n++ < FLY_SCAN) y++;
      return y;
    }
    while (!solid(cx, y - 1, cz) && n++ < FLY_SCAN) y--;
    return y;
  }

  /**
   * A flyer that hovers (`e.hover`). It keeps `hover` blocks over the surface under it and under the
   * way ahead (so it climbs a step before the step, never into it), stays under the ceiling, and
   * turns its heading away from a wall it would hit, so it slides along walls instead of pressing
   * on them (issue #21). It sets `flyY` every frame; the walkers' rules do not apply to it.
   */
  private steerFlier(e: Enemy) {
    const b = e.body, solid = this.host.solid;
    const speed = Math.hypot(e.wishX, e.wishZ);
    const ux = speed > 0.01 ? e.wishX / speed : 0, uz = speed > 0.01 ? e.wishZ / speed : 0;
    const look = b.hw + 0.7, head = b.y + b.h;
    const here = this.surfaceAt(b.x, head, b.z);
    const ahead = speed > 0.01 ? this.surfaceAt(b.x + ux * look, head, b.z + uz * look) : here;
    // a step ahead is climbed early; anything taller is a wall, and the heading turns off it instead
    let y = (ahead - here <= FLY_STEP ? Math.max(here, ahead) : here) + e.hover;
    // An allied flier's dart can pursue another flier above its usual hover band.
    // It still follows the surface below and never escapes the ceiling clamp.
    if (e.faction === 'self' && (e.def === 'distraction' || e.def === 'noise')
      && (e.state === 'windup' || e.state === 'dart') && e.targetId >= 0) {
      const foe = this.host.actor(e.targetId);
      if (foe?.alive && foe.room === e.room && hostile(e.faction, foe.faction)) {
        const eye = foe.body.y + (foe.body.h - b.h) * 0.5;
        y = Math.max(y, Math.min(y + 1, eye));
      }
    }
    // under the ceiling, but never under the surface it floats over
    const cx = Math.floor(b.x), cz = Math.floor(b.z);
    for (let c = Math.floor(y); c <= Math.floor(y + b.h) + 1; c++) {
      if (solid(cx, c, cz)) { y = Math.min(y, c - b.h - 0.05); break; }
    }
    e.flyY = Math.max(here, y);
    if (speed <= 0.01) return;
    // heading: the first direction, nearest to the wished one, that is open
    const lo = Math.min(b.y, e.flyY), span = Math.max(b.y, e.flyY) + b.h - lo;
    const side = e.id % 2 ? 1 : -1;
    for (const turn of FLY_TURNS) for (const sign of turn === 0 || turn === Math.PI ? [1] : [side, -side]) {
      const c = Math.cos(turn * sign), s = Math.sin(turn * sign);
      const dx = ux * c - uz * s, dz = ux * s + uz * c;
      if (boxHits(solid, b.x + dx * look, lo, b.z + dz * look, b.hw, span)) continue;
      e.wishX = dx * speed; e.wishZ = dz * speed;
      return;
    }
    e.wishX = 0; e.wishZ = 0;
  }

  /** The tallest step between cells, up or down: the tier's climb (#338), or two for an ally of a climber kind (#327).
   *  The flow field routes by it and an ally's ledge guard allows the same drop, so the two never disagree. */
  private climbStep(e: Enemy): number {
    return Math.max(climbOf(e.climb ?? 0), this.escortHost && isAlly(e) ? stepOf(e) : 1);
  }

  /** Flow-field direction inside the enemy's room (one field per room and target); straight line otherwise. */
  toward(e: Enemy, t: TargetView): [number, number] {
    const b = e.body, tx = t.x, tz = t.z;
    const dx = tx - b.x, dz = tz - b.z, l = Math.hypot(dx, dz) || 1;
    if (e.flyY >= 0 || e.ghost) return [dx / l, dz / l];
    const directed = this.host.steer?.(e,t);
    if (directed) return directed;
    // one field per room, target, kind of projection and footprint (each treats the elements its own way).
    // A grown body needs the cells beyond its birth footprint; the birth footprint is always the same.
    const reach = reachOf(e.body.hw) - reachOf(e.spec.size[0]);
    // an ally's field, toward anyone but you, costs more on and around your cells (issue #327); a hostile's never does
    const you = this.escortHost && isAlly(e) ? this.escortHost.player() : null;
    const soft = you && you.room === e.room && you.id !== t.id ? you.body : null;
    const pcx = soft ? Math.floor(soft.x) : 0, pcz = soft ? Math.floor(soft.z) : 0;
    const climb = this.climbStep(e);
    const key = `${e.room}:${t.id}:${e.def}:${reach}:${climb}${soft ? ':ally' : ''}`;
    let f = this.flows.get(key);
    if (!f) {
      if (this.flows.size > 128) this.flows.clear(); // fields are tiny; just drop stale ones now and then
      f = new FlowField(this.host.room(e.room), reach, climb);
      this.flows.set(key, f);
    }
    const version = `${this.host.worldVersion()}:${this.host.elemVersion()}${soft ? `:${pcx},${pcz}` : ''}`;
    f.update(this.host.solid, tx, tz, version, (x, y, z) => this.host.hazard(e, x, y, z),
      soft ? (x, z) => Math.abs(x - pcx) <= 1 && Math.abs(z - pcz) <= 1 ? SOFT_COST : 0 : undefined);
    if (f.unsafe(b.x, b.z)) {
      const out = f.escape(b.x, b.z);
      if (out) return out;
    }
    const d = f.direction(b.x, b.z);
    if (d) return d;
    if (this.host.hazard(e, Math.floor(b.x + dx / l * (b.hw + 0.3)), Math.floor(b.y), Math.floor(b.z + dz / l * (b.hw + 0.3))) === 'avoid') return [0, 0];
    return [dx / l, dz / l];
  }

  /** Destroys every projectile hostile to `side` for which `inside` is true (a blade or a beam
   *  swept through it); allies' projectiles are left alone. Returns how many. */
  clearProjectiles(side: Actor['faction'], inside: (x: number, y: number, z: number) => boolean): number {
    let n = 0;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!hostile(side, p.faction) || !inside(p.x, p.y, p.z)) continue;
      this.host.particles(p.x, p.y, p.z, pal('cold.body'), 6, 2, 0.06);
      this.projectiles.splice(i, 1);
      n++;
    }
    return n;
  }

  /** A lobbed projectile that lands on the target point. */
  private shoot(e: Enemy, tx: number, ty: number, tz: number, damage = 4): number {
    const b = e.body;
    damage *= e.power ?? 1;
    const sx = b.x, sy = b.y + b.h * 0.75, sz = b.z;
    const dx = tx - sx, dz = tz - sz, d = Math.hypot(dx, dz);
    const t = Math.max(0.5, d / 9);
    this.push({
      x: sx, y: sy, z: sz, vx: dx / t, vz: dz / t, vy: (ty - sy + 0.5 * LOB_GRAVITY * t * t) / t, age: 0, damage, thrower: e.id, faction: e.faction, gravity: LOB_GRAVITY, room: e.room,
    });
    return t;
  }

  /** A lob onto a point, with its landing marked on the floor for the whole flight and a splash there. */
  private rain(e: Enemy, x: number, y: number, z: number, damage: number) {
    // the drop itself is harmless: only the splash on its mark hurts, so the warning is the whole rule
    const flight = this.shoot(e, x, y + 0.3, z, 0);
    this.hazards.add(e.id, e.faction, `enemy:${e.def}`, {
      lead: flight, live: 0.2, damage: damage * (e.power ?? 1), shape: { kind: 'ring', x, y, z, r: 0.3, grow: 3, width: 0.4, height: 1.2 },
    }, e.room);
  }

  /** A stone from the ceiling onto (x, z): its shadow is marked for `lead` s; it comes loose when it has just time to fall. */
  rockfall(e: Enemy, x: number, y: number, z: number, lead: number, damage: number) {
    const rm = this.host.room(e.room);
    const top = rm.y0 + (rm.height ?? 6) - 0.6;
    const fall = Math.sqrt(2 * Math.max(0, top - y) / DROP_GRAVITY);
    this.hazards.add(e.id, e.faction, `enemy:${e.def}`, {
      lead, live: 0.15, damage: damage * (e.power ?? 1), shape: { kind: 'ring', x, y, z, r: 0.7, grow: 0, width: 0.7, height: 2.6 },
    }, e.room);
    this.drops.push({ owner: e.id, x, y: top, z, t: Math.max(0, lead - fall) });
  }

  private updateDrops(dt: number) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.t -= dt;
      if (d.t > 0) continue;
      this.drops.splice(i, 1);
      const e = this.list.find(o => o.id === d.owner && o.alive);
      if (!e) continue;
      this.host.particles(d.x, d.y, d.z, pal('cold.body'), 6, 1.2, 0.07);
      this.host.drop(e, d.x, d.y, d.z);
    }
  }

  /** A charge meets a wall: what it can break in a slab three wide and as tall as it is, in front,
   *  goes. Only inside the room: the room's own shell (and its doors) always hold. */
  private crash(e: Enemy, dx: number, dz: number) {
    const brk = e.spec.breaks;
    if (!brk) return;
    const rm = this.host.room(e.room), x0 = rm.x0, z0 = rm.z0, x1 = rm.x0 + (rm.w ?? ROOM_W) - 1, z1 = rm.z0 + (rm.d ?? ROOM_D) - 1;
    const b = e.body, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
    for (let depth = 0.6; depth <= 1.6; depth += 1) for (let side = -1; side <= 1; side++) {
      const x = Math.floor(b.x + ux * (b.hw + depth) - uz * side), z = Math.floor(b.z + uz * (b.hw + depth) + ux * side);
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      for (let y = Math.floor(b.y + 0.1); y <= Math.floor(b.y + b.h - 0.1); y++) {
        if (this.host.solid(x, y, z)) this.host.smash(e, x, y, z, brk.tier, 999);
      }
    }
  }

  mirror(x: number, z: number, radius: number, dx: number, dy: number, dz: number) {
    for (const e of this.list) {
      if (!e.alive || e.hidden || e.spawning > 0 || e.def !== 'comparison') continue;
      if (Math.hypot(e.body.x - x, e.body.z - z) > radius) continue;
      this.bolt(e, -dx, -dy, -dz, 9, 4);
    }
  }

  private bolt(e: Enemy, dx: number, dy: number, dz: number, speed: number, damage: number, radius?: number) {
    const b = e.body, l = Math.hypot(dx, dy, dz) || 1;
    damage *= e.power ?? 1;
    this.push({
      x: b.x, y: b.y + b.h * 0.6, z: b.z, vx: dx / l * speed, vy: dy / l * speed, vz: dz / l * speed, age: 0, damage, thrower: e.id, faction: e.faction, gravity: 0, r: radius, room: e.room,
    });
    // a volley of bolts is one sound, not one per bolt
    if (this.time !== this.boltCued) { this.boltCued = this.time; this.host.cue('bolt', b.x, b.y, b.z); }
  }

  private push(p: Projectile) {
    this.projectiles.push({ ...p, positive: this.host.positiveAllyShot?.(p.thrower) === true });
    this.host.projectileFired?.(this.projectiles[this.projectiles.length - 1]!);
    if (this.projectiles.length > MAX_PROJECTILES) this.projectiles.shift();
  }

  /** `here` is the room the player stands in: a shot of another room is dropped (issue #471). */
  private updateProjectiles(dt: number, actors: Actor[], here?: number) {
    let n = 0;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (here !== undefined && p.room !== undefined && p.room !== here) { this.projectiles.splice(i, 1); continue; }
      p.age += dt;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      let dead = p.age > 5;
      // the first actor hostile to the thrower's side, of the shot's room, that it touches
      const hit = actors.find(a => a.alive && a.spawning <= 0 && a.id !== p.thrower && hostile(p.faction, a.faction) && (p.room === undefined || a.room === p.room)
        && Math.abs(p.x - a.body.x) < a.body.hw + (p.r ?? BOLT_RADIUS) && Math.abs(p.z - a.body.z) < a.body.hw + (p.r ?? BOLT_RADIUS) && p.y > a.body.y && p.y < a.body.y + a.body.h);
      if (hit && this.host.reflects?.(hit, p.x, p.y, p.z)) {
        p.vx = -p.vx; p.vy = -p.vy; p.vz = -p.vz;
        p.faction = hit.faction; p.thrower = hit.id; p.room = hit.room;
        p.positive = this.host.positiveAllyShot?.(p.thrower) === true;
      } else if (hit) {
        const sp = Math.hypot(p.vx, p.vz) || 1;
        this.host.projectileHit(hit, p.damage, p.thrower, { x: hit.body.x - p.vx / sp, z: hit.body.z - p.vz / sp }, p.positive);
        dead = true;
      } else if (this.host.solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) {
        if (!p.positive) this.host.projectileBlock(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
        this.host.particles(p.x, p.y, p.z, pal('cold.body'), 6, 2, 0.06);
        dead = true;
      }
      if (dead) { this.projectiles.splice(i, 1); continue; }
    }
    for (const p of this.projectiles) {
      // Tumble as before; positive ally shots read gold, all other projectiles keep attack red.
      const k = (p.r ?? BOLT_RADIUS) / BOLT_RADIUS;
      this.m.makeRotationFromEuler(this.euler.set(p.age * 9.4, p.age * 6.3, 0)).scale(this.boltScale.set(k, k, k)).setPosition(p.x, p.y, p.z);
      this.projMesh.setColorAt(n, p.positive ? BOLT_LOVE : BOLT_HARM);
      this.projMesh.setMatrixAt(n++, this.m);
    }
    this.projMesh.count = n;
    this.projMesh.instanceMatrix.needsUpdate = true;
    if (this.projMesh.instanceColor) this.projMesh.instanceColor.needsUpdate = true;
  }

  // ───────────────────────── visuals ─────────────────────────

  private buildView(def: EnemyDef, tier: Tier, seed: number): View {
    const v = buildModel(def, tier, !this.caveBatch, !this.caveBatch && (def.surface === '01L' || (def.kind ?? 'projection') === 'projection'), seed, !this.caveBatch && !!prismaDesign(def.id));
    // Only the gameplay bodies; the 01L reference viewer, eyes, allied inversion and frost keep their authored look.
    if (!this.caveBatch && (isImaginationBeing({ spec: def }) || (def.presence && def.surface === '01L'))) {
      v.facetFinish = { value: 1 };
      for (const m of v.mats) attachBeingFacetLight(m, v.facetFinish);
    }
    this.group.add(v.group);
    return v;
  }

  /** Isolated Ego tableau: only update the poses, never AI, contacts or attacks. */
  stageFrozenCaveAudience(at:{x:number;z:number}):void {
    if(!this.caveBatch)return;
    this.caveBatch.begin();
    for(const e of this.list){
      if(!e.alive)continue;
      e.body.vx=e.body.vy=e.body.vz=0;
      this.draw(e,at);
    }
    this.caveBatch.end();
  }

  settle(e: Enemy) { this.draw(e); }

  private draw(e: Enemy,watch?:{x:number;z:number}) {
    const v = this.views.get(e.id);
    if (!v) return;
    const b = e.body;
    v.group.position.set(b.x, b.y, b.z);
    if (e.spec.presence) v.group.visible = !e.hidden && !this.waitsForFarewell(e);
    // face its target (or keep the last heading)
    const you = this.still.has(e.id) ? this.escortHost?.player() : null;
    const t = you ?? (e.targetId >= 0 ? this.host.actor(e.targetId) : undefined);
    if (watch) v.group.rotation.y = Math.atan2(watch.x-b.x,watch.z-b.z);
    else if (e.def === 'mossling' && e.mossRestActive && e.face !== undefined) v.group.rotation.y = e.face;
    else if (t) v.group.rotation.y = Math.atan2(t.body.x - b.x, t.body.z - b.z);
    else if (e.face !== undefined) v.group.rotation.y = e.face;
    // materialise: grow from nothing with a wobble
    const birth = e.spawning > 0 ? Math.max(0.05, 1 - e.spawning / SPAWN_TIME) : 1;
    // the wind-up swells the body, unless its definition says it telegraphs by light alone (`swells: false`)
    const swell = e.def === 'mossling' && e.mossRestActive ? 0.4 + 0.35 * Math.sin(this.time * 4) : e.spec.swells === false ? 0 : e.pulse;
    const pulse = 1 + swell * 0.35;
    // The grudge's extra mass is visual: it must still fit through its original gaps.
    const grudge = e.def === 'resentment' ? Math.min(1.35, Math.sqrt(e.maxHp / (birthHp(e.spec) * tierMultipliers(e.spec, e.tier ?? 'black').hp))) : 1;
    const s = bodyScale(e) * birth * grudge;
    v.group.scale.set(s * pulse, s * (1 + swell * 0.2) * (e.driven ? b.h / e.spec.size[1] : 1), s * pulse);
    // walk cycle on named limbs
    const walk = Math.sin(this.time * 9 + e.id) * Math.min(1, Math.hypot(b.vx, b.vz) / 2) * 0.5;
    for (const l of v.parts.get('legL') ?? []) l.rotation.x = walk;
    for (const l of v.parts.get('legR') ?? []) l.rotation.x = -walk;
    for (const l of v.parts.get('armL') ?? []) l.rotation.x = -walk * 0.6;
    for (const l of v.parts.get('armR') ?? []) l.rotation.x = walk * 0.6;
    const design = !this.caveBatch && prismaDesign(e.spec.id);
    if (design) v.prismaAllyPeak = e.faction === 'self' ? Math.max(v.prismaAllyPeak ?? 0, e.hp) : undefined;
    const target = design ? prismaTarget(e.faction, e.hp, e.maxHp, v.prismaAllyPeak) : 0;
    if (design && target > 0 && !v.prisma) {
      const form = buildModel({ ...e.spec, model: design.model }, e.tier ?? 'black', false, true, e.id, true);
      v.prisma = new PrismaConversion(v, form, design.tint, e.spec.size[0], e.spec.size[1], e.spec.kind === 'boss', this.host.cosmeticParticles);
      if (!v.prismaSeen && e.faction === 'self') v.prisma.amount.value = target;
    }
    if (design) v.prismaSeen = true;
    if (v.prisma) v.prisma.update(this.lastDt, target, this.time, !this.eye || Math.hypot(this.eye.x - b.x, this.eye.z - b.z) <= MOTE_REACH, e.faction === 'self');
    if (v.rig) this.animate(e, v.rig, v.prisma?.amount.value);
    if (v.prisma?.form.group.visible) {
      const form = v.prisma.form;
      for (const name of ['legL', 'legR', 'armL', 'armR', 'shark-tail']) {
        const source = v.parts.get(name) ?? [];
        (form.parts.get(name) ?? []).forEach((part, i) => { if (source[i]) part.quaternion.copy(source[i]!.quaternion); });
      }
      if (form.rig && v.rig) form.rig.mirrorPose(v.rig, v.prisma.amount.value);
    }
    if (!this.caveBatch && e.scale > 1 && isImaginationBeing(e)) this.transcendenceOf(e, v);
    v.transcendence?.update(this.lastDt, transcendProgress(e), (v.rig?.hurt ?? 0) > 0, isFrosted(e),
      this.time, !this.eye || Math.hypot(this.eye.x - b.x, this.eye.z - b.z) <= MOTE_REACH);
    if (e.swimTail !== undefined) for (const fin of v.parts.get('shark-tail') ?? []) fin.rotation.y = e.swimTail;
    // an ally of any tier is the full inversion of its colours, and a relapse paints it back (DECISIONS §14.6)
    const allied = e.faction === 'self';
    // the frost coat (issue #674) follows the frozen state alone, for every kind of being: on while frozen, off the
    // frame it thaws; a refresh keeps it on, so it is repainted only when it changes and never flickers
    const frost = isFrosted(e);
    const baseAllied = allied && !v.prisma;
    if (baseAllied !== v.allied || frost !== v.frost) paintAllied(v, baseAllied, frost);
    if (v.prisma && frost !== v.prisma.form.frost) paintAllied(v.prisma.form, false, frost);
    // the eyes' halos are a projection's light: a hostile one only (an ally, a presence or a creature has none)
    const glowing = e.faction === 'projection' && (v.prisma?.amount.value ?? 0) < .99;
    if (v.halos.length && v.halos[0]!.visible !== glowing) for (const h of v.halos) h.visible = glowing;
    // the hit flash is a short cold lift, never white; an ally takes no glow over its inverted colours.
    // The telegraph lives in the 'tell'/'core' parts, which brighten toward cold white as it winds up.
    const friendly = givesFriendlyLight(e);
    for (const m of v.mats) {
      if (e.spawning>0 && e.tags.has(EGO_SUMMON_TAG)) m.emissive.copy(TELL_HOT).multiplyScalar(.055+.28*Math.sin(Math.PI*birth));
      else if (e.flash > 0) m.emissive.copy(e.flashWarm ? FRIEND_GLOW : HURT_FLASH);
      // under the frost coat the body takes a faint cold lift (the hit flash above still wins, so a hit reads)
      else if (frost) { if (v.coat.has(m)) m.emissive.copy(FROST_GLOW); else m.emissive.setRGB(0, 0, 0); }
      else if (!allied && e.hp > e.maxHp) m.emissive.copy(WARM_GLOW).multiplyScalar(barLove(e.hp, e.maxHp));
      // a friend glows a little over its whole body, with the breath of its light (render/friendly-light.ts)
      else if (friendly) m.emissive.copy(FRIEND_GLOW).multiplyScalar(FRIENDLY_GLOW * friendlyBreath(this.time, e.id));
      else m.emissive.setRGB(0, 0, 0);
    }
    v.tells.forEach((m, i) => {
      m.color.copy(v.tellBase[i]).lerp(TELL_HOT, Math.min(1, e.pulse));
      if (baseAllied) m.color.setHex(allyColor(m.color.getHex()));
    });
    if (v.prisma?.form.group.visible) v.prisma.form.tells.forEach((m, i) => {
      m.color.copy(v.prisma!.form.tellBase[i]!).lerp(TELL_HOT, Math.min(1, e.pulse));
    });
    this.drawBar(e);
    if(this.caveBatch){
      this.caveBatch.add(v.group);
      const bar=this.bars.get(e.id);
      if(bar) this.caveBatch.add(bar.group);
    }
  }

  private animate(e: Enemy, rig: Rig, prismaJoy?: number) {
    if (this.caveBatch || e.spawning > 0 || e.hidden || isFrosted(e)) return;
    const b = e.body;
    const away = this.eye ? Math.hypot(this.eye.x - b.x, this.eye.z - b.z) : 0;
    if (away > MOTION_REACH) return;
    const allied = e.faction === 'self';
    rig.play(e.spec.motion, {
      dt: this.lastDt, state: e.mossRestActive ? 'rest' : e.state, stage: e.stage, move: e.move, act: e.act, pulse: e.pulse,
      speed: Math.hypot(b.vx, b.vz), health: barShare(e.hp, e.maxHp), flash: e.flash, warm: !!e.flashWarm, allied,
      imagination: isImaginationBeing(e) || !!e.spec.presence, prismaJoy,
      signs: e.spec.presence ? { ...e.signs, silent: e.tags.has('silent') ? 1 : 0, met: e.tags.has('met') ? 1 : 0, leaving: 0 } : e.signs, plates: e.spec.shell ? this.shells.get(e.id)?.plates ?? e.spec.shell.plates : undefined,
      kin: allied ? 'friend' : e.faction === 'projection' ? 'hostile' : 'peace',
    }, this.moteOutlet(e, allied));
  }

  private moteOutlet(e: Enemy, allied: boolean) {
    const away = this.eye ? Math.hypot(this.eye.x - e.body.x, this.eye.z - e.body.z) : 0;
    return this.host.mote && away <= MOTE_REACH ? (m: MoteSpec) => {
      if (!this.motes.take()) return;
      const warning = m.color === pal('attack.warn.base') || m.color === pal('attack.warn.dim') || m.color === pal('attack.red.base') || m.color === pal('attack.red.dim');
      const mote = allied && !prismaDesign(e.spec.id) ? { ...m, color: allyColor(m.color) } : m;
      if (!warning && isImaginationBeing(e) && m.calm && !m.len && e.flash <= 0 && this.host.cosmeticMote) this.host.cosmeticMote(e.id, mote);
      else this.host.mote!(mote);
    } : null;
  }

  /** The bar over a hostile projection: unlit, facing the player, in the fog like the body. */
  private drawBar(e: Enemy) {
    let bar = this.bars.get(e.id);
    const show = showsBar(e, this.barRecentlyHit(e));
    if (!show) { if (bar) bar.group.visible = false; return; }
    if (!bar) {
      bar = buildBar();
      this.group.add(bar.group);
      this.bars.set(e.id, bar);
    }
    const b = e.body;
    bar.group.visible = true;
    bar.group.position.set(b.x, b.y + b.h + BAR_LIFT + (e.spec.barOffset ?? 0), b.z);
    if (this.eye) bar.group.rotation.y = Math.atan2(this.eye.x - b.x, this.eye.z - b.z);
    setBar(bar, projectionBarHp(e), e.maxHp);
  }
}
