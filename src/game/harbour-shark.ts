// The giant's repeatable oval is cut out of existing water, not out of the saved terrain.
import { pal } from '../content/palette';
import { FREEZE_CADENCE } from '../core/freeze';
import { TX, type Enemy, type EnemyDef, type ModelPart } from '../enemies/types';
import { raycastVoxels } from '../physics/raycast';
import { bodySweepHits, boxHits } from '../physics/voxel-collide';
import { PORT_DIVE } from '../world/port-apnea';

type Point = { x: number; y: number; z: number };
type Phase = 'patrol' | 'windup' | 'charge' | 'recover';
type Palette = Parameters<typeof pal>[0];
// Five blocks long; the small art-only dorsal tip can part the surface while its wet body stays below.
const SHAPE = [2.15, 2.85, 3.45] as const;
const cube = (
  size: [number, number, number], pos: [number, number, number], color: Palette, name?: string,
  turn = 0,
): ModelPart => ({
  size: size.map((n, i) => n * TX * SHAPE[i]) as [number, number, number],
  pos: pos.map((n, i) => n * TX * SHAPE[i]) as [number, number, number],
  color: pal(color), name, ...(turn ? { rot: [0, 0, turn] as [number, number, number] } : {}),
});

export const SHARK_WINDUP = 1.05;
export const SHARK_PATROL_SECONDS = 12;
const SHAKEOUT = 2.95;
const BODY_HALF = 2.68;
const BODY_HEIGHT = 2.25;
const NOSE = 2.26;
const CHARGE_SPEED = 6.1;
const APPEAR_RANGE = 20;
const VISIT_RANGE = 30;
const SAFE_SPAWN = 4.2;

export const HARBOUR_SHARK: EnemyDef = {
  id: 'harbour-shark', kind: 'creature', name: 'Harbour shark', pattern: 'A deep-water hunter that commits to one line',
  hp: 23, size: [BODY_HALF, BODY_HEIGHT], speed: 1.95, contactDamage: 6, minFloor: 0, cost: 0, swells: false,
  behaviour: { name: 'harbour-shark', update() {} },
  model: [
    // Rounded cross-section in voxels: tucked belly, broad shoulders and a long tapered snout and tail stock.
    cube([2.4, 2.6, 3.2], [0, 4.2, -8.7], 'cold.dim'),
    cube([4.2, 4.0, 2.9], [0, 4.4, -6.0], 'cold.dim'),
    cube([6.7, 4.8, 3.1], [0, 4.7, -3.4], 'cold.dim'),
    cube([9.1, 5.5, 3.2], [0, 4.95, -.7], 'cold.dim'),
    cube([8.1, 5.0, 3.3], [0, 4.9, 2.25], 'cold.rim'),
    cube([6.3, 4.0, 3.0], [0, 4.65, 5.0], 'cold.rim'),
    cube([4.2, 2.85, 2.85], [0, 4.35, 7.6], 'cold.dim'),
    cube([2.3, 1.65, 2.55], [0, 4.1, 9.75], 'cold.dim'),
    cube([1.3, .7, .85], [0, 4, 11], 'cold.deep'),
    cube([6.8, 1.2, 5.0], [0, 2.25, .6], 'cold.body'),
    cube([4.9, 1.15, 3.6], [0, 2.55, 4.85], 'cold.body'),
    cube([2.4, 1.0, 3.4], [0, 3.4, 8.67], 'cold.body'),
    cube([3.35, .39, 1.7], [0, 3.7, 10.1], 'cold.deep'), // narrow mouth, not a grille
    cube([5.35, .7, 5.2], [0, 7.42, .5], 'cold.dim'),
    cube([4.0, .6, 2.9], [0, 7.15, -3.1], 'cold.dim'),
    // High swept dorsal fin; narrow tipped tail lobes split into a readable crescent.
    cube([2.15, 2.1, 5.1], [0, 8.6, -.35], 'cold.deep'),
    cube([1.62, 1.55, 3.65], [0, 10.3, -1.05], 'cold.dim'),
    cube([1.18, 1.12, 2.35], [0, 11.55, -1.7], 'cold.deep'),
    cube([.88, 1.47, 1.55], [0, 12.91, -2.4], 'cold.deep'),
    cube([.65, 1.30, .88], [0, 14.23, -2.72], 'cold.deep'),
    cube([.45, .68, .69], [0, 15.18, -3.08], 'cold.dim'),
    cube([2.15, 3.7, 1.25], [0, 4.8, -9.75], 'cold.deep', 'shark-tail'),
    cube([1.65, 2.35, 1.4], [0, 7.1, -10.25], 'cold.dim', 'shark-tail'),
    cube([1.25, 1.6, 1.25], [0, 8.6, -10.8], 'cold.deep', 'shark-tail'),
    cube([.85, 1.25, .95], [0, 9.75, -11.42], 'cold.deep', 'shark-tail'),
    cube([1.55, 1.55, 1.3], [0, 2.85, -10.2], 'cold.dim', 'shark-tail'),
    cube([1.1, 1.3, 1.1], [0, 1.8, -10.83], 'cold.deep', 'shark-tail'),
    cube([.74, .83, .91], [0, 1.0, -11.2], 'cold.deep', 'shark-tail'),
    ...([-1, 1] as const).flatMap(side => [
      cube([2.9, 1.15, 4.2], [side * 4.12, 3.4, 1.45], 'cold.dim', undefined, side * -.14),
      cube([2.5, 1.04, 3.3], [side * 6.42, 3.06, .4], 'cold.deep', undefined, side * -.14),
      cube([2.15, .81, 2.32], [side * 8.44, 2.72, -.85], 'cold.deep', undefined, side * -.15),
      cube([1.5, .61, 1.16], [side * 10, 2.45, -1.75], 'cold.deep', undefined, side * -.17),
      cube([.72, 1.1, 1.21], [side * 2.1, 5.22, 7.57], 'cold.deep', 'tell'),
      cube([.34, .35, .32], [side * 2.47, 5.46, 7.8], 'cold.white'),
    ]),
  ],
};

export interface SharkHost {
  /** Native seawater at a voxel or a point, not just any liquid byte. */
  wet(x: number, y: number, z: number): boolean;
  spawn(at: Point): Enemy;
  remove(e: Enemy): void;
  touch(e: Enemy): void;
  announce(e: Enemy): void;
  warn(e: Enemy): void;
  surge(e: Enemy): void;
  wake?(e: Enemy): void;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

/** Audited bounds of native water in local port coordinates. Model, orbit and pursuit all fit this pocket. */
export const SHARK_WATER = { u0: 35, u1: 45, w0: PORT_DIVE.mouth + 1, w1: PORT_DIVE.mouth + 10, d0: -3, d1: 0 } as const;

export class HarbourShark {
  private visitor: Enemy | null = null;
  private defeated = false;
  private phase: Phase = 'patrol';
  private left = 0;
  private seek = 0;
  private orbit = 0;
  private wakeLeft = 0;
  private stroke = 0;
  private aim: Point = { x: 0, y: 0, z: 0 };
  private readonly lair: Point;
  private readonly lane: { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number };
  private readonly caveSide: number;
  private readonly swimHome: Point[];

  constructor(vx: number, vz: number, surface: number, coastAxis: 1 | -1, private readonly host: SharkHost) {
    const { u0, u1, w0, w1, d0 } = SHARK_WATER;
    const a = vx + coastAxis * u0, b = vx + coastAxis * u1;
    this.lane = {
      x0: Math.min(a, b) + BODY_HALF + .02, x1: Math.max(a, b) + 1 - BODY_HALF - .02,
      z0: vz + w0 + BODY_HALF + .02, z1: vz + w1 + 1 - BODY_HALF - .02,
      y0: surface + d0 + .02, y1: surface - 1.52,
    };
    this.caveSide = vz + PORT_DIVE.mouth + .45;
    this.lair = { x: (this.lane.x0 + this.lane.x1) * .5 - coastAxis * .65, y: surface - 1.68, z: (this.lane.z0 + this.lane.z1) * .5 + .55 };
    this.swimHome = [this.patrol(0), this.patrol(Math.PI), this.lair, this.patrol(Math.PI / 2)];
  }

  clear() {
    if (this.visitor) this.host.remove(this.visitor);
    this.visitor = null;
    this.defeated = false;
    this.seek = this.orbit = this.left = this.wakeLeft = this.stroke = 0;
    this.phase = 'patrol';
  }

  private patrol(phase: number): Point {
    return { x: this.lair.x + 1.4 * Math.cos(phase), y: this.lair.y + .10 * Math.sin(phase * 2),
      z: this.lair.z + 1.47 * Math.sin(phase) };
  }

  private inLane(p: Point): boolean {
    const { x0, x1, z0, z1, y0, y1 } = this.lane;
    // The full body stays in the measured pocket. The cave throat and the shallower ray reefs are physically separate.
    return p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1 && p.y >= y0 && p.y <= y1;
  }

  private fits(p: Point, hw: number, h: number): boolean {
    return this.inLane(p) && !boxHits((x, y, z) => !this.host.wet(x, y, z), p.x, p.y, p.z, hw, h);
  }

  private clearLine(b: Point, dy: number, p: Point): boolean {
    const x = p.x - b.x, y = p.y - b.y - dy, z = p.z - b.z;
    const reach = Math.hypot(x, y, z);
    return reach < .0001 || !raycastVoxels((xx, yy, zz) => !this.host.wet(xx, yy, zz), b.x, b.y + dy, b.z, x, y, z, reach);
  }

  private move(e: Enemy, to: Point, speed: number, dt: number): boolean {
    const b = e.body, l = distance(b, to);
    if (l <= .05) return false;
    const scale = Math.min(l, dt * speed) / l;
    const dx = (to.x - b.x) * scale, dy = (to.y - b.y) * scale, dz = (to.z - b.z) * scale;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / .2));
    const startX = b.x, startZ = b.z;
    const blocked = (x: number, y: number, z: number) => !this.host.wet(x, y, z);
    let moved = false;
    for (let i = 0; i < steps; i++) {
      const q = { x: b.x + dx / steps, y: b.y + dy / steps, z: b.z + dz / steps };
      if (!this.inLane(q) || bodySweepHits(blocked, b, q.x, q.y, q.z)) break;
      Object.assign(b, q);
      moved = true;
    }
    if (moved) {
      b.vx = dx / dt; b.vy = dy / dt; b.vz = dz / dt;
      e.face = Math.atan2(dx, dz);
      const swim = Math.hypot(b.x - startX, b.z - startZ);
      this.stroke = (this.stroke + swim * 8) % (2 * Math.PI);
      e.swimTail = Math.sin(this.stroke) * Math.min(.38, swim / dt * .16);
      this.wakeLeft -= dt;
      if (this.wakeLeft <= 0 && b.y > this.lane.y1 - .6) { this.host.wake?.(e); this.wakeLeft = .22; }
    }
    return moved;
  }

  private recover(e: Enemy) {
    this.phase = 'recover';
    e.state = this.phase;
    this.left = SHAKEOUT;
    e.pulse = 0;
    e.body.vx = e.body.vy = e.body.vz = 0;
  }

  update(delta: number, p: Point, h: number, eye: number) {
    if (!(delta > 0)) return;
    const dt = Math.min(delta, .1), d = distance(p, this.lair);
    if (d > VISIT_RANGE) {
      if (this.visitor || this.defeated) this.clear();
      return;
    }
    let e = this.visitor;
    if (!e) {
      if (this.defeated || d > APPEAR_RANGE || (this.seek -= dt) > 0) return;
      this.seek = .6;
      const home = this.swimHome.find(q => distance(q, p) >= SAFE_SPAWN && this.fits(q, ...HARBOUR_SHARK.size));
      if (!home) return;
      e = this.visitor = this.host.spawn(home);
      e.face = Math.PI / 2;
      e.swimTail = 0;
      e.state = 'patrol';
      // First announced appearance: the player gets time to read the silhouette.
      this.recover(e);
      this.left = .7;
      this.host.announce(e);
      return;
    }
    if (!e.alive || e.hidden) {
      this.host.remove(e);
      this.visitor = null;
      this.defeated = true;
      return;
    }
    const b = e.body;
    if (!this.fits(b, b.hw, b.h)) {
      this.clear();
      this.seek = .8;
      return;
    }

    // Roomless actors do not tick these timers in the normal enemy pass.
    e.flash = Math.max(0, e.flash - dt);
    e.swimTail = (e.swimTail ?? 0) * Math.exp(-dt * 9);
    if (e.frozen > 0) {
      e.swimTail = 0;
      e.frozen = Math.max(0, e.frozen - dt);
      if (e.frozen === 0) e.thaw = FREEZE_CADENCE;
      this.recover(e);
      return;
    }
    e.thaw = Math.max(0, e.thaw - dt);
    b.vx = b.vy = b.vz = 0;
    const target = { x: p.x, y: p.y + Math.min(h * .5, .9), z: p.z };
    const close = distance(b, target), centre = b.h * .5;
    const sees = close < 7.0 && e.faction !== 'self'
      && this.host.wet(p.x, p.y + eye, p.z) && this.host.wet(target.x, target.y, target.z)
      && this.clearLine(b, centre, target);
    this.left -= dt;

    if (this.phase === 'windup') {
      e.pulse = .55 + .45 * (1 - Math.max(0, this.left) / SHARK_WINDUP);
      if (!sees || p.z < this.caveSide) { this.recover(e); return; }
      if (this.left <= 0) {
        this.phase = 'charge'; e.state = this.phase; this.left = .87;
        this.host.surge(e);
      }
      return;
    }
    if (this.phase === 'charge') {
      // The destination is locked in the warning frame; movement never leads or tracks the swimmer.
      const moved = this.move(e, this.aim, CHARGE_SPEED, dt);
      const mouth = { x: b.x + Math.sin(e.face ?? 0) * NOSE, y: b.y + centre, z: b.z + Math.cos(e.face ?? 0) * NOSE };
      if (sees && distance(mouth, target) < .88 && this.clearLine(b, centre, target)) {
        this.host.touch(e); this.recover(e);
      } else if (!moved || this.left <= 0 || distance(b, this.aim) < .14) this.recover(e);
      return;
    }

    this.orbit = (this.orbit + dt * Math.PI * 2 / SHARK_PATROL_SECONDS) % (2 * Math.PI);
    const patrol = this.patrol(this.orbit);
    if (this.phase === 'recover') {
      if (this.left > 0) { this.move(e, patrol, .85, dt); return; }
      this.phase = 'patrol'; e.state = this.phase;
    }
    // It guards the water it is facing, not a circle around the whole body. Watch it pass, then swim behind it.
    const hx = target.x - b.x, hz = target.z - b.z;
    const front = (hx * Math.sin(e.face ?? 0) + hz * Math.cos(e.face ?? 0)) / (Math.hypot(hx, hz) || 1);
    if (sees && front > .38 && close <= 5.8 && p.z >= this.caveSide) {
      this.phase = 'windup'; e.state = this.phase; this.left = SHARK_WINDUP;
      // Target the former player centre with the teeth, not the shark's feet; commit a visible direction.
      const x = target.x - b.x, z = target.z - b.z, scale = Math.hypot(x, z) || 1;
      const { x0, x1, z0, z1, y0, y1 } = this.lane;
      const ux = x / scale, uz = z / scale;
      const roomX = ux > 0 ? (x1 - b.x) / ux : ux < 0 ? (x0 - b.x) / ux : Infinity;
      const roomZ = uz > 0 ? (z1 - b.z) / uz : uz < 0 ? (z0 - b.z) / uz : Infinity;
      const lunge = Math.max(0, Math.min(scale - NOSE * .9, roomX, roomZ));
      this.aim = { x: b.x + ux * lunge, y: clamp(target.y - centre, y0, y1), z: b.z + uz * lunge };
      e.face = Math.atan2(x, z);
      e.pulse = .55;
      this.host.warn(e);
      return;
    }
    this.move(e, patrol, e.speed, dt);
  }
}
