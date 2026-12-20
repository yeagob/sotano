export const CRYSTAL_EVERY = 3;
export const CRYSTAL_RANGE = 4;
export const CRYSTAL_FREEZE = 3;
export const CRYSTAL_SPEED = 8;
export const CRYSTAL_TRAVEL = 6;
export const CRYSTAL_COUNT = 3;

const ORBIT_R = 1.2;
const ORBIT_SPEED = 1.85;
const CRYSTAL_SKIN = 0.095;

export interface CrystalPoint { x: number; y: number; z: number }
export interface CrystalTarget extends CrystalPoint { id: number; hw: number; h: number }
export interface CrystalPose extends CrystalPoint { orbiting: boolean }
export interface CrystalFlight {
  readonly index: number;
  readonly target: number;
  at: CrystalPoint;
  distance: number;
}
type Blocked = (from: CrystalPoint, to: CrystalPoint) => boolean;

const gap = (p: CrystalPoint, q: CrystalPoint) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);

/** Three visible orbit slots, at most one flying. A launched crystal follows its one target and checks terrain on
 * each swept segment. Freeze occurs at the target box, never on passing the proximity/control check. */
export class FreezeCrystals {
  private scope: object | null = null;
  private clock = 0;
  private angle = 0;
  private cursor = 0;
  private on = false;
  flight: CrystalFlight | null = null;

  reset(): void {
    this.scope = null;
    this.clock = this.angle = this.cursor = 0;
    this.on = false;
    this.flight = null;
  }

  update(dt: number, on: boolean, scope: object, from: CrystalPoint, targets: readonly CrystalTarget[],
    blocked: Blocked, freeze: (id: number) => void): CrystalPoint | null {
    if (!on) { if (this.on) this.reset(); return null; }
    if (this.scope !== scope) { this.reset(); this.scope = scope; }
    this.on = true;
    const step = Math.max(0, dt);
    this.clock = Math.min(CRYSTAL_EVERY, this.clock + step);
    this.angle = (this.angle + step * ORBIT_SPEED) % (2 * Math.PI);
    if (this.flight) this.advance(this.flight, step, targets, blocked, freeze);
    if (this.flight || this.clock < CRYSTAL_EVERY) return null;
    const index = this.cursor;
    const start = this.onOrbit(from, index);
    let nearest: CrystalTarget | undefined, nearestDistance = Infinity;
    for (const t of targets) {
      const d = gap(t, from);
      if (d > CRYSTAL_RANGE || d >= nearestDistance || blocked(start, t)) continue;
      nearest = t;
      nearestDistance = d;
    }
    if (!nearest) return null;
    this.cursor = (index + 1) % CRYSTAL_COUNT;
    this.clock = 0;
    this.flight = { index, target: nearest.id, at: start, distance: 0 };
    return start;
  }

  poses(from: CrystalPoint): CrystalPose[] {
    if (!this.on) return [];
    return Array.from({ length: CRYSTAL_COUNT }, (_, i) =>
      i === this.flight?.index ? { ...this.flight.at, orbiting: false } : { ...this.onOrbit(from, i), orbiting: true });
  }

  private onOrbit(p: CrystalPoint, index: number): CrystalPoint {
    const a = this.angle + index * 2 * Math.PI / CRYSTAL_COUNT;
    return { x: p.x + Math.cos(a) * ORBIT_R, y: p.y + Math.sin(a * 2) * 0.12, z: p.z + Math.sin(a) * ORBIT_R };
  }

  private advance(flight: CrystalFlight, dt: number, targets: readonly CrystalTarget[], blocked: Blocked,
    freeze: (id: number) => void) {
    const target = targets.find(t => t.id === flight.target);
    if (!target) { this.flight = null; return; }
    const p = flight.at, len = gap(p, target);
    if (!len) { this.flight = null; if (!blocked(p, p)) freeze(target.id); return; }
    const nx = (target.x - p.x) / len, ny = (target.y - p.y) / len, nz = (target.z - p.z) / len;
    const hit = Math.max(0, len - Math.min(
      (target.hw + CRYSTAL_SKIN) / Math.abs(nx), (target.h * 0.5 + CRYSTAL_SKIN) / Math.abs(ny),
      (target.hw + CRYSTAL_SKIN) / Math.abs(nz)));
    const step = Math.min(CRYSTAL_SPEED * dt, CRYSTAL_TRAVEL - flight.distance, hit);
    const next = { x: p.x + nx * step, y: p.y + ny * step, z: p.z + nz * step };
    if (blocked(p, next)) { this.flight = null; return; }
    flight.at = next;
    flight.distance += step;
    if (step === hit) { this.flight = null; freeze(target.id); }
    else if (flight.distance >= CRYSTAL_TRAVEL) this.flight = null;
  }
}
