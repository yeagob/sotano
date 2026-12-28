
import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import { hostile, type Actor, type Faction } from '../entities/actors';
import { raycastVoxels } from '../physics/raycast';
import type { Enemy } from './types';
import { fx } from '../core/fx';

export type FieldEffect = 'slow' | 'mute' | 'sting' | 'hold';

export type Shape =
  | { kind: 'line'; x0: number; z0: number; x1: number; z1: number; y: number; width: number; clip?: boolean }
  | { kind: 'ring'; x: number; y: number; z: number; r: number; grow: number; width: number; height: number; dropFrom?: number }
  | { kind: 'field'; x: number; y: number; z: number; r: number; effect: FieldEffect; linger?: number }
  | { kind: 'pull'; x: number; y: number; z: number; r: number; force: number; follow?: boolean }
  | { kind: 'sweep'; clip?: boolean; axis: 'x' | 'z'; from: number; to: number; speed: number; across: [number, number]; y: number; height: number; width: number };

/** The colours of a strike drawn in a world's own tones (SKY.md §6, m13): the warning, the live marks, the
 *  reach ring of a growing ring, and the two particle colours it sheds. A tinted strike never hits: the
 *  effect it belongs to does the touching. */
export interface MarkPaint { tell: PalToken; live: PalToken; reach: PalToken; motes: readonly [PalToken, PalToken] }

export interface Strike {
  lead: number;
  live: number;
  damage: number;
  /** Only while the original hostile owner is still active and on the same side. */
  sourceBound?: boolean;
  /** Block walls shield from these explicitly opted-in area effects. */
  screened?: boolean;
  /** A telegraph that deals no damage itself but warns of a blow that hurts when it lands (a charge's
   *  aim line, a slam's landing mark, an inhale's mouth ring). Its marks take the warning yellow, not the
   *  decoration blue-white. */
  warns?: boolean;
  shape: Shape;
  /** A strike in another world's tones (the sky's rings, arcs and gusts). Its marks take these colours
   *  instead of the attack ramp, and it never strikes an actor. */
  tint?: MarkPaint;
}

interface Hazard extends Strike {
  owner: number;
  faction: Faction;
  cause: string;
  t: number;
  started: boolean;
  hit: Set<number>;
  tick: number;
  /** Whether this attack can hurt an actor (see `harms`): its marks are then yellow while they warn, red once live. */
  hurts: boolean;
  /** The room the attack belongs to (its owner's, issue #471): it hurts only actors of that room, and it is gone as
   *  soon as the player stands in another. Undefined for an attack with no room (the sky's). */
  room?: number;
  gone?: boolean;
}

/** Whether a strike can hurt an actor: a blow with damage, a sting field, or a warning of one. A pull only drags. */
export function harms(s: Strike): boolean {
  if (s.shape.kind === 'pull') return false;
  if (s.shape.kind === 'field') return s.shape.effect === 'sting' && s.damage > 0;
  return s.damage > 0 || s.warns === true;
}

/** The colour of an attack's marks: yellow while a hurting attack warns, red once it is live, the cold ramp when it does not hurt. */
export type MarkTint = 'attack.warn.base' | 'attack.warn.dim' | 'attack.red.base' | 'cold.body' | 'cold.white';

/** A hurting attack is yellow while it warns and red once it is live (owner ruling 2026-10-31, issue #47). */
export function markTint(hurts: boolean, live: boolean): MarkTint {
  if (hurts) return live ? 'attack.red.base' : 'attack.warn.base';
  return live ? 'cold.white' : 'cold.body';
}

/** Particles an attack or its warning throws: always pale blue-white, never the attack red. */
export const PARTICLE_TINTS = ['cold.white', 'cold.body'] as const;

export interface HazardHost {
  solid?(x: number, y: number, z: number): boolean;
  actors(): Iterable<Actor>;
  hurt(target: Actor, damage: number, cause: string, owner: number, from?: { x: number; z: number }): void;
  affect(target: Actor, effect: FieldEffect, seconds: number): void;
  drawLoot?(room: number, x: number, y: number, z: number, radius: number, dt: number): void;
  push(target: Actor, vx: number, vz: number): void;
  live(shape: Shape): void;
  /** Cosmetic cube particles (the dust and sparks along a live attack). */
  particles(x: number, y: number, z: number, color: number, n: number, speed: number, size: number): void;
}

const MARK = 0.09;
const CAPACITY = 2400;
const DASH = 0.5;
const RING_SEGMENTS = 24;
const RING_SEGMENTS_MAX = 120;
/** Size of a live attack's marks against a telegraph's. */
const LIVE_SCALE = 1.8;
const FIELD_DOTS = 16;
const PULL_MOTES = 10;

const MARK_COLOR: Record<MarkTint, THREE.Color> = {
  'attack.warn.base': new THREE.Color(pal('attack.warn.base')),
  'attack.warn.dim': new THREE.Color(pal('attack.warn.dim')),
  'attack.red.base': new THREE.Color(pal('attack.red.base')),
  'cold.body': new THREE.Color(pal('cold.body')),
  'cold.white': new THREE.Color(pal('cold.white')),
};
const WHITE = pal('cold.white'), BODY = pal('cold.body');
/** Particles a live attack sheds per frame, and the chance per frame that a telegraph sheds a mote. */
const LIVE_SPARKS = 3;
const TELL_MOTE = 0.35;

const PAINT_COLOUR = new Map<PalToken, THREE.Color>();
/** The colour of a token used by a tint (cached: a tint is read every frame). */
function colourOf(t: PalToken): THREE.Color {
  let c = PAINT_COLOUR.get(t);
  if (!c) { c = new THREE.Color(pal(t)); PAINT_COLOUR.set(t, c); }
  return c;
}

export class Hazards {
  private list: Hazard[] = [];
  private mesh: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private time = 0;

  constructor(private scene: THREE.Object3D, private host: HazardHost) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(MARK, MARK, MARK), new THREE.MeshBasicMaterial(), CAPACITY);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }

  add(owner: number, faction: Faction, cause: string, s: Strike, room?: number) {
    this.list.push({ ...s, owner, faction, cause, t: 0, started: false, hit: new Set(), tick: 0, hurts: harms(s), room });
  }

  /** Attacks on the field (telegraphed or live). */
  get size() { return this.list.length; }

  rehome(room: number) { for (const h of this.list) h.room = room; }

  countOf(owner: number) {
    let n = 0;
    for (const h of this.list) if (h.owner === owner) n++;
    return n;
  }

  clear(owner: number) {
    for (const h of this.list) if (h.owner === owner) h.gone = true;
    this.list = this.list.filter(h => h.owner !== owner);
  }

  /** `here` is the room the player stands in: an attack of another room is dropped at once, so it cannot follow the
   *  player or touch them there (issue #471). */
  update(dt: number, here?: number) {
    this.time += dt;
    if (here !== undefined) for (const h of this.list) if (h.room !== undefined && h.room !== here) h.gone = true;
    this.list = this.list.filter(h => !h.gone);
    const actors = [...this.host.actors()];
    const list = this.list.slice(), done = new Set<Hazard>();
    for (let i = list.length - 1; i >= 0; i--) {
      const h = list[i];
      if (h.gone) continue;
      // A new block can shorten a marked lane, but removing cover can never extend it
      // beyond what was shown. Damage, sparks and marks all use the same clipped segment.
      const s = h.shape;
      if (h.sourceBound || (s.kind === 'line' && s.clip)) {
        const owner = actors.find(a => a.id === h.owner) as (Actor & Partial<Pick<Enemy, 'frozen' | 'fear' | 'hold'>>) | undefined;
        if (!owner || !owner.alive || owner.faction !== h.faction || (h.sourceBound && ((owner.frozen ?? 0) > 0 || (owner.fear ?? 0) > 0 || (owner.hold ?? 0) > 0))) { done.add(h); continue; }
        if (s.kind === 'pull' && s.follow) {
          s.x = owner.body.x; s.y = owner.body.y; s.z = owner.body.z;
        }
      }
      if (s.kind === 'line' && s.clip && this.host.solid) {
        const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz);
        const block = raycastVoxels(this.host.solid, s.x0, s.y + 0.1, s.z0, dx, 0, dz, len);
        if (len < 0.01 || (block && block.t <= s.width + 0.02)) { done.add(h); continue; }
        if (block) {
          const k = (block.t - s.width) / len;
          s.x1 = s.x0 + dx * k;
          s.z1 = s.z0 + dz * k;
        }
      }
      if (s.kind === 'sweep' && s.clip && this.host.solid) {
        const d = s.to - s.from, len = Math.abs(d), side = Math.sign(d), x = s.axis === 'x';
        const middle = (s.across[0] + s.across[1]) / 2;
        const wall = raycastVoxels(this.host.solid, x ? s.from : middle, s.y + 0.4,
          x ? middle : s.from, x ? side : 0, 0, x ? 0 : side, len);
        if (wall) s.to = s.from + side * Math.max(0, wall.t - s.width);
        h.live = Math.min(h.live, Math.abs(s.to - s.from) / s.speed);
      }
      h.t += dt;
      const live = h.t - h.lead;
      if (live < 0) { if (fx.random() < TELL_MOTE) this.mote(h, h.lead > 0 ? h.t / h.lead : 1); continue; }
      if (h.shape.kind === 'field' || h.shape.kind === 'pull') {
        if (!h.started) { h.started = true; this.host.live(h.shape); }
        if (live > h.live) { done.add(h); continue; }
        this.continuous(h, dt, actors);
        continue;
      }
      if (!h.started) { h.started = true; this.host.live(h.shape); }
      if (live > h.live) { done.add(h); continue; }
      if (h.damage > 0) this.sparks(h.shape, live);
      // a tinted strike is a picture: the effect it belongs to (SKY.md §6) does the touching
      if (!h.tint) this.strike(h, live, actors);
    }
    if (done.size) this.list = this.list.filter(h => !done.has(h));
    this.draw();
  }

  /** A telegraph sheds a rising mote somewhere on its shape, brighter as it comes due (`k` 0 → 1): cold, or the tint's own. */
  private mote(h: Hazard, k: number) {
    const [x, y, z] = this.pointOn(h.shape, 0, true);
    const colour = h.tint ? pal(h.tint.motes[k > 0.7 ? 1 : 0]) : k > 0.7 ? WHITE : BODY;
    this.host.particles(x, y + 0.1, z, colour, 1, 0.6, 0.05);
  }

  /** A live attack throws dust and sparks along its front, so it reads as force, not as dots. */
  private sparks(s: Shape, live: number) {
    for (let k = 0; k < LIVE_SPARKS; k++) {
      const [x, y, z] = this.pointOn(s, live, false);
      this.host.particles(x, y + 0.15, z, k === 0 ? WHITE : BODY, 1, 2.2, 0.07);
    }
  }

  /** A random point on a shape: on its front once live, anywhere on its reach while it is a telegraph. */
  private pointOn(s: Shape, live: number, tell: boolean): [number, number, number] {
    const u = fx.random();
    switch (s.kind) {
      case 'line': return [s.x0 + (s.x1 - s.x0) * u, s.y, s.z0 + (s.z1 - s.z0) * u];
      case 'ring': {
        const r = tell ? s.r + (s.grow > 0 ? fx.random() * s.grow * 0.5 : 0) : s.r + s.grow * live, a = u * Math.PI * 2;
        return [s.x + Math.cos(a) * r, s.y, s.z + Math.sin(a) * r];
      }
      case 'sweep': {
        const at = tell ? s.from : sweepAt(s, live), across = s.across[0] + (s.across[1] - s.across[0]) * u, h = fx.random() * s.height;
        return s.axis === 'x' ? [at, s.y + h, across] : [across, s.y + h, at];
      }
      default: { const a = u * Math.PI * 2, r = fx.random() * s.r; return [s.x + Math.cos(a) * r, s.y, s.z + Math.sin(a) * r]; }
    }
  }

  private foes(h: Hazard, actors: Actor[]) {
    return actors.filter(a => a.alive && a.spawning <= 0 && a.id !== h.owner && hostile(h.faction, a.faction) && (h.room === undefined || a.room === h.room));
  }

  private sheltered(h: Hazard, a: Actor) {
    const s = h.shape;
    if (!h.screened || !this.host.solid || s.kind === 'line') return false;
    const centre = s.kind === 'sweep' ? (s.across[0] + s.across[1]) / 2 : 0;
    const ox = s.kind === 'sweep' ? s.axis === 'x' ? s.from : centre : s.x;
    const oz = s.kind === 'sweep' ? s.axis === 'z' ? s.from : centre : s.z;
    const b = a.body, x = b.x - ox, y = b.y - s.y, z = b.z - oz;
    return !!raycastVoxels(this.host.solid, ox, s.y + 0.65, oz, x, y, z, Math.hypot(x, y, z));
  }

  private strike(h: Hazard, live: number, actors: Actor[]) {
    const s = h.shape;
    for (const a of this.foes(h, actors)) {
      if (h.hit.has(a.id)) continue;
      const b = a.body;
      let inside = false;
      if (s.kind === 'line') {
        inside = distanceToSegment(b.x, b.z, s.x0, s.z0, s.x1, s.z1) < s.width + b.hw && b.y < s.y + 1.5 && b.y + b.h > s.y - 0.2;
      } else if (s.kind === 'ring') {
        const r = s.r + s.grow * live, d = Math.hypot(b.x - s.x, b.z - s.z);
        inside = Math.abs(d - r) < s.width + b.hw && b.y < s.y + s.height && b.y + b.h > s.y - 0.2;
      } else if (s.kind === 'sweep') {
        const at = sweepAt(s, live), coord = s.axis === 'x' ? b.x : b.z, along = s.axis === 'x' ? b.z : b.x;
        inside = Math.abs(coord - at) < s.width + b.hw && along > s.across[0] - b.hw && along < s.across[1] + b.hw
          && b.y < s.y + s.height && b.y + b.h > s.y;
      }
      if (inside && !this.sheltered(h, a)) { h.hit.add(a.id); this.host.hurt(a, h.damage, h.cause, h.owner, hazardFrom(s, live, b.x, b.z)); }
    }
  }

  private continuous(h: Hazard, dt: number, actors: Actor[]) {
    const s = h.shape;
    if (s.kind !== 'field' && s.kind !== 'pull') return;
    if (s.kind === 'pull' && s.follow && h.room !== undefined) {
      this.host.drawLoot?.(h.room, s.x, s.y, s.z, s.r, dt);
    }
    h.tick -= dt;
    const tick = h.tick <= 0;
    if (tick) h.tick = 1;
    for (const a of this.foes(h, actors)) {
      const b = a.body, dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz);
      if (d > s.r + b.hw || b.y > s.y + 2 || b.y + b.h < s.y - 1 || this.sheltered(h, a)) continue;
      if (s.kind === 'pull') {
        if (s.follow && d >= s.r) continue;
        const strength = s.follow ? 1 - 0.75 * d / s.r : 1;
        const k = s.force * dt * strength / Math.max(s.follow ? 0.05 : 0.5, d);
        this.host.push(a, dx * k, dz * k);
      } else if (s.effect === 'hold') {
        // A single catch per actor and tether, even when a shield rejects it or they re-enter.
        if (!h.hit.has(a.id)) { h.hit.add(a.id); this.host.affect(a, 'hold', s.linger ?? 0.9); }
      } else if (s.effect === 'sting') {
        if (tick) this.host.hurt(a, h.damage, h.cause, h.owner, { x: s.x, z: s.z });
      } else {
        this.host.affect(a, s.effect, s.linger ?? 0.4);
      }
    }
  }

  private draw() {
    let n = 0;
    // the colour of the hazard being drawn (set in the loop below): yellow while a hurting one warns, red live, cold if not,
    // or the strike's own tint
    let colour: THREE.Color = MARK_COLOR['cold.body'];
    const put = (x: number, y: number, z: number, live: boolean) => {
      if (n >= CAPACITY) return;
      // a live attack's marks are twice as big: the warning is a dashed line, the blow a solid one
      const k = live ? LIVE_SCALE : 1;
      this.m.makeScale(k, k, k).setPosition(x, y, z);
      this.mesh.setMatrixAt(n, this.m);
      this.mesh.setColorAt(n, colour);
      n++;
    };
    for (const h of this.list) {
      const s = h.shape, live = h.t >= h.lead;
      colour = h.tint ? colourOf(live ? h.tint.live : h.tint.tell) : MARK_COLOR[markTint(h.hurts, live)];
      if (s.kind === 'line') {
        const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz);
        for (let d = 0; d <= len; d += s.clip && live ? 0.14 : DASH) put(s.x0 + dx * d / len, s.y + 0.1, s.z0 + dz * d / len, live);
      } else if (s.kind === 'ring') {
        const r = live ? s.r + s.grow * (h.t - h.lead) : s.r;
        const ring = (r: number, on: boolean) => {
          const n = Math.min(RING_SEGMENTS_MAX, Math.max(RING_SEGMENTS, Math.round(r * 2 * Math.PI / DASH)));
          for (let k = 0; k < n; k++) {
            const a = k / n * Math.PI * 2, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
            put(x, s.y + 0.1, z, on);
            // a live ring stands as a low wall up to its height: what you must clear to jump it
            if (on && k % 2 === 0) put(x, s.y + Math.min(s.height, 1.2) * 0.7, z, on);
          }
        };
        ring(r, live);
        if (!live && s.dropFrom !== undefined) {
          const y = s.y + (s.dropFrom - s.y) * (1 - (h.t / h.lead) ** 2);
          for (let i = 0; i < 4; i++) put(s.x, y + i * 0.11, s.z, i === 0);
        }
        // a growing ring shows how far it will reach while it is still a warning: a dimmer yellow than the ring itself
        if (!live && s.grow > 0) {
          if (h.tint) colour = colourOf(h.tint.reach);
          else if (h.hurts) colour = MARK_COLOR['attack.warn.dim'];
          ring(s.r + s.grow * h.live, false);
        }
      } else if (s.kind === 'field') {
        for (let k = 0; k < FIELD_DOTS; k++) {
          const a = k / FIELD_DOTS * Math.PI * 2 + this.time * 0.6;
          put(s.x + Math.cos(a) * s.r, s.y + 0.1 + 0.1 * Math.sin(this.time * 3 + k), s.z + Math.sin(a) * s.r, live);
        }
      } else if (s.kind === 'pull') {
        for (let k = 0; k < PULL_MOTES; k++) {
          const u = ((this.time * 0.8 + k / PULL_MOTES) % 1), r = s.r * (1 - u), a = k * 2.4;
          put(s.x + Math.cos(a) * r, s.y + 0.2, s.z + Math.sin(a) * r, live);
        }
      } else if (s.kind === 'sweep') {
        const at = sweepAt(s, Math.max(0, h.t - h.lead)), [a0, a1] = s.across;
        for (let y = 0; y < s.height; y += 0.5) for (let u = a0; u <= a1; u += 0.5) {
          if (s.axis === 'x') put(at, s.y + y, u, live); else put(u, s.y + y, at, live);
        }
      }
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

export function shapePoint(s: Shape): [number, number, number] {
  switch (s.kind) {
    case 'line': return [(s.x0 + s.x1) / 2, s.y, (s.z0 + s.z1) / 2];
    case 'sweep': return s.axis === 'x' ? [s.from, s.y, (s.across[0] + s.across[1]) / 2] : [(s.across[0] + s.across[1]) / 2, s.y, s.from];
    default: return [s.x, s.y, s.z];
  }
}

export function sweepAt(s: Extract<Shape, { kind: 'sweep' }>, t: number): number {
  const at = s.from + Math.sign(s.to - s.from) * s.speed * t;
  return s.to >= s.from ? Math.min(s.to, at) : Math.max(s.to, at);
}

export function hazardFrom(s: Shape, live: number, x: number, z: number): { x: number; z: number } {
  if (s.kind === 'line') {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / l2)) : 0;
    const px = s.x0 + dx * t, pz = s.z0 + dz * t;
    return Math.hypot(x - px, z - pz) < 0.3 ? { x: s.x0, z: s.z0 } : { x: px, z: pz };
  }
  if (s.kind === 'sweep') {
    const back = sweepAt(s, live) - Math.sign(s.to - s.from);
    return s.axis === 'x' ? { x: back, z } : { x, z: back };
  }
  return { x: s.x, z: s.z };
}

export function distanceToSegment(px: number, pz: number, x0: number, z0: number, x1: number, z1: number): number {
  const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / l2)) : 0;
  return Math.hypot(px - (x0 + dx * t), pz - (z0 + dz * t));
}
