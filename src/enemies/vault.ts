import { brake, foot, owned } from './choreography';
import type { Behaviour, Enemy } from './types';
import type { EnemyHost } from '../entities/enemies';
import { boxHits, moveBody, visitSweptFootprint } from '../physics/voxel-collide';
import { pal } from '../content/palette';

/** `spread` (0 when absent): each dash draws its distance from [reach, reach * (1 + spread)] on the enemy stream,
 *  instead of stopping just past its target. Its telegraph shows the drawn distance. */
type Plan = { reach: number; tell: number; speed: number; rest: number; spread?: number };
const plans: Record<'overheat' | 'snap-back' | 'square-punch', Plan> = {
  'overheat': { reach: 6.8, tell: 0.75, speed: 6.5, rest: 2.7 },
  'snap-back': { reach: 8, tell: 0.7, speed: 8.5, rest: 1.8 },
  'square-punch': { reach: 6, tell: 0.76, speed: 8, rest: 1.55, spread: 1 },
};
type Mode = keyof typeof plans;
export type Dash = {
  mode: Mode; x: number; z: number; dx: number; dz: number;
  floor: number; distance: number; elapsed: number; duration: number;
  lastX: number; lastZ: number; dust: number;
};

export function vault(mode: Mode, legacy: Behaviour): Behaviour {
  const { reach, tell, speed, rest, spread = 0 } = plans[mode];
  const pending = new WeakMap<Enemy, Dash>();
  return {
    name: mode,
    update(e, ctx) {
      if (e.faction !== 'projection') {
        pending.delete(e); e.dash = undefined; e.armed = true;
        legacy.update(e, ctx); return;
      }
      const t = ctx.target(e), b = e.body;
      e.armed = false;
      if (e.dash) { e.armed = true; return; }
      if (!t) { pending.delete(e); brake(e); e.pulse = 0; return; }
      e.timer -= ctx.dt;
      const d = pending.get(e);
      if (d) {
        brake(e); e.pulse = Math.min(1, 1 - e.timer / tell);
        if (e.timer > 0) return;
        pending.delete(e); e.timer = rest;
        if (!b.onGround || Math.hypot(b.x - d.x, b.z - d.z) > 0.25) return;
        e.dash = d; e.armed = true;
        ctx.cue(e, 'sweep'); return;
      }
      e.pulse = 0;
      const distance = ctx.dist(e, t);
      if (e.timer > 0) { brake(e); return; }
      if (distance < 0.05) { e.armed = true; return; }
      if (!b.onGround || distance > reach) {
        const [x, z] = ctx.toward(e, t); foot(e, ctx, x, z); return;
      }
      const dx = (t.x - b.x) / distance, dz = (t.z - b.z) / distance;
      const [x0, z0, x1, z1] = ctx.bounds(e);
      let length = spread ? reach * (1 + spread * ctx.draw()) : Math.min(distance + 0.55, reach);
      // The endpoint may lie after a gap, never over it. Only a breaker can end inside cover.
      for (; length >= 0.4; length -= 0.2) {
        const x = b.x + length * dx, z = b.z + length * dz;
        if (x < x0 + b.hw || z < z0 + b.hw || x > x1 + 1 - b.hw || z > z1 + 1 - b.hw) continue;
        if (ctx.safe(e, x, b.y + 0.03, z) || (mode === 'square-punch' && ctx.solid?.(Math.floor(x), Math.floor(b.y), Math.floor(z)))) break;
      }
      if (length < 0.4) { e.timer = 0.35; return; }
      pending.set(e, { mode, x: b.x, z: b.z, dx, dz, floor: b.y, distance: length, elapsed: 0,
        duration: Math.max(0.32, length / speed), lastX: b.x, lastZ: b.z, dust: 0 });
      brake(e); e.timer = tell;
      owned(e, ctx, { lead: tell, live: 0.12, damage: 0, warns: true,
        shape: { kind: 'line', x0: b.x, y: b.y, z0: b.z, x1: b.x + dx * length, z1: b.z + dz * length, width: b.hw } });
    }
  };
}

function oneFace(solid: EnemyHost['solid'], x: number, y: number, z: number) {
  return +solid(x - 1, y, z) + +solid(x + 1, y, z) + +solid(x, y - 1, z) +
    +solid(x, y + 1, z) + +solid(x, y, z - 1) + +solid(x, y, z + 1) === 1;
}

/** Sweep the same physical hull used for touch. Never tunnel, even on a diagonal or a slow frame. */
export function stepDash(e: Enemy, host: EnemyHost, dt: number) {
  const d = e.dash!, b = e.body, solid = host.solid;
  const interrupted = e.frozen > 0 || e.hold > 0 || e.fear > 0 || e.faction !== 'projection';
  const breaker = d.mode === 'square-punch';
  d.elapsed += dt;
  const u = Math.min(1, d.elapsed / d.duration);
  const reach = d.distance * (d.mode === 'overheat' ? u * (0.65 + 0.35 * u) : u);
  const x = d.x + reach * d.dx, z = d.z + reach * d.dz;
  const y = d.floor + (breaker ? 0 : 4 * u * (1 - u) * 1.22);
  if (!interrupted && dt > 0) {
    visitSweptFootprint(b, x, z, (i, k) => {
      for (let j = Math.floor(d.floor + 0.01); j < Math.ceil(d.floor + b.h - 0.001); j++) {
        if (solid(i, j, k) && (breaker || oneFace(solid, i, j, k))) host.smash(e, i, j, k, Number.MAX_SAFE_INTEGER, 1e6);
      }
      return false;
    });
    b.vx = (x - b.x) / dt; b.vy = (y - b.y) / dt; b.vz = (z - b.z) / dt;
    moveBody(solid, b, dt);
    d.dust -= dt;
    if (d.dust <= 0) {
      d.dust = 0.055;
      for (const sign of [-1, 1]) host.particles(b.x + sign * d.dz * b.hw, b.y + 0.45, b.z - sign * d.dx * b.hw,
        pal('cold.white'), 2, 1.1, 0.075);
    }
    const i = Math.floor(b.x), j = Math.floor(d.floor + 0.01), k = Math.floor(b.z);
    if (solid(i, j - 1, k) && !host.hazard(e, i, j, k) && !boxHits(solid, b.x, d.floor, b.z, b.hw, b.h)) {
      d.lastX = b.x; d.lastZ = b.z;
    }
    if (u < 1 && Math.hypot(b.x - x, b.z - z) < 0.01) return;
  }
  b.x = d.lastX; b.y = d.floor; b.z = d.lastZ; b.vy = 0; b.onGround = true;
  if (d.mode === 'snap-back' && u < 1) e.timer += 0.65;
  brake(e); e.dash = undefined; e.pulse = 0;
  if (interrupted) e.armed = false;
}
