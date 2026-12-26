import { CASTLE_HOMES, RESIDENT, type CastleHome } from '../content/presences/castle-homes';
import { TALK_REACH } from '../content/presences';
import type { Rng } from '../core/rng';
import type { Enemy } from '../enemies/types';
import type { Body } from '../physics/voxel-collide';
import { stationWidth, type LandmarkPoint, type OuterLandmarkPlan, type OuterLandmarks } from '../world/outer-landmark';

export const RESIDENT_REACH = 64;
export const RESIDENT_RELEASE = 84;
export const RESIDENT_LOOK = 3.6;
export const RESIDENT_SPACE = 1.2;
const HOME_SEARCH = 8;
const HOME_RISE = 3;
const HOME_CELLS = 12;
const HEADROOM = 3;
const NARROW = 3;
const SCAN_SECONDS = 0.5;
const LOOK_SECONDS = 7;
const TURN_RATE = 2.6;
const RISE_RATE = 5;
const EDGE = 0.02;

export interface ResidentGround {
  solid(x: number, y: number, z: number): boolean;
  floor(x: number, y: number, z: number): boolean;
  dry(x: number, y: number, z: number): boolean;
}
export interface Cell { readonly x: number; readonly y: number; readonly z: number }
export interface ResidentPlace {
  readonly home: CastleHome;
  readonly at: Cell;
  readonly bounds: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number };
  readonly kept: ReadonlySet<string>;
  readonly step: 0 | 1;
}
export interface ResidentHost {
  readonly ground: ResidentGround;
  random(id: string): Rng;
  spawn(home: CastleHome, x: number, y: number, z: number): Enemy;
  remove(e: Enemy): void;
  sees(e: Enemy): boolean;
  greet(e: Enemy, home: CastleHome): boolean;
}

const column = (x: number, z: number) => x + ',' + z;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

function anchorOf(home: CastleHome, plan: OuterLandmarkPlan): LandmarkPoint {
  const { near } = home, { structure: s, entrance } = plan;
  if (near.by === 'anchor') {
    const found = plan.chests.find(c => c.id === near.id);
    if (!found) throw new Error(`No anchor ${near.id} for ${home.id}`);
    return found;
  }
  if (near.by === 'plan') {
    return { x: Math.round(s.x0 + (s.x1 - s.x0) * near.u), z: Math.round(s.z0 + (s.z1 - s.z0) * near.v), d: entrance.d };
  }
  const dx = (s.x0 + s.x1) / 2 - entrance.x, dz = (s.z0 + s.z1) / 2 - entrance.z;
  const alongX = Math.abs(dx) >= Math.abs(dz);
  return {
    x: entrance.x + (alongX ? Math.sign(dx) * near.inward : 0),
    z: entrance.z + (alongX ? 0 : Math.sign(dz) * near.inward), d: entrance.d,
  };
}

export function residentPlaces(plans: OuterLandmarks | undefined, surfaceY: number): ResidentPlace[] {
  const places: ResidentPlace[] = [];
  for (const home of CASTLE_HOMES) {
    const plan = plans?.[home.castle];
    if (!plan) continue;
    const at = anchorOf(home, plan), kept = new Set<string>();
    const keep = (x: number, z: number) => {
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) kept.add(column(x + dx, z + dz));
    };
    for (const c of plan.chests) keep(c.x, c.z);
    if (plan.reward) keep(plan.reward.x, plan.reward.z);
    for (const s of plan.stations ?? []) for (let k = 0; k < stationWidth(s.kind); k++) keep(s.x + k, s.z);
    places.push({
      home, at: { x: at.x, y: surfaceY + at.d, z: at.z }, bounds: plan.structure, kept, step: home.castle === 'mountain' ? 1 : 0,
    });
  }
  return places;
}

export function standable(g: ResidentGround, x: number, y: number, z: number): boolean {
  if (!g.floor(x, y - 1, z) || !g.dry(x, y - 1, z)) return false;
  for (let k = 0; k < HEADROOM; k++) if (g.solid(x, y + k, z) || !g.dry(x, y + k, z)) return false;
  return true;
}

export class Roam {
  private readonly levels = new Map<string, number | null>();
  readonly cells = new Map<string, Cell>();

  constructor(private readonly g: ResidentGround, private readonly place: ResidentPlace, start: Cell) {
    if (!this.allowed(start)) return;
    const queue = [start];
    this.cells.set(column(start.x, start.z), start);
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i];
      for (const [dx, dz] of STEPS) {
        const x = c.x + dx, z = c.z + dz, k = column(x, z);
        if (this.cells.has(k) || Math.hypot(x - start.x, z - start.z) > place.home.roam) continue;
        const y = this.level(x, c.y, z);
        if (y === null) continue;
        const next = { x, y, z };
        if (!this.allowed(next)) continue;
        this.cells.set(k, next);
        queue.push(next);
      }
    }
  }

  private level(x: number, y: number, z: number): number | null {
    const k = x + ',' + y + ',' + z, known = this.levels.get(k);
    if (known !== undefined) return known;
    let found: number | null = null;
    for (const dy of this.place.step ? [0, 1, -1] : [0]) if (standable(this.g, x, y + dy, z)) { found = y + dy; break; }
    this.levels.set(k, found);
    return found;
  }

  private narrow(c: Cell): boolean {
    for (const [dx, dz] of [STEPS[0], STEPS[2]]) {
      let run = 1;
      for (const way of [1, -1]) {
        let y = c.y;
        for (let k = 1; k <= NARROW && run <= NARROW; k++) {
          const next = this.level(c.x + dx * k * way, y, c.z + dz * k * way);
          if (next === null) break;
          y = next; run++;
        }
      }
      if (run <= NARROW) return true;
    }
    return false;
  }

  private allowed(c: Cell): boolean {
    const { bounds: b, kept } = this.place;
    if (c.x < b.x0 || c.x > b.x1 || c.z < b.z0 || c.z > b.z1 || kept.has(column(c.x, c.z))) return false;
    if (!standable(this.g, c.x, c.y, c.z) || this.narrow(c)) return false;
    return STEPS.every(([dx, dz]) => {
      const y = this.level(c.x + dx, c.y, c.z + dz);
      return y === null || !this.narrow({ x: c.x + dx, y, z: c.z + dz });
    });
  }

  at(x: number, z: number): Cell | undefined { return this.cells.get(column(Math.floor(x), Math.floor(z))); }

  path(from: Cell, to: Cell): Cell[] {
    const back = new Map<string, Cell | null>([[column(from.x, from.z), null]]), queue = [from];
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i];
      if (c.x === to.x && c.z === to.z) break;
      const reach = (dx: number, dz: number) => this.cells.get(column(c.x + dx, c.z + dz));
      const visit = (n: Cell) => {
        const k = column(n.x, n.z);
        if (back.has(k)) return;
        back.set(k, c); queue.push(n);
      };
      for (const [dx, dz] of STEPS) {
        const n = reach(dx, dz);
        if (n && Math.abs(n.y - c.y) <= this.place.step) visit(n);
      }
      for (const [dx, dz] of CORNERS) {
        const n = reach(dx, dz);
        if (n && n.y === c.y && reach(dx, 0)?.y === c.y && reach(0, dz)?.y === c.y) visit(n);
      }
    }
    const steps: Cell[] = [];
    for (let c = back.get(column(to.x, to.z)) === undefined ? null : to; c && c !== from; c = back.get(column(c.x, c.z)) ?? null) steps.unshift(c);
    return steps;
  }
}

export function findHome(g: ResidentGround, place: ResidentPlace): { at: Cell; roam: Roam } | null {
  const tries: Cell[] = [], { at } = place;
  for (let dx = -HOME_SEARCH; dx <= HOME_SEARCH; dx++) for (let dz = -HOME_SEARCH; dz <= HOME_SEARCH; dz++) {
    for (let dy = -HOME_RISE; dy <= HOME_RISE; dy++) tries.push({ x: at.x + dx, y: at.y + dy, z: at.z + dz });
  }
  const far = (c: Cell) => Math.hypot(c.x - at.x, c.z - at.z) + Math.abs(c.y - at.y) * 2;
  tries.sort((a, b) => far(a) - far(b) || a.x - b.x || a.z - b.z || a.y - b.y);
  const small = new Set<string>();
  for (const c of tries) {
    if (small.has(column(c.x, c.z) + ',' + c.y) || !standable(g, c.x, c.y, c.z)) continue;
    const roam = new Roam(g, place, c);
    if (roam.cells.size >= HOME_CELLS) return { at: c, roam };
    for (const k of roam.cells.values()) small.add(column(k.x, k.z) + ',' + k.y);
  }
  return null;
}

const turned = (from: number, to: number, step: number) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return Math.abs(d) <= step ? to : from + Math.sign(d) * step;
};

interface Living {
  readonly enemy: Enemy;
  readonly random: Rng;
  roam: Roam;
  path: Cell[];
  pause: number;
  glance: number;
  gaze: number;
  watched: number;
}

class Resident {
  private living: Living | null = null;
  private away = false;
  private greeted = false;

  constructor(readonly place: ResidentPlace, private readonly host: ResidentHost) {}

  get enemy(): Enemy | null { return this.living?.enemy ?? null; }

  scan(player: Body) {
    const { at } = this.place, far = Math.hypot(player.x - at.x, player.y - at.y, player.z - at.z);
    if (far > RESIDENT_RELEASE) { this.clear(); return; }
    if (this.living || this.away || far > RESIDENT_REACH) return;
    const { home } = this.place, found = findHome(this.host.ground, this.place);
    if (!found) { this.away = true; return; }
    const random = this.host.random(home.id);
    const enemy = this.host.spawn(home, found.at.x + 0.5, found.at.y, found.at.z + 0.5);
    const gaze = random.range(-Math.PI, Math.PI);
    enemy.face = gaze;
    if (this.greeted) enemy.tags.add('met');
    this.living = { enemy, random, roam: found.roam, path: [], pause: random.range(1, 4), glance: 0, gaze, watched: 0 };
  }

  clear() {
    if (this.living) this.host.remove(this.living.enemy);
    this.living = null;
    this.away = false;
  }

  private leave() {
    this.clear();
    this.away = true;
  }

  update(dt: number, player: Body) {
    const live = this.living;
    if (!live) return;
    const { enemy: e } = live, b = e.body;
    if (!e.alive) { this.leave(); return; }
    b.vx = b.vy = b.vz = 0;
    if (!this.standing(live)) return;
    const dx = player.x - b.x, dz = player.z - b.z, away = Math.hypot(dx, dz);
    const near = away <= RESIDENT_LOOK && Math.abs(player.y - b.y) <= 2 && this.host.sees(e);
    if (near && away <= TALK_REACH && !this.greeted && this.host.greet(e, this.place.home)) {
      this.greeted = true;
      e.tags.add('met');
      live.watched = 0;
    }
    live.watched = near ? live.watched + dt : 0;
    if (near && live.watched < LOOK_SECONDS) {
      live.gaze = Math.atan2(dx, dz);
      live.path = [];
      live.pause = Math.max(live.pause, 1);
    } else if (live.path.length) this.walk(live, dt, player);
    else this.rest(live, dt);
    e.face = turned(e.face ?? live.gaze, live.gaze, TURN_RATE * dt);
  }

  private standing(live: Living): boolean {
    const b = live.enemy.body, here = live.roam.at(b.x, b.z);
    if (here && standable(this.host.ground, here.x, here.y, here.z)) return true;
    const x = Math.floor(b.x), z = Math.floor(b.z), top = Math.round(b.y);
    for (let y = top; y >= top - HOME_RISE; y--) {
      if (!standable(this.host.ground, x, y, z)) continue;
      const roam = new Roam(this.host.ground, this.place, { x, y, z });
      if (!roam.cells.size) break;
      live.roam = roam; live.path = [];
      b.y = y;
      return true;
    }
    this.leave();
    return false;
  }

  private rest(live: Living, dt: number) {
    const { random, roam, enemy: { body: b } } = live;
    live.pause -= dt;
    live.glance -= dt;
    if (live.pause > 0) {
      if (live.glance <= 0) {
        live.glance = random.range(1.6, 3.4);
        live.gaze += random.range(-0.9, 0.9);
      }
      return;
    }
    const here = roam.at(b.x, b.z)!, cells = [...roam.cells.values()];
    live.path = roam.path(here, cells[random.int(0, cells.length - 1)]);
    live.pause = random.range(3, 8);
  }

  private walk(live: Living, dt: number, player: Body) {
    const { enemy: { body: b }, roam, path } = live, next = path[0], g = this.host.ground;
    if (!standable(g, next.x, next.y, next.z)) {
      const here = roam.at(b.x, b.z)!;
      live.roam = new Roam(g, this.place, here);
      if (!live.roam.cells.size) { this.leave(); return; }
      live.path = [];
      return;
    }
    const dx = next.x + 0.5 - b.x, dz = next.z + 0.5 - b.z, left = Math.hypot(dx, dz);
    const heading = left > EDGE ? Math.atan2(dx, dz) : live.gaze;
    live.gaze = heading;
    const off = Math.abs(Math.atan2(Math.sin(heading - (live.enemy.face ?? heading)), Math.cos(heading - (live.enemy.face ?? heading))));
    if (off > 1.1) return;
    const step = Math.min(left, this.place.home.pace * Math.min(dt, 0.1)), k = left > 0 ? step / left : 0;
    const x = b.x + dx * k, z = b.z + dz * k;
    const now = Math.hypot(player.x - b.x, player.z - b.z), then = Math.hypot(player.x - x, player.z - z);
    if (then < RESIDENT_SPACE && then < now && Math.abs(player.y - b.y) < 3) { live.path = []; return; }
    b.x = x; b.z = z;
    if (dt > 0) { b.vx = dx * k / dt; b.vz = dz * k / dt; }
    let floor = -Infinity;
    for (const [sx, sz] of CORNERS) floor = Math.max(floor, roam.at(x + sx * b.hw * 0.7, z + sz * b.hw * 0.7)?.y ?? -Infinity);
    const rise = floor - b.y;
    b.y += Math.sign(rise) * Math.min(Math.abs(rise), RISE_RATE * dt);
    if (left - step <= EDGE && Math.abs(rise) <= RISE_RATE * dt) path.shift();
  }
}

export class CastleResidents {
  private readonly residents: Resident[];
  private scan = 0;

  constructor(places: readonly ResidentPlace[], host: ResidentHost) {
    this.residents = places.map(p => new Resident(p, host));
  }

  get living(): Enemy[] { return this.residents.flatMap(r => r.enemy ?? []); }

  clear() {
    for (const r of this.residents) r.clear();
    this.scan = 0;
  }

  update(dt: number, player: Body) {
    this.scan -= dt;
    if (this.scan <= 0) {
      this.scan = SCAN_SECONDS;
      for (const r of this.residents) r.scan(player);
    }
    for (const r of this.residents) r.update(dt, player);
  }
}

export const isResident = (a: { readonly tags: ReadonlySet<string> }) => a.tags.has(RESIDENT);
