import type { Animal } from '../types';
// SkyCreatures: every deity and minion of the realm, and their touch provider (docs/architecture/SKY.md §5.2).
// Deities (C0) and minions (C1) are built here. Only the creatures of the player's floor move: the others are
// parked (hidden, not updated). Nothing here sets alive to false (law 3.7).

import type * as THREE from 'three';
import type { Polarity } from '../../combat/polarity';
import type { DamageKind } from '../../core/damage';
import { grownScale } from '../../entities/growth';
import type {
  CreatureDeps, DeityDef, FloorIndex, MinionDef, Place, SkyActor, SkyCreaturesApi, SkyFloorPlan, SkyHitMarksApi,
  SkyHost, TouchTarget, Vec3,
} from '../types';
import { HitMarks } from '../render/hit-marks';
import { GoldBloom } from '../render/gold-bloom';
import { WardView } from '../render/ward-view';
import { CreatureView, HOLDER } from '../render/creature-view';
import { isFrosted } from '../../render/frost-tint';
import { Deity } from './deity';
import { clearVictoryPose, frontalVictoryPose, settledVictoryPose, type VictoryEnvelope } from './victory-pose';
import { REFERENCE_ALLIANCE_FORCE } from './alliance-force';
import { bodyPoint, inWard, wardCross, wardOf } from './ward';
import { Minion } from './minion';
import { pushSkyMinion } from './knockback';

interface DeityEntry {
  deity: Deity;
  actor: SkyActor;
  def: DeityDef;
  marks: SkyHitMarksApi;
  /** Hits the marks already show. */
  seen: number;
  bloom: GoldBloom;
  ward: WardView;
  victoryEnvelope?: VictoryEnvelope;
  victoryCheck?: number;
  presenting?: boolean;
}

interface MinionEntry {
  minion: Minion;
  actor: SkyActor;
  def: MinionDef;
  floor: number;
}

/** A minion whose model gives no size yet (the K0 stubs) still gets a body a touch can find. Provisional. */
const MINION_HW = 0.35;
const MINION_H = 0.9;

export const CONTACT_SPIRIT = 4;
export const CONTACT_EVERY = 1.5;

export class SkyCreatures implements SkyCreaturesApi {
  onWon: ((d: SkyActor, floor: FloorIndex) => void) | null = null;
  private view: CreatureView;
  private deities: DeityEntry[] = [];
  private byId = new Map<number, DeityEntry>();
  private minions: MinionEntry[] = [];
  private minionById = new Map<number, MinionEntry>();
  private seq = 0;

  constructor(private root: THREE.Group, private host: SkyHost, private deps: CreatureDeps) {
    this.view = new CreatureView(root);
  }

  /** A deity at its plan's seat, levitating `hover` over it (or standing on it). Wild, with no hits. */
  spawnDeity(def: DeityDef, plan: SkyFloorPlan, giftAtSeat = true): SkyActor {
    const seat = plan.seat;
    const hover = def.hover ?? 0;
    const actor: SkyActor = {
      id: this.deps.actors.newId(),
      kind: 'sky',
      def: def.animal,
      role: 'deity',
      animal: def.animal,
      faction: 'neutral',
      // Unused: a sky creature's health never reaches zero (law 3.7); the touch router never sends it damage.
      hp: 1,
      body: {
        x: seat.x + 0.5, y: seat.y + hover, z: seat.z + 0.5,
        vx: 0, vy: 0, vz: 0, hw: def.model.hw, h: def.model.h, onGround: def.hover === null,
      },
      tags: new Set(),
      room: -1,
      alive: true,
      spawning: 0,
      side: 'wild',
      state: 'Idle',
      t: 0,
      hits: 0,
      parked: false,
    };
    this.deps.actors.register(actor, 'sky');
    this.view.add(actor, def.model);
    const holder = this.view.parts(actor.id)?.get(HOLDER) ?? this.root;
    const deity = new Deity(actor, def, plan, this.deps, this.host, this.host.fork('sky', 'floor', plan.index, 'creature', this.seq++), giftAtSeat);
    const entry: DeityEntry = { deity, actor, def, marks: new HitMarks(holder, Math.ceil(def.hits / REFERENCE_ALLIANCE_FORCE)), seen: 0, bloom: new GoldBloom(holder), ward: new WardView(this.root) };
    deity.onWon = d => this.onWon?.(d, def.floor);
    this.deities.push(entry);
    this.byId.set(actor.id, entry);
    return actor;
  }

  /** A wild minion at a place of its plan, showing its spawn warning first (Minion's Spawning). */
  spawnMinion(def: MinionDef, plan: SkyFloorPlan, at: Place): SkyActor {
    const actor: SkyActor = {
      id: this.deps.actors.newId(),
      kind: 'sky',
      def: def.animal,
      role: 'minion',
      animal: def.animal,
      faction: 'neutral',
      // Unused: a sky creature's health never reaches zero (law 3.7).
      hp: 1,
      body: {
        x: at.x + 0.5, y: at.y, z: at.z + 0.5,
        vx: 0, vy: 0, vz: 0, hw: def.model.hw || MINION_HW, h: def.model.h || MINION_H, onGround: true,
      },
      tags: new Set(),
      room: -1,
      alive: true,
      spawning: 0,
      side: 'wild',
      state: 'Spawning',
      t: 0,
      hits: 0,
      parked: false,
    };
    this.deps.actors.register(actor, 'sky');
    this.view.add(actor, def.model);
    const minion = new Minion(actor, def, plan, this.deps, this.host, this.host.fork('sky', 'floor', plan.index, 'creature', this.seq++));
    const entry: MinionEntry = { minion, actor, def, floor: plan.index };
    this.minions.push(entry);
    this.minionById.set(actor.id, entry);
    return actor;
  }

  deityOf(animal: Animal) { return this.deities.find(e=>e.actor.animal===animal)?.deity; }
  touchedOn(floor: number): boolean { return this.deities.some(e => e.def.floor === floor && e.actor.side === 'wild' && e.actor.hits > 0); }
  restoreAlly(animal: Animal) { this.deityOf(animal)?.restoreWon(); }
  owns(id: number): boolean {
    return this.byId.has(id) || this.minionById.has(id);
  }

  /** Every actor that can be touched now: unparked, and not still materialising. */
  private touchable(): SkyActor[] {
    const out: SkyActor[] = [];
    for (const e of this.deities) if (!e.actor.parked) out.push(e.actor);
    for (const e of this.minions) if (!e.actor.parked && e.actor.spawning <= 0) out.push(e.actor);
    return out;
  }

  /** The creature whose box, grown by `r`, holds the point; the nearest one. −1 for none. */
  at(x: number, y: number, z: number, r: number): number {
    let best = -1;
    let bestD = Infinity;
    for (const a of this.touchable()) {
      const b = a.body;
      const dx = x - b.x, dz = z - b.z;
      if (Math.abs(dx) > b.hw + r || Math.abs(dz) > b.hw + r) continue;
      if (y < b.y - r || y > b.y + b.h + r) continue;
      const dy = y - (b.y + b.h / 2);
      const d = dx * dx + dy * dy + dz * dz;
      if (d < bestD) { bestD = d; best = a.id; }
    }
    return best;
  }

  targets(): readonly TouchTarget[] {
    const out: TouchTarget[] = [];
    for (const a of this.touchable()) {
      const b = a.body;
      out.push({ id: a.id, x: b.x, y: b.y, z: b.z, hw: b.hw, h: b.h });
    }
    return out;
  }

  shieldAt(x: number, y: number, z: number, r: number): number {
    for (const e of this.deities) if (!e.actor.parked && inWard(e.actor.body, x, y, z, r)) return e.actor.id;
    return -1;
  }

  shieldCross(a: Vec3, b: Vec3): { id: number; t: number } | null {
    let best: { id: number; t: number } | null = null;
    for (const e of this.deities) {
      if (e.actor.parked) continue;
      const t = wardCross(e.actor.body, a, b);
      if (t !== null && (!best || t < best.t)) best = { id: e.actor.id, t };
    }
    return best;
  }

  shieldTargets(): readonly TouchTarget[] {
    return this.deities.filter(e => !e.actor.parked).map(e => {
      const w = wardOf(e.actor.body);
      return { id: e.actor.id, x: w.x, y: w.y - w.ry, z: w.z, hw: w.rx, h: 2 * w.ry };
    });
  }

  contact(id: number, from: Vec3): Vec3 | null {
    const b = this.byId.get(id)?.actor.body;
    return b ? bodyPoint(b, from) : null;
  }

  /** A touch on a creature: a warm positive one may count a hit (and leaves a gold mark); anything else puffs or does nothing. */
  touch(id: number, polarity: Polarity, warm: boolean, p: Vec3, kind: DamageKind, force = REFERENCE_ALLIANCE_FORCE) {
    const m = this.minionById.get(id);
    if (m) {
      if (!m.actor.parked && m.actor.spawning <= 0) {
        this.view.flash(id, polarity);
        if (warm && typeof this.host.world === 'function') {
          const world = this.host.world(), player = this.host.player().body;
          pushSkyMinion(m.actor.body, player.x, player.z, (x, y, z) => world.solid(x, y, z));
        }
      }
      if (m.actor.side === 'ally' && polarity === 'positive' && warm) this.growAlly(m.actor);
      m.minion.touch(polarity, warm, p, kind);
      return;
    }
    const e = this.byId.get(id);
    if (!e) return;
    if (e.actor.side === 'ally' && polarity === 'positive' && warm) {
      this.growAlly(e.actor);
      this.bloomAt(e, p);
    }
    e.deity.markShot();
    e.deity.touch(polarity, warm, p, kind, force);
    const a = e.actor;
    if (polarity === 'negative') { if (!a.parked) e.ward.hit(a, e.deity.blockPoint); return; }
    if (a.hits > e.seen) {
      this.bloomAt(e, p);
      const inside = kind !== 'explosion';
      e.marks.add(inside ? { x: 0, y: a.body.h / 2, z: 0 } : { x: p.x - a.body.x, y: p.y - a.body.y, z: p.z - a.body.z });
      e.seen = a.hits;
    }
  }

  private victoryEnvelope(e: DeityEntry): VictoryEnvelope {
    if (!e.victoryEnvelope) {
      const parts = this.view.parts(e.actor.id);
      if (parts) e.def.model.progress(parts, 1, e.deity);
      e.victoryEnvelope = this.view.envelope(e.actor.id) ?? {radius:e.actor.body.hw+.25,bottom:-.18,top:e.actor.body.h+.25};
    }
    return e.victoryEnvelope;
  }

  beginVictory(actor: SkyActor): Vec3 | null {
    const e = this.byId.get(actor.id);
    if (!e?.deity.won) return null;
    const player = this.host.player(), shape = this.victoryEnvelope(e);
    const solid = (x:number,y:number,z:number)=>this.host.world().solid(x,y,z);
    const at = frontalVictoryPose(solid,player.eye,player.aim,shape);
    if (!at) return null;
    const b = actor.body;
    this.host.fx('shimmer',b.x,b.y+b.h/2,b.z,12);
    this.host.bar(null);
    e.presenting = true;
    e.deity.pinVictory(at);
    this.presentVictory(actor,0);
    this.host.fx('gold',at.x,at.y+b.h/2,at.z,12);
    return {x:at.x,y:at.y+(shape.bottom+shape.top)/2,z:at.z};
  }

  presentVictory(actor: SkyActor, dt: number, scale = 1) {
    const e = this.byId.get(actor.id);
    if (!e?.presenting) return;
    e.deity.update(dt);
    const parts = this.view.parts(actor.id);
    if (parts) e.def.model.progress(parts,1,e.deity);
    e.bloom.update(dt);
    this.view.update(dt,[actor],this.frosted);
    this.view.visualScale(actor.id,scale*(actor.scale??1));
  }

  finishVictory(actor: SkyActor) {
    const e=this.byId.get(actor.id);
    if (!e?.presenting) return;
    const b=actor.body;
    this.host.fx('shimmer',b.x,b.y+b.h/2,b.z,16);
    e.presenting=false;
    this.settleVictory(e,true);
    this.view.update(0,[actor],this.frosted);
  }

  private settleVictory(e: DeityEntry, force = false) {
    if (!this.host.victory || e.presenting || !e.deity.won) return;
    const now=this.host.time();
    if (!force && (e.victoryCheck??-Infinity)>now) return;
    const first=e.victoryCheck===undefined;
    e.victoryCheck=now+.5;
    const shape=this.victoryEnvelope(e), b=e.actor.body;
    const solid=(x:number,y:number,z:number)=>this.host.world().solid(x,y,z);
    if (!force && !first && clearVictoryPose(solid,b,shape)) return;
    const at=settledVictoryPose(solid,e.deity.floorPlan,shape,e.def.hover??0,this.host.player().eye);
    if (at) e.deity.pinVictory(at);
    else if (clearVictoryPose(solid,b,shape)) e.deity.pinVictory(b);
  }

  private bloomAt(e: DeityEntry, p: Vec3) {
    const b = e.actor.body, s = e.actor.scale ?? 1;
    const at = { x: (p.x - b.x) / s, y: (p.y - b.y) / s, z: (p.z - b.z) / s };
    const out = { x: at.x, y: (p.y - b.y - b.h / 2) / s, z: at.z };
    if (e.bloom.hit(at, out)) this.host.fx('bloom', p.x, p.y, p.z, 6);
  }

  /** A sky ally's visible size and physical box share a single scale. */
  private growAlly(a: SkyActor) {
    const old = a.scale ?? 1, next = grownScale(old);
    a.body.hw *= next / old;
    a.body.h *= next / old;
    a.scale = next;
  }

  canFreeze(id: number): boolean {
    const m = this.minionById.get(id);
    if (m) return !m.actor.parked && m.minion.freezeReady;
    const e = this.byId.get(id);
    return !!e && !e.actor.parked && e.deity.freezeReady;
  }

  freeze(id: number, seconds: number): boolean {
    const m = this.minionById.get(id);
    if (m) return !m.actor.parked && m.minion.freeze(seconds);
    const e = this.byId.get(id);
    return !!e && !e.actor.parked && e.deity.freeze(seconds);
  }

  /** A sky creature is frozen now (its view takes the frost coat, issue #674). */
  private frosted = (id: number) => isFrosted({ frozen: this.minionById.get(id)?.minion.frozen ?? this.byId.get(id)?.deity.frozen ?? 0 });

  /** Only the creatures of `floor` move; the others are parked (hidden, not updated) until the player comes back. */
  update(dt: number, floor: number) {
    this.contactDrain();
    let progress: Parameters<SkyHost['bar']>[0] = null;
    for (const e of this.deities) {
      const on = e.def.floor === floor;
      e.actor.parked = !on;
      e.ward.update(dt, e.actor);
      if (!on) continue;
      e.deity.update(dt);
      this.settleVictory(e);
      e.bloom.update(dt);
      progress = { name: `sky.deity.${e.actor.animal}`, hits: e.actor.hits, target: e.def.hits };
      const parts = this.view.parts(e.actor.id);
      if (parts) e.def.model.progress(parts, e.actor.hits / e.def.hits, e.deity);
    }
    for (const m of this.minions) {
      const on = m.floor === floor;
      m.actor.parked = !on;
      if (!on) continue;
      const deity = this.deities.find(e => e.def.floor === m.floor)?.deity ?? null;
      const others = this.minions.filter(o => o.floor === m.floor && o !== m).map(o => o.actor);
      m.minion.update(dt, deity, others);
      const parts = this.view.parts(m.actor.id);
      if (parts) m.def.model.react(parts, m.actor.hits / Math.max(1, m.def.hitsToTurn));
    }
    this.view.update(dt, this.all(), this.frosted);
    this.host.bar(progress);
  }

  private contactNext = -Infinity;

  private contactDrain() {
    const pb = this.host.player().body;
    const now = this.host.time();
    if (now < this.contactNext) return;
    for (const a of this.all()) {
      const b = a.body;
      if (a.parked || a.side !== 'wild' || !b) continue;
      const reach = b.hw + pb.hw;
      if (Math.abs(b.x - pb.x) > reach || Math.abs(b.z - pb.z) > reach) continue;
      if (pb.y > b.y + b.h || pb.y + pb.h < b.y) continue;
      if (this.deps.spirit.contact(CONTACT_SPIRIT)) { this.contactNext = now + CONTACT_EVERY; return; }
    }
  }

  /** The minions of floor `floor`, parked or not: what its spawner counts against `max` and `wildMax`. */
  minionsOn(floor: number): SkyActor[] {
    const out: SkyActor[] = [];
    for (const m of this.minions) if (m.floor === floor) out.push(m.actor);
    return out;
  }

  all(): readonly SkyActor[] {
    return [...this.deities.map(e => e.actor), ...this.minions.map(e => e.actor)];
  }

  dispose() {
    for (const e of this.deities) {
      e.marks.dispose();
      e.bloom.dispose();
      e.ward.dispose();
      this.deps.actors.remove(e.actor.id);
    }
    for (const m of this.minions) {
      m.minion.dispose();
      this.deps.actors.remove(m.actor.id);
    }
    this.view.dispose();
    this.deities = [];
    this.byId.clear();
    this.minions = [];
    this.minionById.clear();
  }
}
