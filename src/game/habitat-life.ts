// The flocks of the habitats while the run lasts (docs/architecture/ENTITIES.md "Habitats"): each planned flock is
// spawned whole when the player comes near and removed quietly when the player is far, at most one flock a frame and
// ACTIVE_CAP creatures at once. Stable member memory is saved separately from deterministic flock plans.

import type { RoomArea } from '../enemies/flowfield';
import { tickFlock, type Flock } from '../enemies/life';
import type { Enemy } from '../enemies/types';
import { ROOM_D, ROOM_W } from '../content/rooms';
import { BIOME_CELL, biomeFlock, type BiomeTerrain, type FlockPlan } from '../world/habitats';

/** The tag a habitat creature carries once the player has killed it (sent it into the blocks): it outlives its removal. */
export const SLAIN = 'slain';
/** Habitat areas take ids from here up: no room of any floor ever has one. */
export const HABITAT_ID_BASE = 1_000_000_000;
/** At most this many habitat creatures live at once (the nearest flocks first). */
export const ACTIVE_CAP = 110;
/** A creature sent into the blocks in a habitat (no room ever clears there) comes back whole after this many seconds. */
export const HABITAT_RETURN = 25;
/** Spawn and removal distances, in blocks: [near, far], and how much a block of height counts (a story's ceiling
 *  hides the stories above and below it; the Void's slopes hide little). */
export interface Reach { near: number; far: number; lift: number }
export const TREE_REACH: Reach = { near: 48, far: 62, lift: 3 };
export const BIOME_REACH: Reach = { near: 64, far: 80, lift: 1.5 };
/** Biome cells are looked at within this many blocks of the player. */
const BIOME_LOOK = BIOME_REACH.near + BIOME_CELL;

export interface HabitatHost {
  /** Spawns member `k` of `flock` in habitat area `area` at (x, y, z), with its remembered scale and tags. */
  spawn(flock: Flock, k: number, area: number, x: number, y: number, z: number, scale: number, tags: Set<string>): Enemy;
  /** Takes a member out of the world quietly: no release, no drops (Game.removeHabitatMember). */
  remove(e: Enemy): void;
  /** Brings a member back from the blocks at full health. */
  unhide(e: Enemy): void;
}

interface Live {
  plan: FlockPlan;
  flock: Flock;
  area: RoomArea;
  reach: Reach;
  active: boolean;
  hiddenT: number[];
}

export interface HabitatMemoryPlain { key: string; scale: number; tags: string[] }

export class HabitatLife {
  private live = new Map<string, Live>();
  private areas = new Map<number, RoomArea>();
  /** Each member's scale and tags, by flock key and index: growth and its gift outlive a removal. */
  private memory = new Map<string, { scale: number; tags: Set<string> }>();
  private looked = new Set<string>();
  private lookT = 0;
  private nextId = HABITAT_ID_BASE;

  constructor(private host: HabitatHost) {}

  /** Save stable member tags and the current scale, including actors still streamed in. */
  snapshot(): HabitatMemoryPlain[] {
    for (const l of this.live.values()) if (l.active) {
      l.flock.members.forEach((e, k) => {
        const mem = this.memory.get(`${l.plan.key}:${k}`);
        if (e && mem) mem.scale = e.scale;
      });
    }
    return [...this.memory].filter(([, m]) => m.scale !== 1 || [...m.tags].some(t => t !== 'creature' && t !== 'habitat'))
      .sort(([a], [b]) => a.localeCompare(b)).map(([key, m]) => ({ key, scale: m.scale, tags: [...m.tags].sort() }));
  }

  /** Restore before streaming any actors. Undefined is an old save without habitat memory. */
  restore(saved: readonly HabitatMemoryPlain[] | undefined): void {
    this.memory.clear();
    for (const row of saved ?? []) this.memory.set(row.key, { scale: row.scale, tags: new Set(row.tags) });
  }

  /** The area of a habitat id, or undefined for any other id. */
  area(id: number): RoomArea | undefined { return this.areas.get(id); }

  /** True only for members of the giant-tree flocks, never biome flocks. */
  isTreeMember(e: Enemy): boolean {
    for (const [key, live] of this.live) if (key.startsWith('t') && live.active && live.flock.members.includes(e)) return true;
    return false;
  }

  release(e: Enemy): void {
    for (const l of this.live.values()) {
      const k = l.flock.members.indexOf(e);
      if (k < 0) continue;
      const mem = this.memory.get(`${l.plan.key}:${k}`);
      if (mem) mem.scale = 1;
      l.flock.members[k] = null;
      return;
    }
  }

  /** How many habitat creatures live now. */
  get count(): number { let n = 0; for (const l of this.live.values()) if (l.active) n += l.flock.members.filter(Boolean).length; return n; }

  /** The flocks known now (for tests and the debug console). */
  flocks(): readonly Live[] { return [...this.live.values()]; }

  /** Registers the planned flocks of a place (a grown story: prefix `t<story>`). */
  add(prefix: string, plans: readonly FlockPlan[], reach: Reach = TREE_REACH): void {
    for (const p of plans) {
      const key = `${prefix}:${p.key}`;
      if (this.live.has(key)) continue;
      const id = this.nextId++;
      const [x0, z0, x1, z1] = p.box;
      const area: RoomArea = { id, x0, z0, y0: p.y, w: x1 - x0, d: z1 - z0, height: 12, hx: p.cx - ROOM_W / 2, hz: p.cz - ROOM_D / 2 };
      this.areas.set(id, area);
      const flock: Flock = {
        social: p.social, def: p.def, ch: p.ch, seed: p.seed, cx: p.cx, cz: p.cz, r: p.r, y: p.y, stops: p.stops,
        members: p.starts.map(() => null), t: 0, leg: 0, rest: 0, stuck: 0, ax: p.cx, az: p.cz,
      };
      this.live.set(key, { plan: { ...p, key }, flock, area, reach, active: false, hiddenT: p.starts.map(() => 0) });
    }
  }

  /** Looks at the biome cells round the player (twice a second) and registers their flocks; forgets far ones. */
  watchBiomes(dt: number, t: BiomeTerrain, runSeed: number, px: number, pz: number): void {
    this.lookT -= dt;
    if (this.lookT > 0) return;
    this.lookT = 0.5;
    const i0 = Math.floor((px - BIOME_LOOK) / BIOME_CELL), i1 = Math.floor((px + BIOME_LOOK) / BIOME_CELL);
    const j0 = Math.floor((pz - BIOME_LOOK) / BIOME_CELL), j1 = Math.floor((pz + BIOME_LOOK) / BIOME_CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const key = `b${i},${j}`;
      if (this.looked.has(key)) continue;
      this.looked.add(key);
      const plan = biomeFlock(t, runSeed, i, j);
      if (plan) this.add('b', [{ ...plan, key }], BIOME_REACH);
    }
    for (const [key, l] of this.live) {
      if (!key.startsWith('b:') || l.active || Math.hypot(l.plan.cx - px, l.plan.cz - pz) < BIOME_LOOK * 2) continue;
      this.live.delete(key);
      this.areas.delete(l.area.id);
      this.looked.delete(key.slice(2));
    }
  }

  /** One frame: spawn the nearest waiting flock, remove the far ones, and keep the living ones living. */
  update(dt: number, px: number, py: number, pz: number): void {
    let alive = this.count, best: Live | null = null, bestD = Infinity;
    for (const l of this.live.values()) {
      const d = Math.hypot(l.plan.cx - px, (l.plan.y - py) * l.reach.lift, l.plan.cz - pz);
      if (l.active && d > l.reach.far) { this.despawn(l); alive -= l.plan.starts.length; continue; }
      if (!l.active && d < l.reach.near && d < bestD) { best = l; bestD = d; }
      if (l.active) this.keep(l, dt, px, py, pz);
    }
    if (best && alive + best.plan.starts.length <= ACTIVE_CAP) this.spawn(best);
  }

  /** The genocide route (HABITATS.md): every creature of every story of the tree has been killed at least once by the
   *  player (its tags carry SLAIN). Never true before all seven stories have grown, so a story not yet met counts as alive. */
  treeSlain(stories: number): boolean {
    let planned = 0;
    for (let i = 0; i < stories; i++) if ([...this.live.keys()].some(k => k.startsWith(`t${i}:`))) planned++;
    if (planned < stories) return false;
    for (const l of this.live.values()) {
      if (!l.plan.key.startsWith('t')) continue;
      for (let k = 0; k < l.plan.starts.length; k++) if (!this.memory.get(`${l.plan.key}:${k}`)?.tags.has(SLAIN)) return false;
    }
    return true;
  }

  /** Removes every habitat creature (a new run, the sky). The plans stay. */
  clear(): void {
    for (const l of this.live.values()) if (l.active) this.despawn(l);
  }

  private spawn(l: Live): void {
    l.active = true;
    l.plan.starts.forEach(([x, y, z], k) => {
      const mem = this.memory.get(`${l.plan.key}:${k}`) ?? { scale: 1, tags: new Set(['creature', 'habitat']) };
      this.memory.set(`${l.plan.key}:${k}`, mem);
      l.flock.members[k] = this.host.spawn(l.flock, k, l.area.id, x, y + 0.05, z, mem.scale, mem.tags);
      l.hiddenT[k] = 0;
    });
  }

  private despawn(l: Live): void {
    l.active = false;
    l.flock.members.forEach((e, k) => {
      if (!e) return;
      const mem = this.memory.get(`${l.plan.key}:${k}`);
      if (mem) mem.scale = e.scale;
      if (e.alive) this.host.remove(e);
      l.flock.members[k] = null;
    });
  }

  private keep(l: Live, dt: number, px: number, py: number, pz: number): void {
    tickFlock(l.flock, dt);
    l.flock.members.forEach((e, k) => {
      if (!e) return;
      if (!e.alive) { l.flock.members[k] = null; return; }
      if (e.hidden) {
        l.hiddenT[k] += dt;
        if (l.hiddenT[k] >= HABITAT_RETURN) { l.hiddenT[k] = 0; this.host.unhide(e); }
        return;
      }
      l.hiddenT[k] = 0;
      // lost (a fall through a stair's gap, a blast): set back on its start, out of the player's sight
      const b = e.body, [x0, z0, x1, z1] = l.plan.box;
      const out = b.x < x0 - 12 || b.x > x1 + 12 || b.z < z0 - 12 || b.z > z1 + 12 || b.y < l.plan.y - 6;
      if (out && Math.hypot(b.x - px, b.y - py, b.z - pz) > 24) {
        const [sx, sy, sz] = l.plan.starts[k];
        b.x = sx; b.y = sy + 0.05; b.z = sz; b.vx = 0; b.vy = 0; b.vz = 0;
      }
    });
  }
}
