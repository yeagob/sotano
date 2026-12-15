import { chase } from './behaviours';
import type { Behaviour, Enemy, EnemyCtx } from './types';

const friend = chase({ lunge: 1.5, hesitate: { every: 1.4, pause: 0.5 }, reach: 0.5 });
const TELL = 0.72;
const BURST = 0.6;
const RANGE = 4.5;

/** Don't commit across a hole, into an avoided element or through a closed lane. */
function footing(e: Enemy, ctx: EnemyCtx, dx: number, dz: number, distance: number) {
  const b = e.body;
  return ctx.safe(e, b.x + dx * distance, b.y + 0.01, b.z + dz * distance);
}

function rest(e: Enemy) {
  e.state = 'recover';
  e.timer = 0.85;
  e.armed = false;
  e.pulse = 0;
  e.wishX = e.wishZ = 0;
}

/** One wrong-footing step, a visible decision, then no steering. Only body contact can hurt. */
export const reconsider: Behaviour = {
  name: 'reconsider',
  update(e, ctx) {
    if (e.faction === 'self') {
      if (e.state !== 'move' && e.state !== 'press' && e.state !== 'pause' && e.state !== 'reach') {
        e.state = 'move'; e.timer = 1.4;
      }
      friend.update(e, ctx);
      return;
    }
    const t = ctx.target(e), b = e.body;
    e.wishX = e.wishZ = e.pulse = 0;
    e.armed = false;
    e.timer -= ctx.dt;
    if (!t) { e.state = 'move'; e.timer = 0.55; return; }
    if (e.state === 'recover') {
      if (e.timer <= 0) { e.state = 'move'; e.timer = 0.42; }
      return;
    }
    if (e.state === 'decide') {
      e.pulse = Math.min(1, 1 - e.timer / TELL);
      if (e.timer > 0) return;
      e.state = 'commit'; e.timer = BURST;
      ctx.cue(e, 'sweep');
    }
    if (e.state === 'commit') {
      if (e.timer <= 0 || !b.onGround || !footing(e, ctx, e.aimX, e.aimZ, b.hw + 0.35)) {
        // Brake before the leading edge, not after the body has slid off it.
        b.vx = b.vz = 0;
        rest(e);
        return;
      }
      e.armed = true;
      e.wishX = e.aimX * e.clock; e.wishZ = e.aimZ * e.clock;
      return;
    }
    const d = ctx.dist(e, t);
    if (e.state === 'flinch') {
      if (e.timer > 0) {
        if (e.timer > 0.12 && footing(e, ctx, e.aimX, e.aimZ, 0.6)) {
          e.wishX = e.aimX; e.wishZ = e.aimZ;
        }
        return;
      }
      e.state = 'move'; e.timer = 0.8;
      if (d > RANGE + 0.8 || !b.onGround || Math.abs(t.y - b.y) > 1) return;
      const dx = d > 0.01 ? (t.x - b.x) / d : 1, dz = d > 0.01 ? (t.z - b.z) / d : 0;
      for (let s = 0.25; s <= d; s += 0.25) if (!footing(e, ctx, dx, dz, s)) return;
      const reach = Math.max(1.2, d + 0.28);
      e.aimX = dx; e.aimZ = dz;
      // The first tenth of a second accelerates through the walker's normal blend.
      e.clock = reach / ((BURST - 0.1) * Math.max(0.1, e.speed));
      e.state = 'decide'; e.timer = TELL;
      ctx.strike(e, { lead: TELL, live: 0, damage: 0, warns: true,
        shape: { kind: 'line', x0: b.x, z0: b.z, x1: b.x + dx * reach, z1: b.z + dz * reach,
          y: b.y, width: b.hw, clip: true } });
      return;
    }
    const [dx, dz] = ctx.toward(e, t);
    const side = (e.seq + e.id) % 2 ? 1 : -1;
    if ((e.timer <= 0 || (d < 3.4 && e.timer > 0.8)) && b.onGround && d <= RANGE) {
      e.aimX = -0.8 * dx + side * 0.6 * dz;
      e.aimZ = -0.8 * dz - side * 0.6 * dx;
      e.state = 'flinch'; e.timer = 0.44; e.seq++;
      return;
    }
    // Change shoulders on successive attempts; leave the flow field in control near hazards.
    const sway = side * Math.sin(e.timer * 5) * 0.5;
    const x = dx - sway * dz, z = dz + sway * dx;
    if (b.onGround && footing(e, ctx, x, z, 0.55)) { e.wishX = x; e.wishZ = z; }
    else { e.wishX = dx; e.wishZ = dz; }
  },
};
