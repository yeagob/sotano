import { raycastVoxels } from '../physics/raycast';
import type { Behaviour, Enemy, EnemyCtx, TargetView } from './types';
import type { Strike } from './attacks';

type Read = Pick<TargetView, 'x' | 'y' | 'z'>;
type Frame = { t: Read; seq: number; left: number; side: number };
type Step = { phase: 'walk' | 'tell' | 'rest'; left: number; seq: number; mark?: Read };
type Motion = 'stand' | 'orbit' | 'approach' | 'retreat' | 'anchor' | 'cross';
type Phrase = {
  reach: number;
  tell: number;
  recover: number;
  move: Motion;
  action(e: Enemy, ctx: EnemyCtx, f: Frame, lead: number): void;
  queued?: boolean;
  afterTell?(e: Enemy, ctx: EnemyCtx, f: Frame): void;
  keepsClock?: boolean;
  tellShape?: 'double' | 'steady';
  airtime?: number;
};

export function clearLine(ctx: EnemyCtx, a: Read, b: Read, offset = 0.6) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
  return !ctx.solid || !raycastVoxels(ctx.solid, a.x, a.y + offset, a.z, x, y, z, Math.hypot(x, y, z));
}

export function brake(e: Enemy) {
  e.wishX = e.wishZ = e.body.vx = e.body.vz = 0;
}

export function foot(e: Enemy, ctx: EnemyCtx, dx: number, dz: number, scale = 1) {
  const b = e.body;
  if (b.onGround && ctx.safe(e, b.x + dx * (b.hw + 0.4), b.y + 0.03, b.z + dz * (b.hw + 0.4))) {
    e.wishX = dx * scale; e.wishZ = dz * scale; return true;
  }
  e.wishX = e.wishZ = 0;
  return false;
}

/** Runtime-only state; old, converted and companion actors still use their original behaviour.
 * queue a strike on tell entry if its own warning draws the geography, otherwise act at the beat.
 * No global route searches, no new renderer, no scan of unrelated rooms.
 */
export function phrase(name: string, legacy: Behaviour, p: Phrase): Behaviour {
  const steps = new WeakMap<Enemy, Step>();
  return {
    name,
    update(e, ctx) {
      if (e.faction !== 'projection') {
        if (steps.delete(e)) { e.armed = true; e.pulse = 0; if (p.airtime !== undefined) e.hover = -1; }
        legacy.update(e, ctx);
        return;
      }
      let s = steps.get(e);
      if (!s) {
        s = { phase: 'walk', left: 0.8 + (e.id % 3) * 0.18, seq: 0 };
        steps.set(e, s);
      }
      const t = ctx.target(e), b = e.body;
      if (p.airtime !== undefined) e.hover = p.airtime;
      e.armed = false;
      if (p.keepsClock) e.clock += ctx.dt;
      s.left -= ctx.dt;
      if (!t) {
        e.pulse = e.wishX = e.wishZ = 0;
        s.mark = undefined; s.phase = 'walk'; s.left = 0.5;
        return;
      }
      const d = ctx.dist(e, t);
      const side = (s.seq + e.id) % 2 ? 1 : -1;
      if (s.phase === 'rest') {
        e.wishX = e.wishZ = 0; e.pulse = 0.08;
        if (s.left <= 0) { s.phase = 'walk'; s.left = 0.24; }
        return;
      }
      if (s.phase === 'tell') {
        const f = { t: s.mark!, seq: s.seq, side, left: s.left };
        // Stationary during the tell; never update the target once a mark has appeared.
        e.wishX = e.wishZ = 0;
        const progress = 1 - s.left / p.tell;
        e.pulse = p.tellShape === 'double' ? 0.25 + 0.75 * Math.abs(Math.sin(progress * Math.PI * 2)) : Math.min(1, progress);
        if (s.left <= 0) {
          if (!p.queued) p.action(e, ctx, f, 0);
          p.afterTell?.(e, ctx, f);
          s.phase = 'rest'; s.left = p.recover; s.seq++; s.mark = undefined;
        }
        return;
      }
      if (s.left <= 0 && d <= p.reach && Math.abs(t.y - b.y) < 2.4) {
        s.left = 0.23; // no voxel probe every frame when a wall blocks line of sight
        if (clearLine(ctx, b, t)) {
          brake(e);
          s.phase = 'tell'; s.left = p.tell; s.mark = t;
          if (p.queued) p.action(e, ctx, { t, seq: s.seq, side, left: s.left }, p.tell);
          return;
        }
      }
      if (p.move === 'stand') { e.wishX = e.wishZ = 0; return; }
      const [x, z] = ctx.toward(e, t);
      let dx = x, dz = z, pace = 1;
      if (p.move === 'anchor') {
        const [cx, cz] = ctx.centre(e);
        const tx = cx - b.x, tz = cz - b.z, len = Math.hypot(tx, tz);
        dx = len > 0.45 ? tx / len : 0; dz = len > 0.45 ? tz / len : 0; pace = 0.62;
      } else if (p.move === 'retreat' || (p.move === 'orbit' && d < 3.2)) {
        dx = -x; dz = -z; pace = 0.88;
      } else if (p.move === 'orbit' && d < p.reach * 0.9) {
        dx = -z * side; dz = x * side; pace = 0.66;
      } else if (p.move === 'cross') {
        dx = x * 0.45 - z * side * 0.9; dz = z * 0.45 + x * side * 0.9; pace = 0.78;
      }
      if (p.airtime !== undefined) { e.wishX = dx * pace; e.wishZ = dz * pace; }
      else if (!foot(e, ctx, dx, dz, pace) && p.move === 'orbit') foot(e, ctx, -dx, -dz, pace);
      // Ordinary contact-only creatures keep their historical damage in recovery or movement.
      if (p.move === 'approach') e.armed = true;
    },
  };
}

/** A pulse or lane belongs to its source, even if it is later befriended. */
export function owned(e: Enemy, ctx: EnemyCtx, s: Strike) {
  ctx.strike(e, { ...s, sourceBound: true });
}

export function ring(e: Enemy, ctx: EnemyCtx, x: number, z: number, lead: number,
  r: number, grow: number, damage: number, live: number, height = 0.95) {
  owned(e, ctx, { lead, live, damage, shape: { kind: 'ring', x, y: e.body.y, z, r, grow, width: 0.42, height }, screened: true });
}

export function field(e: Enemy, ctx: EnemyCtx, x: number, z: number, lead: number,
  r: number, effect: 'slow' | 'mute' | 'sting' | 'hold', live: number, damage = 0, linger = 0.4) {
  owned(e, ctx, { lead, live, damage, shape: { kind: 'field', x, y: e.body.y, z, r, effect, linger }, screened: true });
}

export function lane(e: Enemy, ctx: EnemyCtx, t: Read, lead: number, length: number, damage: number,
  width = 0.26, live = 0.16, height = 0) {
  const b = e.body, x = t.x - b.x, z = t.z - b.z, d = Math.hypot(x, z);
  if (d < 0.05) return;
  owned(e, ctx, { lead, live, damage, warns: damage === 0,
    shape: { kind: 'line', x0: b.x, y: b.y + height, z0: b.z, x1: b.x + x / d * length,
      z1: b.z + z / d * length, width, clip: true } });
}

/** Only a hostile planted fuse is canceled on conversion. Allied Panic can still
 * use its original fuse against a hostile actor. The relay uses the same warning. */
export const plantedFuses = new WeakSet<Enemy>();
export function plantFuse(e: Enemy, ctx: EnemyCtx, time: number, radius: number) {
  const b = e.body;
  plantedFuses.add(e);
  brake(e); ctx.cue(e, 'windup');
  owned(e, ctx, { lead: time, live: 0, damage: 0, warns: true,
    shape: { kind: 'ring', x: b.x, y: b.y, z: b.z, r: radius, width: 0.3, height: 1.8, grow: 0 } });
}
