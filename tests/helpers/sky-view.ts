import * as THREE from 'three';
import { Rng } from '../../src/core/rng';
import { BASE_STATS } from '../../src/core/stats';
import { Hazards, type HazardHost } from '../../src/enemies/attacks';
import { ActorRegistry, type Actor } from '../../src/entities/actors';
import { Player } from '../../src/entities/player';
import type { Input } from '../../src/input/input';
import { DebrisSystem } from '../../src/physics/debris';
import { deityOf } from '../../src/sky/creatures/deity';
import { SkyRealm } from '../../src/sky/sky-realm';
import { SPIRIT_MAX, type SkyActor, type SkyHost, type SkyPlayer, type SkyRealmSet } from '../../src/sky/types';
import { SkyWorld } from '../../src/sky/world/sky-world';

export const VIEW_DT = 1 / 30;
export const VIEW_CONE = 35 * Math.PI / 180;
export const VIEW_FAR = 24;
export type Walker = 'still' | 'turning' | 'running';

export interface AttackStart { id: string; t: number; angle: number; distance: number; clear: boolean; inView: boolean }
export interface ViewResult { starts: AttackStart[]; share: number; attacksPerMin: number; minGap: number; maxStep: number; maxTurn: number; inside: number; outside: number; trace: string }

const forkOf = (seed: number) => (...path: (string | number)[]) => {
  let h = seed >>> 0;
  for (const c of path.join('/')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return new Rng(h || 1);
};

export function watchFight(floor: number, walker: Walker, seconds = 90, seed = 3, hitsPerSecond = 1.5): ViewResult {
  let now = 0, spirit = SPIRIT_MAX;
  const p = new Player();
  const player: SkyPlayer = {
    get body() { return p.body; },
    get eye() { return p.eye; },
    get aim() { return p.forward; },
    get hand() { return p.hand; },
    push: (vx, vy, vz) => p.push(vx, vy, vz),
    slow: (_f, s) => { p.slowT = Math.max(p.slowT, s); },
    hold: s => p.hold(s),
    carry: (to, s) => p.carry(to, s),
    get held() { return p.heldT > 0; },
  };
  const target = { id: 999, kind: 'sky', alive: true, spawning: 0, faction: 'self', body: p.body } as unknown as Actor;
  const hazards = new Hazards(new THREE.Group(), {
    actors: () => [target], hurt: () => 0, affect: () => {}, push: () => {}, live: () => {}, particles: () => {},
  } as unknown as HazardHost);
  const debris = new DebrisSystem(256, () => false, () => {});
  const actors = new ActorRegistry();
  actors.setRealm('sky');
  let world: SkyWorld | null = null;
  const host = {
    time: () => now, player: () => player, actors: () => actors, world: () => world!, debris: () => debris, hazards: () => hazards,
    fork: forkOf(seed), fx: () => {}, cue: () => {}, enterUnity: () => {}, toast: () => {}, card: () => {}, bar: () => {},
    place: () => {}, meetFloor: () => {}, gift: () => {}, travel: () => {}, drainSpirit: () => {}, spirit: () => spirit,
    takeRandomPractice: () => null, sendUnderground: () => { spirit = SPIRIT_MAX; return true; },
  } as unknown as SkyHost;
  const realm = SkyRealm.create(host, new THREE.Group(), layout => ({ kind: 'sky', world: (world = new SkyWorld(layout)), debris } as unknown as SkyRealmSet));
  const w = world!;
  const solid = (x: number, y: number, z: number) => w.solid(x, y, z);
  const plan = realm.plans.floors[floor - 1], seat = plan.seat;
  const around = seed * 2.4, [sx, sy, sz] = realm.placeAt([Math.round(seat.x + 10 * Math.cos(around)), plan.y0, Math.round(seat.z + 10 * Math.sin(around))]);
  const spawn = () => { p.spawnAt(sx + 0.5, sy, sz + 0.5); p.body.onGround = true; };
  spawn();
  const deity = realm.creatures.all().find(a => a.role === 'deity' && a.animal === plan.animal) as SkyActor;
  const machine = deityOf(deity)!;
  const move = { x: 0, y: 0 };
  const input = { hit: () => false, held: () => false, move, lookDX: 0, lookDY: 0, sensitivity: 0 } as unknown as Input;
  const hooks = { jump: (v: number) => v, land: () => {}, bump: (v: number) => v };
  const out: ViewResult = { starts: [], share: 0, attacksPerMin: 0, minGap: Infinity, maxStep: 0, maxTurn: 0, inside: 0, outside: 0, trace: '' };
  p.yaw = Math.atan2(-(seat.x + 0.5 - p.body.x), -(seat.z + 0.5 - p.body.z)) + 1.9;
  p.pitch = 0;
  let was: string | null = null, clock = 0, hash = 0, pressed = 0, detour = 0, way = 1;
  let last = { x: deity.body.x, y: deity.body.y, z: deity.body.z }, lastV = { x: 0, z: 0 };
  const seen = (): AttackStart => {
    const e = p.eye, b = deity.body, f = p.forward;
    const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz);
    const angle = Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - Math.atan2(f.z, f.x)), Math.cos(Math.atan2(dz, dx) - Math.atan2(f.z, f.x))));
    const cy = b.y + b.h * 0.6, n = Math.ceil(Math.hypot(d, cy - e.y) / 0.25);
    let clear = true;
    for (let k = 2; k < n - 4; k++) {
      const u = k / n;
      if (w.solid(Math.floor(e.x + dx * u), Math.floor(e.y + (cy - e.y) * u), Math.floor(e.z + dz * u))) clear = false;
    }
    return { id: machine.warning!, t: clock, angle, distance: d, clear, inView: angle <= VIEW_CONE && clear && d <= VIEW_FAR && Math.abs(cy - e.y) <= Math.max(1.5, d) };
  };
  for (; clock < seconds; clock += VIEW_DT) {
    if (walker === 'turning') p.yaw += 0.35 * VIEW_DT;
    if (walker === 'running') {
      const ax = p.body.x - seat.x - 0.5, az = p.body.z - seat.z - 0.5, r = Math.hypot(ax, az) || 1;
      const inward = Math.max(-0.8, Math.min(0.8, (r - 9) * 0.25));
      const tx = -az / r - (ax / r) * inward, tz = ax / r - (az / r) * inward;
      if (Math.hypot(p.body.vx, p.body.vz) < 1.5 && clock > 1) pressed += VIEW_DT; else pressed = 0;
      if (pressed > 0.3 && clock > detour) { detour = clock + 1.5; way = -way; }
      const want = Math.atan2(-tx * way, -tz * way) + (clock < detour ? 0.9 * way : 0) - p.yaw;
      p.yaw += Math.max(-1.6 * VIEW_DT, Math.min(1.6 * VIEW_DT, Math.atan2(Math.sin(want), Math.cos(want))));
      move.y = 1;
    }
    p.update(VIEW_DT, input, BASE_STATS, solid, hooks, { feet: null, head: null }, { minJump: 1 });
    if (realm.floorAt(p.body.y) !== floor) spawn();
    if (Math.floor(clock * hitsPerSecond) !== Math.floor((clock + VIEW_DT) * hitsPerSecond) && deity.hits < machine.def.hits - 60) {
      const b = deity.body;
      realm.creatures.touch(deity.id, 'positive', true, { x: b.x, y: b.y + b.h / 2, z: b.z }, 'intent');
      deity.hits = Math.min(machine.def.hits - 60, deity.hits + Math.floor(machine.def.hits / 180));
    }
    realm.update(VIEW_DT);
    hazards.update(VIEW_DT);
    now += VIEW_DT;
    w.expire(now);
    const b = deity.body, warning = machine.warning !== null && machine.strike === 0 ? machine.warning : null;
    if (warning !== null && warning !== was && warning !== 'fade') out.starts.push(seen());
    was = warning;
    const v = { x: (b.x - last.x) / VIEW_DT, z: (b.z - last.z) / VIEW_DT };
    out.maxStep = Math.max(out.maxStep, Math.hypot(b.x - last.x, b.y - last.y, b.z - last.z) / VIEW_DT);
    out.maxTurn = Math.max(out.maxTurn, Math.hypot(v.x - lastV.x, v.z - lastV.z));
    lastV = v;
    last = { x: b.x, y: b.y, z: b.z };
    out.minGap = Math.min(out.minGap, Math.hypot(b.x - p.body.x, b.z - p.body.z));
    if (w.solid(Math.floor(b.x), Math.floor(b.y + b.h / 2), Math.floor(b.z))) out.inside++;
    if (b.y < plan.y0 - 1 || b.y > plan.y1) out.outside++;
    hash = Math.imul(hash ^ Math.round((b.x + b.y * 3 + b.z * 7) * 1000), 16777619) >>> 0;
  }
  out.trace = hash.toString(16);
  out.share = out.starts.filter(s => s.inView).length / Math.max(1, out.starts.length);
  out.attacksPerMin = out.starts.length / (seconds / 60);
  return out;
}
