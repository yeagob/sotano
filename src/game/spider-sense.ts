import { boxHits, horizontalSweepHits, type Body } from '../physics/voxel-collide';

export const SPIDER_WINDOW = 1.25;
export const SPIDER_SCALE = 0.25;

export class SpiderCooldown {
  private readyAt = -Infinity;
  ready(now: number): boolean { return now >= this.readyAt; }
  start(now: number): void { this.readyAt = now + 3000; }
}

export interface ThreatShot {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  gravity: number; r?: number;
}
type Solid = (x: number, y: number, z: number) => boolean;
const at = (p: ThreatShot, t: number) => ({
  x: p.x + p.vx * t, y: p.y + p.vy * t - p.gravity * t * t / 2, z: p.z + p.vz * t,
});

/** A predicted projectile-box hit, not a directional cone. Respect the projectile's radius and intervening voxels. */
export function impactTime(p: ThreatShot, b: Body, solid: Solid, horizon = .7): number | undefined {
  let a = 0, z = horizon;
  const r = b.hw + (p.r ?? .12);
  for (const [pos, speed, centre] of [[p.x, p.vx, b.x], [p.z, p.vz, b.z]]) {
    if (Math.abs(speed) < 1e-8) { if (Math.abs(pos - centre) >= r) return; continue; }
    const t0 = (centre - r - pos) / speed, t1 = (centre + r - pos) / speed;
    a = Math.max(a, Math.min(t0, t1)); z = Math.min(z, Math.max(t0, t1));
    if (a >= z) return;
  }
  const cuts = [a, z];
  for (const y of [b.y, b.y + b.h]) {
    const d = p.vy * p.vy + 2 * p.gravity * (p.y - y);
    const roots = p.gravity === 0 ? (p.vy === 0 ? [] : [(y - p.y) / p.vy])
      : d < 0 ? [] : [(p.vy - Math.sqrt(d)) / p.gravity, (p.vy + Math.sqrt(d)) / p.gravity];
    cuts.push(...roots.filter(t => t > a && t < z));
  }
  cuts.sort((x, y) => x - y);
  for (let i = 1; i < cuts.length; i++) {
    const mid = at(p, (cuts[i - 1] + cuts[i]) / 2);
    if (mid.y <= b.y || mid.y >= b.y + b.h) continue;
    const t = cuts[i - 1];
    // .08 blocks per step caps gaps below projectile simulation and ordinary voxel dimensions.
    const n = Math.max(1, Math.ceil(t * (Math.hypot(p.vx, p.vy, p.vz) + p.gravity * t) / .08));
    for (let j = 0; j <= n; j++) {
      const q = at(p, t * j / n);
      if (solid(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z))) return;
    }
    return t;
  }
}

export function lateralSign(x: number): -1 | 0 | 1 { return x < -.45 ? -1 : x > .45 ? 1 : 0; }

/** Find the smallest safe step, never phase through a wall (and never dash for the player). */
export function dodgeStep(b: Body, p: ThreatShot, dx: number, dz: number, solid: Solid) {
  for (const distance of [.55, .72, .9, 1.08, 1.25]) {
    const dest = { ...b, x: b.x + dx * distance, z: b.z + dz * distance };
    if (horizontalSweepHits(solid, b, dest.x, b.y, dest.z)) {
      // Only a supported one-block step, with clearance while rising and along the raised sweep.
      const rise = b.y + 1;
      if (boxHits(solid, b.x, rise, b.z, b.hw, b.h) ||
          horizontalSweepHits(solid, b, dest.x, rise, dest.z)) return;
      if (!boxHits(solid, dest.x, rise - .03, dest.z, b.hw, .03)) continue;
      dest.y = rise;
    }
    if (impactTime(p, dest, solid) === undefined) return { x: dest.x, y: dest.y, z: dest.z };
  }
}

/** Camera-space direction → edge position. A source directly behind maps to the bottom. */
export function spiderSenseEdge(x: number, y: number, depth: number) {
  const horizontal = x;
  const vertical = depth < 0 ? Math.min(-0.2, y) : y;
  const scale = Math.max(Math.abs(horizontal), Math.abs(vertical));
  return scale < 0.001 ? { x: 50, y: 100 } : {
    x: 50 + horizontal * 50 / scale,
    y: 50 - vertical * 50 / scale,
  };
}
