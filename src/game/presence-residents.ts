import { TALK_REACH } from '../content/presences';
import { HOME_HABITS, RESIDENT, type HomeHabit } from '../content/presences/homes';
import type { Rng } from '../core/rng';
import type { Enemy } from '../enemies/types';
import type { Body } from '../physics/voxel-collide';
import { stationWidth, type OuterLandmarks } from '../world/outer-landmark';
import type { HomeSite } from '../world/presence-homes';

export const RESIDENT_REACH = 64;
export const RESIDENT_RELEASE = 84;
export const RESIDENT_LOOK = 3.6;
export const RESIDENT_SPACE = 1.2;
const HOME_SEARCH = 8;
const HOME_RISE = 3;
const HOME_CELLS = 6;
const HEADROOM = 3;
const NARROW = 3;
const SCAN_SECONDS = 0.5;
const LOOK_SECONDS = 7;
const TURN_RATE = 2.6;
const RISE_RATE = 5;
const EDGE = 0.02;
const JOY_REACH = 24;

export interface ResidentGround {
  solid(x: number, y: number, z: number): boolean;
  floor(x: number, y: number, z: number): boolean;
  dry(x: number, y: number, z: number): boolean;
}
export interface Cell { readonly x: number; readonly y: number; readonly z: number }
export interface ResidentPlace {
  readonly home: HomeSite;
  readonly habit: HomeHabit;
  readonly kept: ReadonlySet<string>;
}
export interface Visit { readonly near: boolean; readonly away: number }
export interface ResidentHost {
  readonly ground: ResidentGround;
  random(id: string): Rng;
  spawn(home: HomeSite, x: number, y: number, z: number): Enemy;
  remove(e: Enemy): void;
  sees(e: Enemy): boolean;
  visit(e: Enemy, home: HomeSite, visit: Visit, dt: number): boolean;
  joy(e: Enemy): void;
}

const column = (x: number, z: number) => x + ',' + z;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export function residentPlaces(sites: readonly HomeSite[], plans: OuterLandmarks | undefined): ResidentPlace[] {
  return sites.map(home => {
    const kept = new Set<string>(), plan = home.place === 'tree' || home.place === 'road' ? undefined : plans?.[home.place];
    const keep = (x: number, z: number) => {
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) kept.add(column(x + dx, z + dz));
    };
    for (const c of plan?.chests ?? []) keep(c.x, c.z);
    if (plan?.reward) keep(plan.reward.x, plan.reward.z);
    for (const s of plan?.stations ?? []) for (let k = 0; k < stationWidth(s.kind); k++) keep(s.x + k, s.z);
    return { home, habit: HOME_HABITS[home.id], kept };
  });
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
    if (!this.within(start) || !standable(g, start.x, start.y, start.z)) return;
    const queue = [start];
    this.cells.set(column(start.x, start.z), start);
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i];
      for (const [dx, dz] of STEPS) {
        const x = c.x + dx, z = c.z + dz, k = column(x, z);
        if (this.cells.has(k)) continue;
        const y = this.level(x, c.y, z);
        if (y === null) continue;
        const next = { x, y, z };
        if (!this.within(next)) continue;
        this.cells.set(k, next);
        queue.push(next);
      }
    }
  }

  private level(x: number, y: number, z: number): number | null {
    const k = x + ',' + y + ',' + z, known = this.levels.get(k);
    if (known !== undefined) return known;
    let found: number | null = null;
    for (const dy of this.place.habit.step ? [0, 1, -1] : [0]) if (standable(this.g, x, y + dy, z)) { found = y + dy; break; }
    this.levels.set(k, found);
    return found;
  }

  narrow(c: Cell): boolean {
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

  private within(c: Cell): boolean {
    const { area: a } = this.place.home;
    return c.x >= a.x0 && c.x <= a.x1 && c.y >= a.y0 && c.y <= a.y1 && c.z >= a.z0 && c.z <= a.z1;
  }

  get rests(): Cell[] {
    const { home, kept } = this.place, all = [...this.cells.values()];
    const own = home.points.flatMap(p => this.cells.get(column(p.x, p.z)) ?? []);
    if (own.length > 1) return own;
    const open = all.filter(c => !kept.has(column(c.x, c.z)) && !this.narrow(c));
    return open.length ? open : all;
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
        if (n && Math.abs(n.y - c.y) <= this.place.habit.step) visit(n);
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
  const tries: Cell[] = [], { at } = place.home;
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
  rests: Cell[];
  path: Cell[];
  spot: number;
  beat: number;
  pause: number;
  glance: number;
  gaze: number;
  watched: number;
  loop: Cell[] | null;
  walked: number;
}

class Resident {
  private living: Living | null = null;
  private away = false;

  constructor(readonly place: ResidentPlace, private readonly host: ResidentHost) {}

  get enemy(): Enemy | null { return this.living?.enemy ?? null; }

  scan(player: Body) {
    const { home } = this.place, { at } = home, far = Math.hypot(player.x - at.x, player.y - at.y, player.z - at.z);
    if (far > RESIDENT_RELEASE) { this.clear(); return; }
    if (this.living || this.away || far > RESIDENT_REACH) return;
    const found = findHome(this.host.ground, this.place);
    if (!found) { this.away = home.place !== 'tree'; return; }
    const random = this.host.random(home.id);
    const enemy = this.host.spawn(home, found.at.x + 0.5, found.at.y, found.at.z + 0.5);
    const gaze = random.range(-Math.PI, Math.PI);
    enemy.face = gaze;
    this.living = {
      enemy, random, roam: found.roam, rests: found.roam.rests, path: [], spot: -1, beat: 0, pause: random.range(1, 4), glance: 0, gaze, watched: 0,
      loop: null, walked: 0,
    };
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

  private settle(live: Living, from: Cell): boolean {
    live.roam = new Roam(this.host.ground, this.place, from);
    live.rests = live.roam.rests;
    live.path = [];
    return live.roam.cells.size > 0;
  }

  refresh() {
    const live = this.living, here = live?.roam.at(live.enemy.body.x, live.enemy.body.z);
    if (live && here) this.settle(live, here);
  }

  lead(cells: number): number {
    const live = this.living, here = live?.roam.at(live.enemy.body.x, live.enemy.body.z);
    if (!live || !here) return 0;
    const loop: Cell[] = [];
    let from = here;
    for (const to of [...live.rests, here]) {
      loop.push(...live.roam.path(from, to));
      from = to;
    }
    if (!loop.length) return 0;
    const once = loop.slice();
    while (loop.length < cells) loop.push(...once);
    live.loop = loop;
    live.walked = 0;
    live.path = [];
    return loop.length;
  }

  get step(): number | null { return this.living?.loop ? this.living.walked : null; }

  rest() {
    if (!this.living) return;
    this.living.loop = null;
    this.living.path = [];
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
    const stays = this.host.visit(e, this.place.home, { near: near && away <= TALK_REACH, away: Math.abs(player.y - b.y) <= 3 ? away : Infinity }, dt);
    if (this.living !== live || !e.alive) return;
    live.watched = near ? live.watched + dt : 0;
    const passing = live.path.length > 0 && !live.rests.includes(live.roam.at(b.x, b.z)!) && live.roam.narrow(live.roam.at(b.x, b.z)!);
    if (live.loop) this.lap(live, dt, player);
    else if (stays || (near && live.watched < LOOK_SECONDS && !passing)) {
      live.gaze = Math.atan2(dx, dz);
      live.path = [];
      live.pause = Math.max(live.pause, 1);
    } else if (live.path.length) {
      if (this.walk(live, dt, player) && !live.path.length) this.arrive(live, player);
    } else this.idle(live, dt);
    e.face = turned(e.face ?? live.gaze, live.gaze, TURN_RATE * dt);
  }

  private standing(live: Living): boolean {
    const b = live.enemy.body, here = live.roam.at(b.x, b.z);
    if (here && standable(this.host.ground, here.x, here.y, here.z)) return true;
    const x = Math.floor(b.x), z = Math.floor(b.z), top = Math.round(b.y);
    for (let y = top; y >= top - HOME_RISE; y--) {
      if (!standable(this.host.ground, x, y, z)) continue;
      if (!this.settle(live, { x, y, z })) break;
      live.loop = null;
      b.y = y;
      return true;
    }
    this.leave();
    return false;
  }

  private lap(live: Living, dt: number, player: Body) {
    const loop = live.loop!;
    live.path = [loop[live.walked % loop.length]];
    const arrived = this.walk(live, dt, player) && !live.path.length;
    if (arrived) live.walked++;
  }

  private spotAt(live: Living) {
    const here = live.roam.at(live.enemy.body.x, live.enemy.body.z);
    return this.place.home.points.find(p => p.x === here?.x && p.z === here.z);
  }

  private arrive(live: Living, player: Body) {
    const spot = this.spotAt(live), b = live.enemy.body, { habit } = this.place;
    live.pause = live.random.range(habit.rest[0], habit.rest[1]);
    live.glance = live.random.range(1.6, 3.4);
    if (!spot) return;
    live.gaze = spot.yaw;
    if (habit.joy && Math.hypot(player.x - b.x, player.z - b.z) <= JOY_REACH) this.host.joy(live.enemy);
  }

  private idle(live: Living, dt: number) {
    const { random, roam, rests, enemy: { body: b } } = live, { habit } = this.place;
    live.pause -= dt;
    live.glance -= dt;
    if (live.pause > 0) {
      if (live.glance <= 0) {
        live.glance = random.range(1.6, 3.4);
        live.gaze = (this.spotAt(live)?.yaw ?? live.gaze) + random.range(-habit.glance, habit.glance);
      }
      return;
    }
    live.pause = random.range(habit.rest[0], habit.rest[1]);
    live.path = roam.path(roam.at(b.x, b.z)!, rests[this.next(live)]);
  }

  private next(live: Living): number {
    const n = live.rests.length, { order } = this.place.habit;
    if (order === 'free' && n > 1 && live.spot >= 0) return live.spot = (live.spot + live.random.int(1, n - 1)) % n;
    if (order === 'late') {
      const back = live.beat++ % 3 === 1;
      return live.spot = (live.spot + (back ? n - 1 : 1)) % n;
    }
    return live.spot = (live.spot + 1) % n;
  }

  private walk(live: Living, dt: number, player: Body): boolean {
    const { enemy: { body: b }, roam, path } = live, next = path[0], g = this.host.ground;
    if (!standable(g, next.x, next.y, next.z)) {
      live.loop = null;
      if (!this.settle(live, roam.at(b.x, b.z)!)) this.leave();
      return false;
    }
    const dx = next.x + 0.5 - b.x, dz = next.z + 0.5 - b.z, left = Math.hypot(dx, dz);
    const heading = left > EDGE ? Math.atan2(dx, dz) : live.gaze;
    live.gaze = heading;
    const off = Math.abs(Math.atan2(Math.sin(heading - (live.enemy.face ?? heading)), Math.cos(heading - (live.enemy.face ?? heading))));
    if (off > 1.1) return false;
    const step = Math.min(left, this.place.habit.pace * Math.min(dt, 0.1)), k = left > 0 ? step / left : 0;
    const x = b.x + dx * k, z = b.z + dz * k;
    const now = Math.hypot(player.x - b.x, player.z - b.z), then = Math.hypot(player.x - x, player.z - z);
    if (then < RESIDENT_SPACE && then < now && Math.abs(player.y - b.y) < 3) { live.path = []; return false; }
    b.x = x; b.z = z;
    if (dt > 0) { b.vx = dx * k / dt; b.vz = dz * k / dt; }
    let floor = -Infinity;
    for (const [sx, sz] of CORNERS) floor = Math.max(floor, roam.at(x + sx * b.hw * 0.7, z + sz * b.hw * 0.7)?.y ?? -Infinity);
    const rise = floor - b.y;
    b.y += Math.sign(rise) * Math.min(Math.abs(rise), RISE_RATE * dt);
    if (left - step > EDGE || Math.abs(rise) > RISE_RATE * dt) return false;
    path.shift();
    return true;
  }
}

export class PresenceResidents {
  private readonly residents: Resident[];
  private scan = 0;

  constructor(places: readonly ResidentPlace[], host: ResidentHost) {
    this.residents = places.map(p => new Resident(p, host));
  }

  private of(id: string) { return this.residents.find(r => r.place.home.id === id); }

  get homes(): HomeSite[] { return this.residents.map(q => q.place.home); }

  get living(): Enemy[] { return this.residents.flatMap(r => r.enemy ?? []); }

  refresh(id: string) { this.of(id)?.refresh(); }
  lead(id: string, cells: number): number { return this.of(id)?.lead(cells) ?? 0; }
  step(id: string): number | null { return this.of(id)?.step ?? null; }
  rest(id: string) { this.of(id)?.rest(); }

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
