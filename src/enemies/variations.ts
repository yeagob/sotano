import { brake, clearLine, field, foot, lane, owned } from './choreography';
import { birthHp, type Behaviour, type Enemy, type TargetView } from './types';

type Point = Pick<TargetView, 'x' | 'y' | 'z'>;

export function routine(legacy: Behaviour): Behaviour {
  const routes = new WeakMap<Enemy, { i: number; left: number; phase: 'walk' | 'tell' | 'run'; dx: number; dz: number }>();
  return {
    name: 'rectangular-routine',
    update(e, ctx) {
      if (e.faction !== 'projection') { routes.delete(e); legacy.update(e, ctx); return; }
      const b = e.body, t = ctx.target(e);
      let r = routes.get(e);
      if (!r) {
        const [x0, z0, x1, z1] = ctx.bounds(e);
        const west = b.x < (x0 + x1 + 1) / 2, north = b.z < (z0 + z1 + 1) / 2;
        r = { i: west ? (north ? 0 : 3) : (north ? 1 : 2), left: 0, phase: 'walk', dx: 0, dz: 0 };
        routes.set(e, r);
      }
      if (!b.onGround) return;
      r.left -= ctx.dt;
      // The tell is a rolling start along the same fixed bearing, never a stationary wind-up.
      if (r.phase === 'tell') {
        e.pulse = 1 - r.left / 0.62;
        if (r.left > 0 && foot(e, ctx, r.dx, r.dz, 0.55)) return;
        r.phase = 'run'; r.left = 0.83;
      }
      if (r.phase === 'run') {
        e.armed = true;
        if (r.left > 0 && foot(e, ctx, r.dx, r.dz, 4.2 / Math.max(0.1, e.spec.speed))) return;
        r.phase = 'walk'; r.left = 0.65; r.i = (r.i + 1) % 4;
      }
      e.armed = false; e.pulse = 0.12;
      const [x0, z0, x1, z1] = ctx.bounds(e);
      // Turn on this tick, even if a corner is blocked. Use a short local sidestep in tight rooms.
      for (let i = 0; i < 4; i++, r.i = (r.i + 1) % 4) {
        const ax = r.i === 0 || r.i === 3 ? x0 + 1.5 : x1 - 0.5;
        const az = r.i === 0 || r.i === 1 ? z0 + 1.5 : z1 - 0.5;
        const d = Math.hypot(ax - b.x, az - b.z);
        if (d < 0.6) continue;
        r.dx = (ax - b.x) / d; r.dz = (az - b.z) / d;
        if (!foot(e, ctx, r.dx, r.dz, 1.45)) continue;
        if (!t || r.left > 0) return;
        const along = (t.x - b.x) * r.dx + (t.z - b.z) * r.dz;
        const across = Math.abs((t.z - b.z) * r.dx - (t.x - b.x) * r.dz);
        if (along > 0 && along < Math.min(3.8, d) && across < 1.1) {
          r.phase = 'tell'; r.left = 0.62;
          lane(e, ctx, { x: ax, y: b.y, z: az }, r.left, Math.min(3.8, d), 0);
        }
        return;
      }
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        if (foot(e, ctx, Math.cos(a), Math.sin(a))) return;
      }
    },
  };
}

export function twoCrates(legacy: Behaviour): Behaviour {
  const plans = new WeakMap<Enemy, { t: Point; timer: number; second: boolean }>();
  return {
    name: 'two-crates',
    update(e, ctx) {
      if (e.faction !== 'projection') { plans.delete(e); legacy.update(e, ctx); return; }
      const t = ctx.target(e), b = e.body;
      if (!t) { plans.delete(e); e.clock = 0; e.wishX = e.wishZ = e.pulse = 0; return; }
      let p = plans.get(e);
      e.timer -= ctx.dt;
      if (e.timer <= 0) { ctx.gather?.(e); e.timer = 1.65; }
      if (!p) {
        e.clock += ctx.dt;
        const [x, z] = ctx.toward(e, t);
        foot(e, ctx, x, z, 0.74);
        if (e.clock < 2.65 || ctx.dist(e, t) > 9 || !clearLine(ctx, b, t)) return;
        p = { t, timer: 0.76, second: false }; plans.set(e, p);
        ctx.cue(e, 'windup');
      }
      p.timer -= ctx.dt; brake(e);
      e.pulse = Math.min(1, 1 - p.timer / 0.76);
      if (p.timer > 0) return;
      if (clearLine(ctx, b, p.t)) ctx.shootAt(e, p.t.x, p.t.y + (p.second ? 0.25 : 1.3), p.t.z);
      if (p.second) { plans.delete(e); e.clock = 0; e.pulse = 0; return; }
      const vx = t.vx ?? 0, vz = t.vz ?? 0, factor = Math.min(0.33, 1.2 / Math.max(0.001, Math.hypot(vx, vz)));
      p.second = true; p.timer = 0.56; p.t = { x: t.x + vx * factor, y: t.y, z: t.z + vz * factor };
      ctx.cue(e, 'windup');
    },
  };
}

export function rewinds(legacy: Behaviour): Behaviour {
  const guesses = new WeakMap<Enemy, { old: Point; time: number; seq: number; marked: boolean }>();
  return {
    name: 'counterfactual-replay',
    update(e, ctx) {
      if (e.faction !== 'projection') { guesses.delete(e); legacy.update(e, ctx); return; }
      const t = ctx.target(e), b = e.body;
      // Let the existing body/voxel handling set its phase or hover, not its old moving-target lob.
      e.clock = 0;
      legacy.update(e, ctx);
      if (!t) { guesses.delete(e); return; }
      let g = guesses.get(e);
      if (!g) { g = { old: t, time: 1.8, seq: 0, marked: false }; guesses.set(e, g); }
      g.time -= ctx.dt;
      if (g.marked) { brake(e); e.pulse = Math.max(0, 1 - g.time / 0.93); }
      if (g.time > 0) return;
      if (g.marked) { g.marked = false; g.time = 1.8; g.old = t; g.seq++; return; }
      // Rotate alternate answers: the place you were and a bounded prediction of where you will go.
      const spot = g.seq % 2 ? { x: t.x + Math.max(-1, Math.min(1, (t.vx ?? 0) * 0.25)),
        y: t.y, z: t.z + Math.max(-1, Math.min(1, (t.vz ?? 0) * 0.25)) } : g.old;
      if (Math.hypot(spot.x - b.x, spot.z - b.z) > 8 || !clearLine(ctx, b, spot)
        || !ctx.safe(e, spot.x, Math.floor(spot.y + 0.08), spot.z)) {
        g.time = 0.35; g.old = t; return;
      }
      g.time = 0.93; g.marked = true;
      owned(e, ctx, { lead: g.time, live: 0.18, damage: 4, screened: true,
        shape: { kind: 'ring', x: spot.x, y: Math.floor(spot.y + 0.08), z: spot.z, r: 0.28, grow: 1.4, width: 0.62, height: 1.25 } });
    },
  };
}

export function grudgeTrail(legacy: Behaviour): Behaviour {
  const trails = new WeakMap<Enemy, Point>();
  return {
    name: 'grudge-trail',
    update(e, ctx) {
      if (e.faction !== 'projection') { trails.delete(e); legacy.update(e, ctx); return; }
      const t = ctx.target(e), b = e.body;
      e.clock += ctx.dt; e.timer -= ctx.dt;
      if (!t) { e.wishX = e.wishZ = e.pulse = 0; return; }
      const [x, z] = ctx.toward(e, t);
      foot(e, ctx, x - z * 0.18, z + x * 0.18);
      const at = trails.get(e);
      if (b.onGround && e.timer <= 0 && (!at || Math.hypot(at.x - b.x, at.z - b.z) >= 1.65)) {
        trails.set(e, { x: b.x, y: b.y, z: b.z }); e.timer = 1.25;
        field(e, ctx, b.x, b.z, 0.36, 0.84, 'slow', 2.8);
      }
      const limit = birthHp(e.spec) * 2;
      if (e.clock >= 2.3 && e.maxHp < limit) {
        e.pulse = Math.min(1, (e.clock - 2.3) / 0.7);
        brake(e);
        if (e.clock >= 3) {
          const grown = Math.min(limit, e.maxHp * 1.2);
          e.hp *= grown / e.maxHp; e.maxHp = grown; e.clock = 0;
        }
      } else e.pulse = 0.1;
    },
  };
}

export function againAndAgain(legacy: Behaviour): Behaviour {
  type Memory = { angle: number; left: number; origin?: Point; mark?: Point };
  const tracks = new WeakMap<Enemy, Memory>();
  return {
    name: 'repeat-the-line',
    update(e, ctx) {
      const b = e.body, cave = e.tags.has('ego-projection');
      if (!cave && e.flyY < 0) e.flyY = b.y + 0.18;
      if (e.faction !== 'projection') { tracks.delete(e); legacy.update(e, ctx); return; }
      const t = ctx.target(e);
      e.ghost = !cave;
      if (!t) { tracks.delete(e); e.wishX = e.wishZ = e.pulse = 0; return; }
      let m = tracks.get(e);
      if (!m) {
        m = { angle: Math.atan2(b.z - t.z, b.x - t.x), left: 1.4 };
        tracks.set(e, m);
      }
      if (e.ghost) {
        m.angle += ctx.dt * 0.84;
        const [x0, z0, x1, z1] = ctx.bounds(e);
        const x = Math.max(x0 + b.hw, Math.min(x1 + 1 - b.hw, t.x + 2.6 * Math.cos(m.angle)));
        const z = Math.max(z0 + b.hw, Math.min(z1 + 1 - b.hw, t.z + 2.6 * Math.sin(m.angle)));
        const gain = Math.min(4, 3.8 / Math.max(0.01, Math.hypot(x - b.x, z - b.z)));
        e.wishX = (x - b.x) * gain; e.wishZ = (z - b.z) * gain;
        e.flyY = t.y + 1.05 + 0.3 * Math.sin(2 * m.angle);
      } else {
        const [x, z] = ctx.toward(e, t); foot(e, ctx, x, z);
      }
      m.left -= ctx.dt;
      e.pulse = m.mark ? 0.35 : 0.12;
      if (m.left > 0) return;
      // Leave the echo in space, not on the moving body: both strikes trace the same lane.
      const spot = m.mark ?? t, origin = m.origin ?? b;
      const d = Math.hypot(spot.x - origin.x, spot.z - origin.z);
      if (d < 0.05 || d > 10 || !clearLine(ctx, origin, spot)) {
        m.mark = m.origin = undefined; m.left = 0.75; return;
      }
      e.pulse = 0.83;
      owned(e, ctx, { lead: 0.9, live: 0.32, damage: 6, shape: {
        kind: 'line', x0: origin.x, y: origin.y, z0: origin.z, width: 0.41, clip: true,
        x1: origin.x + (spot.x - origin.x) * 9.5 / d, z1: origin.z + (spot.z - origin.z) * 9.5 / d,
      } });
      if (m.mark) { m.mark = m.origin = undefined; m.left = 2.3; }
      else { m.origin = { x: b.x, y: b.y, z: b.z }; m.mark = t; m.left = 1.45; }
    },
  };
}

export function ceilingDrip(legacy: Behaviour): Behaviour {
  const stage = new WeakMap<Enemy, { left: number; side: number }>();
  return {
    name: 'ceiling-drip',
    update(e, ctx) {
      if (e.faction !== 'projection') {
        if (stage.delete(e)) { e.hover = -1; e.flyY = -1; }
        legacy.update(e, ctx); return;
      }
      const b = e.body, t = ctx.target(e);
      if (!t) { e.wishX = e.wishZ = e.pulse = 0; return; }
      let m = stage.get(e);
      if (!m) { m = { left: 1.28, side: e.id % 2 ? 1 : -1 }; stage.set(e, m); }
      // Follow the existing flyer's floor/ceiling clamps, not a bespoke vertical teleport.
      e.hover = 3.4; m.left -= ctx.dt; e.wishX = e.wishZ = 0;
      if (m.left > 0) {
        if (m.left > 0.93) {
          const [x, z] = ctx.toward(e, t);
          e.wishX = -z * m.side * 0.72; e.wishZ = x * m.side * 0.72;
        }
        e.pulse = m.left > 0.6 && m.left <= 1.45 ? 0.48 : 0.16;
        return;
      }
      const y = Math.floor(t.y + 0.09);
      if (ctx.dist(e, t) > 8 || !ctx.safe(e, t.x, y, t.z) ||
        !clearLine(ctx, { x: b.x, y: b.y - 0.42, z: b.z }, { x: t.x, y, z: t.z }, 0.45)) {
        m.left = 0.38;
        return;
      }
      m.left = 2.46; m.side *= -1;
      brake(e); ctx.cue(e, 'windup');
      // A fixed centre and three staggered splashes, leaving open lanes between marks.
      for (let i = 0; i < 4; i++) {
        const a = (i - 1) * Math.PI * 2 / 3 + m.side * 0.52;
        const x = t.x + (i ? 1.85 * Math.cos(a) : 0), z = t.z + (i ? 1.85 * Math.sin(a) : 0);
        if (i && (!ctx.safe(e, x, y, z) || !clearLine(ctx, b, { x, y, z }, 0.15))) continue;
        owned(e, ctx, { lead: 0.82 + 0.16 * i, live: 0.15, damage: 4, screened: true,
          shape: { kind: 'ring', x, y, z, r: 0.33, width: 0.48, grow: 1.8, height: 1.15,
            dropFrom: Math.max(y + 1, b.y) } });
      }
    },
  };
}
