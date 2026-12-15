import { brake, clearLine, foot, lane, plantFuse } from './choreography';
import type { Behaviour, Enemy } from './types';

type Mode = 'hesitate-twice' | 'overheat' | 'snap-back' | 'false-face' | 'defer' | 'scatter' | 'last-excuse';
type State = { phase: 'walk' | 'feint' | 'tell' | 'run' | 'rest'; time: number; x: number; z: number; cycle: number };
const plan = {
  'hesitate-twice': [4.1, 0.62, 0.52, 1, 2.8],
  'overheat': [6.8, 0.75, 1.65, 2.7, 5.2],
  'snap-back': [8, 0.7, 1.15, 1.8, 6.8],
  'false-face': [4.2, 0.72, 0.58, 1.25, 3.9],
  'defer': [3.4, 0.7, 0.54, 1.35, 2.4],
  'scatter': [3.7, 0.48, 0.51, 0.9, 2.05],
  'last-excuse': [4, 0.36, 0.5, 1.15, 1.7],
} as const;

// A movable hitbox must actually touch a foe; the telegraph never applies damage.
// Three splitting sizes use the same phase plumbing but head in distinct directions.
export function commitment(mode: Mode, legacy: Behaviour): Behaviour {
  const states = new WeakMap<Enemy, State>();
  const [range, tell, run, rest, pace] = plan[mode];
  function restNow(e: Enemy, s: State, extra = 0) {
    s.phase = 'rest'; s.time = rest + extra; s.cycle++;
    e.armed = false; e.pulse = 0; brake(e);
  }
  return {
    name: mode,
    update(e, ctx) {
      if (e.faction !== 'projection') {
        if (states.delete(e)) { e.armed = true; e.pulse = 0; }
        legacy.update(e, ctx); return;
      }
      let s = states.get(e);
      if (!s) {
        s = { phase: 'walk', time: 0.55 + (e.id % 3) * 0.14, x: 0, z: 0, cycle: 0 };
        states.set(e, s);
      }
      const b = e.body, t = ctx.target(e), side = (e.id + s.cycle) % 2 ? 1 : -1;
      s.time -= ctx.dt;
      e.armed = false;
      if (!t) { restNow(e, s); return; }
      if (mode === 'false-face' && e.hidden) {
        const d = ctx.dist(e, t);
        // Keep the existing concealed spawn rule, but give a close approach a full reveal beat.
        if (d > range || !clearLine(ctx, b, t)) { brake(e); return; }
        ctx.hide(e, false); s.phase = 'feint'; s.time = 0.54;
        ctx.cue(e, 'omen'); return;
      }
      if (s.phase === 'rest') {
        e.wishX = e.wishZ = 0;
        if (s.time <= 0) { s.phase = 'walk'; s.time = 0.52; }
        return;
      }
      if (s.phase === 'run') {
        const open = b.onGround
          ? foot(e, ctx, s.x, s.z, pace / Math.max(0.1, e.spec.speed))
          : mode === 'scatter';
        if (!open || s.time <= 0) { restNow(e, s, !open && mode === 'snap-back' ? 0.65 : 0); return; }
        if (!b.onGround) { e.wishX = s.x; e.wishZ = s.z; }
        if (mode === 'overheat') {
          const k = 0.5 + 0.5 * (1 - s.time / run);
          e.wishX *= k; e.wishZ *= k; e.pulse = k;
        } else e.pulse = 0.35;
        e.armed = mode !== 'last-excuse' && mode !== 'scatter';
        return;
      }
      if (s.phase === 'tell') {
        e.pulse = Math.min(1, 1 - s.time / tell); e.wishX = e.wishZ = 0;
        if (s.time > 0) return;
        if (!b.onGround || !foot(e, ctx, s.x, s.z)) { restNow(e, s); return; }
        s.phase = 'run'; s.time = run;
        if (mode === 'scatter') b.vy = 4.5;
        ctx.cue(e, mode === 'scatter' ? 'leap' : 'sweep');
        return;
      }
      const [x, z] = ctx.toward(e, t);
      if (s.phase === 'feint' && s.time > 0) {
        const k = mode === 'hesitate-twice' && s.time <= 0.25 ? -side : side;
        e.pulse = s.time > 0.25 ? 0.3 : 0.68;
        foot(e, ctx, -z * k, x * k, 0.78);
        return;
      }
      if (s.time > 0 || !b.onGround || ctx.dist(e, t) > range || !clearLine(ctx, b, t)) {
        const k = mode === 'defer' ? side * 0.5 : 0;
        foot(e, ctx, x - z * k, z + x * k, mode === 'overheat' ? 0.84 : 0.9);
        if (s.time <= 0) s.time = 0.2;
        return;
      }
      if (s.phase === 'walk' && (mode === 'defer' || mode === 'hesitate-twice' || mode === 'false-face')) {
        s.phase = 'feint'; s.time = mode === 'hesitate-twice' ? 0.52 : 0.37;
        return;
      }
      const d = ctx.dist(e, t) || 1, dx = (t.x - b.x) / d, dz = (t.z - b.z) / d;
      s.x = mode === 'scatter' ? -dz * side : mode === 'last-excuse' ? -dx : dx;
      s.z = mode === 'scatter' ? dx * side : mode === 'last-excuse' ? -dz : dz;
      if (!foot(e, ctx, s.x, s.z)) { restNow(e, s); return; }
      brake(e); s.phase = 'tell'; s.time = tell;
      lane(e, ctx, { x: b.x + s.x, y: b.y, z: b.z + s.z }, tell, Math.min(d + 0.35, run * pace), 0);
    },
  };
}

/** A fuse is stationary; relay only after the second bell and once by the original caller. */
export function relayAlarm(legacy: Behaviour): Behaviour {
  type Fuse = { left: number; relay: boolean; called: boolean };
  const burning = new WeakMap<Enemy, Fuse>();
  const linked = ['alarm', 'panic'];
  return {
    name: 'two-bell-relay',
    update(e, ctx) {
      if (e.faction !== 'projection') { burning.delete(e); legacy.update(e, ctx); return; }
      const t = ctx.target(e);
      if (!t) { burning.delete(e); e.state = 'move'; e.wishX = e.wishZ = e.pulse = 0; return; }
      let f = burning.get(e);
      if (e.state === 'calm') { burning.delete(e); legacy.update(e, ctx); return; }
      if (!f && ctx.dist(e, t) < 2.2 && clearLine(ctx, e.body, t)) {
        f = { left: 1.05, relay: true, called: false };
        burning.set(e, f);
        e.state = 'relay-fuse';
        ctx.cue(e, 'windup');
      }
      if (!f) {
        const [dx, dz] = ctx.toward(e, t);
        foot(e, ctx, dx, dz, 1.23);
        return;
      }
      brake(e); f.left -= ctx.dt;
      e.pulse = f.left > 0.55 ? 0.56 : 1;
      if (f.relay && !f.called && f.left <= 0.52) {
        f.called = true; ctx.cue(e, 'windup');
        for (const k of ctx.others(e, 3.5, linked)) {
          if (k.faction !== 'projection' || k.spawning > 0 || k.frozen > 0 || k.state === 'swell' || k.state === 'calm' || burning.has(k)
            || !clearLine(ctx, e.body, k.body)) continue;
          if (k.def === 'alarm') { k.state = 'relay-fuse'; burning.set(k, { left: 1.05, relay: false, called: true }); }
          else { k.state = 'swell'; k.timer = 0.9; plantFuse(k, ctx, 0.9, 2.2); }
          if (k.def === 'alarm') ctx.cue(k, 'windup');
        }
      }
      if (f.left <= 0) { ctx.burst(e, 2.2); ctx.kill(e); }
    },
  };
}
