import { pal } from '../palette';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

// Avoidance's cycle (docs/design/built/projections/AVOIDANCE.md). Shut: out of sight, not hittable. When you come
// within reach it announces itself: a few pale motes gather for OMEN seconds while it stays hidden, then it breaks out
// with a small hop and steps sideways, so the shot comes only after it has moved (AIM: 0.85 s after it appears, never
// at once). It peeks for PEEK seconds after the shot, the window you have to hit it, then shuts again.

/** Reach: within this many blocks of you it starts its cycle. */
const REACH = 7;
/** Seconds shut (out of sight, not hittable). */
const SHUT = 3;
/** Seconds of the omen: hidden, a few motes gather and a sound rises. */
const OMEN = 1;
/** Seconds of the emergence: a hop up and a step sideways, visible and hittable. */
const EMERGE = 0.55;
/** Seconds it stands after the emergence, flaring its eyes, before it shoots. */
const AIM = 0.3;
/** Seconds it stays visible after its shot, then it shuts. */
const PEEK = 1.2;
/** Seconds between two omen motes; each mote is two at most, on a ring round the spot. */
const MOTE_STEP = 0.14;
/** Upward speed of the hop (blocks a second): a hop of about half a block. */
const HOP = 5.5;
/** How far it steps sideways when it breaks out (blocks). */
const STEP = 1.2;
/** The motes' ring round the spot (blocks). */
const RING = 1.2;
/** The golden angle: successive motes spread round the ring without repeating a place. */
const GOLDEN = 2.39996;
/** The walk speed, used only for the step out (it never walks on its own). */
const WALK = 2.5;

/** The direction of its step out, decided when it breaks out (never saved on the enemy: a drawing and a walk only). */
const steps = new WeakMap<Enemy, [number, number]>();

const shut: Behaviour = {
  name: 'shut',
  update(e: Enemy, ctx: EnemyCtx) {
    e.wishX = 0; e.wishZ = 0;
    e.timer -= ctx.dt;
    switch (e.state) {
      case 'omen': return omen(e, ctx);
      case 'emerge': return emerge(e);
      case 'aim': return aim(e, ctx);
      case 'peek': return peek(e, ctx);
      default: return shutting(e, ctx);
    }
  },
};

/** Shut (or just spawned): when its shut time is up and you are near, its omen begins; otherwise it waits on. */
function shutting(e: Enemy, ctx: EnemyCtx) {
  e.pulse = 0;
  if (e.timer > 0) return;
  const t = ctx.target(e);
  if (t && ctx.dist(e, t) < REACH) {
    e.state = 'omen'; e.timer = OMEN; e.tags.add('shut');
    ctx.hide(e, true);
    ctx.cue(e, 'omen');
    return;
  }
  e.timer = 0.5;
}

/** The omen: still hidden and unhittable, a few pale motes gather round the spot as it nears breaking out. */
function omen(e: Enemy, ctx: EnemyCtx) {
  e.pulse = 0;
  const used = OMEN - e.timer;
  const before = Math.floor((used - ctx.dt) / MOTE_STEP), now = Math.floor(used / MOTE_STEP);
  if (now !== before && e.timer > 0) {
    // two motes per step, pale ramp (DECISIONS §7.3: an omen never reads as a hit)
    for (let k = 0; k < 2; k++) {
      const a = (now * 2 + k) * GOLDEN;
      ctx.fx(e.body.x + Math.cos(a) * RING, e.body.y + 0.3, e.body.z + Math.sin(a) * RING, pal('cold.body'), 1, 0.5, 0.06);
    }
  }
  if (e.timer > 0) return;
  // it breaks out: a small hop, a step sideways across the line from you, and visible from now on
  const [dx, dz] = stepDir(e, ctx);
  steps.set(e, [dx, dz]);
  e.state = 'emerge'; e.timer = EMERGE; e.tags.delete('shut');
  ctx.hide(e, false);
  ctx.cue(e, 'leap');
  ctx.fx(e.body.x, e.body.y + 0.6, e.body.z, pal('cold.white'), 6, 1.5, 0.07);
  e.body.vy = HOP;
}

/** It is out: it hops and steps sideways. Hittable from the first frame. It never shoots during this. */
function emerge(e: Enemy) {
  e.pulse = 0.2;
  const [dx, dz] = steps.get(e) ?? [0, 0];
  e.wishX = dx * WALK; e.wishZ = dz * WALK;
  if (e.timer > 0) return;
  e.wishX = 0; e.wishZ = 0;
  e.state = 'aim'; e.timer = AIM;
}

/** It stands and flares its eyes: the read before the shot. */
function aim(e: Enemy, ctx: EnemyCtx) {
  e.wishX = 0; e.wishZ = 0;
  e.pulse = Math.min(1, 1 - e.timer / AIM);
  if (e.timer > 0) return;
  const t = ctx.target(e);
  if (t) ctx.shootAt(e, t.x, t.y + 1, t.z);
  e.state = 'peek'; e.timer = PEEK;
}

/** It has shot: it stays out for PEEK seconds, then shuts. */
function peek(e: Enemy, ctx: EnemyCtx) {
  e.pulse = 0.5;
  if (e.timer > 0) return;
  e.state = 'shut'; e.timer = SHUT; e.tags.add('shut'); e.pulse = 0;
  ctx.hide(e, true);
}

/**
 * Where it steps out: sideways from the line from you through it, the side picked by its id so it does not
 * always go the same way. Falls back to the other side, then to standing still (a hop only) when neither is safe.
 */
function stepDir(e: Enemy, ctx: EnemyCtx): [number, number] {
  const t = ctx.target(e);
  if (!t) return [0, 0];
  const vx = e.body.x - t.x, vz = e.body.z - t.z, l = Math.hypot(vx, vz) || 1;
  const px = -vz / l, pz = vx / l;
  const side = e.id % 2 ? 1 : -1;
  for (const s of [side, -side]) {
    const x = e.body.x + px * s * STEP, z = e.body.z + pz * s * STEP;
    if (ctx.safe(e, x, e.body.y, z)) return [px * s, pz * s];
  }
  return [0, 0];
}

export default defineEnemy({
  id: 'avoidance',
  name: 'Avoidance',
  pattern: 'Looking away from what hurts',
  hp: 20,
  speed: WALK,
  size: [0.42, 0.42],
  contactDamage: 0,
  cost: 2,
  minFloor: 1,
  maxFloor: 2,
  drops: { heart: 0.07, key: 0.04 },
  behaviour: shut,
  model: [
    { size: [14 * TX, 14 * TX, 14 * TX], pos: [0, 7 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
    { size: [12 * TX, 12 * TX, TX / 2], pos: [0, 7 * TX, 7.25 * TX], color: pal('husk.doubt.base') },
    { size: [3 * TX, 2 * TX, TX / 2], pos: [-3 * TX, 8 * TX, 7.5 * TX], color: pal('cold.dim'), glow: true, name: 'tell' },
    { size: [3 * TX, 2 * TX, TX / 2], pos: [3 * TX, 8 * TX, 7.5 * TX], color: pal('cold.dim'), glow: true, name: 'tell' },
  ],
});
