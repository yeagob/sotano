import type { Enemy, EnemyCtx, EnemyDef, TargetView } from '../enemies/types';
import type { EgoSteer } from './native-steering';

export const EGO_SIGHT = 32;
const LEAD_CAP = 6;
const LEAD_SHARE = 0.75;
const LOB_SPEED = 9;
const IDLE_PULSE = 0.32;
const INTERCEPT_SECONDS = 1.6;

interface Hunt { readonly pace: number; readonly engage: number }

export const EGO_HUNTS: Readonly<Record<string, Hunt>> = {
  doubt: { pace: 4.1, engage: 4.2 },
  rumination: { pace: 3.4, engage: 2.5 },
  gloom: { pace: 3.3, engage: 5.5 },
  'second-guessing': { pace: 4.2, engage: 3.9 },
  paralysis: { pace: 2.8, engage: 2.2 },
  undertow: { pace: 3.4, engage: 5 },
  critic: { pace: 3.1, engage: 8 },
  tribunal: { pace: 2.4, engage: 7.5 },
  comparison: { pace: 2.9, engage: 6 },
  backlog: { pace: 2.6, engage: 7.5 },
  reactivity: { pace: 3.8, engage: 5 },
  panic: { pace: 4.4, engage: 2 },
  impulse: { pace: 3.9, engage: 5 },
  dread: { pace: 2.8, engage: 4 },
};

const horizon = (t: TargetView) => {
  const vx = t.vx ?? 0, vz = t.vz ?? 0, speed = Math.hypot(vx, vz);
  const k = LEAD_SHARE * (speed > LEAD_CAP ? LEAD_CAP / speed : 1);
  return { vx: vx * k, vz: vz * k };
};

export function ledShot(ctx: EnemyCtx): Pick<EnemyCtx, 'shootAt' | 'bolt'> {
  return {
    shootAt(e, x, y, z) {
      const t = ctx.target(e);
      if (!t) { ctx.shootAt(e, x, y, z); return; }
      const { vx, vz } = horizon(t);
      const air = Math.max(0.5, Math.hypot(x - e.body.x, z - e.body.z) / LOB_SPEED);
      ctx.shootAt(e, x + vx * air, y, z + vz * air);
    },
    bolt(e, dx, dy, dz, speed, damage, radius) {
      const t = ctx.target(e);
      if (!t) { ctx.bolt(e, dx, dy, dz, speed, damage, radius); return; }
      const { vx, vz } = horizon(t);
      const d = ctx.dist(e, t), air = d / Math.max(0.1, speed), flat = Math.hypot(dx, dz);
      const x = t.x + vx * air - e.body.x, z = t.z + vz * air - e.body.z, l = Math.hypot(x, z);
      if (l < 0.1) { ctx.bolt(e, dx, dy, dz, speed, damage, radius); return; }
      ctx.bolt(e, x / l * flat, dy, z / l * flat, speed, damage, radius);
    },
  };
}

export function hunting(def: EnemyDef, steer?: EgoSteer): EnemyDef {
  const hunt = EGO_HUNTS[def.id];
  if (!hunt) return def;
  const led = new WeakMap<EnemyCtx, EnemyCtx>();
  const aimed = (ctx: EnemyCtx) => {
    let c = led.get(ctx);
    if (!c) { c = { ...ctx, ...ledShot(ctx) }; led.set(ctx, c); }
    return c;
  };
  const speed = Math.max(def.speed, 1.1);
  return { ...def, speed, behaviour: {
    ...def.behaviour,
    update(e: Enemy, ctx: EnemyCtx) {
      if (e.faction !== 'projection') { def.behaviour.update(e, ctx); return; }
      e.tags.add('ego-projection');
      const t = ctx.target(e);
      const d = t ? ctx.dist(e, t) : Infinity;
      if (e.state === 'move' && d > EGO_SIGHT) { e.wishX = e.wishZ = e.pulse = 0; return; }
      def.behaviour.update(e, aimed(ctx));
      if (!t || e.state !== 'move' || e.pulse > IDLE_PULSE || d <= hunt.engage) return;
      const { vx, vz } = horizon(t);
      const ahead = Math.min(INTERCEPT_SECONDS, d / (hunt.pace + Math.hypot(vx, vz)));
      const meet = { ...t, x: t.x + vx * ahead, z: t.z + vz * ahead };
      const [x, z] = steer?.(e, meet) ?? ctx.toward(e, meet);
      const k = hunt.pace / Math.max(0.1, e.speed);
      e.wishX = x * k; e.wishZ = z * k;
    },
  } };
}
